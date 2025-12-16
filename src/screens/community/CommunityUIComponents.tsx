/**
 * Community UI Components
 * 
 * Reusable UI components and rendering functions for the community screen.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CommunityPost, RoomListing, RoommateSearch, MarketplaceItem, CommunityEvent } from '../../types';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

// Community categories - Bold Design System colors
export const COMMUNITY_CATEGORIES = [
  { id: "feed", label: "Feed", icon: "home", color: "#10B981", bgColor: "#10B981" },
  { id: "marketplace", label: "Marketplace", icon: "bag", color: "#F59E0B", bgColor: "#F59E0B" },
  { id: "housing", label: "Housing", icon: "home", color: "#8B5CF6", bgColor: "#8B5CF6" },
  { id: "roommates", label: "Roommates", icon: "people", color: "#EC4899", bgColor: "#EC4899" },
  { id: "events", label: "Events", icon: "calendar", color: "#06B6D4", bgColor: "#06B6D4" },
  { id: "leaderboard", label: "Leaderboard", icon: "trophy", color: "#F59E0B", bgColor: "#F59E0B" },
  { id: "saved", label: "Saved", icon: "bookmark", color: "#F59E0B", bgColor: "#F59E0B" },
];

interface CategoryTabProps {
  category: typeof COMMUNITY_CATEGORIES[0];
  isActive: boolean;
  onPress: () => void;
  isDark: boolean;
}

export const CategoryTab: React.FC<CategoryTabProps> = ({ category, isActive, onPress, isDark }) => {
  const getAdjustedCategoryColor = (color: string) => {
    if (!isDark) return color;
    
    const darkModeMap: Record<string, string> = {
      '#10B981': '#34D399', // Green -> Softer green
      '#F59E0B': '#FCD34D', // Amber -> Softer amber
      '#8B5CF6': '#A78BFA', // Purple -> Softer purple
      '#EC4899': '#F472B6', // Pink -> Softer pink
      '#06B6D4': '#22D3EE', // Cyan -> Softer cyan
      '#84CC16': '#BEF264', // Lime -> Softer lime
    };
    
    return darkModeMap[color] || color;
  };

  const adjustedColor = getAdjustedCategoryColor(category.color);

  return (
    <TouchableOpacity
      style={[
        styles.categoryTab,
        isActive && { backgroundColor: adjustedColor }
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`${category.label} category`}
      accessibilityState={{ selected: isActive }}
      accessibilityHint={`Tap to view ${category.label} content`}
    >
      <Ionicons
        name={category.icon as any}
        size={16} // Reduced from 20 for more compact design
        color={isActive ? '#FFFFFF' : adjustedColor}
      />
      <Text style={[
        styles.categoryLabel,
        { color: isActive ? '#FFFFFF' : adjustedColor }
      ]}>
        {category.label}
      </Text>
    </TouchableOpacity>
  );
};

export const renderCategoryTabs = (
  selectedCategory: string,
  setSelectedCategory: (category: string) => void,
  isDark: boolean
) => (
  <View style={styles.tabWrapper}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tabContainer}
      bounces={false}
    >
      {COMMUNITY_CATEGORIES.map((category) => (
        <CategoryTab
          key={category.id}
          category={category}
          isActive={selectedCategory === category.id}
          onPress={() => setSelectedCategory(category.id)}
          isDark={isDark}
        />
      ))}
    </ScrollView>
  </View>
);

// ✅ REMOVED: UnifiedFeedCard - replaced with InstagramStyleFeedCard for consistency

const styles = StyleSheet.create({
  tabWrapper: {
    width: '100%',
    overflow: 'hidden',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 6, // Reduced from 12 to save space
    backgroundColor: 'transparent',
    paddingRight: 16, // Ensure last tab is fully visible
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10, // Reduced from 14
    paddingVertical: 6, // Reduced from 10
    marginRight: 6, // Reduced from 8 for tighter spacing
    borderRadius: 18, // Slightly reduced from 20
    borderWidth: 1.5,
    borderColor: 'transparent',
    minHeight: 32, // Reduced from 40 - still maintains good touch target
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  categoryLabel: {
    marginLeft: 5, // Reduced from 6
    fontSize: 12, // Reduced from 13
    fontWeight: '700',
    letterSpacing: 0.2, // Reduced from 0.3
  },
  // ✅ REMOVED: UnifiedFeedCard styles - no longer needed
});
