/**
 * Unusual Spending Card Component
 * Displays detected unusual spending with easy-to-understand explanations
 * User-friendly name: "Spending Alert" or "Unusual Spending"
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import type { UnusualSpending } from '../../types/analytics';
import { format } from 'date-fns';

interface UnusualSpendingCardProps {
  unusualSpending: UnusualSpending;
  currencySymbol?: string;
  onPress?: () => void;
}

export const UnusualSpendingCard: React.FC<UnusualSpendingCardProps> = ({
  unusualSpending,
  currencySymbol = '$',
  onPress,
}) => {
  const { colors, isDark } = useTheme();
  
  const getSeverityColor = () => {
    switch (unusualSpending.severity) {
      case 'high':
        return colors.error;
      case 'medium':
        return colors.warning;
      case 'low':
        return colors.info;
      default:
        return colors.textSecondary;
    }
  };
  
  const getSeverityIcon = () => {
    switch (unusualSpending.severity) {
      case 'high':
        return 'alert-circle';
      case 'medium':
        return 'warning';
      case 'low':
        return 'information-circle';
      default:
        return 'help-circle';
    }
  };
  
  const getSeverityLabel = () => {
    switch (unusualSpending.severity) {
      case 'high':
        return 'High Alert';
      case 'medium':
        return 'Notice';
      case 'low':
        return 'Info';
      default:
        return 'Alert';
    }
  };
  
  const severityColor = getSeverityColor();
  const severityIcon = getSeverityIcon();
  const severityLabel = getSeverityLabel();
  
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderLeftColor: severityColor,
          borderLeftWidth: 4,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: severityColor + '20' }]}>
          <Ionicons name={severityIcon as any} size={20} color={severityColor} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.severity, { color: severityColor }]}>
            {unusualSpending.displayTitle || unusualSpending.displayType || severityLabel}
          </Text>
          <Text style={[styles.date, { color: colors.textSecondary }]}>
            {format(unusualSpending.date, 'MMM d, yyyy')}
          </Text>
        </View>
        {unusualSpending.category && (
          <View style={[styles.categoryBadge, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.categoryText, { color: colors.textPrimary }]}>
              {unusualSpending.category}
            </Text>
          </View>
        )}
      </View>
      
      <View style={styles.content}>
        <View style={styles.amountRow}>
          <Text style={[styles.amount, { color: colors.textPrimary }]}>
            {currencySymbol}{unusualSpending.amount.toFixed(2)}
          </Text>
          <View style={styles.deviationContainer}>
            <Ionicons
              name={unusualSpending.deviation > 0 ? 'arrow-up' : 'arrow-down'}
              size={14}
              color={severityColor}
            />
            <Text style={[styles.deviation, { color: severityColor }]}>
              {Math.abs(unusualSpending.deviation).toFixed(2)} more than usual
            </Text>
          </View>
        </View>
        
        <Text style={[styles.explanation, { color: colors.textSecondary }]}>
          {unusualSpending.explanation}
        </Text>
        
        {unusualSpending.recommendation && (
          <View style={[styles.recommendationContainer, { backgroundColor: colors.surfaceVariant }]}>
            <Ionicons name="bulb-outline" size={16} color={colors.primary} />
            <Text style={[styles.recommendation, { color: colors.textPrimary }]}>
              {unusualSpending.recommendation}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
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
  severity: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  date: {
    fontSize: 11,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  content: {
    gap: 8,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amount: {
    fontSize: 20,
    fontWeight: '800',
  },
  deviationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deviation: {
    fontSize: 12,
    fontWeight: '600',
  },
  explanation: {
    fontSize: 13,
    lineHeight: 18,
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

