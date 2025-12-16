import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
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
import BudgetManagerModal from "../screens/BudgetManagerModal";
import { useFinancialInsightsService } from "../hooks/useFinancialInsightsService";
import type { BudgetUsage } from "../utils/lazyServices";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface EnhancedBudgetTabProps {
  selectedMode: "local" | "home";
  currentCurrency: { code: string; symbol: string };
  userId: string;
  openCreateOnMount?: boolean;
}

export default function EnhancedBudgetTab({ selectedMode, currentCurrency, userId, openCreateOnMount = false }: EnhancedBudgetTabProps) {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings } = useProfileStore();
  const {
    budgets,
    personalExpenses,
    financialGoals,
    deleteBudget,
    addBudget,
    updateBudget,
  } = usePersonalFinanceStore();
  const { expenses: allExpenses } = useSharedExpenseStore();
  const transactions = useTransactionStore((state) => state.transactions);
  const { colors, isDark } = useTheme();
  const financialInsightsService = useFinancialInsightsService();
  const insets = useSafeAreaInsets();

  const [budgetUsages, setBudgetUsages] = useState<BudgetUsage[]>([]);
  const [budgetManagerModal, setBudgetManagerModal] = useState<{ visible: boolean; mode: 'create' | 'manage' }>({
    visible: false,
    mode: 'manage',
  });

  // Handle opening create modal on mount if requested
  useEffect(() => {
    if (openCreateOnMount && !budgetManagerModal.visible) {
      setBudgetManagerModal({ visible: true, mode: 'create' });
    }
  }, [openCreateOnMount]);
  const [showOptimizationModal, setShowOptimizationModal] = useState(false);
  const [optimizationSuggestions, setOptimizationSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const isHomeCountry = selectedMode === "home";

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
    if (Array.isArray(alerts) && alerts.length > 0) {
      alerts.forEach((alert) => {
        if (alert && alert.type === "critical") {
          Alert.alert("Budget Exceeded!", alert.message);
        }
      });
    }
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

  const generateOptimizationSuggestions = async () => {
    setLoading(true);
    try {
      // Get user's personal expenses for the current context
      const userPersonalExpenses = personalExpenses.filter(exp => 
        exp.userId === userId && exp.isHomeCountry === isHomeCountry
      );
      
      // Get user's goals for the current context
      const userGoals = financialGoals.filter(goal => 
        goal.userId === userId && goal.isHomeCountry === isHomeCountry
      );

      // Simplified suggestions without complex optimization
      const suggestions = [
        {
          id: 'create-budget',
          title: 'Create your first budget',
          description: 'Set spending limits to track your expenses',
          priority: 'high' as const,
          impact: 'Better financial control',
          icon: 'bulb-outline'
        }
      ];
      
      setOptimizationSuggestions(suggestions);
      setShowOptimizationModal(true);
    } catch (error) {
      console.error('Budget optimization error:', error);
      Alert.alert("Error", "Failed to generate optimization suggestions");
    } finally {
      setLoading(false);
    }
  };

  const renderBudgetItem = ({ item: usage }: { item: BudgetUsage }) => {
    // ✅ FIX: Add safety checks for undefined budget
    if (!usage || !usage.budget) {
      console.warn('⚠️ Invalid budget usage data:', usage);
      return null;
    }

    const progressWidth = Math.min(usage.usagePercentage || 0, 100);
    const isNearLimit = (usage.usagePercentage || 0) >= 80;
    const isExceeded = usage.isExceeded || false;

    // Enhanced color coding with better visual feedback
    let statusColor = colors.success; // Green
    let statusText = "On track";
    let statusIcon: keyof typeof Ionicons.glyphMap = "checkmark-circle";
    
    if (isExceeded) {
      statusColor = colors.error; // Red
      statusText = "Exceeded";
      statusIcon = "warning";
    } else if (isNearLimit) {
      statusColor = colors.warning; // Orange
      statusText = "Near limit";
      statusIcon = "alert-circle";
    } else if ((usage.usagePercentage || 0) === 0) {
      statusText = "Not started";
      statusIcon = "play-circle";
    }

    // Calculate spending velocity for better context
    const budgetPeriod = usage.budget?.period || 'monthly';
    const spendingVelocity = (usage.daysRemaining || 0) > 0 ? 
      (usage.totalSpent || 0) / (budgetPeriod === 'daily' ? 1 : 
        budgetPeriod === 'weekly' ? 7 : 30) : 0;

    const budgetCategory = usage.budget?.category || 'Budget';
    const budgetLimit = usage.budget?.limit || 0;
    const daysRemaining = usage.daysRemaining || 0;

    return (
      <Animated.View entering={FadeInUp} style={{ marginBottom: 12 }}>
        <BoldCard color={colors.surface}>
          {/* Header with Category and Status */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                {/* ✅ FIX: Safe access to budget.category */}
                {budgetCategory.charAt(0).toUpperCase() + budgetCategory.slice(1)}
              </Text>
              <Text style={{ fontSize: 13, opacity: 0.8, color: colors.textSecondary, marginTop: 2 }}>
                {/* ✅ FIX: Safe access to budget.period */}
                {budgetPeriod} budget{daysRemaining > 0 ? ` • ${daysRemaining} days remaining` : ''}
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
              onPress={() => handleDeleteBudget(usage.budgetId)} 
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
                    {/* ✅ FIX: Safe access to usagePercentage */}
                    {(usage.usagePercentage || 0).toFixed(0)}%
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Financial Summary - Better Layout */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 2 }}>SPENT</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: statusColor }}>
                {/* ✅ FIX: Safe access to totalSpent */}
                {currentCurrency.symbol}{(usage.totalSpent || 0).toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 2 }}>BUDGET</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {/* ✅ FIX: Safe access to budget.limit */}
                {currentCurrency.symbol}{(budgetLimit || 0).toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 2 }}>REMAINING</Text>
              {/* ✅ FIX: Safe access to remainingAmount and exceedAmount */}
              {(usage.remainingAmount || 0) > 0 ? (
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.success }}>
                  {currentCurrency.symbol}{(usage.remainingAmount || 0).toFixed(2)}
                </Text>
              ) : (
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.error }}>
                  -{currentCurrency.symbol}{(usage.exceedAmount || 0).toFixed(2)}
                </Text>
              )}
            </View>
          </View>

          {/* Enhanced Context Information */}
          <View style={{ 
            backgroundColor: colors.surfaceVariant + '50', 
            borderRadius: 8, 
            padding: 12,
            marginTop: 8
          }}>
            {/* ✅ FIX: Safe access to daysRemaining, remainingAmount, and dailyBudgetRemaining */}
            {(usage.daysRemaining || 0) > 0 && (usage.remainingAmount || 0) > 0 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    Daily allowance: {currentCurrency.symbol}{(usage.dailyBudgetRemaining || 0).toFixed(2)}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="trending-up-outline" size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {spendingVelocity > 0 ? `Avg: ${currentCurrency.symbol}${spendingVelocity.toFixed(2)}/day` : 'No spending yet'}
                  </Text>
                </View>
              </View>
            )}
            
            {/* ✅ FIX: Safe access to daysRemaining */}
            {(usage.daysRemaining || 0) <= 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="time-outline" size={14} color={colors.warning} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 12, color: colors.warning, fontWeight: '600' }}>
                  Budget period ended
                </Text>
              </View>
            )}
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  const renderOptimizationModal = () => {
    const modalPaddingBottom = Math.max(insets.bottom + 160, 220);

    return (
      <Modal
        visible={showOptimizationModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowOptimizationModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <TopBar
            variant="modal"
            title="Budget Optimization"
            onBackPress={() => setShowOptimizationModal(false)}
          />

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: modalPaddingBottom,
              gap: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <View style={{ alignItems: "center", paddingVertical: 40 }}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ marginTop: 16, color: colors.textSecondary }}>
                  Analyzing your budget patterns...
                </Text>
              </View>
            ) : (
              <View style={{ gap: 16 }}>
                <BoldCard color={colors.surface}>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: "600",
                      color: colors.textPrimary,
                      marginBottom: 8,
                    }}
                  >
                    🎯 AI Budget Recommendations
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                    Based on your spending patterns and budget performance
                  </Text>
                </BoldCard>

                {optimizationSuggestions.map((suggestion, index) => (
                  <Animated.View
                    key={index}
                    entering={FadeIn.delay(index * 100)}
                    style={{ marginBottom: 0 }}
                  >
                    <BoldCard color={colors.surface}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          marginBottom: 8,
                        }}
                      >
                        <View
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor:
                              suggestion.priority === "high"
                                ? colors.error + "20"
                                : suggestion.priority === "medium"
                                ? colors.warning + "20"
                                : colors.success + "20",
                            alignItems: "center",
                            justifyContent: "center",
                            marginRight: 12,
                          }}
                        >
                          <Ionicons
                            name={suggestion.icon || "bulb-outline"}
                            size={16}
                            color={
                              suggestion.priority === "high"
                                ? colors.error
                                : suggestion.priority === "medium"
                                ? colors.warning
                                : colors.success
                            }
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{
                              fontSize: 16,
                              fontWeight: "600",
                              color: colors.textPrimary,
                            }}
                          >
                            {suggestion.title}
                          </Text>
                          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                            {suggestion.priority} priority
                          </Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20 }}>
                        {suggestion.description}
                      </Text>
                      {suggestion.impact && (
                        <View
                          style={{
                            marginTop: 8,
                            padding: 8,
                            backgroundColor: colors.primary + "10",
                            borderRadius: 8,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              color: colors.primary,
                              fontWeight: "500",
                            }}
                          >
                            💰 Potential Impact: {suggestion.impact}
                          </Text>
                        </View>
                      )}
                    </BoldCard>
                  </Animated.View>
                ))}

                {optimizationSuggestions.length === 0 && (
                  <BoldCard color={colors.surface}>
                    <View style={{ alignItems: "center", padding: 32 }}>
                      <Ionicons name="checkmark-circle-outline" size={48} color={colors.success} />
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: "600",
                          color: colors.textPrimary,
                          marginTop: 16,
                        }}
                      >
                        Great Job! 🎉
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          color: colors.textSecondary,
                          textAlign: "center",
                          marginTop: 8,
                        }}
                      >
                        Your budget is well-optimized. No major recommendations at this time.
                      </Text>
                    </View>
                  </BoldCard>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    );
  };

  // Calculate budget summary
  const totalBudgetLimit = userBudgets.reduce((sum, budget) => sum + budget.limit, 0);
  const totalBudgetSpent = budgetUsages.reduce((sum, usage) => sum + usage.totalSpent, 0);
  const overallProgress = totalBudgetLimit > 0 ? (totalBudgetSpent / totalBudgetLimit) * 100 : 0;
  const exceededBudgets = budgetUsages.filter(usage => usage.isExceeded).length;
  const nearLimitBudgets = budgetUsages.filter(usage => usage.usagePercentage >= 80 && !usage.isExceeded).length;
  const remainingBudget = totalBudgetLimit - totalBudgetSpent;

  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120, paddingTop: 16, gap: 20 }}
      >
        <LinearGradient
          colors={isDark ? ['#0F172A', '#1F2937'] : ['#2563EB', '#0EA5E9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            marginHorizontal: 16,
            borderRadius: 24,
            padding: 24,
            shadowColor: '#2563EB',
            shadowOpacity: 0.35,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 16 },
            elevation: 10,
            gap: 20,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, fontWeight: '600' }}>
                {selectedMode === 'home' ? 'Home budgets' : 'Local budgets'}
              </Text>
              <Text style={{ color: 'white', fontSize: 26, fontWeight: '800', marginTop: 6 }}>
                Budget Pulse
              </Text>
            </View>
            <Pressable
              onPress={() => setBudgetManagerModal({ visible: true, mode: 'manage' })}
              style={{ padding: 10, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.35)' }}
            >
              <Ionicons name="settings-outline" size={18} color="white" />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Total budgets</Text>
              <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                {currentCurrency.symbol}{totalBudgetLimit.toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Spent so far</Text>
              <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                {currentCurrency.symbol}{totalBudgetSpent.toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Remaining</Text>
              <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                {currentCurrency.symbol}{remainingBudget.toFixed(2)}
              </Text>
            </View>
          </View>

          <View style={{ backgroundColor: 'rgba(15,23,42,0.45)', borderRadius: 999, height: 10, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.min(overallProgress, 100)}%`,
                height: '100%',
                borderRadius: 999,
                backgroundColor:
                  overallProgress > 100 ? '#F87171' : overallProgress > 80 ? '#FB923C' : '#34D399',
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => setBudgetManagerModal({ visible: true, mode: 'create' })}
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
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 13 }}>New Budget</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setBudgetManagerModal({ visible: true, mode: 'manage' });
              }}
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
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 13 }}>Manage Budgets</Text>
            </Pressable>
            <Pressable
              onPress={generateOptimizationSuggestions}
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
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 13 }}>Optimize</Text>
            </Pressable>
          </View>
        </LinearGradient>

        <View style={{ paddingHorizontal: 16, gap: 20 }}>
          {userBudgets.length > 0 && (
            <Animated.View entering={FadeInUp}>
              <BoldCard color={colors.surface}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                    📊 Overall Budget Status
                  </Text>
                  <View style={{ 
                    paddingHorizontal: 12, 
                    paddingVertical: 6, 
                    borderRadius: 16, 
                    backgroundColor: exceededBudgets > 0 ? colors.error + '15' : 
                               nearLimitBudgets > 0 ? colors.warning + '15' : colors.success + '15'
                  }}>
                    <Text style={{ 
                      fontSize: 13, 
                      fontWeight: '700', 
                      color: exceededBudgets > 0 ? colors.error : 
                            nearLimitBudgets > 0 ? colors.warning : colors.success
                    }}>
                      {exceededBudgets > 0 ? `${exceededBudgets} exceeded` : 
                       nearLimitBudgets > 0 ? `${nearLimitBudgets} near limit` : 'All on track'}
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
                      width: `${Math.min(overallProgress, 100)}%`,
                      backgroundColor: overallProgress > 100 ? colors.error : 
                                     overallProgress > 80 ? colors.warning : colors.success,
                      shadowColor: overallProgress > 100 ? colors.error : 
                                  overallProgress > 80 ? colors.warning : colors.success,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.3,
                      shadowRadius: 4,
                      elevation: 3,
                    }}
                  />
                  {/* Progress percentage overlay */}
                  {overallProgress > 10 && (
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
                        {overallProgress.toFixed(0)}%
                      </Text>
                    </View>
                  )}
                </View>

                {/* Enhanced Financial Summary */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>TOTAL SPENT</Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: overallProgress > 100 ? colors.error : colors.textPrimary }}>
                      {currentCurrency.symbol}{totalBudgetSpent.toFixed(2)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>TOTAL BUDGET</Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: colors.textPrimary }}>
                      {currentCurrency.symbol}{totalBudgetLimit.toFixed(2)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>PROGRESS</Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: overallProgress > 100 ? colors.error : 
                                     overallProgress > 80 ? colors.warning : colors.success }}>
                      {overallProgress.toFixed(1)}%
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
                    <Ionicons name="pie-chart-outline" size={16} color={colors.textSecondary} style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {userBudgets.length} active budget{userBudgets.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="wallet-outline" size={16} color={colors.textSecondary} style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {currentCurrency.symbol}{(totalBudgetLimit - totalBudgetSpent).toFixed(2)} available
                    </Text>
                  </View>
                </View>
              </BoldCard>
            </Animated.View>
          )}

          {/* Budget List */}
          {budgetUsages.length > 0 ? (
            <OptimizedFlatList
              data={budgetUsages}
              renderItem={renderBudgetItem}
              keyExtractor={(item) => item.budgetId}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <Animated.View entering={FadeInUp.delay(200)}>
              <BoldCard color={colors.surface}>
                <View style={{ alignItems: 'center', padding: 32 }}>
                  <Ionicons name="pie-chart-outline" size={48} color={colors.textSecondary} />
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
                    No budgets created yet
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
                    Create budgets to track your spending across personal and group expenses
                  </Text>
                  <BoldActionButton
                    title="Create First Budget"
                    icon="add-circle"
                    variant="primary"
                    size="medium"
                    onPress={() => setBudgetManagerModal({ visible: true, mode: 'create' })}
                    style={{ marginTop: 16 }}
                  />
                </View>
              </BoldCard>
            </Animated.View>
          )}
        </View>
      </ScrollView>

      {renderOptimizationModal()}
      <BudgetManagerModal
        visible={budgetManagerModal.visible}
        onClose={() => setBudgetManagerModal({ visible: false, mode: 'manage' })}
        selectedMode={selectedMode}
        initialTab={budgetManagerModal.mode === 'manage' ? 'active' : 'templates'}
        openCreateOnMount={budgetManagerModal.mode === 'create'}
      />
    </>
  );
}
