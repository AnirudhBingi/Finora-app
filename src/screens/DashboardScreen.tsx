import React, { useState, useEffect, useCallback, memo, useRef, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../state/useAuthStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { DashboardLayout } from '../components/EnhancedScreenLayout';
import { useComprehensiveBalance, useFormattedBalance } from '../hooks/useComprehensiveBalance';
import { useCashFlowAnalytics } from '../hooks/useCashFlowAnalytics';
import { DashboardHeroCard } from '../components/DashboardHeroCard';
import { 
  BoldCard, 
  SectionHeader
} from '../components/UIComponents';
import { RootStackParamList } from '../types';
import { useTheme } from '../context/ThemeContext';
import { adjustColorForDarkMode, getPresetColor } from '../utils/darkModeColors';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
// Removed EmptyDashboardState - old onboarding removed per user requirements
import OnboardingSuggestionBanner from '../components/OnboardingSuggestionBanner';
import { useOnboardingSuggestions } from '../hooks/useOnboardingSuggestions';
import { usePaymentReminders } from '../hooks/usePaymentReminders';
import { QuickActionButton } from '../components/QuickActionButton';
import ErrorBoundary from '../components/ErrorBoundary';
import { getCurrentUserId } from '../utils/authUtils';
import { MoneyFlowCard } from '../components/MoneyFlowCard';
import { ROUTES } from '../constants/routes';
import { getDashboardActionSections } from '../config/dashboardActions';
import { useDashboardPreferences } from '../hooks/useDashboardPreferences';
import { useFocusEffect } from '@react-navigation/native';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import { usePostOnboardingNavigationStore } from '../state/usePostOnboardingNavigationStore';

// Lazy load heavy dashboard components on-demand
let EnhancedDashboardBudgetCard: React.ComponentType<any> | null = null;
let EnhancedDashboardGoalsCard: React.ComponentType<any> | null = null;

// Pre-import components to avoid null reference errors
// These will be loaded when the dashboard mounts
const loadBudgetCard = async () => {
  if (!EnhancedDashboardBudgetCard) {
    try {
      const module = await import('../components/EnhancedDashboardBudgetCard');
      EnhancedDashboardBudgetCard = module.default;
    } catch (error) {
      console.warn('Failed to load EnhancedDashboardBudgetCard:', error);
    }
  }
  return EnhancedDashboardBudgetCard;
};

const loadGoalsCard = async () => {
  if (!EnhancedDashboardGoalsCard) {
    try {
      const module = await import('../components/EnhancedDashboardGoalsCard');
      EnhancedDashboardGoalsCard = module.default;
    } catch (error) {
      console.warn('Failed to load EnhancedDashboardGoalsCard:', error);
    }
  }
  return EnhancedDashboardGoalsCard;
};


type DashboardScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Component to handle pending navigation after onboarding
function PostOnboardingNavigationHandler({ navigation }: { navigation: DashboardScreenNavigationProp }) {
  const { pendingIntent, clearPendingIntent } = usePostOnboardingNavigationStore();
  
  useEffect(() => {
    if (!pendingIntent) return;
    
    // Wait a brief moment for navigator to be fully ready
    const timer = setTimeout(() => {
      try {
        if (pendingIntent.type === 'AddFriend') {
          navigation.navigate('AddFriend', pendingIntent.params);
        } else if (pendingIntent.type === 'BillchopCreate') {
          navigation.navigate('BillchopCreate', pendingIntent.params);
        }
        clearPendingIntent();
      } catch (error) {
        console.warn('⚠️ Failed to navigate after onboarding:', error);
        clearPendingIntent();
      }
    }, 300);
    
    return () => clearTimeout(timer);
  }, [pendingIntent, navigation, clearPendingIntent]);
  
  return null;
}

const DashboardScreen = memo(function DashboardScreen() {
  const navigation = useNavigation<DashboardScreenNavigationProp>();
  const { currentUser } = useAuthStore();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  const userId = getCurrentUserId();
  
  // Defensive programming: ensure colors are defined
  if (!colors) {
    if (__DEV__) {
      const { devConsole } = require('../utils/consoleCleanup');
      devConsole.warn('DashboardScreen: Theme colors not available');
    }
    return null;
  }
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const { friends } = useFriendsStore();
  const { settings } = useProfileStore();
  
  // Use comprehensive balance calculation
  const { balance: comprehensiveBalance, isLoading: balanceLoading, error: balanceError, refresh: refreshBalance } = useComprehensiveBalance();
  const { formattedTotal, formattedBreakdown } = useFormattedBalance();
  
  // Use real cash flow analytics
  const { cashFlowData, isLoading: cashFlowLoading, error: cashFlowError, refresh: refreshCashFlow } = useCashFlowAnalytics();
  
  // Smart onboarding suggestions
  const { topSuggestion, handleAction: handleSuggestionAction } = useOnboardingSuggestions();
  
  // Payment reminders (using hook for cleaner subscription management)
  const { reminders: activeReminders } = usePaymentReminders(userId || '');
  
  const [refreshing, setRefreshing] = useState(false);
  const [budgetCardComponent, setBudgetCardComponent] = useState<React.ComponentType<any> | null>(null);
  const [goalsCardComponent, setGoalsCardComponent] = useState<React.ComponentType<any> | null>(null);

  // Track dashboard screen view and usage patterns
  useFocusEffect(
    useCallback(() => {
      if (userId) {
        (async () => {
          try {
            await Promise.all([
              advancedFeaturesService.analytics.telemetry.trackScreenView('Dashboard', userId),
              advancedFeaturesService.analytics.telemetry.trackEvent('dashboard_view', {
                userId,
                hasBalance: !!comprehensiveBalance,
                hasReminders: activeReminders.length > 0,
                expenseCount: personalExpenses.length,
                friendCount: friends.length,
              }),
            ]);
          } catch {
            // Non-blocking analytics failure
          }
        })();
      }
    }, [userId, comprehensiveBalance, activeReminders.length, personalExpenses.length, friends.length])
  );

  // Lazy load heavy components when dashboard is visible
  useEffect(() => {
    let isMounted = true;
    
    const loadComponents = async () => {
      try {
        const [BudgetCard, GoalsCard] = await Promise.all([
          loadBudgetCard(),
          loadGoalsCard(),
        ]);
        
        if (isMounted) {
          if (BudgetCard) setBudgetCardComponent(() => BudgetCard);
          if (GoalsCard) setGoalsCardComponent(() => GoalsCard);
        }
      } catch (error) {
        console.warn('Failed to load dashboard components:', error);
      }
    };
    
    loadComponents();
    
    return () => {
      isMounted = false;
    };
  }, []);

  // Debug logging for comprehensive balance (using devConsole for conditional logging)
  useEffect(() => {
    if (comprehensiveBalance && __DEV__) {
      const { devConsole } = require('../utils/consoleCleanup');
      devConsole.log('💰 [Dashboard] Comprehensive Balance Debug:', {
        convertedTotal: comprehensiveBalance.convertedTotal,
        localNet: comprehensiveBalance.breakdown.local.net,
        homeNetConverted: comprehensiveBalance.breakdown.home.convertedToPrimary,
        splitNet: comprehensiveBalance.breakdown.split.net,
        primaryCurrency: comprehensiveBalance.primaryCurrency,
        formattedTotal
      });
    }
  }, [comprehensiveBalance, formattedTotal]);


  const onRefresh = useCallback(async () => {
    if (!userId) {
      return; // ✅ SECURITY: Use authenticated userId
    }

    setRefreshing(true);
    
    try {
      // Refresh comprehensive balance and cash flow analytics
      await Promise.all([
        refreshBalance(),
        refreshCashFlow()
      ]);
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      if (__DEV__) {
        const { devConsole } = require('../utils/consoleCleanup');
        devConsole.error('❌ Dashboard refresh failed:', error);
      }
    } finally {
      setRefreshing(false);
    }
  }, [userId, refreshBalance, refreshCashFlow]); // ✅ SECURITY: Use authenticated userId

  // Dashboard preferences for section visibility and ordering
  const { preferences: dashboardPreferences } = useDashboardPreferences();

  // Helper to adjust action colors for dark mode
  const getAdjustedActionColor = useCallback((color: string) => adjustColorForDarkMode(color, { isDark }), [isDark]);

  // Get action sections from centralized configuration (memoized to prevent recreation)
  // Apply user preferences for visibility and ordering
  const actionSections = useMemo(() => 
    getDashboardActionSections(navigation, getAdjustedActionColor, dashboardPreferences),
    [navigation, getAdjustedActionColor, dashboardPreferences]
  );

  // Removed empty state check - old onboarding removed per user requirements

  return (
    <>
      <PostOnboardingNavigationHandler navigation={navigation} />
      <ErrorBoundary
        resetOnPropsChange={true}
        resetKeys={[userId || 'anonymous']}
        onError={(error, errorInfo) => {
          if (__DEV__) {
            const { devConsole } = require('../utils/consoleCleanup');
            devConsole.error('🚨 Dashboard Error Boundary caught error:', error, errorInfo);
          }
        }}
      >
        <DashboardLayout 
        topBarProps={{
          title: "Finora",
          subtitle: undefined
        }}
      >
        <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ paddingBottom: Math.max(140, (insets?.bottom || 0) + 120) }}
      >
        {/* Smart Onboarding Suggestion Banner */}
        {topSuggestion && (
          <OnboardingSuggestionBanner
            suggestion={topSuggestion}
            onAction={async (screen) => {
              // Track action start
              await handleSuggestionAction(topSuggestion);
              
              // Navigate to screen
              const targetScreen = (screen || topSuggestion.screen) as keyof RootStackParamList | undefined;
              if (targetScreen) {
                // Special handling for currency banner - navigate to Settings and open currency modal
                if (topSuggestion.id === 'onboarding-set-currency') {
                  navigation.navigate('Settings', { openCurrencySection: true });
                  return;
                }
                
                // Suggestions only use a subset of screens that don't require params
                switch (targetScreen) {
                  case 'Billchop':
                  case 'Community':
                  case 'Analytics':
                  case 'SmartInsights':
                  case 'UserGuide':
                  case 'Leaderboard':
                    navigation.navigate(targetScreen);
                    break;
                  case 'Chores':
                    navigation.navigate('Chores', { openAdd: false });
                    break;
                  case 'PersonalFinance':
                    navigation.navigate('PersonalFinance', { selectedMode: 'local' });
                    break;
                  case 'Settings':
                    navigation.navigate('Settings');
                    break;
                  default:
                    navigation.navigate('Dashboard');
                }
              }
            }}
          />
        )}

        {/* NEW: Dashboard Hero Card - Enhanced with Money Flow and Emojis */}
        <DashboardHeroCard
          balance={comprehensiveBalance}
          isLoading={balanceLoading}
          error={balanceError}
          onPress={() => navigation.navigate('SmartInsights')}
          onLocalPress={() => navigation.navigate('PersonalFinance', { selectedMode: 'local', initialTab: 'overview' })}
          onHomePress={() => navigation.navigate('PersonalFinance', { selectedMode: 'home', initialTab: 'overview' })}
          onOwesYouPress={() => navigation.navigate('SettleUp', {})}
          onYouOwePress={() => navigation.navigate('SettleUp', {})}
          onMoneyFlowPress={() => navigation.navigate('SmartInsights')}
          onRetry={refreshBalance}
        />

        <View style={{ paddingHorizontal: 8, marginTop: 8 }}>
          {/* Money Flow Card - Now integrated into Hero Card, keeping this as fallback or for other screens */}

          {/* Quick Action Sections - Rendered from centralized configuration */}
          {actionSections.map((section, index) => (
            <React.Fragment key={section.id}>
              <SectionHeader 
                title={section.title} 
                icon={section.icon} 
                variant="modern" 
                style={index > 0 ? { marginTop: 16 } : undefined}
              />
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                contentContainerStyle={{ paddingVertical: 12 }}
              >
                {section.actions.map(action => (
                  <QuickActionButton key={action.title} {...action} />
                ))}
              </ScrollView>
            </React.Fragment>
          ))}

          {/* Budget Overview - Lazy Loaded */}
          {budgetCardComponent ? (
            React.createElement(budgetCardComponent, { userId })
          ) : (
            <View style={{ marginHorizontal: 8, marginVertical: 12, padding: 20, backgroundColor: colors.surface, borderRadius: 12, alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={{ marginTop: 8, fontSize: 12, color: colors.textSecondary }}>Loading budget...</Text>
            </View>
          )}
    
          {/* Goals Overview - Lazy Loaded */}
          {goalsCardComponent ? (
            React.createElement(goalsCardComponent, { userId, maxGoals: 2 })
          ) : (
            <View style={{ marginHorizontal: 8, marginVertical: 12, padding: 20, backgroundColor: colors.surface, borderRadius: 12, alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={{ marginTop: 8, fontSize: 12, color: colors.textSecondary }}>Loading goals...</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </DashboardLayout>
    </ErrorBoundary>
    </>
  );
});

export default DashboardScreen;
