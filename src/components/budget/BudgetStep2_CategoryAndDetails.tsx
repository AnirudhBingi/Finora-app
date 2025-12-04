/**
 * BudgetStep2_CategoryAndDetails - Second step of Budget Creation Wizard
 * 
 * Captures category selection, alert threshold, and notes
 */

import React from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { BudgetWizardState } from '../../hooks/useBudgetWizard';
import { ExpenseCategory } from '../../types';
import { BoldActionButton } from '../UIComponents';

interface BudgetStep2Props {
  state: BudgetWizardState;
  onUpdateField: <K extends keyof BudgetWizardState>(field: K, value: BudgetWizardState[K]) => void;
  onNext: () => void;
  onBack: () => void;
}

const CATEGORIES: Array<{ 
  value: ExpenseCategory; 
  label: string; 
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
}> = [
  { value: 'food', label: 'Food & Dining', icon: 'restaurant', gradient: ['#10B981', '#059669'] },
  { value: 'transportation', label: 'Transportation', icon: 'car', gradient: ['#3B82F6', '#2563EB'] },
  { value: 'entertainment', label: 'Entertainment', icon: 'game-controller', gradient: ['#8B5CF6', '#7C3AED'] },
  { value: 'utilities', label: 'Utilities', icon: 'flash', gradient: ['#F59E0B', '#D97706'] },
  { value: 'shopping', label: 'Shopping', icon: 'bag', gradient: ['#EF4444', '#DC2626'] },
  { value: 'healthcare', label: 'Healthcare', icon: 'medical', gradient: ['#06B6D4', '#0891B2'] },
  { value: 'education', label: 'Education', icon: 'school', gradient: ['#EC4899', '#DB2777'] },
  { value: 'housing', label: 'Housing', icon: 'home', gradient: ['#14B8A6', '#0D9488'] },
  { value: 'other', label: 'Other', icon: 'ellipsis-horizontal', gradient: ['#6B7280', '#4B5563'] },
];

export function BudgetStep2_CategoryAndDetails({ state, onUpdateField, onNext, onBack }: BudgetStep2Props) {
  const { colors, isDark } = useTheme();

  const alertThresholdValue = parseInt(state.alertThreshold) || 80;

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
          Choose Category
        </Text>
        <Text style={{ 
          fontSize: 16, 
          color: colors.textSecondary,
          lineHeight: 22
        }}>
          Select the category for this budget
        </Text>
      </View>

      {/* Category Grid */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Budget Category *
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {CATEGORIES.map((category) => (
            <Pressable
              key={category.value}
              onPress={() => onUpdateField('category', category.value)}
              style={{ width: '47%' }}
            >
              {state.category === category.value ? (
                <LinearGradient
                  colors={category.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    borderRadius: 16,
                    padding: 16,
                    alignItems: 'center',
                    minHeight: 100,
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={category.icon} size={32} color="#FFF" />
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '600', 
                    color: '#FFF',
                    marginTop: 8,
                    textAlign: 'center'
                  }}>
                    {category.label}
                  </Text>
                </LinearGradient>
              ) : (
                <View style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  padding: 16,
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: 'transparent',
                  minHeight: 100,
                  justifyContent: 'center',
                }}>
                  <Ionicons name={category.icon} size={32} color={colors.textSecondary} />
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '600', 
                    color: colors.textPrimary,
                    marginTop: 8,
                    textAlign: 'center'
                  }}>
                    {category.label}
                  </Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      {/* Alert Threshold */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 8
        }}>
          Alert Threshold
        </Text>
        <Text style={{ 
          fontSize: 13, 
          color: colors.textTertiary,
          marginBottom: 16
        }}>
          Get notified when spending reaches this percentage
        </Text>
        
        <View style={{ 
          backgroundColor: colors.surface, 
          borderRadius: 16, 
          padding: 20 
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
              Alert at {alertThresholdValue}%
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.primary }}>
              {state.limit ? `${(parseFloat(state.limit) * alertThresholdValue / 100).toFixed(2)}` : '0.00'} {state.isHomeCountry ? '₹' : '$'}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[50, 70, 80, 90, 100].map((value) => (
              <Pressable
                key={value}
                onPress={() => onUpdateField('alertThreshold', value.toString())}
                style={{
                  flex: 1,
                  backgroundColor: alertThresholdValue === value ? colors.primary : colors.background,
                  borderRadius: 12,
                  paddingVertical: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{ 
                  fontSize: 14, 
                  fontWeight: '600', 
                  color: alertThresholdValue === value ? '#FFF' : colors.textPrimary
                }}>
                  {value}%
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {/* Notes (Optional) */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Notes (Optional)
        </Text>
        <TextInput
          value={state.notes}
          onChangeText={(value) => onUpdateField('notes', value)}
          placeholder="Add any additional notes about this budget..."
          placeholderTextColor={colors.textTertiary}
          multiline
          numberOfLines={4}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 16,
            fontSize: 15,
            color: colors.textPrimary,
            minHeight: 100,
            textAlignVertical: 'top',
          }}
        />
      </View>

      {/* Action Buttons */}
      <View style={{ gap: 12 }}>
        <BoldActionButton
          onPress={onNext}
          title="Review Budget"
          icon="checkmark-circle"
          disabled={!state.category}
        />
        <Pressable
          onPress={onBack}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
            Back
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

