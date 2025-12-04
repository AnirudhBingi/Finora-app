import React, { useState, useEffect, useCallback, memo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, Platform, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthStore } from '../state/useAuthStore';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { DashboardLayout } from '../components/EnhancedScreenLayout';
import { useComprehensiveBalance, useFormattedBalance } from '../hooks/useComprehensiveBalance';
import { useCashFlowAnalytics } from '../hooks/useCashFlowAnalytics';
import { enhancedCurrencyService } from '../services/EnhancedCurrencyService';
import { ComprehensiveBalanceCard } from '../components/ComprehensiveBalanceCard';
import SmartInsightsCard from '../components/SmartInsightsCard';
import { 
  BoldCard, 
  BoldActionButton, 
  BoldMetricCard, 
  BoldQuickActionGrid,
  BoldFinancialOverview,
  BoldOwesYouCard,
  BoldYouOweCard,
  SectionHeader
} from '../components/UIComponents';
import { MiniDonutChart } from '../components/CustomCharts';
import { RootStackParamList } from '../types';
import { useTheme, getSafeColor, getSafeColorWithAlpha } from '../context/ThemeContext';
import { adjustColorForDarkMode, getPresetColor } from '../utils/darkModeColors';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import EmptyDashboardState from '../components/EmptyDashboardState';
import EmptyBalanceState from '../components/EmptyBalanceState';
import OnboardingSuggestionBanner from '../components/OnboardingSuggestionBanner';
import { smartSuggestionsService, SmartSuggestion } from '../services/smartSuggestionsService';
import HelpTooltip from '../components/HelpTooltip';
import paymentReminderService, { PaymentReminder } from '../services/paymentReminderService';
import EnhancedDashboardGoalsCard from '../components/EnhancedDashboardGoalsCard';
import EnhancedDashboardBudgetCard from '../components/EnhancedDashboardBudgetCard';

type DashboardScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

const DashboardScreen = memo(function DashboardScreen() {
  const navigation = useNavigation<DashboardScreenNavigationProp>();
  const { currentUser, isAuthenticated } = useAuthStore();
  const { colors, isDark } = useTheme();
  
  // Defensive programming: ensure colors are defined
  if (!colors) {
    console.warn('DashboardScreen: Theme colors not available');
    return null;
  }
  const { personalExpenses, expenses, budgets, financialGoals, getUserBalance, getTotalOwed, getTotalOwing } = useExpenseStore();
  const { friends } = useUserStore();
  
  // Use comprehensive balance calculation
  const { balance: comprehensiveBalance, isLoading: balanceLoading, error: balanceError, refresh: refreshBalance } = useComprehensiveBalance();
  const { formattedTotal, formattedBreakdown } = useFormattedBalance();
  
  // Use real cash flow analytics
  const { cashFlowData, isLoading: cashFlowLoading, refresh: refreshCashFlow } = useCashFlowAnalytics();
  
  // Smart onboarding suggestions
  const [topSuggestion, setTopSuggestion] = useState<SmartSuggestion | null>(null);
  
  // Payment reminders
  const [activeReminders, setActiveReminders] = useState<PaymentReminder[]>([]);
  
  const [refreshing, setRefreshing] = useState(false);
  const [showMoneyFlowInfo, setShowMoneyFlowInfo] = useState(false);

  // Load onboarding suggestions
  useEffect(() => {
    if (currentUser?.id) {
      smartSuggestionsService.getOnboardingSuggestions(currentUser.id).then((suggestions) => {
        setTopSuggestion(suggestions[0] || null);
      });
    }
  }, [currentUser?.id]);
  
  // Subscribe to payment reminders
  useEffect(() => {
    if (currentUser?.id) {
      const unsub = paymentReminderService.subscribeToUserReminders(
        currentUser.id,
        setActiveReminders
      );
      return () => unsub();
    }
  }, [currentUser?.id]);

  // Debug logging for comprehensive balance
  useEffect(() => {
    if (comprehensiveBalance) {
      console.log('💰 [Dashboard] Comprehensive Balance Debug:', {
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
    if (!currentUser?.id) {
      return;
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
      console.error('❌ Dashboard refresh failed:', error);
    } finally {
      setRefreshing(false);
    }
  }, [currentUser?.id, refreshBalance, refreshCashFlow]);

  // Helper to adjust action colors for dark mode
  const getAdjustedActionColor = (color: string) => adjustColorForDarkMode(color, { isDark });

  // Enhanced Quick Actions with Bold Design
  // Context-aware: prioritize Settle Up / Collect when balances are non-zero
  const userId = currentUser?.id || '';
  const totalOwedToYou = getTotalOwed(userId, friends);
  const totalYouOwe = getTotalOwing(userId, friends);

  const settleUpAction = {
    title: totalYouOwe > 0 ? "Settle Up" : (totalOwedToYou > 0 ? "Collect" : "Split"),
    subtitle: totalYouOwe > 0 
      ? `You owe $${totalYouOwe.toFixed(0)}` 
      : (totalOwedToYou > 0 ? `Owed $${totalOwedToYou.toFixed(0)}` : "Smart Division"),
    icon: (totalYouOwe > 0 ? "swap-vertical" : (totalOwedToYou > 0 ? "cash" : "git-branch")) as keyof typeof Ionicons.glyphMap,
    color: totalYouOwe > 0 ? getAdjustedActionColor("#F43F5E") : (totalOwedToYou > 0 ? getAdjustedActionColor("#10B981") : getAdjustedActionColor("#06B6D4")),
    onPress: () => navigation.navigate('Billchop'),
  };

  // Define individual actions to render grouped sections
  const captureAction = {
    title: "Capture",
    subtitle: "Scan & Split",
    icon: "scan-circle" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#8B5CF6"),
    onPress: () => navigation.navigate('ReceiptScan'),
  };
  const splitBillAction = {
    title: "Split Bill",
    subtitle: "Create a split",
    icon: "git-branch" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#06B6D4"),
    onPress: () => navigation.navigate('BillchopCreate'),
  };
  const viewHistoryAction = {
    title: "View History",
    subtitle: `${expenses.length} splits`,
    icon: "list" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#8B5CF6"),
    onPress: () => navigation.navigate('ExpenseHistory'),
  };
  const trackAction = {
    title: "Track",
    subtitle: "Monitor Flow",
    icon: "analytics" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#F59E0B"),
    onPress: () => navigation.navigate('SmartInsights'),
  };
  const planAction = {
    title: "Plan",
    subtitle: "Budget Smart",
    icon: "layers" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#EC4899"),
    onPress: () => navigation.navigate('BudgetManager', { selectedMode: 'local' }),
  };
  const choreAction = {
    title: "Add Chore",
    subtitle: "Assign & Schedule",
    icon: "checkbox" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#10B981"),
    onPress: () => navigation.navigate('Chores', { openAdd: true }),
  };
  const rideAction = {
    title: "Rideshare",
    subtitle: "Log a Ride",
    icon: "car" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#3B82F6"),
    onPress: () => navigation.navigate('RideLogger'),
  };
  const manageRidersAction = {
    title: "Manage Riders",
    subtitle: "Rates & favorites",
    icon: "people" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#06B6D4"),
    onPress: () => navigation.navigate('RiderManager'),
  };
  const addFriendAction = {
    title: "Add Friend",
    subtitle: "Connect & Share",
    icon: "person-add" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#F43F5E"),
    onPress: () => navigation.navigate('AddFriend'),
  };
  const communityAction = {
    title: "Community",
    subtitle: "Connect & Share",
    icon: "people" as keyof typeof Ionicons.glyphMap,
    color: getAdjustedActionColor("#6366F1"),
    onPress: () => navigation.navigate('Community'),
  };

  const splitActions = [settleUpAction, captureAction, splitBillAction, viewHistoryAction];
  const personalActions = [trackAction, planAction];
  const choreActions = [choreAction];
  const rideActions = [rideAction, manageRidersAction];
  const communityActions = [addFriendAction, communityAction];

  // Check if user is new (within 3 days) and has no data
  const userCreatedAt = currentUser?.createdAt ? new Date(currentUser.createdAt) : new Date();
  const daysSinceCreation = (Date.now() - userCreatedAt.getTime()) / (1000 * 60 * 60 * 24);
  const isNewUser = daysSinceCreation < 3;
  const hasNoFriends = friends.length === 0;
  const hasNoExpenses = personalExpenses.length === 0;
  const shouldShowEmptyState = isNewUser && hasNoFriends && hasNoExpenses;

  // Smart Goals Display - Show only most important goals
  const getSmartGoals = useCallback(() => {
    if (!userId) return [];

    // Get user's actual goals from the store
    const userGoals = financialGoals.filter(goal => goal.userId === userId);
    
    if (userGoals.length === 0) {
      // Show default goals for new users
      return [
        {
          id: 'safety-net',
          title: "Safety Net",
          value: "$0",
          target: "$5,000",
          progress: 0,
          icon: "shield-checkmark" as keyof typeof Ionicons.glyphMap,
          color: getAdjustedActionColor("#F97316"),
          gradient: [getAdjustedActionColor("#F97316"), getAdjustedActionColor("#F59E0B")],
          onPress: () => navigation.navigate('GoalManager', { selectedMode: 'local' }),
          priority: 10,
          isDefault: true
        },
        {
          id: 'emergency-fund',
          title: "Emergency Fund",
          value: "$0", 
          target: "$3,000",
          progress: 0,
          icon: "medical" as keyof typeof Ionicons.glyphMap,
          color: getAdjustedActionColor("#EF4444"),
          gradient: [getAdjustedActionColor("#EF4444"), getAdjustedActionColor("#DC2626")],
          onPress: () => navigation.navigate('GoalManager', { selectedMode: 'local' }),
          priority: 9,
          isDefault: true
        }
      ];
    }

    // Prioritize goals by:
    // 1. High priority goals first
    // 2. Goals closest to completion (but not completed)
    // 3. Goals with closest deadline
    const prioritizedGoals = userGoals
      .filter(goal => goal.isActive && goal.currentAmount < goal.targetAmount) // Only active, incomplete goals
      .sort((a, b) => {
        // Priority weight
        const priorityWeight = (b.priority || 5) - (a.priority || 5);
        if (priorityWeight !== 0) return priorityWeight;
        
        // Progress weight (closer to completion gets higher priority)
        const progressA = (a.currentAmount / a.targetAmount) * 100;
        const progressB = (b.currentAmount / b.targetAmount) * 100;
        return progressB - progressA;
      })
      .slice(0, 2) // Show maximum 2 goals on dashboard
      .map(goal => ({
        id: goal.id,
        title: goal.title,
        value: `${enhancedCurrencyService.getCurrencySymbol(goal.currency)}${goal.currentAmount.toFixed(0)}`,
        target: `${enhancedCurrencyService.getCurrencySymbol(goal.currency)}${goal.targetAmount.toFixed(0)}`,
        progress: Math.round((goal.currentAmount / goal.targetAmount) * 100),
        icon: (goal.category === 'emergency' ? 'medical' :
               goal.category === 'savings' ? 'shield-checkmark' :
               goal.category === 'investment' ? 'trending-up' :
               goal.category === 'debt' ? 'card' : 'flag') as keyof typeof Ionicons.glyphMap,
        color: getAdjustedActionColor(goal.color || "#3B82F6"),
        gradient: [getAdjustedActionColor(goal.color || "#3B82F6"), getAdjustedActionColor(goal.color || "#3B82F6") + "CC"],
        onPress: () => navigation.navigate('GoalManager', { selectedMode: 'local' }),
        priority: goal.priority || 5,
        isDefault: false
      }));

    return prioritizedGoals;
  }, [userId, financialGoals, navigation, enhancedCurrencyService]);

  const smartGoals = getSmartGoals();

  // Enhanced Recent Activity with Bold Timeline
  const recentActivity = [
    {
      title: "Coffee with Team",
      subtitle: "Split $24.50 • 2 hours ago",
      amount: "-$12.25",
      color: getPresetColor('error', isDark),
      icon: "cafe" as keyof typeof Ionicons.glyphMap,
    },
    {
      title: "Salary Deposit",
      subtitle: "Income • 1 day ago",
      amount: "+$2,500",
      color: getPresetColor('success', isDark),
      icon: "card" as keyof typeof Ionicons.glyphMap,
    },
    {
      title: "Grocery Shopping",
      subtitle: "Split $85.30 • 2 days ago",
      amount: "-$42.65",
      color: getPresetColor('error', isDark),
      icon: "cart" as keyof typeof Ionicons.glyphMap,
    },
  ];

  return (
    <DashboardLayout 
      variant="home"
      topBarProps={{
        title: "Finora",
        subtitle: undefined,
        showBack: false,
        showProfile: true,
        showSettings: true,
        showNotifications: true
      }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Show empty state for new users with no data */}
        {shouldShowEmptyState ? (
          <EmptyDashboardState
            userName={currentUser?.name}
            onAddFriend={() => navigation.navigate('AddFriend')}
            onCreateExpense={() => navigation.navigate('BillchopCreate', { editExpense: undefined })}
            onViewGuide={() => navigation.navigate('UserGuide')}
            onViewChecklist={() => navigation.navigate('OnboardingChecklist')}
          />
        ) : (
          <>
            {/* Smart Onboarding Suggestion Banner */}
            {topSuggestion && (
              <OnboardingSuggestionBanner
                suggestion={{
                  ...topSuggestion,
                  icon: topSuggestion.type === 'action' ? 'flash' : 'bulb',
                  color: topSuggestion.priority === 'urgent' ? getPresetColor('error', isDark) : getPresetColor('primary', isDark),
                  gradient: topSuggestion.priority === 'urgent' 
                    ? [getPresetColor('error', isDark), getAdjustedActionColor('#DC2626')] 
                    : [getAdjustedActionColor('#60A5FA'), getAdjustedActionColor('#A78BFA')],
                  dismissable: topSuggestion.priority !== 'urgent',
                  category: 'profile' as any,
                }}
                onAction={(screen) => {
                  const targetScreen = topSuggestion.metadata?.screen || screen;
                  if (targetScreen) {
                    navigation.navigate(targetScreen as any);
                  }
                }}
                onDismiss={(id) => {
                  console.log('Dismissed suggestion:', id);
                  setTopSuggestion(null);
                }}
              />
            )}

            {/* NEW: Comprehensive Balance Card - Multi-Currency with Integrated Split Cards */}
            <HelpTooltip
              stepId="dashboard-balance"
              position="bottom"
              customMessage="Your total balance across all expenses in all currencies, converted to your primary currency"
            >
              <ComprehensiveBalanceCard
                balance={comprehensiveBalance}
                isLoading={balanceLoading}
                onPress={() => navigation.navigate('SmartInsights')}
                onOwesYouPress={() => navigation.navigate('Split')}
                onYouOwePress={() => navigation.navigate('Split')}
              />
            </HelpTooltip>

        {/* ENHANCED: Money Flow Section - Compact Donut Charts */}
        <View style={{ marginTop: 8, marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: getSafeColorWithAlpha(colors.primary, '20'),
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 8,
              }}>
                <Ionicons name="trending-up" size={12} color={getSafeColor(colors.primary)} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 15,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 1,
                  letterSpacing: 0.3,
                }}>
                  Money Flow
                </Text>
                <Text style={{
                  fontSize: 11,
                  fontWeight: '400',
                  color: colors.textSecondary,
                  opacity: 0.7,
                  letterSpacing: 0.2,
                }}>
                  Track your financial trends
                </Text>
              </View>
            </View>
            
            <TouchableOpacity onPress={() => setShowMoneyFlowInfo(true)}>
              <Ionicons name="help-circle-outline" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', marginBottom: 8 }}>
          <TouchableOpacity onPress={() => navigation.navigate('SmartInsights')}>
            <Text style={{ color: colors.textPrimary, opacity: 0.8, fontWeight: '600' }}>View details</Text>
          </TouchableOpacity>
        </View>
        
        {cashFlowLoading ? (
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                <MiniDonutChart 
                  size={120} 
                  value={0.6} 
                  label="--" 
                  color={colors.textTertiary} 
                  sublabel="..." 
                  textColor={colors.textPrimary}
                  subtextColor={colors.textSecondary}
                />
              </View>
            ))}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <TouchableOpacity onPress={() => navigation.navigate('SmartInsights')}>
                <MiniDonutChart
                  size={130}
                  value={cashFlowData && cashFlowData.inflow.amount + cashFlowData.outflow.amount > 0 ?
                    Math.min(1, Math.abs(cashFlowData.inflow.amount) / (Math.abs(cashFlowData.inflow.amount) + Math.abs(cashFlowData.outflow.amount))) : 0}
                  label={`${enhancedCurrencyService.getCurrencySymbol(cashFlowData?.currency || currentUser?.preferences?.currency || 'USD')}${Math.abs(cashFlowData?.inflow.amount || 0).toFixed(0)}`}
                  color={getPresetColor('success', isDark)}
                  sublabel="Inflow"
                  textColor={colors.textPrimary}
                  subtextColor={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <TouchableOpacity onPress={() => navigation.navigate('SmartInsights')}>
                <MiniDonutChart
                  size={130}
                  value={cashFlowData && cashFlowData.inflow.amount + cashFlowData.outflow.amount > 0 ?
                    Math.min(1, Math.abs(cashFlowData.outflow.amount) / (Math.abs(cashFlowData.inflow.amount) + Math.abs(cashFlowData.outflow.amount))) : 0}
                  label={`${enhancedCurrencyService.getCurrencySymbol(cashFlowData?.currency || currentUser?.preferences?.currency || 'USD')}${Math.abs(cashFlowData?.outflow.amount || 0).toFixed(0)}`}
                  color={getPresetColor('error', isDark)}
                  sublabel="Outflow"
                  textColor={colors.textPrimary}
                  subtextColor={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <TouchableOpacity onPress={() => navigation.navigate('SmartInsights')}>
                <MiniDonutChart
                  size={130}
                  value={cashFlowData && (Math.abs(cashFlowData.inflow.amount) + Math.abs(cashFlowData.outflow.amount)) > 0 ?
                    Math.min(1, Math.abs(cashFlowData.netFlow.amount) / (Math.abs(cashFlowData.inflow.amount) + Math.abs(cashFlowData.outflow.amount))) : 0}
                  label={`${enhancedCurrencyService.getCurrencySymbol(cashFlowData?.currency || currentUser?.preferences?.currency || 'USD')}${Math.abs(cashFlowData?.netFlow.amount || 0).toFixed(0)}`}
                  color={cashFlowData && cashFlowData.netFlow.amount >= 0 ? getPresetColor('success', isDark) : getPresetColor('error', isDark)}
                  sublabel="Net"
                  textColor={colors.textPrimary}
                  subtextColor={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* NEW: Fast Access - Grouped Sections */}
        <SectionHeader 
          title="Fast Access" 
          subtitle="Key features at your fingertips"
          icon="flash"
          variant="modern"
          style={{ marginTop: 24 }}
        />

        {/* Split */}
        <SectionHeader 
          title="Split"
          subtitle="Shared expenses and settlements"
          icon="git-branch"
          variant="minimal"
          style={{ marginTop: 8 }}
        />
        
        {/* Active Reminders Banner */}
        {activeReminders.length > 0 && (
          <Pressable 
            onPress={() => navigation.navigate('SettleUp')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: getPresetColor('warning', isDark) + '20',
              padding: 12,
              borderRadius: 12,
              marginHorizontal: 16,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: getPresetColor('warning', isDark),
            }}
          >
            <Ionicons name="notifications" size={20} color={getPresetColor('warning', isDark)} />
            <Text style={{ 
              flex: 1,
              marginLeft: 12,
              color: colors.textPrimary,
              fontWeight: '600',
              fontSize: 14,
            }}>
              {activeReminders.length} payment reminder{activeReminders.length > 1 ? 's' : ''} active
            </Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </Pressable>
        )}
        
        <BoldQuickActionGrid actions={splitActions} columns={2} />

        {/* Personal Finance */}
        <SectionHeader 
          title="Personal Finance"
          subtitle="Track and plan your money"
          icon="analytics"
          variant="minimal"
          style={{ marginTop: 8 }}
        />
        <BoldQuickActionGrid actions={personalActions} columns={2} />

        {/* Chores */}
        <SectionHeader 
          title="Chores"
          subtitle="Assign and manage tasks"
          icon="checkbox"
          variant="minimal"
          style={{ marginTop: 8 }}
        />
        <BoldQuickActionGrid actions={choreActions} columns={2} />

        {/* Rideshare */}
        <SectionHeader 
          title="Rideshare"
          subtitle="Log your rides"
          icon="car"
          variant="minimal"
          style={{ marginTop: 8 }}
        />
        <BoldQuickActionGrid actions={rideActions} columns={2} />

        {/* Community */}
        <SectionHeader 
          title="Community"
          subtitle="Connect and share"
          icon="people"
          variant="minimal"
          style={{ marginTop: 8 }}
        />
        <BoldQuickActionGrid actions={communityActions} columns={2} />
        
        {/* Smart Insights Card */}
        <SmartInsightsCard />
        
        {/* Enhanced Budget Card */}
        <View style={{ marginTop: 24 }}>
          <EnhancedDashboardBudgetCard userId={userId} />
        </View>
        
        {/* Enhanced Goals Card */}
        <View style={{ marginTop: 24 }}>
          <EnhancedDashboardGoalsCard userId={userId} maxGoals={2} />
        </View>
        
        {/* Recent Activity - Natural List Design */}
        <View style={{ marginTop: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.primary + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}>
              <Ionicons name="time" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                Recent Activity
              </Text>
            </View>
          </View>
          <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 16 }}>
            {recentActivity.map((activity, index) => (
              <View key={index} style={{ 
                flexDirection: 'row', 
                alignItems: 'center', 
                paddingVertical: 12,
                borderBottomWidth: index === recentActivity.length - 1 ? 0 : 1,
                borderBottomColor: colors.border
              }}>
                {/* Activity Icon */}
                <View style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 20, 
                  backgroundColor: activity.color || colors.primary,
                  alignItems: 'center', 
                  justifyContent: 'center',
                  marginRight: 12
                }}>
                  <Ionicons 
                    name={activity.icon || 'document'} 
                    size={20} 
                    color="white" 
                  />
                </View>
                
                {/* Activity Details */}
                <View style={{ flex: 1 }}>
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '600', 
                    color: colors.textPrimary,
                    marginBottom: 2
                  }}>
                    {activity.title}
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    color: colors.textSecondary 
                  }}>
                    {activity.subtitle}
                  </Text>
                </View>
                
                {/* Amount */}
                <Text style={{ 
                  fontSize: 14, 
                  fontWeight: '700', 
                  color: activity.color === colors.error ? colors.error : colors.success
                }}>
                  {activity.amount}
                </Text>
              </View>
            ))}
          </View>
        </View>
          </>
        )}
      </ScrollView>

      {/* Money Flow Information Modal */}
      <Modal
        visible={showMoneyFlowInfo}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMoneyFlowInfo(false)}
      >
        <TouchableOpacity 
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 20
          }}
          activeOpacity={1}
          onPress={() => setShowMoneyFlowInfo(false)}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <BoldCard
              color={colors.primary}
              style={{
                padding: 24,
                maxWidth: 340,
                borderRadius: 16,
              }}
            >
              {/* Header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12
                }}>
                  <Ionicons name="trending-up" size={20} color="white" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ 
                    fontSize: 18, 
                    fontWeight: '700', 
                    color: 'white',
                    marginBottom: 2
                  }}>
                    Money Flow Analytics
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    color: 'rgba(255,255,255,0.8)'
                  }}>
                    Understanding your financial trends
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowMoneyFlowInfo(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Ionicons name="close" size={18} color="white" />
                </TouchableOpacity>
              </View>
              
              {/* Content */}
              <Text style={{ 
                fontSize: 15, 
                color: 'rgba(255,255,255,0.9)',
                lineHeight: 22,
                marginBottom: 20,
                fontWeight: '500'
              }}>
                Money Flow provides a comprehensive view of your financial movement through three key metrics:
              </Text>
              
              {/* Metrics */}
              <View style={{ marginBottom: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: getPresetColor('success', isDark),
                    marginRight: 12
                  }} />
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600', flex: 1 }}>
                    Inflow - Money coming into your accounts
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: getPresetColor('error', isDark),
                    marginRight: 12
                  }} />
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600', flex: 1 }}>
                    Outflow - Money going out of your accounts
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: getPresetColor('primary', isDark),
                    marginRight: 12
                  }} />
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600', flex: 1 }}>
                    Net - Your overall financial position
                  </Text>
                </View>
              </View>
              
              <Text style={{ 
                fontSize: 13, 
                color: 'rgba(255,255,255,0.7)',
                lineHeight: 18,
                fontStyle: 'italic'
              }}>
                These metrics help you understand your spending patterns, income trends, and overall financial health at a glance.
              </Text>
            </BoldCard>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </DashboardLayout>
  );
});

export default DashboardScreen;
