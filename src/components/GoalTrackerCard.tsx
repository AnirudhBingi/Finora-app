import React, { useState, useEffect, useMemo, useCallback } from "react";
import { View, Text, Pressable, Alert, FlatList, TextInput, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useExpenseStore } from "../state/useExpenseStore";
import { useUserStore } from "../state/useUserStore";
import { budgetGoalTracker, GoalProgress } from "../services/BudgetGoalTracker";
import GlassCard from "./GlassCard";
import { useUIStore } from "../state/useUIStore";
import { cn } from "../utils/cn";
import Animated, { FadeInUp } from "react-native-reanimated";
import { getPresetColor } from "../utils/darkModeColors";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface GoalTrackerCardProps {
  selectedMode: "local" | "home";
  currentCurrency: { code: string; symbol: string };
}

export default function GoalTrackerCard({ selectedMode, currentCurrency }: GoalTrackerCardProps) {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings } = useUserStore();
  const {
    financialGoals,
    personalExpenses,
    expenses: allExpenses,
    transactions,
    updateGoal,
    deleteGoal,
    addPersonalExpense,
  } = useExpenseStore();

  const [goalProgresses, setGoalProgresses] = useState<GoalProgress[]>([]);
  const { showBanner, showConfirm } = useUIStore();
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");
  const [addMoneyAmount, setAddMoneyAmount] = useState("");

  const isDark = settings.theme === "dark";
  const isHomeCountry = selectedMode === "home";
  const userId = currentUser?.id || "";

  // Filter goals for current mode - memoized to prevent infinite loops
  const userGoals = useMemo(() => 
    financialGoals.filter((g) => g.userId === userId && g.isHomeCountry === isHomeCountry),
    [financialGoals, userId, isHomeCountry]
  );

  const calculateGoalProgresses = useCallback(() => {
    const progresses = userGoals.map((goal) =>
      budgetGoalTracker.calculateGoalProgress(goal, personalExpenses, allExpenses, transactions, userId),
    );
    
    // Ensure uniqueness by goalId to prevent duplicate keys
    const uniqueProgresses = progresses.filter((progress, index, self) => 
      index === self.findIndex(p => p.goalId === progress.goalId)
    );
    
    setGoalProgresses(uniqueProgresses);

    // Check for goal achievements
    const alerts = budgetGoalTracker.generateGoalProgressAlerts(uniqueProgresses);
    alerts.forEach((alert) => {
      if (alert.type === "success") {
        showBanner({ type: "success", message: alert.message });
      }
    });
  }, [userGoals, personalExpenses, allExpenses, transactions, userId, showBanner]);

  useEffect(() => {
    calculateGoalProgresses();
  }, [calculateGoalProgresses]);

  const handleAddMoneyToGoal = (goalId: string) => {
    setSelectedGoalId(goalId);
    setShowAddMoneyModal(true);
  };

  const confirmAddMoney = async () => {
    const amount = parseFloat(addMoneyAmount);
    if (isNaN(amount) || amount <= 0) {
      showBanner({ type: "error", message: "Please enter a valid amount" });
      return;
    }

    const goal = userGoals.find((g) => g.id === selectedGoalId);
    if (!goal) return;

    try {
      // Add as personal income with goal category
      const personalIncome = {
        id: Date.now().toString(),
        title: `Contribution to ${goal.title}`,
        amount: amount,
        currency: currentCurrency.code,
        category: goal.category as any,
        type: "income" as const,
        date: new Date(),
        description: `Manual contribution to ${goal.title} goal`,
        isHomeCountry: isHomeCountry,
        userId: userId,
        createdAt: new Date(),
      };

      addPersonalExpense(personalIncome);

      // Update goal's currentAmount
      const updatedGoal = {
        ...goal,
        currentAmount: goal.currentAmount + amount,
      };

      updateGoal(goal.id, updatedGoal);

      showBanner({ type: "success", message: `Added ${currentCurrency.symbol}${amount.toFixed(2)} to ${goal.title}` });
      setShowAddMoneyModal(false);
      setAddMoneyAmount("");
      setSelectedGoalId("");
    } catch (error) {
      showBanner({ type: "error", message: "Failed to add money to goal" });
    }
  };

  const handleDeleteGoal = (goalId: string) => {
    showConfirm({
      title: "Delete Goal",
      message: "Are you sure you want to delete this goal?",
      confirmText: "Delete",
      cancelText: "Cancel",
      variant: "destructive",
      onConfirm: () => deleteGoal(goalId),
    });
  };

  const renderGoalItem = ({ item: progress }: { item: GoalProgress }) => {
    const progressWidth = Math.min(progress.progressPercentage, 100);
    const isCompleted = progress.isCompleted;
    const isNearCompletion = progress.progressPercentage >= 80;

    let statusColor = getPresetColor('primary', isDark); // Blue
    if (isCompleted)
      statusColor = getPresetColor('success', isDark); // Green
    else if (isNearCompletion) statusColor = getPresetColor('warning', isDark); // Orange

    return (
      <Animated.View entering={FadeInUp}>
        <GlassCard className="mb-4 p-4">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1">
              <Text className={cn("text-lg font-semibold", isDark ? "text-white" : "text-gray-900")}>
                {progress.goal.title}
              </Text>
              <Text className={cn("text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}>
                {progress.goal.priority} priority • Target: {new Date(progress.goal.targetDate).toLocaleDateString()}
              </Text>
            </View>

            <View className="items-end">
              <Text className={cn("text-lg font-bold", { color: statusColor })}>
                {currentCurrency.symbol}
                {progress.totalSaved.toFixed(2)}
              </Text>
              <Text className={cn("text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}>
                of {currentCurrency.symbol}
                {progress.goal.targetAmount.toFixed(2)}
              </Text>
            </View>

            <Pressable onPress={() => handleDeleteGoal(progress.goalId)} className="ml-2 p-2">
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

          {/* Progress Details */}
          <View className="flex-row justify-between items-center mb-2">
            <Text className={cn("text-sm", isDark ? "text-white" : "text-gray-900")}>
              Progress: {progress.progressPercentage.toFixed(1)}%
            </Text>
            {progress.remainingAmount > 0 ? (
              <Text className="text-sm text-blue-500">
                {currentCurrency.symbol}
                {progress.remainingAmount.toFixed(2)} to go
              </Text>
            ) : (
              <Text className="text-sm text-green-500">🎉 Goal Achieved!</Text>
            )}
          </View>

          {/* Time to Completion */}
          {progress.monthsToCompletion > 0 && !progress.isCompleted && (
            <Text className={cn("text-xs opacity-70", isDark ? "text-white" : "text-gray-900")}>
              At current rate: {progress.monthsToCompletion} months to completion
            </Text>
          )}

          {/* Source Breakdown */}
          <Pressable
            onPress={() => {
              Alert.alert(
                "Goal Breakdown",
                `Personal Contributions: ${currentCurrency.symbol}${progress.personalContributions.toFixed(2)}\n` +
                  `Split Expense Refunds: ${currentCurrency.symbol}${progress.splitRefunds.toFixed(2)}\n` +
                  `Settlement Received: ${currentCurrency.symbol}${progress.settlementReceived.toFixed(2)}\n` +
                  `Current Goal Amount: ${currentCurrency.symbol}${progress.goal.currentAmount.toFixed(2)}\n` +
                  `Total Saved: ${currentCurrency.symbol}${progress.totalSaved.toFixed(2)}`,
              );
            }}
            className="mt-2 p-2 bg-gray-100 rounded-lg"
          >
            <Text className="text-xs text-gray-600 text-center">
              Tap for breakdown • Direct: {currentCurrency.symbol}
              {progress.personalContributions.toFixed(2)} | Refunds: {currentCurrency.symbol}
              {progress.splitRefunds.toFixed(2)}
            </Text>
          </Pressable>

          {/* Add Money Button */}
          {!progress.isCompleted && (
            <Pressable
              onPress={() => handleAddMoneyToGoal(progress.goalId)}
              className="mt-3 bg-green-500 p-3 rounded-xl flex-row items-center justify-center"
            >
              <Ionicons name="add-circle" size={20} color="white" style={{ marginRight: 8 }} />
              <Text className="text-white font-semibold">Add Money to Goal</Text>
            </Pressable>
          )}
        </GlassCard>
      </Animated.View>
    );
  };

  return (
    <View>
      {/* Header */}
      <View className="flex-row items-center justify-between mb-4">
        <Text className={cn("text-lg font-semibold", isDark ? "text-white" : "text-gray-900")}>🎯 Financial Goals</Text>
        <Pressable
          onPress={() => navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" })}
          className="flex-row items-center bg-green-500 px-3 py-2 rounded-xl"
        >
          <Ionicons name="add" size={16} color="white" style={{ marginRight: 4 }} />
          <Text className="text-white font-semibold text-sm">New Goal</Text>
        </Pressable>
      </View>

      {/* Goals List */}
      {goalProgresses.length > 0 ? (
        <FlatList
          data={goalProgresses}
          renderItem={renderGoalItem}
          keyExtractor={(item) => item.goalId}
          scrollEnabled={false}
        />
      ) : (
        <GlassCard className="p-8 items-center">
          <Ionicons name="flag-outline" size={48} color={isDark ? '#9CA3AF' : '#6B7280'} />
          <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
            No financial goals set yet
          </Text>
          <Text className={cn("text-center mt-2 text-sm opacity-70", isDark ? "text-white" : "text-gray-900")}>
            Set goals to track your progress across all income sources
          </Text>
          <Pressable
            onPress={() => navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" })}
            className="mt-4 bg-green-500 px-6 py-3 rounded-xl"
          >
            <Text className="text-white font-semibold">Create First Goal</Text>
          </Pressable>
        </GlassCard>
      )}

      {/* Add Money Modal */}
      <Modal
        visible={showAddMoneyModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddMoneyModal(false)}
      >
        <View className="flex-1 p-6 bg-white">
          <View className="flex-row items-center justify-between mb-6">
            <Text className="text-xl font-bold">Add Money to Goal</Text>
            <Pressable onPress={() => setShowAddMoneyModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#9CA3AF' : '#6B7280'} />
            </Pressable>
          </View>

          <Text className="text-base mb-4">How much would you like to add to your goal?</Text>

          <TextInput
            value={addMoneyAmount}
            onChangeText={setAddMoneyAmount}
            placeholder={`Enter amount in ${currentCurrency.code}`}
            keyboardType="numeric"
            className="border border-gray-200 rounded-xl p-4 text-lg mb-6"
          />

          <View className="flex-row gap-3">
            <Pressable
              onPress={() => setShowAddMoneyModal(false)}
              className="flex-1 p-4 border border-gray-200 rounded-xl items-center"
            >
              <Text className="text-gray-600 font-semibold">Cancel</Text>
            </Pressable>
            <Pressable onPress={confirmAddMoney} className="flex-1 p-4 bg-green-500 rounded-xl items-center">
              <Text className="text-white font-semibold">Add Money</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
