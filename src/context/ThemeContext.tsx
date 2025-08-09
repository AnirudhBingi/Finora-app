import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { useUserStore } from '../state/useUserStore';

export type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  colors: ThemeColors;
  setTheme: (theme: Theme) => void;
}

interface ThemeColors {
  // Background colors
  background: string;
  surface: string;
  surfaceVariant: string;
  
  // Text colors
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  
  // Brand colors
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  accent: string;
  
  // Status colors
  success: string;
  warning: string;
  error: string;
  info: string;
  
  // Border colors
  border: string;
  borderLight: string;
  
  // Interactive colors
  ripple: string;
  overlay: string;
  
  // Special colors
  card: string;
  modal: string;
  input: string;
  placeholder: string;
}

const lightColors: ThemeColors = {
  background: '#FFFFFF',
  surface: '#F8F9FA',
  surfaceVariant: '#F1F3F4',
  
  textPrimary: '#1A1A1A',
  textSecondary: '#5F6368',
  textTertiary: '#9AA0A6',
  textInverse: '#FFFFFF',
  
  primary: '#8B5CF6',
  primaryLight: '#A78BFA',
  primaryDark: '#7C3AED',
  secondary: '#06B6D4',
  accent: '#F59E0B',
  
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  
  ripple: 'rgba(0, 0, 0, 0.1)',
  overlay: 'rgba(0, 0, 0, 0.5)',
  
  card: '#FFFFFF',
  modal: '#FFFFFF',
  input: '#FFFFFF',
  placeholder: '#9CA3AF',
};

const darkColors: ThemeColors = {
  // Align with DashboardScreen palette for consistent dark mode
  background: '#111827',
  surface: '#1F2937',
  surfaceVariant: '#2A2A2A',
  
  textPrimary: '#F9FAFB',
  textSecondary: '#D1D5DB',
  textTertiary: '#9CA3AF',
  textInverse: '#111827',
  
  primary: '#A78BFA',
  primaryLight: '#C4B5FD',
  primaryDark: '#8B5CF6',
  secondary: '#22D3EE',
  accent: '#FBBF24',
  
  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',
  info: '#60A5FA',
  
  border: '#374151',
  borderLight: '#4B5563',
  
  ripple: 'rgba(255, 255, 255, 0.1)',
  overlay: 'rgba(0, 0, 0, 0.7)',
  
  card: '#1F2937',
  modal: '#1F2937',
  input: '#1F2937',
  placeholder: '#6B7280',
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const { settings, setSettings } = useUserStore();
  const [currentTheme, setCurrentTheme] = useState<Theme>('system');

  // Determine the effective theme
  const effectiveTheme = settings.theme === 'system' ? (systemColorScheme || 'light') : settings.theme;
  const isDark = effectiveTheme === 'dark';

  // Get colors based on effective theme
  const colors = isDark ? darkColors : lightColors;

  // Update theme when settings change
  useEffect(() => {
    setCurrentTheme(settings.theme);
  }, [settings.theme]);

  // Update theme when system color scheme changes
  useEffect(() => {
    if (settings.theme === 'system') {
      // Theme will be updated automatically through the effectiveTheme calculation
    }
  }, [systemColorScheme, settings.theme]);

  const setTheme = (theme: Theme) => {
    setSettings({ theme });
  };

  const value: ThemeContextType = {
    theme: currentTheme,
    isDark,
    colors,
    setTheme,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Utility hook for components that need theme-aware styling
export const useThemeStyles = () => {
  const { colors, isDark } = useTheme();
  
  return {
    colors,
    isDark,
    // Common style patterns
    container: {
      backgroundColor: colors.background,
    },
    card: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
    },
    text: {
      color: colors.textPrimary,
    },
    textSecondary: {
      color: colors.textSecondary,
    },
    textTertiary: {
      color: colors.textTertiary,
    },
    input: {
      backgroundColor: colors.input,
      borderColor: colors.border,
      color: colors.textPrimary,
    },
    button: {
      backgroundColor: colors.primary,
    },
    buttonText: {
      color: colors.textInverse,
    },
  };
}; 