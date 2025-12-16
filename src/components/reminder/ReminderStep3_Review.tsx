import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View, Switch } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import { BoldActionButton } from "../UIComponents";
import type {
  ReminderWizardActions,
  ReminderWizardState,
  ReminderWizardStep,
} from "../../hooks/useReminderWizard";
import type { Budget } from "../../types";

interface ReminderStep3Props {
  state: ReminderWizardState;
  actions: ReminderWizardActions;
  onSubmit: () => void;
  onBack: () => void;
  isSaving: boolean;
  budgets: Budget[];
  currencySymbol: string;
  onEditStep: (step: ReminderWizardStep) => void;
}

export function ReminderStep3_Review({
  state,
  actions,
  onSubmit,
  onBack,
  isSaving,
  budgets,
  currencySymbol,
  onEditStep,
}: ReminderStep3Props) {
  const { colors, isDark } = useTheme();
  const [showBudgetList, setShowBudgetList] = useState(false);

  const sortedBudgets = useMemo(
    () =>
      budgets
        .filter((budget) => budget.isActive)
        .sort((a, b) => a.category.localeCompare(b.category)),
    [budgets]
  );

  const selectedBudget = useMemo(() => {
    if (!state.linkedBudgetId) {
      return null;
    }
    return sortedBudgets.find((budget) => budget.id === state.linkedBudgetId) ?? null;
  }, [sortedBudgets, state.linkedBudgetId]);

  const reminderSummary = useMemo(() => {
    const fragments: string[] = [];
    fragments.push(state.reminderType.toUpperCase());
    if (state.merchant) {
      fragments.push(`• ${state.merchant}`);
    }
    if (state.frequency === "one_time") {
      fragments.push("• One time");
    } else if (state.frequency === "custom" && state.customIntervalDays) {
      fragments.push(`• Every ${state.customIntervalDays} days`);
    } else {
      fragments.push(`• ${formatFrequency(state.frequency)}`);
    }
    return fragments.join(" ");
  }, [state.customIntervalDays, state.frequency, state.merchant, state.reminderType]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120, paddingTop: 12, gap: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ marginBottom: 4 }}>
          <Text
            style={{
              fontSize: 28,
              fontWeight: "700",
              color: colors.textPrimary,
              marginBottom: 8,
            }}
          >
            Review & Confirm
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: colors.textSecondary,
              lineHeight: 22,
            }}
          >
            Double-check the details, then save to start receiving reminders.
          </Text>
        </View>

        <Pressable
          onPress={() => onEditStep(1)}
          accessibilityRole="button"
          accessibilityLabel="Edit reminder basics"
          style={{
            padding: 22,
            borderRadius: 20,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: isDark ? "transparent" : "rgba(15,23,42,0.12)",
            shadowOpacity: isDark ? 0 : 1,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            gap: 14,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Text style={{ fontSize: 13, color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.6 }}>
                Summary
              </Text>
              <Text style={{ marginTop: 6, fontSize: 20, fontWeight: "700", color: colors.textPrimary }}>
                {state.title}
              </Text>
            </View>
            <Ionicons name="create-outline" size={20} color={colors.textSecondary} />
          </View>
          {state.amount ? (
            <Text style={{ fontSize: 18, fontWeight: "600", color: colors.textPrimary }}>
              {currencySymbol}
              {Number(state.amount).toFixed(2)}
            </Text>
          ) : null}
          <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
            {new Date(state.dueDate).toLocaleDateString()} • {reminderSummary}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {state.reminderDays.map((day) => (
              <View
                key={day}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: colors.primary + "22",
                }}
              >
                <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }}>
                  {day} day{day === 1 ? "" : "s"} prior
                </Text>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Badge label={state.autopayEnabled ? "Autopay enabled" : "Autopay off"} />
            <Badge label={state.isActive ? "Active" : "Inactive"} />
          </View>
        </Pressable>

        <Pressable
          onPress={() => onEditStep(2)}
          accessibilityRole="button"
          accessibilityLabel="Edit schedule"
          style={{
            padding: 20,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: isDark ? "rgba(15,23,42,0.75)" : colors.surface,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "600" }}>
              Schedule
            </Text>
            <Ionicons name="time-outline" size={18} color={colors.textSecondary} />
          </View>
          <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "600" }}>
            {state.frequency === "one_time"
              ? "One-time reminder"
              : formatFrequencyDescription(state.frequency, state.customIntervalDays)}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 20 }}>
            We will notify you {state.reminderDays.length} time
            {state.reminderDays.length === 1 ? "" : "s"} before the due date based on the selected offsets.
          </Text>
          {/* Notification Schedule Preview */}
          <View style={{ marginTop: 12, padding: 12, backgroundColor: colors.primary + "10", borderRadius: 12 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 8 }}>
              📅 Notification Schedule
            </Text>
            {state.reminderDays.map((day) => {
              const notificationDate = new Date(state.dueDate);
              notificationDate.setDate(notificationDate.getDate() - day);
              return (
                <View key={day} style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
                  <Ionicons name="notifications-outline" size={14} color={colors.primary} style={{ marginRight: 8 }} />
                  <Text style={{ color: colors.textPrimary, fontSize: 13, flex: 1 }}>
                    {day} day{day === 1 ? "" : "s"} before: {notificationDate.toLocaleDateString()}
                  </Text>
                </View>
              );
            })}
          </View>
        </Pressable>

        <View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            Notes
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
              value={state.notes}
              onChangeText={(text) => actions.updateField("notes", text)}
              placeholder="Add optional notes to capture context or payment instructions."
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

        <View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            Linked budget
          </Text>
          <Pressable
            onPress={() => setShowBudgetList((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel="Toggle budget picker"
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 20,
              paddingVertical: 16,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text
                style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "600" }}
              >
                {selectedBudget ? selectedBudget.category : "No budget linked"}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>
                {selectedBudget
                  ? `${currencySymbol}${selectedBudget.limit.toFixed(2)} limit`
                  : "Optional integration with your budgets"}
              </Text>
            </View>
            <Ionicons
              name={showBudgetList ? "chevron-up" : "chevron-down"}
              size={20}
              color={colors.textSecondary}
            />
          </Pressable>

          {showBudgetList ? (
            <View
              style={{
                marginTop: 12,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: isDark ? "rgba(15,23,42,0.75)" : "#F8FAFC",
                overflow: "hidden",
              }}
            >
              <Pressable
                onPress={() => {
                  actions.updateMultiple({
                    linkedBudgetId: undefined,
                    linkedBudgetName: undefined,
                  });
                  setShowBudgetList(false);
                }}
                style={{ paddingHorizontal: 20, paddingVertical: 14 }}
              >
                <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "600" }}>
                  No budget link
                </Text>
              </Pressable>
              {sortedBudgets.map((budget) => {
                const isSelected = state.linkedBudgetId === budget.id;
                return (
                  <Pressable
                    key={budget.id}
                    onPress={() => {
                      actions.updateMultiple({
                        linkedBudgetId: budget.id,
                        linkedBudgetName: budget.category,
                      });
                      setShowBudgetList(false);
                    }}
                    style={{
                      paddingHorizontal: 20,
                      paddingVertical: 16,
                      backgroundColor: isSelected
                        ? colors.primary + "1A"
                        : "transparent",
                    }}
                  >
                    <Text
                      style={{
                        color: colors.textPrimary,
                        fontSize: 14,
                        fontWeight: "600",
                      }}
                    >
                      {budget.category}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>
                      Limit {currencySymbol}
                      {budget.limit.toFixed(2)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        {/* Optional: Save as Template */}
        <View>
          <View
            style={{
              padding: 20,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: state.saveAsTemplate ? colors.primary : colors.border,
              backgroundColor: state.saveAsTemplate ? colors.primary + "15" : colors.surface,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "600" }}>
                  💾 Save as Template
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>
                  Reuse this reminder configuration later
                </Text>
              </View>
              <Switch
                value={state.saveAsTemplate}
                onValueChange={(value) => actions.updateField("saveAsTemplate", value)}
                trackColor={{ false: colors.surfaceVariant, true: colors.primary + "80" }}
                thumbColor={state.saveAsTemplate ? colors.primary : colors.textTertiary}
              />
            </View>

            {state.saveAsTemplate && (
              <View style={{ marginTop: 8 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: colors.textSecondary,
                    marginBottom: 8,
                  }}
                >
                  Template Name
                </Text>
                <TextInput
                  value={state.templateName}
                  onChangeText={(text) => actions.updateField("templateName", text)}
                  placeholder={state.title || "Enter template name"}
                  placeholderTextColor={colors.textTertiary}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    fontSize: 15,
                    color: colors.textPrimary,
                  }}
                />
                <Text style={{ color: colors.textTertiary, fontSize: 12, marginTop: 6 }}>
                  {state.templateName || state.title || "Template name"}
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}>
        <BoldActionButton
          title={isSaving ? "Saving..." : "Save reminder"}
          icon={isSaving ? undefined : "checkmark-circle"}
          variant="primary"
          size="large"
          fullWidth
          onPress={onSubmit}
          disabled={isSaving}
          loading={isSaving}
        />

        <Pressable
          onPress={onBack}
          style={{
            paddingVertical: 14,
            alignItems: "center",
            borderRadius: 16,
          }}
        >
          <Text
            style={{
              color: colors.textSecondary,
              fontSize: 14,
              fontWeight: "600",
            }}
          >
            Back
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function Badge({ label }: { label: string }) {
  const { colors, isDark } = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: isDark ? "rgba(15,23,42,0.6)" : "rgba(226,232,240,0.95)",
      }}
    >
      <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "600" }}>
        {label}
      </Text>
    </View>
  );
}

function formatFrequency(frequency: ReminderWizardState["frequency"]) {
  switch (frequency) {
    case "weekly":
      return "Weekly";
    case "biweekly":
      return "Every 2 weeks";
    case "monthly":
      return "Monthly";
    case "quarterly":
      return "Quarterly";
    case "half_yearly":
      return "Every 6 months";
    case "yearly":
      return "Yearly";
    case "custom":
      return "Custom interval";
    default:
      return "One time";
  }
}

function formatFrequencyDescription(
  frequency: ReminderWizardState["frequency"],
  customInterval?: string
) {
  if (frequency === "custom") {
    return customInterval ? `Reminds every ${customInterval} days` : "Custom interval";
  }
  return `Repeats ${formatFrequency(frequency).toLowerCase()}`;
}


