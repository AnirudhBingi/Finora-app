/**
 * Dashboard Preferences Hook
 * 
 * Manages user preferences for dashboard quick action sections:
 * - Section visibility (show/hide)
 * - Section order (reordering)
 * 
 * Preferences are stored in user settings and synced with Firestore.
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useProfileStore } from '../state/stores/useProfileStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface DashboardSectionPreferences {
  visible: boolean;
  order: number;
}

export interface DashboardPreferences {
  sections: Record<string, DashboardSectionPreferences>;
}

const DEFAULT_PREFERENCES: DashboardPreferences = {
  sections: {
    billchop: { visible: true, order: 0 },
    personalFinance: { visible: true, order: 1 },
    chores: { visible: true, order: 2 },
    rideshare: { visible: true, order: 3 },
    community: { visible: true, order: 4 },
  },
};

const STORAGE_KEY = 'dashboard_preferences';

/**
 * Hook to manage dashboard section preferences
 * 
 * @returns Preferences state and actions to update them
 */
export function useDashboardPreferences() {
  const { settings, updateSettings } = useProfileStore();
  const [preferences, setPreferences] = useState<DashboardPreferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);

  // Memoize settings dashboardPreferences to prevent unnecessary re-renders
  const dashboardPrefsFromSettings = useMemo(() => {
    return settings?.dashboardPreferences as DashboardPreferences | undefined;
  }, [settings?.dashboardPreferences]);

  // Load preferences from settings or AsyncStorage (only once on mount or when settings actually change)
  useEffect(() => {
    let isMounted = true;
    
    const loadPreferences = async () => {
      try {
        setIsLoading(true);
        
        // Try to load from user settings first (synced with Firestore)
        if (dashboardPrefsFromSettings) {
          if (isMounted) {
            setPreferences(dashboardPrefsFromSettings);
            setIsLoading(false);
          }
          return;
        }

        // Fallback to AsyncStorage (only if not in settings)
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (isMounted) {
          if (stored) {
            try {
              const parsed = JSON.parse(stored) as DashboardPreferences;
              setPreferences(parsed);
            } catch (parseError) {
              console.warn('⚠️ Failed to parse stored preferences:', parseError);
              setPreferences(DEFAULT_PREFERENCES);
            }
          } else {
            setPreferences(DEFAULT_PREFERENCES);
          }
          setIsLoading(false);
        }
      } catch (error) {
        console.warn('⚠️ Failed to load dashboard preferences:', error);
        if (isMounted) {
          setPreferences(DEFAULT_PREFERENCES);
          setIsLoading(false);
        }
      }
    };

    loadPreferences();
    
    return () => {
      isMounted = false;
    };
  }, [dashboardPrefsFromSettings]);

  // Save preferences to both settings and AsyncStorage
  // Use ref to prevent infinite loops when updateSettings triggers settings change
  const isSavingRef = React.useRef(false);
  
  const savePreferences = useCallback(async (newPreferences: DashboardPreferences) => {
    // Prevent recursive saves
    if (isSavingRef.current) {
      return;
    }
    
    try {
      isSavingRef.current = true;
      setPreferences(newPreferences);
      
      // Save to AsyncStorage for immediate access
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newPreferences));
      
      // Save to user settings (will sync with Firestore)
      // Only update if preferences actually changed to prevent loops
      if (updateSettings && JSON.stringify(newPreferences) !== JSON.stringify(dashboardPrefsFromSettings)) {
        await updateSettings({ dashboardPreferences: newPreferences });
      }
    } catch (error) {
      console.error('❌ Failed to save dashboard preferences:', error);
    } finally {
      isSavingRef.current = false;
    }
  }, [updateSettings, dashboardPrefsFromSettings]);

  // Toggle section visibility
  const toggleSection = useCallback(async (sectionId: string) => {
    const newPreferences = {
      ...preferences,
      sections: {
        ...preferences.sections,
        [sectionId]: {
          ...preferences.sections[sectionId],
          visible: !(preferences.sections[sectionId]?.visible ?? true),
        },
      },
    };
    await savePreferences(newPreferences);
  }, [preferences, savePreferences]);

  // Update section order
  const updateSectionOrder = useCallback(async (sectionId: string, newOrder: number) => {
    const newPreferences = {
      ...preferences,
      sections: {
        ...preferences.sections,
        [sectionId]: {
          ...preferences.sections[sectionId],
          order: newOrder,
        },
      },
    };
    await savePreferences(newPreferences);
  }, [preferences, savePreferences]);

  // Reset to defaults
  const resetPreferences = useCallback(async () => {
    await savePreferences(DEFAULT_PREFERENCES);
  }, [savePreferences]);

  return {
    preferences,
    isLoading,
    toggleSection,
    updateSectionOrder,
    resetPreferences,
  };
}

