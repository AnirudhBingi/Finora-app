import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, FinancialGoal } from '../types';
import { useExpenseStore } from '../state/useExpenseStore';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';
import { budgetGoalTracker } from '../services/BudgetGoalTracker';
import Animated, { FadeInUp } from 'react-native-reanimated';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface EnhancedDashboardGoalsCardProps {
  userId: string;
  maxGoals?: number;
}

export default function EnhancedDashboardGoalsCard({ 
  userId, 
  maxGoals = 2 
}: EnhancedDashboardGoalsCardProps) {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { financialGoals, personalExpenses, expenses, transactions } = useExpenseStore();

  // Get smart goals with enhanced logic
  const smartGoals = useMemo(() => {
    if (!userId) return [];

    // Get user's actual goals from the store
    const userGoals = financialGoals.filter(goal => goal.userId === userId);
    
    if (userGoals.length === 0) {
      return [];
    }

    // Calculate progress for each goal using BudgetGoalTracker
    const goalsWithProgress = userGoals
      .filter(goal => goal.isActive && goal.currentAmount < goal.targetAmount)
      .map(goal => {
        const progress = budgetGoalTracker.calculateGoalProgress(
          goal, 
          personalExpenses, 
          expenses, 
          transactions, 
          userId
        );
        return {
          ...goal,
          progress
        };
      })
      .sort((a, b) => {
        // Sort by priority: high -> medium -> low
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority] || 1;
        const bPriority = priorityOrder[b.priority] || 1;
        
        if (aPriority !== bPriority) {
          return bPriority - aPriority;
        }
        
        // Then by progress percentage (higher progress first)
        return b.progress.progressPercentage - a.progress.progressPercentage;
      })
      .slice(0, maxGoals);

    return goalsWithProgress;
  }, [financialGoals, personalExpenses, expenses, transactions, userId, maxGoals]);

  const getGoalStatusColor = (progressPercentage: number) => {
    if (progressPercentage >= 100) return colors.success;
    if (progressPercentage >= 75) return '#10B981';
    if (progressPercentage >= 50) return '#F59E0B';
    return colors.error;
  };

  const getGoalStatusText = (progressPercentage: number) => {
    if (progressPercentage >= 100) return 'Completed';
    if (progressPercentage >= 75) return 'Almost there';
    if (progressPercentage >= 50) return 'Halfway';
    return 'Getting started';
  };

  if (smartGoals.length === 0) {
    return (
      <Animated.View entering={FadeInUp.delay(300)}>
        <BoldCard color={colors.surface}>
          <Pressable
            onPress={() => navigation.navigate('PersonalFinance', { selectedMode: 'local', initialType: 'expense' })}
            style={{ padding: 20 }}
          >
            <View style={{ alignItems: 'center' }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: colors.success + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}>
                <Ionicons name="flag-outline" size={24} color={colors.success} />
              </View>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: colors.textPrimary,
                marginBottom: 4,
              }}>
                No Goals Set
              </Text>
              <Text style={{
                fontSize: 14,
                color: colors.textSecondary,
                textAlign: 'center',
                marginBottom: 12,
              }}>
                Set financial goals to track your progress
              </Text>
              <View style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: colors.success + '20',
                borderRadius: 20,
              }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '500',
                  color: colors.success,
                }}>
                  Create Goal
                </Text>
              </View>
            </View>
          </Pressable>
        </BoldCard>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeInUp.delay(300)}>
      <BoldCard color={colors.surface}>
        <Pressable
          onPress={() => navigation.navigate('PersonalFinance', { selectedMode: 'local', initialType: 'expense' })}
          style={{ padding: 20 }}
        >
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.success + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <Ionicons name="flag" size={20} color={colors.success} />
              </View>
              <View>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.textPrimary,
                }}>
                  Financial Goals
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                }}>
                  {smartGoals.length} active goal{smartGoals.length !== 1 ? 's' : ''}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </View>

          {/* Goals List */}
          <View style={{ gap: 12 }}>
            {smartGoals.map((goal, index) => {
              const statusColor = getGoalStatusColor(goal.progress.progressPercentage);
              const statusText = getGoalStatusText(goal.progress.progressPercentage);
              
              return (
                <View key={goal.id} style={{
                  padding: 12,
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  borderLeftWidth: 3,
                  borderLeftColor: statusColor,
                }}>
                  {/* Goal Title and Amount */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      flex: 1,
                      marginRight: 8,
                    }} numberOfLines={1}>
                      {goal.title}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '700',
                      color: statusColor,
                    }}>
                      ${goal.progress.totalSaved.toFixed(0)} / ${goal.targetAmount.toFixed(0)}
                    </Text>
                  </View>

                  {/* Progress Bar */}
                  <View style={{ marginBottom: 6 }}>
                    <View style={{
                      height: 6,
                      backgroundColor: colors.surface,
                      borderRadius: 3,
                      overflow: 'hidden',
                    }}>
                      <View style={{
                        height: '100%',
                        width: `${Math.min(goal.progress.progressPercentage, 100)}%`,
                        backgroundColor: statusColor,
                        borderRadius: 3,
                      }} />
                    </View>
                  </View>

                  {/* Progress Text */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                    }}>
                      {goal.progress.progressPercentage.toFixed(0)}% complete
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: statusColor,
                        marginRight: 4,
                      }} />
                      <Text style={{
                        fontSize: 11,
                        fontWeight: '500',
                        color: statusColor,
                      }}>
                        {statusText}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>

          {/* View All Button */}
          {smartGoals.length > 0 && (
            <View style={{
              marginTop: 16,
              alignItems: 'center',
            }}>
              <View style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: colors.success + '10',
                borderRadius: 20,
              }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '500',
                  color: colors.success,
                }}>
                  View All Goals
                </Text>
              </View>
            </View>
          )}
        </Pressable>
      </BoldCard>
    </Animated.View>
  );
}
