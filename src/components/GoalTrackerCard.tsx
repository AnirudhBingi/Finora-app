import React, { useState, useEffect, useMemo, useCallback } from "react";
import { View, Text, Pressable, FlatList, TextInput, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { usePersonalFinanceStore } from "../state/stores/usePersonalFinanceStore";
import { useProfileStore } from "../state/stores/useProfileStore";
import GlassCard from "./GlassCard";
import { useUIStore } from "../state/useUIStore";
import { cn } from "../utils/cn";
import Animated, { FadeInUp } from "react-native-reanimated";
import { getPresetColor } from "../utils/darkModeColors";
import type { FinancialGoal } from "../types/expense";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface GoalTrackerCardProps {
  selectedMode: "local" | "home";
  currentCurrency: { code: string; symbol: string };
}

export default function GoalTrackerCard({ selectedMode, currentCurrency }: GoalTrackerCardProps) {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings } = useProfileStore();
  const {
    financialGoals,
    updateGoal,
    deleteGoal,
    addPersonalExpense,
  } = usePersonalFinanceStore();

  interface GoalSummary {
    goalId: string;
    goal: FinancialGoal;
    totalSaved: number;
    remainingAmount: number;
    progressPercentage: number;
    isCompleted: boolean;
  }

  const [goalSummaries, setGoalSummaries] = useState<GoalSummary[]>([]);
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

  const calculateGoalSummaries = useCallback(() => {
    const summaries = userGoals.map((goal) => {
      const totalSaved = goal.currentAmount ?? 0;
      const remainingAmount = Math.max(goal.targetAmount - totalSaved, 0);
      const progressPercentage =
        goal.targetAmount > 0 ? Math.min((totalSaved / goal.targetAmount) * 100, 100) : 0;

      return {
        goalId: goal.id,
        goal,
        totalSaved,
        remainingAmount,
        progressPercentage,
        isCompleted: goal.isCompleted || remainingAmount <= 0,
      };
    });

    setGoalSummaries(summaries);
  }, [userGoals]);

  useEffect(() => {
    calculateGoalSummaries();
  }, [calculateGoalSummaries]);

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
      // Update goal's currentAmount (don't add as income - goal contributions are separate)
      const newCurrentAmount = (goal.currentAmount || 0) + amount;
      const newProgress = goal.targetAmount > 0 ? (newCurrentAmount / goal.targetAmount) * 100 : 0;
      const isCompleted = newProgress >= 100;

      // Update goal with new amount and check completion
      await updateGoal(goal.id, {
        currentAmount: newCurrentAmount,
        progress: newProgress,
        isCompleted: isCompleted,
        status: isCompleted ? 'completed' as const : goal.status,
        updatedAt: new Date(),
      });

      // Optional: Track as a separate transaction for history (not income)
      // This is optional - you can track goal contributions separately if needed
      // For now, we'll just update the goal without creating an expense entry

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

  const renderGoalItem = ({ item: progress }: { item: GoalSummary }) => {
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
          {/* Remaining Amount */}
          {progress.remainingAmount > 0 && (
            <Text className={cn("text-xs opacity-70 mt-2", isDark ? "text-white" : "text-gray-900")}>
              Remaining: {currentCurrency.symbol}
              {progress.remainingAmount.toFixed(2)}
            </Text>
          )}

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
      {goalSummaries.length > 0 ? (
        <FlatList
          data={goalSummaries}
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
