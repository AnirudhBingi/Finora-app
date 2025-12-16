/**
 * BudgetStep3_ReviewAndConfirm - Third step of Budget Creation Wizard
 * 
 * Shows budget summary and confirmation
 */

import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { BudgetWizardState } from '../../hooks/useBudgetWizard';
import { BoldActionButton } from '../UIComponents';

interface BudgetStep3Props {
  state: BudgetWizardState;
  onCreate: () => void;
  onBack: () => void;
  onEditStep: (step: 1 | 2) => void;
  isSaving: boolean;
}

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  food: 'restaurant',
  transportation: 'car',
  entertainment: 'game-controller',
  utilities: 'flash',
  shopping: 'bag',
  healthcare: 'medical',
  education: 'school',
  housing: 'home',
  other: 'ellipsis-horizontal',
};

const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food & Dining',
  transportation: 'Transportation',
  entertainment: 'Entertainment',
  utilities: 'Utilities',
  shopping: 'Shopping',
  healthcare: 'Healthcare',
  education: 'Education',
  housing: 'Housing',
  other: 'Other',
};

export function BudgetStep3_ReviewAndConfirm({ state, onCreate, onBack, onEditStep, isSaving }: BudgetStep3Props) {
  const { colors, isDark } = useTheme();

  const currencySymbol = state.isHomeCountry ? '₹' : '$';
  const limitAmount = parseFloat(state.limit);
  const alertThreshold = parseInt(state.alertThreshold);
  const alertAmount = (limitAmount * alertThreshold) / 100;

  const periodLabel = state.period === 'daily' ? 'Day' : state.period === 'weekly' ? 'Week' : 'Month';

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
          Review Budget
        </Text>
        <Text style={{ 
          fontSize: 16, 
          color: colors.textSecondary,
          lineHeight: 22
        }}>
          Please review your budget details before creating
        </Text>
      </View>

      {/* Budget Summary Card */}
      <LinearGradient
        colors={[colors.primary, colors.primary + 'DD']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 24,
          padding: 24,
          marginBottom: 24,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 16,
          }}>
            <Ionicons 
              name={CATEGORY_ICONS[state.category] || 'ellipsis-horizontal'} 
              size={28} 
              color="#FFF" 
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#FFF', marginBottom: 4 }}>
              {CATEGORY_LABELS[state.category] || 'Budget'}
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' }}>
              {periodLabel}ly Budget
            </Text>
          </View>
        </View>

        <View style={{ 
          borderTopWidth: 1, 
          borderTopColor: 'rgba(255, 255, 255, 0.2)',
          paddingTop: 16,
        }}>
          <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginBottom: 4 }}>
            Budget Limit
          </Text>
          <Text style={{ fontSize: 36, fontWeight: '800', color: '#FFF' }}>
            {currencySymbol}{limitAmount.toFixed(2)}
          </Text>
        </View>
      </LinearGradient>

      {/* Details Section */}
      <View style={{ gap: 12, marginBottom: 24 }}>
        {/* Amount & Period */}
        <View style={{ 
          backgroundColor: colors.surface, 
          borderRadius: 16, 
          padding: 20,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
              Amount & Period
            </Text>
            <Pressable onPress={() => onEditStep(1)}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                Edit
              </Text>
            </Pressable>
          </View>

          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>Limit</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {currencySymbol}{limitAmount.toFixed(2)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>Period</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {periodLabel}ly
              </Text>
            </View>
          </View>
        </View>

        {/* Category & Alerts */}
        <View style={{ 
          backgroundColor: colors.surface, 
          borderRadius: 16, 
          padding: 20,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
              Category & Alerts
            </Text>
            <Pressable onPress={() => onEditStep(2)}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                Edit
              </Text>
            </Pressable>
          </View>

          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>Category</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {CATEGORY_LABELS[state.category]}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>Alert Threshold</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {alertThreshold}% ({currencySymbol}{alertAmount.toFixed(2)})
              </Text>
            </View>
            {state.notes && (
              <View>
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 4 }}>Notes</Text>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textPrimary }}>
                  {state.notes}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Info Card */}
      <View style={{
        backgroundColor: isDark ? colors.surface : colors.primary + '15',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 24,
      }}>
        <Ionicons name="checkmark-circle" size={24} color={colors.primary} style={{ marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ 
            fontSize: 14, 
            fontWeight: '600', 
            color: colors.textPrimary,
            marginBottom: 4
          }}>
            Ready to Track
          </Text>
          <Text style={{ 
            fontSize: 14, 
            color: colors.textSecondary,
            lineHeight: 20
          }}>
            Your budget will be active immediately and you'll receive alerts when you reach {alertThreshold}% of your limit.
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={{ gap: 12 }}>
        <BoldActionButton
          onPress={onCreate}
          title={isSaving ? "Creating Budget..." : "Create Budget"}
          icon="checkmark-circle"
          disabled={isSaving}
          loading={isSaving}
        />
        <Pressable
          onPress={onBack}
          disabled={isSaving}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: isSaving ? 0.5 : 1,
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

