import React, { useState, useEffect, useMemo, useCallback } from "react";
import { 
  View, 
  Text, 
  Pressable, 
  Alert, 
  FlatList, 
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useExpenseStore } from "../state/useExpenseStore";
import { useUserStore } from "../state/useUserStore";
import { budgetGoalTracker, BudgetUsage } from "../services/BudgetGoalTracker";
import { BoldCard, BoldActionButton } from "./UIComponents";
import { cn } from "../utils/cn";
import Animated, { FadeInUp, FadeIn } from "react-native-reanimated";
import { getPresetColor } from "../utils/darkModeColors";
import { useTheme } from "../context/ThemeContext";
import { LinearGradient } from "expo-linear-gradient";
import TopBar from "./TopBar";
import BudgetManagerModal from "../screens/BudgetManagerModal";
import BudgetWizardModal from "../screens/BudgetWizardModal";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface EnhancedBudgetTabProps {
  selectedMode: "local" | "home";
  currentCurrency: { code: string; symbol: string };
  userId: string;
}

export default function EnhancedBudgetTab({ selectedMode, currentCurrency, userId }: EnhancedBudgetTabProps) {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings } = useUserStore();
  const { 
    budgets, 
    personalExpenses, 
    expenses: allExpenses, 
    transactions, 
    financialGoals,
    deleteBudget,
    addBudget,
    updateBudget
  } = useExpenseStore();
  const { colors, isDark } = useTheme();

  const [budgetUsages, setBudgetUsages] = useState<BudgetUsage[]>([]);
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState(false);
  const [showBudgetManagerModal, setShowBudgetManagerModal] = useState(false);
  const [showOptimizationModal, setShowOptimizationModal] = useState(false);
  const [optimizationSuggestions, setOptimizationSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const isHomeCountry = selectedMode === "home";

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
    const progressWidth = Math.min(usage.usagePercentage, 100);
    const isNearLimit = usage.usagePercentage >= 80;
    const isExceeded = usage.isExceeded;

    // Enhanced color coding with better visual feedback
    let statusColor = colors.success; // Green
    let statusText = "On track";
    let statusIcon = "checkmark-circle";
    
    if (isExceeded) {
      statusColor = colors.error; // Red
      statusText = "Exceeded";
      statusIcon = "warning";
    } else if (isNearLimit) {
      statusColor = colors.warning; // Orange
      statusText = "Near limit";
      statusIcon = "alert-circle";
    } else if (usage.usagePercentage === 0) {
      statusText = "Not started";
      statusIcon = "play-circle";
    }

    // Calculate spending velocity for better context
    const spendingVelocity = usage.daysRemaining > 0 ? 
      (usage.totalSpent / (usage.budget.period === 'daily' ? 1 : 
        usage.budget.period === 'weekly' ? 7 : 30)) : 0;

    return (
      <Animated.View entering={FadeInUp} style={{ marginBottom: 12 }}>
        <BoldCard color={colors.surface}>
          {/* Header with Category and Status */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                {usage.budget.category.charAt(0).toUpperCase() + usage.budget.category.slice(1)}
              </Text>
              <Text style={{ fontSize: 13, opacity: 0.8, color: colors.textSecondary, marginTop: 2 }}>
                {usage.budget.period} budget • {usage.daysRemaining} days remaining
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
                    {usage.usagePercentage.toFixed(0)}%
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
                {currentCurrency.symbol}{usage.totalSpent.toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 2 }}>BUDGET</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {currentCurrency.symbol}{usage.budget.limit.toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 2 }}>REMAINING</Text>
              {usage.remainingAmount > 0 ? (
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.success }}>
                  {currentCurrency.symbol}{usage.remainingAmount.toFixed(2)}
                </Text>
              ) : (
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.error }}>
                  -{currentCurrency.symbol}{usage.exceedAmount.toFixed(2)}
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
            {usage.daysRemaining > 0 && usage.remainingAmount > 0 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    Daily allowance: {currentCurrency.symbol}{usage.dailyBudgetRemaining.toFixed(2)}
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
            
            {usage.daysRemaining <= 0 && (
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

  const renderOptimizationModal = () => (
    <Modal
      visible={showOptimizationModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowOptimizationModal(false)}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar
          variant="finance"
          title="Budget Optimization"
          showBack={true}
          leftIcon="close"
          onLeftPress={() => setShowOptimizationModal(false)}
        />
        
        <ScrollView style={{ flex: 1, padding: 16 }}>
          {loading ? (
            <View style={{ alignItems: 'center', padding: 40 }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ marginTop: 16, color: colors.textSecondary }}>
                Analyzing your budget patterns...
              </Text>
            </View>
          ) : (
            <>
              <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                  🎯 AI Budget Recommendations
                </Text>
                <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                  Based on your spending patterns and budget performance
                </Text>
              </BoldCard>

              {optimizationSuggestions.map((suggestion, index) => (
                <Animated.View key={index} entering={FadeIn.delay(index * 100)}>
                  <BoldCard color={colors.surface} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <View style={{ 
                        width: 32, 
                        height: 32, 
                        borderRadius: 16, 
                        backgroundColor: suggestion.priority === 'high' ? colors.error + '20' : 
                                       suggestion.priority === 'medium' ? colors.warning + '20' : colors.success + '20',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12
                      }}>
                        <Ionicons 
                          name={suggestion.icon || "bulb-outline"} 
                          size={16} 
                          color={suggestion.priority === 'high' ? colors.error : 
                                suggestion.priority === 'medium' ? colors.warning : colors.success} 
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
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
                      <View style={{ 
                        marginTop: 8, 
                        padding: 8, 
                        backgroundColor: colors.primary + '10', 
                        borderRadius: 8 
                      }}>
                        <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '500' }}>
                          💰 Potential Impact: {suggestion.impact}
                        </Text>
                      </View>
                    )}
                  </BoldCard>
                </Animated.View>
              ))}

              {optimizationSuggestions.length === 0 && (
                <BoldCard color={colors.surface}>
                  <View style={{ alignItems: 'center', padding: 32 }}>
                    <Ionicons name="checkmark-circle-outline" size={48} color={colors.success} />
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16 }}>
                      Great Job! 🎉
                    </Text>
                    <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
                      Your budget is well-optimized. No major recommendations at this time.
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

  // Budget Wizard Modal removed - now using BudgetWizardModal component directly

  // Calculate budget summary
  const totalBudgetLimit = userBudgets.reduce((sum, budget) => sum + budget.limit, 0);
  const totalBudgetSpent = budgetUsages.reduce((sum, usage) => sum + usage.totalSpent, 0);
  const overallProgress = totalBudgetLimit > 0 ? (totalBudgetSpent / totalBudgetLimit) * 100 : 0;
  const exceededBudgets = budgetUsages.filter(usage => usage.isExceeded).length;
  const nearLimitBudgets = budgetUsages.filter(usage => usage.usagePercentage >= 80 && !usage.isExceeded).length;

  return (
    <View>
      {/* Header with Actions - Simplified */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => setShowCreateBudgetModal(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 20,
            }}
          >
            <Ionicons name="add" size={16} color="white" style={{ marginRight: 4 }} />
            <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>New</Text>
          </Pressable>
          
          <Pressable
            onPress={() => setShowBudgetManagerModal(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surfaceVariant,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 20,
            }}
          >
            <Ionicons name="settings" size={16} color={colors.textPrimary} style={{ marginRight: 4 }} />
            <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 12 }}>Manage</Text>
          </Pressable>
        </View>
      </View>

      {/* Budget Summary Card */}
      {userBudgets.length > 0 && (
        <Animated.View entering={FadeInUp} style={{ marginBottom: 16 }}>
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
        <FlatList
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
                onPress={() => setShowCreateBudgetModal(true)}
                style={{ marginTop: 16 }}
              />
            </View>
          </BoldCard>
        </Animated.View>
      )}

      {/* Modals */}
      <BudgetWizardModal
        visible={showCreateBudgetModal}
        onClose={() => setShowCreateBudgetModal(false)}
        selectedMode={selectedMode}
      />
      {renderOptimizationModal()}
      
      {/* Budget Manager Modal */}
      <BudgetManagerModal
        visible={showBudgetManagerModal}
        onClose={() => setShowBudgetManagerModal(false)}
        selectedMode={selectedMode}
      />
    </View>
  );
}
