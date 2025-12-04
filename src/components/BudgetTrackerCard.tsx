import React, { useState, useEffect, useMemo, useCallback } from "react";
import { View, Text, Pressable, Alert, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useExpenseStore } from "../state/useExpenseStore";
import { useUserStore } from "../state/useUserStore";
import { budgetGoalTracker, BudgetUsage } from "../services/BudgetGoalTracker";
import GlassCard from "./GlassCard";
import { cn } from "../utils/cn";
import Animated, { FadeInUp } from "react-native-reanimated";
import { getPresetColor } from "../utils/darkModeColors";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface BudgetTrackerCardProps {
  selectedMode: "local" | "home";
  currentCurrency: { code: string; symbol: string };
}

export default function BudgetTrackerCard({ selectedMode, currentCurrency }: BudgetTrackerCardProps) {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings } = useUserStore();
  const { budgets, personalExpenses, expenses: allExpenses, transactions, deleteBudget } = useExpenseStore();

  const [budgetUsages, setBudgetUsages] = useState<BudgetUsage[]>([]);
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState(false);

  const isDark = settings.theme === "dark";
  const isHomeCountry = selectedMode === "home";
  const userId = currentUser?.id || "";

  // Filter budgets for current mode - memoized to prevent infinite loops
  const userBudgets = useMemo(() => 
    budgets.filter((b) => b.userId === userId && b.isHomeCountry === isHomeCountry && b.isActive),
    [budgets, userId, isHomeCountry]
  );

  const calculateBudgetUsages = useCallback(() => {
    const usages = userBudgets.map((budget) =>
      budgetGoalTracker.calculateBudgetUsage(budget, personalExpenses, allExpenses, transactions, userId),
    );
    
    // Ensure uniqueness by budgetId to prevent duplicate keys
    const uniqueUsages = usages.filter((usage, index, self) => 
      index === self.findIndex(u => u.budgetId === usage.budgetId)
    );
    
    setBudgetUsages(uniqueUsages);

    // Check for budget alerts
    const alerts = budgetGoalTracker.generateBudgetAlerts(uniqueUsages);
    alerts.forEach((alert) => {
      if (alert.type === "critical") {
        Alert.alert("Budget Exceeded!", alert.message);
      }
    });
  }, [userBudgets, personalExpenses, allExpenses, transactions, userId]);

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
                {usage.budget.category.charAt(0).toUpperCase() + usage.budget.category.slice(1)}
              </Text>
              <Text className={cn("text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}>
                {usage.budget.period} budget • {usage.daysRemaining} days left
              </Text>
            </View>

            <View className="items-end">
              <Text className={cn("text-lg font-bold", { color: statusColor })}>
                {currentCurrency.symbol}
                {usage.totalSpent.toFixed(2)}
              </Text>
              <Text className={cn("text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}>
                of {currentCurrency.symbol}
                {usage.budget.limit.toFixed(2)}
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
            {usage.remainingAmount > 0 ? (
              <Text className="text-sm text-green-500">
                {currentCurrency.symbol}
                {usage.remainingAmount.toFixed(2)} left
              </Text>
            ) : (
              <Text className="text-sm text-red-500">
                Over by {currentCurrency.symbol}
                {usage.exceedAmount.toFixed(2)}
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
      {budgetUsages.length > 0 ? (
        <FlatList
          data={budgetUsages}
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
