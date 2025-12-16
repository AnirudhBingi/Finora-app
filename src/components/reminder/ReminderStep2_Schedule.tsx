import React, { useMemo, useState } from "react";
import { Pressable, Switch, Text, TextInput, View, ScrollView, Platform } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type {
  ReminderWizardActions,
  ReminderWizardState,
} from "../../hooks/useReminderWizard";
import { BoldActionButton } from "../UIComponents";
import type { ReminderFrequency } from "../../utils/reminderService";

const FREQUENCY_OPTIONS: Array<{ id: ReminderFrequency; label: string }> = [
  { id: "one_time", label: "One time" },
  { id: "weekly", label: "Weekly" },
  { id: "biweekly", label: "Bi-weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "quarterly", label: "Quarterly" },
  { id: "half_yearly", label: "Half-yearly" },
  { id: "yearly", label: "Yearly" },
  { id: "custom", label: "Custom" },
];

const REMINDER_DAY_DEFAULTS = [21, 14, 7, 3, 1];

interface ReminderStep2Props {
  state: ReminderWizardState;
  actions: ReminderWizardActions;
  onNext: () => void;
  onBack: () => void;
}

export function ReminderStep2_Schedule({
  state,
  actions,
  onNext,
  onBack,
}: ReminderStep2Props) {
  const { colors, isDark } = useTheme();
  const { bottom: safeBottom } = useSafeAreaInsets();
  const [showDatePicker, setShowDatePicker] = useState(false);

  const canProceed = useMemo(() => {
    if (!state.dueDate) {
      return false;
    }
    if (state.frequency === "custom") {
      const parsed = state.customIntervalDays
        ? parseInt(state.customIntervalDays, 10)
        : NaN;
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return false;
      }
    }
    return state.reminderDays.length > 0;
  }, [state.customIntervalDays, state.dueDate, state.frequency, state.reminderDays]);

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
            Set Schedule & Timing
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: colors.textSecondary,
              lineHeight: 22,
            }}
          >
            Choose when the reminder should fire and how often we nudge you.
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
            Due date *
          </Text>
          <Pressable
            onPress={() => setShowDatePicker((prev) => !prev)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 20,
              paddingVertical: 18,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: "600",
                  color: colors.textPrimary,
                }}
              >
                {state.dueDate.toLocaleDateString()}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
          </Pressable>
          <Text
            style={{
              marginTop: 8,
              fontSize: 13,
              color: colors.textSecondary,
            }}
          >
            We'll automatically generate notifications based on the offsets you pick.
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
            Repeat
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            {FREQUENCY_OPTIONS.map((option) => {
              const isSelected = state.frequency === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => actions.updateField("frequency", option.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Repeat ${option.label}`}
                  style={{
                    borderRadius: 16,
                    paddingHorizontal: 18,
                    paddingVertical: 12,
                    borderWidth: 2,
                    borderColor: isSelected ? colors.primary : colors.border,
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: isSelected ? "#FFFFFF" : colors.textPrimary,
                    }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {state.frequency === "custom" ? (
            <View style={{ marginTop: 16 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: colors.textSecondary,
                  marginBottom: 8,
                }}
              >
                Repeat every (days)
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
                  value={state.customIntervalDays ?? ""}
                  onChangeText={(text) => actions.updateField("customIntervalDays", text)}
                  keyboardType="number-pad"
                  placeholder="e.g. 45"
                  placeholderTextColor={colors.textTertiary}
                  style={{
                    fontSize: 16,
                    color: colors.textPrimary,
                    fontWeight: "600",
                  }}
                />
              </View>
            </View>
          ) : null}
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
            Reminder offsets
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            {REMINDER_DAY_DEFAULTS.map((day) => {
              const isSelected = state.reminderDays.includes(day);
              return (
                <Pressable
                  key={day}
                  onPress={() => actions.toggleReminderDay(day)}
                  accessibilityRole="button"
                  accessibilityLabel={`Toggle reminder ${day} days before`}
                  style={{
                    borderRadius: 999,
                    paddingHorizontal: 18,
                    paddingVertical: 10,
                    borderWidth: 2,
                    borderColor: isSelected ? colors.primary : colors.border,
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: isSelected ? "#FFFFFF" : colors.textPrimary,
                    }}
                  >
                    {day} day{day === 1 ? "" : "s"} prior
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text
            style={{
              marginTop: 8,
              fontSize: 13,
              color: colors.textSecondary,
            }}
          >
            Add more or fewer nudges at any time after you save.
          </Text>
          {state.reminderDays.length > 0 && (
            <View style={{ marginTop: 12, padding: 12, backgroundColor: colors.primary + "10", borderRadius: 12 }}>
              <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 6 }}>
                📬 You'll receive {state.reminderDays.length} notification{state.reminderDays.length === 1 ? "" : "s"}
              </Text>
              <Text style={{ color: colors.textPrimary, fontSize: 12 }}>
                Notifications will be sent {[...state.reminderDays].sort((a, b) => b - a).map((day, idx, arr) => 
                  `${day} day${day === 1 ? "" : "s"}${idx < arr.length - 1 ? ", " : ""}`
                ).join("")} before the due date.
              </Text>
            </View>
          )}
        </View>

        <View
          style={{
            borderRadius: 18,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: isDark ? "rgba(15,23,42,0.65)" : colors.surface,
            padding: 18,
            gap: 18,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flex: 1, marginRight: 16 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.textPrimary,
                }}
              >
                Autopay
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: colors.textSecondary,
                  marginTop: 6,
                }}
              >
                Track if this bill is automatically charged so we can highlight changes.
              </Text>
            </View>
            <Switch
              value={state.autopayEnabled}
              onValueChange={(value) => actions.updateField("autopayEnabled", value)}
              trackColor={{ false: "rgba(148,163,184,0.3)", true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={{ height: 1, backgroundColor: "rgba(148,163,184,0.25)" }} />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flex: 1, marginRight: 16 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.textPrimary,
                }}
              >
                Active reminder
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: colors.textSecondary,
                  marginTop: 6,
                }}
              >
                Turn this off when the bill is cancelled or no longer relevant.
              </Text>
            </View>
            <Switch
              value={state.isActive}
              onValueChange={(value) => actions.updateField("isActive", value)}
              trackColor={{ false: "rgba(148,163,184,0.3)", true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: 20,
          paddingBottom: safeBottom + 12,
          paddingTop: 12,
          gap: 12,
          backgroundColor: colors.background,
        }}
      >
        <BoldActionButton
          title="Next: Review & confirm →"
          icon="arrow-forward"
          variant="primary"
          size="large"
          fullWidth
          onPress={onNext}
          disabled={!canProceed}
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

      {showDatePicker && (
        <DateTimePicker
          value={state.dueDate}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "calendar"}
          themeVariant={isDark ? "dark" : "light"}
          onChange={(_event, selectedDate) => {
            if (Platform.OS !== "ios") {
              setShowDatePicker(false);
            }
            if (selectedDate) {
              actions.updateField("dueDate", selectedDate);
            }
          }}
          style={{
            backgroundColor: colors.surface,
            marginHorizontal: 20,
            borderRadius: 16,
          }}
        />
      )}
    </View>
  );
}


