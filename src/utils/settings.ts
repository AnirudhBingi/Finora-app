import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Linking, Platform } from "react-native";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { getFirestore } from "../lib/firebase";
import { sanitizeForFirestore } from "./firestoreSanitizer";
import { profileService } from "../services/facade/profileService";
import { markActionComplete as markOnboardingActionComplete } from "./onboardingState";
import { billchopService } from "../services/facade/billchopService";
import { groupsService } from "../services/facade/groupsService";
import { personalFinanceService } from "../services/facade/personalFinanceService";
import { choresOperations } from "../features/chores/operations";
import { communityOperations } from "../features/community/operations";
import { communityFriendsOperations } from "../features/community/friendsOperations";

const db = getFirestore();
export interface ProfileData {
  name: string;
  email: string;
  phoneNumber?: string;
  profilePicture?: string;
  bio?: string;
  // Enhanced fields
  phone?: string;
  location?: string; // Simple string for city/location
  useCase?: 'personal' | 'roommate' | 'group' | 'business';
  profileImage?: string | null;
  // Legacy location field (keeping for backward compatibility)
  detailedLocation?: {
    city: string;
    country: string;
    coordinates?: { latitude: number; longitude: number };
  };
}

export interface PrivacySettings {
  shareExpenses: boolean;
  shareChores: boolean;
  shareBudgets: boolean;
  allowFriendRequests: boolean;
  showOnlineStatus: boolean;
  showInCommunityDirectory: boolean;
  allowSearchByEmailName: boolean;
}

export interface NotificationSettings {
  pushNotifications: boolean;
  emailNotifications: boolean;
  expenseReminders: boolean;
  choreReminders: boolean;
  friendRequests: boolean;
  communityUpdates: boolean;
  marketingEmails: boolean;
}

export interface AccessibilitySettings {
  fontScale: 'small' | 'medium' | 'large' | 'extra-large';
  reduceMotion: boolean;
  highContrast: boolean;
  haptics: boolean;
  screenReader: boolean;
  largeText: boolean;
  colorBlindSupport: boolean;
}

export interface ExportData {
  expenses: any[];
  chores: any[];
  budgets: any[];
  goals: any[];
  friends: any[];
  groups: any[];
  settings: any;
  exportDate: Date;
  summary?: any;
  exportFormat?: string;
  selectedCategories?: string[];
}

class SettingsService {
  // Profile Management
  async updateProfile(userId: string, profileData: ProfileData): Promise<boolean> {
    try {
      // Enhanced input validation
      if (!userId || !profileData) {
        return false;
      }

      if (!profileData.name || profileData.name.trim().length < 2) {
        return false;
      }

      // Email is optional (phone-only users may not have email). If provided, validate.
      if (profileData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email)) {
        return false;
      }

      // Update profile in Firebase
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, sanitizeForFirestore(profileData));

      // Update community member if exists
      try {
        await communityOperations.updateCommunityMemberByUserId(userId, {
          userName: profileData.name,
          profilePicture: profileData.profilePicture,
        });
      } catch (e) {
        // Non-fatal - community member might not exist yet
        console.log("Community member update skipped:", e);
      }

      // Update local storage for offline access
      await AsyncStorage.setItem(`user-${userId}`, JSON.stringify(profileData));

      console.log("✅ Profile updated successfully");

      // Check profile completion and track onboarding action
      try {
        // Get updated user data to check completion
        const userRef = doc(db, "users", userId);
        const userDoc = await getDoc(userRef);
        if (userDoc.exists()) {
          const userData = userDoc.data() as any;
          const { isProfileComplete } = await import('./profileCompletion');
          // Check if profile just became complete
          if (isProfileComplete(userData)) {
            await markOnboardingActionComplete(userId, 'complete-profile');
          }
        }
      } catch (error) {
        console.warn('⚠️ Failed to check profile completion:', error);
      }

      return true;
    } catch (error) {
      console.error("❌ Error updating profile:", error);
      return false;
    }
  }

  // Privacy Settings
  async updatePrivacySettings(userId: string, updates: Partial<PrivacySettings>): Promise<boolean> {
    try {
      // Enhanced input validation
      if (!userId) {
        return false;
      }

      if (!updates || Object.keys(updates).length === 0) {
        return false;
      }

      // Validate privacy settings values
      const validKeys = ['shareExpenses', 'shareChores', 'shareBudgets', 'allowFriendRequests', 'showOnlineStatus', 'showInCommunityDirectory', 'allowSearchByEmailName'];
      const invalidKeys = Object.keys(updates).filter(key => !validKeys.includes(key));
      if (invalidKeys.length > 0) {
        return false;
      }

      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, sanitizeForFirestore(updates));

      // Keep community member visibility in sync
      if (typeof updates.showInCommunityDirectory === "boolean") {
        try {
          await communityOperations.updateCommunityMemberByUserId(userId, {
            isVisible: updates.showInCommunityDirectory,
            showInDirectory: updates.showInCommunityDirectory,
          });
        } catch (e) {
          // non-fatal
          console.log("Community member sync failed:", e);
        }
      }

      // Update local storage
      await AsyncStorage.setItem(`privacy-${userId}`, JSON.stringify(updates));

      console.log("✅ Privacy settings updated successfully");
      return true;
    } catch (error) {
      console.error("❌ Error updating privacy settings:", error);
      return false;
    }
  }

  async getPrivacySettings(userId: string): Promise<PrivacySettings> {
    try {
      // Try to get from Firebase first
      const userRef = doc(db, "users", userId);
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        const firebaseSettings: Partial<PrivacySettings> = {
          shareExpenses: userData.shareExpenses ?? true,
          shareChores: userData.shareChores ?? true,
          shareBudgets: userData.shareBudgets ?? false,
          allowFriendRequests: userData.allowFriendRequests ?? true,
          showOnlineStatus: userData.showOnlineStatus ?? true,
          showInCommunityDirectory: userData.showInCommunityDirectory ?? true,
          allowSearchByEmailName: userData.allowSearchByEmailName ?? true,
        };

        // Cache in local storage
        await AsyncStorage.setItem(`privacy-${userId}`, JSON.stringify(firebaseSettings));
        return firebaseSettings as PrivacySettings;
      }

      // Fallback to local storage
      const settings = await AsyncStorage.getItem(`privacy-${userId}`);
      if (settings) {
        return JSON.parse(settings);
      }

      // Default privacy settings
      const defaultSettings: PrivacySettings = {
        shareExpenses: true,
        shareChores: true,
        shareBudgets: false,
        allowFriendRequests: true,
        showOnlineStatus: true,
        showInCommunityDirectory: true,
        allowSearchByEmailName: true,
      };

      // Save defaults to local storage
      await AsyncStorage.setItem(`privacy-${userId}`, JSON.stringify(defaultSettings));
      return defaultSettings;
    } catch (error) {
      console.error("❌ Error getting privacy settings:", error);

      // Return default settings on error
      return {
        shareExpenses: true,
        shareChores: true,
        shareBudgets: false,
        allowFriendRequests: true,
        showOnlineStatus: true,
        showInCommunityDirectory: true,
        allowSearchByEmailName: true,
      };
    }
  }

  // Enhanced Data Export with multiple formats
  async exportUserData(
    userId: string,
    format: "json" | "csv" = "json",
    categories: string[] = ["all"],
  ): Promise<string | null> {
    try {
      console.log("🔄 Starting enhanced data export for user:", userId, "Format:", format, "Categories:", categories);

      // Collect all user data from Firebase
      const exportData: ExportData = {
        expenses: [],
        chores: [],
        budgets: [],
        goals: [],
        friends: [],
        groups: [],
        settings: {},
        exportDate: new Date(),
        summary: {},
        exportFormat: format,
        selectedCategories: categories,
      };

      // Helper function to check if category should be exported
      const shouldExportCategory = (category: string) => {
        return categories.includes("all") || categories.includes(category);
      };

      // Get expenses from Firebase
      if (shouldExportCategory("expenses")) {
        try {
          const [sharedExpenses, personalExpenses] = await Promise.all([
            billchopService.expenses.list(userId),
            personalFinanceService.getPersonalExpenses(userId),
          ]);
          const combinedExpenses = [...sharedExpenses, ...personalExpenses];
          exportData.expenses = combinedExpenses;
          exportData.summary.expenses = {
            count: combinedExpenses.length,
            totalAmount: combinedExpenses.reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0),
          };
        } catch (e) {
          console.log("Failed to export expenses:", e);
        }
      }

      // Get chores from Firebase
      if (shouldExportCategory("chores")) {
        try {
          const chores = await choresOperations.getChoresByUser(userId);
          exportData.chores = chores;
          exportData.summary.chores = {
            count: chores.length,
            completedCount: chores.filter((c: any) => c.status === "completed").length,
          };
        } catch (e) {
          console.log("Failed to export chores:", e);
        }
      }

      // Get budgets from Firebase
      if (shouldExportCategory("budgets")) {
        try {
          const budgets = await personalFinanceService.getBudgets(userId);
          exportData.budgets = budgets;
          exportData.summary.budgets = {
            count: budgets.length,
            activeCount: budgets.filter((b: any) => b.isActive).length,
          };
        } catch (e) {
          console.log("Failed to export budgets:", e);
        }
      }

      // Get goals from Firebase
      if (shouldExportCategory("goals")) {
        try {
          const goals = await personalFinanceService.getFinancialGoals(userId);
          exportData.goals = goals;
          exportData.summary.goals = {
            count: goals.length,
            completedCount: goals.filter((g: any) => g.isCompleted).length,
          };
        } catch (e) {
          console.log("Failed to export goals:", e);
        }
      }

      // Get friends from Firebase
      if (shouldExportCategory("social")) {
        try {
          const friends = await communityFriendsOperations.getFriendsList(userId);
          exportData.friends = friends;
          exportData.summary.friends = {
            count: friends.length,
          };
        } catch (e) {
          console.log("Failed to export friends:", e);
        }
      }

      // Get groups from Firebase
      if (shouldExportCategory("groups")) {
        try {
          const groups = await groupsService.records.list(userId);
          exportData.groups = groups;
          exportData.summary.groups = {
            count: groups.length,
          };
        } catch (e) {
          console.log("Failed to export groups:", e);
        }
      }

      // Get settings
      if (shouldExportCategory("settings")) {
        try {
          const privacySettings = await this.getPrivacySettings(userId);
          exportData.settings = { privacy: privacySettings };
        } catch (e) {
          console.log("Failed to export settings:", e);
        }
      }

      let exportContent: string;
      let fileExtension: string;

      if (format === "csv") {
        // Convert to CSV format
        exportContent = this.convertToCSV(exportData);
        fileExtension = "csv";
      } else {
        // Default JSON format
        exportContent = JSON.stringify(exportData, null, 2);
        fileExtension = "json";
      }

      // Save to local storage for user to access
      const fileName = `billchop-export-${userId}-${new Date().toISOString().split("T")[0]}.${fileExtension}`;
      await AsyncStorage.setItem(fileName, exportContent);

      console.log("✅ Enhanced data export completed successfully");
      return fileName;
    } catch (error) {
      console.error("❌ Error exporting user data:", error);
      return null;
    }
  }

  // Convert data to CSV format
  private convertToCSV(data: any): string {
    try {
      const csvRows: string[] = [];

      // Add summary as first section
      if (data.summary) {
        csvRows.push("SUMMARY");
        csvRows.push("Category,Count,Total Amount");
        Object.entries(data.summary).forEach(([category, summary]: [string, any]) => {
          if (summary.count !== undefined) {
            const amount = summary.totalAmount !== undefined ? summary.totalAmount : summary.count;
            csvRows.push(`${category},${summary.count},${amount}`);
          }
        });
        csvRows.push(""); // Empty row for separation
      }

      // Add detailed data sections
      Object.entries(data).forEach(([category, items]: [string, any]) => {
        if (Array.isArray(items) && items.length > 0) {
          csvRows.push(category.toUpperCase());

          // Get headers from first item
          const headers = Object.keys(items[0]);
          csvRows.push(headers.join(","));

          // Add data rows
          items.forEach((item: any) => {
            const row = headers.map((header) => {
              const value = item[header];
              // Handle special cases
              if (value === null || value === undefined) return "";
              if (typeof value === "object") return JSON.stringify(value);
              return String(value);
            });
            csvRows.push(row.join(","));
          });

          csvRows.push(""); // Empty row for separation
        }
      });

      return csvRows.join("\n");
    } catch (error) {
      console.error("Error converting to CSV:", error);
      return JSON.stringify(data, null, 2); // Fallback to JSON
    }
  }

  // Currency Management
  async updatePrimaryCurrency(userId: string, currency: string): Promise<boolean> {
    try {
      // Enhanced input validation
      if (!userId) {
        return false;
      }

      if (!currency || currency.length !== 3) {
        return false;
      }

      // Validate currency code format (uppercase letters only)
      if (!/^[A-Z]{3}$/.test(currency)) {
        return false;
      }

      await profileService.preferences.updateCurrency(userId, currency);

      // Update local storage
      await AsyncStorage.setItem(`currency-${userId}`, currency);

      // Mark onboarding action as complete
      try {
        await markOnboardingActionComplete(userId, 'set-currency');
      } catch (error) {
        console.warn('⚠️ Failed to mark set-currency action as complete:', error);
        // Don't fail the currency update if onboarding state update fails
      }

      console.log("✅ Primary currency updated successfully");
      return true;
    } catch (error) {
      console.error("❌ Error updating primary currency:", error);
      return false;
    }
  }

  async updateHomeCurrency(userId: string, currency: string): Promise<boolean> {
    try {
      // Enhanced input validation
      if (!userId) {
        console.error("❌ UserId is required");
        return false;
      }

      if (!currency || currency.length !== 3) {
        console.error("❌ Valid 3-letter currency code is required");
        return false;
      }

      // Validate currency code format (uppercase letters only)
      if (!/^[A-Z]{3}$/.test(currency)) {
        console.error("❌ Currency code must be 3 uppercase letters");
        return false;
      }

      await profileService.preferences.updateHomeCurrency(userId, currency);

      // Update local storage
      await AsyncStorage.setItem(`homeCurrency-${userId}`, currency);

      console.log("✅ Home currency updated successfully");
      return true;
    } catch (error) {
      console.error("❌ Error updating home currency:", error);
      return false;
    }
  }

  // Language Management
  async updateLanguage(userId: string, language: string): Promise<boolean> {
    try {
      // Enhanced input validation
      if (!userId) {
        console.error("❌ UserId is required");
        return false;
      }

      if (!language || language.length < 2) {
        console.error("❌ Valid language code is required");
        return false;
      }

      // Validate language code format (lowercase letters only)
      if (!/^[a-z]{2}(-[a-z]{2})?$/.test(language)) {
        console.error("❌ Language code must be in format 'en' or 'en-US'");
        return false;
      }

      await profileService.preferences.updateLanguage(userId, language);

      // Update local storage
      await AsyncStorage.setItem(`language-${userId}`, language);

      console.log("✅ Language updated successfully");
      return true;
    } catch (error) {
      console.error("❌ Error updating language:", error);
      return false;
    }
  }

  // Support Functions
  async contactSupport(): Promise<boolean> {
    try {
      // Open email app with support email
      const supportEmail = "support@billchop.com";
      const subject = "BillChop Support Request";
      const body = "Hello BillChop Support Team,\n\nI need help with:\n\n\n\nThank you.";

      const mailtoUrl = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      const canOpen = await Linking.canOpenURL(mailtoUrl);
      if (canOpen) {
        await Linking.openURL(mailtoUrl);
      } else {
        // Fallback to alert with contact info
        Alert.alert("Contact Support", `Please email us at ${supportEmail}\n\nWe typically respond within 24 hours.`, [
          { text: "OK" },
        ]);
      }

      console.log("✅ Support contact initiated");
      return true;
    } catch (error) {
      console.error("❌ Error contacting support:", error);

      // Fallback alert
      Alert.alert("Contact Support", "Please email us at support@billchop.com for assistance.", [{ text: "OK" }]);

      return false;
    }
  }

  async rateApp(): Promise<boolean> {
    try {
      if (Platform.OS === "ios") {
        // iOS App Store
        const appStoreUrl = "https://apps.apple.com/app/billchop/id1234567890";
        await Linking.openURL(appStoreUrl);
      } else if (Platform.OS === "android") {
        // Google Play Store
        const playStoreUrl = "https://play.google.com/store/apps/details?id=com.billchop.app";
        await Linking.openURL(playStoreUrl);
      } else {
        // Web fallback
        Alert.alert("Rate BillChop", "Thank you for using BillChop! Please rate us on your app store.", [
          { text: "OK" },
        ]);
      }

      console.log("✅ App store opened for rating");
      return true;
    } catch (error) {
      console.error("❌ Error opening app store:", error);

      // Fallback alert
      Alert.alert("Rate BillChop", "Thank you for using BillChop! Please rate us on your app store.", [{ text: "OK" }]);

      return false;
    }
  }

  async openHelpCenter(): Promise<boolean> {
    try {
      // Open help center URL
      const helpUrl = "https://help.billchop.com";

      const canOpen = await Linking.canOpenURL(helpUrl);
      if (canOpen) {
        await Linking.openURL(helpUrl);
      } else {
        // Fallback to alert
        Alert.alert(
          "Help Center",
          "Visit our help center at help.billchop.com\n\nYou can also contact support at support@billchop.com",
          [{ text: "Contact Support", onPress: () => this.contactSupport() }, { text: "OK" }],
        );
      }

      console.log("✅ Help center opened");
      return true;
    } catch (error) {
      console.error("❌ Error opening help center:", error);

      // Fallback alert
      Alert.alert(
        "Help Center",
        "Visit our help center at help.billchop.com\n\nYou can also contact support at support@billchop.com",
        [{ text: "Contact Support", onPress: () => this.contactSupport() }, { text: "OK" }],
      );

      return false;
    }
  }

  // Get app version
  getAppVersion(): string {
    try {
      // Try to get from app.json or package.json
      const packageJson = require("../../package.json");
      return packageJson.version || "1.0.0";
    } catch (error) {
      console.log("Could not read package.json, using default version");
      return "1.0.0";
    }
  }

  // Notification Settings
  async updateNotificationSettings(userId: string, settings: Partial<NotificationSettings>): Promise<boolean> {
    try {
      const userRef = doc(db, "users", userId);
      // Read existing settings to detect first-time enable
      let prev: NotificationSettings | null = null;
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          prev = (data.notificationSettings || data.preferences?.notifications) as NotificationSettings | null;
        }
      } catch {}
      await profileService.preferences.updateNotifications(userId, settings);

      // Update local storage
      await AsyncStorage.setItem(`notifications-${userId}`, JSON.stringify(settings));

      console.log("✅ Notification settings updated successfully");

      // Track onboarding action: enable-notifications (first time enabling push)
      try {
        const prevPush = prev?.pushNotifications;
        const newPush = settings.pushNotifications;
        if ((prevPush === false || prevPush === undefined) && newPush === true) {
          await markOnboardingActionComplete(userId, 'enable-notifications');
        }
      } catch {}
      return true;
    } catch (error) {
      console.error("❌ Error updating notification settings:", error);
      return false;
    }
  }

  async getNotificationSettings(userId: string): Promise<NotificationSettings> {
    try {
      // Try to get from Firebase first
      const userRef = doc(db, "users", userId);
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        const firebaseSettings = userData.notificationSettings || userData.preferences?.notifications;

        if (firebaseSettings) {
          // Cache in local storage
          await AsyncStorage.setItem(`notifications-${userId}`, JSON.stringify(firebaseSettings));
          return firebaseSettings;
        }
      }

      // Fallback to local storage
      const settings = await AsyncStorage.getItem(`notifications-${userId}`);
      if (settings) {
        return JSON.parse(settings);
      }

      // Default notification settings
      const defaultSettings: NotificationSettings = {
        pushNotifications: true,
        emailNotifications: true,
        expenseReminders: true,
        choreReminders: true,
        friendRequests: true,
        communityUpdates: true,
        marketingEmails: false,
      };

      // Save defaults to local storage
      await AsyncStorage.setItem(`notifications-${userId}`, JSON.stringify(defaultSettings));
      return defaultSettings;
    } catch (error) {
      console.error("❌ Error getting notification settings:", error);

      // Return default settings on error
      return {
        pushNotifications: true,
        emailNotifications: true,
        expenseReminders: true,
        choreReminders: true,
        friendRequests: true,
        communityUpdates: true,
        marketingEmails: false,
      };
    }
  }

  // Accessibility Settings Management
  async updateAccessibilitySettings(userId: string, settings: Partial<AccessibilitySettings>): Promise<boolean> {
    try {
      // Enhanced input validation
      if (!userId) {
        console.error("❌ UserId is required");
        return false;
      }

      if (!settings || Object.keys(settings).length === 0) {
        console.error("❌ No accessibility settings updates provided");
        return false;
      }

      // Validate accessibility settings values
      const validKeys = ['fontScale', 'reduceMotion', 'highContrast', 'haptics', 'screenReader', 'largeText', 'colorBlindSupport'];
      const invalidKeys = Object.keys(settings).filter(key => !validKeys.includes(key));
      if (invalidKeys.length > 0) {
        console.error("❌ Invalid accessibility settings keys:", invalidKeys);
        return false;
      }

      // Validate fontScale if provided
      if (settings.fontScale && !['small', 'medium', 'large', 'extra-large'].includes(settings.fontScale)) {
        console.error("❌ Invalid fontScale value");
        return false;
      }

      await profileService.preferences.updateAccessibility(userId, settings);

      // Update local storage
      await AsyncStorage.setItem(`accessibility-${userId}`, JSON.stringify(settings));

      console.log("✅ Accessibility settings updated successfully");
      return true;
    } catch (error) {
      console.error("❌ Error updating accessibility settings:", error);
      return false;
    }
  }

  async getAccessibilitySettings(userId: string): Promise<AccessibilitySettings> {
    try {
      // Try to get from Firebase first
      const userRef = doc(db, "users", userId);
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        const firebaseSettings = userData.accessibilitySettings || userData.preferences?.accessibility;

        if (firebaseSettings) {
          // Cache in local storage
          await AsyncStorage.setItem(`accessibility-${userId}`, JSON.stringify(firebaseSettings));
          return firebaseSettings;
        }
      }

      // Fallback to local storage
      const settings = await AsyncStorage.getItem(`accessibility-${userId}`);
      if (settings) {
        return JSON.parse(settings);
      }

      // Default accessibility settings
      const defaultSettings: AccessibilitySettings = {
        fontScale: 'medium',
        reduceMotion: false,
        highContrast: false,
        haptics: true,
        screenReader: false,
        largeText: false,
        colorBlindSupport: false,
      };

      // Save defaults to local storage
      await AsyncStorage.setItem(`accessibility-${userId}`, JSON.stringify(defaultSettings));
      return defaultSettings;
    } catch (error) {
      console.error("❌ Error getting accessibility settings:", error);

      // Return default settings on error
      return {
        fontScale: 'medium',
        reduceMotion: false,
        highContrast: false,
        haptics: true,
        screenReader: false,
        largeText: false,
        colorBlindSupport: false,
      };
    }
  }

  // Theme Management
  async updateTheme(userId: string, theme: 'light' | 'dark' | 'auto'): Promise<boolean> {
    try {
      // Enhanced input validation
      if (!userId) {
        console.error("❌ UserId is required");
        return false;
      }

      if (!theme || !['light', 'dark', 'auto'].includes(theme)) {
        console.error("❌ Valid theme is required (light, dark, or auto)");
        return false;
      }

      await profileService.preferences.updateThemePreference(userId, theme);

      // Update local storage
      await AsyncStorage.setItem(`theme-${userId}`, theme);

      console.log("✅ Theme updated successfully");
      return true;
    } catch (error) {
      console.error("❌ Error updating theme:", error);
      return false;
    }
  }

  async getTheme(userId: string): Promise<'light' | 'dark' | 'auto'> {
    try {
      // Try to get from Firebase first
      const userRef = doc(db, "users", userId);
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        const firebaseTheme = userData.theme || userData.preferences?.theme;

        if (firebaseTheme && ['light', 'dark', 'auto'].includes(firebaseTheme)) {
          // Cache in local storage
          await AsyncStorage.setItem(`theme-${userId}`, firebaseTheme);
          return firebaseTheme;
        }
      }

      // Fallback to local storage
      const theme = await AsyncStorage.getItem(`theme-${userId}`);
      if (theme && ['light', 'dark', 'auto'].includes(theme)) {
        return theme as 'light' | 'dark' | 'auto';
      }

      // Default theme
      const defaultTheme: 'light' | 'dark' | 'auto' = 'light';
      await AsyncStorage.setItem(`theme-${userId}`, defaultTheme);
      return defaultTheme;
    } catch (error) {
      console.error("❌ Error getting theme:", error);
      return 'light'; // Default fallback
    }
  }
}

export const settingsService = new SettingsService();
