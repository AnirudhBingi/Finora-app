import React, { useState, useEffect, useMemo, useCallback } from "react";
import { 
  View, 
  Text, 
  Pressable, 
  Alert, 
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { usePersonalFinanceStore } from "../state/stores/usePersonalFinanceStore";
import { useSharedExpenseStore } from "../state/stores/useSharedExpenseStore";
import { useTransactionStore } from "../state/stores/useTransactionStore";
import { useProfileStore } from "../state/stores/useProfileStore";
import { BoldCard, BoldActionButton } from "./UIComponents";
import OptimizedFlatList from "./OptimizedFlatList";
import { cn } from "../utils/cn";
import Animated, { FadeInUp, FadeIn } from "react-native-reanimated";
import { getPresetColor } from "../utils/darkModeColors";
import { useTheme } from "../context/ThemeContext";
import { LinearGradient } from "expo-linear-gradient";
import TopBar from "./TopBar";
import GoalManagerModal from "../screens/GoalManagerModal";
import { useFinancialInsightsService } from "../hooks/useFinancialInsightsService";
import type { GoalProgress } from "../utils/lazyServices";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface EnhancedGoalsTabProps {
  selectedMode: "local" | "home";
  currentCurrency: { code: string; symbol: string };
  userId: string;
  openCreateOnMount?: boolean;
}

export default function EnhancedGoalsTab({ selectedMode, currentCurrency, userId, openCreateOnMount = false }: EnhancedGoalsTabProps) {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings } = useProfileStore();
  const {
    financialGoals,
    personalExpenses,
    updateGoal,
    deleteGoal,
    addPersonalExpense,
  } = usePersonalFinanceStore();
  const { expenses: allExpenses } = useSharedExpenseStore();
  const transactions = useTransactionStore((state) => state.transactions);
  const { colors, isDark } = useTheme();
  const financialInsightsService = useFinancialInsightsService();

  const [goalProgresses, setGoalProgresses] = useState<GoalProgress[]>([]);
  const [goalManagerModal, setGoalManagerModal] = useState<{ visible: boolean; mode: 'create' | 'manage' }>({
    visible: false,
    mode: 'manage',
  });

  // Handle opening create modal on mount if requested
  useEffect(() => {
    if (openCreateOnMount && !goalManagerModal.visible) {
      setGoalManagerModal({ visible: true, mode: 'create' });
    }
  }, [openCreateOnMount]);
  const [showAchievementModal, setShowAchievementModal] = useState(false);
  const [achievementInsights, setAchievementInsights] = useState<any[]>([]);
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");
  const [addMoneyAmount, setAddMoneyAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const isHomeCountry = selectedMode === "home";

  // Filter goals for current mode - memoized to prevent infinite loops
  const userGoals = useMemo(() => 
    financialGoals.filter((g) => g.userId === userId && g.isHomeCountry === isHomeCountry),
    [financialGoals, userId, isHomeCountry]
  );

  const calculateGoalProgresses = useCallback(() => {
    if (!financialInsightsService) {
      setGoalProgresses([]);
      return;
    }

    const progresses = userGoals.map((goal) =>
      financialInsightsService.calculateGoalProgress(goal, personalExpenses, allExpenses, transactions, userId),
    );
    
    // Ensure uniqueness by goalId to prevent duplicate keys
    const uniqueProgresses = progresses.filter((progress, index, self) => 
      index === self.findIndex(p => p.goalId === progress.goalId)
    );
    
    setGoalProgresses(uniqueProgresses);

    // Check for goal achievements
    const alerts = financialInsightsService.generateGoalProgressAlerts(uniqueProgresses);
    if (Array.isArray(alerts) && alerts.length > 0) {
      alerts.forEach((alert) => {
        if (alert && alert.type === "success") {
          Alert.alert("Goal Achieved! 🎉", alert.message);
        }
      });
    }
  }, [userGoals, personalExpenses, allExpenses, transactions, userId, financialInsightsService]);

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
      Alert.alert("Error", "Please enter a valid amount");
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

      // Show achievement if goal is completed
      if (isCompleted && !goal.isCompleted) {
        Alert.alert(
          "🎉 Goal Achieved!",
          `Congratulations! You've reached your goal: ${goal.title}`,
          [{ text: "Awesome!", style: "default" }]
        );
      }

      Alert.alert("Success!", `Added ${currentCurrency.symbol}${amount.toFixed(2)} to ${goal.title}`);
      setShowAddMoneyModal(false);
      setAddMoneyAmount("");
      setSelectedGoalId("");
    } catch (error) {
      Alert.alert("Error", "Failed to add money to goal");
    }
  };

  const handleDeleteGoal = (goalId: string) => {
    Alert.alert("Delete Goal", "Are you sure you want to delete this goal?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteGoal(goalId),
      },
    ]);
  };

  const generateAchievementInsights = async () => {
    setLoading(true);
    try {
      // Generate simple insights based on goal progress
      const insights = goalProgresses.map((progress, index) => {
        const goal = progress.goal;
        let type = 'tip';
        let title = '';
        let description = '';
        let recommendation = '';

        if (progress.isCompleted) {
          type = 'achievement';
          title = `🎉 Goal Achieved!`;
          description = `Congratulations! You've successfully reached your ${goal.title} goal.`;
          recommendation = 'Consider setting a new, more ambitious goal to continue your financial growth.';
        } else if (progress.progressPercentage >= 80) {
          type = 'achievement';
          title = `Almost There!`;
          description = `You're ${progress.progressPercentage.toFixed(1)}% complete with your ${goal.title} goal.`;
          recommendation = `Just $${progress.remainingAmount.toFixed(2)} more to go! Consider increasing your monthly contribution to reach your goal faster.`;
        } else if (progress.progressPercentage >= 50) {
          type = 'tip';
          title = `Great Progress!`;
          description = `You've made solid progress on your ${goal.title} goal.`;
          recommendation = 'Stay consistent with your contributions to maintain momentum.';
        } else {
          type = 'tip';
          title = `Getting Started`;
          description = `You're just beginning your ${goal.title} journey.`;
          recommendation = 'Consider setting up automatic transfers to make saving easier.';
        }

        return {
          id: `insight-${goal.id}-${index}`,
          title,
          description,
          recommendation,
          type,
          icon: progress.isCompleted ? 'trophy' : 
                progress.progressPercentage >= 80 ? 'flag' : 
                progress.progressPercentage >= 50 ? 'trending-up' : 'bulb'
        };
      });

      setAchievementInsights(insights);
      setShowAchievementModal(true);
    } catch (error) {
      console.error('Goal insights error:', error);
      Alert.alert("Error", "Failed to generate achievement insights");
    } finally {
      setLoading(false);
    }
  };

  const renderGoalItem = ({ item: progress }: { item: GoalProgress }) => {
    const progressWidth = Math.min(progress.progressPercentage, 100);
    const isCompleted = progress.isCompleted;
    const isNearCompletion = progress.progressPercentage >= 80;

    // Enhanced status with better visual feedback
    let statusColor = colors.primary; // Blue
    let statusText = "In progress";
    let statusIcon: keyof typeof Ionicons.glyphMap = "flag";
    
    if (isCompleted) {
      statusColor = colors.success; // Green
      statusText = "Completed";
      statusIcon = "checkmark-circle";
    } else if (isNearCompletion) {
      statusColor = colors.warning; // Orange
      statusText = "Almost there";
      statusIcon = "flag";
    } else if (progress.progressPercentage === 0) {
      statusText = "Getting started";
      statusIcon = "play-circle";
    }

    // Calculate timeline context
    const goalStartDate = new Date(progress.goal.createdAt);
    const targetDate = new Date(progress.goal.targetDate);
    const currentDate = new Date();
    const totalMonths = Math.ceil((targetDate.getTime() - goalStartDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
    const monthsElapsed = Math.ceil((currentDate.getTime() - goalStartDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
    const monthsRemaining = Math.max(0, totalMonths - monthsElapsed);
    
    // Calculate monthly target
    const monthlyTarget = progress.remainingAmount > 0 && monthsRemaining > 0 ? 
      progress.remainingAmount / monthsRemaining : 0;

    return (
      <Animated.View entering={FadeInUp} style={{ marginBottom: 12 }}>
        <BoldCard color={colors.surface}>
          {/* Header with Goal Title and Status */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                {progress.goal.title}
              </Text>
              <Text style={{ fontSize: 13, opacity: 0.8, color: colors.textSecondary, marginTop: 2 }}>
                {progress.goal.priority} priority • Target: {targetDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </Text>
            </View>

            {/* Status Badge */}
            <View style={{ 
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 10, 
              paddingVertical: 6, 
              borderRadius: 16, 
              backgroundColor: statusColor + '15',
              marginRight: 8
            }}>
              <Ionicons name={statusIcon} size={14} color={statusColor} style={{ marginRight: 4 }} />
              <Text style={{ 
                fontSize: 12, 
                fontWeight: '600', 
                color: statusColor
              }}>
                {statusText}
              </Text>
            </View>

            <Pressable 
              onPress={() => handleDeleteGoal(progress.goalId)} 
              style={{ padding: 8 }}
            >
              <Ionicons name="trash-outline" size={18} color={colors.error} />
            </Pressable>
          </View>

          {/* Enhanced Progress Bar with Context */}
          <View style={{ marginBottom: 16 }}>
            <View style={{ 
              backgroundColor: colors.surfaceVariant, 
              borderRadius: 12, 
              height: 12, 
              overflow: 'hidden',
              position: 'relative'
            }}>
              <View
                style={{
                  height: '100%',
                  borderRadius: 12,
                  width: `${Math.max(progressWidth, 2)}%`, // Minimum 2% for visibility
                  backgroundColor: statusColor,
                  shadowColor: statusColor,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              />
              {/* Progress percentage overlay */}
              {progressWidth > 15 && (
                <View style={{
                  position: 'absolute',
                  right: 8,
                  top: 0,
                  height: '100%',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}>
                  <Text style={{ 
                    fontSize: 10, 
                    fontWeight: '700', 
                    color: 'white',
                    textShadowColor: 'rgba(0,0,0,0.3)',
                    textShadowOffset: { width: 0, height: 1 },
                    textShadowRadius: 2
                  }}>
                    {progress.progressPercentage.toFixed(0)}%
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Financial Summary - Better Layout */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 2 }}>SAVED</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: statusColor }}>
                {currentCurrency.symbol}{progress.totalSaved.toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 2 }}>TARGET</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {currentCurrency.symbol}{progress.goal.targetAmount.toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 2 }}>TO GO</Text>
              {progress.remainingAmount > 0 ? (
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.primary }}>
                  {currentCurrency.symbol}{progress.remainingAmount.toFixed(2)}
                </Text>
              ) : (
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.success }}>
                  🎉 Done!
                </Text>
              )}
            </View>
          </View>

          {/* Enhanced Timeline and Context Information */}
          <View style={{ 
            backgroundColor: colors.surfaceVariant + '50', 
            borderRadius: 8, 
            padding: 12,
            marginTop: 8
          }}>
            {/* Timeline Information */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  Started {monthsElapsed} month{monthsElapsed !== 1 ? 's' : ''} ago
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="time-outline" size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  {monthsRemaining} month{monthsRemaining !== 1 ? 's' : ''} left
                </Text>
              </View>
            </View>

            {/* Monthly Target */}
            {monthlyTarget > 0 && !isCompleted && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="trending-up-outline" size={14} color={colors.primary} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600' }}>
                  Need {currentCurrency.symbol}{monthlyTarget.toFixed(2)}/month to reach goal
                </Text>
              </View>
            )}

            {/* Completion Message */}
            {isCompleted && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="trophy-outline" size={14} color={colors.success} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 12, color: colors.success, fontWeight: '600' }}>
                  Goal achieved! 🎉
                </Text>
              </View>
            )}
          </View>

          {/* Add Money Button - Better Placement */}
          {!isCompleted && (
            <Pressable
              onPress={() => handleAddMoneyToGoal(progress.goalId)}
              style={{
                marginTop: 16,
                backgroundColor: colors.success,
                padding: 14,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: colors.success,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <Ionicons name="add-circle" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={{ color: 'white', fontWeight: '700', fontSize: 14 }}>Add Money to Goal</Text>
            </Pressable>
          )}
        </BoldCard>
      </Animated.View>
    );
  };

  const renderAchievementModal = () => (
    <Modal
      visible={showAchievementModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowAchievementModal(false)}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar
          variant="finance"
          title="Goal Achievement Insights"
          showBack={true}
          leftIcon="close"
          onLeftPress={() => setShowAchievementModal(false)}
        />
        
        <ScrollView style={{ flex: 1, padding: 16 }}>
          {loading ? (
            <View style={{ alignItems: 'center', padding: 40 }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ marginTop: 16, color: colors.textSecondary }}>
                Analyzing your goal progress...
              </Text>
            </View>
          ) : (
            <>
              <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                  🏆 Goal Achievement Analysis
                </Text>
                <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                  Insights and recommendations for reaching your financial goals
                </Text>
              </BoldCard>

              {achievementInsights.map((insight, index) => (
                <Animated.View key={index} entering={FadeIn.delay(index * 100)}>
                  <BoldCard color={colors.surface} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <View style={{ 
                        width: 32, 
                        height: 32, 
                        borderRadius: 16, 
                        backgroundColor: insight.type === 'achievement' ? colors.success + '20' : 
                                       insight.type === 'warning' ? colors.warning + '20' : colors.primary + '20',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12
                      }}>
                        <Ionicons 
                          name={insight.icon || "flag-outline"} 
                          size={16} 
                          color={insight.type === 'achievement' ? colors.success : 
                                insight.type === 'warning' ? colors.warning : colors.primary} 
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                          {insight.title}
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                          {insight.type} insight
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20 }}>
                      {insight.description}
                    </Text>
                    {insight.recommendation && (
                      <View style={{ 
                        marginTop: 8, 
                        padding: 8, 
                        backgroundColor: colors.primary + '10', 
                        borderRadius: 8 
                      }}>
                        <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '500' }}>
                          💡 Recommendation: {insight.recommendation}
                        </Text>
                      </View>
                    )}
                  </BoldCard>
                </Animated.View>
              ))}

              {achievementInsights.length === 0 && (
                <BoldCard color={colors.surface}>
                  <View style={{ alignItems: 'center', padding: 32 }}>
                    <Ionicons name="trophy-outline" size={48} color={colors.warning} />
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16 }}>
                      Keep Going! 💪
                    </Text>
                    <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
                      Continue working towards your goals. More insights will appear as you make progress.
                    </Text>
                  </View>
                </BoldCard>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );

  const renderAddMoneyModal = () => (
    <Modal
      visible={showAddMoneyModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowAddMoneyModal(false)}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar
          variant="finance"
          title="Add Money to Goal"
          showBack={true}
          leftIcon="close"
          onLeftPress={() => setShowAddMoneyModal(false)}
        />
        
        <ScrollView style={{ flex: 1, padding: 16 }}>
          <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, color: colors.textPrimary, marginBottom: 8 }}>
              How much would you like to add to your goal?
            </Text>
            <Text style={{ fontSize: 14, color: colors.textSecondary }}>
              This will be added as a contribution to your goal
            </Text>
          </BoldCard>

          <BoldCard color={colors.surface}>
            <TextInput
              value={addMoneyAmount}
              onChangeText={setAddMoneyAmount}
              placeholder={`Enter amount in ${currentCurrency.code}`}
              keyboardType="numeric"
              style={{
                fontSize: 18,
                color: colors.textPrimary,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.surfaceVariant,
                borderRadius: 12,
                marginBottom: 16
              }}
            />

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <BoldActionButton
                title="Cancel"
                icon="close"
                variant="secondary"
                onPress={() => setShowAddMoneyModal(false)}
                style={{ flex: 1 }}
              />
              <BoldActionButton
                title="Add Money"
                icon="add-circle"
                variant="success"
                onPress={confirmAddMoney}
                style={{ flex: 1 }}
              />
            </View>
          </BoldCard>
        </ScrollView>
      </View>
    </Modal>
  );

  // Calculate goal summary
  const totalGoalTarget = userGoals.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const totalGoalSaved = goalProgresses.reduce((sum, progress) => sum + progress.totalSaved, 0);
  const completedGoals = goalProgresses.filter(progress => progress.isCompleted).length;
  const nearCompletionGoals = goalProgresses.filter(progress => progress.progressPercentage >= 80 && !progress.isCompleted).length;
  const totalGoalRemaining = totalGoalTarget - totalGoalSaved;

  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120, paddingTop: 16, gap: 20 }}
      >
        <LinearGradient
          colors={isDark ? ['#312E81', '#1F2937'] : ['#EC4899', '#F59E0B']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            marginHorizontal: 16,
            borderRadius: 24,
            padding: 24,
            shadowColor: '#EC4899',
            shadowOpacity: 0.3,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 16 },
            elevation: 10,
            gap: 20,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, fontWeight: '600' }}>
                {selectedMode === 'home' ? 'Home goals' : 'Local goals'}
              </Text>
              <Text style={{ color: 'white', fontSize: 26, fontWeight: '800', marginTop: 6 }}>
                Goal Journey
              </Text>
            </View>
            <Pressable
              onPress={() => setGoalManagerModal({ visible: true, mode: 'manage' })}
              style={{ padding: 10, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.35)' }}
            >
              <Ionicons name="settings-outline" size={18} color="white" />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Total target</Text>
              <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                {currentCurrency.symbol}{totalGoalTarget.toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Saved so far</Text>
              <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                {currentCurrency.symbol}{totalGoalSaved.toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Remaining</Text>
              <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                {currentCurrency.symbol}{Math.max(totalGoalRemaining, 0).toFixed(2)}
              </Text>
            </View>
          </View>

          <View style={{ backgroundColor: 'rgba(15,23,42,0.45)', borderRadius: 999, height: 10, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.min(totalGoalTarget > 0 ? (totalGoalSaved / totalGoalTarget) * 100 : 0, 100)}%`,
                height: '100%',
                borderRadius: 999,
                backgroundColor: '#FDE68A',
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => setGoalManagerModal({ visible: true, mode: 'create' })}
              style={{
                flex: 1,
                paddingVertical: 14,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(15,23,42,0.35)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.25)',
              }}
            >
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 13 }}>New Goal</Text>
            </Pressable>
            <Pressable
              onPress={generateAchievementInsights}
              style={{
                flex: 1,
                paddingVertical: 14,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(15,23,42,0.35)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.25)',
              }}
            >
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 13 }}>Insights</Text>
            </Pressable>
            <Pressable
              onPress={() => setShowAddMoneyModal(true)}
              style={{
                flex: 1,
                paddingVertical: 14,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(15,23,42,0.35)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.25)',
              }}
            >
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 13 }}>Quick Save</Text>
            </Pressable>
          </View>
        </LinearGradient>

        <View style={{ paddingHorizontal: 16, gap: 20 }}>
          {userGoals.length > 0 && (
            <Animated.View entering={FadeInUp}>
              <BoldCard color={colors.surface}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                    🎯 Overall Goal Progress
                  </Text>
                  <View style={{ 
                    paddingHorizontal: 12, 
                    paddingVertical: 6, 
                    borderRadius: 16, 
                    backgroundColor: completedGoals > 0 ? colors.success + '15' : 
                                       nearCompletionGoals > 0 ? colors.warning + '15' : colors.primary + '15'
                  }}>
                    <Text style={{ 
                      fontSize: 13, 
                      fontWeight: '700', 
                      color: completedGoals > 0 ? colors.success : 
                            nearCompletionGoals > 0 ? colors.warning : colors.primary
                    }}>
                      {completedGoals > 0 ? `${completedGoals} completed` : 
                       nearCompletionGoals > 0 ? `${nearCompletionGoals} almost done` : 'In progress'}
                    </Text>
                  </View>
                </View>

                {/* Enhanced Progress Bar */}
                <View style={{ 
                  backgroundColor: colors.surfaceVariant, 
                  borderRadius: 12, 
                  height: 12, 
                  marginBottom: 16, 
                  overflow: 'hidden',
                  position: 'relative'
                }}>
                  <View
                    style={{
                      height: '100%',
                      borderRadius: 12,
                      width: `${totalGoalTarget > 0 ? (totalGoalSaved / totalGoalTarget) * 100 : 0}%`,
                      backgroundColor: colors.primary,
                      shadowColor: colors.primary,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.3,
                      shadowRadius: 4,
                      elevation: 3,
                    }}
                  />
                  {/* Progress percentage overlay */}
                  {totalGoalTarget > 0 && (totalGoalSaved / totalGoalTarget) * 100 > 10 && (
                    <View style={{
                      position: 'absolute',
                      right: 8,
                      top: 0,
                      height: '100%',
                      justifyContent: 'center',
                      alignItems: 'center'
                    }}>
                      <Text style={{ 
                        fontSize: 10, 
                        fontWeight: '700', 
                        color: 'white',
                        textShadowColor: 'rgba(0,0,0,0.3)',
                        textShadowOffset: { width: 0, height: 1 },
                        textShadowRadius: 2
                      }}>
                        {((totalGoalSaved / totalGoalTarget) * 100).toFixed(0)}%
                      </Text>
                    </View>
                  )}
                </View>

                {/* Enhanced Financial Summary */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>TOTAL SAVED</Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: colors.primary }}>
                      {currentCurrency.symbol}{totalGoalSaved.toFixed(2)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>TOTAL TARGET</Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: colors.textPrimary }}>
                      {currentCurrency.symbol}{totalGoalTarget.toFixed(2)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>PROGRESS</Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: totalGoalTarget > 0 ? 
                      ((totalGoalSaved / totalGoalTarget) * 100) >= 100 ? colors.success : colors.primary : colors.textSecondary }}>
                      {totalGoalTarget > 0 ? ((totalGoalSaved / totalGoalTarget) * 100).toFixed(1) : 0}%
                    </Text>
                  </View>
                </View>

                {/* Additional Context */}
                <View style={{ 
                  marginTop: 16,
                  paddingTop: 16,
                  borderTopWidth: 1,
                  borderTopColor: colors.surfaceVariant,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="flag-outline" size={16} color={colors.textSecondary} style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {userGoals.length} active goal{userGoals.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="wallet-outline" size={16} color={colors.textSecondary} style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {currentCurrency.symbol}{(totalGoalTarget - totalGoalSaved).toFixed(2)} to save
                    </Text>
                  </View>
                </View>
              </BoldCard>
            </Animated.View>
          )}

          {goalProgresses.length > 0 ? (
            <OptimizedFlatList
              data={goalProgresses}
              renderItem={renderGoalItem}
              keyExtractor={(item) => item.goalId}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <Animated.View entering={FadeInUp.delay(200)}>
              <BoldCard color={colors.surface}>
                <View style={{ alignItems: 'center', padding: 32 }}>
                  <Ionicons name="flag-outline" size={48} color={colors.textSecondary} />
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
                    No goals created yet
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
                    Set financial goals to track your savings progress and celebrate achievements
                  </Text>
                  <BoldActionButton
                    title="Create First Goal"
                    icon="add-circle"
                    variant="success"
                    size="medium"
                    onPress={() => setGoalManagerModal({ visible: true, mode: 'create' })}
                    style={{ marginTop: 16 }}
                  />
                </View>
              </BoldCard>
            </Animated.View>
          )}
        </View>
      </ScrollView>

      <GoalManagerModal
        visible={goalManagerModal.visible}
        onClose={() => setGoalManagerModal({ visible: false, mode: 'manage' })}
        selectedMode={selectedMode}
        initialTab={goalManagerModal.mode === 'manage' ? 'active' : 'templates'}
        openCreateOnMount={goalManagerModal.mode === 'create'}
      />
      {renderAchievementModal()}
      {renderAddMoneyModal()}
    </>
  );
}
