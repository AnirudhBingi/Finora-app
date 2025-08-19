import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Switch, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useUserStore } from "../state/useUserStore";
import { useAuthStore } from "../state/useAuthStore";
import { useNotificationStore } from "../state/useNotificationStore";
import { useTheme } from "../context/ThemeContext";
import Animated, { FadeInUp } from "react-native-reanimated";
import ProfileEditModal from "../components/ProfileEditModal";
import PrivacySettingsModal from "../components/PrivacySettingsModal";
import CurrencySelectionModal from "../components/CurrencySelectionModal";
import LanguageSelectionModal from "../components/LanguageSelectionModal";
import { settingsService } from "../services/SettingsService";
import { ScreenTopBar } from "../components/TopBar";
import AsyncStorage from "@react-native-async-storage/async-storage";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Theme colors will be provided by useTheme hook

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings, setSettings, setCurrentUser, setHasManuallySignedOut } = useUserStore();
  const { signOut } = useAuthStore();
  const { colors, isDark } = useTheme();
  const {
    settings: notificationSettings,
    updateSettings: updateNotificationSettings,
    updateCategorySettings,
    clearAllNotifications,
  } = useNotificationStore();

  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  // Modal states
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [showPrimaryCurrency, setShowPrimaryCurrency] = useState(false);
  const [showHomeCurrency, setShowHomeCurrency] = useState(false);
  const [showLanguage, setShowLanguage] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const SettingsSection = ({
    title,
    icon,
    children,
    sectionKey,
    color = colors.primary,
  }: {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    children: React.ReactNode;
    sectionKey: string;
    color?: string;
  }) => (
    <Animated.View entering={FadeInUp} className="mb-4" style={{ backgroundColor: colors.surface, borderRadius: 16 }}>
      <Pressable onPress={() => toggleSection(sectionKey)} className="p-4 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <View
            className="w-10 h-10 rounded-full items-center justify-center mr-3"
            style={{ backgroundColor: color + "20" }}
          >
            <Ionicons name={icon} size={20} color={color} />
          </View>
          <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
            {title}
          </Text>
        </View>
        <Ionicons
          name={expandedSection === sectionKey ? "chevron-up" : "chevron-down"}
          size={20}
          color={colors.textSecondary}
        />
      </Pressable>

      {expandedSection === sectionKey && <View className="px-4 pb-4">{children}</View>}
    </Animated.View>
  );

  const SettingsItem = ({
    title,
    description,
    value,
    onToggle,
    onPress,
    type = "switch",
    loading = false,
  }: {
    title: string;
    description?: string;
    value?: boolean;
    onToggle?: (value: boolean) => void;
    onPress?: () => void;
    type?: "switch" | "button";
    loading?: boolean;
  }) => (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between py-3 border-b border-gray-700"
      style={{ borderBottomColor: colors.border }}
    >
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
      {type === "switch" && onToggle && (
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: colors.surface, true: colors.primary }}
          thumbColor={value ? colors.textInverse : colors.textSecondary}
        />
      )}
      {type === "button" && (
        <View className="flex-row items-center">
          {loading && <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: 8 }} />}
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </View>
      )}
    </Pressable>
  );

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: colors.background,
      }}
    >
      {/* Standardized Header */}
      <ScreenTopBar title="Settings" subtitle="Manage your account and preferences" />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
      >
        {/* Profile & Account - Consolidated Section */}
        <SettingsSection title="Profile & Account" icon="person-circle" sectionKey="profile" color={colors.primary}>
          {/* User Info Display */}
          <View className="space-y-3 mb-4">
            <View className="flex-row items-center py-3">
              <View
                className="w-12 h-12 rounded-full items-center justify-center mr-4"
                style={{ backgroundColor: colors.primary }}
              >
                <Text className="text-white font-bold text-lg">{currentUser?.name?.charAt(0) || "A"}</Text>
              </View>
              <View className="flex-1">
                <Text className="font-semibold" style={{ color: colors.textPrimary }}>
                  {currentUser?.name || "Alex Student"}
                </Text>
                <Text className="text-sm" style={{ color: colors.textSecondary }}>
                  {currentUser?.email || "alex@example.com"}
                </Text>
              </View>
            </View>
          </View>

          {/* Profile Management */}
          <SettingsItem
            title="Edit Profile"
            description="Update your name, email, and profile picture"
            type="button"
            onPress={() => setShowProfileEdit(true)}
          />

          <SettingsItem
            title="Account Settings"
            description="Manage your account, password, and security"
            type="button"
            onPress={() => navigation.navigate("UserAccount")}
          />

          <SettingsItem
            title="Privacy Settings"
            description="Control who can see your expenses and activities"
            type="button"
            onPress={() => setShowPrivacySettings(true)}
          />

          <SettingsItem
            title="Security"
            description="Two-factor authentication and active sessions"
            type="button"
            onPress={() => navigation.navigate("SecuritySettings")}
          />

          {/* Sign Out - Separated for clarity */}
          <View className="mt-4 pt-4 border-t" style={{ borderColor: colors.border }}>
            <Pressable
              onPress={() => {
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
                          // Use the proper sign-out flow from useAuthStore
                          await signOut();

                          // Clear any additional local storage if needed
                          await AsyncStorage.removeItem("user_data");
                          await AsyncStorage.removeItem("auth_token");
                          await AsyncStorage.removeItem("onboarding_completed");

                          console.log("✅ User signed out successfully");
                        } catch (error) {
                          console.error("Error signing out:", error);
                          Alert.alert("Error", "Failed to sign out. Please try again.");
                        }
                      },
                    },
                  ],
                );
              }}
              className="flex-row items-center justify-between py-3"
            >
              <View className="flex-1">
                <Text className="font-medium" style={{ color: colors.error }}>
                  Sign Out
                </Text>
                <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                  Sign out of your account
                </Text>
              </View>
              <Ionicons name="log-out-outline" size={20} color={colors.error} />
            </Pressable>
          </View>
        </SettingsSection>

        {/* Notification Settings */}
        <SettingsSection title="Notifications" icon="notifications" sectionKey="notifications" color={colors.secondary}>
          <SettingsItem
            title="Enable Notifications"
            description="Turn on/off all notifications"
            value={notificationSettings.enabled}
            onToggle={(value) => updateNotificationSettings({ enabled: value })}
          />

          {notificationSettings.enabled && (
            <>
              <Text className="text-lg font-semibold mt-4 mb-2" style={{ color: colors.textPrimary }}>
                📊 Expense Notifications
              </Text>
              <SettingsItem
                title="New Expenses"
                description="When someone adds a new expense"
                value={notificationSettings.expenses.newExpense}
                onToggle={(value) =>
                  updateCategorySettings("expenses", { ...notificationSettings.expenses, newExpense: value })
                }
              />
              <SettingsItem
                title="Payment Reminders"
                description="Reminders to pay your share"
                value={notificationSettings.expenses.paymentReminder}
                onToggle={(value) =>
                  updateCategorySettings("expenses", { ...notificationSettings.expenses, paymentReminder: value })
                }
              />
              <SettingsItem
                title="Weekly Reports"
                description="Summary of your weekly expenses"
                value={notificationSettings.expenses.weeklyReport}
                onToggle={(value) =>
                  updateCategorySettings("expenses", { ...notificationSettings.expenses, weeklyReport: value })
                }
              />

              <Text className="text-lg font-semibold mt-4 mb-2" style={{ color: colors.textPrimary }}>
                ✅ Chore Notifications
              </Text>
              <SettingsItem
                title="Chore Assignments"
                description="When you're assigned a new chore"
                value={notificationSettings.chores.choreAssigned}
                onToggle={(value) =>
                  updateCategorySettings("chores", { ...notificationSettings.chores, choreAssigned: value })
                }
              />
              <SettingsItem
                title="Chore Completions"
                description="When others complete chores"
                value={notificationSettings.chores.choreCompleted}
                onToggle={(value) =>
                  updateCategorySettings("chores", { ...notificationSettings.chores, choreCompleted: value })
                }
              />
              <SettingsItem
                title="Overdue Reminders"
                description="Reminders for overdue chores"
                value={notificationSettings.chores.choreOverdue}
                onToggle={(value) =>
                  updateCategorySettings("chores", { ...notificationSettings.chores, choreOverdue: value })
                }
              />
              <SettingsItem
                title="Points Earned"
                description="When you earn chore points"
                value={notificationSettings.chores.pointsEarned}
                onToggle={(value) =>
                  updateCategorySettings("chores", { ...notificationSettings.chores, pointsEarned: value })
                }
              />

              <Text className="text-lg font-semibold mt-4 mb-2" style={{ color: colors.textPrimary }}>
                💰 Budget Notifications
              </Text>
              <SettingsItem
                title="Budget Warnings"
                description="When you're close to budget limits"
                value={notificationSettings.budgets.budgetWarning}
                onToggle={(value) =>
                  updateCategorySettings("budgets", { ...notificationSettings.budgets, budgetWarning: value })
                }
              />
              <SettingsItem
                title="Budget Exceeded"
                description="When you exceed budget limits"
                value={notificationSettings.budgets.budgetExceeded}
                onToggle={(value) =>
                  updateCategorySettings("budgets", { ...notificationSettings.budgets, budgetExceeded: value })
                }
              />

              <Text className="text-lg font-semibold mt-4 mb-2" style={{ color: colors.textPrimary }}>
                🎯 Goal Notifications
              </Text>
              <SettingsItem
                title="Goal Completed"
                description="When you complete a financial goal"
                value={notificationSettings.goals.goalCompleted}
                onToggle={(value) =>
                  updateCategorySettings("goals", { ...notificationSettings.goals, goalCompleted: value })
                }
              />
              <SettingsItem
                title="Milestone Reached"
                description="When you reach goal milestones"
                value={notificationSettings.goals.milestoneReached}
                onToggle={(value) =>
                  updateCategorySettings("goals", { ...notificationSettings.goals, milestoneReached: value })
                }
              />

              <Text className="text-lg font-semibold mt-4 mb-2" style={{ color: colors.textPrimary }}>
                🔊 Sound & Vibration
              </Text>
              <SettingsItem
                title="Sound"
                description="Play notification sounds"
                value={notificationSettings.general.sound}
                onToggle={(value) =>
                  updateCategorySettings("general", { ...notificationSettings.general, sound: value })
                }
              />
              <SettingsItem
                title="Vibration"
                description="Vibrate for notifications"
                value={notificationSettings.general.vibration}
                onToggle={(value) =>
                  updateCategorySettings("general", { ...notificationSettings.general, vibration: value })
                }
              />

              <Text className="text-lg font-semibold mt-4 mb-2" style={{ color: colors.textPrimary }}>
                🌙 Quiet Hours
              </Text>
              <SettingsItem
                title="Enable Quiet Hours"
                description="Reduce notifications during sleep hours"
                value={notificationSettings.general.quietHours.enabled}
                onToggle={(value) =>
                  updateCategorySettings("general", {
                    ...notificationSettings.general,
                    quietHours: { ...notificationSettings.general.quietHours, enabled: value },
                  })
                }
              />
              {notificationSettings.general.quietHours.enabled && (
                <>
                  <View className="ml-4 mt-2 p-3 rounded-lg" style={{ backgroundColor: colors.surface + "20" }}>
                    <Text className="text-sm font-medium mb-2" style={{ color: colors.textPrimary }}>
                      Quiet Hours: {notificationSettings.general.quietHours.startTime} -{" "}
                      {notificationSettings.general.quietHours.endTime}
                    </Text>
                    <Text className="text-xs" style={{ color: colors.textSecondary }}>
                      Notifications will be reduced during these hours. Critical alerts (budget exceeded, security) will
                      still show.
                    </Text>
                  </View>
                </>
              )}
            </>
          )}
        </SettingsSection>

        {/* App Preferences */}
        <SettingsSection title="App Preferences" icon="options" sectionKey="preferences" color={colors.accent}>
          <SettingsItem
            title="Dark Mode"
            description="Use dark theme throughout the app"
            value={settings.theme === "dark"}
            onToggle={(value) => setSettings({ theme: value ? "dark" : "light" })}
          />
          <SettingsItem
            title="Accessibility"
            description="Font size, contrast, motion, and haptics"
            type="button"
            onPress={() => navigation.navigate("AccessibilitySettings")}
          />
          <SettingsItem
            title="Community Preferences"
            description="Default tab and saved searches"
            type="button"
            onPress={() => navigation.navigate("CommunityPreferences")}
          />
          <SettingsItem
            title="Primary Currency"
            description={`Current: ${settings.primaryCurrency}`}
            type="button"
            onPress={() => setShowPrimaryCurrency(true)}
          />
          <SettingsItem
            title="Home Country Currency"
            description={`Current: ${settings.homeCurrency}`}
            type="button"
            onPress={() => setShowHomeCurrency(true)}
          />
          <SettingsItem
            title="Language"
            description={`Current: ${settings.language === "en" ? "English" : settings.language}`}
            type="button"
            onPress={() => setShowLanguage(true)}
          />
        </SettingsSection>

        {/* Data & Privacy */}
        <SettingsSection title="Data & Privacy" icon="shield-checkmark" sectionKey="privacy" color={colors.success}>
          <SettingsItem
            title="Export Data"
            description="Download all your data"
            type="button"
            loading={exportingData}
            onPress={async () => {
              if (!currentUser) return;
              setExportingData(true);
              try {
                const filePath = await settingsService.exportUserData(currentUser.id);
                if (filePath) {
                  await settingsService.shareExportedData(filePath);
                } else {
                  Alert.alert("Error", "Failed to export data. Please try again.");
                }
              } catch (error) {
                console.error("Error exporting data:", error);
                Alert.alert("Error", "An unexpected error occurred while exporting data.");
              } finally {
                setExportingData(false);
              }
            }}
          />
          <SettingsItem
            title="Clear Cache"
            description="Clear app cache and temporary files"
            type="button"
            loading={clearingCache}
            onPress={async () => {
              setClearingCache(true);
              try {
                const success = await settingsService.clearCache();
                if (success) {
                  Alert.alert("Success", "Cache cleared successfully!");
                } else {
                  Alert.alert("Error", "Failed to clear cache. Please try again.");
                }
              } catch (error) {
                console.error("Error clearing cache:", error);
                Alert.alert("Error", "An unexpected error occurred while clearing cache.");
              } finally {
                setClearingCache(false);
              }
            }}
          />
          <Pressable
            onPress={() => {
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
            }}
            className="flex-row items-center justify-between py-3 border-b border-gray-700"
          >
            <View className="flex-1">
              <Text className="font-medium" style={{ color: colors.error }}>
                Clear All Notifications
              </Text>
              <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                Delete all notification history
              </Text>
            </View>
          </Pressable>
        </SettingsSection>

        {/* Support */}
        <SettingsSection title="Support & Help" icon="help-circle" sectionKey="support" color={colors.secondary}>
          <SettingsItem
            title="Help Center"
            description="Get help and find answers"
            type="button"
            onPress={() => navigation.navigate("HelpCenter")}
          />
          <SettingsItem
            title="Contact Support"
            description="Get in touch with our team"
            type="button"
            onPress={async () => {
              await settingsService.contactSupport();
            }}
          />
          <SettingsItem
            title="Legal Information"
            description="Terms of Service and Privacy Policy"
            type="button"
            onPress={() => navigation.navigate("TermsOfService")}
          />
          <SettingsItem
            title="Community Guidelines"
            description="Keep BillChop safe and helpful"
            type="button"
            onPress={() => navigation.navigate("CommunityGuidelines")}
          />
          <SettingsItem
            title="Rate BillChop"
            description="Rate us on the App Store"
            type="button"
            onPress={async () => {
              await settingsService.rateApp();
            }}
          />
          <SettingsItem
            title="App Version"
            description={`Version ${settingsService.getAppVersion()}`}
            type="button"
            onPress={() => {
              Alert.alert(
                "App Version",
                `BillChop v${settingsService.getAppVersion()}\n\nThank you for using BillChop!`,
              );
            }}
          />
        </SettingsSection>
      </ScrollView>

      {/* Modals */}
      <ProfileEditModal
        visible={showProfileEdit}
        onClose={() => setShowProfileEdit(false)}
        user={currentUser}
        onProfileUpdated={(updatedUser) => {
          setCurrentUser(updatedUser);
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
          setSettings({ primaryCurrency: currency });
        }}
      />

      <CurrencySelectionModal
        visible={showHomeCurrency}
        onClose={() => setShowHomeCurrency(false)}
        userId={currentUser?.id || ""}
        currentCurrency={settings.homeCurrency}
        type="home"
        onCurrencyUpdated={(currency) => {
          setSettings({ homeCurrency: currency });
        }}
      />

      <LanguageSelectionModal
        visible={showLanguage}
        onClose={() => setShowLanguage(false)}
        userId={currentUser?.id || ""}
        currentLanguage={settings.language}
        onLanguageUpdated={(language) => {
          setSettings({ language });
        }}
      />
    </View>
  );
}
