/**
 * @fileoverview Profile Store
 * 
 * Manages user profile data and settings.
 * Extracted from useUserStore.ts for modularity.
 * 
 * @module useProfileStore
 * @version 2.0.0
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { User } from "../../types";
import { profileService } from "../../services/facade/profileService";

type ThemePreference = "light" | "dark" | "auto";

type CommunityTab = "feed" | "members" | "leaderboard" | "marketplace" | "rooms";

interface CommunitySearchEntry {
  id: string;
  name: string;
  tab: CommunityTab;
  filters: Record<string, unknown>;
}

interface CommunityPreferences {
  defaultCity?: string;
  defaultTab: CommunityTab;
  savedSearches: CommunitySearchEntry[];
}

interface AccessibilitySettings {
  fontScale: "small" | "medium" | "large";
  reduceMotion: boolean;
  highContrast: boolean;
  haptics: boolean;
}

interface NotificationSettingsPatch {
  enabled?: boolean;
  email?: boolean;
  sms?: boolean;
  push?: boolean;
  [key: string]: unknown;
}

const COMMUNITY_TABS: CommunityTab[] = ["feed", "members", "leaderboard", "marketplace", "rooms"];

function getDefaultAccessibilitySettings(): AccessibilitySettings {
  return {
    fontScale: "medium",
    reduceMotion: false,
    highContrast: false,
    haptics: true,
  };
}

function getDefaultCommunityPreferences(): CommunityPreferences {
  return {
    defaultCity: undefined,
    defaultTab: "feed",
    savedSearches: [],
  };
}

function normalizeCommunitySearchPayload(payload: Record<string, unknown>): CommunitySearchEntry {
  const rawName = typeof payload.name === "string" ? payload.name.trim() : "";
  const name = rawName.length > 0 ? rawName : "Saved search";

  const rawTab = typeof payload.tab === "string" ? (payload.tab as CommunityTab) : undefined;
  const tab = rawTab && COMMUNITY_TABS.includes(rawTab) ? rawTab : "feed";

  const filters =
    typeof payload.filters === "object" && payload.filters !== null
      ? (payload.filters as Record<string, unknown>)
      : {};

  return {
    id: Date.now().toString(),
    name,
    tab,
    filters,
  };
}

function resolveNotificationToggle(current: boolean, patch: NotificationSettingsPatch): boolean {
  if (typeof patch.enabled === "boolean") {
    return patch.enabled;
  }
  return current;
}

interface DashboardSectionSettings {
  visible: boolean;
  order: number;
}

interface DashboardPreferencesSettings {
  sections: Record<string, DashboardSectionSettings>;
}

interface ProfileSettings {
  theme: ThemePreference;
  currency: string;
  language: string;
  notifications: boolean;
  primaryCurrency: string;
  homeCurrency: string;
  privacy: {
    shareExpenses: boolean;
    shareLocation: boolean;
    shareProfile: boolean;
    shareBudgets: boolean;
  };
  accessibility: AccessibilitySettings;
  communityPreferences: CommunityPreferences;
  dashboardPreferences?: DashboardPreferencesSettings;
  aiAssistant?: {
    allowLLM: boolean;
    persistConversations: boolean;
    allowFinancialCoaching?: boolean; // Financial Coaching consent
  };
}

interface ProfileState {
  currentUser: User | null;
  users: User[];
  settings: ProfileSettings;
  hasManuallySignedOut: boolean;
  isLoading: boolean;

  setCurrentUser: (user: User | null) => void;
  setHasManuallySignedOut: (value: boolean) => void;
  clearUserStore: () => void;
  clearUserStoreCache: () => Promise<void>;
  clearAllUserCaches: () => Promise<void>;
  setUsers: (users: User[]) => void;
  setSettings: (settings: Partial<ProfileSettings>) => void;
  updateSettings: (settings: Partial<ProfileSettings>) => void;
  updateUser: (userId: string, updates: Partial<User>) => void;
  updateCurrentUser: (updates: Partial<User>) => void;
  updateProfileImage: (imageUri: string) => void;
  updateUserPreferences: (preferences: Partial<User["preferences"]>) => void;
  updateUserLocation: (location: string) => void;
  updateUserCurrency: (currency: string) => void;
  updateUserLanguage: (language: string) => void;
  updateTheme: (theme: ThemePreference) => Promise<boolean>;
  updateAccessibilitySettings: (settings: Partial<AccessibilitySettings>) => Promise<boolean>;
  updateNotificationSettings: (settings: NotificationSettingsPatch) => Promise<boolean>;
  updatePrivacySettings: (settings: Partial<ProfileSettings["privacy"]>) => Promise<boolean>;
  saveCommunitySearch: (payload: Record<string, unknown>) => void;
  deleteCommunitySearch: (id: string) => void;
  getUserById: (userId: string) => Promise<User | null>;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: [],
      settings: {
        theme: "light",
        currency: "USD",
        language: "en",
        notifications: true,
        primaryCurrency: "USD",
        homeCurrency: "USD",
        privacy: {
          shareExpenses: true,
          shareLocation: false,
          shareProfile: true,
          shareBudgets: false,
        },
        accessibility: getDefaultAccessibilitySettings(),
        communityPreferences: getDefaultCommunityPreferences(),
        dashboardPreferences: undefined,
        aiAssistant: {
          allowLLM: true,
          persistConversations: false,
          allowFinancialCoaching: false, // Default to false - requires explicit consent
        },
      },
      hasManuallySignedOut: false,
      isLoading: false,

      setCurrentUser: (user) => {
        if (user && user.id !== get().currentUser?.id) {
          AsyncStorage.removeItem("user-storage").catch(error =>
            console.warn("⚠️ Failed to clear old cache:", error)
          );
        }

        set((state) => {
          if (!user) {
            return { currentUser: null };
          }

          const inferredCurrency =
            user.preferences?.currency ||
            user.preferredCurrency ||
            state.settings.primaryCurrency ||
            state.settings.currency ||
            "USD";

          const inferredHomeCurrency =
            user.preferences?.homeCurrency ||
            user.homeCurrency ||
            state.settings.homeCurrency ||
            inferredCurrency;

          const inferredLanguage =
            user.preferences?.language ||
            state.settings.language ||
            "en";

          return {
            currentUser: user,
            settings: {
              ...state.settings,
              currency: inferredCurrency,
              primaryCurrency: inferredCurrency,
              homeCurrency: inferredHomeCurrency,
              language: inferredLanguage,
            },
          };
        });
      },

      setHasManuallySignedOut: (value) => set({ hasManuallySignedOut: value }),

      clearUserStore: () => {
        AsyncStorage.removeItem("user-storage").catch(console.warn);
        set({
          currentUser: null,
          users: [],
          settings: {
            theme: "light",
            currency: "USD",
            language: "en",
            notifications: true,
            primaryCurrency: "USD",
            homeCurrency: "USD",
            privacy: {
              shareExpenses: true,
              shareLocation: false,
              shareProfile: true,
              shareBudgets: false,
            },
            accessibility: getDefaultAccessibilitySettings(),
            communityPreferences: getDefaultCommunityPreferences(),
          },
          hasManuallySignedOut: false,
          isLoading: false,
        });
      },

      clearUserStoreCache: async () => {
        try {
          await AsyncStorage.removeItem("user-storage");
        } catch (error) {
          console.warn("⚠️ Failed to clear cache:", error);
        }
      },

      clearAllUserCaches: async () => {
        try {
          const keys = ["user-storage", "auth-storage", "expense-storage", "chore-storage"];
          for (const key of keys) {
            await AsyncStorage.removeItem(key);
          }
        } catch (error) {
          console.warn("⚠️ Failed to clear caches:", error);
        }
      },

      setUsers: (users) => set({ users }),
      setSettings: (settings) => set((state) => ({ settings: { ...state.settings, ...settings } })),
      updateSettings: (settings) => set((state) => ({ settings: { ...state.settings, ...settings } })),

      saveCommunitySearch: (payload) => {
        const { settings } = get();
        const normalizedSearch = normalizeCommunitySearchPayload(payload);
        set({
          settings: {
            ...settings,
            communityPreferences: {
              ...settings.communityPreferences,
              savedSearches: [...settings.communityPreferences.savedSearches, normalizedSearch],
            },
          },
        });
      },

      deleteCommunitySearch: (id) => {
        const { settings } = get();
        set({
          settings: {
            ...settings,
            communityPreferences: {
              ...settings.communityPreferences,
              savedSearches: settings.communityPreferences.savedSearches.filter((s) => s.id !== id),
            },
          },
        });
      },

      updateUser: (userId, updates) => {
        set((state) => ({
          users: state.users.map((user) =>
            user.id === userId ? { ...user, ...updates } : user
          ),
          currentUser: state.currentUser?.id === userId 
            ? { ...state.currentUser, ...updates } 
            : state.currentUser,
        }));

        const currentUser = get().currentUser;
        if (currentUser?.id === userId) {
          profileService.user.update(userId, updates).catch(console.error);
        }
      },

      updateCurrentUser: (updates) => {
        set((state) => ({
          currentUser: state.currentUser ? { ...state.currentUser, ...updates } : null,
          users: state.users.map((user) =>
            user.id === state.currentUser?.id ? { ...user, ...updates } : user
          ),
        }));

        const currentUser = get().currentUser;
        if (currentUser?.id) {
          profileService.user.update(currentUser.id, updates).catch(console.error);
        }
      },

      updateProfileImage: (imageUri) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          set((state) => ({
            currentUser: { ...state.currentUser!, profileImage: imageUri },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { ...user, profileImage: imageUri } : user
            ),
          }));

          profileService.user.update(currentUser.id, { profileImage: imageUri }).catch(console.error);
        }
      },

      updateUserPreferences: (preferences) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          const updatedPreferences = { 
            ...(currentUser.preferences || {}), 
            ...preferences,
          };
          
          set((state) => ({
            currentUser: { ...state.currentUser!, preferences: updatedPreferences },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { ...user, preferences: updatedPreferences } : user
            ),
          }));

          profileService.preferences.update(currentUser.id, updatedPreferences).catch(console.error);
        }
      },

      updateUserLocation: (location) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          set((state) => ({
            currentUser: { ...state.currentUser!, location },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { ...user, location } : user
            ),
          }));

          profileService.user.update(currentUser.id, { location }).catch(console.error);
        }
      },

      updateUserCurrency: (currency) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          const updatedPreferences = { 
            ...(currentUser.preferences || {}), 
            currency,
          };
          
          set((state) => ({
            currentUser: { 
              ...state.currentUser!, 
              preferences: updatedPreferences,
              preferredCurrency: currency
            },
            settings: {
              ...state.settings,
              currency: currency,
              primaryCurrency: currency
            },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { 
                ...user, 
                preferences: updatedPreferences,
                preferredCurrency: currency 
              } : user
            ),
          }));

          profileService.preferences.updateCurrency(currentUser.id, currency).catch(console.error);
        }
      },

      updateUserLanguage: (language) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          const updatedPreferences = { 
            ...(currentUser.preferences || {}), 
            language,
          };
          
          set((state) => ({
            currentUser: { 
              ...state.currentUser!, 
              preferences: updatedPreferences
            },
            settings: {
              ...state.settings,
              language: language
            },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { 
                ...user, 
                preferences: updatedPreferences
              } : user
            ),
          }));

          profileService.preferences.updateLanguage(currentUser.id, language).catch(console.error);
        }
      },

      updateTheme: async (theme) => {
        const currentUser = get().currentUser;
        if (!currentUser) {
          await profileService.theme.saveLocal(theme);
          get().updateSettings({ theme });
          return true;
        }

        await profileService.preferences.updateThemePreference(currentUser.id, theme);
        set((state) => ({
          settings: {
            ...state.settings,
            theme,
          },
        }));
        return true;
      },

      updateAccessibilitySettings: async (settings) => {
        const currentUser = get().currentUser;
        if (!currentUser) return false;

        await profileService.preferences.updateAccessibility(currentUser.id, settings);
        set((state) => {
          const mergedAccessibility: AccessibilitySettings = {
            ...state.settings.accessibility,
            ...settings,
          };
          return {
            settings: {
              ...state.settings,
              accessibility: mergedAccessibility,
            },
          };
        });
        return true;
      },

      updateNotificationSettings: async (settings) => {
        const currentUser = get().currentUser;
        if (!currentUser) return false;

        await profileService.preferences.updateNotifications(currentUser.id, settings);
        set((state) => ({
          settings: {
            ...state.settings,
            notifications: resolveNotificationToggle(state.settings.notifications, settings),
          },
        }));
        return true;
      },

      updatePrivacySettings: async (settings) => {
        set((state) => ({
          settings: {
            ...state.settings,
            privacy: { ...state.settings.privacy, ...settings },
          },
        }));
        return true;
      },

      getUserById: async (userId: string): Promise<User | null> => {
        try {
          // First check if user is in local store
          const state = get();
          const localUser = state.users.find(u => u.id === userId) || 
                           (state.currentUser?.id === userId ? state.currentUser : null);
          if (localUser) {
            return localUser;
          }

          // Fetch from Firebase using profileService (which has proper Firestore setup)
          try {
            const { profileService } = await import("../../services/facade/profileService");
            const user = await profileService.user.get(userId);
            if (user) {
              // Cache in store
              set((state) => ({
                users: [...state.users.filter(u => u.id !== userId), user]
              }));
            }
            return user;
          } catch (serviceError) {
            // Fallback to direct Firestore access if profileService fails
            const { doc, getDoc } = await import("firebase/firestore");
            const { getFirestore } = await import("../../lib/firebase");
            const db = getFirestore();
            
            if (!db) {
              console.error("❌ Firestore not initialized");
              return null;
            }
            
            const userDoc = await getDoc(doc(db, "users", userId));
            if (!userDoc.exists()) return null;
            
            const user = { id: userDoc.id, ...userDoc.data() } as User;
            
            // Cache in store
            set((state) => ({
              users: [...state.users.filter(u => u.id !== userId), user]
            }));
            
            return user;
          }
        } catch (error) {
          console.error("❌ Failed to get user:", error);
          return null;
        }
      },
    }),
    {
      name: "user-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentUser: state.currentUser,
        settings: state.settings,
      }),
    },
  ),
);

export default useProfileStore;

