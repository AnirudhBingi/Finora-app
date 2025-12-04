/**
 * BudgetStep1_AmountAndPeriod - First step of Budget Creation Wizard
 * 
 * Captures budget amount and period selection
 */

import React from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { BudgetWizardState } from '../../hooks/useBudgetWizard';
import { BoldActionButton } from '../UIComponents';

interface BudgetStep1Props {
  state: BudgetWizardState;
  onUpdateField: <K extends keyof BudgetWizardState>(field: K, value: BudgetWizardState[K]) => void;
  onNext: () => void;
}

const PERIODS: Array<{ value: 'daily' | 'weekly' | 'monthly'; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { value: 'daily', label: 'Daily', icon: 'today' },
  { value: 'weekly', label: 'Weekly', icon: 'calendar' },
  { value: 'monthly', label: 'Monthly', icon: 'calendar-outline' },
];

export function BudgetStep1_AmountAndPeriod({ state, onUpdateField, onNext }: BudgetStep1Props) {
  const { colors, isDark } = useTheme();

  const currencySymbol = state.isHomeCountry ? '₹' : '$';

  return (
    <ScrollView 
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 28, 
          fontWeight: '700', 
          color: colors.textPrimary,
          marginBottom: 8
        }}>
          Set Your Budget
        </Text>
        <Text style={{ 
          fontSize: 16, 
          color: colors.textSecondary,
          lineHeight: 22
        }}>
          How much do you want to budget for this category?
        </Text>
      </View>

      {/* Budget Amount Input */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Budget Amount *
        </Text>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 2,
          borderColor: state.limit ? colors.primary : colors.border,
          paddingHorizontal: 20,
          paddingVertical: 16,
        }}>
          <Text style={{ 
            fontSize: 32, 
            fontWeight: '700', 
            color: colors.textSecondary,
            marginRight: 8
          }}>
            {currencySymbol}
          </Text>
          <TextInput
            value={state.limit}
            onChangeText={(value) => onUpdateField('limit', value)}
            placeholder="0.00"
            placeholderTextColor={colors.textTertiary}
            keyboardType="decimal-pad"
            style={{
              flex: 1,
              fontSize: 32,
              fontWeight: '700',
              color: colors.textPrimary,
              padding: 0,
            }}
            autoFocus
          />
        </View>
      </View>

      {/* Period Selection */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Budget Period *
        </Text>
        <View style={{ 
          flexDirection: 'row', 
          gap: 12,
        }}>
          {PERIODS.map((period) => (
            <Pressable
              key={period.value}
              onPress={() => onUpdateField('period', period.value)}
              style={{
                flex: 1,
                backgroundColor: state.period === period.value ? colors.primary : colors.surface,
                borderRadius: 16,
                padding: 16,
                alignItems: 'center',
                borderWidth: 2,
                borderColor: state.period === period.value ? colors.primary : 'transparent',
              }}
            >
              <Ionicons 
                name={period.icon} 
                size={28} 
                color={state.period === period.value ? '#FFF' : colors.textSecondary} 
              />
              <Text style={{ 
                fontSize: 14, 
                fontWeight: '600', 
                color: state.period === period.value ? '#FFF' : colors.textPrimary,
                marginTop: 8
              }}>
                {period.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Info Card */}
      <View style={{
        backgroundColor: isDark ? colors.surface : colors.primary + '15',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 32,
      }}>
        <Ionicons name="information-circle" size={24} color={colors.primary} style={{ marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ 
            fontSize: 14, 
            fontWeight: '600', 
            color: colors.textPrimary,
            marginBottom: 4
          }}>
            Budget Tracking
          </Text>
          <Text style={{ 
            fontSize: 14, 
            color: colors.textSecondary,
            lineHeight: 20
          }}>
            We'll track your spending against this budget and alert you when you're getting close to your limit.
          </Text>
        </View>
      </View>

      {/* Next Button */}
      <BoldActionButton
        onPress={onNext}
        title="Continue to Category"
        icon="arrow-forward"
        disabled={!state.limit || parseFloat(state.limit) <= 0}
      />
    </ScrollView>
  );
}

