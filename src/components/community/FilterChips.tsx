import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import * as Haptics from 'expo-haptics';

export interface Filter {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  count?: number;
}

interface FilterChipsProps {
  filters: Filter[];
  onFilterPress: (filterId: string) => void;
  onClearAll?: () => void;
}

export default function FilterChips({ filters, onFilterPress, onClearAll }: FilterChipsProps) {
  const { colors } = useTheme();
  const activeFilters = filters.filter(f => f.active);
  const hasActiveFilters = activeFilters.length > 1; // More than just "All"

  const handleFilterPress = (filterId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onFilterPress(filterId);
  };

  const handleClearAll = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onClearAll?.();
  };

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {filters.map((filter) => (
          <Pressable
            key={filter.id}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: filter.active ? colors.primary : colors.surface,
                borderColor: filter.active ? colors.primary : colors.border,
                opacity: pressed ? 0.7 : 1,
              }
            ]}
            onPress={() => handleFilterPress(filter.id)}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Filter by ${filter.label}`}
            accessibilityState={{ selected: filter.active }}
          >
            <Ionicons 
              name={filter.icon} 
              size={16} 
              color={filter.active ? '#FFFFFF' : colors.textSecondary} 
            />
            <Text 
              style={[
                styles.chipLabel,
                { color: filter.active ? '#FFFFFF' : colors.textPrimary }
              ]}
            >
              {filter.label}
            </Text>
            {filter.count !== undefined && filter.count > 0 && (
              <View style={[
                styles.countBadge,
                { backgroundColor: filter.active ? 'white' : colors.primary }
              ]}>
                <Text style={[
                  styles.countText,
                  { color: filter.active ? colors.primary : '#FFFFFF' }
                ]}>
                  {filter.count > 99 ? '99+' : filter.count}
                </Text>
              </View>
            )}
          </Pressable>
        ))}

        {hasActiveFilters && (
          <Pressable
            style={({ pressed }) => [
              styles.clearChip,
              { 
                backgroundColor: colors.error + '20',
                opacity: pressed ? 0.7 : 1,
              }
            ]}
            onPress={handleClearAll}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Clear all filters"
          >
            <Ionicons name="close-circle" size={16} color={colors.error} />
            <Text style={[styles.clearText, { color: colors.error }]}>
              Clear
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    minHeight: 36,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 4,
    minWidth: 20,
    alignItems: 'center',
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
  },
  clearChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    minHeight: 36,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

