import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Linking, Platform } from "react-native";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "./firebase";
import { dataSyncService } from "./dataSyncService";
import { sanitizeForFirestore } from "../utils/firebaseUtils";

export interface ProfileData {
  name: string;
  email: string;
  phoneNumber?: string;
  profilePicture?: string;
  bio?: string;
  location?: {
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

export interface ExportData {
  expenses: any[];
  chores: any[];
  budgets: any[];
  goals: any[];
  friends: any[];
  groups: any[];
  settings: any;
  exportDate: Date;
}

class SettingsService {
  // Profile Management
  async updateProfile(userId: string, profileData: ProfileData): Promise<boolean> {
    try {
      // Update profile in Firebase
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, sanitizeForFirestore(profileData));

      // Update community member if exists
      try {
        await dataSyncService.updateCommunityMemberByUserId(userId, {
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
      return true;
    } catch (error) {
      console.error("❌ Error updating profile:", error);
      return false;
    }
  }

  // Privacy Settings
  async updatePrivacySettings(userId: string, updates: Partial<PrivacySettings>): Promise<boolean> {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, sanitizeForFirestore(updates));

      // Keep community member visibility in sync
      if (typeof updates.showInCommunityDirectory === "boolean") {
        try {
          await dataSyncService.updateCommunityMemberByUserId(userId, {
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

  // Data Export
  async exportUserData(userId: string): Promise<string | null> {
    try {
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
      };

      // Get expenses from Firebase
      try {
        const expenses = await dataSyncService.getUserExpenses(userId);
        exportData.expenses = expenses;
      } catch (e) {
        console.log("Failed to export expenses:", e);
      }

      // Get chores from Firebase
      try {
        const chores = await dataSyncService.getUserChores(userId);
        exportData.chores = chores;
      } catch (e) {
        console.log("Failed to export chores:", e);
      }

      // Get budgets from Firebase
      try {
        const budgets = await dataSyncService.getUserBudgets(userId);
        exportData.budgets = budgets;
      } catch (e) {
        console.log("Failed to export budgets:", e);
      }

      // Get goals from Firebase
      try {
        const goals = await dataSyncService.getUserGoals(userId);
        exportData.goals = goals;
      } catch (e) {
        console.log("Failed to export goals:", e);
      }

      // Get friends from Firebase
      try {
        const friends = await dataSyncService.getFriendsList(userId);
        exportData.friends = friends;
      } catch (e) {
        console.log("Failed to export friends:", e);
      }

      // Get groups from Firebase
      try {
        const groups = await dataSyncService.getUserGroups(userId);
        exportData.groups = groups;
      } catch (e) {
        console.log("Failed to export groups:", e);
      }

      // Get settings
      try {
        const privacySettings = await this.getPrivacySettings(userId);
        exportData.settings = { privacy: privacySettings };
      } catch (e) {
        console.log("Failed to export settings:", e);
      }

      // Convert to JSON string
      const jsonData = JSON.stringify(exportData, null, 2);

      // Save to local storage for user to access
      const fileName = `billchop-export-${userId}-${new Date().toISOString().split("T")[0]}.json`;
      await AsyncStorage.setItem(fileName, jsonData);

      console.log("✅ Data export completed successfully");
      return fileName;
    } catch (error) {
      console.error("❌ Error exporting user data:", error);
      return null;
    }
  }

  // Currency Management
  async updatePrimaryCurrency(userId: string, currency: string): Promise<boolean> {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(
        userRef,
        sanitizeForFirestore({
          "preferences.currency": currency,
          primaryCurrency: currency,
        }),
      );

      // Update local storage
      await AsyncStorage.setItem(`currency-${userId}`, currency);

      console.log("✅ Primary currency updated successfully");
      return true;
    } catch (error) {
      console.error("❌ Error updating primary currency:", error);
      return false;
    }
  }

  async updateHomeCurrency(userId: string, currency: string): Promise<boolean> {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, sanitizeForFirestore({ homeCurrency: currency }));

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
      const userRef = doc(db, "users", userId);
      await updateDoc(
        userRef,
        sanitizeForFirestore({
          "preferences.language": language,
          language: language,
        }),
      );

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
      await updateDoc(
        userRef,
        sanitizeForFirestore({
          "preferences.notifications": settings,
          notificationSettings: settings,
        }),
      );

      // Update local storage
      await AsyncStorage.setItem(`notifications-${userId}`, JSON.stringify(settings));

      console.log("✅ Notification settings updated successfully");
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
}

export const settingsService = new SettingsService();
