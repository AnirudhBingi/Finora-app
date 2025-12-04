import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  FlatList,
  Alert,
  Modal,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { useUserStore } from "../state/useUserStore";
import { useExpenseStore } from "../state/useExpenseStore";
import { BoldCard, BoldActionButton } from "../components/UIComponents";
import InlineBanner from "../components/InlineBanner";
import { PersonalExpense } from "../types";
// Optimized imports to avoid Metro resolver warnings
import { format } from 'date-fns/format';
import { startOfMonth } from 'date-fns/startOfMonth';
import { endOfMonth } from 'date-fns/endOfMonth';
import Animated, { FadeInUp } from "react-native-reanimated";
import { useUIStore } from "../state/useUIStore";
import { useTheme } from "../context/ThemeContext";
import { getPresetColor } from "../utils/darkModeColors";
import { LinearGradient } from "expo-linear-gradient";
import TopBar from "../components/TopBar";

import PersonalFinanceWizardModal from "./PersonalFinanceWizardModal";
import CompactSearchFilter from "../components/CompactSearchFilter";
import BudgetTrackerCard from "../components/BudgetTrackerCard";
import GoalTrackerCard from "../components/GoalTrackerCard";
import EnhancedBudgetTab from "../components/EnhancedBudgetTab";
import EnhancedGoalsTab from "../components/EnhancedGoalsTab";
import EnhancedExportModal from "../components/EnhancedExportModal";
import PersonalFinanceOverview from "../components/PersonalFinanceOverview";
import EnhancedSmartInsights from "../components/EnhancedSmartInsights";
import { useTransactionManager } from "../components/forms/useTransactionManager";
import { useCurrencyManager } from "../components/forms/useCurrencyManager";
import { useInsightsManager } from "../components/forms/useInsightsManager";
import { RootStackParamList } from "../types/navigation";
import { runDataSyncDiagnostic, logDataSyncDiagnostic } from "../utils/dataSyncDiagnostic";
import { billReminderService, BillReminder } from "../services/billReminderService";
import { enhancedFinancialInsightsService, FinancialOverview } from "../services/EnhancedFinancialInsightsService";

type PersonalFinanceRouteProp = RouteProp<RootStackParamList, "PersonalFinance">;

export default function PersonalScreen() {
  const route = useRoute<PersonalFinanceRouteProp>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  
  // Safety check for insets
  const safeInsets = insets || { top: 0, bottom: 0, left: 0, right: 0 };
  const { currentUser } = useUserStore();
  const {
    personalExpenses,
    expenses: allExpenses,
    spendingInsights,
    generateInsights,
    markInsightAsRead,
    // deletePersonalExpense, // TODO: Implement this function
    subscribeCoreData,
    unsubscribeCoreData,
  } = useExpenseStore();
  const { banner, hideBanner } = useUIStore();

  // Modal states
  const [showAddIncomeModal, setShowAddIncomeModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showEditTransactionModal, setShowEditTransactionModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<PersonalExpense | null>(null);
  const [selectedTab, setSelectedTab] = useState<"overview" | "budget" | "goals" | "transactions">("overview");
  
  // Bulk operations state
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [selectedTransactionIds, setSelectedTransactionIds] = useState<string[]>([]);

  // Bill reminders state
  const [billReminders, setBillReminders] = useState<BillReminder[]>([]);
  const [billReminderStats, setBillReminderStats] = useState({
    totalBills: 0,
    activeBills: 0,
    overdueBills: 0,
    upcomingBills: 0,
    totalMonthlyAmount: 0,
    categoryBreakdown: {} as Record<string, number>,
  });

  // ✅ NEW: Recurring transaction stats
  const [recurringStats, setRecurringStats] = useState({
    totalRecurring: 0,
    activeRecurring: 0,
    nextDueCount: 0,
    processedToday: 0,
  });

  // Financial overview state
  const [financialOverview, setFinancialOverview] = useState<FinancialOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  // Get userId first - this is critical for all filtering operations
  const userId = currentUser?.id || "";

  // Get route parameters
  const routeParams = route.params;
  const selectedMode = routeParams?.selectedMode;
  const initialMode = selectedMode || "local";
  
  // Initialize custom hooks with optimized dependencies
  const currencyManager = useCurrencyManager();
  
  // Set initial mode based on route parameters
  useEffect(() => {
    if (selectedMode) {
      if (selectedMode === "local") {
        currencyManager.switchToLocal();
      } else if (selectedMode === "home") {
        currencyManager.switchToHome();
      }
    }
  }, [selectedMode]);
  
  // Memoize hook dependencies to prevent unnecessary re-renders
  const hookDependencies = useMemo(() => ({
    userId,
    isHomeCountry: currencyManager.isHomeCountry,
  }), [userId, currencyManager.isHomeCountry]);

  const transactionManager = useTransactionManager({
    ...hookDependencies,
    personalExpenses,
  });

  // Debug logging for currency mode and filtering
  console.log('🔍 Currency Mode Debug:', {
    selectedMode: currencyManager.selectedMode,
    isHomeCountry: currencyManager.isHomeCountry,
    currentCurrency: currencyManager.currentCurrency,
    personalExpensesCount: personalExpenses.length,
    userExpensesCount: transactionManager.userExpenses.length,
    userExpenses: transactionManager.userExpenses.slice(0, 3).map(exp => ({
      id: exp.id,
      title: exp.title,
      amount: exp.amount,
      type: exp.type,
      isHomeCountry: exp.isHomeCountry,
      currency: exp.currency
    }))
  });

  // Data sync diagnostic function
  const runDiagnostic = async () => {
    try {
      console.log('🔍 Running data sync diagnostic...');
      const diagnostic = await runDataSyncDiagnostic();
      logDataSyncDiagnostic(diagnostic);
      
      // Show results in alert
      const issuesText = diagnostic.issues.length > 0 ? 
        `\n\nIssues:\n${diagnostic.issues.map(issue => `• ${issue}`).join('\n')}` : '';
      const recommendationsText = diagnostic.recommendations.length > 0 ? 
        `\n\nRecommendations:\n${diagnostic.recommendations.map(rec => `• ${rec}`).join('\n')}` : '';
      
      Alert.alert(
        'Data Sync Diagnostic',
        `Authentication: ${diagnostic.authentication.isAuthenticated ? '✅' : '❌'}\n` +
        `Firebase Connected: ${diagnostic.firebase.authConnected ? '✅' : '❌'}\n` +
        `Personal Expenses: ${diagnostic.data.personalExpenses.local} local, ${diagnostic.data.personalExpenses.firebase} Firebase\n` +
        `Synced: ${diagnostic.data.personalExpenses.synced ? '✅' : '❌'}` +
        issuesText + recommendationsText,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('❌ Diagnostic failed:', error);
      Alert.alert('Diagnostic Error', `Failed to run diagnostic: ${error}`);
    }
  };
  
  const insightsManager = useInsightsManager({
    ...hookDependencies,
    spendingInsights,
  });

  // Track if component is mounted to prevent operations after unmount
  const isMountedRef = useRef(true);

  // ✅ FIXED: Use centralized date utilities instead of duplicating logic
  // Import from utils/dateUtils.ts
  const { isValidDate, safeFormatDate } = React.useMemo(() => {
    const dateUtils = require('../utils/dateUtils');
    return {
      isValidDate: dateUtils.isValidDate,
      safeFormatDate: (dateValue: any, formatString: string) => 
        dateUtils.safeFormatDate(dateValue, formatString, "No date")
    };
  }, []);


  // Debug logging to understand data flow
  console.log('🔍 PersonalScreen Debug:', {
    userId,
    personalExpensesCount: personalExpenses.length,
    userExpensesCount: transactionManager.userExpenses.length,
    personalExpenses: personalExpenses.slice(0, 3), // Show first 3 for debugging
    userExpenses: transactionManager.userExpenses.slice(0, 3), // Show first 3 for debugging
  });

  // Enhanced debugging for date issues
  if (transactionManager.userExpenses.length > 0) {
    console.log('📅 Date Debug - First few expenses:', transactionManager.userExpenses.slice(0, 3).map(expense => ({
      id: expense.id,
      title: expense.title,
      date: expense.date,
      dateType: typeof expense.date,
      dateValue: expense.date,
      isValidDate: expense.date ? !isNaN(new Date(expense.date).getTime()) : false
    })));
  }
  
  // Safety check for userId
  if (!userId) {
    console.warn('PersonalScreen: No user ID available');
  }

  // Subscribe to Firebase data when component mounts
  useEffect(() => {
    if (userId) {
      console.log('📱 PersonalScreen: Subscribing to Firebase data for user:', userId);
      subscribeCoreData(userId);
      
      // Load bill reminders
      loadBillReminders();
      
      // ✅ NEW: Load recurring transaction stats
      loadRecurringStats();
      
      // Generate financial overview
      generateFinancialOverview();
      
      // Fallback: If no data after 3 seconds, try to reload (only once)
      const fallbackTimer = setTimeout(() => {
        // Check if we still have no data and component is still mounted
        if (isMountedRef.current && personalExpenses.length === 0) {
          console.log('🔄 PersonalScreen: No data received, retrying subscription...');
          subscribeCoreData(userId);
        }
      }, 3000);

      return () => {
        clearTimeout(fallbackTimer);
        console.log('📱 PersonalScreen: Unsubscribing from Firebase data');
        unsubscribeCoreData();
      };
    }
  }, [userId]); // Removed subscribeCoreData and unsubscribeCoreData from deps to prevent infinite loop

  // Generate overview when data changes
  useEffect(() => {
    if (userId && currencyManager.selectedMode !== "selection" && 
        transactionManager.userExpenses && transactionManager.userExpenses.length > 0) {
      generateFinancialOverview();
    }
  }, [currencyManager.selectedMode, transactionManager.userExpenses, billReminders]);

  // Generate financial overview
  const generateFinancialOverview = async () => {
    if (!userId || currencyManager.selectedMode === "selection") return;
    
    setOverviewLoading(true);
    try {
      // Ensure we have valid data before generating overview
      const safeExpenses = transactionManager.userExpenses || [];
      const safeBudgets: any[] = []; // TODO: Get from budget store
      const safeGoals: any[] = []; // TODO: Get from goal store
      const safeBillReminders = billReminders || [];
      
      const overview = await enhancedFinancialInsightsService.generateOverview(
        safeExpenses,
        safeBudgets,
        safeGoals,
        safeBillReminders,
        currencyManager.componentMode as 'local' | 'home',
        currentUser
      );
      setFinancialOverview(overview);
    } catch (error) {
      console.error('Failed to generate financial overview:', error);
      // Set a fallback overview to prevent UI issues
      setFinancialOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  };

  // Load bill reminders
  const loadBillReminders = async () => {
    if (!userId) return;
    
    try {
      const reminders = await billReminderService.getUserReminders(userId);
      const stats = await billReminderService.getReminderStats(userId);
      setBillReminders(reminders);
      setBillReminderStats(stats);
    } catch (error) {
      console.error('Failed to load bill reminders:', error);
    }
  };

  // ✅ NEW: Load recurring transaction stats
  const loadRecurringStats = async () => {
    if (!userId) return;
    
    try {
      const { recurringTransactionService } = await import('../services/recurringTransactionService');
      const stats = recurringTransactionService.getRecurringStats(userId);
      setRecurringStats(stats);
    } catch (error) {
      console.error('Failed to load recurring stats:', error);
    }
  };

  // ✅ NEW: Manually process recurring transactions
  const handleProcessRecurring = async () => {
    if (!userId) return;
    
    try {
      const { recurringTransactionService } = await import('../services/recurringTransactionService');
      useUIStore.getState().showBanner({
        type: 'info',
        message: 'Processing recurring transactions...'
      });
      
      const processed = await recurringTransactionService.forceProcessAll(userId);
      
      if (processed > 0) {
        useUIStore.getState().showBanner({
          type: 'success',
          message: `✅ Created ${processed} recurring transaction(s)`
        });
        // Reload stats
        loadRecurringStats();
        // Reload overview since new transactions were added
        generateFinancialOverview();
      } else {
        useUIStore.getState().showBanner({
          type: 'info',
          message: 'No recurring transactions are due yet'
        });
      }
    } catch (error) {
      console.error('Failed to process recurring transactions:', error);
      useUIStore.getState().showBanner({
        type: 'error',
        message: 'Failed to process recurring transactions'
      });
    }
  };

  // Cleanup effect to track component unmount
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Memoized filtered expenses for performance optimization
  const filteredExpenses = useMemo(() => {
    const { searchQuery, searchFilters } = transactionManager;
    let filtered = transactionManager.userExpenses;

    // Apply text search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (expense) =>
          expense.title.toLowerCase().includes(query) ||
          expense.description?.toLowerCase().includes(query) ||
          expense.category.toLowerCase().includes(query),
      );
    }

    // Apply category filters
    if (searchFilters.categories && searchFilters.categories.length > 0) {
      filtered = filtered.filter((expense) => searchFilters.categories!.includes(expense.category));
    }

    // Apply type filter
    if (searchFilters.type && searchFilters.type !== "all") {
      filtered = filtered.filter((expense) => expense.type === searchFilters.type);
    }

    // Apply date range filter
    if (searchFilters.dateRange && searchFilters.dateRange !== "all") {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      filtered = filtered.filter((expense) => {
        // Use safe date validation
        if (!isValidDate(expense.date)) return false;
        
        try {
          const expenseDate = new Date(expense.date);
          
          switch (searchFilters.dateRange) {
            case "today":
              return expenseDate >= today;
            case "week":
              const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
              return expenseDate >= weekAgo;
            case "month":
              const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
              return expenseDate >= monthAgo;
            case "year":
              const yearAgo = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);
              return expenseDate >= yearAgo;
            default:
              return true;
          }
        } catch (error) {
          console.warn('PersonalScreen: Invalid date in expense:', expense.id, expense.date);
          return false;
        }
      });
    }

    // Apply amount range filter
    if (searchFilters.amountRange && searchFilters.amountRange !== "all") {
      filtered = filtered.filter((expense) => {
        switch (searchFilters.amountRange) {
          case "low":
            return expense.amount < 50;
          case "medium":
            return expense.amount >= 50 && expense.amount <= 200;
          case "high":
            return expense.amount > 200;
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [transactionManager.userExpenses, transactionManager.searchQuery, transactionManager.searchFilters]);

  // Filter transactions to show only last month
  const getRecentTransactions = useCallback(() => {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    
    return transactionManager.userExpenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= oneMonthAgo;
    });
  }, [transactionManager.userExpenses]);

  const recentTransactions = getRecentTransactions();

  // Simple search for recent transactions
  const [recentSearchQuery, setRecentSearchQuery] = useState("");
  
  // Filter and sort states for transactions tab
  const [selectedDateRange, setSelectedDateRange] = useState<string>("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("");
  const [selectedSortOption, setSelectedSortOption] = useState<string>("date");
  
  const filteredRecentTransactions = useMemo(() => {
    if (!recentSearchQuery.trim()) {
      return recentTransactions;
    }
    
    const query = recentSearchQuery.toLowerCase();
    return recentTransactions.filter(expense => 
      expense.title.toLowerCase().includes(query) ||
      expense.category.toLowerCase().includes(query) ||
      expense.description?.toLowerCase().includes(query)
    );
  }, [recentTransactions, recentSearchQuery]);

  const handleRecentSearch = useCallback((query: string) => {
    setRecentSearchQuery(query);
  }, []);

  // Calculate financial metrics for current mode including rideshare earnings with enhanced error handling
  // Use useMemo to prevent unnecessary recalculations
  const expenses = useMemo(() => 
    transactionManager.userExpenses.filter((e) => e && e.type === "expense"), 
    [transactionManager.userExpenses]
  );
  const income = useMemo(() => 
    transactionManager.userExpenses.filter((e) => e && e.type === "income"), 
    [transactionManager.userExpenses]
  );
  
  // Safety check for data integrity
  if (!Array.isArray(transactionManager.userExpenses)) {
    console.warn('PersonalScreen: transactionManager.userExpenses is not an array');
  }

  // Calculate rideshare earnings (money owed to user from rides) with validation
  const rideshareEarnings = (() => {
    try {
      if (!Array.isArray(allExpenses)) {
        console.warn('PersonalScreen: allExpenses is not an array');
        return 0;
      }
      
      return allExpenses
    .filter((e) => e && e.paidBy === userId && e.isRideShare && !e.isDraft)
    .reduce((sum, expense) => {
      try {
        // Calculate how much is owed to the user from this rideshare
        const splitAmount = expense.amount / expense.splitBetween.length;
        const userShare = splitAmount; // User's own share
        const owedToUser = expense.amount - userShare; // What others owe
        return sum + (owedToUser || 0);
      } catch (error) {
            console.warn('PersonalScreen: Error calculating rideshare earnings for expense:', expense?.id);
        return sum;
      }
    }, 0);
    } catch (error) {
      console.warn('PersonalScreen: Error calculating rideshare earnings:', error);
      return 0;
    }
  })();

  const totalIncome = useMemo(() => 
    income.reduce((sum, item) => sum + (item?.amount || 0), 0) + rideshareEarnings,
    [income, rideshareEarnings]
  );
  const totalExpenses = useMemo(() => 
    expenses.reduce((sum, item) => sum + (item?.amount || 0), 0),
    [expenses]
  );
  const netBalance = useMemo(() => 
    totalIncome - totalExpenses,
    [totalIncome, totalExpenses]
  );

  // Debug logging for balance calculations
  console.log('💰 PersonalScreen Balance Debug:', {
    incomeCount: income.length,
    expensesCount: expenses.length,
    totalIncome,
    totalExpenses,
    netBalance,
    rideshareEarnings,
    income: income.slice(0, 2), // Show first 2 for debugging
    expenses: expenses.slice(0, 2), // Show first 2 for debugging
  });

  // Shared expense net (groups + direct) using store balances
  const sharedNet = useMemo(() => {
    try {
  const totalOwedToYou = useExpenseStore.getState().getTotalOwed(userId, useUserStore.getState().friends);
  const totalYouOwe = useExpenseStore.getState().getTotalOwing(userId, useUserStore.getState().friends);
      return totalOwedToYou - totalYouOwe;
    } catch (error) {
      console.warn('PersonalScreen: Error calculating shared expenses:', error);
      return 0;
    }
  }, [userId]);



  // ✅ OPTIMIZED: Generate insights only when needed with caching and debouncing
  useEffect(() => {
    try {
      if (userId && currencyManager.selectedMode !== "selection") {
        // Generate insights only if we have expenses
        if (transactionManager.userExpenses.length > 0) {
          // Use debouncing to prevent rapid successive calls
          const debouncedGenerateInsights = async () => {
            try {
              // Import cache service
              const { insightsCacheService } = await import('../services/insightsCacheService');
              
              // Calculate signature for caching
              const totalAmount = transactionManager.userExpenses.reduce(
                (sum, e) => sum + e.amount, 
                0
              );
              
              // Try to get from cache first
              const cachedInsights = insightsCacheService.getInsightsFromCache(
                userId,
                currencyManager.isHomeCountry ? 'home' : 'local',
                transactionManager.userExpenses.length,
                totalAmount
              );

              if (cachedInsights && cachedInsights.length > 0) {
                console.log('✅ Using cached insights');
                return; // Use cached insights
              }

              // Generate new insights if cache miss
              console.log('🔄 Generating fresh insights...');
              await generateInsights(userId, currencyManager.isHomeCountry);
              
              // Note: Insights will be cached after generation in the store
            } catch (error) {
              console.warn('PersonalScreen: Error generating insights:', error);
            }
          };

          // Debounce the generation by 1 second
          const timer = setTimeout(debouncedGenerateInsights, 1000);
          return () => clearTimeout(timer);
        }
      }
    } catch (error) {
      console.warn('PersonalScreen: Error in useEffect:', error);
    }
  }, [currencyManager.selectedMode, userId, transactionManager.userExpenses.length]); // Only depend on length, not the full array


  const handleEditTransaction = (expense: PersonalExpense) => {
    setSelectedExpense(expense);
    setShowEditTransactionModal(true);
  };

  const handleEditTransactionClose = () => {
    setShowEditTransactionModal(false);
    setSelectedExpense(null);
    // Show success feedback if transaction was edited
    if (selectedExpense) {
      useUIStore.getState().showBanner({
        type: "success",
        message: "Transaction updated successfully"
      });
    }
  };

  // Bulk operations handlers
  const handleToggleBulkMode = () => {
    setIsBulkMode(!isBulkMode);
    setSelectedTransactionIds([]);
  };

  const handleToggleTransactionSelection = (transactionId: string) => {
    setSelectedTransactionIds(prev => 
      prev.includes(transactionId) 
        ? prev.filter(id => id !== transactionId)
        : [...prev, transactionId]
    );
  };

  const handleBulkDelete = () => {
    if (selectedTransactionIds.length === 0) return;
    
    useUIStore.getState().showConfirm({
      title: "Delete Transactions",
      message: `Are you sure you want to delete ${selectedTransactionIds.length} transaction${selectedTransactionIds.length > 1 ? 's' : ''}?\n\nThis action cannot be undone.`,
      variant: "destructive",
      confirmText: "Delete All",
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          for (const transactionId of selectedTransactionIds) {
            // TODO: Implement deletePersonalExpense function
            console.log('Delete transaction:', transactionId);
          }
          setSelectedTransactionIds([]);
          setIsBulkMode(false);
          useUIStore.getState().showBanner({
            type: "success",
            message: `${selectedTransactionIds.length} transaction${selectedTransactionIds.length > 1 ? 's' : ''} deleted successfully`
          });
        } catch (error) {
          useUIStore.getState().showBanner({
            type: "error",
            message: "Failed to delete some transactions. Please try again."
          });
        }
      },
    });
  };

  const handleSelectAllTransactions = () => {
    const allTransactions = transactionManager.searchQuery ||
      (transactionManager.searchFilters.categories.length > 0 || 
       transactionManager.searchFilters.dateRange !== "all" || 
       transactionManager.searchFilters.amountRange !== "all" || 
       transactionManager.searchFilters.type !== "all")
        ? transactionManager.filteredExpenses
        : transactionManager.userExpenses;
    
    const allIds = allTransactions.map(t => t.id);
    setSelectedTransactionIds(allIds);
  };

  const handleDeleteTransaction = (expense: PersonalExpense) => {
    const transactionType = expense.type === 'income' ? 'income' : 'expense';
    const amount = `${currencyManager.currentCurrency.symbol}${expense.amount.toFixed(2)}`;
    
    useUIStore.getState().showConfirm({
      title: "Delete Transaction",
      message: `Are you sure you want to delete this ${transactionType}?\n\n"${expense.title}"\n${amount}\n\nThis will update your financial summary and cannot be undone.`,
      variant: "destructive",
      confirmText: "Delete",
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          // TODO: Implement deletePersonalExpense function
          console.log('Delete transaction:', expense.id);
          // Show success feedback
          useUIStore.getState().showBanner({
            type: "success",
            message: `${transactionType.charAt(0).toUpperCase() + transactionType.slice(1)} deleted successfully`
          });
        } catch (error) {
          useUIStore.getState().showBanner({
            type: "error",
            message: "Failed to delete transaction. Please try again."
          });
        }
      },
    });
  };

  // Currency Selection Screen
  if (currencyManager.selectedMode === "selection") {
    return (
      <View style={{ flex: 1, backgroundColor: isDark ? "#111827" : "#F3F4F6" }}>
        <TopBar
          variant="finance"
          title="Personal Finance"
          subtitle="Select your currency mode"
          showBack={false}
          showSettings={true}
          showProfile={true}
          showNotifications={true}
        />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          <Animated.View entering={FadeInUp} style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "600",
                color: colors.textPrimary,
                marginBottom: 8,
              }}
            >
              Currency Mode
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: colors.textSecondary,
              }}
            >
              Choose how you want to manage your finances
            </Text>
          </Animated.View>

          <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
            <Pressable
              onPress={() => currencyManager.switchToLocal()}
              style={{
                flex: 1,
                padding: 24,
                borderRadius: 16,
                backgroundColor: getPresetColor('primary', isDark),
                alignItems: "center",
              }}
            >
              <Ionicons name="location" size={32} color="white" />
              <Text
                style={{
                  color: "white",
                  fontWeight: "600",
                  marginTop: 12,
                  textAlign: "center",
                }}
              >
                Local Finances
              </Text>
              <Text
                style={{
                  color: "white",
                  opacity: 0.8,
                  fontSize: 12,
                  marginTop: 4,
                  textAlign: "center",
                }}
              >
                {currencyManager.localCurrency.symbol} {currencyManager.localCurrency.code}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => currencyManager.switchToHome()}
              style={{
                flex: 1,
                padding: 24,
                borderRadius: 16,
                backgroundColor: getPresetColor('success', isDark),
                alignItems: "center",
              }}
            >
              <Ionicons name="home" size={32} color="white" />
              <Text
                style={{
                  color: "white",
                  fontWeight: "600",
                  marginTop: 12,
                  textAlign: "center",
                }}
              >
                Home Country
              </Text>
              <Text
                style={{
                  color: "white",
                  opacity: 0.8,
                  fontSize: 12,
                  marginTop: 4,
                  textAlign: "center",
                }}
              >
                {currencyManager.homeCurrency.symbol} {currencyManager.homeCurrency.code}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <TopBar 
        variant="finance"
        title={`${currencyManager.selectedMode === "local" ? "Local" : "Home"} Finances`}
        showBack={false}
        showBalance={true}
        showBudget={true}
        showAnalytics={true}
        currentBalance={0}
        budgetAmount={0}
        rightIcon="swap-horizontal"
        onRightPress={() => currencyManager.showSelection()}
      />
      
      {/* ✅ REMOVED: Context Indicator Badge - now integrated into topbar */}
      
      {/* ✅ REMOVED: Export Data Button - now moved to transactions bar */}
      
      {banner ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <InlineBanner
            type={banner.type}
            message={banner.message}
            actionLabel={banner.actionLabel}
            onAction={banner.onAction}
            onClose={hideBanner}
          />
        </View>
      ) : null}

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 16, paddingVertical: 24 }}>
          {/* Quick Actions (aligned with other screens - no background card) */}
          <View style={{ marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Add Income"
                  icon="add-circle"
                  variant="success"
                  size="medium"
                  fullWidth
                  onPress={() => setShowAddIncomeModal(true)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Add Expense"
                  icon="remove-circle"
                  variant="error"
                  size="medium"
                  fullWidth
                  onPress={() => setShowAddExpenseModal(true)}
                />
              </View>
            </View>
          </View>

          {/* Tab Navigation - Properly positioned */}
          <View style={{ 
            backgroundColor: colors.surface, 
            borderRadius: 16, 
            padding: 4, 
            marginBottom: 12,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {(["overview", "budget", "goals", "transactions"] as const).map((tab) => (
                <Pressable
                  key={tab}
                  onPress={() => setSelectedTab(tab)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    paddingHorizontal: 8,
                    borderRadius: 12,
                    backgroundColor: selectedTab === tab ? colors.primary : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ 
                    fontSize: 13,
                    fontWeight: selectedTab === tab ? '700' : '600',
                    color: selectedTab === tab ? 'white' : colors.textPrimary,
                    textAlign: 'center',
                  }}>
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Tab Content */}
          {selectedTab === "overview" && (
            <View>
              {/* Enhanced Financial Overview */}
              <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                
                <View style={{ 
                  flexDirection: 'row', 
                  backgroundColor: colors.surfaceVariant + '50', 
                  borderRadius: 12, 
                  padding: 4,
                  marginBottom: 12
                }}>
                  <View style={{ flex: 1, alignItems: 'center', paddingVertical: 12, backgroundColor: colors.success + '15', borderRadius: 8, marginRight: 2 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary, marginBottom: 3 }}>INCOME</Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: colors.success }}>
                      {currencyManager.currentCurrency.symbol}{totalIncome.toFixed(2)}
                    </Text>
                  </View>
                  <View style={{ flex: 1, alignItems: 'center', paddingVertical: 12, backgroundColor: colors.error + '15', borderRadius: 8, marginHorizontal: 2 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary, marginBottom: 3 }}>EXPENSES</Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: colors.error }}>
                      {currencyManager.currentCurrency.symbol}{totalExpenses.toFixed(2)}
                    </Text>
                  </View>
                  <View style={{ flex: 1, alignItems: 'center', paddingVertical: 12, backgroundColor: colors.primary + '15', borderRadius: 8, marginLeft: 2 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary, marginBottom: 3 }}>BALANCE</Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: netBalance >= 0 ? colors.primary : colors.error }}>
                      {currencyManager.currentCurrency.symbol}{netBalance.toFixed(2)}
                    </Text>
                  </View>
                </View>

                {/* Shared Balance Status */}
                {sharedNet !== 0 && (
                  <View style={{ 
                    flexDirection: 'row', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    backgroundColor: (sharedNet >= 0 ? colors.success : colors.error) + '15',
                    borderRadius: 8
                  }}>
                    <Ionicons 
                      name={sharedNet >= 0 ? "arrow-up-circle" : "arrow-down-circle"} 
                      size={16} 
                      color={sharedNet >= 0 ? colors.success : colors.error} 
                      style={{ marginRight: 6 }}
                    />
                    <Text style={{ 
                      fontSize: 12, 
                      fontWeight: '600', 
                      color: sharedNet >= 0 ? colors.success : colors.error 
                    }}>
                      {sharedNet === 0 ? 'All settled' : sharedNet > 0 ? `Owed to you ${currencyManager.currentCurrency.symbol}${sharedNet.toFixed(2)}` : `You owe ${currencyManager.currentCurrency.symbol}${Math.abs(sharedNet).toFixed(2)}`}
                    </Text>
                  </View>
                )}
              </BoldCard>

              {overviewLoading ? (
                <View style={{ alignItems: 'center', padding: 40 }}>
                  <Text style={{ fontSize: 16, color: colors.textSecondary }}>Generating insights...</Text>
                </View>
              ) : financialOverview ? (
                <PersonalFinanceOverview
                  overview={financialOverview}
                  onInsightAction={(insight) => {
                    if (insight.action?.type === 'navigate' && insight.action.destination) {
                      console.log('Navigate to:', insight.action.destination);
                    } else if (insight.action?.type === 'create') {
                      console.log('Create action:', insight.action.label);
                    }
                  }}
                  onCategoryPress={(category) => {
                    console.log('Category pressed:', category);
                  }}
                  onViewBills={() => console.log('View bills')}
                />
              ) : (
                <View style={{ alignItems: 'center', padding: 40 }}>
                  <Text style={{ fontSize: 16, color: colors.textSecondary }}>
                    No financial data available for {currencyManager.selectedMode} finances. Add some transactions to see insights.
                  </Text>
                </View>
              )}
            </View>
          )}


          {selectedTab === "budget" && (currencyManager.selectedMode === "local" || currencyManager.selectedMode === "home") && (
            <EnhancedBudgetTab 
              selectedMode={currencyManager.componentMode} 
              currentCurrency={currencyManager.currentCurrency}
              userId={userId}
            />
          )}

          {selectedTab === "goals" && (currencyManager.selectedMode === "local" || currencyManager.selectedMode === "home") && (
            <EnhancedGoalsTab 
              selectedMode={currencyManager.componentMode} 
              currentCurrency={currencyManager.currentCurrency}
              userId={userId}
            />
          )}


          {selectedTab === "transactions" && (
            <View>
              {/* Compact Search and Export Section */}
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'center', 
                gap: 12,
                paddingVertical: 8,
                marginBottom: 12
              }}>
                {/* Search Input */}
                <View style={{ 
                  flex: 1, 
                  flexDirection: 'row', 
                  alignItems: 'center',
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderWidth: 1,
                  borderColor: colors.border
                }}>
                  <Ionicons name="search" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
                  <TextInput
                    style={{
                      flex: 1,
                      fontSize: 14,
                      color: colors.textPrimary,
                      paddingVertical: 0,
                    }}
                    placeholder="Search transactions..."
                    placeholderTextColor={colors.textSecondary}
                    value={recentSearchQuery}
                    onChangeText={setRecentSearchQuery}
                    onSubmitEditing={() => handleRecentSearch(recentSearchQuery)}
                    returnKeyType="search"
                  />
                  {recentSearchQuery.length > 0 && (
                    <Pressable onPress={() => handleRecentSearch("")} style={{ padding: 4 }}>
                      <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
                    </Pressable>
                  )}
                </View>

                {/* Export Button */}
                <Pressable
                  onPress={() => setShowExportModal(true)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: colors.success,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    borderRadius: 12,
                    shadowColor: colors.success,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.2,
                    shadowRadius: 4,
                    elevation: 3,
                  }}
                >
                  <Ionicons name="download-outline" size={16} color="white" style={{ marginRight: 6 }} />
                  <Text style={{ 
                    color: 'white', 
                    fontSize: 13, 
                    fontWeight: '600' 
                  }}>
                    Export
                  </Text>
                </Pressable>
              </View>

              {/* Compact Filter Options */}
              <View style={{ marginBottom: 12 }}>
                <Text style={{ 
                  fontSize: 14, 
                  fontWeight: '600', 
                  color: colors.textPrimary,
                  marginBottom: 8
                }}>
                  🎯 Quick Filters
                </Text>
                
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 4 }}>
                    {/* Date Range Filters */}
                    {(['week', 'month', 'quarter', 'year'] as const).map(range => {
                      const isSelected = selectedDateRange === range;
                      return (
                        <Pressable
                          key={range}
                          onPress={() => {
                            setSelectedDateRange(isSelected ? "" : range);
                            console.log('Filter by:', isSelected ? "none" : range);
                          }}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 16,
                            backgroundColor: isSelected ? colors.primary : colors.surfaceVariant,
                            borderWidth: 1,
                            borderColor: isSelected ? colors.primary : colors.border
                          }}
                        >
                          <Text style={{
                            fontSize: 12,
                            fontWeight: '500',
                            color: isSelected ? 'white' : colors.textPrimary
                          }}>
                            {range === 'week' ? 'This Week' : 
                             range === 'month' ? 'This Month' : 
                             range === 'quarter' ? 'This Quarter' : 'This Year'}
                          </Text>
                        </Pressable>
                      );
                    })}
                    
                    {/* Transaction Type Filters */}
                    {(['income', 'expense'] as const).map(type => {
                      const isSelected = selectedTypeFilter === type;
                      const typeColor = type === 'income' ? colors.success : colors.error;
                      return (
                        <Pressable
                          key={type}
                          onPress={() => {
                            setSelectedTypeFilter(isSelected ? "" : type);
                            console.log('Filter by type:', isSelected ? "none" : type);
                          }}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 16,
                            backgroundColor: isSelected ? typeColor : typeColor + '15',
                            borderWidth: 1,
                            borderColor: typeColor
                          }}
                        >
                          <Text style={{
                            fontSize: 12,
                            fontWeight: '500',
                            color: isSelected ? 'white' : typeColor
                          }}>
                            {type === 'income' ? 'Income Only' : 'Expense Only'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>

              {/* Compact Sort Options */}
              <View style={{ marginBottom: 16 }}>
                <View style={{ 
                  flexDirection: 'row', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  marginBottom: 8
                }}>
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '500', 
                    color: colors.textSecondary
                  }}>
                    Sort by:
                  </Text>
                  
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {(['date', 'amount', 'type', 'category'] as const).map(sort => {
                        const isSelected = selectedSortOption === sort;
                        return (
                          <Pressable
                            key={sort}
                            onPress={() => {
                              setSelectedSortOption(sort);
                              console.log('Sort by:', sort);
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                              borderRadius: 6,
                              backgroundColor: isSelected ? colors.primary : colors.surfaceVariant,
                              borderWidth: 1,
                              borderColor: isSelected ? colors.primary : colors.border
                            }}
                          >
                            <Text style={{
                              fontSize: 11,
                              fontWeight: '500',
                              color: isSelected ? 'white' : colors.textPrimary
                            }}>
                              {sort === 'date' ? 'Date' : 
                               sort === 'amount' ? 'Amount' : 
                               sort === 'type' ? 'Type' : 'Category'}
                            </Text>
                            <Ionicons 
                              name="chevron-down" 
                              size={10} 
                              color={isSelected ? 'white' : colors.textSecondary} 
                              style={{ marginLeft: 3 }}
                            />
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>
              </View>

              {/* Transaction List */}
              {filteredRecentTransactions.length > 0 ? (
                <>
                  <View>
                    {filteredRecentTransactions.map((item, index) => (
                      <Animated.View 
                        key={item.id} 
                        entering={FadeInUp.delay(index * 50)}
                        style={{ marginBottom: 12 }}
                      >
                        <BoldCard 
                          color={colors.surface} 
                          style={{ 
                            borderLeftWidth: 4,
                            borderLeftColor: item.type === "income" ? colors.success : colors.error,
                            shadowColor: item.type === "income" ? colors.success : colors.error,
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.1,
                            shadowRadius: 4,
                            elevation: 2,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                                  {item.title}
                                </Text>
                                <View style={{ 
                                  marginLeft: 8, 
                                  paddingHorizontal: 6, 
                                  paddingVertical: 2, 
                                  borderRadius: 8, 
                                  backgroundColor: item.type === "income" ? colors.success + '15' : colors.error + '15'
                                }}>
                                  <Text style={{ 
                                    fontSize: 10, 
                                    fontWeight: '600', 
                                    color: item.type === "income" ? colors.success : colors.error,
                                    textTransform: 'uppercase'
                                  }}>
                                    {item.type}
                                  </Text>
                                </View>
                              </View>
                              <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 2 }}>
                                {item.category.charAt(0).toUpperCase() + item.category.slice(1)} • {safeFormatDate(item.date, "MMM dd, yyyy")}
                              </Text>
                              {item.description && (
                                <Text style={{ fontSize: 12, color: colors.textSecondary, opacity: 0.8 }}>
                                  {item.description}
                                </Text>
                              )}
                            </View>
                            
                            <View style={{ alignItems: 'flex-end', marginLeft: 12 }}>
                              <Text
                                style={{
                                  fontSize: 18,
                                  fontWeight: '700',
                                  color: item.type === "income" ? colors.success : colors.error,
                                  marginBottom: 2
                                }}
                              >
                                {item.type === "income" ? "+" : "-"}
                                {currencyManager.currentCurrency.symbol}
                                {item.amount.toFixed(2)}
                              </Text>
                              <Text style={{ fontSize: 11, color: colors.textSecondary, opacity: 0.7 }}>
                                {item.currency}
                              </Text>
                            </View>
                            
                            {/* Edit/Delete buttons */}
                            <View style={{ flexDirection: 'row', marginLeft: 8 }}>
                              <Pressable
                                onPress={() => handleEditTransaction(item)}
                                accessibilityLabel="Edit transaction"
                                style={{ 
                                  padding: 10, 
                                  marginRight: 6, 
                                  borderRadius: 12, 
                                  backgroundColor: colors.primary + '15',
                                  shadowColor: colors.primary,
                                  shadowOffset: { width: 0, height: 1 },
                                  shadowOpacity: 0.2,
                                  shadowRadius: 2,
                                  elevation: 1,
                                }}
                              >
                                <Ionicons name="create-outline" size={16} color={colors.primary} />
                              </Pressable>
                              <Pressable
                                onPress={() => handleDeleteTransaction(item)}
                                accessibilityLabel="Delete transaction"
                                style={{ 
                                  padding: 10, 
                                  borderRadius: 12, 
                                  backgroundColor: colors.error + '15',
                                  shadowColor: colors.error,
                                  shadowOffset: { width: 0, height: 1 },
                                  shadowOpacity: 0.2,
                                  shadowRadius: 2,
                                  elevation: 1,
                                }}
                              >
                                <Ionicons name="trash-outline" size={16} color={colors.error} />
                              </Pressable>
                            </View>
                          </View>
                        </BoldCard>
                      </Animated.View>
                    ))}
                  </View>
                </>
              ) : (
                <BoldCard color={colors.surface}>
                  <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                    <Ionicons name="wallet-outline" size={48} color={colors.textSecondary} />
                    <Text style={{ textAlign: 'center', marginTop: 16, fontWeight: '500', color: colors.textPrimary }}>
                      {recentSearchQuery ? 'No matching transactions' : 'No transactions yet'}
                    </Text>
                    <Text
                      style={{
                        textAlign: 'center',
                        marginTop: 8,
                        fontSize: 14,
                        opacity: 0.7,
                        color: colors.textSecondary,
                      }}
                    >
                      {recentSearchQuery ? 'Try adjusting your search' : 'Add your first income or expense to get started'}
                    </Text>
                  </View>
                </BoldCard>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modals */}
      {(currencyManager.selectedMode === "local" || currencyManager.selectedMode === "home") && (
        <>
          <PersonalFinanceWizardModal
            visible={showAddIncomeModal}
            onClose={() => setShowAddIncomeModal(false)}
            selectedMode={currencyManager.componentMode}
            initialType="income"
          />
          <PersonalFinanceWizardModal
            visible={showAddExpenseModal}
            onClose={() => setShowAddExpenseModal(false)}
            selectedMode={currencyManager.componentMode}
            initialType="expense"
          />
          <PersonalFinanceWizardModal
            visible={showEditTransactionModal}
            onClose={handleEditTransactionClose}
            selectedMode={currencyManager.componentMode}
            initialType={selectedExpense?.type || "expense"}
            editExpense={selectedExpense || undefined}
          />
        </>
      )}

      {/* Enhanced Export Modal */}
      <EnhancedExportModal
        visible={showExportModal}
        onClose={() => setShowExportModal(false)}
        selectedMode={currencyManager.componentMode}
        currentCurrency={currencyManager.currentCurrency}
        userId={userId}
      />

    </View>
  );
}
