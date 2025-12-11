import React from "react";
import { createNativeStackNavigator, NativeStackScreenProps } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { View, Text, Pressable, Platform, StyleSheet, PanResponder } from "react-native";
import { useTheme } from "../context/ThemeContext";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { EdgeInsets } from "react-native-safe-area-context";
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withRepeat,
  withTiming,
  withSpring,
  interpolate,
  Extrapolation,
  Easing,
} from "react-native-reanimated";
import AppIcon from "../components/AppIcon";
import FinoraLoadingCharacter from "../components/FinoraLoadingCharacter";
import { useAuthStore } from '../state/useAuthStore';
// Subscription coordination is now handled by subscriptionCoordinator utility
// (not a store to avoid memory leaks from permanent subscriptions)
import { useProfileStore } from '../state/stores/useProfileStore';
import { useNavigationChromeStore } from "../state/useNavigationChromeStore";
import { usePostOnboardingNavigationStore } from '../state/usePostOnboardingNavigationStore';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from "expo-haptics";
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import { loadNotificationService } from '../utils/lazyServices';
import FloatingAIChatButton from '../components/FloatingAIChatButton';

// Main App Screens - Lazy loaded for performance
// Tab screens are loaded on-demand to reduce initial bundle size
const DashboardScreen = lazyScreen(() => import("../screens/DashboardScreen"), "Dashboard");
const BillchopScreen = lazyScreen(() => import("../screens/BillchopScreen"), "Billchop");
const ChoresScreen = lazyScreen(() => import("../screens/ChoresScreen"), "Chores");
const PersonalScreen = lazyScreen(() => import("../screens/PersonalScreen"), "PersonalFinance");

// Other screens - lazy loaded
const SettingsScreen = lazyScreen(() => import("../screens/SettingsScreen"), "Settings");
const UserGuideScreen = lazyScreen(() => import("../screens/UserGuideScreen_V2"), "UserGuide");
const HelpCenterScreen = lazyScreen(() => import("../screens/HelpCenterScreen"), "HelpCenter");
const CurrencySelectionScreen = lazyScreen(() => import("../screens/CurrencySelectionScreen"), "CurrencySelection");
const BillchopCreateScreen = lazyScreen(() => import("../screens/BillchopCreateScreen"), "BillchopCreate");
const ExpenseTemplatesScreen = lazyScreen(() => import("../screens/ExpenseTemplatesScreen"), "ExpenseTemplates");
const PersonalFinanceTemplatesScreen = lazyScreen(() => import("../screens/PersonalFinanceTemplatesScreen"), "PersonalFinanceTemplates");
const ReminderTemplatesScreen = lazyScreen(() => import("../screens/ReminderTemplatesScreen"), "ReminderTemplates");
const RideTemplatesScreen = lazyScreen(() => import("../screens/RideTemplatesScreen"), "RideTemplates");
const ScheduledRidesScreen = lazyScreen(() => import("../screens/ScheduledRidesScreen"), "ScheduledRides");
const ChoreTemplatesScreen = lazyScreen(() => import("../screens/ChoreTemplatesScreen"), "ChoreTemplates");
const ChoreVerificationScreen = lazyScreen(() => import("../screens/ChoreVerificationScreen"), "ChoreVerification");
const ChoreHistoryScreen = lazyScreen(() => import("../screens/ChoreHistoryScreen"), "ChoreHistory");
const RecurringChoresScreen = lazyScreen(() => import("../screens/RecurringChoresScreen"), "RecurringChores");
const RecurringExpensesScreen = lazyScreen(() => import("../screens/RecurringExpensesScreen"), "RecurringExpenses");
const BudgetManagerModal = lazyScreen(() => import("../screens/BudgetManagerModal"), "BudgetManager");
const ChoreCreateScreen = lazyScreen(() => import("../screens/ChoreCreateScreen"), "ChoreCreate");
const SettleUpScreen = lazyScreen(() => import("../screens/SettleUpScreen"), "SettleUp");
const SettlementHistoryScreen = lazyScreen(() => import("../screens/SettlementHistoryScreen"), "SettlementHistory");
const AddFriendScreen = lazyScreen(() => import("../screens/AddFriendScreen"), "AddFriend");
const CreateGroupScreen = lazyScreen(() => import("../screens/CreateGroupScreen"), "CreateGroup");
const WelcomeOnboardingScreen = lazyScreen(() => import("../screens/WelcomeOnboardingScreen"), "WelcomeOnboarding");
const UnifiedLoginScreen = lazyScreen(() => import("../screens/UnifiedLoginScreen"), "UnifiedLogin");
const SearchScreen = lazyScreen(() => import("../screens/SearchScreen"), "Search");

// ExpensesScreen Ecosystem - Detail Screens - Lazy loaded
const ExpenseDetailScreen = lazyScreen(() => import("../screens/ExpenseDetailScreen"), "ExpenseDetail");
const GroupDetailScreen = lazyScreen(() => import("../screens/GroupDetailScreen"), "GroupDetail");
const FriendDetailScreen = lazyScreen(() => import("../screens/FriendDetailScreen"), "FriendDetail");
const FriendRequestsScreen = lazyScreen(() => import("../screens/FriendRequestsScreen"), "FriendRequests");
const UserAccountScreen = lazyScreen(() => import("../screens/UserAccountScreen"), "UserAccount");
const SecuritySettingsScreen = lazyScreen(() => import("../screens/SecuritySettingsScreen"), "SecuritySettings");
const AccessibilitySettingsScreen = lazyScreen(() => import("../screens/AccessibilitySettingsScreen"), "AccessibilitySettings");
const PrivacySettingsScreen = lazyScreen(() => import("../screens/PrivacySettingsScreen"), "PrivacySettings");
const RideLoggerScreen = lazyScreen(() => import("../screens/RideLoggerScreen"), "RideLogger");
// Removed redundant RideLogScreen

// Community Detail Screens
// Lazy-load heavy community and analytics screens to reduce startup memory
// ✅ IMPROVED: Better loading UI with FinoraLoadingCharacter and service preloading
function lazyScreen<T extends object>(
  loader: () => Promise<{ default: React.ComponentType<T> }>,
  screenName?: string
) {
  return function LazyWrapper(props: T) {
    const CompRef = React.useRef<React.ComponentType<T> | null>(null);
    const [error, setError] = React.useState<unknown>(null);
    const [loading, setLoading] = React.useState(true);
    const [, force] = React.useReducer((c) => c + 1, 0);
    const { colors } = useTheme();
    
    React.useEffect(() => {
      let mounted = true;
      
      // Load screen and preload services in parallel
      Promise.all([
        loader(),
        preloadScreenServices(screenName)
      ])
        .then(([mod]) => {
          if (!mounted) return;
          CompRef.current = mod.default;
          setLoading(false);
          force();
        })
        .catch((err) => {
          console.error('❌ Failed to load screen:', err);
          if (mounted) {
            setError(err);
            setLoading(false);
          }
        });
      return () => {
        mounted = false;
      };
    }, [screenName]);
    
    const Comp = CompRef.current;
    const hasError = Boolean(error);
    
    if (loading || !Comp) {
      // ✅ IMPROVED: Better loading UI with FinoraLoadingCharacter
      return (
        <View style={{ 
          flex: 1, 
          alignItems: 'center', 
          justifyContent: 'center',
          backgroundColor: colors.background 
        }}>
          <FinoraLoadingCharacter 
            size="medium" 
            showText={true}
            text={hasError ? 'Failed to load screen' : 'Loading...'}
          />
          {hasError && (
            <Text style={{ 
              color: colors.error || '#EF4444', 
              marginTop: 16,
              fontSize: 14,
              textAlign: 'center',
              paddingHorizontal: 24
            }}>
              {error instanceof Error ? error.message : 'Failed to load screen'}
            </Text>
          )}
        </View>
      );
    }
    
    return <Comp {...props} />;
  };
}

const screenPreloaders: Record<string, Array<() => Promise<void>>> = {
  BillchopCreate: [
    async () => {
      const { billchopService } = await import('../services/facade/billchopService');
      await Promise.all([
        billchopService.templates.warmup(),
        billchopService.reminders.warmup(),
      ]);
    },
    async () => {
      await loadNotificationService();
    },
  ],
  Community: [
    async () => {
      const [{ communityService }, { getCurrentUserId }] = await Promise.all([
        import('../services/facade/communityService'),
        import('../utils/authUtils'),
      ]);
      const userId = getCurrentUserId?.();
      if (userId) {
        await communityService.hydrateCommunity(userId);
      }
    },
  ],
  EnhancedAIChat: [
    async () => {
      await advancedFeaturesService.preloadFeature();
    },
  ],
  FinancialCoach: [
    async () => {
      await advancedFeaturesService.preloadFeature();
    },
  ],
  FinancialHealth: [
    async () => {
      await advancedFeaturesService.preloadFeature();
    },
  ],
  UniversalReceiptScan: [
    async () => {
      await advancedFeaturesService.preloadFeature();
    },
  ],
  SettleUp: [
    async () => {
      const { billchopService } = await import('../services/facade/billchopService');
      await billchopService.reminders.warmup();
    },
    async () => {
      await loadNotificationService();
    },
  ],
};

async function preloadScreenServices(screenName?: string): Promise<void> {
  if (!screenName) {
    return;
  }

  const loaders = screenPreloaders[screenName];
  if (!loaders || loaders.length === 0) {
    return;
  }

  await Promise.all(
    loaders.map(async (loader) => {
      try {
        await loader();
      } catch (error) {
        console.warn(`⚠️ Service preload failed for ${screenName}:`, error);
      }
    })
  );
}

const EnhancedCommunityScreen = lazyScreen(() => import("../screens/EnhancedCommunityScreen"), 'Community');
const CommunitySearchScreen = lazyScreen(() => import("../screens/community/CommunitySearchScreen"), 'Community');
const CommunityCreationRouter = lazyScreen(() => import("../screens/community/CommunityCreationRouter"), 'Community');
const MySpaceScreen = lazyScreen(() => import("../screens/MySpaceScreen"), 'Community');
const NotificationCenterScreen = lazyScreen(() => import("../screens/NotificationCenterScreen"), 'NotificationCenter');
const CommunityGuidelinesScreen = lazyScreen(() => import("../screens/CommunityGuidelinesScreen"), 'Community');
const CommunityPreferencesScreen = lazyScreen(() => import("../screens/CommunityPreferencesScreen"), 'Community');
const EnhancedAIChatScreen = lazyScreen(() => import("../screens/EnhancedAIChatScreen"), 'EnhancedAIChat');
const FinancialCoachScreen = lazyScreen(() => import("../screens/FinancialCoachScreen"), 'FinancialCoach');
const UniversalReceiptScanScreen = lazyScreen(() => import("../screens/UniversalReceiptScanScreen"), 'UniversalReceiptScan');
const ChoreDetailScreen = lazyScreen(() => import("../screens/ChoreDetailScreen"), 'Chores');
const AnalyticsScreen = lazyScreen(() => import("../screens/AnalyticsScreen"), 'Analytics');
const FinancialHealthScreen = lazyScreen(() => import("../screens/FinancialHealthScreen"), 'FinancialHealth');
const CreateRideScreen = lazyScreen(() => import("../screens/CreateRideScreen"), 'Rideshare');
const MyPostsScreen = lazyScreen(() => import("../screens/MyPostsScreen"));
const MyListingsScreen = lazyScreen(() => import("../screens/MyListingsScreen"));
const RideshareHistoryScreen = lazyScreen(() => import("../screens/RideshareHistoryScreen"), "RideHistory");
const SavedItemsScreen = lazyScreen(() => import("../screens/SavedItemsScreen"));
const UnifiedCommunityDetailScreen = lazyScreen(() => import("../screens/details/UnifiedCommunityDetailScreen"));
const DraftsListScreen = lazyScreen(() => import("../screens/DraftsListScreen"));
const ModerationQueueScreen = lazyScreen(() => import("../screens/ModerationQueueScreen"));

// NEWLY WIRED SCREENS (Option B - Critical Features) - Lazy loaded
const EditChoreScreen = lazyScreen(() => import("../screens/EditChoreScreen"), "EditChore");
const ChatScreen = lazyScreen(() => import("../screens/ChatScreen"), "Chat");
const InboxScreen = lazyScreen(() => import("../screens/InboxScreen"), "Inbox");
const OnboardingChecklistScreen = lazyScreen(() => import("../screens/OnboardingChecklistScreen"), "OnboardingChecklist");
const TermsOfServiceScreen = lazyScreen(() => import("../screens/TermsOfServiceScreen"), "TermsOfService");
const ExpenseHistoryScreen = lazyScreen(() => import("../screens/ExpenseHistoryScreen"), "ExpenseHistory");
const LeaderboardScreen = lazyScreen(() => import("../screens/LeaderboardScreen"), "Leaderboard");
const SettlementConfirmationScreen = lazyScreen(() => import("../screens/SettlementConfirmationScreen"), "SettlementConfirmation");
const RemindersScreen = lazyScreen(() => import("../screens/RemindersScreen"), "Reminders");
const RiderManagerScreen = lazyScreen(() => import("../screens/RiderManagerScreen"), "RiderManager");
const RideDetailsScreen = lazyScreen(() => import("../screens/RideDetailsScreen"), "RideDetails");
const GoalManagerModal = lazyScreen(() => import("../screens/GoalManagerModal"), "GoalManager");

// Types
import { RootStackParamList } from "../types";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

type GradientTuple = readonly [string, string, ...string[]];

const toGradientTuple = (
  colors?: readonly string[] | null,
  fallback?: [string, string]
): GradientTuple => {
  if (colors && colors.length >= 2) {
    return colors as GradientTuple;
  }
  const base = fallback ?? ["#111827", "#111827"];
  return base as GradientTuple;
};

type BudgetManagerScreenProps = NativeStackScreenProps<RootStackParamList, "BudgetManager">;
const BudgetManagerScreen: React.FC<BudgetManagerScreenProps> = ({ route, navigation }) => (
  <BudgetManagerModal
    visible
    onClose={() => navigation.goBack()}
    selectedMode={route.params.selectedMode}
    initialTab={route.params.prefill ? "templates" : undefined}
    openCreateOnMount={Boolean(route.params.prefill)}
  />
);

type GoalManagerScreenProps = NativeStackScreenProps<RootStackParamList, "GoalManager">;
const GoalManagerScreen: React.FC<GoalManagerScreenProps> = ({ route, navigation }) => (
  <GoalManagerModal
    visible
    onClose={() => navigation.goBack()}
    selectedMode={route.params.selectedMode}
    initialTab={route.params.prefill ? "templates" : undefined}
    openCreateOnMount={Boolean(route.params.prefill)}
  />
);

type TabFocusHandlers = {
  onDashboardFocus: () => void;
  onBillchopFocus: () => void;
  onCommunityFocus: () => void;
  onChoresFocus: () => void;
  onPersonalFocus: () => void;
};

type NavColorConfig = ReturnType<typeof useTheme>["colors"]["nav"]["bottomBar"];

type ImmersiveTabBarProps = BottomTabBarProps & {
  navColors: NavColorConfig;
  insets: EdgeInsets;
  isDarkMode: boolean;
  surfaceColor: string;
};

const ImmersiveTabBar: React.FC<ImmersiveTabBarProps> = ({
  state,
  descriptors,
  navigation,
  navColors,
  insets,
  isDarkMode,
  surfaceColor,
}) => {
  const activeRouteName = state.routeNames[state.index];
  const chromeState = useNavigationChromeStore((store) => store.routes[activeRouteName]);
  const gradientColors = toGradientTuple(navColors.gradient, [navColors.container, navColors.container]);
  const contextActions = chromeState?.contextActions ?? [];
  const bottomVisibility = useSharedValue(0);
  const contextVisibility = useSharedValue(contextActions.length > 0 ? 1 : 0);

  const shouldHide =
    chromeState?.direction === "down" &&
    (chromeState?.scrollY ?? 0) > 48 &&
    !(chromeState?.quickSettingsVisible ?? false);

  // Use spring animation for smoother, more natural transitions (matches topbar)
  React.useEffect(() => {
    bottomVisibility.value = withSpring(shouldHide ? 1 : 0, {
      damping: 20,
      stiffness: 300,
      mass: 0.5,
    });
  }, [shouldHide, bottomVisibility]);

  React.useEffect(() => {
    contextVisibility.value = withSpring(contextActions.length > 0 ? 1 : 0, {
      damping: 20,
      stiffness: 300,
      mass: 0.5,
    });
  }, [contextActions.length, contextVisibility]);

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(bottomVisibility.value, [0, 1], [0, 120], Extrapolation.CLAMP),
      },
      {
        scale: interpolate(bottomVisibility.value, [0, 0.5, 1], [1, 0.98, 0.94], Extrapolation.CLAMP),
      },
    ],
    opacity: interpolate(bottomVisibility.value, [0, 0.35, 1], [1, 0.4, 0], Extrapolation.CLAMP),
  }));

  const contextDockAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(contextVisibility.value, [0, 1], [0, 1]),
    transform: [
      {
        translateY: interpolate(contextVisibility.value, [0, 1], [14, 0], Extrapolation.CLAMP),
      },
      {
        scale: interpolate(contextVisibility.value, [0, 1], [0.92, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  const panResponder = React.useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) =>
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && Math.abs(gestureState.dx) > 18,
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dx > 25) {
            const prevIndex = (state.index - 1 + state.routes.length) % state.routes.length;
            Haptics.selectionAsync().catch(() => undefined);
            navigation.navigate(state.routes[prevIndex].name);
          } else if (gestureState.dx < -25) {
            const nextIndex = (state.index + 1) % state.routes.length;
            Haptics.selectionAsync().catch(() => undefined);
            navigation.navigate(state.routes[nextIndex].name);
          }
        },
      }),
    [navigation, state.index, state.routes]
  );

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingHorizontal: 14,
      }}
    >
      <Animated.View
        style={[
          {
            borderRadius: 22,
          paddingTop: 8,
          paddingBottom: 10,
            paddingHorizontal: 10,
            backgroundColor: navColors.container,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: isDarkMode ? "rgba(148,163,184,0.24)" : navColors.border,
            shadowColor: isDarkMode ? "rgba(255,255,255,0.08)" : navColors.shadow,
            shadowOpacity: isDarkMode ? 0 : 1,
            shadowRadius: isDarkMode ? 0 : 20,
            shadowOffset: { width: 0, height: isDarkMode ? 0 : 8 },
            elevation: isDarkMode ? 0 : 18,
            overflow: "visible",
          },
          containerAnimatedStyle,
        ]}
        {...panResponder.panHandlers}
      >
        {navColors.gradient ? (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { borderRadius: 22 }]}
          />
        ) : null}

        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: StyleSheet.hairlineWidth,
            backgroundColor: isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.06)",
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
          }}
        />

        {contextActions.length > 0 && (
          <Animated.View
            style={[
              {
                marginBottom: 10,
              },
              contextDockAnimatedStyle,
            ]}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                gap: 12,
                paddingVertical: 6,
                paddingHorizontal: 12,
                borderRadius: 18,
                backgroundColor: isDarkMode ? "rgba(159, 167, 255, 0.16)" : "rgba(23, 32, 51, 0.08)",
              }}
            >
              {contextActions.map((action) => {
                const color = action.destructive ? "#EF4444" : navColors.active;
                return (
                  <Pressable
                    key={action.key}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      action.onPress();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={action.label ?? action.key}
                    style={{
                      alignItems: "center",
                      justifyContent: "center",
                      paddingVertical: 4,
                      paddingHorizontal: 8,
                      borderRadius: 12,
                      backgroundColor: action.destructive ? "rgba(239,68,68,0.12)" : "transparent",
                    }}
                  >
                    <AppIcon name={action.icon as any} size={18} color={color} />
                    {action.label && (
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "600",
                          color,
                          marginTop: 2,
                        }}
                      >
                        {action.label}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        )}

        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
          }}
        >
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const label =
              options.tabBarLabel !== undefined
                ? options.tabBarLabel
                : options.title !== undefined
                ? options.title
                : route.name;
            const labelText =
              typeof label === "string"
                ? label
                : typeof label === "function"
                ? route.name
                : route.name;

            const onPress = () => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: "tabLongPress",
                target: route.key,
              });
            };

            if (route.name === "Community") {
              return (
                <View
                  key={route.key}
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "flex-end",
                    paddingBottom: 0,
                    marginHorizontal: 2,
                  }}
                >
                  <PulsingFCButton onPress={onPress} onLongPress={onLongPress} isActive={isFocused} />
                </View>
              );
            }

            let customIconName: "home" | "billchop" | "chore" | "wallet" = "home";
            if (route.name === "Dashboard") customIconName = "home";
            else if (route.name === "Billchop") customIconName = "billchop";
            else if (route.name === "Chores") customIconName = "chore";
            else if (route.name === "PersonalFinance") customIconName = "wallet";

            const iconColor = isFocused ? navColors.active : navColors.inactive;

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityLabel={labelText}
                accessibilityState={isFocused ? { selected: true } : {}}
                onPress={onPress}
                onLongPress={onLongPress}
                style={({ pressed }) => [
                  {
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "flex-end",
                    paddingVertical: 2,
                    marginHorizontal: 2,
                  },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <View
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderRadius: 16,
                    backgroundColor: isFocused ? navColors.pillBackground : "transparent",
                    transform: [{ translateY: isFocused ? -4 : 0 }],
                  }}
                >
                  <AppIcon customName={customIconName} size={isFocused ? 24 : 20} color={iconColor} />
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "600",
                      marginTop: 2,
                      color: iconColor,
                      fontFamily: Platform.OS === "ios" ? "SF Pro Text" : "sans-serif-medium",
                      letterSpacing: 0.3,
                    }}
                    >
                    {labelText}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
};

// Custom FC Icon Component for Finora Community
const FinoraCommunityIcon = ({ size = 24, color = "#FFFFFF" }: { size?: number; color?: string }) => (
  <View style={{ alignItems: 'center', justifyContent: 'center' }}>
    {/* FC Shield Design */}
    <View style={{
      width: size * 0.8,
      height: size * 0.9,
      backgroundColor: 'transparent',
      position: 'relative',
    }}>
      {/* Shield Background */}
      <View style={{
        width: size * 0.8,
        height: size * 0.9,
        backgroundColor: color,
        borderRadius: size * 0.1,
        borderTopLeftRadius: size * 0.4,
        borderTopRightRadius: size * 0.4,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {/* FC Text */}
        <Text style={{
          color: color === '#FFFFFF' ? '#8B5CF6' : '#FFFFFF',
          fontSize: size * 0.4,
          fontWeight: '900',
          letterSpacing: -0.5,
        }}>
          FC
        </Text>
      </View>
      
      {/* Shield Highlight */}
      <View style={{
        position: 'absolute',
        top: size * 0.05,
        left: size * 0.05,
        width: size * 0.2,
        height: size * 0.2,
        backgroundColor: 'rgba(255,255,255,0.3)',
        borderRadius: size * 0.1,
      }} />
    </View>
  </View>
);

// Pulsing FC Button Component - Always pulsing to be the highlight
const PulsingFCButton = ({
  onPress,
  onLongPress,
  isActive,
}: {
  onPress: () => void;
  onLongPress?: () => void;
  isActive: boolean;
}) => {
  const { colors } = useTheme();
  const navColors = colors.nav.bottomBar;
  const pulseScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.55);
  const reduceMotion = useProfileStore((state) => state.settings.accessibility?.reduceMotion ?? false);

  const glowColor = navColors.glow;
  const gradientStops = toGradientTuple(navColors.fabGradient, ['#5B8DEF', '#7B9CF6']);
  const fabBorder = navColors.fabBorder;
  const baseGlow = reduceMotion ? 0.35 : 0.55;

  React.useEffect(() => {
    if (!isActive || reduceMotion) {
      pulseScale.value = withTiming(1, { duration: 200 });
      glowOpacity.value = withTiming(baseGlow, { duration: 200 });
      return;
    }

    pulseScale.value = withRepeat(
      withTiming(1.15, { duration: 1600 }),
      -1,
      true
    );
    glowOpacity.value = withRepeat(
      withTiming(1, { duration: 1600 }),
      -1,
      true
    );
  }, [isActive, reduceMotion, baseGlow]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessible
      accessibilityRole="button"
      accessibilityLabel="Open Finora Community hub"
      accessibilityHint="Navigates to the community screen"
      style={({ pressed }) => [
        {
          alignItems: "center",
          justifyContent: "center",
          width: 68,
          height: 68,
          borderRadius: 34,
          marginTop: -26,
          backgroundColor: "transparent",
        },
        pressed && {
          opacity: 0.9,
        },
      ]}
    >
      {/* Enhanced Outer Glow Ring with Pulse */}
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 82,
            height: 82,
            borderRadius: 41,
            borderWidth: 2,
            borderColor: glowColor,
          },
          glowStyle,
          pulseStyle,
        ]}
      />
      
      {/* Secondary Glow Ring */}
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 92,
            height: 92,
            borderRadius: 46,
            borderWidth: 2,
            borderColor: glowColor,
          },
          glowStyle,
        ]}
      />
      
      {/* Main Button with Enhanced Gradient */}
      <Animated.View style={pulseStyle}>
        <LinearGradient
          colors={gradientStops}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 2,
            borderColor: fabBorder,
            shadowColor: glowColor,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 10,
            elevation: 10,
          }}
        >
          <FinoraCommunityIcon size={28} color="#FFFFFF" />
        </LinearGradient>
      </Animated.View>

    </Pressable>
  );
};

// Custom Tab Navigator
function MainTabNavigator({
  onDashboardFocus,
  onBillchopFocus,
  onCommunityFocus,
  onChoresFocus,
  onPersonalFocus,
}: TabFocusHandlers) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const navColors = colors.nav.bottomBar;
  const surfaceColor = colors.surface;

  return (
    <Tab.Navigator
      tabBar={(props) => (
        <ImmersiveTabBar
          {...props}
          navColors={navColors}
          insets={insets}
          isDarkMode={isDark}
          surfaceColor={surfaceColor}
        />
      )}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          height: 0,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: "Home" }}
        listeners={() => ({
          focus: () => {
            onDashboardFocus();
          },
        })}
      />
      <Tab.Screen
        name="Billchop"
        component={BillchopScreen}
        options={{ title: "Billchop" }}
        listeners={() => ({
          focus: () => {
            onBillchopFocus();
          },
        })}
      />
      
      {/* Enhanced FC Button with Pulse Animation - Always Highlighted */}
      <Tab.Screen
        name="Community"
        component={EnhancedCommunityScreen}
        options={{
          title: "",
        }}
        listeners={() => ({
          focus: () => {
            onCommunityFocus();
          },
        })}
      />
      
      <Tab.Screen
        name="Chores"
        component={ChoresScreen}
        options={{ title: "Chores" }}
        listeners={() => ({
          focus: () => {
            onChoresFocus();
          },
        })}
      />
      <Tab.Screen
        name="PersonalFinance"
        component={PersonalScreen}
        options={{ title: "Finance" }}
        listeners={() => ({
          focus: () => {
            onPersonalFocus();
          },
        })}
      />
    </Tab.Navigator>
  );
}

// ULTIMATE NUCLEAR OPTION: Main App Navigator - completely static without problematic components
export default function AppNavigator() {
  const { isAuthenticated, currentUser, attemptAutoLogin, isAutoLoginEnabled } = useAuthStore();
  const [booting, setBooting] = React.useState(true);
  const { colors } = useTheme();
  const dataPrimedRef = React.useRef({
    expenses: false,
    community: false,
    chores: false,
    friends: false,
  });
  const dataPrimingRef = React.useRef({
    expenses: false,
    community: false,
    chores: false,
    friends: false,
  });

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const enabled = await isAutoLoginEnabled();
        if (enabled && !isAuthenticated && !currentUser) {
          await attemptAutoLogin();
        }
        
        // ✅ PRELOAD: Load all critical services immediately for instant screen access
        // This ensures screens render instantly without lazy loading delays
        // ✅ COMMUNITY LAZY LOAD: communityService is NOT preloaded - it will load only when navigating to Community screen
        if (mounted) {
          Promise.all([
            import('../services/facade/billchopService').catch(() => null),
            import('../services/facade/choresService').catch(() => null),
            import('../services/facade/personalFinanceService').catch(() => null),
            import('../services/facade/groupsService').catch(() => null),
            // ✅ REMOVED: communityService - will load only when navigating to Community screen
            import('../services/facade/friendsService').catch(() => null),
          ]).then(async (modules) => {
            if (mounted) {
              console.log('✅ Critical services preloaded');
              
              // ✅ CLEANUP: Remove test/demo groups to stop permission warnings
              try {
                const groupsModule = modules[3] as typeof import('../services/facade/groupsService') | null;
                if (groupsModule && currentUser?.id) {
                  const { groupsService } = groupsModule;
                  const deletedGroups = await groupsService.records.cleanup(currentUser.id);
                  if (Array.isArray(deletedGroups) && deletedGroups.length > 0) {
                    console.log(`✅ Cleaned up ${deletedGroups.length} demo/test groups`);
                  }
                }
              } catch (error) {
                // Silently fail - cleanup is not critical
                console.warn('⚠️ Failed to cleanup demo groups:', error);
              }
            }
          }).catch(() => {
            // Silently fail - services will load on demand
          });
        }
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const ensureExpenseDataPrimed = React.useCallback(async () => {
    if (!isAuthenticated || !currentUser?.id) {
      return;
    }
    if (dataPrimedRef.current.expenses || dataPrimingRef.current.expenses) {
      return;
    }

    dataPrimingRef.current.expenses = true;
    try {
      const { subscribeCoreData, reconcileLocalData } = await import('../utils/subscriptionCoordinator');
      subscribeCoreData(currentUser.id).catch((error) => {
        console.warn('⚠️ Failed to subscribe to core data:', error);
      });
      await reconcileLocalData(currentUser.id);

      const { usePersonalFinanceStore } = await import('../state/stores/usePersonalFinanceStore');
      const { useGroupStore } = await import('../state/stores/useGroupStore');
      const personalFinanceStore = usePersonalFinanceStore.getState();
      const groupStore = useGroupStore.getState();

      await Promise.allSettled([
        groupStore.loadGroupsFromFirebase(currentUser.id),
      ]);
      dataPrimedRef.current.expenses = true;
    } catch (error) {
      console.warn('⚠️ Failed to stage expense data:', error);
    } finally {
      dataPrimingRef.current.expenses = false;
    }
  }, [isAuthenticated, currentUser?.id]);

  // ✅ COMMUNITY LAZY LOAD: Community data priming is now deferred until navigation to Community screen
  // This function is only called when navigating to Community screen (via handleCommunityFocus)
  const ensureCommunityDataPrimed = React.useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    if (dataPrimedRef.current.community || dataPrimingRef.current.community) {
      return;
    }

    dataPrimingRef.current.community = true;
    try {
      // ✅ LAZY LOAD: Only load community data when actually navigating to Community screen
      const { loadCommunityOverview } = await import('../state/stores/communityDataLoader');
      await loadCommunityOverview();
      dataPrimedRef.current.community = true;
    } catch (error) {
      console.warn('⚠️ Failed to stage community data:', error);
    } finally {
      dataPrimingRef.current.community = false;
    }
  }, [isAuthenticated]);

  const ensureChoreDataPrimed = React.useCallback(async () => {
    if (!isAuthenticated || !currentUser?.id) {
      return;
    }
    if (dataPrimedRef.current.chores || dataPrimingRef.current.chores) {
      return;
    }

    dataPrimingRef.current.chores = true;
    try {
      const { useChoreStore } = await import('../state/useChoreStore');
      const choreStore = useChoreStore.getState();
      await choreStore.loadChoresFromFirebase(currentUser.id);
      dataPrimedRef.current.chores = true;
    } catch (error) {
      console.warn('⚠️ Failed to stage chore data:', error);
    } finally {
      dataPrimingRef.current.chores = false;
    }
  }, [isAuthenticated, currentUser?.id]);

  const ensureFriendsDataPrimed = React.useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    if (dataPrimedRef.current.friends || dataPrimingRef.current.friends) {
      return;
    }

    dataPrimingRef.current.friends = true;
    try {
      const { useFriendsStore } = await import('../state/stores/useFriendsStore');
      const friendsStore = useFriendsStore.getState();
      await friendsStore.loadFriendsFromFirebase();
      dataPrimedRef.current.friends = true;
    } catch (error) {
      console.warn('⚠️ Failed to stage friend data:', error);
    } finally {
      dataPrimingRef.current.friends = false;
    }
  }, [isAuthenticated]);

  React.useEffect(() => {
    dataPrimedRef.current = {
      expenses: false,
      community: false,
      chores: false,
      friends: false,
    };
    dataPrimingRef.current = {
      expenses: false,
      community: false,
      chores: false,
      friends: false,
    };

    if (!isAuthenticated) {
      import('../utils/subscriptionCoordinator').then(({ cleanupAllSubscriptions }) => {
        cleanupAllSubscriptions();
      }).catch((error) => {
        console.warn('Failed to cleanup subscriptions:', error);
      });
    }
  }, [isAuthenticated, currentUser?.id]);

  const handleDashboardFocus = React.useCallback(() => {
    ensureExpenseDataPrimed();
    ensureFriendsDataPrimed();
  }, [ensureExpenseDataPrimed, ensureFriendsDataPrimed]);

  const handleBillchopFocus = React.useCallback(() => {
    ensureExpenseDataPrimed();
    // ✅ MEMORY OPTIMIZATION: Preload services for billchop screens
    preloadScreenServices('BillchopCreate').catch(() => {});
  }, [ensureExpenseDataPrimed]);

  const handleCommunityFocus = React.useCallback(() => {
    ensureCommunityDataPrimed();
    ensureFriendsDataPrimed();
    // ✅ MEMORY OPTIMIZATION: Preload services for community screens
    preloadScreenServices('Community').catch(() => {});
  }, [ensureCommunityDataPrimed, ensureFriendsDataPrimed]);

  const handleChoresFocus = React.useCallback(() => {
    ensureChoreDataPrimed();
  }, [ensureChoreDataPrimed]);

  const handlePersonalFocus = React.useCallback(() => {
    ensureExpenseDataPrimed();
    ensureFriendsDataPrimed();
    // ✅ MEMORY OPTIMIZATION: Preload services for personal finance screens
    preloadScreenServices('Personal').catch(() => {});
  }, [ensureExpenseDataPrimed, ensureFriendsDataPrimed]);

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>Loading...</Text>
      </View>
    );
  }

  return (
    <>
    <Stack.Navigator
        initialRouteName={isAuthenticated ? "MainTabs" : "UnifiedLogin"}
        screenOptions={{
          headerShown: false,
          presentation: "modal",
        }}
      >
        {/* Main Tab Navigator */}
        <Stack.Screen name="MainTabs">
          {() => (
            <MainTabNavigator
              onDashboardFocus={handleDashboardFocus}
              onBillchopFocus={handleBillchopFocus}
              onCommunityFocus={handleCommunityFocus}
              onChoresFocus={handleChoresFocus}
              onPersonalFocus={handlePersonalFocus}
            />
          )}
        </Stack.Screen>

      {/* Main App Screens */}
      <Stack.Screen 
        name="BillchopCreate" 
        component={BillchopCreateScreen}
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "slide_from_bottom",
        }}
        listeners={() => ({
          focus: () => {
            // ✅ MEMORY OPTIMIZATION: Preload services when screen is focused
            preloadScreenServices('BillchopCreate').catch(() => {});
          },
        })}
      />
      <Stack.Screen
        name="ExpenseTemplates" 
        component={ExpenseTemplatesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="PersonalFinanceTemplates"
        component={PersonalFinanceTemplatesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ReminderTemplates"
        component={ReminderTemplatesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RideTemplates"
        component={RideTemplatesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ScheduledRides"
        component={ScheduledRidesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ChoreTemplates"
        component={ChoreTemplatesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ChoreVerification" 
        component={ChoreVerificationScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ChoreHistory" 
        component={ChoreHistoryScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RecurringChores" 
        component={RecurringChoresScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RecurringExpenses" 
        component={RecurringExpensesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen 
        name="ChoreCreate" 
        component={ChoreCreateScreen}
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "slide_from_bottom",
        }}
      />
      <Stack.Screen 
        name="ChoreDetail" 
        component={ChoreDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="SettleUp"
        component={SettleUpScreen}
        options={{
          headerShown: false,
        }}
        listeners={() => ({
          focus: () => {
            // ✅ MEMORY OPTIMIZATION: Preload services when screen is focused
            preloadScreenServices('SettleUp').catch(() => {});
          },
        })}
      />
      <Stack.Screen name="Analytics" component={AnalyticsScreen} />
      <Stack.Screen name="FinancialHealth" component={FinancialHealthScreen} />
      <Stack.Screen 
        name="CommunitySearch" 
        component={CommunitySearchScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="CommunityCreation" 
        component={CommunityCreationRouter}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="DraftsList" 
        component={DraftsListScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="PrivacySettings" 
        component={PrivacySettingsScreen}
        options={{ headerShown: false }}
      />

      {/* ExpensesScreen Ecosystem - Detail Screens */}
      <Stack.Screen
        name="ExpenseDetail"
        component={ExpenseDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="GroupDetail"
        component={GroupDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="FriendDetail"
        component={FriendDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CreateGroup"
        component={CreateGroupScreen}
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "slide_from_bottom",
        }}
      />
      <Stack.Screen
        name="FriendRequests"
        component={FriendRequestsScreen}
        options={{
          headerShown: false,
        }}
      />

      {/* Community Detail Screens */}
      <Stack.Screen 
        name="SavedItems" 
        component={SavedItemsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="UnifiedCommunityDetail"
        component={UnifiedCommunityDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ModerationQueue"
        component={ModerationQueueScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="ReceiptScan"
        component={UniversalReceiptScanScreen}
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "slide_from_bottom",
        }}
      />

      {/* Utility Screens */}
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerShown: false,
        }}
      />


      <Stack.Screen
        name="AddFriend"
        component={AddFriendScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="UserAccount"
        component={UserAccountScreen}
        options={{
          headerShown: false,
          title: "Account Settings",
        }}
      />
      <Stack.Screen
        name="SecuritySettings"
        component={SecuritySettingsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="AccessibilitySettings"
        component={AccessibilitySettingsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RideLogger"
        component={RideLoggerScreen}
        options={{
          headerShown: false,
        }}
      />
      
      <Stack.Screen
        name="RideHistory"
        component={RideshareHistoryScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RiderManager"
        component={RiderManagerScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RideDetails"
        component={RideDetailsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CreateRide"
        component={CreateRideScreen}
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "slide_from_bottom",
        }}
      />

      <Stack.Screen
        name="NotificationCenter"
        component={NotificationCenterScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="Search"
        component={SearchScreen}
        options={{
          headerShown: false,
        }}
      />


      <Stack.Screen
        name="MySpace"
        component={MySpaceScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="UserGuide"
        component={UserGuideScreen}
        options={{
          headerShown: false,
        }}
      />
      
      <Stack.Screen
        name="HelpCenter"
        component={HelpCenterScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CommunityGuidelines"
        component={CommunityGuidelinesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CommunityPreferences"
        component={CommunityPreferencesScreen}
        options={{
          headerShown: false,
        }}
      />
      
      <Stack.Screen
        name="AIChat"
        component={EnhancedAIChatScreen}
        options={{
          headerShown: false,
          title: "AI Chat Assistant",
        }}
        listeners={() => ({
          focus: () => {
            // ✅ MEMORY OPTIMIZATION: Preload services when screen is focused
            preloadScreenServices('EnhancedAIChat').catch(() => {});
          },
        })}
      />
      
      <Stack.Screen
        name="FinancialCoach"
        component={FinancialCoachScreen}
        options={{
          headerShown: false,
          title: "Financial Coach",
        }}
        listeners={() => ({
          focus: () => {
            // ✅ MEMORY OPTIMIZATION: Preload services when screen is focused
            preloadScreenServices('FinancialCoach').catch(() => {});
          },
        })}
      />
      
      <Stack.Screen
        name="CurrencySelection"
        component={CurrencySelectionScreen}
        options={{
          headerShown: true,
          title: "Currency Selection",
        }}
      />
      
      <Stack.Screen
        name="MyPosts"
        component={MyPostsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="MyListings"
        component={MyListingsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="WelcomeOnboarding"
        component={WelcomeOnboardingScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="UnifiedLogin"
        component={UnifiedLoginScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Budget and Goal Management Screens */}
      <Stack.Screen
        name="BudgetManager"
        component={BudgetManagerScreen}
        options={{
          headerShown: true,
          title: "Budget Manager",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="GoalManager"
        component={GoalManagerScreen}
        options={{
          headerShown: true,
          title: "Goal Manager",
          presentation: "modal",
        }}
      />

      {/* ===== NEWLY WIRED SCREENS (Option B - Critical Features) ===== */}
      
      {/* Chore Management */}
      <Stack.Screen
        name="EditChore"
        component={EditChoreScreen}
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      
      {/* Communication - One-on-one Chat */}
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Communication - Messaging Inbox */}
      <Stack.Screen
        name="Inbox"
        component={InboxScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Onboarding - Post-signup Checklist */}
      <Stack.Screen
        name="OnboardingChecklist"
        component={OnboardingChecklistScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Legal - Terms & Privacy */}
      <Stack.Screen
        name="TermsOfService"
        component={TermsOfServiceScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Split Expenses - Transaction History with Search/Filter */}
      <Stack.Screen
        name="ExpenseHistory"
        component={ExpenseHistoryScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Settlement Confirmation - NEW */}
      <Stack.Screen
        name="SettlementHistory"
        component={SettlementHistoryScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="SettlementConfirmation"
        component={SettlementConfirmationScreen}
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      
      {/* Reminders Screen */}
      <Stack.Screen
        name="Reminders"
        component={RemindersScreen}
        options={{
          headerShown: false,
        }}
      />
      
    </Stack.Navigator>
    {/* Floating AI Chat Button - Appears on all screens */}
    <FloatingAIChatButton />
    </>
  );
}
