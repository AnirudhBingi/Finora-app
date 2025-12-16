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
import { useUnifiedHealthScore } from '../hooks/useUnifiedHealthScore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useChoreStore } from '../state/useChoreStore';
import { useRideLoggerStore } from '../state/useRideLoggerStore';
import { useCommunityPostsStore } from '../state/stores/useCommunityPostsStore';
import { useCommunityMarketplaceStore } from '../state/stores/useCommunityMarketplaceStore';
import { useCommunityRoomsStore } from '../state/stores/useCommunityRoomsStore';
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
import { QuickActionCard } from '../components/QuickActionCard';
import { LocalHomeToggle } from '../components/LocalHomeToggle';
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
  const budgets = usePersonalFinanceStore((state) => state.budgets);
  const financialGoals = usePersonalFinanceStore((state) => state.financialGoals);
  const { expenses: sharedExpenses, getTotalOwed, getTotalOwing } = useSharedExpenseStore();
  const { friends } = useFriendsStore();
  const { groups } = useGroupStore();
  const { chores, rides } = useChoreStore();
  const { favoriteRiders } = useRideLoggerStore();
  const { settings } = useProfileStore();
  
  // Community stores
  const communityPosts = useCommunityPostsStore((state) => state.posts);
  const marketplaceItems = useCommunityMarketplaceStore((state) => state.items);
  const roomListings = useCommunityRoomsStore((state) => state.roomListings);
  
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
  const [personalFinanceMode, setPersonalFinanceMode] = useState<'local' | 'home'>('local');

  // Calculate balances for health score
  const owesYou = useMemo(() => userId ? getTotalOwed(userId, friends) : 0, [userId, friends, getTotalOwed]);
  const youOwe = useMemo(() => userId ? getTotalOwing(userId, friends) : 0, [userId, friends, getTotalOwing]);

  // Filter data by selected mode
  // Handle undefined/null isHomeCountry values - undefined/null means local (default)
  const isHomeCountry = personalFinanceMode === 'home';
  const modePersonalExpenses = useMemo(() => 
    personalExpenses.filter(e => {
      if (e.userId !== userId) return false;
      // If isHomeCountry is undefined/null, treat as local (false)
      const expenseIsHome = e.isHomeCountry === true;
      return expenseIsHome === isHomeCountry;
    }),
    [personalExpenses, userId, personalFinanceMode]
  );
  const modeBudgets = useMemo(() => {
    const filtered = budgets.filter(b => {
      if (b.userId !== userId || b.isActive === false) return false;
      // If isHomeCountry is undefined/null, treat as local (false)
      // For local mode (isHomeCountry = false), include budgets where isHomeCountry is false or undefined
      // For home mode (isHomeCountry = true), only include budgets where isHomeCountry is explicitly true
      if (isHomeCountry) {
        return b.isHomeCountry === true;
      } else {
        return b.isHomeCountry !== true; // Includes false, undefined, null
      }
    });
    
    // Debug logging
    if (__DEV__) {
      console.log('🔍 Budget Filtering:', {
        mode: personalFinanceMode,
        isHomeCountry,
        totalBudgets: budgets.length,
        filteredCount: filtered.length,
        budgets: budgets.map(b => ({ 
          id: b.id, 
          title: b.title,
          isHomeCountry: b.isHomeCountry,
          isActive: b.isActive,
          userId: b.userId 
        })),
        filtered: filtered.map(b => ({ id: b.id, title: b.title, isHomeCountry: b.isHomeCountry })),
      });
    }
    
    return filtered;
  }, [budgets, userId, personalFinanceMode]);
  const modeGoals = useMemo(() => 
    financialGoals.filter(g => {
      if (g.userId !== userId || !g.isActive || g.status !== 'active') return false;
      // If isHomeCountry is undefined/null, treat as local (false)
      const goalIsHome = g.isHomeCountry === true;
      return goalIsHome === isHomeCountry;
    }),
    [financialGoals, userId, personalFinanceMode]
  );

  // Financial Health Score for current mode
  const { healthScore: modeHealthScore } = useUnifiedHealthScore({
    personalExpenses: modePersonalExpenses,
    budgets: modeBudgets,
    goals: modeGoals,
    sharedExpenses,
    userId: userId || '',
    owesYou,
    youOwe,
  });

  // Calculate card data - filtered by selected mode
  // Use useMemo to recalculate when mode or data changes
  const cardDataCache = useMemo(() => {
    if (!userId) return {};
    
    const data: Record<string, any> = {};
    
    // Financial Health
    const healthScore = modeHealthScore?.overall || 0;
    data.financialHealth = { progress: healthScore };
    
    // Financial Coach - Sparkline
    const baseScore = healthScore;
    const sparklineData = Array.from({ length: 7 }, (_, i) => {
      const variation = (Math.random() - 0.5) * 0.2;
      return Math.max(0, Math.min(1, (baseScore / 100) + variation));
    });
    data.financialCoach = { sparklineData };
    
    // Analytics - Bar Chart
    const userExpenses = modePersonalExpenses.filter(e => e.type === 'expense');
    const categoryTotals = userExpenses.reduce((acc, exp) => {
      const cat = exp.category || 'Other';
      acc[cat] = (acc[cat] || 0) + exp.amount;
      return acc;
    }, {} as Record<string, number>);
    const topCategories = Object.entries(categoryTotals)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([, amount]) => amount);
    if (topCategories.length > 0) {
      const maxAmount = Math.max(...topCategories, 1);
      const barChartData = topCategories.map(amount => amount / maxAmount);
      data.analytics = { barChartData };
    }
    
    // Budgets - Show count instead of percentage (always show, even if 0)
    data.budgets = { count: modeBudgets.length };
    
    // Goals - Show count instead of percentage (always show, even if 0)
    data.goals = { count: modeGoals.length };
    
    // Billchop cards data
    // Settle Up - Show net balance (owed to you - you owe)
    const totalOwed = userId ? getTotalOwed(userId, friends) : 0;
    const totalOwing = userId ? getTotalOwing(userId, friends) : 0;
    const netBalance = totalOwed - totalOwing;
    data.settleUp = { balance: netBalance };
    
    // History - Show expense count
    const expenseCount = sharedExpenses.filter(e => !e.isDraft).length;
    data.history = { count: expenseCount };
    
    // Groups - Show group count
    const groupCount = groups.length;
    data.groups = { count: groupCount };
    
    // Chores cards data
    // Chore History - Show completed chores count
    const completedChoresCount = chores.filter(c => c.status === 'completed').length;
    data.choreHistory = { count: completedChoresCount };
    
    // Chore Verification - Show pending verifications count
    const userGroups = groups.filter(g => userId && g.members.includes(userId));
    const groupIds = userGroups.map(g => g.id);
    const pendingVerificationsCount = chores.filter(chore => 
      chore.verificationStatus === 'pending' &&
      chore.status === 'completed' &&
      (groupIds.includes(chore.groupId) || chore.createdBy === userId) &&
      chore.completedBy !== userId
    ).length;
    data.choreVerification = { count: pendingVerificationsCount };
    
    // Recurring Chores - Show recurring chores count
    const recurringChoresCount = chores.filter(c => c.isRecurring === true).length;
    data.recurringChores = { count: recurringChoresCount };
    
    // Rideshare cards data
    // Ride History - Show rideshare expenses count
    const rideshareExpenses = sharedExpenses.filter(e => 
      !e.isDraft && 
      (e.isRideShare || e.category === 'transportation')
    );
    const ridesCount = rideshareExpenses.length;
    data.rideHistory = { count: ridesCount };
    
    // Riders - Show favorite riders count
    const activeRidersCount = favoriteRiders.filter(r => r.isActive !== false).length;
    data.riders = { count: activeRidersCount };
    
    // Community cards data
    // My Posts - Show user's posts count
    const myPostsCount = userId ? communityPosts.filter(p => p.userId === userId).length : 0;
    data.myPosts = { count: myPostsCount };
    
    // Saved Items - Count saved items across all community content types
    let savedItemsCount = 0;
    if (userId) {
      // Check saved posts
      savedItemsCount += communityPosts.filter((p: any) => {
        if (p.savedBy && typeof p.savedBy === 'object' && !Array.isArray(p.savedBy)) {
          return p.savedBy[userId] === true;
        }
        if (Array.isArray(p.savedBy)) {
          return p.savedBy.includes(userId);
        }
        return false;
      }).length;
      
      // Check saved marketplace items
      savedItemsCount += marketplaceItems.filter((item: any) => {
        if (item.savedBy && typeof item.savedBy === 'object' && !Array.isArray(item.savedBy)) {
          return item.savedBy[userId] === true;
        }
        if (Array.isArray(item.savedBy)) {
          return item.savedBy.includes(userId);
        }
        return false;
      }).length;
      
      // Check saved room listings
      savedItemsCount += roomListings.filter((room: any) => {
        if (room.savedBy && typeof room.savedBy === 'object' && !Array.isArray(room.savedBy)) {
          return room.savedBy[userId] === true;
        }
        if (Array.isArray(room.savedBy)) {
          return room.savedBy.includes(userId);
        }
        return false;
      }).length;
    }
    data.savedItems = { count: savedItemsCount };
    
    return data;
  }, [userId, modeHealthScore, modePersonalExpenses, modeBudgets, modeGoals, sharedExpenses, friends, groups, chores, favoriteRiders, communityPosts, marketplaceItems, roomListings, getTotalOwed, getTotalOwing]);

  const getCardData = useCallback((cardType?: string) => {
    if (!userId || !cardType) return undefined;
    return cardDataCache[cardType];
  }, [userId, cardDataCache]);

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
                  case 'FinancialHealth':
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
          onPress={() => navigation.navigate('FinancialHealth')}
          onLocalPress={() => navigation.navigate('PersonalFinance', { selectedMode: 'local', initialTab: 'overview' })}
          onHomePress={() => navigation.navigate('PersonalFinance', { selectedMode: 'home', initialTab: 'overview' })}
          onOwesYouPress={() => navigation.navigate('SettleUp', {})}
          onYouOwePress={() => navigation.navigate('SettleUp', {})}
          onMoneyFlowPress={() => navigation.navigate('FinancialHealth')}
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
                action={section.id === 'personalFinance' ? (
                  <LocalHomeToggle 
                    selectedMode={personalFinanceMode} 
                    onModeChange={setPersonalFinanceMode} 
                  />
                ) : undefined}
              />
              
              {/* Quick Action Buttons (for Personal Finance - Add Expense, Add Income, etc.) */}
              {section.quickActions && section.quickActions.length > 0 && (
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  contentContainerStyle={{ paddingVertical: 10, paddingBottom: section.actions.length > 0 ? 6 : 10 }}
                >
                  {section.quickActions.map(action => {
                    // Update navigation params to use selected mode for Personal Finance
                    const updatedAction = section.id === 'personalFinance' && action.route
                      ? {
                          ...action,
                          onPress: () => {
                            const existingParams = action.params || {};
                            // For BudgetManager and GoalManager, update selectedMode
                            if (action.route === ROUTES.BUDGET_MANAGER || action.route === ROUTES.GOAL_MANAGER) {
                              navigation.navigate(action.route as any, {
                                ...existingParams,
                                selectedMode: personalFinanceMode,
                              });
                            } else {
                              // For Personal Finance route, update selectedMode
                              navigation.navigate(action.route as any, {
                                ...existingParams,
                                selectedMode: personalFinanceMode,
                              });
                            }
                          },
                        }
                      : action;
                    return <QuickActionButton key={action.title} {...updatedAction} />;
                  })}
                </ScrollView>
              )}
              
              {/* Feature Cards or Regular Buttons */}
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                contentContainerStyle={{ 
                  paddingVertical: section.id === 'personalFinance' ? 12 : 12,
                  paddingHorizontal: section.id === 'personalFinance' ? 4 : 0,
                  paddingTop: section.quickActions && section.quickActions.length > 0 ? 8 : 12,
                }}
              >
                {section.actions.map(action => {
                  // Use card design for Personal Finance and Billchop feature cards
                  if ((section.id === 'personalFinance' || section.id === 'billchop' || section.id === 'chores' || section.id === 'rideshare' || section.id === 'community') && action.description && action.iconComponent) {
                    // Create larger icon for card (38px, white color)
                    const IconComponent = action.iconComponent;
                    const CardIcon = React.createElement(IconComponent, { 
                      size: 38, 
                      color: 'white' 
                    });
                    
                    // Update navigation to include selectedMode for Personal Finance routes
                    const handleCardPress = () => {
                      // Check if this is a Personal Finance route (Budgets or Goals)
                      if (action.route && (action.route === ROUTES.PERSONAL_FINANCE || action.cardType === 'budgets' || action.cardType === 'goals')) {
                        const existingParams = action.params || {};
                        navigation.navigate(action.route as any, {
                          ...existingParams,
                          selectedMode: personalFinanceMode,
                        });
                      } else {
                        // For other routes (Financial Coach, Health, Analytics), use default navigation
                        action.onPress();
                      }
                    };
                    
                    const cardData = getCardData(action.cardType);
                    
                    // Debug logging (remove in production)
                    if (__DEV__ && action.cardType === 'budgets') {
                      console.log('📊 Budget Card Data:', {
                        cardType: action.cardType,
                        mode: personalFinanceMode,
                        modeBudgetsCount: modeBudgets.length,
                        cardData,
                        budgets: modeBudgets.map(b => ({ id: b.id, limit: b.limit, spent: b.spent, isHomeCountry: b.isHomeCountry })),
                      });
                    }
                    
                    return (
                      <QuickActionCard
                        key={`${action.title}-${personalFinanceMode}`} // Force re-render on mode change
                        title={action.title}
                        description={action.description}
                        customIcon={CardIcon}
                        onPress={handleCardPress}
                        color={action.color}
                        cardType={action.cardType}
                        data={cardData}
                      />
                    );
                  }
                  // Use button design for other sections
                  return (
                    <QuickActionButton key={action.title} {...action} />
                  );
                })}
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
