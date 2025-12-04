/**
 * Step 1: Amount & Title
 * 
 * First step of billchop wizard - captures essential information
 * - Large amount input (auto-focused)
 * - Title with voice input
 * - Auto-category detection
 * - Smart suggestions
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, ICON_SIZES, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { ICONS, getCategoryIcon } from '../../utils/iconHelpers';
import { BillchopWizardState } from '../../hooks/useBillchopWizard';
import { ExpenseCategory } from '../../types';
import { BoldActionButton } from '../UIComponents';
import billchopTemplateService, { BillchopTemplate } from '../../services/billchopTemplateService';
import { voiceInputService } from '../../services/voiceInputService';
import { smartSuggestionsService } from '../../services/smartSuggestionsService';

// Category detection
const detectCategory = (text: string): ExpenseCategory => {
  if (!text || typeof text !== 'string') return "other";
  const lowerText = text.toLowerCase();

  if (lowerText.match(/\b(food|meal|lunch|dinner|breakfast|snack|restaurant|cafe|pizza|burger|sushi)\b/)) return "food";
  if (lowerText.match(/\b(grocery|groceries|supermarket|walmart|target|costco)\b/)) return "groceries";
  if (lowerText.match(/\b(uber|lyft|taxi|cab|bus|train|gas|parking|car)\b/)) return "transportation";
  if (lowerText.match(/\b(movie|cinema|concert|show|game|bar|party|netflix)\b/)) return "entertainment";
  if (lowerText.match(/\b(shop|shopping|mall|amazon|clothes|electronics)\b/)) return "shopping";
  if (lowerText.match(/\b(doctor|hospital|pharmacy|medicine|medical|health)\b/)) return "healthcare";
  if (lowerText.match(/\b(book|school|university|college|tuition|education)\b/)) return "education";
  if (lowerText.match(/\b(electric|water|internet|wifi|phone|utility|bill)\b/)) return "utilities";
  if (lowerText.match(/\b(rent|rental|lease|apartment|house|mortgage)\b/)) return "rent";
  return "other";
};

interface Step1Props {
  state: BillchopWizardState;
  onUpdateField: (field: keyof BillchopWizardState, value: any) => void;
  onNext: () => void;
  userId: string;
  friends: any[];
  groups: any[];
}

export const Step1_AmountAndTitle: React.FC<Step1Props> = ({
  state,
  onUpdateField,
  onNext,
  userId,
  friends,
  groups,
}) => {
  const { colors, isDark } = useTheme();
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [templates, setTemplates] = useState<BillchopTemplate[]>([]);

  // Auto-detect category when title changes
  const handleTitleChange = (text: string) => {
    onUpdateField('title', text);
    
    if (text.length >= 3) {
      const detected = detectCategory(text);
      onUpdateField('category', detected);
      
      // Load smart suggestions
      loadSmartSuggestions(text);
    }
  };

  // Load template suggestions
  useEffect(() => {
    loadTemplateSuggestions();
  }, [state.category]);

  const loadTemplateSuggestions = async () => {
    if (!userId) return;
    
    try {
      const suggestions = await billchopTemplateService.getTemplateSuggestions(
        userId,
        state.category
      );
      setTemplates(suggestions.slice(0, 3)); // Show top 3
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  };

  const loadSmartSuggestions = async (query: string) => {
    try {
      const result = await smartSuggestionsService.getSmartSuggestions(
        userId,
        {
          userId,
          recentExpenses: [],
          recentSearches: [query],
          userPreferences: { friends, groups }
        },
        { limit: 3, types: ['expense_suggestions'] }
      );
      
      if (result.success) {
        onUpdateField('smartSuggestions', result.suggestions);
        onUpdateField('showSuggestions', true);
      }
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    }
  };

  const applyTemplate = async (template: BillchopTemplate) => {
    onUpdateField('title', template.name);
    onUpdateField('category', template.category);
    if (template.description) {
      onUpdateField('description', template.description);
    }
    // Will pre-populate people in Step 2
    onUpdateField('selectedFriends', template.participants);
    onUpdateField('splitMethod', template.splitMethod as any);
    
    await billchopTemplateService.applyTemplate(template.id);
  };

  const handleVoiceInput = async () => {
    try {
      onUpdateField('isVoiceInputActive', true);
      onUpdateField('voiceText', 'Listening...');
      
      // Simple fallback: Show prompt for manual text input
      // TODO: Integrate with expo-speech-recognition when available
      setTimeout(() => {
        onUpdateField('voiceText', 'Voice input coming soon!');
        onUpdateField('isVoiceInputActive', false);
        
        // For now, show a helpful message
        setTimeout(() => {
          onUpdateField('voiceText', '');
        }, 2000);
      }, 1000);
      
      /* 
      // Future implementation with expo-speech-recognition:
      const result = await voiceInputService.startVoiceInput(userId, {
        language: 'en-US',
        timeout: 10,
        autoStop: true
      });
      
      if (result.success && result.text) {
        onUpdateField('voiceText', result.text);
        onUpdateField('title', result.text);
        
        // Auto-detect category from voice
        const detected = detectCategory(result.text);
        onUpdateField('category', detected);
      } else {
        onUpdateField('voiceText', 'Voice input failed');
      }
      */
    } catch (error) {
      console.error('Voice input error:', error);
      onUpdateField('voiceText', 'Voice error');
      onUpdateField('isVoiceInputActive', false);
    }
  };

  const canProceed = state.title.trim() && state.amount && parseFloat(state.amount) > 0;

  const CATEGORIES: ExpenseCategory[] = [
    "food", "groceries", "transportation", "entertainment", "shopping",
    "healthcare", "education", "utilities", "rent", "other",
  ];

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Amount Input - Large, Prominent */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          💰 How much?
        </Text>
        <View style={[styles.amountContainer, { 
          backgroundColor: colors.surface,
          borderColor: state.amount ? colors.primary : colors.border,
          borderWidth: state.amount ? 2 : 1,
        }]}>
          <Text style={[styles.currencySymbol, { color: colors.textPrimary }]}>
            $
          </Text>
          <TextInput
            value={state.amount}
            onChangeText={(text) => {
              const cleaned = text.replace(/[^0-9.]/g, '');
              const parts = cleaned.split('.');
              if (parts.length > 2) return;
              if (parts[1] && parts[1].length > 2) return;
              onUpdateField('amount', cleaned);
            }}
            placeholder="0.00"
            placeholderTextColor={colors.textTertiary}
            keyboardType="decimal-pad"
            autoFocus
            style={[styles.amountInput, { color: colors.textPrimary }]}
          />
        </View>
      </View>

      {/* Title Input with Voice */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          📝 What for?
        </Text>
        <View style={styles.inputWithButton}>
          <TextInput
            value={state.title}
            onChangeText={handleTitleChange}
            placeholder="e.g., Dinner, Groceries, Uber..."
            placeholderTextColor={colors.textTertiary}
            style={[
              styles.titleInput,
              {
                backgroundColor: colors.surface,
                borderColor: state.title ? colors.primary : colors.border,
                borderWidth: state.title ? 2 : 1,
                color: colors.textPrimary,
                paddingRight: 56, // Make room for voice button
              },
            ]}
          />
          
          {/* Voice Input Button */}
          <Pressable
            onPress={handleVoiceInput}
            disabled={state.isVoiceInputActive}
            style={[
              styles.voiceButton,
              {
                backgroundColor: state.isVoiceInputActive 
                  ? colors.error 
                  : '#8B5CF6', // Purple for AI
              },
            ]}
          >
            <Ionicons
              name={state.isVoiceInputActive ? 'stop' : 'mic'}
              size={18}
              color="white"
            />
          </Pressable>
        </View>

        {/* Voice Status */}
        {state.voiceText && (
          <View style={[styles.voiceStatus, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.voiceText, { color: colors.textSecondary }]}>
              {state.voiceText}
            </Text>
          </View>
        )}
      </View>

      {/* Category - Auto-detected Chip */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          🏷️ Category
        </Text>
        <Pressable
          onPress={() => setShowCategoryModal(true)}
          style={[
            styles.categoryChip,
            {
              backgroundColor: colors.primary + '15',
              borderColor: colors.primary,
            },
          ]}
        >
          <Ionicons 
            name={getCategoryIcon(state.category)} 
            size={20} 
            color={colors.primary} 
          />
          <Text style={[styles.categoryText, { color: colors.primary }]}>
            {state.category.charAt(0).toUpperCase() + state.category.slice(1)}
          </Text>
          <View style={[styles.detectedBadge, { backgroundColor: colors.success }]}>
            <Text style={styles.detectedText}>Auto-detected</Text>
          </View>
        </Pressable>
        
        <Pressable onPress={() => setShowCategoryModal(true)}>
          <Text style={[styles.changeText, { color: colors.primary }]}>
            Change category
          </Text>
        </Pressable>
      </View>

      {/* Template Suggestions */}
      {templates.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>
            ⚡ Quick Templates
          </Text>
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
                <Ionicons 
                  name={getCategoryIcon(template.category)} 
                  size={24} 
                  color={colors.primary} 
                />
                <Text 
                  style={[styles.templateName, { color: colors.textPrimary }]}
                  numberOfLines={2}
                >
                  {template.name}
                </Text>
                <Text style={[styles.templateMeta, { color: colors.textSecondary }]}>
                  {template.participants.length} people
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Smart Suggestions */}
      {state.showSuggestions && state.smartSuggestions.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>
            💡 Smart Suggestions
          </Text>
          {state.smartSuggestions.map((suggestion, index) => (
            <Pressable
              key={index}
              onPress={() => {
                if (suggestion.title) onUpdateField('title', suggestion.title);
                if (suggestion.amount) onUpdateField('amount', suggestion.amount.toString());
                if (suggestion.category) onUpdateField('category', suggestion.category);
                onUpdateField('showSuggestions', false);
              }}
              style={[
                styles.suggestionCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.suggestionTitle, { color: colors.textPrimary }]}>
                {suggestion.title}
              </Text>
              {suggestion.description && (
                <Text style={[styles.suggestionDesc, { color: colors.textSecondary }]}>
                  {suggestion.description}
                </Text>
              )}
            </Pressable>
          ))}
        </View>
      )}

      {/* Description (Optional, Collapsible) */}
      <View style={styles.section}>
        <Pressable
          onPress={() => onUpdateField('description', state.description ? '' : ' ')}
          style={styles.optionalHeader}
        >
          <Text style={[styles.optionalLabel, { color: colors.textSecondary }]}>
            📄 Description (optional)
          </Text>
          <Ionicons 
            name={state.description ? 'chevron-up' : 'chevron-down'} 
            size={20} 
            color={colors.textSecondary} 
          />
        </Pressable>
        
        {state.description !== '' && (
          <TextInput
            value={state.description}
            onChangeText={(text) => onUpdateField('description', text)}
            placeholder="Add any details..."
            placeholderTextColor={colors.textTertiary}
            multiline
            numberOfLines={2}
            style={[
              styles.descriptionInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />
        )}
      </View>

      {/* Next Button */}
      <View style={styles.section}>
        <BoldActionButton
          title="Next →"
          icon="arrow-forward"
          variant="primary"
          size="large"
          fullWidth
          onPress={onNext}
          disabled={!canProceed}
        />
        
        {!canProceed && (
          <Text style={[styles.hint, { color: colors.textTertiary }]}>
            Enter amount and title to continue
          </Text>
        )}
      </View>

      {/* Category Modal */}
      {showCategoryModal && (
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => setShowCategoryModal(false)} 
          />
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Select Category
            </Text>
            <ScrollView style={styles.categoryList}>
              {CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => {
                    onUpdateField('category', cat);
                    setShowCategoryModal(false);
                  }}
                  style={[
                    styles.categoryOption,
                    {
                      backgroundColor: state.category === cat 
                        ? colors.primary + '20' 
                        : 'transparent',
                      borderColor: state.category === cat 
                        ? colors.primary 
                        : colors.border,
                    },
                  ]}
                >
                  <Ionicons 
                    name={getCategoryIcon(cat)} 
                    size={24} 
                    color={state.category === cat ? colors.primary : colors.textSecondary} 
                  />
                  <Text style={[
                    styles.categoryName,
                    { 
                      color: state.category === cat ? colors.primary : colors.textPrimary,
                      fontWeight: state.category === cat ? '700' : '500',
                    }
                  ]}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </Text>
                  {state.category === cat && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
            <Pressable 
              onPress={() => setShowCategoryModal(false)}
              style={[styles.modalClose, { backgroundColor: colors.surfaceVariant }]}
            >
              <Text style={[styles.modalCloseText, { color: colors.textPrimary }]}>
                Done
              </Text>
            </Pressable>
          </View>
        </View>
      )}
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
  inputWithButton: {
    position: 'relative',
    width: '100%',
  },
  titleInput: {
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 2,
    width: '100%',
  },
  voiceButton: {
    position: 'absolute',
    right: 8,
    top: '50%',
    marginTop: -20, // Half of button height to center vertically
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  voiceStatus: {
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  voiceText: {
    fontSize: FONT_SIZES.sm,
    fontStyle: 'italic',
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    alignSelf: 'flex-start',
  },
  categoryText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginLeft: SPACING.sm,
    marginRight: SPACING.sm,
  },
  detectedBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    marginLeft: SPACING.sm,
  },
  detectedText: {
    fontSize: FONT_SIZES.xs,
    color: 'white',
    fontWeight: '700',
  },
  changeText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginTop: SPACING.sm,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  templateCard: {
    width: '48%',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  templateName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  templateMeta: {
    fontSize: FONT_SIZES.xs,
  },
  suggestionCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: SPACING.sm,
  },
  suggestionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  suggestionDesc: {
    fontSize: FONT_SIZES.sm,
  },
  optionalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionalLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  descriptionInput: {
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 1,
    marginTop: SPACING.sm,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  
  // Modal styles
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 999,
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
  categoryList: {
    maxHeight: 400,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
  },
  categoryName: {
    fontSize: FONT_SIZES.md,
    marginLeft: SPACING.md,
    flex: 1,
  },
  modalClose: {
    marginTop: SPACING.lg,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
});

