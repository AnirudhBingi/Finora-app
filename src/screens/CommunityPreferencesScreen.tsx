import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function CommunityPreferencesScreen() {
  const { colors, isDark } = useTheme();
  const { settings, setSettings, deleteCommunitySearch, saveCommunitySearch } = useUserStore();
  const insets = useSafeAreaInsets();
  
  const prefs = settings.communityPreferences || { 
    defaultCity: '', 
    defaultTab: 'feed', 
    savedSearches: [] 
  };

  const [newSearchName, setNewSearchName] = useState('');
  const [selectedTab, setSelectedTab] = useState<'feed' | 'members' | 'leaderboard' | 'marketplace' | 'rooms'>('feed');

  const CommunitySection = ({ 
    title, 
    icon, 
    children, 
    color = colors.primary 
  }: {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    children: React.ReactNode;
    color?: string;
  }) => (
    <Animated.View 
      entering={FadeInUp}
      className="mb-4"
      style={{ backgroundColor: colors.surface, borderRadius: 16 }}
    >
      <View className="p-4 flex-row items-center">
        <View 
          className="w-10 h-10 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: color + '20' }}
        >
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
          {title}
        </Text>
      </View>
      
      <View className="px-4 pb-4">
        {children}
      </View>
    </Animated.View>
  );

  const CommunityItem = ({ 
    title, 
    description, 
    onPress,
    icon,
    iconColor = colors.primary,
    showChevron = true
  }: {
    title: string;
    description?: string;
    onPress?: () => void;
    icon?: keyof typeof Ionicons.glyphMap;
    iconColor?: string;
    showChevron?: boolean;
  }) => (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700"
      style={{ borderColor: colors.border }}
    >
      <View className="flex-row items-center flex-1">
        {icon && (
          <View 
            className="w-8 h-8 rounded-full items-center justify-center mr-3"
            style={{ backgroundColor: iconColor + '20' }}
          >
            <Ionicons name={icon} size={16} color={iconColor} />
          </View>
        )}
        <View className="flex-1">
          <Text className="font-medium" style={{ color: colors.textPrimary }}>
            {title}
          </Text>
          {description && (
            <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
              {description}
            </Text>
          )}
        </View>
      </View>
      
      {showChevron && (
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      )}
    </Pressable>
  );

  const TabSelector = () => (
    <View className="mb-4">
      <Text className="text-sm font-medium mb-3" style={{ color: colors.textSecondary }}>
        Default Tab
      </Text>
      <View className="flex-row gap-2 flex-wrap">
        {(['feed', 'members', 'leaderboard', 'marketplace', 'rooms'] as const).map(tab => (
          <Pressable 
            key={tab} 
            onPress={() => setSettings({ communityPreferences: { ...prefs, defaultTab: tab } as any })}
            className="py-2 px-4 rounded-xl"
            style={{ 
              backgroundColor: prefs.defaultTab === tab ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: prefs.defaultTab === tab ? colors.primary : colors.border
            }}
          >
            <Text 
              className="font-medium text-sm"
              style={{ 
                color: prefs.defaultTab === tab ? colors.textInverse : colors.textPrimary
              }}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const handleSaveSearch = () => {
    if (!newSearchName.trim()) {
      Alert.alert('Error', 'Please enter a search name');
      return;
    }
    
    saveCommunitySearch({
      name: newSearchName.trim(),
      tab: selectedTab,
      filters: {}
    });
    
    setNewSearchName('');
    setSelectedTab('feed');
    Alert.alert('Success', 'Search saved successfully!');
  };

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background,
      paddingTop: insets.top 
    }}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <Pressable 
          onPress={() => {/* navigation.goBack() */}} 
          className="mr-4 p-2 rounded-full"
          style={{ backgroundColor: colors.surface }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
            Community Preferences
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            Customize your community experience
          </Text>
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Default Settings */}
        <CommunitySection
          title="Default Settings"
          icon="settings"
          color={colors.primary}
        >
          <TabSelector />
          
          <View className="mb-4">
            <Text className="text-sm font-medium mb-3" style={{ color: colors.textSecondary }}>
              Default City
            </Text>
            <TextInput
              value={prefs.defaultCity}
              onChangeText={(text) => setSettings({ communityPreferences: { ...prefs, defaultCity: text } as any })}
              placeholder="Enter your default city"
              placeholderTextColor={colors.textTertiary}
              className="py-3 px-4 rounded-xl"
              style={{ 
                backgroundColor: colors.input,
                borderWidth: 1,
                borderColor: colors.border,
                color: colors.textPrimary
              }}
            />
          </View>
        </CommunitySection>

        {/* Saved Searches */}
        <CommunitySection
          title="Saved Searches"
          icon="bookmark"
          color={colors.secondary}
        >
          {(prefs.savedSearches || []).length > 0 ? (
            (prefs.savedSearches || []).map((search) => (
              <View key={search.id} className="flex-row items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
                <View className="flex-row items-center flex-1">
                  <View 
                    className="w-8 h-8 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: colors.secondary + '20' }}
                  >
                    <Ionicons name="search" size={16} color={colors.secondary} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-medium" style={{ color: colors.textPrimary }}>
                      {search.name}
                    </Text>
                    <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                      Tab: {search.tab.charAt(0).toUpperCase() + search.tab.slice(1)}
                    </Text>
                  </View>
                </View>
                
                <Pressable
                  onPress={() => Alert.alert(
                    'Delete Search',
                    `Are you sure you want to delete "${search.name}"?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { 
                        text: 'Delete', 
                        style: 'destructive',
                        onPress: () => deleteCommunitySearch(search.id)
                      }
                    ]
                  )}
                  className="px-3 py-1 rounded-full"
                  style={{ backgroundColor: colors.error + '20' }}
                >
                  <Text className="text-xs font-medium" style={{ color: colors.error }}>
                    Delete
                  </Text>
                </Pressable>
              </View>
            ))
          ) : (
            <View className="py-8 items-center">
              <Ionicons name="bookmark-outline" size={48} color={colors.textTertiary} />
              <Text className="text-lg font-medium mt-4" style={{ color: colors.textSecondary }}>
                No saved searches
              </Text>
              <Text className="text-sm text-center mt-2" style={{ color: colors.textTertiary }}>
                Save your favorite community searches to access them quickly
              </Text>
            </View>
          )}
        </CommunitySection>

        {/* Add New Search */}
        <CommunitySection
          title="Add New Search"
          icon="add-circle"
          color={colors.success}
        >
          <View className="mb-4">
            <Text className="text-sm font-medium mb-3" style={{ color: colors.textSecondary }}>
              Search Name
            </Text>
            <TextInput
              value={newSearchName}
              onChangeText={setNewSearchName}
              placeholder="Enter search name"
              placeholderTextColor={colors.textTertiary}
              className="py-3 px-4 rounded-xl mb-4"
              style={{ 
                backgroundColor: colors.input,
                borderWidth: 1,
                borderColor: colors.border,
                color: colors.textPrimary
              }}
            />
            
            <Text className="text-sm font-medium mb-3" style={{ color: colors.textSecondary }}>
              Tab
            </Text>
            <View className="flex-row gap-2 flex-wrap mb-4">
              {(['feed', 'members', 'leaderboard', 'marketplace', 'rooms'] as const).map(tab => (
                <Pressable 
                  key={tab} 
                  onPress={() => setSelectedTab(tab)}
                  className="py-2 px-4 rounded-xl"
                  style={{ 
                    backgroundColor: selectedTab === tab ? colors.success : colors.surface,
                    borderWidth: 1,
                    borderColor: selectedTab === tab ? colors.success : colors.border
                  }}
                >
                  <Text 
                    className="font-medium text-sm"
                    style={{ 
                      color: selectedTab === tab ? colors.textInverse : colors.textPrimary
                    }}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
            
            <Pressable
              onPress={handleSaveSearch}
              className="py-3 px-6 rounded-xl items-center"
              style={{ backgroundColor: colors.success }}
            >
              <Text className="text-white font-semibold">
                Save Search
              </Text>
            </Pressable>
          </View>
        </CommunitySection>

        {/* Community Features */}
        <CommunitySection
          title="Community Features"
          icon="people"
          color={colors.accent}
        >
          <CommunityItem
            title="Show in Community Directory"
            description="Allow others to find you in community searches"
            icon="person"
            iconColor={colors.accent}
            showChevron={false}
          />
          
          <CommunityItem
            title="Activity Visibility"
            description="Control who can see your community activity"
            icon="eye"
            iconColor={colors.accent}
          />
          
          <CommunityItem
            title="Notification Preferences"
            description="Manage community-related notifications"
            icon="notifications"
            iconColor={colors.accent}
          />
        </CommunitySection>
      </ScrollView>
    </View>
  );
}


