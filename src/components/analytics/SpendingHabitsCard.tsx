/**
 * Spending Habits Card Component
 * Displays spending habits with easy-to-understand insights
 * User-friendly name: "Your Spending Habits" or "Spending Style"
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import type { SpendingHabit } from '../../types/analytics';
import { BoldCard } from '../UIComponents';

interface SpendingHabitsCardProps {
  habit: SpendingHabit;
  onPress?: () => void;
}

export const SpendingHabitsCard: React.FC<SpendingHabitsCardProps> = ({
  habit,
  onPress,
}) => {
  const { colors, isDark } = useTheme();
  
  const getHabitIcon = () => {
    switch (habit.type) {
      case 'day-of-week':
        return 'calendar-outline';
      case 'category':
        return 'pricetag-outline';
      case 'frequency':
        return 'repeat-outline';
      default:
        return 'stats-chart-outline';
    }
  };
  
  const getHabitColor = () => {
    if (habit.actionable) {
      return habit.trend === 'increasing' ? colors.warning : colors.info;
    }
    return colors.primary;
  };
  
  const habitColor = getHabitColor();
  const habitIcon = getHabitIcon();
  
  const CardContent = (
    <BoldCard
      color={colors.surface}
      style={[
        styles.card,
        {
          borderLeftWidth: 4,
          borderLeftColor: habitColor,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: habitColor + '20' }]}>
          <Ionicons name={habitIcon as any} size={20} color={habitColor} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {habit.displayTitle || 'Spending Habit'}
          </Text>
          <Text style={[styles.confidence, { color: colors.textSecondary }]}>
            {Math.round(habit.confidence * 100)}% confidence
          </Text>
        </View>
        {habit.trend && (
          <View style={[styles.trendBadge, { backgroundColor: habitColor + '15' }]}>
            <Ionicons
              name={habit.trend === 'increasing' ? 'trending-up' : habit.trend === 'decreasing' ? 'trending-down' : 'remove'}
              size={14}
              color={habitColor}
            />
          </View>
        )}
      </View>
      
      <Text style={[styles.insight, { color: colors.textSecondary }]}>
        {habit.insight}
      </Text>
      
      {habit.recommendation && (
        <View style={[styles.recommendationContainer, { backgroundColor: colors.surfaceVariant }]}>
          <Ionicons name="bulb-outline" size={16} color={colors.primary} />
          <Text style={[styles.recommendation, { color: colors.textPrimary }]}>
            {habit.recommendation}
          </Text>
        </View>
      )}
    </BoldCard>
  );
  
  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {CardContent}
      </TouchableOpacity>
    );
  }
  
  return CardContent;
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  confidence: {
    fontSize: 11,
  },
  trendBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insight: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  recommendationContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 4,
  },
  recommendation: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
});

