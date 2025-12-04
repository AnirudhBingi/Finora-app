/**
 * GoalStep1_AmountAndTimeline - First step of Goal Creation Wizard
 * 
 * Captures goal title, target amount, and timeline
 */

import React from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { GoalWizardState } from '../../hooks/useGoalWizard';
import { BoldActionButton } from '../UIComponents';

interface GoalStep1Props {
  state: GoalWizardState;
  onUpdateField: <K extends keyof GoalWizardState>(field: K, value: GoalWizardState[K]) => void;
  onNext: () => void;
}

const TIMELINE_OPTIONS = [3, 6, 9, 12, 18, 24];

export function GoalStep1_AmountAndTimeline({ state, onUpdateField, onNext }: GoalStep1Props) {
  const { colors, isDark } = useTheme();

  const currencySymbol = state.isHomeCountry ? '₹' : '$';
  const selectedMonths = parseInt(state.targetMonths) || 12;
  const targetAmount = parseFloat(state.targetAmount) || 0;
  const monthlyAmount = targetAmount / selectedMonths;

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
          Create Your Goal
        </Text>
        <Text style={{ 
          fontSize: 16, 
          color: colors.textSecondary,
          lineHeight: 22
        }}>
          Set a financial goal and track your progress
        </Text>
      </View>

      {/* Goal Title */}
      <View style={{ marginBottom: 24 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Goal Title *
        </Text>
        <TextInput
          value={state.title}
          onChangeText={(value) => onUpdateField('title', value)}
          placeholder="e.g., Emergency Fund, New Laptop, Vacation"
          placeholderTextColor={colors.textTertiary}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 16,
            fontSize: 16,
            fontWeight: '600',
            color: colors.textPrimary,
            borderWidth: 2,
            borderColor: state.title ? colors.primary : 'transparent',
          }}
          autoFocus
        />
      </View>

      {/* Target Amount */}
      <View style={{ marginBottom: 24 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Target Amount *
        </Text>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 2,
          borderColor: state.targetAmount ? colors.primary : colors.border,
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
            value={state.targetAmount}
            onChangeText={(value) => onUpdateField('targetAmount', value)}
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
          />
        </View>
      </View>

      {/* Timeline Selection */}
      <View style={{ marginBottom: 24 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Timeline (Months) *
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingRight: 10 }}
        >
          {TIMELINE_OPTIONS.map((months) => {
            const isSelected = selectedMonths === months;
            return (
              <Pressable
                key={months}
                onPress={() => onUpdateField('targetMonths', months.toString())}
                style={{
                  width: 92,
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderRadius: 16,
                  paddingVertical: 16,
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: isSelected ? colors.primary : 'transparent',
                  shadowColor: isSelected ? colors.primary : 'transparent',
                  shadowOpacity: isSelected ? 0.16 : 0,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 6 },
                }}
              >
                <Text style={{ 
                  fontSize: 24, 
                  fontWeight: '700', 
                  color: isSelected ? '#FFF' : colors.textPrimary,
                  marginBottom: 4
                }}>
                  {months}
                </Text>
                <Text style={{ 
                  fontSize: 12, 
                  fontWeight: '600', 
                  color: isSelected ? 'rgba(255,255,255,0.8)' : colors.textSecondary,
                }}>
                  months
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        
        {/* Custom Timeline Input */}
        <View style={{ marginTop: 12 }}>
          <Text style={{ 
            fontSize: 13, 
            color: colors.textTertiary,
            marginBottom: 8,
            textAlign: 'center'
          }}>
            Or enter custom timeline
          </Text>
          <TextInput
            value={state.targetMonths}
            onChangeText={(value) => onUpdateField('targetMonths', value)}
            placeholder="12"
            placeholderTextColor={colors.textTertiary}
            keyboardType="number-pad"
            style={{
              backgroundColor: colors.surface,
              borderRadius: 12,
              padding: 12,
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              textAlign: 'center',
            }}
          />
        </View>
      </View>

      {/* Monthly Savings Calculation */}
      {targetAmount > 0 && selectedMonths > 0 && (
        <View style={{
          backgroundColor: isDark ? colors.surface : colors.primary + '15',
          borderRadius: 16,
          padding: 16,
          marginBottom: 32,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Ionicons name="trending-up" size={24} color={colors.primary} style={{ marginRight: 12 }} />
            <Text style={{ 
              fontSize: 14, 
              fontWeight: '600', 
              color: colors.textPrimary,
            }}>
              Monthly Savings Needed
            </Text>
          </View>
          <Text style={{ 
            fontSize: 28, 
            fontWeight: '800', 
            color: colors.primary,
            marginLeft: 36
          }}>
            {currencySymbol}{monthlyAmount.toFixed(2)}/month
          </Text>
          <Text style={{ 
            fontSize: 13, 
            color: colors.textSecondary,
            marginTop: 4,
            marginLeft: 36
          }}>
            To reach {currencySymbol}{targetAmount.toFixed(2)} in {selectedMonths} months
          </Text>
        </View>
      )}

      {/* Next Button */}
      <BoldActionButton
        onPress={onNext}
        title="Continue to Details"
        icon="arrow-forward"
        disabled={!state.title.trim() || !state.targetAmount || parseFloat(state.targetAmount) <= 0 || !state.targetMonths || parseInt(state.targetMonths) <= 0}
      />
    </ScrollView>
  );
}

