/**
 * ✅ CONVERTED: From services/themeService.ts
 * Theme management hook
 */

import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Theme = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'user-theme';

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>('light');
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize theme from storage
  useEffect(() => {
    const initializeTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system')) {
          setThemeState(savedTheme as Theme);
        }
        setIsInitialized(true);
      } catch (error) {
        console.warn('⚠️ Failed to load theme preference, using default:', error);
        setThemeState('light');
        setIsInitialized(true);
      }
    };

    initializeTheme();
  }, []);

  // Set theme and save to storage
  const setTheme = useCallback(async (newTheme: Theme) => {
    try {
      setThemeState(newTheme);
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme);
    } catch (error) {
      console.error('❌ Failed to save theme preference:', error);
    }
  }, []);

  // Toggle between light and dark themes
  const toggleTheme = useCallback(async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    await setTheme(newTheme);
  }, [theme, setTheme]);

  return {
    theme,
    setTheme,
    toggleTheme,
    isDarkTheme: theme === 'dark',
    isLightTheme: theme === 'light',
    isSystemTheme: theme === 'system',
    isInitialized,
  };
}

