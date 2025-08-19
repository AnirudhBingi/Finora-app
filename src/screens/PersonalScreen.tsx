import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  SafeAreaView,
  Dimensions,
  RefreshControl,
  Pressable,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useUserStore } from "../state/useUserStore";
import { useExpenseStore } from "../state/useExpenseStore";
import GlassCard from "../components/GlassCard";
import { PersonalExpense, Budget, FinancialGoal, SpendingInsight } from "../types";
import { format, startOfMonth, endOfMonth, isAfter } from "date-fns";
import { cn } from "../utils/cn";
import Animated, { FadeInUp } from "react-native-reanimated";
import CurrencyService from "../services/CurrencyService";
import FinancialCoachingCard from "../components/FinancialCoachingCard";
import InlineBanner from "../components/InlineBanner";
import { useUIStore } from "../state/useUIStore";

import { ScreenTopBar } from "../components/TopBar";

import RevolutionaryPersonalFinanceModal from "./RevolutionaryPersonalFinanceModal";
import CreateBudgetModal from "./CreateBudgetModal";
import CreateGoalModal from "./CreateGoalModal";
import EditBudgetModal from "./EditBudgetModal";
import EditGoalModal from "./EditGoalModal";
import ExpenseSearchFilter from "../components/ExpenseSearchFilter";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function PersonalScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { currentUser, settings } = useUserStore();
  const {
    personalExpenses,
    expenses: allExpenses,
    budgets,
    financialGoals,
    spendingInsights,
    addBudget,
    addGoal,
    updateBudget,
    generateInsights,
    markInsightAsRead,
    updatePersonalExpense,
    deletePersonalExpense,
    deleteBudget,
    deleteGoal,
  } = useExpenseStore();
  const { banner, hideBanner } = useUIStore();

  // Modal states
  const [showAddIncomeModal, setShowAddIncomeModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState(false);
  const [showCreateGoalModal, setShowCreateGoalModal] = useState(false);
  const [showEditBudgetModal, setShowEditBudgetModal] = useState(false);
  const [showEditGoalModal, setShowEditGoalModal] = useState(false);
  const [showEditTransactionModal, setShowEditTransactionModal] = useState(false);
  const [selectedBudgetId, setSelectedBudgetId] = useState<string>("");
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");
  const [selectedExpense, setSelectedExpense] = useState<PersonalExpense | null>(null);

  const [selectedMode, setSelectedMode] = useState<"selection" | "local" | "home">("local");
  const [selectedTab, setSelectedTab] = useState<"overview" | "budget" | "goals" | "insights">("overview");

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFilters, setSearchFilters] = useState<any>({});

  // Currency setup
  const localCurrency = { code: "USD", symbol: "$" };
  const homeCurrency = { code: "INR", symbol: "₹" };
  const currentCurrency = selectedMode === "local" ? localCurrency : homeCurrency;
  const isHomeCountry = selectedMode === "home";

  // Filter data based on current mode and user
  const userExpenses = personalExpenses.filter((e) => e.userId === userId && e.isHomeCountry === isHomeCountry);
  const userBudgets = budgets.filter((b) => b.userId === userId && b.isHomeCountry === isHomeCountry && b.isActive);
  const userGoals = financialGoals.filter((g) => g.userId === userId && g.isHomeCountry === isHomeCountry);
  const userInsights = spendingInsights.filter(
    (i) => !i.isRead && i.userId === userId && i.isHomeCountry === isHomeCountry,
  );

  const [filteredExpenses, setFilteredExpenses] = useState<PersonalExpense[]>(userExpenses);

  const isDark = settings.theme === "dark";
  const userId = currentUser?.id || "";

  // Search and filter functions
  const handleSearch = (query: string, filters: any) => {
    setSearchQuery(query);
    setSearchFilters(filters);

    let filtered = userExpenses;

    // Apply text search
    if (query.trim()) {
      filtered = filtered.filter(
        (expense) =>
          expense.title.toLowerCase().includes(query.toLowerCase()) ||
          expense.description?.toLowerCase().includes(query.toLowerCase()) ||
          expense.category.toLowerCase().includes(query.toLowerCase()),
      );
    }

    // Apply category filters
    if (filters.categories && filters.categories.length > 0) {
      filtered = filtered.filter((expense) => filters.categories.includes(expense.category));
    }

    // Apply type filter
    if (filters.type && filters.type !== "all") {
      filtered = filtered.filter((expense) => expense.type === filters.type);
    }

    // Apply date range filter
    if (filters.dateRange && filters.dateRange !== "all") {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      filtered = filtered.filter((expense) => {
        const expenseDate = new Date(expense.date);
        switch (filters.dateRange) {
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
      });
    }

    // Apply amount range filter
    if (filters.amountRange && filters.amountRange !== "all") {
      filtered = filtered.filter((expense) => {
        switch (filters.amountRange) {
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

    setFilteredExpenses(filtered);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSearchFilters({});
    setFilteredExpenses(userExpenses);
  };

  // Calculate financial metrics for current mode including rideshare earnings
  const expenses = userExpenses.filter((e) => e.type === "expense");
  const income = userExpenses.filter((e) => e.type === "income");

  // Calculate rideshare earnings (money owed to user from rides)
  const rideshareEarnings = allExpenses
    .filter((e) => e.paidBy === userId && e.isRideShare && !e.isDraft)
    .reduce((sum, expense) => {
      // Calculate how much is owed to the user from this rideshare
      const splitAmount = expense.amount / expense.splitBetween.length;
      const userShare = splitAmount; // User's own share
      const owedToUser = expense.amount - userShare; // What others owe
      return sum + owedToUser;
    }, 0);

  const totalIncome = income.reduce((sum, item) => sum + item.amount, 0) + rideshareEarnings;
  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);
  const netBalance = totalIncome - totalExpenses;

  // Calculate combined balance across both local and home currencies
  const [combinedBalance, setCombinedBalance] = useState<{
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
    currency: string;
  }>({ totalIncome: 0, totalExpenses: 0, netBalance: 0, currency: "USD" });

  // Calculate combined balance with currency conversion
  useEffect(() => {
    const calculateCombinedBalance = async () => {
      try {
        if (!userId) {
          setCombinedBalance({
            totalIncome: 0,
            totalExpenses: 0,
            netBalance: 0,
            currency: currentCurrency.code,
          });
          return;
        }

        const currencyService = CurrencyService.getInstance();

        // Get all personal expenses for the user
        const allUserExpenses = personalExpenses.filter((e) => e.userId === userId);
        const localExpenses = allUserExpenses.filter((e) => !e.isHomeCountry);
        const homeExpenses = allUserExpenses.filter((e) => e.isHomeCountry);

        // Calculate local totals
        const localIncome = localExpenses.filter((e) => e.type === "income");
        const localExpenseItems = localExpenses.filter((e) => e.type === "expense");
        const localTotalIncome = localIncome.reduce((sum, item) => sum + item.amount, 0);
        const localTotalExpenses = localExpenseItems.reduce((sum, item) => sum + item.amount, 0);

        // Calculate home totals (convert each using locked rate if present)
        let homeIncomeInUSD = 0;
        let homeExpensesInUSD = 0;
        for (const entry of homeExpenses) {
          try {
            const rate = entry.lockedExchangeRate || (await currencyService.getExchangeRate(entry.currency, "USD"));
            if (entry.type === "income") {
              homeIncomeInUSD += entry.amount * rate;
            } else if (entry.type === "expense") {
              homeExpensesInUSD += entry.amount * rate;
            }
          } catch (rateError) {
            console.warn(`Could not convert ${entry.currency} to USD, skipping entry`);
          }
        }

        // Calculate combined totals in USD
        const combinedTotalIncome = localTotalIncome + homeIncomeInUSD;
        const combinedTotalExpenses = localTotalExpenses + homeExpensesInUSD;
        const combinedNetBalance = combinedTotalIncome - combinedTotalExpenses;

        setCombinedBalance({
          totalIncome: combinedTotalIncome,
          totalExpenses: combinedTotalExpenses,
          netBalance: combinedNetBalance,
          currency: "USD",
        });
      } catch (error) {
        console.error("Error calculating combined balance:", error);
        // Fallback to current mode calculation
        setCombinedBalance({
          totalIncome,
          totalExpenses,
          netBalance,
          currency: currentCurrency.code,
        });
      }
    };

    if (userId) {
      calculateCombinedBalance();
    }
  }, [personalExpenses, userId, currentCurrency.code]);

  // Update budget spent amounts and generate insights only when needed
  useEffect(() => {
    if (userId && selectedMode !== "selection") {
      // Update budget spent amounts
      const monthStart = startOfMonth(new Date());
      const monthEnd = endOfMonth(new Date());

      userBudgets.forEach((budget) => {
        const categoryExpenses = userExpenses.filter(
          (e) =>
            e.category === budget.category &&
            e.type === "expense" &&
            new Date(e.date) >= monthStart &&
            new Date(e.date) <= monthEnd,
        );
        const spent = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);

        // Always update spent amount to ensure real-time tracking
        updateBudget(budget.id, { spent });
      });

      // Generate insights only if we have expenses and no recent insights
      if (userExpenses.length > 0) {
        const now = new Date();
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        const hasRecentInsights = userInsights.some((i) => new Date(i.createdAt) > oneHourAgo);

        if (!hasRecentInsights) {
          generateInsights(userId, isHomeCountry);
        }
      }
    }
  }, [selectedMode, userId]); // Removed userExpenses from deps to prevent infinite loop

  const createQuickBudget = (category: string, limit: number) => {
    const budget: Budget = {
      id: Date.now().toString(),
      category,
      limit,
      spent: 0,
      currency: currentCurrency.code,
      period: "monthly",
      isHomeCountry,
      userId,
      createdAt: new Date(),
      alertThreshold: 80,
      isActive: true,
    };
    addBudget(budget);
  };

  const createQuickGoal = (title: string, targetAmount: number, category: string) => {
    const goal: FinancialGoal = {
      id: Date.now().toString(),
      title,
      targetAmount,
      currentAmount: 0,
      currency: currentCurrency.code,
      category,
      targetDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days from now
      isHomeCountry,
      userId,
      createdAt: new Date(),
      isCompleted: false,
      priority: "medium",
    };
    addGoal(goal);
  };

  const handleEditTransaction = (expense: PersonalExpense) => {
    setSelectedExpense(expense);
    setShowEditTransactionModal(true);
  };

  const handleDeleteTransaction = (expense: PersonalExpense) => {
    useUIStore.getState().showConfirm({
      title: "Delete Transaction",
      message: "Are you sure you want to delete this transaction?",
      variant: "destructive",
      confirmText: "Delete",
      cancelText: "Cancel",
      onConfirm: () => deletePersonalExpense(expense.id),
    });
  };

  const handleEditBudget = (budget: Budget) => {
    setSelectedBudgetId(budget.id);
    setShowEditBudgetModal(true);
  };

  const handleDeleteBudget = (budget: Budget) => {
    useUIStore.getState().showConfirm({
      title: "Delete Budget",
      message: "Are you sure you want to delete the " + budget.category + " budget?",
      variant: "destructive",
      confirmText: "Delete",
      cancelText: "Cancel",
      onConfirm: () => deleteBudget(budget.id),
    });
  };

  const handleEditGoal = (goal: FinancialGoal) => {
    setSelectedGoalId(goal.id);
    setShowEditGoalModal(true);
  };

  const handleDeleteGoal = (goal: FinancialGoal) => {
    useUIStore.getState().showConfirm({
      title: "Delete Goal",
      message: 'Are you sure you want to delete the "' + goal.title + '" goal?',
      variant: "destructive",
      confirmText: "Delete",
      cancelText: "Cancel",
      onConfirm: () => deleteGoal(goal.id),
    });
  };

  // Currency Selection Screen
  if (selectedMode === "selection") {
    return (
      <View style={{ flex: 1, backgroundColor: isDark ? "#111827" : "#F3F4F6", paddingTop: insets.top }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          <Animated.View entering={FadeInUp} style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 28,
                fontWeight: "bold",
                color: isDark ? "#FFFFFF" : "#111827",
                marginBottom: 8,
              }}
            >
              💰 Personal Finance
            </Text>
            <Text
              style={{
                fontSize: 16,
                color: isDark ? "#9CA3AF" : "#6B7280",
              }}
            >
              Advanced financial management for international students
            </Text>
          </Animated.View>

          <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
            <Pressable
              onPress={() => setSelectedMode("local")}
              style={{
                flex: 1,
                padding: 24,
                borderRadius: 16,
                backgroundColor: "#3B82F6",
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
                🏠 Local Finances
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
                {localCurrency.symbol} {localCurrency.code}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSelectedMode("home")}
              style={{
                flex: 1,
                padding: 24,
                borderRadius: 16,
                backgroundColor: "#10B981",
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
                🏡 Home Country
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
                {homeCurrency.symbol} {homeCurrency.code}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View className={cn("flex-1", isDark ? "bg-gray-900" : "bg-gray-50")}>
      <ScreenTopBar
        title={`${selectedMode === "local" ? "🏠 Local" : "🏡 Home"} Finances`}
        subtitle={`${currentCurrency.symbol} ${currentCurrency.code} • Smart Money Management`}
        rightIcon="swap-horizontal"
        onRightPress={() => setSelectedMode("selection")}
      />
      {banner ? (
        <View className="px-4 pt-2">
          <InlineBanner
            type={banner.type}
            message={banner.message}
            actionLabel={banner.actionLabel}
            onAction={banner.onAction}
            onClose={hideBanner}
          />
        </View>
      ) : null}
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-4 py-6">
          {/* Quick Actions */}
          <GlassCard className="mb-6">
            <Text className={cn("text-lg font-semibold mb-4", isDark ? "text-white" : "text-gray-900")}>
              ⚡ Quick Actions
            </Text>
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setShowAddIncomeModal(true)}
                className="flex-1 bg-green-500 p-4 rounded-xl items-center"
              >
                <Ionicons name="add-circle" size={20} color="white" />
                <Text className="text-white font-semibold mt-1">Add Income</Text>
              </Pressable>

              <Pressable
                onPress={() => setShowAddExpenseModal(true)}
                className="flex-1 bg-red-500 p-4 rounded-xl items-center"
              >
                <Ionicons name="remove-circle" size={20} color="white" />
                <Text className="text-white font-semibold mt-1">Add Expense</Text>
              </Pressable>
            </View>
          </GlassCard>

          {/* Financial Overview */}
          <GlassCard className="mb-6">
            <Text className={cn("text-lg font-semibold mb-4", isDark ? "text-white" : "text-gray-900")}>
              💰 Financial Overview
            </Text>
            <View className="flex-row justify-between">
              <View className="flex-1 items-center py-3 bg-green-500/10 rounded-l-xl">
                <Text className={cn("text-xs opacity-70", isDark ? "text-white" : "text-gray-900")}>Income</Text>
                <Text className="text-lg font-bold text-green-500">
                  {currentCurrency.symbol}
                  {totalIncome.toFixed(2)}
                </Text>
              </View>
              <View className="flex-1 items-center py-3 bg-red-500/10">
                <Text className={cn("text-xs opacity-70", isDark ? "text-white" : "text-gray-900")}>Expenses</Text>
                <Text className="text-lg font-bold text-red-500">
                  {currentCurrency.symbol}
                  {totalExpenses.toFixed(2)}
                </Text>
              </View>
              <View className="flex-1 items-center py-3 bg-blue-500/10 rounded-r-xl">
                <Text className={cn("text-xs opacity-70", isDark ? "text-white" : "text-gray-900")}>Balance</Text>
                <Text className={cn("text-lg font-bold", netBalance >= 0 ? "text-blue-500" : "text-red-500")}>
                  {currentCurrency.symbol}
                  {netBalance.toFixed(2)}
                </Text>
              </View>
            </View>
          </GlassCard>

          {/* Tab Selector */}
          <View className="flex-row bg-gray-200/30 rounded-xl p-1 mb-6">
            {(["overview", "budget", "goals", "insights"] as const).map((tab) => (
              <Pressable
                key={tab}
                className={cn("flex-1 py-2 rounded-lg items-center", selectedTab === tab && "bg-blue-500")}
                onPress={() => setSelectedTab(tab)}
              >
                <Text
                  className={cn(
                    "font-medium text-xs",
                    selectedTab === tab ? "text-white" : isDark ? "text-white" : "text-gray-900",
                  )}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  {tab === "insights" && userInsights.length > 0 && (
                    <Text className="text-red-400"> ({userInsights.length})</Text>
                  )}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Tab Content */}
          {selectedTab === "overview" && (
            <View>
              {/* Search and Filter Component */}
              <ExpenseSearchFilter onSearch={handleSearch} onClear={handleClearSearch} expenses={userExpenses} />

              {userExpenses.length > 0 ? (
                <>
                  <Text className={cn("text-lg font-semibold mb-4", isDark ? "text-white" : "text-gray-900")}>
                    {searchQuery ||
                    Object.keys(searchFilters).some(
                      (key) => searchFilters[key] !== "all" && searchFilters[key]?.length !== 0,
                    )
                      ? "Search Results"
                      : "Recent Transactions"}
                  </Text>
                  <FlatList
                    data={
                      searchQuery ||
                      Object.keys(searchFilters).some(
                        (key) => searchFilters[key] !== "all" && searchFilters[key]?.length !== 0,
                      )
                        ? filteredExpenses
                        : userExpenses.slice(0, 5)
                    }
                    renderItem={({ item }) => (
                      <GlassCard className="mb-3">
                        <View className="flex-row justify-between items-center">
                          <View className="flex-1">
                            <Text className={cn("font-semibold", isDark ? "text-white" : "text-gray-900")}>
                              {item.title}
                            </Text>
                            <Text className={cn("text-sm opacity-70 mt-1", isDark ? "text-white" : "text-gray-900")}>
                              {item.category} • {format(new Date(item.date), "MMM dd")}
                            </Text>
                          </View>
                          <Text
                            className={cn(
                              "text-lg font-bold",
                              item.type === "income" ? "text-green-500" : "text-red-500",
                            )}
                          >
                            {item.type === "income" ? "+" : "-"}
                            {currentCurrency.symbol}
                            {item.amount.toFixed(2)}
                          </Text>
                          <View className="flex-row ml-2">
                            <Pressable
                              onPress={() => handleEditTransaction(item)}
                              accessibilityLabel="Edit transaction"
                              className="p-2 mr-1 rounded-full bg-blue-500/10"
                            >
                              <Ionicons name="create-outline" size={18} color="#3B82F6" />
                            </Pressable>
                            <Pressable
                              onPress={() => handleDeleteTransaction(item)}
                              accessibilityLabel="Delete transaction"
                              className="p-2 rounded-full bg-red-500/10"
                            >
                              <Ionicons name="trash-outline" size={18} color="#EF4444" />
                            </Pressable>
                          </View>
                        </View>
                      </GlassCard>
                    )}
                    keyExtractor={(item) => item.id}
                    scrollEnabled={false}
                  />
                </>
              ) : (
                <GlassCard>
                  <View className="items-center py-8">
                    <Ionicons name="wallet-outline" size={48} color="#9CA3AF" />
                    <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
                      No transactions yet
                    </Text>
                    <Text
                      className={cn("text-center mt-2 text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}
                    >
                      Add your first income or expense to get started
                    </Text>
                  </View>
                </GlassCard>
              )}
            </View>
          )}

          {selectedTab === "budget" && (
            <View>
              {userBudgets.length > 0 ? (
                <>
                  <View className="flex-row justify-between items-center mb-4">
                    <Text className={cn("text-lg font-semibold", isDark ? "text-white" : "text-gray-900")}>
                      📊 Active Budgets
                    </Text>
                    <Pressable
                      onPress={() => setShowCreateBudgetModal(true)}
                      className="w-8 h-8 rounded-full bg-blue-500 items-center justify-center"
                    >
                      <Ionicons name="add" size={16} color="white" />
                    </Pressable>
                  </View>
                  {userBudgets.map((budget) => {
                    const spentAmount = budget.spent || 0;
                    const percentage = Math.min((spentAmount / budget.limit) * 100, 100);
                    const isOverBudget = spentAmount > budget.limit;

                    return (
                      <GlassCard key={budget.id} className="mb-4">
                        <View className="flex-row justify-between items-center mb-3">
                          <Text className={cn("font-semibold capitalize", isDark ? "text-white" : "text-gray-900")}>
                            {budget.category}
                          </Text>
                          <View className="flex-row items-center">
                            <Text
                              className={cn(
                                "font-bold mr-2",
                                isOverBudget ? "text-red-500" : percentage > 80 ? "text-yellow-500" : "text-green-500",
                              )}
                            >
                              {currentCurrency.symbol}
                              {spentAmount.toFixed(2)} / {currentCurrency.symbol}
                              {budget.limit.toFixed(2)}
                            </Text>
                            <View className="flex-row">
                              <Pressable
                                onPress={() => handleEditBudget(budget)}
                                accessibilityLabel="Edit budget"
                                className="p-2 mr-1 rounded-full bg-blue-500/10"
                              >
                                <Ionicons name="create-outline" size={16} color="#3B82F6" />
                              </Pressable>
                              <Pressable
                                onPress={() => handleDeleteBudget(budget)}
                                accessibilityLabel="Delete budget"
                                className="p-2 rounded-full bg-red-500/10"
                              >
                                <Ionicons name="trash-outline" size={16} color="#EF4444" />
                              </Pressable>
                            </View>
                          </View>
                        </View>

                        <View className="bg-gray-200 rounded-full h-3 mb-2">
                          <View
                            className={cn(
                              "h-3 rounded-full",
                              isOverBudget ? "bg-red-500" : percentage > 80 ? "bg-yellow-500" : "bg-green-500",
                            )}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </View>

                        <Text className={cn("text-sm", isDark ? "text-white" : "text-gray-900")}>
                          {percentage.toFixed(0)}% used • Monthly budget
                        </Text>
                      </GlassCard>
                    );
                  })}
                </>
              ) : (
                <GlassCard>
                  <View className="items-center py-8">
                    <Ionicons name="bar-chart-outline" size={48} color="#3B82F6" />
                    <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
                      No budgets set
                    </Text>
                    <Text
                      className={cn(
                        "text-center mt-2 text-sm opacity-70 mb-4",
                        isDark ? "text-white" : "text-gray-900",
                      )}
                    >
                      Create budgets to track your spending
                    </Text>

                    <Pressable
                      onPress={() => setShowCreateBudgetModal(true)}
                      className="bg-blue-500 px-6 py-3 rounded-xl self-center"
                    >
                      <Text className="text-white font-semibold">📊 Create Your First Budget</Text>
                    </Pressable>
                  </View>
                </GlassCard>
              )}
            </View>
          )}

          {selectedTab === "goals" && (
            <View>
              {userGoals.length > 0 ? (
                <>
                  <View className="flex-row justify-between items-center mb-4">
                    <Text className={cn("text-lg font-semibold", isDark ? "text-white" : "text-gray-900")}>
                      🎯 Financial Goals
                    </Text>
                    <Pressable
                      onPress={() => setShowCreateGoalModal(true)}
                      className="w-8 h-8 rounded-full bg-green-500 items-center justify-center"
                    >
                      <Ionicons name="add" size={16} color="white" />
                    </Pressable>
                  </View>
                  {userGoals.map((goal) => {
                    const percentage = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
                    const daysLeft = Math.max(
                      0,
                      Math.ceil((new Date(goal.targetDate).getTime() - Date.now()) / (24 * 60 * 60 * 1000)),
                    );

                    return (
                      <GlassCard key={goal.id} className="mb-4">
                        <View className="flex-row justify-between items-center mb-3">
                          <Text className={cn("font-semibold", isDark ? "text-white" : "text-gray-900")}>
                            {goal.title}
                          </Text>
                          <View className="flex-row items-center">
                            <Text
                              className={cn("font-bold mr-2", goal.isCompleted ? "text-green-500" : "text-blue-500")}
                            >
                              {currentCurrency.symbol}
                              {goal.currentAmount.toFixed(2)} / {currentCurrency.symbol}
                              {goal.targetAmount.toFixed(2)}
                            </Text>
                            <View className="flex-row">
                              <Pressable
                                onPress={() => handleEditGoal(goal)}
                                accessibilityLabel="Edit goal"
                                className="p-2 mr-1 rounded-full bg-blue-500/10"
                              >
                                <Ionicons name="create-outline" size={16} color="#3B82F6" />
                              </Pressable>
                              <Pressable
                                onPress={() => handleDeleteGoal(goal)}
                                accessibilityLabel="Delete goal"
                                className="p-2 rounded-full bg-red-500/10"
                              >
                                <Ionicons name="trash-outline" size={16} color="#EF4444" />
                              </Pressable>
                            </View>
                          </View>
                        </View>

                        <View className="bg-gray-200 rounded-full h-3 mb-2">
                          <View
                            className={cn("h-3 rounded-full", goal.isCompleted ? "bg-green-500" : "bg-blue-500")}
                            style={{ width: `${percentage}%` }}
                          />
                        </View>

                        <View className="flex-row justify-between">
                          <Text className={cn("text-sm", isDark ? "text-white" : "text-gray-900")}>
                            {percentage.toFixed(0)}% complete
                          </Text>
                          <Text className={cn("text-sm", isDark ? "text-white" : "text-gray-900")}>
                            {goal.isCompleted ? "✅ Completed" : `${daysLeft} days left`}
                          </Text>
                        </View>
                      </GlassCard>
                    );
                  })}
                </>
              ) : (
                <GlassCard>
                  <View className="items-center py-8">
                    <Ionicons name="trophy-outline" size={48} color="#F59E0B" />
                    <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
                      No goals set
                    </Text>
                    <Text
                      className={cn(
                        "text-center mt-2 text-sm opacity-70 mb-4",
                        isDark ? "text-white" : "text-gray-900",
                      )}
                    >
                      Set financial goals to track your progress
                    </Text>

                    <Pressable
                      onPress={() => setShowCreateGoalModal(true)}
                      className="bg-yellow-500 px-6 py-3 rounded-xl self-center"
                    >
                      <Text className="text-white font-semibold">🎯 Create Your First Goal</Text>
                    </Pressable>
                  </View>
                </GlassCard>
              )}
            </View>
          )}

          {selectedTab === "insights" && (
            <View>
              {userInsights.length > 0 ? (
                <>
                  <Text className={cn("text-lg font-semibold mb-4", isDark ? "text-white" : "text-gray-900")}>
                    🔮 Smart Insights
                  </Text>
                  {userInsights.map((insight) => (
                    <GlassCard key={insight.id} className="mb-4">
                      <View className="flex-row items-start">
                        <View
                          className={cn(
                            "w-10 h-10 rounded-full items-center justify-center mr-3",
                            insight.type === "warning"
                              ? "bg-red-500/20"
                              : insight.type === "tip"
                                ? "bg-yellow-500/20"
                                : insight.type === "achievement"
                                  ? "bg-green-500/20"
                                  : "bg-blue-500/20",
                          )}
                        >
                          <Ionicons
                            name={
                              insight.type === "warning"
                                ? "warning"
                                : insight.type === "tip"
                                  ? "bulb"
                                  : insight.type === "achievement"
                                    ? "trophy"
                                    : "trending-up"
                            }
                            size={20}
                            color={
                              insight.type === "warning"
                                ? "#EF4444"
                                : insight.type === "tip"
                                  ? "#F59E0B"
                                  : insight.type === "achievement"
                                    ? "#10B981"
                                    : "#3B82F6"
                            }
                          />
                        </View>

                        <View className="flex-1">
                          <Text className={cn("font-semibold", isDark ? "text-white" : "text-gray-900")}>
                            {insight.title}
                          </Text>
                          <Text className={cn("text-sm opacity-80 mt-1", isDark ? "text-white" : "text-gray-900")}>
                            {insight.description}
                          </Text>

                          <Pressable onPress={() => markInsightAsRead(insight.id)} className="mt-2 self-start">
                            <Text className="text-blue-500 text-sm font-medium">Mark as read</Text>
                          </Pressable>
                        </View>
                      </View>
                    </GlassCard>
                  ))}
                </>
              ) : (
                <GlassCard>
                  <View className="items-center py-8">
                    <Ionicons name="analytics-outline" size={48} color="#8B5CF6" />
                    <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
                      No new insights
                    </Text>
                    <Text
                      className={cn("text-center mt-2 text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}
                    >
                      Add more transactions to get AI-powered insights
                    </Text>
                  </View>
                </GlassCard>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modals */}
      <RevolutionaryPersonalFinanceModal
        visible={showAddIncomeModal}
        onClose={() => setShowAddIncomeModal(false)}
        selectedMode={selectedMode}
        initialType="income"
      />
      <RevolutionaryPersonalFinanceModal
        visible={showAddExpenseModal}
        onClose={() => setShowAddExpenseModal(false)}
        selectedMode={selectedMode}
        initialType="expense"
      />
      <CreateBudgetModal
        visible={showCreateBudgetModal}
        onClose={() => setShowCreateBudgetModal(false)}
        selectedMode={selectedMode}
      />
      <CreateGoalModal
        visible={showCreateGoalModal}
        onClose={() => setShowCreateGoalModal(false)}
        selectedMode={selectedMode}
      />
      <EditBudgetModal
        visible={showEditBudgetModal}
        onClose={() => setShowEditBudgetModal(false)}
        budgetId={selectedBudgetId}
        selectedMode={selectedMode}
      />
      <EditGoalModal
        visible={showEditGoalModal}
        onClose={() => setShowEditGoalModal(false)}
        goalId={selectedGoalId}
        selectedMode={selectedMode}
      />
      <RevolutionaryPersonalFinanceModal
        visible={showEditTransactionModal}
        onClose={() => setShowEditTransactionModal(false)}
        selectedMode={selectedMode}
        initialType={selectedExpense?.type || "expense"}
        editExpense={selectedExpense || undefined}
      />
    </View>
  );
}
