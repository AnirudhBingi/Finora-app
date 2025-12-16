import React, { useMemo, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import { BoldActionButton } from "../UIComponents";
import type {
  ReminderWizardActions,
  ReminderWizardState,
} from "../../hooks/useReminderWizard";
import type { ReminderType } from "../../utils/reminderService";
import { templatesService, ReminderTemplate } from "../../services/facade/templatesService";
import { getCurrentUserId } from "../../utils/authUtils";

const REMINDER_TYPES: Array<{
  id: ReminderType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { id: "bill", label: "Bill", icon: "receipt-outline" },
  { id: "emi", label: "EMI", icon: "card-outline" },
  { id: "loan", label: "Loan", icon: "business-outline" },
  { id: "subscription", label: "Subscription", icon: "play-circle-outline" },
  { id: "insurance", label: "Insurance", icon: "shield-checkmark-outline" },
  { id: "savings", label: "Savings", icon: "cash-outline" },
  { id: "other", label: "Other", icon: "sparkles-outline" },
];

interface ReminderStep1Props {
  state: ReminderWizardState;
  actions: ReminderWizardActions;
  onNext: () => void;
  currencySymbol: string;
}

export function ReminderStep1_BasicDetails({
  state,
  actions,
  onNext,
  currencySymbol,
}: ReminderStep1Props) {
  const { colors, isDark } = useTheme();
  const [templates, setTemplates] = useState<ReminderTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);

  // Load template suggestions
  useEffect(() => {
    loadTemplateSuggestions();
  }, [state.reminderType]);

  const loadTemplateSuggestions = async () => {
    const userId = getCurrentUserId();
    if (!userId) return;
    
    setTemplatesLoading(true);
    try {
      // Get suggested templates (includes user templates + default templates)
      let suggestions = await templatesService.getSuggestedTemplates(userId, 'reminder', 10);
      
      // Filter by reminder type if provided
      if (state.reminderType) {
        suggestions = suggestions.filter(t => {
          const reminderTemplate = t as ReminderTemplate;
          return reminderTemplate.reminderType === state.reminderType;
        });
      }
      
      setTemplates(suggestions.slice(0, 5) as ReminderTemplate[]); // Show top 5
    } catch (error) {
      console.error('Failed to load reminder templates:', error);
      setTemplates([]);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const handleTemplateSelect = (template: ReminderTemplate) => {
    actions.updateField('title', template.name);
    if (template.reminderType) {
      actions.updateField('reminderType', template.reminderType);
    }
    if (template.amount !== undefined) {
      actions.updateField('amount', template.amount.toString());
    }
    if (template.merchant) {
      actions.updateField('merchant', template.merchant);
    }
    if (template.description) {
      actions.updateField('description', template.description);
    }
    if (template.frequency) {
      actions.updateField('frequency', template.frequency);
    }
    if (template.customIntervalDays) {
      actions.updateField('customIntervalDays', template.customIntervalDays.toString());
    }
    if (Array.isArray(template.reminderDays) && template.reminderDays.length > 0) {
      actions.updateMultiple({ reminderDays: [...template.reminderDays] });
    }
    if (typeof template.autopayEnabled === 'boolean') {
      actions.updateField('autopayEnabled', template.autopayEnabled);
    }
    if (template.linkedBudgetId) {
      actions.updateMultiple({
        linkedBudgetId: template.linkedBudgetId,
        linkedBudgetName: undefined, // Will be loaded from budget if needed
      });
    }
    
    // Increment usage count
    templatesService.incrementUsage(template.id).catch(error => {
      console.error('Failed to increment template usage:', error);
    });
  };

  const canProceed = useMemo(() => {
    if (!state.title.trim()) {
      return false;
    }
    if (!state.amount) {
      return true;
    }
    const parsed = parseFloat(state.amount);
    return Number.isFinite(parsed) && parsed >= 0;
  }, [state.amount, state.title]);

  const handleAmountChange = (value: string) => {
    const sanitized = value.replace(/[^0-9.]/g, "");
    const parts = sanitized.split(".");
    if (parts.length > 2) {
      return;
    }
    if (parts[1] && parts[1].length > 2) {
      return;
    }
    actions.updateField("amount", sanitized);
  };

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120, paddingTop: 12 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={{ marginBottom: 32 }}>
        <Text
          style={{
            fontSize: 28,
            fontWeight: "700",
            color: colors.textPrimary,
            marginBottom: 8,
          }}
        >
          Set Reminder Basics
        </Text>
        <Text
          style={{
            fontSize: 16,
            color: colors.textSecondary,
            lineHeight: 22,
          }}
        >
          Capture the essentials so we can alert you at the right time.
        </Text>
      </View>

      <View style={{ gap: 28 }}>
        <View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 14,
            }}
          >
            Reminder Type
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingRight: 16, gap: 12 }}
          >
            {REMINDER_TYPES.map((type) => {
              const isSelected = state.reminderType === type.id;
              return (
                <Pressable
                  key={type.id}
                  onPress={() => actions.updateField("reminderType", type.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${type.label} reminder`}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    paddingHorizontal: 18,
                    paddingVertical: 12,
                    borderRadius: 16,
                    borderWidth: 2,
                    borderColor: isSelected ? colors.primary : colors.border,
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    shadowColor: isSelected ? colors.primary : "transparent",
                    shadowOpacity: isSelected ? 0.12 : 0,
                    shadowRadius: 12,
                    shadowOffset: { width: 0, height: 4 },
                  }}
                >
                  <Ionicons
                    name={type.icon}
                    size={18}
                    color={isSelected ? "#FFFFFF" : colors.textSecondary}
                  />
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: isSelected ? "#FFFFFF" : colors.textPrimary,
                    }}
                  >
                    {type.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            Title *
          </Text>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: state.title ? colors.primary : colors.border,
              paddingHorizontal: 20,
              paddingVertical: 16,
            }}
          >
            <TextInput
              value={state.title}
              onChangeText={(text) => actions.updateField("title", text)}
              placeholder="e.g., Rent payment"
              placeholderTextColor={colors.textTertiary}
              style={{
                fontSize: 17,
                fontWeight: "600",
                color: colors.textPrimary,
              }}
              autoCapitalize="sentences"
            />
          </View>
        </View>

        <View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            Amount ({currencySymbol})
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: state.amount ? colors.primary : colors.border,
              paddingHorizontal: 20,
              paddingVertical: 16,
            }}
          >
            <Text
              style={{
                fontSize: 22,
                fontWeight: "700",
                color: colors.textSecondary,
                marginRight: 8,
              }}
            >
              {currencySymbol}
            </Text>
            <TextInput
              value={state.amount}
              onChangeText={handleAmountChange}
              keyboardType="decimal-pad"
              placeholder="Optional"
              placeholderTextColor={colors.textTertiary}
              style={{
                flex: 1,
                fontSize: 22,
                fontWeight: "700",
                color: colors.textPrimary,
              }}
            />
          </View>
          <Text
            style={{
              color: colors.textSecondary,
              fontSize: 13,
              marginTop: 8,
            }}
          >
            Leave blank if this reminder does not have a fixed amount.
          </Text>
        </View>

        <View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            Merchant / Provider
          </Text>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: colors.border,
              paddingHorizontal: 20,
              paddingVertical: 16,
            }}
          >
            <TextInput
              value={state.merchant}
              onChangeText={(text) => actions.updateField("merchant", text)}
              placeholder="Who is this paid to? (optional)"
              placeholderTextColor={colors.textTertiary}
              style={{
                fontSize: 16,
                color: colors.textPrimary,
              }}
              autoCapitalize="words"
            />
          </View>
        </View>

        <View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            Description
          </Text>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: colors.border,
              paddingHorizontal: 20,
              paddingVertical: 16,
              minHeight: 120,
            }}
          >
            <TextInput
              value={state.description}
              onChangeText={(text) => actions.updateField("description", text)}
              placeholder="Add any extra context or notes (optional)"
              placeholderTextColor={colors.textTertiary}
              multiline
              numberOfLines={4}
              style={{
                fontSize: 15,
                color: colors.textPrimary,
                textAlignVertical: "top",
              }}
            />
          </View>
        </View>
      </View>

      {/* Quick Templates */}
      {templatesLoading && (
        <View style={{ marginTop: 24, alignItems: 'center', paddingVertical: 12 }}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={{ color: colors.textSecondary, marginTop: 8, fontSize: 13 }}>
            Loading templates...
          </Text>
        </View>
      )}
      {!templatesLoading && templates.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            ⚡ Quick Templates
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 4, gap: 12 }}
          >
            {templates.map((template) => (
              <Pressable
                key={template.id}
                onPress={() => handleTemplateSelect(template)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  minWidth: 160,
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    color: colors.textPrimary,
                    fontWeight: "700",
                    fontSize: 15,
                    marginBottom: 4,
                  }}
                  numberOfLines={1}
                >
                  {template.name}
                </Text>
                {template.reminderType && (
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                    {template.reminderType.charAt(0).toUpperCase() + template.reminderType.slice(1)}
                  </Text>
                )}
                {template.amount !== undefined && (
                  <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                    {currencySymbol}{template.amount.toFixed(2)}
                  </Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={{ marginTop: 40 }}>
        <BoldActionButton
          title="Next: Schedule →"
          icon="arrow-forward"
          variant="primary"
          size="large"
          fullWidth
          onPress={onNext}
          disabled={!canProceed}
        />
      </View>
    </ScrollView>
  );
}


