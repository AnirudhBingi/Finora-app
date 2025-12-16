// Reminder Configuration Component
import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Switch,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';

interface ReminderConfigProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  date: Date;
  onDateChange: (date: Date) => void;
  urgency?: 'gentle' | 'normal' | 'urgent';
  onUrgencyChange?: (urgency: 'gentle' | 'normal' | 'urgent') => void;
  amount?: number;
  currency?: string;
}

export default function ReminderConfig({
  enabled,
  onToggle,
  date,
  onDateChange,
  urgency = 'gentle',
  onUrgencyChange,
  amount,
  currency = 'USD',
}: ReminderConfigProps) {
  const { colors, isDark } = useTheme();
  const [showDatePicker, setShowDatePicker] = useState(false);

  const getUrgencyIcon = (level: string) => {
    switch (level) {
      case 'gentle':
        return 'happy-outline';
      case 'normal':
        return 'notifications-outline';
      case 'urgent':
        return 'alert-circle-outline';
      default:
        return 'notifications-outline';
    }
  };

  const getUrgencyColor = (level: string) => {
    switch (level) {
      case 'gentle':
        return colors.success;
      case 'normal':
        return colors.primary;
      case 'urgent':
        return colors.error || '#EF4444';
      default:
        return colors.primary;
    }
  };

  const formatDate = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return `Today at ${date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })}`;
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow at ${date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })}`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios'); // Keep open on iOS
    if (selectedDate) {
      onDateChange(selectedDate);
    }
  };

  return (
    <BoldCard style={styles.container}>
      {/* Header with Toggle */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: `${colors.primary}20` },
            ]}
          >
            <Ionicons name="notifications" size={20} color={colors.primary} />
          </View>
          <View style={styles.headerText}>
            <Text
              style={[
                styles.title,
                { color: isDark ? '#FFFFFF' : '#111827' },
              ]}
            >
              Payment Reminder
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: isDark ? '#9CA3AF' : '#6B7280' },
              ]}
            >
              {enabled ? 'Enabled' : 'Disabled'}
            </Text>
          </View>
        </View>
        <Switch
          value={enabled}
          onValueChange={onToggle}
          trackColor={{
            false: isDark ? '#374151' : '#D1D5DB',
            true: `${colors.primary}80`,
          }}
          thumbColor={enabled ? colors.primary : '#F3F4F6'}
          ios_backgroundColor={isDark ? '#374151' : '#D1D5DB'}
        />
      </View>

      {/* Reminder Details (when enabled) */}
      {enabled && (
        <View style={styles.detailsContainer}>
          {/* Date Selector */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#F3F4F6' : '#111827' },
              ]}
            >
              Reminder Date & Time
            </Text>
            <Pressable
              onPress={() => setShowDatePicker(true)}
              style={[
                styles.dateButton,
                {
                  backgroundColor: isDark ? '#374151' : '#F3F4F6',
                  borderColor: isDark ? '#4B5563' : '#D1D5DB',
                },
              ]}
            >
              <Ionicons
                name="calendar"
                size={20}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.dateText,
                  { color: isDark ? '#FFFFFF' : '#111827' },
                ]}
              >
                {formatDate(date)}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={isDark ? '#9CA3AF' : '#6B7280'}
              />
            </Pressable>
          </View>

          {/* Date Picker */}
          {showDatePicker && (
            <View style={styles.datePickerContainer}>
              <DateTimePicker
                value={date}
                mode="datetime"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
                minimumDate={new Date()}
              />
              {Platform.OS === 'ios' && (
                <Pressable
                  onPress={() => setShowDatePicker(false)}
                  style={[
                    styles.doneButton,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <Text style={styles.doneButtonText}>Done</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Urgency Selector (if provided) */}
          {onUrgencyChange && (
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#F3F4F6' : '#111827' },
                ]}
              >
                Reminder Type
              </Text>
              <View style={styles.urgencyOptions}>
                {['gentle', 'normal', 'urgent'].map((level) => (
                  <Pressable
                    key={level}
                    onPress={() =>
                      onUrgencyChange(level as 'gentle' | 'normal' | 'urgent')
                    }
                    style={[
                      styles.urgencyOption,
                      {
                        backgroundColor:
                          urgency === level
                            ? `${getUrgencyColor(level)}20`
                            : isDark
                            ? '#374151'
                            : '#F3F4F6',
                        borderColor:
                          urgency === level
                            ? getUrgencyColor(level)
                            : isDark
                            ? '#4B5563'
                            : '#D1D5DB',
                      },
                    ]}
                  >
                    <Ionicons
                      name={getUrgencyIcon(level)}
                      size={24}
                      color={
                        urgency === level
                          ? getUrgencyColor(level)
                          : isDark
                          ? '#9CA3AF'
                          : '#6B7280'
                      }
                    />
                    <Text
                      style={[
                        styles.urgencyLabel,
                        {
                          color:
                            urgency === level
                              ? getUrgencyColor(level)
                              : isDark
                              ? '#F3F4F6'
                              : '#374151',
                          fontWeight: urgency === level ? '700' : '600',
                        },
                      ]}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Reminder Preview */}
          {amount && (
            <View
              style={[
                styles.previewContainer,
                {
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderColor: isDark ? '#4B5563' : '#E5E7EB',
                },
              ]}
            >
              <Ionicons
                name="chatbubble-ellipses"
                size={20}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.previewText,
                  { color: isDark ? '#D1D5DB' : '#4B5563' },
                ]}
              >
                {urgency === 'gentle'
                  ? `Hey! Just a friendly reminder about your ${currency} ${amount.toFixed(
                      2
                    )} payment. No rush! 😊`
                  : urgency === 'normal'
                  ? `Reminder: You have a ${currency} ${amount.toFixed(
                      2
                    )} payment pending. Consider settling up when convenient.`
                  : `Important: Your ${currency} ${amount.toFixed(
                      2
                    )} payment is due. Please settle up soon.`}
              </Text>
            </View>
          )}

          {/* Quick Date Presets */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#F3F4F6' : '#111827' },
              ]}
            >
              Quick Select
            </Text>
            <View style={styles.presetButtons}>
              {[
                { label: 'In 1 hour', hours: 1 },
                { label: 'Tomorrow', hours: 24 },
                { label: 'In 3 days', hours: 72 },
                { label: 'In 1 week', hours: 168 },
              ].map((preset) => (
                <Pressable
                  key={preset.label}
                  onPress={() => {
                    const newDate = new Date();
                    newDate.setHours(newDate.getHours() + preset.hours);
                    onDateChange(newDate);
                  }}
                  style={[
                    styles.presetButton,
                    {
                      backgroundColor: isDark ? '#374151' : '#E5E7EB',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetButtonText,
                      { color: colors.primary },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      )}
    </BoldCard>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
  },
  detailsContainer: {
    marginTop: 20,
    gap: 16,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  dateText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  datePickerContainer: {
    marginVertical: 8,
  },
  doneButton: {
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  doneButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  urgencyOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  urgencyOption: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    gap: 6,
  },
  urgencyLabel: {
    fontSize: 13,
  },
  previewContainer: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    alignItems: 'flex-start',
  },
  previewText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  presetButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  presetButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

