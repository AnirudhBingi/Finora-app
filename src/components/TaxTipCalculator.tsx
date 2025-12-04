// Tax and Tip Split Calculator Component
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';

export interface TaxTipConfig {
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
  taxDistribution: 'proportional' | 'exclude' | 'equal';
  tipDistribution: 'proportional' | 'exclude' | 'equal';
}

interface TaxTipCalculatorProps {
  config: TaxTipConfig;
  onChange: (config: TaxTipConfig) => void;
  participants: number;
  itemSplits?: Record<string, number>;
}

export default function TaxTipCalculator({
  config,
  onChange,
  participants,
  itemSplits,
}: TaxTipCalculatorProps) {
  const { colors, isDark } = useTheme();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const updateSubtotal = (value: string) => {
    const subtotal = parseFloat(value) || 0;
    const total = subtotal + config.tax + config.tip;
    onChange({ ...config, subtotal, total });
  };

  const updateTax = (value: string) => {
    const tax = parseFloat(value) || 0;
    const total = config.subtotal + tax + config.tip;
    onChange({ ...config, tax, total });
  };

  const updateTip = (value: string) => {
    const tip = parseFloat(value) || 0;
    const total = config.subtotal + config.tax + tip;
    onChange({ ...config, tip, total });
  };

  const calculateTipPercentage = (percentage: number) => {
    const tip = (config.subtotal * percentage) / 100;
    const total = config.subtotal + config.tax + tip;
    onChange({ ...config, tip, total });
  };

  const updateTaxDistribution = (
    method: 'proportional' | 'exclude' | 'equal'
  ) => {
    onChange({ ...config, taxDistribution: method });
  };

  const updateTipDistribution = (
    method: 'proportional' | 'exclude' | 'equal'
  ) => {
    onChange({ ...config, tipDistribution: method });
  };

  const getDistributionDescription = (method: string) => {
    switch (method) {
      case 'proportional':
        return 'Split based on individual order amounts';
      case 'exclude':
        return 'Not split (paid by one person)';
      case 'equal':
        return 'Split equally among all';
      default:
        return '';
    }
  };

  return (
    <BoldCard style={styles.container}>
      {/* Header */}
      <Pressable
        onPress={() => setShowAdvanced(!showAdvanced)}
        style={styles.header}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="calculator" size={24} color={colors.primary} />
          <View style={styles.headerText}>
            <Text
              style={[
                styles.title,
                { color: isDark ? '#FFFFFF' : '#111827' },
              ]}
            >
              Tax & Tip Breakdown
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: isDark ? '#9CA3AF' : '#6B7280' },
              ]}
            >
              {showAdvanced ? 'Hide details' : 'Show details'}
            </Text>
          </View>
        </View>
        <Ionicons
          name={showAdvanced ? 'chevron-up' : 'chevron-down'}
          size={24}
          color={colors.primary}
        />
      </Pressable>

      {/* Quick Summary (Always Visible) */}
      {!showAdvanced && (
        <View style={styles.quickSummary}>
          <View style={styles.summaryRow}>
            <Text
              style={[
                styles.summaryLabel,
                { color: isDark ? '#9CA3AF' : '#6B7280' },
              ]}
            >
              Subtotal
            </Text>
            <Text
              style={[
                styles.summaryValue,
                { color: isDark ? '#FFFFFF' : '#111827' },
              ]}
            >
              ${config.subtotal.toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text
              style={[
                styles.summaryLabel,
                { color: isDark ? '#9CA3AF' : '#6B7280' },
              ]}
            >
              Total with Tax & Tip
            </Text>
            <Text
              style={[
                styles.summaryValue,
                {
                  color: colors.primary,
                  fontWeight: '700',
                  fontSize: 18,
                },
              ]}
            >
              ${config.total.toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      {/* Detailed Breakdown */}
      {showAdvanced && (
        <View style={styles.detailedContainer}>
          {/* Subtotal */}
          <View style={styles.inputSection}>
            <Text
              style={[
                styles.inputLabel,
                { color: isDark ? '#F3F4F6' : '#111827' },
              ]}
            >
              Subtotal
            </Text>
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: isDark ? '#374151' : '#F3F4F6',
                  borderColor: isDark ? '#4B5563' : '#D1D5DB',
                },
              ]}
            >
              <Text
                style={[
                  styles.currencySymbol,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                $
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { color: isDark ? '#FFFFFF' : '#111827' },
                ]}
                value={config.subtotal.toFixed(2)}
                onChangeText={updateSubtotal}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              />
            </View>
          </View>

          {/* Tax */}
          <View style={styles.inputSection}>
            <View style={styles.labelRow}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#F3F4F6' : '#111827' },
                ]}
              >
                Tax
              </Text>
              <Text
                style={[
                  styles.percentage,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                {config.subtotal > 0
                  ? `${((config.tax / config.subtotal) * 100).toFixed(1)}%`
                  : '0%'}
              </Text>
            </View>
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: isDark ? '#374151' : '#F3F4F6',
                  borderColor: isDark ? '#4B5563' : '#D1D5DB',
                },
              ]}
            >
              <Text
                style={[
                  styles.currencySymbol,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                $
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { color: isDark ? '#FFFFFF' : '#111827' },
                ]}
                value={config.tax.toFixed(2)}
                onChangeText={updateTax}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              />
            </View>

            {/* Tax Distribution Method */}
            <View style={styles.distributionSelector}>
              <Text
                style={[
                  styles.distributionLabel,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                Tax distribution:
              </Text>
              <View style={styles.distributionOptions}>
                {['proportional', 'exclude', 'equal'].map((method) => (
                  <Pressable
                    key={method}
                    onPress={() =>
                      updateTaxDistribution(
                        method as 'proportional' | 'exclude' | 'equal'
                      )
                    }
                    style={[
                      styles.distributionOption,
                      {
                        backgroundColor:
                          config.taxDistribution === method
                            ? colors.primary
                            : isDark
                            ? '#374151'
                            : '#E5E7EB',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.distributionOptionText,
                        {
                          color:
                            config.taxDistribution === method
                              ? '#FFFFFF'
                              : isDark
                              ? '#F3F4F6'
                              : '#374151',
                        },
                      ]}
                    >
                      {method === 'proportional'
                        ? 'Proportional'
                        : method === 'exclude'
                        ? 'Exclude'
                        : 'Equal'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text
                style={[
                  styles.distributionDescription,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                {getDistributionDescription(config.taxDistribution)}
              </Text>
            </View>
          </View>

          {/* Tip */}
          <View style={styles.inputSection}>
            <View style={styles.labelRow}>
              <Text
                style={[
                  styles.inputLabel,
                  { color: isDark ? '#F3F4F6' : '#111827' },
                ]}
              >
                Tip
              </Text>
              <Text
                style={[
                  styles.percentage,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                {config.subtotal > 0
                  ? `${((config.tip / config.subtotal) * 100).toFixed(1)}%`
                  : '0%'}
              </Text>
            </View>

            {/* Quick Tip Buttons */}
            <View style={styles.tipButtons}>
              {[15, 18, 20, 25].map((percentage) => (
                <Pressable
                  key={percentage}
                  onPress={() => calculateTipPercentage(percentage)}
                  style={[
                    styles.tipButton,
                    {
                      backgroundColor: isDark ? '#374151' : '#E5E7EB',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tipButtonText,
                      { color: colors.primary },
                    ]}
                  >
                    {percentage}%
                  </Text>
                </Pressable>
              ))}
            </View>

            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: isDark ? '#374151' : '#F3F4F6',
                  borderColor: isDark ? '#4B5563' : '#D1D5DB',
                },
              ]}
            >
              <Text
                style={[
                  styles.currencySymbol,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                $
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { color: isDark ? '#FFFFFF' : '#111827' },
                ]}
                value={config.tip.toFixed(2)}
                onChangeText={updateTip}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              />
            </View>

            {/* Tip Distribution Method */}
            <View style={styles.distributionSelector}>
              <Text
                style={[
                  styles.distributionLabel,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                Tip distribution:
              </Text>
              <View style={styles.distributionOptions}>
                {['proportional', 'exclude', 'equal'].map((method) => (
                  <Pressable
                    key={method}
                    onPress={() =>
                      updateTipDistribution(
                        method as 'proportional' | 'exclude' | 'equal'
                      )
                    }
                    style={[
                      styles.distributionOption,
                      {
                        backgroundColor:
                          config.tipDistribution === method
                            ? colors.primary
                            : isDark
                            ? '#374151'
                            : '#E5E7EB',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.distributionOptionText,
                        {
                          color:
                            config.tipDistribution === method
                              ? '#FFFFFF'
                              : isDark
                              ? '#F3F4F6'
                              : '#374151',
                        },
                      ]}
                    >
                      {method === 'proportional'
                        ? 'Proportional'
                        : method === 'exclude'
                        ? 'Exclude'
                        : 'Equal'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text
                style={[
                  styles.distributionDescription,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                {getDistributionDescription(config.tipDistribution)}
              </Text>
            </View>
          </View>

          {/* Total */}
          <View style={[styles.totalSection, { borderTopColor: isDark ? '#4B5563' : '#D1D5DB' }]}>
            <Text
              style={[
                styles.totalLabel,
                { color: isDark ? '#F3F4F6' : '#111827' },
              ]}
            >
              Total Amount
            </Text>
            <Text
              style={[
                styles.totalValue,
                { color: colors.primary },
              ]}
            >
              ${config.total.toFixed(2)}
            </Text>
          </View>
        </View>
      )}
    </BoldCard>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 0,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerText: {
    marginLeft: 12,
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
  },
  quickSummary: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  detailedContainer: {
    padding: 16,
    paddingTop: 0,
    gap: 20,
  },
  inputSection: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  percentage: {
    fontSize: 14,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '600',
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
  },
  tipButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tipButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  tipButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  distributionSelector: {
    marginTop: 8,
    gap: 8,
  },
  distributionLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  distributionOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  distributionOption: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  distributionOptionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  distributionDescription: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 2,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '700',
  },
});

