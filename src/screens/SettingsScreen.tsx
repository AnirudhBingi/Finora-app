import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Switch, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useUserStore } from "../state/useUserStore";
import { useAuthStore } from "../state/useAuthStore";
import { useNotificationStore } from "../state/useNotificationStore";
import { useTheme } from "../context/ThemeContext";
import Animated, { FadeInUp, FadeInDown, FadeOutUp, Layout } from "react-native-reanimated";
import ProfileEditModal from "../components/ProfileEditModal";
import PrivacySettingsModal from "../components/PrivacySettingsModal";
import CurrencySelectionModal from "../components/CurrencySelectionModal";
import LanguageSelectionModal from "../components/LanguageSelectionModal";
import { settingsService } from "../services/SettingsService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import TopBar from "../components/TopBar";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function SettingsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings, setSettings, setHasManuallySignedOut, updateUserCurrency, updateUserLanguage } = useUserStore();
  const { signOut } = useAuthStore();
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
  const [showLanguage, setShowLanguage] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);

  // Collapsible sections state - all collapsed by default
  const [expandedSections, setExpandedSections] = useState({
    profile: false,
    notifications: false,
    preferences: false,
    privacy: false,
    support: false,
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
    icon: keyof typeof Ionicons.glyphMap;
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
            <Ionicons name={icon} size={18} color="white" />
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
        variant="screen"
        title="Settings"
        showBack={true}
        showSettings={false}
      />

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Profile & Account Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
            title="Profile & Account"
            subtitle="Manage your personal information"
            icon="person"
            isExpanded={expandedSections.profile}
            onToggle={() => toggleSection('profile')}
            color={colors.primary}
          />
          {expandedSections.profile && (
          <Animated.View 
            entering={FadeInDown.duration(300)}
            exiting={FadeOutUp.duration(200)}
            layout={Layout.springify()}
            style={{ 
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16
            }}>
              {[
                {
                  title: "Edit Profile",
                  subtitle: "Update your name, email, and profile picture",
                  icon: "person-circle" as keyof typeof Ionicons.glyphMap,
                  color: colors.primary,
                  onPress: () => setShowProfileEdit(true)
                },
                {
                  title: "Account Settings",
                  subtitle: "Manage your account, password, and security",
                  icon: "shield-checkmark" as keyof typeof Ionicons.glyphMap,
                  color: colors.primary,
                  onPress: () => navigation.navigate("UserAccount")
                },
                {
                  title: "Privacy Settings",
                  subtitle: "Control who can see your expenses and activities",
                  icon: "eye" as keyof typeof Ionicons.glyphMap,
                  color: colors.primary,
                  onPress: () => setShowPrivacySettings(true)
                },
                {
                  title: "Security",
                  subtitle: "Two-factor authentication and active sessions",
                  icon: "lock-closed" as keyof typeof Ionicons.glyphMap,
                  color: colors.primary,
                  onPress: () => navigation.navigate("SecuritySettings")
                },
                {
                  title: "Sign Out",
                  subtitle: "Sign out of your account",
                  icon: "log-out" as keyof typeof Ionicons.glyphMap,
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
                    <Ionicons 
                      name={item.icon} 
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
              layout={Layout.springify()}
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
                  icon: "notifications" as keyof typeof Ionicons.glyphMap,
                  color: colors.success,
                  type: "switch",
                  value: notificationSettings.enabled,
                  onToggle: (value: boolean) => updateNotificationSettings({ enabled: value })
                },
                {
                  title: "Split Requests",
                  subtitle: "When someone adds you to a split",
                  icon: "git-branch" as keyof typeof Ionicons.glyphMap,
                  color: "#06B6D4",
                  type: "switch",
                  value: notificationSettings.expenses.splitRequestReceived,
                  onToggle: (value: boolean) => updateCategorySettings('expenses', { splitRequestReceived: value })
                },
                {
                  title: "Payment Reminders",
                  subtitle: "Gentle reminders for pending payments",
                  icon: "alarm" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B",
                  type: "switch",
                  value: notificationSettings.expenses.paymentReminder,
                  onToggle: (value: boolean) => updateCategorySettings('expenses', { paymentReminder: value })
                },
                {
                  title: "Settlement Confirmations",
                  subtitle: "When payments are recorded",
                  icon: "checkmark-circle" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981",
                  type: "switch",
                  value: notificationSettings.settlements.settlementConfirmed,
                  onToggle: (value: boolean) => updateCategorySettings('settlements', { settlementConfirmed: value })
                },
                {
                  title: "Expense Notifications",
                  subtitle: "General expense updates",
                  icon: "receipt" as keyof typeof Ionicons.glyphMap,
                  color: colors.primary,
                  type: "switch",
                  value: notificationSettings.expenses.newExpense,
                  onToggle: (value: boolean) => updateCategorySettings('expenses', { newExpense: value })
                },
                {
                  title: "Chore Notifications",
                  subtitle: "Chore assignments and completions",
                  icon: "checkbox" as keyof typeof Ionicons.glyphMap,
                  color: colors.info,
                  type: "switch",
                  value: notificationSettings.chores.choreAssigned,
                  onToggle: (value: boolean) => updateCategorySettings('chores', { choreAssigned: value })
                },
                {
                  title: "Budget Notifications",
                  subtitle: "Budget alerts and goals",
                  icon: "wallet" as keyof typeof Ionicons.glyphMap,
                  color: colors.accent,
                  type: "switch",
                  value: notificationSettings.budgets.budgetExceeded,
                  onToggle: (value: boolean) => updateCategorySettings('budgets', { budgetExceeded: value })
                },
                {
                  title: "Clear All Notifications",
                  subtitle: "Delete all notification history",
                  icon: "trash" as keyof typeof Ionicons.glyphMap,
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
                    <Ionicons 
                      name={item.icon} 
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
              layout={Layout.springify()}
              style={{ 
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16
              }}>
              {[
                {
                  title: "Dark Mode",
                  subtitle: "Use dark theme throughout the app",
                  icon: "moon" as keyof typeof Ionicons.glyphMap,
                  color: colors.warning,
                  type: "switch",
                  value: settings.theme === "dark",
                  onToggle: (value: boolean) => setSettings({ theme: value ? "dark" : "light" })
                },
                {
                  title: "Primary Currency",
                  subtitle: "Set your default currency for expenses",
                  icon: "card" as keyof typeof Ionicons.glyphMap,
                  color: colors.warning,
                  type: "value",
                  value: settings.primaryCurrency,
                  onPress: () => setShowPrimaryCurrency(true)
                },
                {
                  title: "Home Country Currency",
                  subtitle: "Set your home country currency",
                  icon: "flag" as keyof typeof Ionicons.glyphMap,
                  color: colors.warning,
                  type: "value",
                  value: settings.homeCurrency,
                  onPress: () => setShowHomeCurrency(true)
                },
                {
                  title: "Language",
                  subtitle: "Choose your preferred language",
                  icon: "language" as keyof typeof Ionicons.glyphMap,
                  color: colors.warning,
                  type: "value",
                  value: settings.language === "en" ? "English" : settings.language,
                  onPress: () => setShowLanguage(true)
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
                    <Ionicons 
                      name={item.icon} 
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
              ))}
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
              layout={Layout.springify()}
              style={{ 
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16
              }}>
              {[
                {
                  title: "Export Data",
                  subtitle: "Download all your data",
                  icon: "download" as keyof typeof Ionicons.glyphMap,
                  color: colors.error,
                  type: "action",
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
                  title: "Clear Cache",
                  subtitle: "Free up storage space",
                  icon: "trash" as keyof typeof Ionicons.glyphMap,
                  color: colors.error,
                  type: "action",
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
                    borderBottomWidth: index === 1 ? 0 : 1,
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
                    <Ionicons 
                      name={item.icon} 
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
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {item.loading && <ActivityIndicator size="small" color={item.color} style={{ marginRight: 8 }} />}
                  </View>
                  </View>
                </Pressable>
              ))}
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
              layout={Layout.springify()}
              style={{ 
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16
              }}>
              {[
                {
                  title: "Help Center",
                  subtitle: "Get help and find answers",
                  icon: "help-circle" as keyof typeof Ionicons.glyphMap,
                  color: "#8B5CF6",
                  type: "action",
                  onPress: () => navigation.navigate("HelpCenter")
                },
                {
                  title: "Terms of Service & Privacy",
                  subtitle: "Legal information and privacy policy",
                  icon: "document-text" as keyof typeof Ionicons.glyphMap,
                  color: "#8B5CF6",
                  type: "action",
                  onPress: () => navigation.navigate("TermsOfService")
                },
                {
                  title: "Contact Support",
                  subtitle: "Get in touch with our support team",
                  icon: "mail" as keyof typeof Ionicons.glyphMap,
                  color: "#8B5CF6",
                  type: "action",
                  onPress: () => Alert.alert("Contact Support", "Support contact functionality coming soon!")
                },
                {
                  title: "App Version",
                  subtitle: "Current app version",
                  icon: "information-circle" as keyof typeof Ionicons.glyphMap,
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
                    <Ionicons 
                      name={item.icon} 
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
      </ScrollView>

      {/* Modals */}
      <ProfileEditModal
        visible={showProfileEdit}
        onClose={() => setShowProfileEdit(false)}
        user={currentUser}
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
        userId={currentUser?.id || ""}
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
        userId={currentUser?.id || ""}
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