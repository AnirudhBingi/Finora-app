/**
 * Filter Chips Component
 * 
 * Displays filter options as chips that can be selected/deselected.
 */

import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export interface FilterChip {
  id: string;
  label: string;
  icon?: string;
  active?: boolean;
}

interface FilterChipsProps {
  filters: FilterChip[];
  onFilterPress: (filterId: string) => void;
  showClearAll?: boolean;
  onClearAll?: () => void;
}

export default function FilterChips({
  filters,
  onFilterPress,
  showClearAll = false,
  onClearAll,
}: FilterChipsProps) {
  const { colors, isDark } = useTheme();

  const activeCount = filters.filter((f) => f.active).length;

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {filters.map((filter) => (
          <Pressable
            key={filter.id}
            onPress={() => onFilterPress(filter.id)}
            style={[
              styles.chip,
              {
                backgroundColor: filter.active
                  ? colors.primary
                  : isDark
                  ? '#1F2937'
                  : '#F3F4F6',
                borderColor: filter.active ? colors.primary : colors.border,
              },
            ]}
          >
            {filter.icon && (
              <Ionicons
                name={filter.icon as any}
                size={16}
                color={filter.active ? 'white' : colors.textSecondary}
                style={styles.icon}
              />
            )}
            <Text
              style={[
                styles.label,
                {
                  color: filter.active ? 'white' : colors.textPrimary,
                },
              ]}
            >
              {filter.label}
            </Text>
          </Pressable>
        ))}

        {showClearAll && activeCount > 0 && onClearAll && (
          <Pressable
            onPress={onClearAll}
            style={[
              styles.chip,
              styles.clearChip,
              {
                backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Clear ({activeCount})
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  clearChip: {
    borderStyle: 'dashed',
  },
  icon: {
    marginRight: 0,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
});

