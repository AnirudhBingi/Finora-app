import React, { useState, useEffect, useMemo, useCallback } from "react";
import { View, Text, Pressable, Alert, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { usePersonalFinanceStore } from "../state/stores/usePersonalFinanceStore";
import { useSharedExpenseStore } from "../state/stores/useSharedExpenseStore";
import { useTransactionStore } from "../state/stores/useTransactionStore";
import { useProfileStore } from "../state/stores/useProfileStore";
import GlassCard from "./GlassCard";
import { cn } from "../utils/cn";
import Animated, { FadeInUp } from "react-native-reanimated";
import { getPresetColor } from "../utils/darkModeColors";
import { useFinancialInsightsService } from "../hooks/useFinancialInsightsService";
import type { BudgetUsage } from "../utils/lazyServices";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface BudgetTrackerCardProps {
  selectedMode: "local" | "home";
  currentCurrency: { code: string; symbol: string };
}

export default function BudgetTrackerCard({ selectedMode, currentCurrency }: BudgetTrackerCardProps) {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings } = useProfileStore();
  const budgets = usePersonalFinanceStore((state) => state.budgets);
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const deleteBudget = usePersonalFinanceStore((state) => state.deleteBudget);
  const allExpenses = useSharedExpenseStore((state) => state.expenses);
  const transactions = useTransactionStore((state) => state.transactions);
  const financialInsightsService = useFinancialInsightsService();

  const [budgetUsages, setBudgetUsages] = useState<BudgetUsage[]>([]);
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState(false);

  const isDark = settings.theme === "dark";
  const isHomeCountry = selectedMode === "home";
  const userId = currentUser?.id || "";

  // Filter budgets for current mode - memoized to prevent infinite loops
  // ✅ FIX: Make isActive optional (default to true if undefined) to show existing budgets
  const userBudgets = useMemo(() => 
    budgets.filter((b) => 
      b.userId === userId && 
      b.isHomeCountry === isHomeCountry && 
      (b.isActive !== false) // Show budget if isActive is true or undefined
    ),
    [budgets, userId, isHomeCountry]
  );

  const calculateBudgetUsages = useCallback(() => {
    // ✅ FIX: Show budgets even if service isn't loaded yet (with basic info)
    if (!financialInsightsService) {
      // Return basic budget info even without service so budgets are visible
      // Include full budget object to match BudgetUsage type structure
      const basicUsages = userBudgets.map((budget) => ({
        budgetId: budget.id,
        budget: budget, // ✅ FIX: Include full budget object to prevent undefined errors
        totalSpent: budget.spent || 0,
        personalSpent: budget.spent || 0,
        splitExpenseSpent: 0,
        settlementSpent: 0,
        remainingAmount: (budget.limit || 0) - (budget.spent || 0),
        usagePercentage: budget.limit > 0 ? ((budget.spent || 0) / budget.limit) * 100 : 0,
        isExceeded: (budget.spent || 0) > (budget.limit || 0),
        exceedAmount: Math.max(0, (budget.spent || 0) - (budget.limit || 0)),
        daysRemaining: 0, // Will be calculated when service loads
        dailyBudgetRemaining: 0,
        sources: {
          personalExpenses: [],
          splitExpenses: [],
          settlements: [],
        },
      }));
      setBudgetUsages(basicUsages);
      return;
    }

    // Filter expenses by isHomeCountry to match budget context
    const filteredPersonalExpenses = personalExpenses.filter(exp => 
      exp.isHomeCountry === undefined || exp.isHomeCountry === isHomeCountry
    );
    const filteredAllExpenses = allExpenses.filter(exp => 
      exp.isHomeCountry === undefined || exp.isHomeCountry === isHomeCountry
    );
    
    const usages = userBudgets.map((budget) =>
      financialInsightsService.calculateBudgetUsage(budget, filteredPersonalExpenses, filteredAllExpenses, transactions, userId),
    );
    
    // Ensure uniqueness by budgetId to prevent duplicate keys
    const uniqueUsages = usages.filter((usage, index, self) => 
      index === self.findIndex(u => u.budgetId === usage.budgetId)
    );
    
    setBudgetUsages(uniqueUsages);

    // Check for budget alerts
    const alerts = financialInsightsService.generateBudgetAlerts(uniqueUsages);
    alerts.forEach((alert) => {
      if (alert.type === "critical") {
        Alert.alert("Budget Exceeded!", alert.message);
      }
    });
  }, [userBudgets, personalExpenses, allExpenses, transactions, userId, financialInsightsService]);

  useEffect(() => {
    calculateBudgetUsages();
  }, [calculateBudgetUsages]);

  const handleDeleteBudget = (budgetId: string) => {
    Alert.alert("Delete Budget", "Are you sure you want to delete this budget?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteBudget(budgetId),
      },
    ]);
  };

  const renderBudgetItem = ({ item: usage }: { item: BudgetUsage }) => {
    const progressWidth = Math.min(usage.usagePercentage, 100);
    const isNearLimit = usage.usagePercentage >= 80;
    const isExceeded = usage.isExceeded;

    let statusColor = getPresetColor('success', isDark); // Green
    if (isExceeded)
      statusColor = getPresetColor('error', isDark); // Red
    else if (isNearLimit) statusColor = getPresetColor('warning', isDark); // Orange

    return (
      <Animated.View entering={FadeInUp}>
        <GlassCard className="mb-4 p-4">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1">
              <Text className={cn("text-lg font-semibold", isDark ? "text-white" : "text-gray-900")}>
                {/* ✅ FIX: Safe access to budget.category */}
                {usage.budget?.category ? 
                  usage.budget.category.charAt(0).toUpperCase() + usage.budget.category.slice(1) : 
                  'Budget'
                }
              </Text>
              <Text className={cn("text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}>
                {/* ✅ FIX: Safe access to budget.period and daysRemaining */}
                {usage.budget?.period || 'monthly'} budget{usage.daysRemaining > 0 ? ` • ${usage.daysRemaining} days left` : ''}
              </Text>
            </View>

            <View className="items-end">
              <Text className={cn("text-lg font-bold", { color: statusColor })}>
                {currentCurrency.symbol}
                {usage.totalSpent.toFixed(2)}
              </Text>
              <Text className={cn("text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}>
                of {currentCurrency.symbol}
                {/* ✅ FIX: Safe access to budget.limit */}
                {(usage.budget?.limit || 0).toFixed(2)}
              </Text>
            </View>

            <Pressable onPress={() => handleDeleteBudget(usage.budgetId)} className="ml-2 p-2">
              <Ionicons name="trash-outline" size={16} color={getPresetColor('error', isDark)} />
            </Pressable>
          </View>

          {/* Progress Bar */}
          <View className="bg-gray-200 rounded-full h-3 mb-3 overflow-hidden">
            <View
              className="h-full rounded-full"
              style={{
                width: `${progressWidth}%`,
                backgroundColor: statusColor,
              }}
            />
          </View>

          {/* Budget Breakdown */}
          <View className="flex-row justify-between items-center mb-2">
            <Text className={cn("text-sm", isDark ? "text-white" : "text-gray-900")}>
              Usage: {usage.usagePercentage.toFixed(1)}%
            </Text>
            {(usage.remainingAmount || 0) > 0 ? (
              <Text className="text-sm text-green-500">
                {currentCurrency.symbol}
                {(usage.remainingAmount || 0).toFixed(2)} left
              </Text>
            ) : (
              <Text className="text-sm text-red-500">
                Over by {currentCurrency.symbol}
                {(usage.exceedAmount || 0).toFixed(2)}
              </Text>
            )}
          </View>

          {/* Daily Budget Remaining */}
          {usage.daysRemaining > 0 && usage.remainingAmount > 0 && (
            <Text className={cn("text-xs opacity-70", isDark ? "text-white" : "text-gray-900")}>
              Daily budget: {currentCurrency.symbol}
              {usage.dailyBudgetRemaining.toFixed(2)}
            </Text>
          )}

          {/* Expense Source Breakdown */}
          <Pressable
            onPress={() => {
              Alert.alert(
                "Budget Breakdown",
                `Personal: ${currentCurrency.symbol}${usage.personalSpent.toFixed(2)}\n` +
                  `Split Expenses: ${currentCurrency.symbol}${usage.splitExpenseSpent.toFixed(2)}\n` +
                  `Settlements: ${currentCurrency.symbol}${usage.settlementSpent.toFixed(2)}\n` +
                  `Total: ${currentCurrency.symbol}${usage.totalSpent.toFixed(2)}`,
              );
            }}
            className="mt-2 p-2 bg-gray-100 rounded-lg"
          >
            <Text className="text-xs text-gray-600 text-center">
              Tap for breakdown • Personal: {currentCurrency.symbol}
              {usage.personalSpent.toFixed(2)} | Split: {currentCurrency.symbol}
              {usage.splitExpenseSpent.toFixed(2)}
            </Text>
          </Pressable>
        </GlassCard>
      </Animated.View>
    );
  };

  return (
    <View>
      {/* Header */}
      <View className="flex-row items-center justify-between mb-4">
        <Text className={cn("text-lg font-semibold", isDark ? "text-white" : "text-gray-900")}>📊 Active Budgets</Text>
        <Pressable
          onPress={() => navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" })}
          className="flex-row items-center bg-blue-500 px-3 py-2 rounded-xl"
        >
          <Ionicons name="add" size={16} color="white" style={{ marginRight: 4 }} />
          <Text className="text-white font-semibold text-sm">New Budget</Text>
        </Pressable>
      </View>

      {/* Budget List */}
      {/* ✅ FIX: Check both userBudgets and budgetUsages to show budgets even before service loads */}
      {userBudgets.length > 0 || budgetUsages.length > 0 ? (
        <FlatList
          data={budgetUsages.length > 0 ? budgetUsages : userBudgets.map(b => ({
            budgetId: b.id,
            budget: b, // ✅ FIX: Include full budget object to match BudgetUsage type
            totalSpent: b.spent || 0,
            personalSpent: b.spent || 0,
            splitExpenseSpent: 0,
            settlementSpent: 0,
            remainingAmount: (b.limit || 0) - (b.spent || 0),
            usagePercentage: b.limit > 0 ? ((b.spent || 0) / b.limit) * 100 : 0,
            isExceeded: (b.spent || 0) > (b.limit || 0),
            exceedAmount: Math.max(0, (b.spent || 0) - (b.limit || 0)),
            daysRemaining: 0,
            dailyBudgetRemaining: 0,
            sources: {
              personalExpenses: [],
              splitExpenses: [],
              settlements: [],
            },
          }))}
          renderItem={renderBudgetItem}
          keyExtractor={(item) => item.budgetId}
          scrollEnabled={false}
        />
      ) : (
        <GlassCard className="p-8 items-center">
          <Ionicons name="pie-chart-outline" size={48} color={isDark ? '#9CA3AF' : '#6B7280'} />
          <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
            No budgets created yet
          </Text>
          <Text className={cn("text-center mt-2 text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}>
            Create budgets to track your spending across personal and group expenses
          </Text>
          <Pressable
            onPress={() => navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" })}
            className="mt-4 bg-blue-500 px-6 py-3 rounded-xl"
          >
            <Text className="text-white font-semibold">Create First Budget</Text>
          </Pressable>
        </GlassCard>
      )}
    </View>
  );
}
