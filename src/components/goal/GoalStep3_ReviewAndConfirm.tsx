/**
 * GoalStep3_ReviewAndConfirm - Third step of Goal Creation Wizard
 * 
 * Shows goal summary and confirmation
 */

import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { GoalWizardState } from '../../hooks/useGoalWizard';
import { BoldActionButton } from '../UIComponents';

interface GoalStep3Props {
  state: GoalWizardState;
  onCreate: () => void;
  onBack: () => void;
  onEditStep: (step: 1 | 2) => void;
  isSaving: boolean;
}

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  savings: 'shield-checkmark',
  travel: 'airplane',
  technology: 'laptop',
  celebration: 'gift',
  house: 'home',
  car: 'car',
  education: 'school',
  investment: 'trending-up',
  other: 'ellipsis-horizontal',
};

const CATEGORY_LABELS: Record<string, string> = {
  savings: 'Emergency Fund',
  travel: 'Travel',
  technology: 'Technology',
  celebration: 'Celebration',
  house: 'Home',
  car: 'Vehicle',
  education: 'Education',
  investment: 'Investment',
  other: 'Other',
};

const PRIORITY_CONFIG: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  low: { label: 'Low Priority', icon: 'remove-circle', color: '#6B7280' },
  medium: { label: 'Medium Priority', icon: 'alert-circle', color: '#F59E0B' },
  high: { label: 'High Priority', icon: 'warning', color: '#EF4444' },
};

export function GoalStep3_ReviewAndConfirm({ state, onCreate, onBack, onEditStep, isSaving }: GoalStep3Props) {
  const { colors, isDark } = useTheme();

  const currencySymbol = state.isHomeCountry ? '₹' : '$';
  const targetAmount = parseFloat(state.targetAmount);
  const targetMonths = parseInt(state.targetMonths);
  const monthlyAmount = targetAmount / targetMonths;
  
  const priorityConfig = PRIORITY_CONFIG[state.priority];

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
          Review Goal
        </Text>
        <Text style={{ 
          fontSize: 16, 
          color: colors.textSecondary,
          lineHeight: 22
        }}>
          Please review your goal details before creating
        </Text>
      </View>

      {/* Goal Summary Card */}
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
              name={CATEGORY_ICONS[state.category] || 'flag'} 
              size={28} 
              color="#FFF" 
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#FFF', marginBottom: 4 }}>
              {state.title}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name={priorityConfig.icon} size={16} color="rgba(255, 255, 255, 0.9)" />
              <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', marginLeft: 6 }}>
                {priorityConfig.label}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ 
          borderTopWidth: 1, 
          borderTopColor: 'rgba(255, 255, 255, 0.2)',
          paddingTop: 16,
        }}>
          <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginBottom: 4 }}>
            Target Amount
          </Text>
          <Text style={{ fontSize: 36, fontWeight: '800', color: '#FFF', marginBottom: 12 }}>
            {currencySymbol}{targetAmount.toFixed(2)}
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' }}>
              Save monthly
            </Text>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#FFF' }}>
              {currencySymbol}{monthlyAmount.toFixed(2)}
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* Details Section */}
      <View style={{ gap: 12, marginBottom: 24 }}>
        {/* Amount & Timeline */}
        <View style={{ 
          backgroundColor: colors.surface, 
          borderRadius: 16, 
          padding: 20,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
              Amount & Timeline
            </Text>
            <Pressable onPress={() => onEditStep(1)}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                Edit
              </Text>
            </Pressable>
          </View>

          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>Target</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {currencySymbol}{targetAmount.toFixed(2)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>Timeline</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {targetMonths} months
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>Monthly Savings</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                {currencySymbol}{monthlyAmount.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        {/* Category & Priority */}
        <View style={{ 
          backgroundColor: colors.surface, 
          borderRadius: 16, 
          padding: 20,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
              Category & Priority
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
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>Priority</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name={priorityConfig.icon} size={16} color={priorityConfig.color} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                  {priorityConfig.label}
                </Text>
              </View>
            </View>
            {state.description && (
              <View>
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 4 }}>Description</Text>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textPrimary }}>
                  {state.description}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Target Date Calculation */}
      <View style={{
        backgroundColor: isDark ? colors.surface : colors.primary + '15',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 24,
      }}>
        <Ionicons name="calendar" size={24} color={colors.primary} style={{ marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ 
            fontSize: 14, 
            fontWeight: '600', 
            color: colors.textPrimary,
            marginBottom: 4
          }}>
            Target Date
          </Text>
          <Text style={{ 
            fontSize: 14, 
            color: colors.textSecondary,
            lineHeight: 20
          }}>
            If you save {currencySymbol}{monthlyAmount.toFixed(2)} per month, you'll reach your goal in {targetMonths} months!
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={{ gap: 12 }}>
        <BoldActionButton
          onPress={onCreate}
          title={isSaving ? "Creating Goal..." : "Create Goal"}
          icon="flag"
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

