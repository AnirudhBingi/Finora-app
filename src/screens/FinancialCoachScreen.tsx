/**
 * Financial Coach Screen - Redesigned
 * 
 * Clean, intuitive financial coaching interface with:
 * - Clear visual hierarchy
 * - Hero financial summary
 * - Organized metric sections
 * - Readable AI advice cards
 * - Easy-to-understand layout
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

// State Management
import { useAuthStore } from '../state/useAuthStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';

// Hooks and Services
import { useAIService } from '../hooks/useAIService';
import { useComprehensiveBalance } from '../hooks/useComprehensiveBalance';
import { useUnifiedHealthScore } from '../hooks/useUnifiedHealthScore';
import { useUnusualSpendingDetection } from '../hooks/useUnusualSpendingDetection';
import { useSpendingHabits } from '../hooks/useSpendingHabits';
import { useSpendingForecast } from '../hooks/useSpendingForecast';

// Components
import TopBar from '../components/TopBar';
import ErrorBoundary from '../components/ErrorBoundary';
// UnifiedHealthScoreCard removed - Insights tab removed (data available in Financial Health screen)
import { BoldCard, SectionHeader } from '../components/UIComponents';
import FinancialCoachingConsentScreen from '../components/FinancialCoachingConsentScreen';

// Types
import { RootStackParamList } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';
import { adjustColorForDarkMode } from '../utils/darkModeColors';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Standardized spacing constants (8px base unit)
const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

// Standardized typography
const TYPOGRAPHY = {
  caption: 12,
  body: 14,
  subheading: 16,
  heading: 18,
  title: 20,
  display: 24,
} as const;

interface CoachingInsight {
  id: string;
  type: 'warning' | 'tip' | 'achievement' | 'opportunity';
  title: string;
  message: string;
  category: 'local' | 'home' | 'billchop' | 'budgets' | 'goals' | 'overall';
  action?: {
    label: string;
    type: 'navigate' | 'modal' | 'function';
    destination?: string;
    execute?: () => void;
  };
  priority: number;
  bookReference?: string;
}

interface FinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  totalBillchopExpenses: number;
  netBalance: number;
  savingsRate: number;
  budgetCompliance: number;
  goalProgress: number;
  netBillchopBalance: number;
}

export default function FinancialCoachScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { colors, isDark } = useTheme();
  const { currentUser, settings } = useProfileStore();

  // State Management
  const { currentUser: authUser } = useAuthStore();
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const budgets = usePersonalFinanceStore((state) => state.budgets);
  const financialGoals = usePersonalFinanceStore((state) => state.financialGoals);
  const { expenses: sharedExpenses, getUserBalance, getTotalOwed, getTotalOwing } = useSharedExpenseStore();
  const { friends } = useFriendsStore();

  // Services
  const aiService = useAIService();
  const { balance: comprehensiveBalance } = useComprehensiveBalance();

  // Calculate balances for health score
  const owesYou = useMemo(() => getTotalOwed(userId, friends), [userId, friends, getTotalOwed]);
  const youOwe = useMemo(() => getTotalOwing(userId, friends), [userId, friends, getTotalOwing]);

  // Financial Health Analytics
  const { healthScore } = useUnifiedHealthScore({
    personalExpenses,
    budgets,
    goals: financialGoals,
    sharedExpenses,
    userId,
    owesYou,
    youOwe,
  });

  // Spending Analytics
  const { unusualSpending, spendingAlerts } = useUnusualSpendingDetection(
    personalExpenses,
    sharedExpenses,
    userId
  );

  const { habits, insights: habitInsights } = useSpendingHabits(
    personalExpenses,
    sharedExpenses,
    userId
  );

  const { forecasts } = useSpendingForecast(
    personalExpenses,
    sharedExpenses,
    userId,
    'month'
  );

  // Local State
  const [refreshing, setRefreshing] = useState(false);
  const [coachingInsights, setCoachingInsights] = useState<CoachingInsight[]>([]);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(true);
  const [useLLMCoaching, setUseLLMCoaching] = useState(true);
  const [showConsentScreen, setShowConsentScreen] = useState(false);
  // Removed insights and metrics tabs - they're redundant with Financial Health and Analytics screens
  // Financial Coach focuses solely on personalized, actionable advice
  const [selectedCategory, setSelectedCategory] = useState<'local' | 'home' | 'billchop' | 'budgets' | 'goals' | 'overall'>('local');

  const userId = currentUser?.id || authUser?.id || '';
  
  // Check if Financial Coaching is enabled
  const isFinancialCoachingEnabled = settings?.aiAssistant?.allowFinancialCoaching ?? false;
  
  // Show consent screen if disabled (only check once on mount or when setting changes)
  useEffect(() => {
    if (!isFinancialCoachingEnabled) {
      setShowConsentScreen(true);
    } else {
      setShowConsentScreen(false);
    }
  }, [isFinancialCoachingEnabled]); // Only depend on the setting, not showConsentScreen

  // Calculate comprehensive financial summary
  const financialSummary = useMemo((): FinancialSummary => {
    const userPersonalExpenses = personalExpenses.filter(e => e.userId === userId);
    const userBudgets = budgets.filter(b => b.userId === userId);
    const userGoals = financialGoals.filter(g => g.userId === userId);
    const userSharedExpenses = sharedExpenses.filter(e => !e.isDraft);

    // Income and expenses
    const totalIncome = userPersonalExpenses
      .filter(e => e.type === 'income')
      .reduce((sum, e) => sum + (e.amount || 0), 0);
    
    const totalExpenses = userPersonalExpenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + (e.amount || 0), 0);

    // Billchop expenses (user's share)
    const totalBillchopExpenses = userSharedExpenses.reduce((sum, expense) => {
      if (!expense.splitBetween || expense.splitBetween.length === 0) return sum;
      const userShare = expense.amount / expense.splitBetween.length;
      return sum + userShare;
    }, 0);

    // Budgets
    const totalBudgetLimit = userBudgets.reduce((sum, b) => sum + (b.limit || 0), 0);
    const totalBudgetSpent = userBudgets.reduce((sum, b) => sum + (b.amount || 0), 0);
    const budgetCompliance = totalBudgetLimit > 0 
      ? Math.max(0, Math.min(100, ((totalBudgetLimit - totalBudgetSpent) / totalBudgetLimit) * 100))
      : 100;

    // Goals
    const totalGoalTarget = userGoals.reduce((sum, g) => sum + (g.targetAmount || 0), 0);
    const totalGoalCurrent = userGoals.reduce((sum, g) => sum + (g.currentAmount || 0), 0);
    const goalProgress = totalGoalTarget > 0 
      ? (totalGoalCurrent / totalGoalTarget) * 100 
      : 0;

    // Balances
    const userBalance = getUserBalance(userId);
    const totalOwed = Object.values(userBalance?.owedBy || {}).reduce((sum, amt) => sum + amt, 0);
    const totalOwing = Object.values(userBalance?.owes || {}).reduce((sum, amt) => sum + amt, 0);
    const netBillchopBalance = totalOwed - totalOwing;

    // Savings rate
    const totalInflow = totalIncome;
    const totalOutflow = totalExpenses + totalBillchopExpenses;
    const savingsRate = totalInflow > 0 
      ? Math.max(0, ((totalInflow - totalOutflow) / totalInflow) * 100)
      : 0;

    const netBalance = totalIncome - totalExpenses - totalBillchopExpenses;

    return {
      totalIncome,
      totalExpenses,
      totalBillchopExpenses,
      netBalance,
      savingsRate,
      budgetCompliance,
      goalProgress,
      netBillchopBalance,
    };
  }, [userId, personalExpenses, budgets, financialGoals, sharedExpenses, getUserBalance]);

  // Calculate spending trends
  const spendingTrends = useMemo(() => {
    const userExpenses = personalExpenses.filter(e => e.userId === userId);
    const localExpenses = userExpenses.filter(e => !e.isHomeCountry && e.type === 'expense');
    const homeExpenses = userExpenses.filter(e => e.isHomeCountry && e.type === 'expense');
    
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const localLastMonth = localExpenses.filter(e => {
      const date = new Date(e.date);
      return date >= lastMonth && date < thisMonth;
    }).reduce((sum, e) => sum + (e.amount || 0), 0);
    
    const localThisMonth = localExpenses.filter(e => {
      const date = new Date(e.date);
      return date >= thisMonth;
    }).reduce((sum, e) => sum + (e.amount || 0), 0);
    
    const homeLastMonth = homeExpenses.filter(e => {
      const date = new Date(e.date);
      return date >= lastMonth && date < thisMonth;
    }).reduce((sum, e) => sum + (e.amount || 0), 0);
    
    const homeThisMonth = homeExpenses.filter(e => {
      const date = new Date(e.date);
      return date >= thisMonth;
    }).reduce((sum, e) => sum + (e.amount || 0), 0);
    
    const localTrend = localLastMonth > 0 
      ? ((localThisMonth - localLastMonth) / localLastMonth * 100) > 5 ? 'increasing' 
      : ((localThisMonth - localLastMonth) / localLastMonth * 100) < -5 ? 'decreasing' 
      : 'stable'
      : 'stable';
    
    const homeTrend = homeLastMonth > 0
      ? ((homeThisMonth - homeLastMonth) / homeLastMonth * 100) > 5 ? 'increasing'
      : ((homeThisMonth - homeLastMonth) / homeLastMonth * 100) < -5 ? 'decreasing'
      : 'stable'
      : 'stable';
    
    return { local: localTrend, home: homeTrend };
  }, [personalExpenses, userId]);

  // Generate AI coaching insights
  const isGeneratingRef = useRef(false);
  const generateCoachingInsights = useCallback(async () => {
    if (!aiService || !userId) {
      setIsGeneratingInsights(false);
      return;
    }

    // Prevent concurrent calls
    if (isGeneratingRef.current) {
      return;
    }

    isGeneratingRef.current = true;
    setIsGeneratingInsights(true);
    try {
      const userBalance = getUserBalance(userId);
      const userPersonalExpenses = personalExpenses.filter(e => e.userId === userId);
      const userBudgets = budgets.filter(b => b.userId === userId);
      const userGoals = financialGoals.filter(g => g.userId === userId);
      
      // Calculate billchop analytics
      const userSharedExpenses = sharedExpenses.filter(e => !e.isDraft);
      const totalOwed = Object.values(userBalance?.owedBy || {}).reduce((sum, amt) => sum + amt, 0);
      const totalOwing = Object.values(userBalance?.owes || {}).reduce((sum, amt) => sum + amt, 0);
      
      // Calculate settlement rate (simplified - would need actual settlement data)
      const settlementRate = userSharedExpenses.length > 0 ? 75 : 100; // Placeholder
      const avgDaysToSettle = 7; // Placeholder
      const paymentReliability = 85; // Placeholder
      
      const balanceSummary = {
        net: financialSummary.netBillchopBalance,
        totalOwed,
        totalOwing,
        settlementRate,
        avgDaysToSettle,
        paymentReliability,
      };

      // Use LLM if available, enabled, and user has consented to Financial Coaching
      const canUseLLM = useLLMCoaching 
        && settings?.aiAssistant?.allowLLM !== false 
        && (settings?.aiAssistant?.allowFinancialCoaching ?? false);
      
      const insights = await aiService.generateCoachingInsights(
        userPersonalExpenses,
        userBudgets,
        userGoals,
        balanceSummary,
        currentUser ?? undefined,
        canUseLLM,
        healthScore,
        spendingTrends,
        spendingAlerts,
        habitInsights,
        forecasts,
      );

      // Sort by priority (highest first)
      const sortedInsights = insights.sort((a, b) => b.priority - a.priority);
      setCoachingInsights(sortedInsights);
    } catch (error) {
      console.error('Error generating coaching insights:', error);
      setCoachingInsights([]);
    } finally {
      isGeneratingRef.current = false;
      setIsGeneratingInsights(false);
    }
  }, [
    aiService,
    userId,
    personalExpenses,
    budgets,
    financialGoals,
    sharedExpenses,
    getUserBalance,
    financialSummary.netBillchopBalance,
    currentUser,
    useLLMCoaching,
    settings?.aiAssistant?.allowLLM,
    settings?.aiAssistant?.allowFinancialCoaching,
    // Use stable references for these - only regenerate if they actually change
    healthScore?.overall,
    spendingTrends?.local,
    spendingTrends?.home,
    spendingAlerts?.length,
    habitInsights?.length,
    forecasts?.length,
  ]);

  // Only generate insights when consent is enabled and screen is ready
  // Use refs to track state and prevent infinite loops
  const hasGeneratedRef = useRef(false);
  const lastConsentStateRef = useRef<boolean | null>(null);
  
  useEffect(() => {
    // Only generate if:
    // 1. Consent is enabled
    // 2. Not showing consent screen
    // 3. We have a userId and aiService
    // 4. We haven't generated yet OR consent state changed from disabled to enabled
    const shouldGenerate = isFinancialCoachingEnabled && !showConsentScreen && userId && aiService;
    const consentChanged = lastConsentStateRef.current !== isFinancialCoachingEnabled;
    
    if (shouldGenerate && (!hasGeneratedRef.current || (consentChanged && isFinancialCoachingEnabled))) {
      hasGeneratedRef.current = true;
      lastConsentStateRef.current = isFinancialCoachingEnabled;
      generateCoachingInsights();
    } else if (!isFinancialCoachingEnabled || showConsentScreen) {
      // Reset when consent is disabled or consent screen is shown
      if (lastConsentStateRef.current !== isFinancialCoachingEnabled) {
        hasGeneratedRef.current = false;
        lastConsentStateRef.current = isFinancialCoachingEnabled;
        setCoachingInsights([]);
        setIsGeneratingInsights(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFinancialCoachingEnabled, showConsentScreen, userId, aiService]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await generateCoachingInsights();
    setRefreshing(false);
  }, [generateCoachingInsights]);

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return 'warning';
      case 'tip':
        return 'bulb';
      case 'achievement':
        return 'trophy';
      case 'opportunity':
        return 'trending-up';
      default:
        return 'information-circle';
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'warning':
        return adjustColorForDarkMode(colors.error, { isDark });
      case 'tip':
        return adjustColorForDarkMode(colors.info, { isDark });
      case 'achievement':
        return adjustColorForDarkMode(colors.success, { isDark });
      case 'opportunity':
        return adjustColorForDarkMode(colors.warning, { isDark });
      default:
        return adjustColorForDarkMode(colors.textSecondary, { isDark });
    }
  };

  const handleInsightAction = (insight: CoachingInsight) => {
    if (insight.action) {
      if (insight.action.type === 'navigate' && insight.action.destination) {
        navigation.navigate(insight.action.destination as any);
      } else if (insight.action.execute) {
        insight.action.execute();
      }
    }
  };

  // Detect relevant actions from advice content
  const detectRelevantActions = (
    message: string, 
    title: string, 
    category?: 'local' | 'home' | 'billchop' | 'budgets' | 'goals' | 'overall'
  ): Array<{ label: string; screen: keyof RootStackParamList; params?: any; icon: string }> => {
    const actions: Array<{ label: string; screen: keyof RootStackParamList; params?: any; icon: string }> = [];
    const lowerMessage = (message + ' ' + title).toLowerCase();

    // Category-specific default actions
    if (category === 'goals') {
      // Always show these for goals category
      actions.push({
        label: 'View Goals',
        screen: 'PersonalFinance',
        params: { initialTab: 'goals' },
        icon: 'flag',
      });
      actions.push({
        label: 'Create Goal',
        screen: 'PersonalFinance',
        params: { initialTab: 'goals', action: 'create' },
        icon: 'add-circle',
      });
    }

    if (category === 'budgets') {
      // Always show these for budgets category
      actions.push({
        label: 'Manage Budgets',
        screen: 'PersonalFinance',
        params: { initialTab: 'budget' },
        icon: 'wallet',
      });
      actions.push({
        label: 'Create Budget',
        screen: 'PersonalFinance',
        params: { initialTab: 'budget', action: 'create' },
        icon: 'add-circle',
      });
    }

    // Budget-related (content-based detection)
    if (lowerMessage.includes('budget') || lowerMessage.includes('spending limit') || lowerMessage.includes('expense limit')) {
      const exists = actions.some(a => a.label === 'Manage Budgets');
      if (!exists) {
        actions.push({
          label: 'Manage Budgets',
          screen: 'PersonalFinance',
          params: { initialTab: 'budget' },
          icon: 'wallet',
        });
      }
    }

    // Goals-related (content-based detection)
    if (lowerMessage.includes('goal') || lowerMessage.includes('save') || lowerMessage.includes('target') || lowerMessage.includes('emergency fund')) {
      const exists = actions.some(a => a.label === 'View Goals');
      if (!exists) {
        actions.push({
          label: 'View Goals',
          screen: 'PersonalFinance',
          params: { initialTab: 'goals' },
          icon: 'flag',
        });
      }
    }

    // Expenses/Transactions
    if (lowerMessage.includes('expense') || lowerMessage.includes('transaction') || lowerMessage.includes('spending') || lowerMessage.includes('track expense')) {
      actions.push({
        label: 'View Expenses',
        screen: 'ExpenseHistory',
        icon: 'receipt',
      });
    }

    // Analytics
    if (lowerMessage.includes('analyze') || lowerMessage.includes('insight') || lowerMessage.includes('trend') || lowerMessage.includes('pattern')) {
      actions.push({
        label: 'View Analytics',
        screen: 'Analytics',
        icon: 'analytics',
      });
    }

    // Billchop/Shared expenses
    if (lowerMessage.includes('billchop') || lowerMessage.includes('shared expense') || lowerMessage.includes('split') || lowerMessage.includes('settle')) {
      actions.push({
        label: 'View Billchop',
        screen: 'Billchop',
        icon: 'people',
      });
    }

    // Financial Health
    if (lowerMessage.includes('health') || lowerMessage.includes('score') || lowerMessage.includes('wellness')) {
      actions.push({
        label: 'Financial Health',
        screen: 'FinancialHealth',
        icon: 'heart',
      });
    }

    return actions;
  };

  // Premium markdown renderer for advice
  const renderPremiumAdvice = (message: string, themeColors: typeof colors, darkMode: boolean) => {
    if (!message) return null;

    // Split by lines and process
    const lines = message.split('\n').filter(line => line.trim());
    const elements: React.ReactNode[] = [];
    let currentParagraph: string[] = [];
    let listItems: string[] = [];
    let inList = false;

    const flushParagraph = () => {
      if (currentParagraph.length > 0) {
        const paragraphText = currentParagraph.join(' ');
        // Check for bold text in paragraph
        if (paragraphText.includes('**')) {
          const parts = paragraphText.split(/(\*\*[^*]+\*\*)/g);
          const textParts: React.ReactNode[] = [];
          parts.forEach((part, partIdx) => {
            if (!part) return; // Skip empty parts
            if (part.startsWith('**') && part.endsWith('**')) {
              const boldText = part.replace(/\*\*/g, '');
              if (boldText) {
                textParts.push(
                  <Text key={partIdx} style={{ fontWeight: '700', color: themeColors.textPrimary }}>
                    {boldText}
                  </Text>
                );
              }
            } else {
              const trimmedPart = part.trim();
              if (trimmedPart) {
                textParts.push(
                  <Text key={partIdx}>{trimmedPart}</Text>
                );
              }
            }
          });
          if (textParts.length > 0) {
            elements.push(
              <Text key={`para-${elements.length}`} style={{
                fontSize: TYPOGRAPHY.body,
                color: themeColors.textPrimary,
                lineHeight: 22,
                marginBottom: SPACING.lg,
                letterSpacing: 0.1,
              }}>
                {textParts}
              </Text>
            );
          }
        } else {
          elements.push(
            <Text key={`para-${elements.length}`} style={{
              fontSize: TYPOGRAPHY.body,
              color: themeColors.textPrimary,
              lineHeight: 22,
              marginBottom: SPACING.lg,
              letterSpacing: 0.1,
            }}>
              {paragraphText}
            </Text>
          );
        }
        currentParagraph = [];
      }
    };

    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <View key={`list-${elements.length}`} style={{ marginBottom: 16 }}>
            {listItems.map((item, idx) => (
              <View key={idx} style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                marginBottom: SPACING.md,
                paddingLeft: SPACING.sm,
              }}>
                <View style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: themeColors.primary,
                  marginTop: 8,
                  marginRight: SPACING.md,
                  flexShrink: 0,
                }} />
                {(() => {
                  const itemText = item.trim();
                  if (itemText.includes('**')) {
                    const parts = itemText.split(/(\*\*[^*]+\*\*)/g);
                    const textParts: React.ReactNode[] = [];
                    parts.forEach((part, partIdx) => {
                      if (!part) return; // Skip empty parts
                      if (part.startsWith('**') && part.endsWith('**')) {
                        const boldText = part.replace(/\*\*/g, '');
                        if (boldText) {
                          textParts.push(
                            <Text key={partIdx} style={{ fontWeight: '700', color: themeColors.textPrimary }}>
                              {boldText}
                            </Text>
                          );
                        }
                      } else {
                        const trimmedPart = part.trim();
                        if (trimmedPart) {
                          textParts.push(
                            <Text key={partIdx}>{trimmedPart}</Text>
                          );
                        }
                      }
                    });
                    if (textParts.length === 0) {
                      return null;
                    }
                    return (
                      <Text style={{
                        flex: 1,
                        fontSize: TYPOGRAPHY.body,
                        color: themeColors.textPrimary,
                        lineHeight: 22,
                        letterSpacing: 0.1,
                      }}>
                        {textParts}
                      </Text>
                    );
                  }
                  return (
                    <Text style={{
                      flex: 1,
                      fontSize: TYPOGRAPHY.body,
                      color: themeColors.textPrimary,
                      lineHeight: 22,
                      letterSpacing: 0.1,
                    }}>
                      {itemText}
                    </Text>
                  );
                })()}
              </View>
            ))}
          </View>
        );
        listItems = [];
        inList = false;
      }
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      
      // Headers (###, ##, #)
      if (trimmed.startsWith('###')) {
        flushParagraph();
        flushList();
        const headerText = trimmed.replace(/^###+\s*/, '').replace(/\*\*/g, '');
        elements.push(
          <View key={`header-${index}`} style={{
            marginTop: index > 0 ? SPACING.xxl : 0,
            marginBottom: SPACING.lg,
            paddingBottom: SPACING.md,
            borderBottomWidth: 2,
            borderBottomColor: themeColors.primary + '20',
          }}>
            <Text style={{
              fontSize: TYPOGRAPHY.subheading,
              fontWeight: '800',
              color: themeColors.primary,
              letterSpacing: -0.2,
            }}>
              {headerText}
            </Text>
          </View>
        );
      }
      // List items (-, *)
      else if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        flushParagraph();
        if (!inList) inList = true;
        const itemText = trimmed.replace(/^[-*]\s*/, '').replace(/\*\*/g, '');
        listItems.push(itemText);
      }
      // Regular paragraph (may contain bold text)
      else if (trimmed) {
        flushList();
        currentParagraph.push(trimmed);
      }
    });

    flushParagraph();
    flushList();

    return <View>{elements}</View>;
  };

  // categoryBreakdown removed - Metrics tab removed (data available in Analytics screen)

  // Format currency
  const formatCurrency = (amount: number) => {
    return `$${Math.abs(amount).toFixed(2)}`;
  };

  // Show consent screen if Financial Coaching is disabled
  if (showConsentScreen && !isFinancialCoachingEnabled) {
    return (
      <ErrorBoundary>
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <TopBar
            variant="screen"
            title="Financial Coach"
            subtitle="Enable AI-powered coaching"
            showBack
          />
          <FinancialCoachingConsentScreen
            onConsent={() => {
              setShowConsentScreen(false);
              generateCoachingInsights();
            }}
            onDismiss={() => {
              navigation.goBack();
            }}
          />
        </View>
      </ErrorBoundary>
    );
  }

  // Filter insights by selected category
  const filteredInsights = useMemo(() => {
    return coachingInsights.filter(i => i.category === selectedCategory);
  }, [coachingInsights, selectedCategory]);

  // Available categories for filter chips - always show all in specified order
  const availableCategories: Array<'local' | 'home' | 'billchop' | 'budgets' | 'goals' | 'overall'> = useMemo(() => {
    // Always return all categories in the specified order
    return ['local', 'home', 'billchop', 'budgets', 'goals', 'overall'];
  }, []);

  return (
    <ErrorBoundary>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar
          variant="screen"
          title="Financial Coach"
          subtitle="AI-powered financial guidance"
          showBack
        />

        {/* No tabs needed - Financial Coach focuses solely on personalized advice */}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingBottom: Math.max(insets.bottom, SPACING.xl) + 100,
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        >
          {/* Personalized Financial Advice - Primary Focus */}
          <>
              {/* Compact Hero Balance - Actionable */}
              <Animated.View entering={FadeInUp.delay(50)} style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg, marginBottom: SPACING.lg }}>
                <TouchableOpacity
                  onPress={() => navigation.navigate('FinancialHealth')}
                  activeOpacity={0.8}
                  accessibilityLabel="View detailed financial health"
                  accessibilityRole="button"
                >
                  <LinearGradient
                    colors={isDark 
                      ? [adjustColorForDarkMode(colors.primary, { isDark }), adjustColorForDarkMode(colors.accent, { isDark })]
                      : [colors.primary, colors.accent]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      borderRadius: SPACING.lg,
                      padding: SPACING.lg,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: TYPOGRAPHY.caption,
                        fontWeight: '600',
                        color: 'rgba(255, 255, 255, 0.9)',
                        marginBottom: SPACING.xs,
                      }}>
                        Net Balance
                      </Text>
                      <Text style={{
                        fontSize: TYPOGRAPHY.display,
                        fontWeight: '800',
                        color: 'white',
                      }}>
                        {formatCurrency(financialSummary.netBalance)}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="rgba(255, 255, 255, 0.9)" />
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>

              {/* Category Filter Chips */}
              <Animated.View entering={FadeInUp.delay(75)} style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg }}>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: SPACING.sm, paddingRight: SPACING.lg }}
                >
                  {availableCategories.map((category) => {
                    const categoryLabels: Record<string, string> = {
                      local: 'Local Finances',
                      home: 'Home Finances',
                      billchop: 'Billchop',
                      budgets: 'Budgets',
                      goals: 'Goals',
                      overall: 'Overall',
                    };
                    return (
                      <TouchableOpacity
                        key={category}
                        onPress={() => setSelectedCategory(category)}
                        accessibilityLabel={`Filter by ${categoryLabels[category] || category}`}
                        accessibilityRole="button"
                        style={{
                          paddingHorizontal: SPACING.lg,
                          paddingVertical: SPACING.sm,
                          borderRadius: 20,
                          backgroundColor: selectedCategory === category ? colors.primary : colors.surfaceVariant,
                          borderWidth: 1,
                          borderColor: selectedCategory === category ? colors.primary : colors.border,
                          minHeight: 36,
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{
                          fontSize: TYPOGRAPHY.body,
                          fontWeight: '600',
                          color: selectedCategory === category ? 'white' : colors.textPrimary,
                        }}>
                          {categoryLabels[category] || category}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </Animated.View>

              {/* Categorized Financial Advice - Primary Focus */}
              <Animated.View entering={FadeInUp.delay(100)} style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.xxl }}>
                {isGeneratingInsights && filteredInsights.length === 0 ? (
                  <View 
                    style={{
                      backgroundColor: colors.surface,
                      borderRadius: SPACING.lg,
                      padding: SPACING.xxxl * 1.5,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    accessibilityLabel="Loading financial advice"
                    accessibilityRole="progressbar"
                  >
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={{
                      marginTop: SPACING.lg,
                      fontSize: TYPOGRAPHY.body,
                      fontWeight: '600',
                      color: colors.textPrimary,
                    }}>
                      Analyzing your finances...
                    </Text>
                    <Text style={{
                      marginTop: SPACING.sm,
                      fontSize: TYPOGRAPHY.caption,
                      color: colors.textSecondary,
                      textAlign: 'center',
                    }}>
                      Generating personalized advice based on your financial data
                    </Text>
                  </View>
                ) : filteredInsights.length === 0 ? (
                  <View 
                    style={{
                      backgroundColor: colors.surface,
                      borderRadius: SPACING.lg,
                      padding: SPACING.xxxl * 1.5,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    accessibilityLabel={`No ${selectedCategory} advice available. Try selecting a different category or check back later`}
                    accessibilityRole="text"
                  >
                    <Ionicons name="information-circle-outline" size={48} color={colors.textSecondary} />
                    <Text style={{
                      marginTop: SPACING.lg,
                      fontSize: TYPOGRAPHY.subheading,
                      fontWeight: '700',
                      color: colors.textPrimary,
                      textAlign: 'center',
                    }}>
                      {(() => {
                        const categoryLabels: Record<string, string> = {
                          local: 'Local Finances',
                          home: 'Home Finances',
                          billchop: 'Billchop',
                          budgets: 'Budgets',
                          goals: 'Goals',
                          overall: 'Overall',
                        };
                        return `No ${categoryLabels[selectedCategory] || selectedCategory} advice available`;
                      })()}
                    </Text>
                    <Text style={{
                      marginTop: SPACING.sm,
                      fontSize: TYPOGRAPHY.body,
                      color: colors.textSecondary,
                      textAlign: 'center',
                    }}>
                      Try selecting a different category or check back later
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: SPACING.lg }}>
                    {/* Group insights by category */}
                    {(['local', 'home', 'billchop', 'budgets', 'goals', 'overall'] as const).map((category) => {
                      const categoryInsights = filteredInsights.filter(i => i.category === category);
                      if (categoryInsights.length === 0) return null;

                      const categoryTitles: Record<typeof category, string> = {
                        local: 'Local Expenses',
                        home: 'Home Expenses',
                        billchop: 'Billchop & Shared Expenses',
                        budgets: 'Budgets & Spending Limits',
                        goals: 'Goals & Savings',
                        overall: 'Overall Financial Health',
                      };

                      const categoryIcons: Record<typeof category, string> = {
                        local: 'location',
                        home: 'home',
                        billchop: 'people',
                        budgets: 'wallet',
                        goals: 'flag',
                        overall: 'heart',
                      };

                      const primaryInsight = categoryInsights[0];
                      const insightColor = getInsightColor(primaryInsight.type);

                      return (
                        <Animated.View
                          key={category}
                          entering={FadeInDown.delay(150)}
                        >
                          <View style={{
                            backgroundColor: colors.surface,
                            borderRadius: SPACING.xl,
                            borderLeftWidth: 4,
                            borderLeftColor: insightColor,
                            borderWidth: 1,
                            borderColor: colors.border,
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.05,
                            shadowRadius: 8,
                            elevation: 2,
                            overflow: 'hidden',
                          }}
                          accessibilityLabel={`${categoryTitles[category]} advice card`}
                          accessibilityRole="article"
                          >
                            <View style={{ padding: SPACING.xl }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg }}>
                                <View style={{
                                  width: 40,
                                  height: 40,
                                  borderRadius: 20,
                                  backgroundColor: `${insightColor}20`,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  marginRight: SPACING.md,
                                }}>
                                  <Ionicons name={categoryIcons[category] as any} size={20} color={insightColor} />
                                </View>
                                <Text style={{
                                  fontSize: TYPOGRAPHY.heading,
                                  fontWeight: '800',
                                  color: colors.textPrimary,
                                  letterSpacing: -0.3,
                                }}>
                                  {categoryTitles[category]}
                                </Text>
                              </View>
                              <ScrollView
                                showsVerticalScrollIndicator={false}
                                style={{ maxHeight: 400 }}
                                contentContainerStyle={{ paddingBottom: SPACING.sm }}
                              >
                                {categoryInsights.map((insight, idx) => (
                                  <View key={insight.id} style={{ marginBottom: idx < categoryInsights.length - 1 ? SPACING.xl : 0 }}>
                                    {idx > 0 && (
                                      <View style={{
                                        marginBottom: SPACING.lg,
                                        paddingBottom: SPACING.lg,
                                        borderBottomWidth: 1,
                                        borderBottomColor: colors.border,
                                      }}>
                                        <Text style={{
                                          fontSize: TYPOGRAPHY.subheading,
                                          fontWeight: '700',
                                          color: colors.textPrimary,
                                          marginBottom: SPACING.sm,
                                        }}>
                                          {insight.title}
                                        </Text>
                                      </View>
                                    )}
                                    {idx === 0 && (
                                      <Text style={{
                                        fontSize: TYPOGRAPHY.subheading,
                                        fontWeight: '700',
                                        color: colors.textPrimary,
                                        marginBottom: SPACING.md,
                                      }}>
                                        {insight.title}
                                      </Text>
                                    )}
                                    {renderPremiumAdvice(insight.message, colors, isDark)}
                                  </View>
                                ))}
                              </ScrollView>
                            </View>
                            
                            {/* Contextual Action Buttons - Only for non-overall categories */}
                            {category !== 'overall' && (
                              <View style={{
                                paddingHorizontal: SPACING.xl,
                                paddingBottom: SPACING.xl,
                                borderTopWidth: 1,
                                borderTopColor: colors.border,
                                paddingTop: SPACING.lg,
                                backgroundColor: colors.surface,
                              }}>
                                {(() => {
                                  const primaryMessage = primaryInsight.message + ' ' + primaryInsight.title;
                                  const relevantActions = detectRelevantActions(primaryMessage, primaryInsight.title, category);
                                  
                                  const actionsToShow = relevantActions.length > 0 ? relevantActions : (primaryInsight.action ? [{
                                    label: primaryInsight.action.label,
                                    screen: primaryInsight.action.destination as keyof RootStackParamList,
                                    params: category === 'budgets' ? { initialTab: 'budget' } : category === 'goals' ? { initialTab: 'goals' } : undefined,
                                    icon: categoryIcons[category],
                                  }] : []);
                                  
                                  if (actionsToShow.length === 0) return null;
                                  
                                  return (
                                    <View style={{ gap: SPACING.sm + 2 }}>
                                      <Text style={{
                                        fontSize: TYPOGRAPHY.caption,
                                        fontWeight: '600',
                                        color: colors.textSecondary,
                                        marginBottom: SPACING.sm,
                                        textTransform: 'uppercase',
                                        letterSpacing: 0.5,
                                      }}>
                                        Quick Actions
                                      </Text>
                                      {actionsToShow.map((action, actionIdx) => (
                                        <TouchableOpacity
                                          key={actionIdx}
                                          onPress={() => {
                                            if (action.params) {
                                              navigation.navigate(action.screen, action.params as any);
                                            } else {
                                              navigation.navigate(action.screen);
                                            }
                                          }}
                                          accessibilityLabel={action.label}
                                          accessibilityRole="button"
                                          style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            backgroundColor: `${insightColor}10`,
                                            borderRadius: SPACING.md,
                                            padding: SPACING.md + 2,
                                            borderWidth: 1,
                                            borderColor: `${insightColor}30`,
                                            minHeight: 44, // Accessibility
                                          }}
                                        >
                                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                            <View style={{
                                              width: 36,
                                              height: 36,
                                              borderRadius: 18,
                                              backgroundColor: `${insightColor}20`,
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              marginRight: SPACING.md,
                                            }}>
                                              <Ionicons
                                                name={action.icon as any}
                                                size={18}
                                                color={insightColor}
                                              />
                                            </View>
                                            <Text style={{
                                              fontSize: TYPOGRAPHY.body,
                                              fontWeight: '600',
                                              color: colors.textPrimary,
                                              flex: 1,
                                            }}>
                                              {action.label}
                                            </Text>
                                          </View>
                                          <Ionicons
                                            name="chevron-forward"
                                            size={20}
                                            color={insightColor}
                                          />
                                        </TouchableOpacity>
                                      ))}
                                    </View>
                                  );
                                })()}
                              </View>
                            )}
                          </View>
                        </Animated.View>
                      );
                    })}
                  </View>
                )}
              </Animated.View>
            </>
          )}
        </ScrollView>
      </View>
    </ErrorBoundary>
  );
}
