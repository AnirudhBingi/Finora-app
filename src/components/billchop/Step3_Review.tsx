/**
 * Step 3: Review & Confirm
 * 
 * Final step of billchop wizard - review and optional features
 * - Summary card with all details
 * - Split breakdown by person
 * - Optional: Payment reminder
 * - Optional: Save as template
 * - Create button
 */

import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, ICON_SIZES, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { getCategoryIcon } from '../../utils/iconHelpers';
import { BillchopWizardState } from '../../hooks/useBillchopWizard';
import { BoldActionButton } from '../UIComponents';
import ReminderConfig from '../ReminderConfig';

interface Step3Props {
  state: BillchopWizardState;
  onUpdateField: (field: keyof BillchopWizardState, value: any) => void;
  onCreate: () => void;
  onBack: () => void;
  onEditStep: (step: 1 | 2) => void;
  currentUser: any;
  friends: any[];
  isSaving: boolean;
}

export const Step3_Review: React.FC<Step3Props> = ({
  state,
  onUpdateField,
  onCreate,
  onBack,
  onEditStep,
  currentUser,
  friends,
  isSaving,
}) => {
  const { colors, isDark } = useTheme();

  // Calculate split breakdown
  const totalAmount = parseFloat(state.amount) || 0;
  const splitCount = state.selectedFriends.length;

  const calculateUserAmount = (userId: string): number => {
    switch (state.splitMethod) {
      case 'equal':
        return totalAmount / splitCount;
      case 'percentage':
        const percentage = state.splitPercentages[userId] || (100 / splitCount);
        return (totalAmount * percentage) / 100;
      case 'custom':
        return state.splitAmounts[userId] || (totalAmount / splitCount);
      default:
        return 0;
    }
  };

  const getPersonName = (userId: string): string => {
    if (userId === currentUser?.id) return 'You';
    const person = friends.find(f => f.id === userId);
    return person?.name || 'Unknown';
  };

  const payerName = getPersonName(state.selectedPayer);

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Summary Card */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          ✨ Summary
        </Text>
        <View style={[styles.summaryCard, { backgroundColor: colors.surface }]}>
          {/* Title & Category */}
          <View style={styles.summaryHeader}>
            <View style={[styles.categoryIcon, { backgroundColor: colors.primary + '20' }]}>
              <Ionicons 
                name={getCategoryIcon(state.category)} 
                size={32} 
                color={colors.primary} 
              />
            </View>
            <View style={{ flex: 1, marginLeft: SPACING.md }}>
              <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
                {state.title}
              </Text>
              <Text style={[styles.summaryCategory, { color: colors.textSecondary }]}>
                {state.category.charAt(0).toUpperCase() + state.category.slice(1)}
              </Text>
            </View>
            <Pressable onPress={() => onEditStep(1)}>
              <Ionicons name="create-outline" size={24} color={colors.primary} />
            </Pressable>
          </View>

          {/* Amount */}
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Total Amount
            </Text>
            <Text style={[styles.summaryAmount, { color: colors.textPrimary }]}>
              ${totalAmount.toFixed(2)}
            </Text>
          </View>

          {/* People Count */}
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Splitting With
            </Text>
            <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
              {splitCount} {splitCount === 1 ? 'person' : 'people'}
            </Text>
          </View>

          {/* Who Paid */}
          <View style={[styles.summaryRow, styles.summaryRowLast]}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Paid By
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[styles.summaryValue, { color: colors.textPrimary, marginRight: SPACING.sm }]}>
                {payerName}
              </Text>
              <Pressable onPress={() => onEditStep(2)}>
                <Ionicons name="create-outline" size={20} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          {/* Description (if provided) */}
          {state.description && (
            <View style={[styles.descriptionBox, { backgroundColor: colors.surfaceVariant }]}>
              <Text style={[styles.descriptionText, { color: colors.textSecondary }]}>
                "{state.description}"
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Split Breakdown */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          📊 Split Breakdown
        </Text>
        <View style={[styles.breakdownCard, { backgroundColor: colors.surface }]}>
          {state.selectedFriends.map((userId, index) => {
            const personName = getPersonName(userId);
            const personAmount = calculateUserAmount(userId);
            const isPayer = userId === state.selectedPayer;

            return (
              <View
                key={userId}
                style={[
                  styles.breakdownRow,
                  {
                    borderBottomWidth: index < state.selectedFriends.length - 1 ? 1 : 0,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <View style={[
                    styles.personAvatar,
                    { backgroundColor: isPayer ? colors.primary : colors.surfaceVariant }
                  ]}>
                    <Text style={[
                      styles.personInitial,
                      { color: isPayer ? 'white' : colors.textSecondary }
                    ]}>
                      {personName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.personName, { color: colors.textPrimary }]}>
                      {personName}
                    </Text>
                    {isPayer && (
                      <Text style={[styles.payerBadge, { color: colors.success }]}>
                        ● Paid full amount
                      </Text>
                    )}
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.personAmount, { color: colors.textPrimary }]}>
                    ${personAmount.toFixed(2)}
                  </Text>
                  {!isPayer && (
                    <Text style={[styles.owesLabel, { color: colors.error }]}>
                      owes
                    </Text>
                  )}
                </View>
              </View>
            );
          })}

          {/* Summary Footer */}
          <View style={[styles.summaryFooter, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>
              {payerName} paid ${totalAmount.toFixed(2)} •{' '}
              {splitCount > 1 ? `≈ $${(totalAmount / splitCount).toFixed(2)} each` : 'Full amount'}
            </Text>
          </View>
        </View>
      </View>

      {/* Optional: Payment Reminder */}
      <View style={styles.section}>
        <View style={styles.optionalHeader}>
          <Text style={[styles.optionalLabel, { color: colors.textPrimary }]}>
            ⏰ Payment Reminder
          </Text>
          <Text style={[styles.optionalTag, { color: colors.textTertiary }]}>
            Optional
          </Text>
        </View>
        
        <ReminderConfig
          enabled={state.enableReminder}
          onToggle={(enabled) => onUpdateField('enableReminder', enabled)}
          date={state.reminderDate}
          onDateChange={(date) => onUpdateField('reminderDate', date)}
          amount={totalAmount}
          currency="USD"
        />
      </View>

      {/* Optional: Save as Template */}
      <View style={styles.section}>
        <View style={[styles.saveTemplateCard, { 
          backgroundColor: state.saveAsTemplate ? colors.primary + '15' : colors.surface,
          borderColor: state.saveAsTemplate ? colors.primary : colors.border,
        }]}>
          <View style={styles.saveTemplateHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.saveTemplateTitle, { color: colors.textPrimary }]}>
                💾 Save as Template
              </Text>
              <Text style={[styles.saveTemplateDesc, { color: colors.textSecondary }]}>
                Reuse this configuration later
              </Text>
            </View>
            <Switch
              value={state.saveAsTemplate}
              onValueChange={(value) => onUpdateField('saveAsTemplate', value)}
              trackColor={{ false: colors.surfaceVariant, true: colors.primary + '80' }}
              thumbColor={state.saveAsTemplate ? colors.primary : colors.textTertiary}
            />
          </View>
          
          {state.saveAsTemplate && (
            <Text style={[styles.templateHint, { color: colors.textSecondary }]}>
              Template will be saved as "{state.title}"
            </Text>
          )}
        </View>
      </View>

      {/* Navigation Buttons */}
      <View style={styles.section}>
        <View style={styles.buttonRow}>
          <View style={{ flex: 1, marginRight: SPACING.sm }}>
            <BoldActionButton
              title="← Back"
              variant="secondary"
              size="large"
              onPress={onBack}
            />
          </View>
          <View style={{ flex: 2, marginLeft: SPACING.sm }}>
            <BoldActionButton
              title={isSaving ? "Creating..." : "Create Billchop 🎉"}
              icon={isSaving ? undefined : "checkmark-circle"}
              variant="primary"
              size="large"
              onPress={onCreate}
              disabled={isSaving}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.xl,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  label: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  summaryCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    marginBottom: 4,
  },
  summaryCategory: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  summaryRowLast: {
    borderBottomWidth: 0,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
  },
  summaryAmount: {
    fontSize: FONT_SIZES['2xl'],
    fontWeight: '800',
  },
  summaryValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  descriptionBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  descriptionText: {
    fontSize: FONT_SIZES.sm,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  breakdownCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  personAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  personInitial: {
    fontSize: 16,
    fontWeight: '700',
  },
  personName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  payerBadge: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    marginTop: 2,
  },
  personAmount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
  },
  owesLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    marginTop: 2,
  },
  summaryFooter: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  footerText: {
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
    fontWeight: '500',
  },
  optionalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  optionalLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  optionalTag: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: RADIUS.sm,
  },
  saveTemplateCard: {
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
    borderWidth: 2,
  },
  saveTemplateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  saveTemplateTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: 4,
  },
  saveTemplateDesc: {
    fontSize: FONT_SIZES.sm,
  },
  templateHint: {
    fontSize: FONT_SIZES.xs,
    marginTop: SPACING.md,
    fontStyle: 'italic',
  },
  buttonRow: {
    flexDirection: 'row',
  },
});

