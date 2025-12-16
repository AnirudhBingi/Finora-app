import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppIcon from './AppIcon';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
// ✅ PHASE 3: Use direct type imports from domain-specific files
import type { RootStackParamList } from '../types/navigation';
import type { FinancialGoal } from '../types/expense';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useTransactionStore } from '../state/stores/useTransactionStore';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useFinancialInsightsService } from '../hooks/useFinancialInsightsService';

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
  const { financialGoals, personalExpenses } = usePersonalFinanceStore();
  const { expenses } = useSharedExpenseStore();
  const transactions = useTransactionStore((state) => state.transactions);
  const financialInsightsService = useFinancialInsightsService();

  // Get smart goals with enhanced logic
  const smartGoals = useMemo(() => {
    if (!userId || !financialInsightsService) return [];

    // Get user's actual goals from the store
    const userGoals = financialGoals.filter(goal => goal.userId === userId);
    
    if (userGoals.length === 0) {
      return [];
    }

    // Calculate progress for each goal using BudgetGoalTracker
    const goalsWithProgress = userGoals
      .filter(goal => goal.isActive && goal.currentAmount < goal.targetAmount)
      .map(goal => {
        const progress = financialInsightsService.calculateGoalProgress(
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
  }, [financialGoals, personalExpenses, expenses, transactions, userId, maxGoals, financialInsightsService]);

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

  const isDark = colors.background === '#111827' || colors.background === '#0F172A';

  if (smartGoals.length === 0) {
    return (
      <Animated.View entering={FadeInUp.delay(300)} style={{ marginTop: 16, marginHorizontal: 8 }}>
        <Pressable
          onPress={() => navigation.navigate('PersonalFinance', { initialTab: 'goals', selectedMode: 'local' })}
        >
          <LinearGradient
            colors={isDark ? ['#1E1B4B', '#312E81'] : ['#8B5CF6', '#6366F1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 20,
              padding: 18,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              shadowColor: '#8B5CF6',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <AppIcon customName={'goal'} size={20} color="white" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: 'white',
                  marginBottom: 2,
                }}>
                  Goals
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: 'rgba(255,255,255,0.8)',
                }}>
                  No goals set
                </Text>
              </View>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 20, fontWeight: '600' }}>›</Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    );
  }

  const gradientColors = (isDark ? ['#1E1B4B', '#312E81'] : ['#8B5CF6', '#6366F1']) as [string, string];

  return (
    <Animated.View entering={FadeInUp.delay(300)} style={{ marginTop: 16, marginHorizontal: 8 }}>
      <Pressable
        onPress={() => navigation.navigate('PersonalFinance', { initialTab: 'goals', selectedMode: 'local' })}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 20,
            padding: 18,
            shadowColor: gradientColors[0],
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 4,
          }}
        >
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <AppIcon customName={'goal'} size={20} color="white" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: 'white',
                  marginBottom: 2,
                }}>
                  Goals
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: 'rgba(255,255,255,0.8)',
                }}>
                  {smartGoals.length} active
                </Text>
              </View>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 20, fontWeight: '600' }}>›</Text>
          </View>

          {/* Goals List - Compact */}
          <View style={{ gap: 10 }}>
            {smartGoals.map((goal, index) => {
              const statusColor = getGoalStatusColor(goal.progress.progressPercentage);
              
              return (
                <View key={goal.id} style={{
                  padding: 12,
                  backgroundColor: 'rgba(255,255,255,0.15)',
                  borderRadius: 12,
                  borderLeftWidth: 3,
                  borderLeftColor: statusColor,
                }}>
                  {/* Goal Title and Progress */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: 'white',
                      flex: 1,
                      marginRight: 8,
                    }} numberOfLines={1}>
                      {goal.title}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '700',
                      color: 'white',
                    }}>
                      ${goal.progress.totalSaved.toFixed(0)} / ${goal.targetAmount.toFixed(0)}
                    </Text>
                  </View>

                  {/* Progress Bar */}
                  <View style={{
                    height: 5,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    borderRadius: 3,
                    overflow: 'hidden',
                  }}>
                    <View style={{
                      height: '100%',
                      width: `${Math.min(goal.progress.progressPercentage, 100)}%`,
                      backgroundColor: 'white',
                      borderRadius: 3,
                    }} />
                  </View>
                </View>
              );
            })}
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}
