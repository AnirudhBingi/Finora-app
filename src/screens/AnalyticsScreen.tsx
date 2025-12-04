import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useAuthStore } from '../state/useAuthStore';
import { ExpenseCategory } from '../types';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { CustomLineChart, CustomPieChart, CustomBarChart } from '../components/charts';
import TopBar from '../components/TopBar';
import { BoldCard, BoldMetricCard, SectionHeader } from '../components/UIComponents';
import { RootStackParamList } from '../types/navigation';
import { useCurrencyManager } from '../components/forms/useCurrencyManager';
import ErrorBoundary from '../components/ErrorBoundary';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

const { width: screenWidth } = Dimensions.get('window');

interface SpendingInsight {
  id: string;
  title: string;
  description: string;
  type: 'warning' | 'info' | 'success' | 'tip';
  icon: string;
  amount?: number;
  trend?: 'up' | 'down' | 'stable';
}

interface CategorySpending {
  name: string;
  amount: number;
  color: string;
}

interface FinancialHealthMetrics {
  owesYou: number;
  youOwe: number;
  savingsRate: number;
  healthScore: number;
  combinedNetBalance: number;
  totalIncome: number;
}

const isFinancialHealthMetrics = (value: unknown): value is FinancialHealthMetrics => {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const metrics = value as Record<string, unknown>;
  const numericKeys: Array<keyof FinancialHealthMetrics> = [
    'owesYou',
    'youOwe',
    'savingsRate',
    'healthScore',
    'combinedNetBalance',
    'totalIncome',
  ];
  return numericKeys.every((key) => typeof metrics[key] === 'number');
};

const toUnixTime = (value: unknown): number => {
  if (!value) {
    return 0;
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value === 'number') {
    return value;
  }
  const timestampLike = value as { toDate?: () => Date };
  if (typeof timestampLike?.toDate === 'function') {
    const date = timestampLike.toDate();
    return date instanceof Date ? date.getTime() : 0;
  }
  // Try to parse as string or number
  if (typeof value === 'string') {
    const parsed = new Date(value);
    const time = parsed.getTime();
    return Number.isNaN(time) ? 0 : time;
  }
  // Fallback for other types
  return 0;
};

const createCollectionSignature = <T extends object>(
  collection: T[],
  dateKeys: string[]
): string => {
  if (!collection.length) {
    return '0:0';
  }
  let latest = 0;
  collection.forEach((item) => {
    dateKeys.forEach((key) => {
      const value = (item as any)?.[key];
      const timestamp = toUnixTime(value);
      if (timestamp > latest) {
        latest = timestamp;
      }
    });
  });
  return `${collection.length}:${latest}`;
};

type AnalyticsRouteProp = RouteProp<RootStackParamList, "Analytics">;

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<AnalyticsRouteProp>();
  const { colors } = useTheme();
  const { currentUser, settings } = useProfileStore();
  const { friends } = useFriendsStore();
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const expenses = useSharedExpenseStore((state) => state.expenses);
  const getTotalOwed = useSharedExpenseStore((state) => state.getTotalOwed);
  const getTotalOwing = useSharedExpenseStore((state) => state.getTotalOwing);
  const { isAuthenticated } = useAuthStore();
  
  // Get route parameters for currency mode
  const routeParams = route.params;
  const selectedMode = routeParams?.selectedMode || 'local';
  
  // Initialize currency manager
  const currencyManager = useCurrencyManager();
  
  // Set initial mode based on route parameters
  useEffect(() => {
    if (selectedMode === 'local') {
      currencyManager.switchToLocal();
    } else if (selectedMode === 'home') {
      currencyManager.switchToHome();
    }
  }, [selectedMode]);
  
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'quarter'>('month');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'insights' | 'predictions'>('overview');
  const [expandedSections, setExpandedSections] = useState({
    overview: true,
    insights: true,
    predictions: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const [financialHealth, setFinancialHealth] = useState<FinancialHealthMetrics | null>(null);

  // Enhanced Financial Health Calculations
  const calculateFinancialHealth = useCallback<() => FinancialHealthMetrics | null>(() => {
    if (!currentUser?.id) return null;

    const userId = currentUser.id;
    
    // Filter personal expenses by currency mode
    const filteredPersonalExpenses = personalExpenses.filter(expense => {
      if (expense.userId !== userId) return false;
      
      if (expense.isHomeCountry === undefined || expense.isHomeCountry === null) {
        return true;
      }
      
      return expense.isHomeCountry === currencyManager.isHomeCountry;
    });
    
    const rideshareEarnings = expenses
      .filter(expense => 
        expense.isRideShare === true && 
        expense.paidBy === userId &&
        !expense.isDraft
      )
      .reduce((sum, expense) => {
        const passengerCount = expense.splitBetween?.length || 0;
        const totalOwedToDriver = expense.amount * passengerCount;
        return sum + totalOwedToDriver;
      }, 0);

    const totalIncome = filteredPersonalExpenses
      .filter(expense => expense.type === 'income')
      .reduce((sum, expense) => sum + expense.amount, 0);

    const totalExpenses = filteredPersonalExpenses
      .filter(expense => expense.type === 'expense')
      .reduce((sum, expense) => sum + expense.amount, 0);

    const owesYou = getTotalOwed(userId, friends);
    const youOwe = getTotalOwing(userId, friends);

    const combinedNetBalance = totalIncome - totalExpenses + owesYou - youOwe + rideshareEarnings;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;
    const healthScore = Math.max(40, Math.min(95, Math.round(80 - Math.max(0, youOwe - owesYou) * 0.5)));

    return {
      owesYou,
      youOwe,
      savingsRate,
      healthScore,
      combinedNetBalance,
      totalIncome,
    };
  }, [currentUser?.id, personalExpenses, expenses, friends, getTotalOwed, getTotalOwing, currencyManager.isHomeCountry]);

  const expensesSignature = useMemo(
    () => createCollectionSignature(expenses, ['updatedAt', 'date', 'createdAt']),
    [expenses]
  );
  const personalExpensesSignature = useMemo(
    () => createCollectionSignature(personalExpenses, ['updatedAt', 'date', 'createdAt']),
    [personalExpenses]
  );
  const friendsLength = friends?.length ?? 0;
  const friendsSignature = useMemo(() => `${friendsLength}`, [friendsLength]);

  const cacheSignature = useMemo(() => {
    if (!currentUser?.id) {
      return null;
    }
    const modeSegment = currencyManager.isHomeCountry ? 'home' : 'local';
    return [
      currentUser.id,
      selectedPeriod,
      modeSegment,
      expensesSignature,
      personalExpensesSignature,
      friendsSignature,
    ].join('|');
  }, [
    currentUser?.id,
    selectedPeriod,
    currencyManager.isHomeCountry,
    expensesSignature,
    personalExpensesSignature,
    friendsSignature,
  ]);

  useEffect(() => {
    let isCancelled = false;

    const hydrateFinancialHealth = async () => {
      if (!currentUser?.id || !cacheSignature) {
        if (!isCancelled) {
          setFinancialHealth(null);
        }
        return;
      }

      const cached = await advancedFeaturesService.analytics.getFinancialHealth(
        currentUser.id,
        cacheSignature
      );

      if (!isCancelled && isFinancialHealthMetrics(cached)) {
        setFinancialHealth(cached);
        return;
      }

      const computed = calculateFinancialHealth();

      if (isCancelled) {
        return;
      }

      setFinancialHealth(computed);

      if (!computed) {
        await advancedFeaturesService.analytics.clearFinancialHealth(currentUser.id);
        return;
      }

      await advancedFeaturesService.analytics.setFinancialHealth(
        currentUser.id,
        cacheSignature,
        computed
      );
    };

    hydrateFinancialHealth().catch((error) => {
      if (!isCancelled) {
        const { devConsole } = require('../utils/consoleCleanup');
        devConsole.warn('⚠️ Failed to hydrate analytics cache:', error);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [currentUser?.id, cacheSignature, calculateFinancialHealth]);

  // Calculate date ranges
  const getDateRange = (period: 'week' | 'month' | 'quarter') => {
    const now = new Date();
    const start = new Date();
    
    switch (period) {
      case 'week':
        start.setDate(now.getDate() - 7);
        break;
      case 'month':
        start.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        start.setMonth(now.getMonth() - 3);
        break;
    }
    
    return { start, end: now };
  };

  // Filter expenses by period (SHARED expenses only)
  const getFilteredExpenses = () => {
    const { start, end } = getDateRange(selectedPeriod);
    return expenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= start && expenseDate <= end;
    });
  };

  // ✅ NEW: Filter personal expenses by period and currency mode
  const getFilteredPersonalExpenses = () => {
    const { start, end } = getDateRange(selectedPeriod);
    const userId = currentUser?.id;
    
    return personalExpenses.filter(expense => {
      if (expense.userId !== userId) return false;
      if (expense.type !== 'expense') return false; // Only count expenses, not income
      
      const expenseDate = new Date(expense.date);
      if (expenseDate < start || expenseDate > end) return false;
      
      // Filter by currency mode
      if (expense.isHomeCountry === undefined || expense.isHomeCountry === null) {
        return true; // Include expenses without mode flag (backward compatibility)
      }
      
      return expense.isHomeCountry === currencyManager.isHomeCountry;
    });
  };

  // ✅ NEW: Get combined expenses (personal + shared)
  const getAllFilteredExpenses = () => {
    const sharedExpenses = getFilteredExpenses();
    const personalExpensesData = getFilteredPersonalExpenses();
    
    // Convert personal expenses to a format compatible with shared expenses for analytics
    const normalizedPersonalExpenses = personalExpensesData.map(expense => ({
      ...expense,
      // Add fields needed for shared expense analytics
      splitBetween: [currentUser?.id || ''],
      paidBy: currentUser?.id || '',
      isDraft: false,
      groupId: undefined,
      createdBy: currentUser?.id || '',
      createdAt: expense.createdAt
    }));
    
    return [...sharedExpenses, ...normalizedPersonalExpenses];
  };

  // ✅ FIXED: Calculate category spending from BOTH personal AND shared expenses (memoized)
  const getCategorySpending = useMemo((): CategorySpending[] => {
    const allExpenses = getAllFilteredExpenses(); // Now includes both personal and shared
    const categoryTotals: Record<string, number> = {}; // Use string instead of ExpenseCategory for flexibility

    allExpenses.forEach(expense => {
      if (expense.splitBetween.includes(currentUser?.id || '')) {
        const userShare = expense.amount / expense.splitBetween.length;
        const category = expense.category;
        
        if (!categoryTotals[category]) {
          categoryTotals[category] = 0;
        }
        categoryTotals[category] += userShare;
      }
    });

    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57',
      '#FF9FF3', '#54A0FF', '#5F27CD', '#00D2D3', '#FF9F43'
    ];

    return Object.entries(categoryTotals)
      .filter(([_, amount]) => amount > 0)
      .map(([category, amount], index) => ({
        name: category.charAt(0).toUpperCase() + category.slice(1),
        amount: Math.round(amount),
        color: colors[index % colors.length]
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [getAllFilteredExpenses, currentUser?.id]);

  // ✅ FIXED: Get spending timeline data from BOTH personal AND shared expenses (memoized)
  const getSpendingTimeline = useMemo(() => {
    const allExpenses = getAllFilteredExpenses(); // Now includes both personal and shared
    const { start } = getDateRange(selectedPeriod);
    
    // Group by days/weeks based on period
    const timePoints = selectedPeriod === 'week' ? 7 : selectedPeriod === 'month' ? 30 : 90;
    const intervals = selectedPeriod === 'week' ? 1 : selectedPeriod === 'month' ? 1 : 3; // days per interval
    
    const timeline: number[] = new Array(Math.ceil(timePoints / intervals)).fill(0);
    const labels: string[] = [];
    
    allExpenses.forEach(expense => {
      if (expense.splitBetween.includes(currentUser?.id || '')) {
        const expenseDate = new Date(expense.date);
        const daysSinceStart = Math.floor((expenseDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        const timeIndex = Math.floor(daysSinceStart / intervals);
        
        if (timeIndex >= 0 && timeIndex < timeline.length) {
          const userShare = expense.amount / expense.splitBetween.length;
          timeline[timeIndex] += userShare;
        }
      }
    });

    // Generate labels
    for (let i = 0; i < timeline.length; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i * intervals);
      
      if (selectedPeriod === 'week') {
        labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
      } else if (selectedPeriod === 'month') {
        labels.push(date.getDate().toString());
      } else {
        labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
      }
    }

    return { data: timeline.map(amount => Math.round(amount)), labels };
  }, [getAllFilteredExpenses, selectedPeriod, currentUser?.id, getDateRange]);

  // ✅ FIXED: Generate AI-powered insights from BOTH personal AND shared expenses (memoized)
  const generateInsights = useMemo((): SpendingInsight[] => {
    const allExpenses = getAllFilteredExpenses(); // Now includes both personal and shared
    const totalSpent = allExpenses.reduce((sum, exp) => {
      if (exp.splitBetween.includes(currentUser?.id || '')) {
        return sum + (exp.amount / exp.splitBetween.length);
      }
      return sum;
    }, 0);

    const categorySpending = getCategorySpending;
    const insights: SpendingInsight[] = [];

    // High spending category
    if (categorySpending.length > 0) {
      const topCategory = categorySpending[0];
      if (topCategory.amount > totalSpent * 0.4) {
        insights.push({
          id: 'high_category',
          title: `High ${topCategory.name} Spending`,
          description: `${topCategory.name} represents ${Math.round((topCategory.amount / totalSpent) * 100)}% of your spending this ${selectedPeriod}`,
          type: 'warning',
          icon: '⚠️',
          amount: topCategory.amount,
          trend: 'up'
        });
      }
    }

    // ✅ FIXED: Compare to previous period using BOTH personal AND shared expenses
    const previousPeriodStart = new Date(getDateRange(selectedPeriod).start);
    if (selectedPeriod === 'week') {
      previousPeriodStart.setDate(previousPeriodStart.getDate() - 7);
    } else if (selectedPeriod === 'month') {
      previousPeriodStart.setMonth(previousPeriodStart.getMonth() - 1);
    } else {
      previousPeriodStart.setMonth(previousPeriodStart.getMonth() - 3);
    }

    // Get all previous expenses (shared + personal)
    const previousSharedExpenses = expenses.filter(exp => {
      const expDate = new Date(exp.date);
      return expDate >= previousPeriodStart && expDate < getDateRange(selectedPeriod).start;
    });
    
    const previousPersonalExpenses = personalExpenses.filter(expense => {
      if (expense.userId !== currentUser?.id) return false;
      if (expense.type !== 'expense') return false;
      
      const expDate = new Date(expense.date);
      if (expDate < previousPeriodStart || expDate >= getDateRange(selectedPeriod).start) return false;
      
      // Filter by currency mode
      if (expense.isHomeCountry === undefined || expense.isHomeCountry === null) return true;
      return expense.isHomeCountry === currencyManager.isHomeCountry;
    });

    const previousExpenses = [
      ...previousSharedExpenses,
      ...previousPersonalExpenses.map(exp => ({
        ...exp,
        splitBetween: [currentUser?.id || ''],
        paidBy: currentUser?.id || ''
      }))
    ];

    const previousTotal = previousExpenses.reduce((sum, exp) => {
      if (exp.splitBetween.includes(currentUser?.id || '')) {
        return sum + (exp.amount / exp.splitBetween.length);
      }
      return sum;
    }, 0);

    if (previousTotal > 0) {
      const change = ((totalSpent - previousTotal) / previousTotal) * 100;
      if (Math.abs(change) > 10) {
        insights.push({
          id: 'period_change',
          title: change > 0 ? 'Spending Increased' : 'Spending Decreased',
          description: `You spent ${Math.abs(change).toFixed(1)}% ${change > 0 ? 'more' : 'less'} compared to the previous ${selectedPeriod}`,
          type: change > 0 ? 'warning' : 'success',
          icon: change > 0 ? '📈' : '📉',
          amount: Math.abs(totalSpent - previousTotal),
          trend: change > 0 ? 'up' : 'down'
        });
      }
    }

    // Receipt scanning tip
    const receiptExpenses = allExpenses.filter(exp => exp.title.includes('📸'));
    if (receiptExpenses.length === 0) {
      insights.push({
        id: 'receipt_tip',
        title: 'Try Receipt Scanning',
        description: 'Use our AI-powered receipt scanner to automatically split detailed purchases and track items better',
        type: 'tip',
        icon: '📸'
      });
    }

    // Enhanced Balance insights with financial health
    if (financialHealth) {
      const { owesYou, youOwe, savingsRate, healthScore, combinedNetBalance } = financialHealth;
      
      // Outstanding debts
      if (youOwe > 50) {
        insights.push({
          id: 'negative_balance',
          title: 'Outstanding Debts',
          description: `You owe $${youOwe.toFixed(2)} to friends. Consider settling up soon to improve your financial health`,
          type: 'warning',
          icon: '💳',
          amount: youOwe
        });
      } else if (owesYou > 50) {
        insights.push({
          id: 'positive_balance',
          title: 'Money Owed to You',
          description: `Friends owe you $${owesYou.toFixed(2)}. You can send reminders from the Split tab`,
          type: 'info',
          icon: '💰',
          amount: owesYou
        });
      }

      // Savings rate insights
      if (savingsRate > 20) {
        insights.push({
          id: 'excellent_savings',
          title: 'Excellent Savings Rate',
          description: `You're saving ${savingsRate.toFixed(1)}% of your income! This is above the recommended 20%`,
          type: 'success',
          icon: '🎯',
          trend: 'up'
        });
      } else if (savingsRate < 10 && savingsRate > 0) {
        insights.push({
          id: 'low_savings',
          title: 'Low Savings Rate',
          description: `You're only saving ${savingsRate.toFixed(1)}% of your income. Consider increasing to 20% for better financial health`,
          type: 'warning',
          icon: '📉',
          trend: 'down'
        });
      } else if (savingsRate < 0) {
        insights.push({
          id: 'negative_savings',
          title: 'Spending More Than Income',
          description: `You're spending ${Math.abs(savingsRate).toFixed(1)}% more than you earn. Consider reducing expenses or increasing income`,
          type: 'warning',
          icon: '⚠️',
          trend: 'down'
        });
      }

      // Financial health score insights
      if (healthScore >= 80) {
        insights.push({
          id: 'excellent_health',
          title: 'Excellent Financial Health',
          description: `Your financial health score is ${healthScore}/100! You're managing your finances very well`,
          type: 'success',
          icon: '🏆'
        });
      } else if (healthScore < 40) {
        insights.push({
          id: 'poor_health',
          title: 'Financial Health Needs Attention',
          description: `Your financial health score is ${healthScore}/100. Focus on reducing debt and increasing savings`,
          type: 'warning',
          icon: '🏥'
        });
      }

      // Combined balance insights
      if (combinedNetBalance > 1000) {
        insights.push({
          id: 'strong_position',
          title: 'Strong Financial Position',
          description: `Your combined net balance is $${combinedNetBalance.toFixed(2)}. You're in a great financial position!`,
          type: 'success',
          icon: '💪',
          amount: combinedNetBalance
        });
      }
    }

    return insights;
  }, [getAllFilteredExpenses, getCategorySpending, selectedPeriod, currentUser?.id, currencyManager.isHomeCountry, expenses, personalExpenses, getDateRange, financialHealth]);

  // ✅ FIXED: Generate predictions from BOTH personal AND shared expenses
  const generatePredictions = () => {
    const allExpenses = getAllFilteredExpenses(); // Now includes both personal and shared
    const currentSpending = allExpenses.reduce((sum, exp) => {
      if (exp.splitBetween.includes(currentUser?.id || '')) {
        return sum + (exp.amount / exp.splitBetween.length);
      }
      return sum;
    }, 0);

    const daysInPeriod = selectedPeriod === 'week' ? 7 : selectedPeriod === 'month' ? 30 : 90;
    const dailyAverage = currentSpending / daysInPeriod;
    
    const predictions = [
      {
        period: 'Next Week',
        amount: dailyAverage * 7,
        confidence: 85
      },
      {
        period: 'Next Month',
        amount: dailyAverage * 30,
        confidence: 70
      },
      {
        period: 'Rest of Year',
        amount: dailyAverage * 365,
        confidence: 60
      }
    ];

    return predictions;
  };

  const categoryData = getCategorySpending;
  const timelineData = getSpendingTimeline;
  const insights = generateInsights;
  const predictions = generatePredictions();

  const totalSpent = getFilteredExpenses().reduce((sum, exp) => {
    if (exp.splitBetween.includes(currentUser?.id || '')) {
      return sum + (exp.amount / exp.splitBetween.length);
    }
    return sum;
  }, 0);

  const CollapsibleSectionHeader = ({
    title,
    subtitle,
    icon,
    isExpanded,
    onToggle,
    color = colors.primary,
    style
  }: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    isExpanded: boolean;
    onToggle: () => void;
    color?: string;
    style?: object;
  }) => (
    <Pressable onPress={onToggle} style={[{ marginHorizontal: 16, marginBottom: 16 }, style]}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: color,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: color,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Ionicons name={icon} size={18} color="white" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontWeight: '600',
              fontSize: 16,
              color: 'white'
            }}>
              {title}
            </Text>
            <Text style={{
              fontSize: 14,
              marginTop: 2,
              color: 'rgba(255,255,255,0.8)'
            }}>
              {subtitle}
            </Text>
          </View>
        </View>
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={20}
          color="white"
        />
      </View>
    </Pressable>
  );

  const userId = currentUser?.id || '';

  return (
    <ErrorBoundary
      resetOnPropsChange={true}
      resetKeys={[userId, selectedPeriod, selectedTab]}
      onError={(error, errorInfo) => {
        if (__DEV__) {
          const { devConsole } = require('../utils/consoleCleanup');
          devConsole.error('🚨 Analytics Error Boundary caught error:', error, errorInfo);
        }
      }}
    >
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.background
      }}>
        {/* Unified TopBar */}
        <TopBar
          variant="screen"
          title="Smart Insights"
          subtitle={`${currencyManager.selectedMode === 'local' ? 'Local' : 'Home Country'} Financial Health Dashboard`}
        rightIcon="ellipsis-horizontal"
        onRightPress={() => {/* Add menu functionality */}}
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 16 }}>
        {/* Enhanced Period Selection */}
        <View style={{ 
          flexDirection: 'row', 
          backgroundColor: colors.surfaceVariant, 
          borderRadius: 16,
          padding: 6,
          marginBottom: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }}>
          {(['week', 'month', 'quarter'] as const).map(period => (
            <Pressable
              key={period}
              onPress={() => setSelectedPeriod(period)}
              style={{
                flex: 1,
                paddingVertical: 14,
                paddingHorizontal: 16,
                borderRadius: 12,
                backgroundColor: selectedPeriod === period ? 'rgba(255,255,255,0.25)' : 'transparent',
                alignItems: 'center',
                shadowColor: selectedPeriod === period ? '#000' : 'transparent',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: selectedPeriod === period ? 0.1 : 0,
                shadowRadius: 4,
                elevation: selectedPeriod === period ? 2 : 0,
              }}
            >
              <Text style={{
                fontWeight: '600',
                color: 'white',
                fontSize: 13,
                letterSpacing: 0.3
              }}>
                {period === 'week' ? '7 Days' : period === 'month' ? '30 Days' : '90 Days'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Enhanced Tab Selection */}
        <View style={{ 
          flexDirection: 'row', 
          backgroundColor: 'rgba(255,255,255,0.15)', 
          borderRadius: 16,
          padding: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }}>
          {(['overview', 'insights', 'predictions'] as const).map(tab => (
            <Pressable
              key={tab}
              onPress={() => setSelectedTab(tab)}
              style={{
                flex: 1,
                paddingVertical: 14,
                paddingHorizontal: 16,
                borderRadius: 12,
                backgroundColor: selectedTab === tab ? 'rgba(255,255,255,0.25)' : 'transparent',
                alignItems: 'center',
                shadowColor: selectedTab === tab ? '#000' : 'transparent',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: selectedTab === tab ? 0.1 : 0,
                shadowRadius: 4,
                elevation: selectedTab === tab ? 2 : 0,
              }}
            >
              <Text style={{
                fontWeight: '600',
                color: 'white',
                fontSize: 13,
                letterSpacing: 0.3
              }}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120) 
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Overview Tab - Completely Redesigned */}
        {selectedTab === 'overview' && (
          <Animated.View entering={FadeInUp}>
            {/* Hero Financial Health Section */}
            {financialHealth && (
              <View style={{ marginTop: 20, marginBottom: 24 }}>
                {/* Main Health Score Card */}
                <View style={{
                  marginHorizontal: 20,
                  marginBottom: 20,
                  backgroundColor: colors.surface,
                  borderRadius: 24,
                  padding: 24,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.1,
                  shadowRadius: 16,
                  elevation: 8,
                }}>
                  <View style={{ alignItems: 'center', marginBottom: 20 }}>
                    <Text style={{
                      fontSize: 18,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 8
                    }}>
                      🏆 Financial Health Score
                    </Text>
                    
                    {/* Circular Progress Indicator */}
                    <View style={{
                      width: 120,
                      height: 120,
                      borderRadius: 60,
                      backgroundColor: colors.surfaceVariant,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 16,
                      position: 'relative'
                    }}>
                      <View style={{
                        position: 'absolute',
                        width: 100,
                        height: 100,
                        borderRadius: 50,
                        borderWidth: 8,
                        borderColor: financialHealth.healthScore >= 80 ? '#10B981' : 
                                   financialHealth.healthScore >= 60 ? '#3B82F6' : 
                                   financialHealth.healthScore >= 40 ? '#F59E0B' : '#EF4444',
                        borderTopColor: 'transparent',
                        transform: [{ rotate: `${(financialHealth.healthScore / 100) * 360}deg` }]
                      }} />
                      <Text style={{
                        fontSize: 32,
                        fontWeight: 'bold',
                        color: financialHealth.healthScore >= 80 ? '#10B981' : 
                               financialHealth.healthScore >= 60 ? '#3B82F6' : 
                               financialHealth.healthScore >= 40 ? '#F59E0B' : '#EF4444'
                      }}>
                        {financialHealth.healthScore}
                      </Text>
                    </View>
                    
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 4
                    }}>
                      {financialHealth.healthScore >= 80 ? 'Excellent!' : 
                       financialHealth.healthScore >= 60 ? 'Good' : 
                       financialHealth.healthScore >= 40 ? 'Fair' : 'Needs Attention'}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                      textAlign: 'center'
                    }}>
                      {financialHealth.healthScore >= 80 ? 'You\'re managing your finances exceptionally well!' :
                       financialHealth.healthScore >= 60 ? 'You\'re on the right track with your finances' :
                       financialHealth.healthScore >= 40 ? 'There\'s room for improvement in your financial habits' :
                       'Focus on reducing debt and increasing savings'}
                    </Text>
                  </View>

                  {/* Key Metrics Grid */}
                  <View style={{ flexDirection: 'row', marginBottom: 16 }}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <View style={{
                        backgroundColor: colors.surfaceVariant,
                        borderRadius: 16,
                        padding: 16,
                        alignItems: 'center'
                      }}>
                        <Text style={{ fontSize: 24, marginBottom: 4 }}>💰</Text>
                        <Text style={{
                          fontSize: 20,
                          fontWeight: 'bold',
                          color: colors.textPrimary,
                          marginBottom: 2
                        }}>
                          ${financialHealth.totalIncome.toFixed(0)}
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: colors.textSecondary,
                          textAlign: 'center'
                        }}>
                          Total Income
                        </Text>
                      </View>
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <View style={{
                        backgroundColor: colors.surfaceVariant,
                        borderRadius: 16,
                        padding: 16,
                        alignItems: 'center'
                      }}>
                        <Text style={{ fontSize: 24, marginBottom: 4 }}>📊</Text>
                        <Text style={{
                          fontSize: 20,
                          fontWeight: 'bold',
                          color: colors.textPrimary,
                          marginBottom: 2
                        }}>
                          {financialHealth.savingsRate.toFixed(1)}%
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: colors.textSecondary,
                          textAlign: 'center'
                        }}>
                          Savings Rate
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Balance Summary */}
                  <View style={{
                    backgroundColor: colors.surfaceVariant,
                    borderRadius: 16,
                    padding: 16,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <View style={{ alignItems: 'center', flex: 1 }}>
                      <Text style={{ fontSize: 20, marginBottom: 4 }}>💚</Text>
                      <Text style={{
                        fontSize: 18,
                        fontWeight: 'bold',
                        color: '#10B981',
                        marginBottom: 2
                      }}>
                        ${financialHealth.owesYou.toFixed(0)}
                      </Text>
                      <Text style={{
                        fontSize: 12,
                        color: colors.textSecondary
                      }}>
                        Owes You
                      </Text>
                    </View>
                    <View style={{
                      width: 1,
                      height: 40,
                      backgroundColor: colors.border
                    }} />
                    <View style={{ alignItems: 'center', flex: 1 }}>
                      <Text style={{ fontSize: 20, marginBottom: 4 }}>💸</Text>
                      <Text style={{
                        fontSize: 18,
                        fontWeight: 'bold',
                        color: '#EF4444',
                        marginBottom: 2
                      }}>
                        ${financialHealth.youOwe.toFixed(0)}
                      </Text>
                      <Text style={{
                        fontSize: 12,
                        color: colors.textSecondary
                      }}>
                        You Owe
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* Enhanced Spending Overview Section */}
            <View style={{
              marginHorizontal: 20,
              marginBottom: 24,
              backgroundColor: colors.surface,
              borderRadius: 24,
              padding: 24,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.1,
              shadowRadius: 16,
              elevation: 8,
            }}>
              {/* Section Header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: '#3B82F6',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12
                }}>
                  <Ionicons name="bar-chart" size={20} color="white" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 2
                  }}>
                    Spending Analysis
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary
                  }}>
                    Your spending patterns for {selectedPeriod === 'week' ? 'the last 7 days' : selectedPeriod === 'month' ? 'the last month' : 'the last quarter'}
                  </Text>
                </View>
              </View>

              {/* Total Spending Hero Card */}
              <View style={{
                backgroundColor: colors.surfaceVariant,
                borderRadius: 20,
                padding: 24,
                marginBottom: 24,
                alignItems: 'center',
                borderWidth: 2,
                borderColor: colors.border
              }}>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '600', 
                  color: colors.textPrimary,
                  marginBottom: 8
                }}>
                  💰 Total Spending
                </Text>
                <Text style={{ 
                  fontSize: 36, 
                  fontWeight: 'bold', 
                  color: colors.primary,
                  marginBottom: 8
                }}>
                  ${totalSpent.toFixed(2)}
                </Text>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.primary + '20',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 16
                }}>
                  <Ionicons name="trending-up" size={16} color={colors.primary} />
                  <Text style={{ 
                    fontSize: 14, 
                    color: colors.primary,
                    marginLeft: 4,
                    fontWeight: '600'
                  }}>
                    Your share for {selectedPeriod === 'week' ? '7 days' : selectedPeriod === 'month' ? '30 days' : '90 days'}
                  </Text>
                </View>
              </View>

              {/* Enhanced Category Breakdown */}
              {categoryData.length > 0 && (
                <View style={{ marginBottom: 24 }}>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 16,
                    textAlign: 'center'
                  }}>
                    📊 Spending by Category
                  </Text>
                  
                  {/* Category List with Visual Bars */}
                  <View style={{ marginBottom: 16 }}>
                    {categoryData.slice(0, 5).map((category: CategorySpending, index: number) => {
                      const percentage = (category.amount / totalSpent) * 100;
                      return (
                        <View key={category.name} style={{ marginBottom: 12 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                              <View style={{
                                width: 12,
                                height: 12,
                                borderRadius: 6,
                                backgroundColor: category.color,
                                marginRight: 8
                              }} />
                              <Text style={{
                                fontSize: 14,
                                fontWeight: '600',
                                color: colors.textPrimary,
                                flex: 1
                              }}>
                                {category.name}
                              </Text>
                            </View>
                            <Text style={{
                              fontSize: 14,
                              fontWeight: 'bold',
                              color: colors.textPrimary
                            }}>
                              ${category.amount.toFixed(0)}
                            </Text>
                          </View>
                          
                          {/* Progress Bar */}
                          <View style={{
                            height: 8,
                            backgroundColor: colors.surfaceVariant,
                            borderRadius: 4,
                            overflow: 'hidden'
                          }}>
                            <View style={{
                              height: '100%',
                              width: `${percentage}%`,
                              backgroundColor: category.color,
                              borderRadius: 4
                            }} />
                          </View>
                          
                          <Text style={{
                            fontSize: 12,
                            color: colors.textSecondary,
                            marginTop: 4,
                            textAlign: 'right'
                          }}>
                            {percentage.toFixed(1)}% of total spending
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  {/* Enhanced Pie Chart */}
                  <View style={{ alignItems: 'center' }}>
                    <CustomPieChart
                      data={categoryData}
                      width={screenWidth - 120}
                      height={200}
                      isDark={colors.background === '#111827'}
                    />
                  </View>
                </View>
              )}

              {/* Spending Timeline */}
              {timelineData.data.length > 0 && (
                <View>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 16,
                    textAlign: 'center'
                  }}>
                    📈 Spending Timeline
                  </Text>
                  
                  {/* Enhanced Line Chart */}
                  <View style={{
                    backgroundColor: colors.surfaceVariant,
                    borderRadius: 16,
                    padding: 16,
                    alignItems: 'center'
                  }}>
                    <CustomLineChart
                      data={{
                        labels: timelineData.labels,
                        data: timelineData.data
                      }}
                      width={screenWidth - 120}
                      height={200}
                      isDark={colors.background === '#111827'}
                    />
                  </View>
                </View>
              )}
            </View>
          </Animated.View>
        )}

        {/* Enhanced Insights Tab */}
        {selectedTab === 'insights' && (
          <Animated.View entering={FadeInUp}>
            <View style={{
              marginTop: 20,
              marginHorizontal: 20,
              marginBottom: 24,
              backgroundColor: colors.surface,
              borderRadius: 24,
              padding: 24,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.1,
              shadowRadius: 16,
              elevation: 8,
            }}>
              {/* Section Header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: '#10B981',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12
                }}>
                  <Ionicons name="bulb" size={20} color="white" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 2
                  }}>
                    AI-Powered Insights
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary
                  }}>
                    {insights.length} personalized recommendations based on your spending patterns
                  </Text>
                </View>
              </View>

              {/* Insights Grid */}
              {insights.length > 0 ? (
                <View>
                  {insights.map((insight: SpendingInsight, index: number) => (
                    <Animated.View 
                      key={insight.id}
                      entering={FadeInUp.delay(100 + index * 100)}
                      style={{ 
                        backgroundColor: colors.surfaceVariant,
                        borderRadius: 20,
                        padding: 20,
                        marginBottom: 16,
                        borderWidth: 2,
                        borderColor: 
                          insight.type === 'warning' ? '#EF4444' :
                          insight.type === 'success' ? '#10B981' :
                          insight.type === 'info' ? '#3B82F6' : '#F59E0B',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.1,
                        shadowRadius: 8,
                        elevation: 4,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
                        <View style={{
                          width: 48,
                          height: 48,
                          borderRadius: 24,
                          backgroundColor: 
                            insight.type === 'warning' ? '#EF4444' + '20' :
                            insight.type === 'success' ? '#10B981' + '20' :
                            insight.type === 'info' ? '#3B82F6' + '20' : '#F59E0B' + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 16
                        }}>
                          <Text style={{ fontSize: 24 }}>
                            {insight.icon}
                          </Text>
                        </View>
                        
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                            <Text style={{ 
                              fontSize: 18, 
                              fontWeight: '700', 
                              color: colors.textPrimary,
                              flex: 1
                            }}>
                              {insight.title}
                            </Text>
                            {insight.trend && (
                              <View style={{
                                backgroundColor: insight.trend === 'up' ? '#EF4444' + '20' : '#10B981' + '20',
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 12,
                                flexDirection: 'row',
                                alignItems: 'center'
                              }}>
                                <Ionicons 
                                  name={insight.trend === 'up' ? 'trending-up' : 'trending-down'} 
                                  size={16} 
                                  color={insight.trend === 'up' ? '#EF4444' : '#10B981'} 
                                />
                                <Text style={{
                                  fontSize: 12,
                                  fontWeight: '600',
                                  color: insight.trend === 'up' ? '#EF4444' : '#10B981',
                                  marginLeft: 4
                                }}>
                                  {insight.trend === 'up' ? 'Increasing' : 'Decreasing'}
                                </Text>
                              </View>
                            )}
                          </View>
                          
                          <Text style={{ 
                            fontSize: 15, 
                            color: colors.textSecondary,
                            lineHeight: 22,
                            marginBottom: 12
                          }}>
                            {insight.description}
                          </Text>
                          
                          {insight.amount && (
                            <View style={{
                              backgroundColor: colors.background,
                              borderRadius: 12,
                              padding: 12,
                              alignItems: 'center'
                            }}>
                              <Text style={{ 
                                fontSize: 24, 
                                fontWeight: 'bold', 
                                color: 
                                  insight.type === 'warning' ? '#EF4444' :
                                  insight.type === 'success' ? '#10B981' : colors.primary,
                                marginBottom: 4
                              }}>
                                ${insight.amount.toFixed(2)}
                              </Text>
                              <Text style={{
                                fontSize: 12,
                                color: colors.textTertiary,
                                textTransform: 'uppercase',
                                letterSpacing: 0.5
                              }}>
                                {insight.type === 'warning' ? 'Amount to Address' :
                                 insight.type === 'success' ? 'Positive Impact' :
                                 insight.type === 'info' ? 'Current Value' : 'Amount'}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </Animated.View>
                  ))}
                </View>
              ) : (
                <View style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 20,
                  padding: 32,
                  alignItems: 'center'
                }}>
                  <Text style={{ fontSize: 48, marginBottom: 16 }}>🤖</Text>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 8,
                    textAlign: 'center'
                  }}>
                    No Insights Yet
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary,
                    textAlign: 'center',
                    lineHeight: 20
                  }}>
                    Add more expenses to get personalized AI insights about your spending patterns
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>
        )}

        {/* Enhanced Predictions Tab */}
        {selectedTab === 'predictions' && (
          <Animated.View entering={FadeInUp}>
            <View style={{
              marginTop: 20,
              marginHorizontal: 20,
              marginBottom: 24,
              backgroundColor: colors.surface,
              borderRadius: 24,
              padding: 24,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.1,
              shadowRadius: 16,
              elevation: 8,
            }}>
              {/* Section Header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: '#8B5CF6',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12
                }}>
                  <Ionicons name="trending-up" size={20} color="white" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 2
                  }}>
                    AI Predictions
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary
                  }}>
                    Future spending forecasts based on your current patterns
                  </Text>
                </View>
              </View>

              {/* Predictions Hero Card */}
              <View style={{
                backgroundColor: colors.surfaceVariant,
                borderRadius: 20,
                padding: 24,
                marginBottom: 24,
                alignItems: 'center',
                borderWidth: 2,
                borderColor: colors.border
              }}>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '600', 
                  color: colors.textPrimary,
                  marginBottom: 8
                }}>
                  🔮 Spending Forecast
                </Text>
                <Text style={{ 
                  fontSize: 14, 
                  color: colors.textSecondary,
                  textAlign: 'center',
                  marginBottom: 16
                }}>
                  Based on your current spending patterns
                </Text>
                
                {/* Predictions Grid */}
                <View style={{ width: '100%' }}>
                  {predictions.map((prediction, index) => (
                    <Animated.View 
                      key={prediction.period}
                      entering={FadeInUp.delay(100 + index * 100)}
                      style={{ 
                        backgroundColor: colors.background,
                        borderRadius: 16,
                        padding: 20,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: colors.border,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.05,
                        shadowRadius: 4,
                        elevation: 2,
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ 
                            fontSize: 16, 
                            fontWeight: '600', 
                            color: colors.textPrimary,
                            marginBottom: 4
                          }}>
                            {prediction.period}
                          </Text>
                          <Text style={{ 
                            fontSize: 28, 
                            fontWeight: 'bold', 
                            color: colors.primary,
                            marginBottom: 4
                          }}>
                            ${prediction.amount.toFixed(2)}
                          </Text>
                          <Text style={{
                            fontSize: 12,
                            color: colors.textTertiary,
                            textTransform: 'uppercase',
                            letterSpacing: 0.5
                          }}>
                            Predicted Spending
                          </Text>
                        </View>
                        
                        <View style={{ alignItems: 'center' }}>
                          <View style={{
                            width: 70,
                            height: 70,
                            borderRadius: 35,
                            backgroundColor: 
                              prediction.confidence >= 80 ? '#10B981' + '20' :
                              prediction.confidence >= 60 ? '#3B82F6' + '20' : '#F59E0B' + '20',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderWidth: 3,
                            borderColor: 
                              prediction.confidence >= 80 ? '#10B981' :
                              prediction.confidence >= 60 ? '#3B82F6' : '#F59E0B'
                          }}>
                            <Text style={{ 
                              fontSize: 16, 
                              fontWeight: 'bold', 
                              color: 
                                prediction.confidence >= 80 ? '#10B981' :
                                prediction.confidence >= 60 ? '#3B82F6' : '#F59E0B'
                            }}>
                              {prediction.confidence}%
                            </Text>
                          </View>
                          <Text style={{ 
                            fontSize: 12, 
                            color: colors.textTertiary,
                            marginTop: 4,
                            textAlign: 'center'
                          }}>
                            Confidence
                          </Text>
                        </View>
                      </View>
                    </Animated.View>
                  ))}
                </View>
              </View>
              
              {/* Disclaimer */}
              <View style={{ 
                backgroundColor: colors.surfaceVariant,
                borderRadius: 16,
                padding: 16,
                borderLeftWidth: 4,
                borderLeftColor: '#8B5CF6'
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <Text style={{ fontSize: 20, marginRight: 12, marginTop: 2 }}>💡</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 4
                    }}>
                      Prediction Accuracy
                    </Text>
                    <Text style={{ 
                      fontSize: 13, 
                      color: colors.textSecondary,
                      lineHeight: 18
                    }}>
                      These predictions are based on your current spending patterns and may vary based on lifestyle changes, unexpected expenses, or seasonal variations.
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </Animated.View>
        )}
      </ScrollView>
      </View>
    </ErrorBoundary>
  );
}