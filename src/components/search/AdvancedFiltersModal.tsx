/**
 * Advanced Filters Modal Component
 * 
 * Provides advanced filtering options: date range, amount range, categories, etc.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import {
  SearchFilters,
  DateRange,
  AmountRange,
  getDateRangePresets,
} from '../../utils/searchAndFilter';
import DateTimePicker from '@react-native-community/datetimepicker';

interface AdvancedFiltersModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: SearchFilters) => void;
  initialFilters?: SearchFilters;
  availableCategories?: string[];
  showDateRange?: boolean;
  showAmountRange?: boolean;
  showCategoryFilter?: boolean;
  showStatusFilter?: boolean;
  availableStatuses?: string[];
  showAssigneesFilter?: boolean;
  availableAssignees?: Array<{ id: string; name: string }>;
  amountRangeLabel?: string; // For customizing label (e.g., "Points Range" instead of "Amount Range")
}

export default function AdvancedFiltersModal({
  visible,
  onClose,
  onApply,
  initialFilters = {},
  availableCategories = [],
  showDateRange = true,
  showAmountRange = true,
  showCategoryFilter = true,
  showStatusFilter = false,
  availableStatuses = [],
  showAssigneesFilter = false,
  availableAssignees = [],
  amountRangeLabel = 'Amount Range',
}: AdvancedFiltersModalProps) {
  const { colors, isDark } = useTheme();
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [showDatePicker, setShowDatePicker] = useState<'start' | 'end' | null>(null);
  const [selectedDatePreset, setSelectedDatePreset] = useState<string | null>(null);

  const datePresets = getDateRangePresets();

  const handleDatePresetSelect = (presetId: string) => {
    const preset = datePresets.find((p) => p.id === presetId);
    if (preset) {
      const range = preset.getRange();
      setFilters({ ...filters, dateRange: range });
      setSelectedDatePreset(presetId);
    }
  };

  const handleApply = () => {
    onApply(filters);
    onClose();
  };

  const handleClear = () => {
    const clearedFilters: SearchFilters = {};
    if (showAssigneesFilter) {
      clearedFilters.assignees = [];
    }
    setFilters(clearedFilters);
    setSelectedDatePreset(null);
  };

  const hasActiveFilters =
    filters.dateRange ||
    filters.amountRange ||
    (filters.categories && filters.categories.length > 0) ||
    (filters.status && filters.status.length > 0) ||
    (filters.assignees && filters.assignees.length > 0);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContent,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Advanced Filters
            </Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Date Range */}
            {showDateRange && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Date Range
                </Text>

                {/* Date Presets */}
                <View style={styles.presetContainer}>
                  {datePresets.map((preset) => (
                    <Pressable
                      key={preset.id}
                      onPress={() => handleDatePresetSelect(preset.id)}
                      style={[
                        styles.presetButton,
                        {
                          backgroundColor:
                            selectedDatePreset === preset.id
                              ? colors.primary
                              : isDark
                              ? '#1F2937'
                              : '#F3F4F6',
                          borderColor:
                            selectedDatePreset === preset.id
                              ? colors.primary
                              : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          {
                            color:
                              selectedDatePreset === preset.id
                                ? 'white'
                                : colors.textPrimary,
                          },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {/* Custom Date Range */}
                <View style={styles.dateInputContainer}>
                  <Pressable
                    onPress={() => setShowDatePicker('start')}
                    style={[
                      styles.dateInput,
                      {
                        backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: colors.textPrimary }}>
                      {filters.dateRange?.start
                        ? filters.dateRange.start.toLocaleDateString()
                        : 'Start Date'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setShowDatePicker('end')}
                    style={[
                      styles.dateInput,
                      {
                        backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: colors.textPrimary }}>
                      {filters.dateRange?.end
                        ? filters.dateRange.end.toLocaleDateString()
                        : 'End Date'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Amount/Points Range */}
            {showAmountRange && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  {amountRangeLabel}
                </Text>
                <View style={styles.amountInputContainer}>
                  <TextInput
                    style={[
                      styles.amountInput,
                      {
                        backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
                        color: colors.textPrimary,
                        borderColor: colors.border,
                      },
                    ]}
                    placeholder="Min"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="numeric"
                    value={
                      filters.amountRange?.min?.toString() || ''
                    }
                    onChangeText={(text) => {
                      const min = parseFloat(text) || 0;
                      setFilters({
                        ...filters,
                        amountRange: {
                          min,
                          max: filters.amountRange?.max || 10000,
                        },
                      });
                    }}
                  />
                  <Text style={{ color: colors.textSecondary, marginHorizontal: 8 }}>
                    to
                  </Text>
                  <TextInput
                    style={[
                      styles.amountInput,
                      {
                        backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
                        color: colors.textPrimary,
                        borderColor: colors.border,
                      },
                    ]}
                    placeholder="Max"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="numeric"
                    value={
                      filters.amountRange?.max?.toString() || ''
                    }
                    onChangeText={(text) => {
                      const max = parseFloat(text) || 10000;
                      setFilters({
                        ...filters,
                        amountRange: {
                          min: filters.amountRange?.min || 0,
                          max,
                        },
                      });
                    }}
                  />
                </View>
              </View>
            )}

            {/* Categories */}
            {showCategoryFilter && availableCategories.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Categories
                </Text>
                <View style={styles.chipContainer}>
                  {availableCategories.map((category) => {
                    const isSelected = filters.categories?.includes(category);
                    return (
                      <Pressable
                        key={category}
                        onPress={() => {
                          const current = filters.categories || [];
                          setFilters({
                            ...filters,
                            categories: isSelected
                              ? current.filter((c) => c !== category)
                              : [...current, category],
                          });
                        }}
                        style={[
                          styles.categoryChip,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : isDark
                              ? '#1F2937'
                              : '#F3F4F6',
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            {
                              color: isSelected ? 'white' : colors.textPrimary,
                            },
                          ]}
                        >
                          {category}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Assignees */}
            {showAssigneesFilter && availableAssignees.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Assigned To
                </Text>
                <View style={styles.chipContainer}>
                  {availableAssignees.map((assignee) => {
                    const isSelected = filters.assignees?.includes(assignee.id);
                    return (
                      <Pressable
                        key={assignee.id}
                        onPress={() => {
                          const current = filters.assignees || [];
                          setFilters({
                            ...filters,
                            assignees: isSelected
                              ? current.filter((a) => a !== assignee.id)
                              : [...current, assignee.id],
                          });
                        }}
                        style={[
                          styles.categoryChip,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : isDark
                              ? '#1F2937'
                              : '#F3F4F6',
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            {
                              color: isSelected ? 'white' : colors.textPrimary,
                            },
                          ]}
                        >
                          {assignee.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Status */}
            {showStatusFilter && availableStatuses.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Status
                </Text>
                <View style={styles.chipContainer}>
                  {availableStatuses.map((status) => {
                    const isSelected = filters.status?.includes(status);
                    return (
                      <Pressable
                        key={status}
                        onPress={() => {
                          const current = filters.status || [];
                          setFilters({
                            ...filters,
                            status: isSelected
                              ? current.filter((s) => s !== status)
                              : [...current, status],
                          });
                        }}
                        style={[
                          styles.categoryChip,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : isDark
                              ? '#1F2937'
                              : '#F3F4F6',
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            {
                              color: isSelected ? 'white' : colors.textPrimary,
                            },
                          ]}
                        >
                          {status}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            {hasActiveFilters && (
              <Pressable
                onPress={handleClear}
                style={[styles.clearButton, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textSecondary }}>Clear All</Text>
              </Pressable>
            )}
            <Pressable
              onPress={handleApply}
              style={[styles.applyButton, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.applyButtonText}>Apply Filters</Text>
            </Pressable>
          </View>

          {/* Date Picker */}
          {showDatePicker && (
            <DateTimePicker
              value={
                showDatePicker === 'start'
                  ? filters.dateRange?.start || new Date()
                  : filters.dateRange?.end || new Date()
              }
              mode="date"
              display="default"
              onChange={(event, date) => {
                if (date) {
                  const range = filters.dateRange || {
                    start: new Date(),
                    end: new Date(),
                  };
                  setFilters({
                    ...filters,
                    dateRange: {
                      ...range,
                      [showDatePicker === 'start' ? 'start' : 'end']: date,
                    },
                  });
                }
                setShowDatePicker(null);
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '90%',
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  presetContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  presetButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dateInputContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dateInput: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amountInput: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  clearButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  applyButton: {
    flex: 2,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});

