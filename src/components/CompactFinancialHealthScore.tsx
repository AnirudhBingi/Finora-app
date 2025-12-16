import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface FinancialHealthScore {
  overall: number;
  spending: number;
  savings: number;
  budgeting: number;
  trends: {
    spendingTrend: 'improving' | 'stable' | 'declining';
    savingsTrend: 'improving' | 'stable' | 'declining';
    budgetAdherence: 'excellent' | 'good' | 'needs_work';
  };
}

interface CompactFinancialHealthScoreProps {
  score: FinancialHealthScore;
  onPress?: () => void;
}

export default function CompactFinancialHealthScore({
  score,
  onPress
}: CompactFinancialHealthScoreProps) {
  const { colors, isDark } = useTheme();

  const getScoreColor = (score: number) => {
    if (score >= 80) return colors.success;
    if (score >= 60) return colors.warning;
    return colors.error;
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Attention';
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return 'trending-up';
      case 'declining': return 'trending-down';
      default: return 'remove';
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving': return colors.success;
      case 'declining': return colors.error;
      default: return colors.textSecondary;
    }
  };

  const scoreColor = getScoreColor(score.overall);

  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Left side - Score and label */}
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: scoreColor + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '800',
              color: scoreColor
            }}>
              {score.overall}
            </Text>
          </View>
          
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 2,
              flexWrap: 'wrap'
            }}>
              Financial Health
            </Text>
            <Text style={{
              fontSize: 12,
              color: colors.textSecondary,
              flexWrap: 'wrap'
            }}>
              {getScoreLabel(score.overall)}
            </Text>
          </View>
        </View>

        {/* Right side - Quick metrics */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons 
                name={getTrendIcon(score.trends.spendingTrend)} 
                size={12} 
                color={getTrendColor(score.trends.spendingTrend)} 
              />
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Spending</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
              {score.spending.toFixed(1)}
            </Text>
          </View>
          
          <View style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons 
                name={getTrendIcon(score.trends.savingsTrend)} 
                size={12} 
                color={getTrendColor(score.trends.savingsTrend)} 
              />
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Savings</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
              {score.savings.toFixed(1)}
            </Text>
          </View>
          
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 2 }}>
              Budget
            </Text>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
              {score.budgeting.toFixed(1)}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
