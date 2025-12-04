/**
 * Step 2: Category & Details
 * 
 * Second step of personal finance wizard - category selection and additional details
 * - Auto-detected category (with option to change)
 * - Description (optional)
 * - Recurring transaction settings
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { PersonalFinanceWizardState } from '../../hooks/usePersonalFinanceWizard';
import { BoldActionButton } from '../UIComponents';
import { ExpenseCategory, IncomeCategory } from '../../types';

// Category definitions
const EXPENSE_CATEGORIES = [
  { id: 'food', name: 'Food & Dining', icon: '🍽️', keywords: ['restaurant', 'meal', 'lunch', 'dinner', 'food'] },
  { id: 'transportation', name: 'Transportation', icon: '🚗', keywords: ['uber', 'taxi', 'gas', 'fuel', 'parking'] },
  { id: 'shopping', name: 'Shopping', icon: '🛒', keywords: ['amazon', 'store', 'clothes', 'buy', 'purchase'] },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬', keywords: ['movie', 'concert', 'game', 'netflix', 'spotify'] },
  { id: 'healthcare', name: 'Healthcare', icon: '🏥', keywords: ['doctor', 'pharmacy', 'medicine', 'hospital'] },
  { id: 'education', name: 'Education', icon: '📚', keywords: ['book', 'course', 'school', 'tuition'] },
  { id: 'utilities', name: 'Utilities', icon: '💡', keywords: ['electric', 'water', 'internet', 'phone'] },
  { id: 'groceries', name: 'Groceries', icon: '🥬', keywords: ['grocery', 'supermarket', 'walmart', 'vegetables'] },
  { id: 'rent', name: 'Rent & Housing', icon: '🏠', keywords: ['rent', 'mortgage', 'apartment', 'house'] },
  { id: 'subscriptions', name: 'Subscriptions', icon: '📱', keywords: ['netflix', 'spotify', 'gym', 'membership'] },
  { id: 'coffee', name: 'Coffee & Drinks', icon: '☕', keywords: ['coffee', 'starbucks', 'drink', 'beverage'] },
  { id: 'gifts', name: 'Gifts', icon: '🎁', keywords: ['gift', 'birthday', 'anniversary', 'present'] },
  { id: 'travel', name: 'Travel', icon: '✈️', keywords: ['flight', 'hotel', 'vacation', 'trip'] },
  { id: 'personal_care', name: 'Personal Care', icon: '💄', keywords: ['haircut', 'spa', 'beauty', 'cosmetics'] },
  { id: 'fitness', name: 'Fitness & Sports', icon: '💪', keywords: ['gym', 'workout', 'sports', 'fitness'] },
  { id: 'other', name: 'Other', icon: '📦', keywords: [] },
];

const INCOME_CATEGORIES = [
  { id: 'salary', name: 'Salary', icon: '💼', keywords: ['salary', 'paycheck', 'work', 'job'] },
  { id: 'freelance', name: 'Freelance', icon: '💻', keywords: ['freelance', 'contract', 'project', 'gig'] },
  { id: 'part_time', name: 'Part-time', icon: '⏰', keywords: ['part-time', 'hourly', 'weekend'] },
  { id: 'family_support', name: 'Family Support', icon: '👨‍👩‍👧', keywords: ['family', 'parents', 'support', 'allowance'] },
  { id: 'scholarship', name: 'Scholarship', icon: '🎓', keywords: ['scholarship', 'grant', 'award', 'financial aid'] },
  { id: 'investment', name: 'Investment', icon: '📈', keywords: ['investment', 'dividend', 'stock', 'crypto'] },
  { id: 'bonus', name: 'Bonus', icon: '🎯', keywords: ['bonus', 'commission', 'incentive', 'reward'] },
  { id: 'refund', name: 'Refund', icon: '💰', keywords: ['refund', 'return', 'cashback', 'rebate'] },
  { id: 'side_hustle', name: 'Side Hustle', icon: '🚀', keywords: ['side hustle', 'extra', 'additional', 'supplemental'] },
  { id: 'rental_income', name: 'Rental Income', icon: '🏘️', keywords: ['rental', 'property', 'real estate', 'lease'] },
  { id: 'online_sales', name: 'Online Sales', icon: '🛍️', keywords: ['ebay', 'amazon', 'etsy', 'online'] },
  { id: 'tutoring', name: 'Tutoring', icon: '📝', keywords: ['tutoring', 'teaching', 'mentoring', 'education'] },
  { id: 'gig_work', name: 'Gig Work', icon: '🚗', keywords: ['uber', 'lyft', 'doordash', 'delivery'] },
  { id: 'other', name: 'Other', icon: '💰', keywords: [] },
];

// Auto-detect category from title
const detectCategory = (text: string, isExpense: boolean): string => {
  if (!text || typeof text !== 'string') return isExpense ? 'other' : 'salary';
  const lowerText = text.toLowerCase();
  const categories = isExpense ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  for (const cat of categories) {
    if (cat.keywords.some(keyword => lowerText.includes(keyword.toLowerCase()))) {
      return cat.id;
    }
  }
  
  return isExpense ? 'other' : 'salary';
};

interface PFStep2Props {
  state: PersonalFinanceWizardState;
  onUpdateField: (field: keyof PersonalFinanceWizardState, value: any) => void;
  onNext: () => void;
  onBack: () => void;
}

export const PFStep2_CategoryAndDetails: React.FC<PFStep2Props> = ({
  state,
  onUpdateField,
  onNext,
  onBack,
}) => {
  const { colors, isDark } = useTheme();
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [autoDetectedCategory, setAutoDetectedCategory] = useState<string | null>(null);

  const isExpense = state.transactionType === 'expense';
  const categories = isExpense ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  // Auto-detect category when component mounts or title changes
  useEffect(() => {
    if (state.title) {
      const detected = detectCategory(state.title, isExpense);
      setAutoDetectedCategory(detected);
      // Only auto-set if user hasn't manually selected a category
      if (!state.category || state.category === (isExpense ? 'food' : 'salary')) {
        onUpdateField('category', detected);
      }
    }
  }, [state.title]);

  const currentCategory = categories.find(cat => cat.id === state.category);
  const canProceed = !!state.category;

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Category - Auto-detected */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          🏷️ Category
        </Text>
        <Pressable
          onPress={() => setShowCategoryModal(true)}
          style={[
            styles.categoryCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary,
              borderWidth: 2,
            },
          ]}
        >
          <View style={[styles.categoryIconContainer, { backgroundColor: colors.primary + '20' }]}>
            <Text style={styles.categoryEmoji}>{currentCategory?.icon}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: SPACING.md }}>
            <Text style={[styles.categoryName, { color: colors.textPrimary }]}>
              {currentCategory?.name}
            </Text>
            {autoDetectedCategory === state.category && (
              <View style={[styles.detectedBadge, { backgroundColor: colors.success }]}>
                <Text style={styles.detectedText}>✨ Auto-detected</Text>
              </View>
            )}
          </View>
          <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
        </Pressable>
        
        <Pressable onPress={() => setShowCategoryModal(true)} style={styles.changeButton}>
          <Text style={[styles.changeText, { color: colors.primary }]}>
            Change category
          </Text>
        </Pressable>
      </View>

      {/* Description (Optional) */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          📄 Notes <Text style={[styles.optional, { color: colors.textTertiary }]}>(optional)</Text>
        </Text>
        <TextInput
          value={state.description}
          onChangeText={(text) => onUpdateField('description', text)}
          placeholder="Add any additional details..."
          placeholderTextColor={colors.textTertiary}
          multiline
          numberOfLines={3}
          style={[
            styles.descriptionInput,
            {
              backgroundColor: colors.surface,
              borderColor: state.description ? colors.primary : colors.border,
              borderWidth: state.description ? 2 : 1,
              color: colors.textPrimary,
            },
          ]}
        />
      </View>

      {/* Recurring Transaction Toggle */}
      <View style={styles.section}>
        <Pressable
          onPress={() => onUpdateField('isRecurring', !state.isRecurring)}
          style={[
            styles.recurringCard,
            {
              backgroundColor: state.isRecurring ? colors.primary + '15' : colors.surface,
              borderColor: state.isRecurring ? colors.primary : colors.border,
            },
          ]}
        >
          <View style={styles.recurringHeader}>
            <View style={styles.recurringIcon}>
              <Ionicons 
                name="repeat" 
                size={24} 
                color={state.isRecurring ? colors.primary : colors.textSecondary} 
              />
            </View>
            <View style={{ flex: 1, marginLeft: SPACING.md }}>
              <Text style={[styles.recurringTitle, { color: colors.textPrimary }]}>
                Recurring Transaction
              </Text>
              <Text style={[styles.recurringDesc, { color: colors.textSecondary }]}>
                Perfect for {isExpense ? 'rent, subscriptions, utilities' : 'salary, freelance payments'}
              </Text>
            </View>
            <View style={[
              styles.checkbox,
              {
                borderColor: state.isRecurring ? colors.primary : colors.border,
                backgroundColor: state.isRecurring ? colors.primary : 'transparent',
              },
            ]}>
              {state.isRecurring && (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              )}
            </View>
          </View>

          {/* Recurring Settings */}
          {state.isRecurring && (
            <View style={[styles.recurringSettings, { 
              backgroundColor: isDark ? '#374151' : '#F3F4F6',
              borderTopColor: colors.border,
            }]}>
              <View style={styles.settingRow}>
                <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                  Repeat Every
                </Text>
                <View style={styles.settingInputs}>
                  <TextInput
                    value={state.recurringInterval.toString()}
                    onChangeText={(text) => onUpdateField('recurringInterval', parseInt(text) || 1)}
                    keyboardType="numeric"
                    style={[
                      styles.intervalInput,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        color: colors.textPrimary,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={() => {
                      const frequencies = ['weekly', 'monthly', 'yearly'];
                      const currentIndex = frequencies.indexOf(state.recurringFrequency);
                      const nextIndex = (currentIndex + 1) % frequencies.length;
                      onUpdateField('recurringFrequency', frequencies[nextIndex] as 'weekly' | 'monthly' | 'yearly');
                    }}
                    style={[
                      styles.frequencyButton,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.frequencyText, { color: colors.textPrimary }]}>
                      {state.recurringFrequency}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </Pressable>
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
          <View style={{ flex: 1, marginLeft: SPACING.sm }}>
            <BoldActionButton
              title="Next: Review →"
              icon="arrow-forward"
              variant="primary"
              size="large"
              onPress={onNext}
              disabled={!canProceed}
            />
          </View>
        </View>
        
        {!canProceed && (
          <Text style={[styles.validationHint, { color: colors.textTertiary }]}>
            Select a category to continue
          </Text>
        )}
      </View>

      {/* Category Modal */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => setShowCategoryModal(false)} 
          />
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Select Category
            </Text>
            <FlatList
              data={categories}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    onUpdateField('category', item.id);
                    setShowCategoryModal(false);
                  }}
                  style={[
                    styles.categoryOption,
                    {
                      backgroundColor: state.category === item.id 
                        ? colors.primary + '20' 
                        : 'transparent',
                      borderColor: state.category === item.id 
                        ? colors.primary 
                        : colors.border,
                    },
                  ]}
                >
                  <Text style={styles.categoryOptionIcon}>{item.icon}</Text>
                  <Text style={[
                    styles.categoryOptionText,
                    { 
                      color: state.category === item.id ? colors.primary : colors.textPrimary,
                      fontWeight: state.category === item.id ? '700' : '500',
                    }
                  ]}>
                    {item.name}
                  </Text>
                  {state.category === item.id && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                  )}
                </Pressable>
              )}
            />
            <BoldActionButton
              title="Done"
              variant="primary"
              size="medium"
              fullWidth
              onPress={() => setShowCategoryModal(false)}
              style={{ marginTop: SPACING.lg }}
            />
          </View>
        </View>
      </Modal>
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
  optional: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '400',
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
  },
  categoryIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryEmoji: {
    fontSize: 28,
  },
  categoryName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
  detectedBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    marginTop: SPACING.xs,
  },
  detectedText: {
    fontSize: FONT_SIZES.xs,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  changeButton: {
    marginTop: SPACING.sm,
  },
  changeText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  descriptionInput: {
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 2,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  recurringCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    overflow: 'hidden',
  },
  recurringHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  recurringIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  recurringTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: 2,
  },
  recurringDesc: {
    fontSize: FONT_SIZES.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recurringSettings: {
    padding: SPACING.lg,
    borderTopWidth: 1,
  },
  settingRow: {
    marginBottom: SPACING.md,
  },
  settingLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  settingInputs: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  intervalInput: {
    width: 60,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    textAlign: 'center',
  },
  frequencyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  frequencyText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  buttonRow: {
    flexDirection: 'row',
  },
  validationHint: {
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    marginBottom: SPACING.lg,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
  },
  categoryOptionIcon: {
    fontSize: 24,
    marginRight: SPACING.md,
  },
  categoryOptionText: {
    fontSize: FONT_SIZES.md,
    flex: 1,
  },
});

