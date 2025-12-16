
// ✅ METRO HEAP FIX: Static imports limited to React, navigation, and theme only
import React, { useCallback, useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import SimpleRootNavigator from "./src/navigation/SimpleRootNavigator";
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import ErrorBoundary from "./src/components/ErrorBoundary";
import FinoraLoadingCharacter from "./src/components/FinoraLoadingCharacter";
import { Pressable, Text, View } from "react-native";
import "react-native-get-random-values";
// ✅ All services, utilities, and stores must be dynamically imported to reduce Metro module graph

// ✅ METRO HEAP FIX: Dynamic imports for all utilities
const getDevConsole = async () => {
  const module = await import("./src/utils/consoleCleanup");
  return module.devConsole;
};

const getCleanupConsole = async () => {
  const module = await import("./src/utils/consoleCleanup");
  return module.cleanupConsole;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let financeAutomationInFlight: Promise<void> | null = null;

// Feature flags (defaults enabled). Configure via app config env:
// EXPO_PUBLIC_ENABLE_NOTIFICATIONS=0 to disable
// EXPO_PUBLIC_ENABLE_FINANCE_AUTOMATION=0 to disable
// EXPO_PUBLIC_ENABLE_PREFETCH=0 to disable
// EXPO_PUBLIC_ENABLE_CACHE_PRUNER=0 to disable
const NOTIFICATIONS_ENABLED = process.env.EXPO_PUBLIC_ENABLE_NOTIFICATIONS !== '0';
const FINANCE_AUTOMATION_ENABLED = process.env.EXPO_PUBLIC_ENABLE_FINANCE_AUTOMATION !== '0';
const CACHE_PRUNER_ENABLED = process.env.EXPO_PUBLIC_ENABLE_CACHE_PRUNER !== '0';


const runFinanceAutomation = async (userId: string) => {
  const devConsole = await getDevConsole();
  try {
    const hydrated = await waitForPersonalFinanceHydration(userId, 10_000);
    if (!hydrated) {
      devConsole.warn('⚠️ Personal finance data did not hydrate in time; skipping automated maintenance this session.');
      return;
    }

    devConsole.log('🔄 Checking for due recurring transactions...');
    const { personalFinanceService } = await import('./src/services/facade/personalFinanceService');
    const { usePersonalFinanceStore } = await import('./src/state/stores/usePersonalFinanceStore');
    const { useSharedExpenseStore } = await import('./src/state/stores/useSharedExpenseStore');
    const { useTransactionStore } = await import('./src/state/stores/useTransactionStore');
    
    // Get data from stores
    const { personalExpenses, addPersonalExpense, updatePersonalExpense } = usePersonalFinanceStore.getState();
    const { expenses: splitExpenses } = useSharedExpenseStore.getState();
    const { transactions } = useTransactionStore.getState();
    const { budgets } = usePersonalFinanceStore.getState();
    
    // Process recurring transactions with data
    const processed = await personalFinanceService.processRecurringTransactions(
      userId,
      personalExpenses || [],
      { addPersonalExpense, updatePersonalExpense }
    );
    if (processed > 0) {
      devConsole.log(`✅ Processed ${processed} recurring transaction(s)`);
    }

    try {
      devConsole.log('🔄 Checking budgets for alerts...');
      // Check budgets with data
      const alertsSent = await personalFinanceService.checkAllBudgets(
        userId,
        budgets || [],
        personalExpenses || [],
        splitExpenses || [],
        transactions || []
      );
      if (alertsSent > 0) {
        devConsole.log(`✅ Sent ${alertsSent} budget alert(s)`);
      }
    } catch (budgetError) {
      devConsole.warn('⚠️ Failed to check budgets (non-blocking):', budgetError);
    }

    // ✅ METRO HEAP FIX: Dynamic import for background task registration
    const { registerFinanceMaintenanceAsync } = await import('./src/services/backgroundTaskService');
    await registerFinanceMaintenanceAsync().catch(() => {
      // Silently fail - registration handles its own errors and logs appropriately
    });
  } catch (automationError) {
    const devConsole = await getDevConsole();
    devConsole.warn('⚠️ Finance automation bootstrap failed:', automationError);
  }
};

const ensureFinanceAutomation = (userId: string) => {
  if (!financeAutomationInFlight) {
    financeAutomationInFlight = runFinanceAutomation(userId).finally(() => {
      financeAutomationInFlight = null;
    });
  }
  return financeAutomationInFlight;
};

const waitForPersonalFinanceHydration = async (
  userId: string | undefined,
  timeoutMs = 15_000 // Increased from 10s to 15s for slow networks
): Promise<boolean> => {
  const devConsole = await getDevConsole();
  try {
    const usePersonalFinanceStore = require("./src/state/stores/usePersonalFinanceStore").default as typeof import("./src/state/stores/usePersonalFinanceStore").default;

    if (userId) {
      const storeApi = usePersonalFinanceStore as typeof usePersonalFinanceStore & {
        __financeHydrationPrimed?: boolean;
        __financeHydrationCleanup?: Array<() => void>;
      };

      if (!storeApi.__financeHydrationPrimed) {
        const store = storeApi.getState();
        const cleanup: Array<() => void> = [];

        try {
          // Initialize subscriptions (cache-first listeners handle hydration)
          if (!store.personalExpensesHydrated) {
            const unsubscribeExpenses = await store.subscribeToPersonalExpenses(userId);
            if (unsubscribeExpenses) cleanup.push(unsubscribeExpenses);
          }
          if (!store.budgetsHydrated) {
            const unsubscribeBudgets = await store.subscribeToBudgets(userId);
            if (unsubscribeBudgets) cleanup.push(unsubscribeBudgets);
          }
          if (!store.goalsHydrated) {
            const unsubscribeGoals = await store.subscribeToGoals(userId);
            if (unsubscribeGoals) cleanup.push(unsubscribeGoals);
            // Goals don't have a preload, so we'll rely on the subscription
          }
        } catch (primeError) {
          devConsole.warn("⚠️ Personal finance priming encountered an issue:", primeError);
        }

        storeApi.__financeHydrationCleanup = cleanup;
        storeApi.__financeHydrationPrimed = true;
      }
    }

    const isHydrated = () => {
      const state = usePersonalFinanceStore.getState();
      return state.personalExpensesHydrated && state.budgetsHydrated && state.goalsHydrated;
    };

    // Check initial state - may already be hydrated
    if (isHydrated()) {
      devConsole.log('✅ Personal finance data already hydrated');
      return true;
    }

    // Wait for hydration with timeout and fallback handling
    return await new Promise<boolean>((resolve) => {
      let resolved = false;
      let timer: NodeJS.Timeout;
      let partialCheckTimer: NodeJS.Timeout;
      const checkInterval = 2_000; // Check every 2 seconds for partial hydration

      // ✅ FIX: Declare unsubscribe before it's used, initialize as no-op
      let unsubscribe: (() => void) | null = null;

      // ✅ FIX: Helper function to safely cleanup and resolve
      const cleanupAndResolve = (source: string) => {
        if (resolved) return; // Prevent double resolution
        resolved = true;
        clearTimeout(timer);
        clearInterval(partialCheckTimer);
        // ✅ FIX: Only call unsubscribe if it's defined and not already called
        if (unsubscribe) {
          try {
            unsubscribe();
          } catch (error) {
            devConsole.warn('⚠️ Error during unsubscribe cleanup:', error);
          }
          unsubscribe = null; // Prevent double unsubscribe
        }
        devConsole.log(`✅ Personal finance hydration complete (${source})`);
        resolve(true);
      };

      // Check for partial hydration periodically
      // This helps catch cases where some data has loaded but not all
      partialCheckTimer = setInterval(() => {
        if (!resolved) {
          const state = usePersonalFinanceStore.getState();
          const status = state.getHydrationStatus?.() || {
            personalExpensesHydrated: state.personalExpensesHydrated,
            budgetsHydrated: state.budgetsHydrated,
            goalsHydrated: state.goalsHydrated,
          };

          if (status.personalExpensesHydrated && status.budgetsHydrated && status.goalsHydrated) {
            cleanupAndResolve('periodic check');
          } else {
            // Log partial hydration status for debugging
            const hydratedCount = [
              status.personalExpensesHydrated,
              status.budgetsHydrated,
              status.goalsHydrated,
            ].filter(Boolean).length;
            if (hydratedCount > 0) {
              devConsole.log(`🔄 Personal finance hydration: ${hydratedCount}/3 complete`);
            }
          }
        }
      }, checkInterval);

      // ✅ FIX: Assign unsubscribe after subscription is created
      unsubscribe = usePersonalFinanceStore.subscribe((state) => {
        const fullyHydrated = state.personalExpensesHydrated && state.budgetsHydrated && state.goalsHydrated;
        if (!resolved && fullyHydrated) {
          // ✅ FIX: Use cleanup helper instead of calling unsubscribe directly
          cleanupAndResolve('subscription callback');
        }
      });

      // Final timeout - if we reach this, we'll still proceed but log a warning
      timer = setTimeout(async () => {
        if (!resolved) {
          // Check final state before giving up
          const finalState = usePersonalFinanceStore.getState();
          const finalStatus = finalState.getHydrationStatus?.() || {
            personalExpensesHydrated: finalState.personalExpensesHydrated,
            budgetsHydrated: finalState.budgetsHydrated,
            goalsHydrated: finalState.goalsHydrated,
          };

          if (finalStatus.personalExpensesHydrated && finalStatus.budgetsHydrated && finalStatus.goalsHydrated) {
            cleanupAndResolve('timeout check');
          } else {
            // Log which parts didn't hydrate for debugging
            const missing = [
              !finalStatus.personalExpensesHydrated && 'expenses',
              !finalStatus.budgetsHydrated && 'budgets',
              !finalStatus.goalsHydrated && 'goals',
            ].filter(Boolean);
            
            devConsole.warn(
              `⚠️ Personal finance hydration timeout: Missing ${missing.join(', ')}. ` +
              `Proceeding with available data. This may affect first-time users or slow networks.`
            );
            
            // For first-time users with no data, the listeners may never fire if Firestore queries are slow
            // We'll proceed anyway since the app can function with empty arrays
            // The subscription listeners will eventually complete and update the store
            resolve(false); // Return false to indicate timeout, but don't block app startup
          }
        }
      }, timeoutMs);
    });
  } catch (error) {
    devConsole.warn("⚠️ Failed to monitor personal finance hydration:", error);
    return false;
  }
};

// ✅ METRO HEAP FIX: Dynamic import for AsyncStorage
// One-time function to clear corrupted storage
const clearCorruptedStorage = async () => {
  try {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const persisted = await AsyncStorage.getItem('chore-storage');
    if (!persisted) {
      return;
    }

    try {
      JSON.parse(persisted);
    } catch (parseError) {
      await AsyncStorage.removeItem('chore-storage');
      const devConsole = await getDevConsole();
      devConsole.warn('🧹 Removed corrupted chore-storage payload.', parseError);
    }
  } catch (error) {
    const devConsole = await getDevConsole();
    devConsole.error('Failed to verify chore-storage:', error);
  }
};

type StartupStatus = "booting" | "error" | "ready";

interface StartupGateProps {
  status: StartupStatus;
  message: string;
  errorMessage?: string | null;
  onRetry: () => void;
}

const StartupGate = ({ status, message, errorMessage, onRetry }: StartupGateProps) => {
  const { colors, isDark } = useTheme();
  const showError = status === "error" && errorMessage;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        accessibilityLiveRegion="polite"
        style={{
          flex: 1,
          paddingHorizontal: 24,
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
        }}
      >
        <FinoraLoadingCharacter size="large" showText={false} />
        <View style={{ alignItems: "center", gap: 8 }}>
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: 22,
              fontWeight: "700",
              letterSpacing: 0.2,
              textAlign: "center",
            }}
          >
            {showError ? "Something went wrong" : "Preparing Finora"}
          </Text>
          <Text
            style={{
              color: colors.textSecondary,
              fontSize: 16,
              lineHeight: 22,
              textAlign: "center",
            }}
          >
            {showError ? errorMessage : message}
          </Text>
        </View>
        {showError ? (
          <Pressable
            onPress={onRetry}
            accessibilityRole="button"
            accessibilityLabel="Retry startup"
            accessibilityHint="Attempts to initialize the app again"
            style={({ pressed }) => [
              {
                minWidth: 160,
                paddingHorizontal: 24,
                paddingVertical: 14,
                borderRadius: 999,
                backgroundColor: colors.primary,
                alignItems: "center",
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text
              style={{
                color: colors.textInverse,
                fontSize: 16,
                fontWeight: "600",
              }}
            >
              Try Again
            </Text>
          </Pressable>
        ) : (
          <Text
            style={{
              color: isDark ? "rgba(255,255,255,0.65)" : "rgba(15, 23, 42, 0.6)",
              fontSize: 14,
              textAlign: "center",
            }}
          >
            This only takes a moment. We are syncing your notifications and preferences.
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
};

const AppContent = () => {
  const [startupStatus, setStartupStatus] = useState<StartupStatus>("booting");
  const [startupMessage, setStartupMessage] = useState<string>("Syncing notifications and preferences...");
  const [startupError, setStartupError] = useState<string | null>(null);

  const initializeApp = useCallback(async () => {
    setStartupStatus("booting");
    setStartupError(null);
    setStartupMessage("Syncing notifications and preferences...");

    // ✅ METRO HEAP FIX: Dynamic imports for all utilities and services
    const devConsole = await getDevConsole();
    
    // Ensure production logs are silenced except errors
    try {
      const cleanupConsole = await getCleanupConsole();
      cleanupConsole();
    } catch {}

    // Run the clear function once on app start
    await clearCorruptedStorage();

    let bootstrapStage = "pre-svg";

    try {
      setStartupMessage("Initializing graphics and notifications...");
      const bootstrapNotifications = async () => {
        // ✅ METRO HEAP FIX: Dynamic import for SVG initialization
        bootstrapStage = "import-svgFix";
        const { initializeSVG } = await import("./src/utils/svgFix");
        bootstrapStage = "init-svg";
        initializeSVG();
        
        if (NOTIFICATIONS_ENABLED) {
          bootstrapStage = "import-advancedFeaturesService";
          const { advancedFeaturesService } = await import("./src/services/facade/advancedFeaturesService");
          bootstrapStage = "notifications.setupChannels";
          await advancedFeaturesService.notifications.setupChannels();
          bootstrapStage = "notifications.initialize";
          await advancedFeaturesService.notifications.initialize();
        } else {
          devConsole.log('🔕 Notifications disabled via feature flag');
        }
      };

      try {
        await bootstrapNotifications();
      } catch (notificationError) {
        const message =
          notificationError instanceof Error ? notificationError.message : String(notificationError);
        const stackInfo = notificationError instanceof Error ? notificationError.stack : undefined;
        const isMissingModule =
          typeof message === 'string' &&
          (message.includes('Cannot find module') || message.includes('Unable to resolve module'));
        if (notificationError instanceof Error && notificationError.message.includes('projectId')) {
          devConsole.log('📱 Push notifications require proper configuration - using local notifications');
        } else if (isMissingModule) {
          devConsole.warn(
            `⚠️ Notification module unavailable (stage: ${bootstrapStage}). Continuing without notifications.`,
            notificationError,
            stackInfo
          );
        } else {
          throw notificationError;
        }
      }
      
      // ✅ NEW: Initialize session manager
      try {
        bootstrapStage = "import-sessionManager";
        const { initializeSessionManager } = await import('./src/utils/sessionManager');
        initializeSessionManager();
        devConsole.log('✅ Session manager initialized');
      } catch (sessionError) {
        devConsole.warn('⚠️ Failed to initialize session manager (non-blocking):', sessionError);
      }

      // ✅ NEW: Process recurring transactions on app startup
      try {
        bootstrapStage = "import-authStore";
        const { useAuthStore } = await import('./src/state/useAuthStore');
        
        await wait(2000); // allow auth state to hydrate
        const currentUser = useAuthStore.getState().currentUser;
        if (currentUser?.id) {
          // ✅ Register for push notifications
          if (NOTIFICATIONS_ENABLED) {
            try {
              bootstrapStage = "import-pushNotifications";
              const { pushNotificationService } = await import('./src/services/pushNotifications');
              bootstrapStage = "register-pushNotifications";
              const token = await pushNotificationService.registerForPushNotifications();
              if (token) {
                devConsole.log('✅ Push notifications registered');
              } else {
                devConsole.log('ℹ️ Push notifications not available (permissions or device)');
              }
            } catch (pushError) {
              devConsole.warn('⚠️ Push notification registration failed (non-blocking):', pushError);
            }
          }

          if (FINANCE_AUTOMATION_ENABLED) {
            setStartupMessage("Preparing personal finance automations...");
            let automationFinished = false;
            const automationPromise = ensureFinanceAutomation(currentUser.id).then(() => {
              automationFinished = true;
            });
  
            await Promise.race([automationPromise, wait(3500)]);
  
            if (!automationFinished) {
              devConsole.log('ℹ️ Finance automations will keep syncing in the background.');
            }
          } else {
            devConsole.log('⏭️ Finance automations disabled via feature flag');
          }

          // ✅ Clean up demo groups (non-blocking, runs in background)
          try {
            const { billchopService } = await import('./src/services/facade/billchopService');
            billchopService.groups
              .cleanupDemoGroups(currentUser.id)
              .then((deletedCount: number) => {
                if (deletedCount > 0) {
                  devConsole.log(`✅ Cleaned up ${deletedCount} demo group(s) from account`);
                }
              })
              .catch((error: unknown) => {
                devConsole.warn('⚠️ Failed to cleanup demo groups (non-blocking):', error);
              });
          } catch (cleanupError) {
            devConsole.warn('⚠️ Failed to initialize demo group cleanup (non-blocking):', cleanupError);
          }

          // Balance prefetch removed: comprehensive balance is calculated on demand by runtime hooks,
          // preventing duplicate currency-service initialization during startup.
        }
      } catch (recurringError) {
        devConsole.warn('⚠️ Failed to process recurring transactions:', recurringError);
        // Non-blocking error - app can still function
      }
    } catch (error: unknown) {
      const stackInfo = error instanceof Error ? error.stack : undefined;
      devConsole.warn(`Notification setup failed (stage: ${bootstrapStage}):`, error, stackInfo);
      setStartupError("We couldn't complete the notification setup. Please try again.");
      setStartupStatus("error");
      return;
    }

    devConsole.log('✅ Startup bootstrap complete, rendering main navigator');
    
    // ✅ MEMORY OPTIMIZATION: Start preloading critical services in background
    // This prevents empty loading screens when navigating to screens that need these services
    setTimeout(() => {
      Promise.all([
        import('./src/utils/lazyServices')
          .then(({ loadNotificationService }) => loadNotificationService())
          .catch((error) => devConsole.warn('⚠️ Notification preload failed:', error)),
        import('./src/services/facade/billchopService')
          .then(async ({ billchopService }) => {
            await Promise.all([
              billchopService.reminders.warmup(),
              billchopService.templates.warmup(),
            ]);
          })
          .catch((error) => devConsole.warn('⚠️ Billchop preload failed:', error)),
      ]).catch((error) => devConsole.warn('⚠️ Critical services preload encountered issues:', error));
    }, 2000);
    
    setStartupStatus("ready");
  }, []);

  useEffect(() => {
    initializeApp();
  }, [initializeApp]);

  // Start/stop balance cache pruner with app lifecycle
  useEffect(() => {
    let stopped = false;
    (async () => {
      try {
        const { balanceCacheService } = await import('./src/services/balanceCacheService');
        if (!stopped && CACHE_PRUNER_ENABLED) {
          balanceCacheService.startPruner(60 * 1000);
        } else {
          const devConsole = await getDevConsole();
          devConsole.log('⏭️ Cache pruner disabled via feature flag');
        }
      } catch {
        // non-critical
      }
    })();
    return () => {
      stopped = true;
      // Best-effort stop
      try {
        // dynamic import again to avoid holding module reference
        import('./src/services/balanceCacheService').then(({ balanceCacheService }) => {
          balanceCacheService.stopPruner();
        }).catch(() => {});
      } catch {}
    };
  }, []);

  const needsStartupGate = startupStatus !== "ready";
  const [telemetryHUDVisible, setTelemetryHUDVisible] = React.useState(false);
  type TelemetryHUDProps = { visible: boolean; onToggle: () => void };
  const [TelemetryHUDComponent, setTelemetryHUDComponent] = React.useState<React.ComponentType<TelemetryHUDProps> | null>(null);
  
  // Lazy-load Offline Indicator
  type OfflineIndicatorProps = {};
  const [OfflineIndicatorComponent, setOfflineIndicatorComponent] = React.useState<React.ComponentType<OfflineIndicatorProps> | null>(null);

  // Lazy-load Telemetry HUD in dev mode only
  React.useEffect(() => {
    if (!__DEV__) {
      return;
    }
    (async () => {
      try {
        const module = await import('./src/features/telemetryHUD/components/TelemetryHUD');
        setTelemetryHUDComponent(() => module.TelemetryHUD);
      } catch (error) {
        const devConsole = await getDevConsole();
        devConsole.warn('⚠️ Failed to load Telemetry HUD:', error);
      }
    })();
  }, []);

  // Lazy-load Offline Indicator
  React.useEffect(() => {
    (async () => {
      try {
        const module = await import('./src/components/OfflineIndicator');
        setOfflineIndicatorComponent(() => module.OfflineIndicator);
      } catch (error) {
        const devConsole = await getDevConsole();
        devConsole.warn('⚠️ Failed to load Offline Indicator:', error);
      }
    })();
  }, []);

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        {needsStartupGate ? (
          <StartupGate
            status={startupStatus}
            message={startupMessage}
            errorMessage={startupError}
            onRetry={initializeApp}
          />
        ) : (
          <>
            <NavigationContainer>
              <StatusBar style="auto" />
              <SimpleRootNavigator />
            </NavigationContainer>
            {/* Offline Indicator */}
            {OfflineIndicatorComponent && <OfflineIndicatorComponent />}
            {__DEV__ && TelemetryHUDComponent && (
              <>
                <TelemetryHUDComponent
                  visible={telemetryHUDVisible}
                  onToggle={() => setTelemetryHUDVisible((v) => !v)}
                />
                {/* Dev search button removed - uncomment to re-enable */}
                {false && !telemetryHUDVisible && (
                  <Pressable
                    onPress={() => setTelemetryHUDVisible(true)}
                    style={{
                      position: 'absolute',
                      top: 60,
                      right: 12,
                      backgroundColor: 'rgba(0, 0, 0, 0.7)',
                      borderRadius: 20,
                      width: 40,
                      height: 40,
                      justifyContent: 'center',
                      alignItems: 'center',
                      zIndex: 9998,
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 18 }}>🔍</Text>
                  </Pressable>
                )}
              </>
            )}
          </>
        )}
      </SafeAreaProvider>
    </ErrorBoundary>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}