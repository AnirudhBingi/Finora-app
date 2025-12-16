/**
 * Step 3: Review & Confirm
 * 
 * Final step of personal finance wizard - review and optional features
 * - Summary card with all transaction details
 * - Recurring pattern display (if applicable)
 * - Optional: Attach receipt/photo
 * - Create/Update button
 */

import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Image, Alert, TextInput, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { PersonalFinanceWizardState } from '../../hooks/usePersonalFinanceWizard';
import { BoldActionButton } from '../UIComponents';
import ReminderConfig from '../ReminderConfig';
import { 
  safePickImageFromLibrary, 
  requestMediaLibraryPermissions,
  validateImageUri 
} from "../../utils/imageUtils";

// Category icons mapping
const getCategoryIcon = (category: string): string => {
  const iconMap: Record<string, string> = {
    food: '🍽️',
    transportation: '🚗',
    shopping: '🛒',
    entertainment: '🎬',
    healthcare: '🏥',
    education: '📚',
    utilities: '💡',
    groceries: '🥬',
    rent: '🏠',
    subscriptions: '📱',
    coffee: '☕',
    gifts: '🎁',
    travel: '✈️',
    personal_care: '💄',
    fitness: '💪',
    salary: '💼',
    freelance: '💻',
    part_time: '⏰',
    family_support: '👨‍👩‍👧',
    scholarship: '🎓',
    investment: '📈',
    bonus: '🎯',
    refund: '💰',
    side_hustle: '🚀',
    rental_income: '🏘️',
    online_sales: '🛍️',
    tutoring: '📝',
    gig_work: '🚗',
    other: '📦',
  };
  return iconMap[category] || '📦';
};

// Format category name
const formatCategoryName = (category: string): string => {
  return category
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

interface PFStep3Props {
  state: PersonalFinanceWizardState;
  onUpdateField: (field: keyof PersonalFinanceWizardState, value: any) => void;
  onCreate: () => void;
  onBack: () => void;
  onEditStep: (step: 1 | 2) => void;
  isSaving: boolean;
  isEditing?: boolean;
}

export const PFStep3_ReviewAndConfirm: React.FC<PFStep3Props> = ({
  state,
  onUpdateField,
  onCreate,
  onBack,
  onEditStep,
  isSaving,
  isEditing = false,
}) => {
  const { colors, isDark } = useTheme();

  const isExpense = state.transactionType === 'expense';
  const amount = parseFloat(state.amount) || 0;
  const currencySymbol = state.currency === 'USD' ? '$' : '₹';
  const nextRunDate = React.useMemo(() => {
    if (!state.isRecurring) return null;
    const base = state.transactionDate instanceof Date ? new Date(state.transactionDate) : new Date();
    const next = new Date(base);
    const safeInterval = Math.max(1, state.recurringInterval || 1);
    switch (state.recurringFrequency) {
      case 'daily':
        next.setDate(next.getDate() + safeInterval);
        break;
      case 'weekly':
        next.setDate(next.getDate() + safeInterval * 7);
        break;
      case 'yearly':
        next.setFullYear(next.getFullYear() + safeInterval);
        break;
      case 'monthly':
      default:
        next.setMonth(next.getMonth() + safeInterval);
        break;
    }
    if (state.recurringEndDate && next > state.recurringEndDate) {
      return state.recurringEndDate;
    }
    return next;
  }, [state]);

  const handlePhotoCapture = async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library.');
        return;
      }

      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ['images'],
        // No forced editing or aspect ratio - use original photo like social media apps
      });

      if (imageUri && validateImageUri(imageUri)) {
        onUpdateField('selectedPhoto', imageUri);
      } else {
        Alert.alert('Error', 'Failed to select image. Please try again.');
      }
    } catch (error) {
      console.error('Error selecting photo:', error);
    }
  };

  const removePhoto = () => {
    onUpdateField('selectedPhoto', null);
  };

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
        <View style={[styles.summaryCard, { 
          backgroundColor: colors.surface,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3,
        }]}>
          {/* Header with Category Icon */}
          <View style={styles.summaryHeader}>
            <View style={[styles.categoryIconContainer, { 
              backgroundColor: isExpense ? '#EF4444' + '20' : '#10B981' + '20',
            }]}>
              <Text style={styles.categoryIcon}>{getCategoryIcon(state.category as string)}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: SPACING.md }}>
              <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
                {state.title}
              </Text>
              <Text style={[styles.summaryCategory, { 
                color: isExpense ? '#EF4444' : '#10B981',
              }]}>
                {isExpense ? '💸 Expense' : '💰 Income'} • {formatCategoryName(state.category as string)}
              </Text>
            </View>
            <Pressable onPress={() => onEditStep(1)}>
              <Ionicons name="create-outline" size={24} color={colors.primary} />
            </Pressable>
          </View>

          {/* Amount */}
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Amount
            </Text>
            <Text style={[styles.summaryAmount, { 
              color: isExpense ? '#EF4444' : '#10B981',
            }]}>
              {currencySymbol}{amount.toFixed(2)}
            </Text>
          </View>

          {/* Date */}
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Date
            </Text>
            <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
              {state.transactionDate.toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              })}
            </Text>
          </View>

          {/* Recurring Pattern */}
          {state.isRecurring && (
            <>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Recurring
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="repeat" size={16} color={colors.primary} style={{ marginRight: 4 }} />
                  <Text style={[styles.summaryValue, { color: colors.textPrimary, marginRight: SPACING.sm }]}>
                    Every {state.recurringInterval > 1 ? `${state.recurringInterval} ` : ''}
                    {state.recurringFrequency}
                  </Text>
                  <Pressable onPress={() => onEditStep(2)}>
                    <Ionicons name="create-outline" size={20} color={colors.primary} />
                  </Pressable>
                </View>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Status
                </Text>
                <Text style={[styles.summaryValue, { color: colors.textPrimary, textTransform: 'capitalize' }]}>
                  {state.recurringStatus}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryRowLast]}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                  Next run
                </Text>
                <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                  {nextRunDate ? nextRunDate.toLocaleDateString() : 'Pending schedule'}
                </Text>
              </View>
            </>
          )}

          {/* Description (if provided) */}
          {state.description && (
            <View style={[styles.descriptionBox, { backgroundColor: colors.surfaceVariant }]}>
              <Text style={[styles.descriptionLabel, { color: colors.textSecondary }]}>
                Notes:
              </Text>
              <Text style={[styles.descriptionText, { color: colors.textPrimary }]}>
                "{state.description}"
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Optional: Attach Receipt/Photo */}
      <View style={styles.section}>
        <View style={styles.optionalHeader}>
          <Text style={[styles.optionalLabel, { color: colors.textPrimary }]}>
            📸 Attach Receipt
          </Text>
          <Text style={[styles.optionalTag, { color: colors.textTertiary }]}>
            Optional
          </Text>
        </View>
        
        {state.selectedPhoto ? (
          <View style={[styles.photoPreview, { backgroundColor: colors.surface }]}>
            <Image 
              source={{ uri: state.selectedPhoto }} 
              style={styles.photoImage}
              resizeMode="cover"
            />
            <Pressable 
              onPress={removePhoto}
              style={[styles.removePhotoButton, { backgroundColor: colors.error }]}
            >
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={handlePhotoCapture}
            style={[
              styles.photoButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="camera" size={32} color={colors.textSecondary} />
            <Text style={[styles.photoButtonText, { color: colors.textSecondary }]}>
              Take or select photo
            </Text>
          </Pressable>
        )}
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
          amount={amount}
          currency={state.currency}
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
                Reuse this {isExpense ? 'expense' : 'income'} configuration later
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
            <View style={{ marginTop: SPACING.md }}>
              <Text style={[styles.templateNameLabel, { color: colors.textSecondary }]}>
                Template Name:
              </Text>
              <TextInput
                value={state.templateName || state.title}
                onChangeText={(text) => onUpdateField('templateName', text)}
                placeholder={state.title || 'Enter template name...'}
                placeholderTextColor={colors.textTertiary}
                style={[
                  styles.templateNameInput,
                  {
                    backgroundColor: colors.surfaceVariant,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>
          )}
        </View>
      </View>

      {/* Info Card */}
      <View style={[styles.infoCard, { 
        backgroundColor: colors.primary + '10',
        borderColor: colors.primary,
      }]}>
        <Ionicons name="information-circle" size={24} color={colors.primary} />
        <Text style={[styles.infoText, { color: colors.textPrimary }]}>
          {isExpense 
            ? 'This expense will be tracked in your personal finance dashboard.'
            : 'This income will be added to your earnings overview.'}
        </Text>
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
              disabled={isSaving}
            />
          </View>
          <View style={{ flex: 2, marginLeft: SPACING.sm }}>
            <BoldActionButton
              title={isSaving ? "Saving..." : (isEditing ? "Update" : `Add ${isExpense ? 'Expense' : 'Income'} 🎉`)}
              icon={isSaving ? undefined : "checkmark-circle"}
              variant="primary"
              size="large"
              onPress={onCreate}
              disabled={isSaving}
              loading={isSaving}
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
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  categoryIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIcon: {
    fontSize: 28,
  },
  summaryTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    marginBottom: 4,
  },
  summaryCategory: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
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
  descriptionLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginBottom: 4,
  },
  descriptionText: {
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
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
  photoButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  photoButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    marginTop: SPACING.sm,
  },
  photoPreview: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  photoImage: {
    width: '100%',
    height: 200,
  },
  removePhotoButton: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: SPACING.xl,
  },
  infoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    marginLeft: SPACING.md,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
  },
  saveTemplateCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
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
  templateNameLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  templateNameInput: {
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    borderWidth: 1,
  },
});

