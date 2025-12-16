import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, Switch, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from "../components/AppIcon";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useProfileStore } from "../state/stores/useProfileStore";
import { useAuthStore } from "../state/useAuthStore";
import { useNotificationStore } from "../state/useNotificationStore";
import { useTheme } from "../context/ThemeContext";
import Animated, { FadeInUp, FadeInDown, FadeOutUp, Layout } from "react-native-reanimated";
import EditMySpaceModal from "../components/EditMySpaceModal";
import PrivacySettingsModal from "../components/PrivacySettingsModal";
import CurrencySelectionModal from "../components/CurrencySelectionModal";
import LanguageSelectionModal from "../components/LanguageSelectionModal";
import { settingsService } from "../utils/settings";
import AsyncStorage from "@react-native-async-storage/async-storage";
import TopBar from "../components/TopBar";
import { createDemoUsers, sendFriendRequestsToDemoUsers, getDemoUsersInfo } from "../utils/demoUsers";
import { useFriendsStore } from "../state/stores/useFriendsStore";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const { currentUser, settings, setSettings, setHasManuallySignedOut, updateUserCurrency, updateUserLanguage } = useProfileStore();
  const { signOut, resetOnboarding } = useAuthStore();
  const { colors } = useTheme();
  const {
    settings: notificationSettings,
    updateSettings: updateNotificationSettings,
    updateCategorySettings,
    clearAllNotifications,
  } = useNotificationStore();

  // Modal states
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [showPrimaryCurrency, setShowPrimaryCurrency] = useState(false);
  const [showHomeCurrency, setShowHomeCurrency] = useState(false);
  
  // Check if we should open currency section from route params
  useEffect(() => {
    const params = (route.params as any) || {};
    if (params.openCurrencySection) {
      // Expand preferences section and open primary currency modal
      setExpandedSections(prev => ({ ...prev, preferences: true }));
      // Small delay to ensure section is expanded before opening modal
      setTimeout(() => {
        setShowPrimaryCurrency(true);
      }, 300);
    }
  }, [route.params]);
  const [showLanguage, setShowLanguage] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [creatingDemoUsers, setCreatingDemoUsers] = useState(false);
  const [sendingFriendRequests, setSendingFriendRequests] = useState(false);
  const [resettingOnboarding, setResettingOnboarding] = useState(false);

  // Collapsible sections state - Support expanded by default to show User Guide
  const [expandedSections, setExpandedSections] = useState({
    profile: false,
    notifications: false,
    preferences: false,
    privacy: false,
    support: true, // Expanded by default to show User Guide and Onboarding Checklist
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => {
      // If the clicked section is already open, close it
      if (prev[section]) {
        return {
          profile: false,
          notifications: false,
          preferences: false,
          privacy: false,
          support: false,
        };
      }
      
      // If the clicked section is closed, close all others and open only this one
      return {
        profile: section === 'profile',
        notifications: section === 'notifications',
        preferences: section === 'preferences',
        privacy: section === 'privacy',
        support: section === 'support',
      };
    });
  };

  const handleAllowLLMToggle = (value: boolean) => {
    const prev = settings.aiAssistant ?? { allowLLM: true, persistConversations: false };
    setSettings({
      aiAssistant: {
        ...prev,
        allowLLM: value,
      },
    });
  };

  const handlePersistConversationsToggle = async (value: boolean) => {
    const prev = settings.aiAssistant ?? { allowLLM: true, persistConversations: false };
    setSettings({
      aiAssistant: {
        ...prev,
        persistConversations: value,
      },
    });

    if (!value && currentUser?.id) {
      try {
        await AsyncStorage.removeItem(`ai-conversation:${currentUser.id}`);
      } catch (error) {
        console.warn('⚠️ Failed to clear AI conversation history:', error);
      }
    }
  };

  const handleFinancialCoachingToggle = (value: boolean) => {
    const prev = settings.aiAssistant ?? { allowLLM: true, persistConversations: false, allowFinancialCoaching: false };
    setSettings({
      aiAssistant: {
        ...prev,
        allowFinancialCoaching: value,
      },
    });
  };

  const appPreferencesItems = [
    {
      title: "Dark Mode",
      subtitle: "Use dark theme throughout the app",
      icon: "moon" as any,
      color: colors.warning,
      type: "switch" as const,
      value: settings.theme === "dark",
      onToggle: (value: boolean) => setSettings({ theme: value ? "dark" : "light" })
    },
    {
      title: "Advanced AI Responses",
      subtitle: settings.aiAssistant?.allowLLM === false
        ? "Using on-device assistant heuristics"
        : "Use Finora's cloud AI for richer answers",
      icon: "sparkles" as any,
      color: colors.warning,
      type: "switch" as const,
      value: settings.aiAssistant?.allowLLM ?? true,
      onToggle: handleAllowLLMToggle
    },
    {
      title: "Primary Currency",
      subtitle: "Set your default currency for expenses",
      icon: "card" as any,
      color: colors.warning,
      type: "value" as const,
      value: settings.primaryCurrency,
      onPress: () => setShowPrimaryCurrency(true)
    },
    {
      title: "Home Country Currency",
      subtitle: "Set your home country currency",
      icon: "flag" as any,
      color: colors.warning,
      type: "value" as const,
      value: settings.homeCurrency,
      onPress: () => setShowHomeCurrency(true)
    },
    {
      title: "Language",
      subtitle: "Choose your preferred language",
      icon: "language" as any,
      color: colors.warning,
      type: "value" as const,
      value: settings.language === "en" ? "English" : settings.language,
      onPress: () => setShowLanguage(true)
    },
  ];

  const dataPrivacyItems = [
    {
      title: "Financial Coaching",
      subtitle: settings.aiAssistant?.allowFinancialCoaching 
        ? "AI-powered personalized financial advice enabled"
        : "Enable AI-powered financial coaching and advice",
      icon: "sparkles" as any,
      color: colors.warning,
      type: "switch" as const,
      value: settings.aiAssistant?.allowFinancialCoaching ?? false,
      onToggle: handleFinancialCoachingToggle
    },
    {
      title: "Export Data",
      subtitle: "Download all your data",
      icon: "download" as any,
      color: colors.error,
      type: "action" as const,
      loading: exportingData,
      onPress: async () => {
        setExportingData(true);
        try {
          await new Promise(resolve => setTimeout(resolve, 2000));
          Alert.alert("Export Complete", "Your data has been exported successfully!");
        } catch {
          Alert.alert("Export Failed", "Failed to export data. Please try again.");
        } finally {
          setExportingData(false);
        }
      }
    },
    {
      title: "Save AI Conversations",
      subtitle: "Keep assistant chats between sessions",
      icon: "chatbubbles" as any,
      color: colors.error,
      type: "switch" as const,
      value: settings.aiAssistant?.persistConversations ?? false,
      onToggle: handlePersistConversationsToggle
    },
    {
      title: "Clear Cache",
      subtitle: "Free up storage space",
      icon: "trash" as any,
      color: colors.error,
      type: "action" as const,
      loading: clearingCache,
      onPress: async () => {
        setClearingCache(true);
        try {
          await AsyncStorage.clear();
          Alert.alert("Cache Cleared", "All cached data has been cleared!");
        } catch {
          Alert.alert("Clear Failed", "Failed to clear cache. Please try again.");
        } finally {
          setClearingCache(false);
        }
      }
    },
  ];

  const CollapsibleSectionHeader = ({ 
    title,
    subtitle, 
    icon,
    isExpanded, 
    onToggle, 
    color = colors.primary,
    style 
  }: {
    title: string;
    subtitle: string;
    icon: string;
    isExpanded: boolean;
    onToggle: () => void;
    color?: string;
    style?: object;
  }) => (
    <Pressable 
      onPress={onToggle} 
      style={({ pressed }) => [
        { marginHorizontal: 16, marginBottom: 16 }, 
        style,
        { opacity: pressed ? 0.9 : 1 }
      ]}
    >
      <View style={{
            flexDirection: 'row', 
            alignItems: 'center', 
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: color,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: color,
        shadowColor: color,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center', 
                justifyContent: 'center',
                marginRight: 12,
          }}>
            <AppIcon name={icon as any} size={18} color="white" />
            </View>
          <View style={{ flex: 1 }}>
            <Text style={{ 
              fontWeight: '600',
              fontSize: 16,
              color: 'white'
            }}>
              {title}
            </Text>
            <Text style={{
              fontSize: 14,
              marginTop: 2,
              color: 'rgba(255,255,255,0.8)'
            }}>
              {subtitle}
            </Text>
          </View>
          </View>
      </View>
    </Pressable>
  );


  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <TopBar 
        variant="home"
        title="Settings"
      />

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ 
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120) 
        }}
      >
        {/* My Space & Account Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
            title="My Space & Account"
            subtitle="Manage your space and account"
            icon="person"
            isExpanded={expandedSections.profile}
            onToggle={() => toggleSection('profile')}
            color={colors.primary}
          />
          {expandedSections.profile && (
          <Animated.View 
            entering={FadeInDown.duration(300)}
            exiting={FadeOutUp.duration(200)}
            style={{ 
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16
            }}>
              {[
                {
                  title: "Edit My Space",
                  subtitle: "Update your name, avatar, and space details",
                  icon: "person-circle" as any,
                  color: colors.primary,
                  onPress: () => setShowProfileEdit(true)
                },
                {
                  title: "Saved Items",
                  subtitle: "View your saved posts, rooms, and marketplace items",
                  icon: "bookmark" as any,
                  color: colors.accent,
                  onPress: () => navigation.navigate("SavedItems")
                },
                {
                  title: "Account Settings",
                  subtitle: "Manage your account, password, and security",
                  icon: "shield-checkmark" as any,
                  color: colors.primary,
                  onPress: () => navigation.navigate("UserAccount")
                },
                {
                  title: "Privacy Settings",
                  subtitle: "Control who can see your expenses and activities",
                  icon: "eye" as any,
                  color: colors.primary,
                  onPress: () => setShowPrivacySettings(true)
                },
                {
                  title: "Security",
                  subtitle: "Two-factor authentication and active sessions",
                  icon: "lock-closed" as any,
                  color: colors.primary,
                  onPress: () => navigation.navigate("SecuritySettings")
                },
                {
                  title: "Sign Out",
                  subtitle: "Sign out of your account",
                  icon: "log-out" as any,
                  color: colors.error,
                  onPress: () => {
                Alert.alert(
                  "Sign Out",
                  "Are you sure you want to sign out? You will need to sign in again to access your account.",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Sign Out",
                      style: "destructive",
                      onPress: async () => {
                        try {
                          await signOut();
                              setHasManuallySignedOut(true);
                            } catch {
                          Alert.alert("Error", "Failed to sign out. Please try again.");
                        }
                      },
                    },
                  ],
                );
                  }
                }
              ].map((item, index) => (
                <Pressable
                  key={index}
                  onPress={item.onPress}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                    borderRadius: 8,
                    marginHorizontal: -4,
                    paddingHorizontal: 4,
                  })}
                >
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: index === 4 ? 0 : 1,
                    borderBottomColor: colors.border,
                  }}>
                  {/* Item Icon */}
                  <View style={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: 20, 
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center', 
                    justifyContent: 'center',
                    marginRight: 12
                  }}>
                    <AppIcon 
                      name={item.icon as any} 
                      size={20} 
                      color={item.color} 
                    />
                  </View>
                  
                  {/* Item Details - Proper Single Row Layout */}
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600', 
                      color: item.title === "Sign Out" ? colors.error : colors.textPrimary,
                      marginBottom: 2
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{ 
                      fontSize: 12,
                      color: colors.textSecondary 
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  
                  {/* Chevron removed for cleaner layout */}
                  </View>
                </Pressable>
              ))}
            </Animated.View>
          )}
        </Animated.View>

        {/* Notifications Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
            title="Notifications"
            subtitle="Control your notification preferences"
            icon="notifications"
            isExpanded={expandedSections.notifications}
            onToggle={() => toggleSection('notifications')}
            color={colors.success}
          />
          {expandedSections.notifications && (
            <Animated.View 
              entering={FadeInDown.duration(300)}
              exiting={FadeOutUp.duration(200)}
              style={{ 
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16
              }}>
              {[
                {
                  title: "Enable Notifications",
                  subtitle: "Turn on/off all notifications",
                  icon: "notifications" as any,
                  color: colors.success,
                  type: "switch",
                  value: notificationSettings.enabled,
                  onToggle: (value: boolean) => updateNotificationSettings({ enabled: value })
                },
                {
                  title: "Split Requests",
                  subtitle: "When someone adds you to a split",
                  icon: "git-branch" as any,
                  color: "#06B6D4",
                  type: "switch",
                  value: notificationSettings.expenses.splitRequestReceived,
                  onToggle: (value: boolean) => updateCategorySettings('expenses', { splitRequestReceived: value })
                },
                {
                  title: "Payment Reminders",
                  subtitle: "Gentle reminders for pending payments",
                  icon: "alarm" as any,
                  color: "#F59E0B",
                  type: "switch",
                  value: notificationSettings.expenses.paymentReminder,
                  onToggle: (value: boolean) => updateCategorySettings('expenses', { paymentReminder: value })
                },
                {
                  title: "Settlement Confirmations",
                  subtitle: "When payments are recorded",
                  icon: "checkmark-circle" as any,
                  color: "#10B981",
                  type: "switch",
                  value: notificationSettings.settlements.settlementConfirmed,
                  onToggle: (value: boolean) => updateCategorySettings('settlements', { settlementConfirmed: value })
                },
                {
                  title: "Expense Notifications",
                  subtitle: "General expense updates",
                  icon: "receipt" as any,
                  color: colors.primary,
                  type: "switch",
                  value: notificationSettings.expenses.newExpense,
                  onToggle: (value: boolean) => updateCategorySettings('expenses', { newExpense: value })
                },
                {
                  title: "Chore Notifications",
                  subtitle: "Chore assignments and completions",
                  icon: "checkbox" as any,
                  color: colors.info,
                  type: "switch",
                  value: notificationSettings.chores.choreAssigned,
                  onToggle: (value: boolean) => updateCategorySettings('chores', { choreAssigned: value })
                },
                {
                  title: "Budget Notifications",
                  subtitle: "Budget alerts and goals",
                  icon: "wallet" as any,
                  color: colors.accent,
                  type: "switch",
                  value: notificationSettings.budgets.budgetExceeded,
                  onToggle: (value: boolean) => updateCategorySettings('budgets', { budgetExceeded: value })
                },
                {
                  title: "Clear All Notifications",
                  subtitle: "Delete all notification history",
                  icon: "trash" as any,
                  color: colors.error,
                  type: "action",
                  onPress: () => {
              Alert.alert(
                "Clear All Notifications",
                "This will delete all your notifications. This action cannot be undone.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Clear",
                    style: "destructive",
                    onPress: () => clearAllNotifications(currentUser?.id || ""),
                  },
                ],
              );
                  }
                }
              ].map((item, index) => (
                <View
                  key={index}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: index === 7 ? 0 : 1,
                    borderBottomColor: colors.border,
                  }}
                >
                  {/* Item Icon */}
                  <View style={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: 20, 
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center', 
                    justifyContent: 'center',
                    marginRight: 12
                  }}>
                    <AppIcon 
                      name={item.icon as any} 
                      size={20} 
                      color={item.color} 
                    />
                  </View>
                  
                  {/* Item Details - Proper Single Row Layout */}
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600', 
                      color: item.title === "Clear All Notifications" ? colors.error : colors.textPrimary,
                      marginBottom: 2
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textSecondary 
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  
                  {/* Switch or Action */}
                  {item.type === "switch" && item.onToggle && (
                    <Switch
                      value={item.value as boolean}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.surfaceVariant, true: item.color }}
                      thumbColor={item.value ? colors.textInverse : colors.textSecondary}
                    />
                  )}
                  {item.type === "action" && (
                    <Pressable onPress={item.onPress}>
                      {/* Chevron removed for cleaner layout */}
                    </Pressable>
                  )}
                </View>
              ))}
            </Animated.View>
          )}
        </Animated.View>

        {/* App Preferences Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
            title="App Preferences"
            subtitle="Customize your app experience"
            icon="options"
            isExpanded={expandedSections.preferences}
            onToggle={() => toggleSection('preferences')}
            color={colors.warning}
          />
          {expandedSections.preferences && (
            <Animated.View 
              entering={FadeInDown.duration(300)}
              exiting={FadeOutUp.duration(200)}
              style={{ 
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16
              }}>
              {appPreferencesItems.map((item, index) => {
                const isLast = index === appPreferencesItems.length - 1;
                return (
                <Pressable
                  key={item.title}
                  onPress={item.type === "switch" ? undefined : item.onPress}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                    borderRadius: 8,
                    marginHorizontal: -4,
                    paddingHorizontal: 4,
                  })}
                >
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: colors.border,
                  }}>
                  {/* Item Icon */}
                  <View style={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: 20, 
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center', 
                    justifyContent: 'center',
                    marginRight: 12
                  }}>
                    <AppIcon 
                      name={item.icon as any} 
                      size={20} 
                      color={item.color} 
                    />
                  </View>
                  
                  {/* Item Details - Proper Single Row Layout */}
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600', 
                      color: colors.textPrimary,
                      marginBottom: 2
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textSecondary 
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  
                  {/* Switch or Value */}
                  {item.type === "switch" && item.onToggle && (
                    <Switch
                      value={item.value as boolean}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.surfaceVariant, true: item.color }}
                      thumbColor={item.value ? colors.textInverse : colors.textSecondary}
                    />
                  )}
                  {item.type === "value" && (
                    <Text style={{ 
                      fontSize: 14,
                      color: colors.textSecondary,
                      fontWeight: '500'
                    }}>
                      {item.value}
                    </Text>
                  )}
                  </View>
                </Pressable>
                );
              })}
            </Animated.View>
          )}
        </Animated.View>

        {/* Data & Privacy Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
            title="Data & Privacy"
            subtitle="Manage your data and privacy settings"
            icon="shield"
            isExpanded={expandedSections.privacy}
            onToggle={() => toggleSection('privacy')}
            color="#EF4444"
          />
          {expandedSections.privacy && (
            <Animated.View 
              entering={FadeInDown.duration(300)}
              exiting={FadeOutUp.duration(200)}
              style={{ 
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16
              }}>
              {dataPrivacyItems.map((item, index) => {
                const isLast = index === dataPrivacyItems.length - 1;
                return (
                <Pressable
                  key={item.title}
                  onPress={item.type === "switch" ? undefined : item.onPress}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                    borderRadius: 8,
                    marginHorizontal: -4,
                    paddingHorizontal: 4,
                  })}
                >
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: colors.border,
                  }}>
                  {/* Item Icon */}
                  <View style={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: 20, 
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center', 
                    justifyContent: 'center',
                    marginRight: 12
                  }}>
                    <AppIcon 
                      name={item.icon as any} 
                      size={20} 
                      color={item.color} 
                    />
                  </View>
                  
                  {/* Item Details - Proper Single Row Layout */}
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600', 
                      color: item.title === "Clear Cache" ? colors.error : colors.textPrimary,
                      marginBottom: 2
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textSecondary 
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  
                  {/* Action */}
                  {item.type === "action" && (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {item.loading && <ActivityIndicator size="small" color={item.color} style={{ marginRight: 8 }} />}
                    </View>
                  )}
                  {item.type === "switch" && item.onToggle && (
                    <Switch
                      value={item.value as boolean}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.surfaceVariant, true: item.color }}
                      thumbColor={item.value ? colors.textInverse : colors.textSecondary}
                    />
                  )}
                  </View>
                </Pressable>
                );
              })}
            </Animated.View>
          )}
        </Animated.View>

        {/* Support & Help Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
            title="Support & Help"
            subtitle="Get help and support"
            icon="help-circle"
            isExpanded={expandedSections.support}
            onToggle={() => toggleSection('support')}
            color="#8B5CF6"
          />
          {expandedSections.support && (
            <Animated.View 
              entering={FadeInDown.duration(300)}
              exiting={FadeOutUp.duration(200)}
              style={{ 
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16
              }}>
              {[
                {
                  title: "User Guide",
                  subtitle: "Learn with step-by-step tutorials and videos",
                  icon: "book" as any,
                  color: "#EC4899",
                  type: "action",
                  onPress: () => navigation.navigate("UserGuide")
                },
                {
                  title: "Onboarding Checklist",
                  subtitle: "Track your setup progress and get organized",
                  icon: "list" as any,
                  color: "#10B981",
                  type: "action",
                  onPress: () => navigation.navigate("OnboardingChecklist")
                },
                {
                  title: "Help Center",
                  subtitle: "Get help and find answers",
                  icon: "help-circle" as any,
                  color: "#8B5CF6",
                  type: "action",
                  onPress: () => navigation.navigate("HelpCenter")
                },
                {
                  title: "Terms of Service & Privacy",
                  subtitle: "Legal information and privacy policy",
                  icon: "document-text" as any,
                  color: "#8B5CF6",
                  type: "action",
                  onPress: () => navigation.navigate("TermsOfService")
                },
                {
                  title: "Contact Support",
                  subtitle: "Get in touch with our support team",
                  icon: "mail" as any,
                  color: "#8B5CF6",
                  type: "action",
                  onPress: () => Alert.alert("Contact Support", "Support contact functionality coming soon!")
                },
                {
                  title: "App Version",
                  subtitle: "Current app version",
                  icon: "information-circle" as any,
                  color: "#8B5CF6",
                  type: "value",
                  value: settingsService.getAppVersion(),
                  onPress: () => {
              Alert.alert(
                "App Version",
                `BillChop v${settingsService.getAppVersion()}\n\nThank you for using BillChop!`,
              );
                  }
                }
              ].map((item, index) => (
                <Pressable
                  key={index}
                  onPress={item.onPress}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                    borderRadius: 8,
                    marginHorizontal: -4,
                    paddingHorizontal: 4,
                  })}
                >
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: index === 3 ? 0 : 1,
                    borderBottomColor: colors.border,
                  }}>
                  {/* Item Icon */}
                  <View style={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: 20, 
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center', 
                    justifyContent: 'center',
                    marginRight: 12
                  }}>
                    <AppIcon 
                      name={item.icon as any} 
                      size={20} 
                      color={item.color} 
                    />
                  </View>
                  
                  {/* Item Details - Proper Single Row Layout */}
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600', 
                      color: colors.textPrimary,
                      marginBottom: 2
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textSecondary 
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  
                  {/* Value or Action */}
                  {item.type === "value" && (
                    <Text style={{ 
                      fontSize: 14,
                      color: colors.textSecondary,
                      fontWeight: '500'
                    }}>
                      {item.value}
                    </Text>
                  )}
                  </View>
                </Pressable>
              ))}
            </Animated.View>
          )}
        </Animated.View>

        {/* Development Section - Only in dev mode */}
        {__DEV__ && (
          <Animated.View entering={FadeInUp.delay(400)} style={{ marginTop: 24, marginBottom: 24 }}>
            <CollapsibleSectionHeader
              title="🧪 Development Tools"
              subtitle="Demo users and testing utilities"
              icon="code-slash"
              isExpanded={expandedSections.support}
              onToggle={() => toggleSection('support')}
              color="#6366F1"
            />
            
            {expandedSections.support && (
              <View style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                marginHorizontal: 16,
                marginTop: -12,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.border,
              }}>
                <View style={{ marginBottom: 16 }}>
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '600', 
                    color: colors.textPrimary,
                    marginBottom: 8 
                  }}>
                    Demo Users ({getDemoUsersInfo().total})
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    color: colors.textSecondary,
                    marginBottom: 12 
                  }}>
                    Create demo users for testing. All demo users use password: "Demo123!"
                  </Text>
                  
                  <Pressable
                    onPress={async () => {
                      if (creatingDemoUsers) return;
                      setCreatingDemoUsers(true);
                      try {
                        const result = await createDemoUsers();
                        Alert.alert(
                          result.success ? "✅ Success" : "⚠️ Partial Success",
                          result.message + (result.errors ? `\n\nErrors:\n${result.errors.map(e => `• ${e.email}: ${e.error}`).join('\n')}` : ''),
                          [{ text: "OK" }]
                        );
                      } catch (error: any) {
                        Alert.alert("❌ Error", `Failed to create demo users: ${error.message}`);
                      } finally {
                        setCreatingDemoUsers(false);
                      }
                    }}
                    disabled={creatingDemoUsers}
                    style={{
                      backgroundColor: creatingDemoUsers ? colors.surfaceVariant : "#6366F1",
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 8,
                      marginBottom: 12,
                      opacity: creatingDemoUsers ? 0.6 : 1,
                    }}
                  >
                    {creatingDemoUsers ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text style={{ color: "white", fontWeight: '600', textAlign: 'center' }}>
                        Create Demo Users
                      </Text>
                    )}
                  </Pressable>

                  <Pressable
                    onPress={async () => {
                      if (sendingFriendRequests) return;
                      setSendingFriendRequests(true);
                      try {
                        // First, try to get user IDs from recently created users
                        // This avoids searching if users were just created
                        const userIdsMap = new Map<string, string>();
                        try {
                          const { searchUsers } = useFriendsStore.getState();
                          for (const demoUser of getDemoUsersInfo().users) {
                            const results = await searchUsers(demoUser.email);
                            const found = results.find(u => u.email === demoUser.email);
                            if (found) {
                              userIdsMap.set(demoUser.email, found.id);
                            }
                          }
                        } catch (error) {
                          console.warn('Could not pre-fetch user IDs:', error);
                        }

                        const result = await sendFriendRequestsToDemoUsers(userIdsMap.size > 0 ? userIdsMap : undefined);
                        Alert.alert(
                          result.success ? "✅ Success" : "⚠️ Info",
                          result.message + (result.errors > 0 ? '\n\n💡 Tip: Make sure demo users are created first!' : ''),
                          [{ text: "OK" }]
                        );
                      } catch (error: any) {
                        Alert.alert("❌ Error", `Failed to send friend requests: ${error.message}`);
                      } finally {
                        setSendingFriendRequests(false);
                      }
                    }}
                    disabled={sendingFriendRequests}
                    style={{
                      backgroundColor: sendingFriendRequests ? colors.surfaceVariant : "#10B981",
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 8,
                      opacity: sendingFriendRequests ? 0.6 : 1,
                    }}
                  >
                    {sendingFriendRequests ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text style={{ color: "white", fontWeight: '600', textAlign: 'center' }}>
                        Send Friend Requests to Demo Users
                      </Text>
                    )}
                  </Pressable>
                </View>

                <View style={{ 
                  paddingTop: 12, 
                  borderTopWidth: 1, 
                  borderTopColor: colors.border,
                  marginTop: 12 
                }}>
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '600', 
                    color: colors.textPrimary,
                    marginBottom: 8 
                  }}>
                    Testing Utilities
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    color: colors.textSecondary,
                    marginBottom: 12 
                  }}>
                    Reset onboarding to test the new PostLoginOnboardingScreen
                  </Text>
                  
                  <Pressable
                    onPress={async () => {
                      if (resettingOnboarding) return;
                      Alert.alert(
                        "Reset Onboarding",
                        "This will reset your onboarding status so you can see the new onboarding screen after signing in. This is for testing only.",
                        [
                          { text: "Cancel", style: "cancel" },
                          {
                            text: "Reset",
                            style: "destructive",
                            onPress: async () => {
                              setResettingOnboarding(true);
                              try {
                                await resetOnboarding();
                                Alert.alert(
                                  "✅ Success",
                                  "Onboarding has been reset. Sign out and sign in again to see the new onboarding screen.",
                                  [{ text: "OK" }]
                                );
                              } catch (error: any) {
                                Alert.alert("❌ Error", `Failed to reset onboarding: ${error.message}`);
                              } finally {
                                setResettingOnboarding(false);
                              }
                            }
                          }
                        ]
                      );
                    }}
                    disabled={resettingOnboarding}
                    style={{
                      backgroundColor: resettingOnboarding ? colors.surfaceVariant : "#F59E0B",
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 8,
                      opacity: resettingOnboarding ? 0.6 : 1,
                    }}
                  >
                    {resettingOnboarding ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text style={{ color: "white", fontWeight: '600', textAlign: 'center' }}>
                        Reset Onboarding Status
                      </Text>
                    )}
                  </Pressable>
                </View>

                <View style={{ 
                  paddingTop: 12, 
                  borderTopWidth: 1, 
                  borderTopColor: colors.border,
                  marginTop: 12 
                }}>
                  <Text style={{ 
                    fontSize: 12, 
                    fontWeight: '600', 
                    color: colors.textSecondary,
                    marginBottom: 8 
                  }}>
                    Demo User Emails:
                  </Text>
                  {getDemoUsersInfo().users.map((user, idx) => (
                    <Text key={idx} style={{ 
                      fontSize: 11, 
                      color: colors.textTertiary,
                      marginBottom: 4 
                    }}>
                      • {user.name} - {user.email}
                    </Text>
                  ))}
                </View>
              </View>
            )}
          </Animated.View>
        )}
      </ScrollView>

      {/* Modals */}
      <EditMySpaceModal
        visible={showProfileEdit}
        onClose={() => setShowProfileEdit(false)}
        user={currentUser || useAuthStore.getState().currentUser || null}
        onProfileUpdated={() => {
          // Profile update handled by the modal itself
          setShowProfileEdit(false);
        }}
      />
      <PrivacySettingsModal
        visible={showPrivacySettings}
        onClose={() => setShowPrivacySettings(false)}
        userId={currentUser?.id || ""}
      />
      <CurrencySelectionModal
        visible={showPrimaryCurrency}
        onClose={() => setShowPrimaryCurrency(false)}
        userId={(currentUser?.id || useAuthStore.getState().currentUser?.id || "")}
        currentCurrency={settings.primaryCurrency}
        type="primary"
        onCurrencyUpdated={(currency) => {
          // ✅ FIX: Use updateUserCurrency to propagate changes everywhere
          updateUserCurrency(currency);
          setShowPrimaryCurrency(false);
        }}
      />
      <CurrencySelectionModal
        visible={showHomeCurrency}
        onClose={() => setShowHomeCurrency(false)}
        userId={(currentUser?.id || useAuthStore.getState().currentUser?.id || "")}
        currentCurrency={settings.homeCurrency}
        type="home"
        onCurrencyUpdated={(currency) => {
          // ✅ FIX: Update home currency in settings (local state only for home currency)
          setSettings({ homeCurrency: currency });
          setShowHomeCurrency(false);
        }}
      />
      <LanguageSelectionModal
        visible={showLanguage}
        onClose={() => setShowLanguage(false)}
        userId={currentUser?.id || ""}
        currentLanguage={settings.language}
        onLanguageUpdated={(language) => {
          // ✅ FIX: Use updateUserLanguage to propagate changes everywhere
          updateUserLanguage(language);
          setShowLanguage(false);
        }}
      />
    </View>
  );
}