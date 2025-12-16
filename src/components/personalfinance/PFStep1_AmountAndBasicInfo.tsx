/**
 * Step 1: Amount & Basic Info
 * 
 * First step of personal finance wizard - captures essential information
 * - Large amount input (auto-focused)
 * - Title with AI-powered category detection
 * - Date picker
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { PersonalFinanceWizardState } from '../../hooks/usePersonalFinanceWizard';
import { BoldActionButton } from '../UIComponents';
import { templatesService, PersonalFinanceTemplate } from '../../services/facade/templatesService';
import { getCurrentUserId } from '../../utils/authUtils';
import AppIcon from '../AppIcon';

// Quick amount suggestions
const EXPENSE_QUICK_AMOUNTS = [5, 10, 20, 50, 100, 200];
const INCOME_QUICK_AMOUNTS = [100, 500, 1000, 2000, 5000, 10000];

interface PFStep1Props {
  state: PersonalFinanceWizardState;
  onUpdateField: (field: keyof PersonalFinanceWizardState, value: any) => void;
  onNext: () => void;
}

export const PFStep1_AmountAndBasicInfo: React.FC<PFStep1Props> = ({
  state,
  onUpdateField,
  onNext,
}) => {
  const { colors, isDark } = useTheme();
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [templates, setTemplates] = useState<PersonalFinanceTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const userId = getCurrentUserId();
  
  // Load templates when component mounts or transactionType changes
  useEffect(() => {
    loadTemplateSuggestions();
  }, [state.transactionType]);

  const isExpense = state.transactionType === 'expense';
  const quickAmounts = isExpense ? EXPENSE_QUICK_AMOUNTS : INCOME_QUICK_AMOUNTS;
  const currencySymbol = state.currency === 'USD' ? '$' : '₹';

  const handleAmountChange = (text: string) => {
    const cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) return;
    if (parts[1] && parts[1].length > 2) return;
    onUpdateField('amount', cleaned);
  };

  const handleQuickAmount = (amount: number) => {
    onUpdateField('amount', amount.toString());
  };

  // Load template suggestions
  const loadTemplateSuggestions = async () => {
    if (!userId) return;
    
    setTemplatesLoading(true);
    try {
      // Get suggested templates for personal finance (filter by transaction type)
      const allTemplates = await templatesService.getSuggestedTemplates(userId, 'personal_finance', 10);
      
      // Filter by transaction type
      const filtered = allTemplates.filter((t): t is PersonalFinanceTemplate => {
        if (t.type !== 'personal_finance') return false;
        return t.transactionType === state.transactionType;
      });
      
      setTemplates(filtered.slice(0, 3)); // Show top 3
    } catch (error) {
      console.error('Failed to load templates:', error);
      setTemplates([]);
    } finally {
      setTemplatesLoading(false);
    }
  };

  // Apply template to wizard state
  const applyTemplate = async (template: PersonalFinanceTemplate) => {
    onUpdateField('title', template.name);
    if (template.amount) {
      onUpdateField('amount', template.amount.toString());
    }
    if (template.category) {
      onUpdateField('category', template.category);
    }
    if (template.description) {
      onUpdateField('description', template.description);
    }
    if (template.isRecurring !== undefined) {
      onUpdateField('isRecurring', template.isRecurring);
    }
    if (template.recurringPattern) {
      // Parse recurring pattern if needed
      // For now, just set isRecurring to true
      onUpdateField('isRecurring', true);
    }
    
    // Increment usage count
    try {
      await templatesService.incrementUsage(template.id);
    } catch (error) {
      console.error('Failed to increment template usage:', error);
    }
  };

  // Get category icon
  const getCategoryIcon = (category: string): string => {
    const iconMap: Record<string, string> = {
      food: '🍽️',
      groceries: '🥬',
      transportation: '🚗',
      entertainment: '🎬',
      healthcare: '🏥',
      education: '📚',
      utilities: '💡',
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

  const canProceed = state.title.trim() && state.amount && parseFloat(state.amount) > 0;

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Transaction Type Badge */}
      <View style={[styles.typeBadge, { 
        backgroundColor: isExpense ? '#EF4444' : '#10B981',
      }]}>
        <Text style={styles.typeBadgeText}>
          {isExpense ? '💸 Expense' : '💰 Income'}
        </Text>
      </View>

      {/* Amount Input - Large, Prominent */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          {isExpense ? '💸 How much did you spend?' : '💰 How much did you earn?'}
        </Text>
        <View style={[styles.amountContainer, { 
          backgroundColor: colors.surface,
          borderColor: state.amount ? colors.primary : colors.border,
          borderWidth: state.amount ? 2 : 1,
        }]}>
          <Text style={[styles.currencySymbol, { color: colors.textPrimary }]}>
            {currencySymbol}
          </Text>
          <TextInput
            value={state.amount}
            onChangeText={handleAmountChange}
            placeholder="0.00"
            placeholderTextColor={colors.textTertiary}
            keyboardType="decimal-pad"
            autoFocus
            style={[styles.amountInput, { color: colors.textPrimary }]}
          />
        </View>

        {/* Quick Amount Buttons */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickAmountsScroll}>
          <View style={styles.quickAmounts}>
            {quickAmounts.map((amount) => (
              <Pressable
                key={amount}
                onPress={() => handleQuickAmount(amount)}
                style={[
                  styles.quickAmountButton,
                  {
                    backgroundColor: isDark ? '#4B5563' : '#F3F4F6',
                    borderColor: isDark ? '#6B7280' : '#E5E7EB',
                  },
                ]}
              >
                <Text style={[styles.quickAmountText, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                  {currencySymbol}{amount}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Title Input */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          📝 What's this for?
        </Text>
        <TextInput
          value={state.title}
          onChangeText={(text) => onUpdateField('title', text)}
          placeholder={
            isExpense 
              ? "e.g., Coffee with friends, Grocery shopping" 
              : "e.g., Monthly salary, Freelance project payment"
          }
          placeholderTextColor={colors.textTertiary}
          style={[
            styles.titleInput,
            {
              backgroundColor: colors.surface,
              borderColor: state.title ? colors.primary : colors.border,
              borderWidth: state.title ? 2 : 1,
              color: colors.textPrimary,
            },
          ]}
        />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          We'll auto-detect the category for you ✨
        </Text>
      </View>

      {/* Date Selection */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          📅 When?
        </Text>
        <Pressable
          onPress={() => setShowDatePicker((prev) => !prev)}
          style={[
            styles.dateButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.dateContent}>
            <Ionicons name="calendar" size={20} color={colors.primary} style={{ marginRight: 12 }} />
            <Text style={[styles.dateText, { color: colors.textPrimary }]}>
              {state.transactionDate.toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              })}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
        </Pressable>
        
        {showDatePicker && (
          <DateTimePicker
            value={state.transactionDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            themeVariant={isDark ? 'dark' : 'light'}
            {...(Platform.OS === 'ios' ? { textColor: isDark ? '#FFFFFF' : '#111827' } : {})}
            onChange={(event, selectedDate) => {
              if (Platform.OS === 'ios') {
                setShowDatePicker(true);
              } else {
                setShowDatePicker(false);
              }
              if (selectedDate) {
                onUpdateField('transactionDate', selectedDate);
              }
            }}
            maximumDate={new Date()}
            minimumDate={new Date(2020, 0, 1)}
          />
        )}
      </View>

      {/* Template Suggestions */}
      {(templates.length > 0 || templatesLoading) && (
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>
            ⚡ Quick Templates
          </Text>
          {templatesLoading ? (
            <View style={[styles.templateLoadingContainer, { backgroundColor: colors.surface }]}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.templateLoadingText, { color: colors.textSecondary }]}>
                Loading templates...
              </Text>
            </View>
          ) : (
            <View style={styles.templateGrid}>
              {templates.map((template) => (
                <Pressable
                  key={template.id}
                  onPress={() => applyTemplate(template)}
                  style={[
                    styles.templateCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={styles.templateIcon}>
                    {getCategoryIcon(template.category || 'other')}
                  </Text>
                  <Text 
                    style={[styles.templateName, { color: colors.textPrimary }]}
                    numberOfLines={2}
                  >
                    {template.name}
                  </Text>
                  {template.amount && (
                    <Text style={[styles.templateMeta, { color: colors.textSecondary }]}>
                      {currencySymbol}{template.amount.toFixed(2)}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Next Button */}
      <View style={styles.section}>
        <BoldActionButton
          title="Next: Category & Details →"
          icon="arrow-forward"
          variant="primary"
          size="large"
          fullWidth
          onPress={onNext}
          disabled={!canProceed}
        />
        
        {!canProceed && (
          <Text style={[styles.validationHint, { color: colors.textTertiary }]}>
            Enter amount and title to continue
          </Text>
        )}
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
  typeBadge: {
    alignSelf: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.xl,
  },
  typeBadgeText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  section: {
    marginBottom: SPACING.xl,
  },
  label: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
  },
  currencySymbol: {
    fontSize: 40,
    fontWeight: '700',
    marginRight: SPACING.sm,
  },
  amountInput: {
    flex: 1,
    fontSize: 40,
    fontWeight: '700',
  },
  quickAmountsScroll: {
    marginTop: SPACING.md,
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  quickAmountButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  quickAmountText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  titleInput: {
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 2,
  },
  hint: {
    fontSize: FONT_SIZES.sm,
    marginTop: SPACING.sm,
    fontStyle: 'italic',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  dateContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dateText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
  },
  validationHint: {
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  templateCard: {
    width: '31%',
    minWidth: 100,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  templateIcon: {
    fontSize: 32,
    marginBottom: SPACING.sm,
  },
  templateName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  templateMeta: {
    fontSize: FONT_SIZES.xs,
    textAlign: 'center',
  },
  templateLoadingContainer: {
    padding: SPACING.lg,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  templateLoadingText: {
    fontSize: FONT_SIZES.sm,
  },
});

