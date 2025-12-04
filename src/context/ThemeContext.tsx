import React, { createContext, useContext, useEffect, useState } from 'react';
import { useProfileStore } from '../state/stores/useProfileStore';
import { Colors } from '../components/DesignSystem';

export type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  colors: ThemeColors;
  setTheme: (theme: Theme) => void;
}

interface ThemeColors {
  // Background colors - Clean & Modern
  background: string;
  surface: string;
  surfaceVariant: string;
  
  // Text colors - High Contrast & Readable
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  text: string;
  
  // Brand colors - Bold & Vibrant
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  accent: string;
  
  // Status colors - Clear & Semantic
  success: string;
  warning: string;
  error: string;
  info: string;
  
  // Border colors - Subtle & Modern
  border: string;
  borderLight: string;
  
  // Interactive colors - Responsive & Engaging
  ripple: string;
  overlay: string;
  
  // Special colors - Purposeful & Accessible
  card: string;
  modal: string;
  input: string;
  placeholder: string;

  // Navigation chroma system
  nav: {
    topBar: {
      gradient: string[];
      overlay?: string;
      border: string;
      text: string;
      subtitle: string;
      icon: string;
      iconMuted: string;
      buttonBg: string;
      buttonBgActive: string;
      profileBorder: string;
      blurTint: 'light' | 'dark';
    };
    bottomBar: {
      container: string;
      gradient?: string[];
      border: string;
      shadow: string;
      active: string;
      inactive: string;
      pillBackground: string;
      glow: string;
      fabGradient: string[];
      fabBorder: string;
      fabLabel: string;
    };
  };
}

const lightColors: ThemeColors = {
  // Enhanced light mode with vibrant colors from our Bold design system
  background: '#FFFFFF', // Pure white for clean appearance
  surface: '#F8FAFC', // Subtle light gray for surfaces
  surfaceVariant: '#F1F5F9', // Lighter gray for cards
  
  textPrimary: '#0F172A', // Deep dark for maximum readability
  textSecondary: '#475569', // Medium dark for secondary text
  textTertiary: '#64748B', // Lighter gray for tertiary text
  textInverse: '#FFFFFF', // White text for dark backgrounds
  text: '#0F172A',
  
  primary: Colors.primary[500], // Bright blue for primary actions
  primaryLight: Colors.primary[400], // Lighter blue for hover states
  primaryDark: Colors.primary[600], // Darker blue for pressed states
  secondary: Colors.secondary[500], // Bright green for success
  accent: Colors.accent.purple, // Vibrant purple for accents
  
  success: Colors.semantic.success, // Emerald green for success
  warning: Colors.semantic.warning, // Amber for warnings
  error: Colors.semantic.error, // Red for errors
  info: Colors.semantic.info, // Blue for info
  
  border: '#E2E8F0', // Subtle borders for clean separation
  borderLight: '#F1F5F9', // Lighter borders for subtle elements
  
  ripple: 'rgba(0, 0, 0, 0.1)', // Subtle ripple effect
  overlay: 'rgba(0, 0, 0, 0.5)', // Balanced overlay for modals
  
  card: '#FFFFFF', // White cards for clean appearance
  modal: '#FFFFFF', // Consistent with card colors
  input: '#FFFFFF', // White inputs for clarity
  placeholder: '#94A3B8', // Subtle placeholder text

  nav: {
    topBar: {
      gradient: ['#E9F1F5', '#F4EDFB'],
      overlay: 'rgba(255, 255, 255, 0.55)',
      border: 'rgba(15, 23, 42, 0.08)',
      text: '#172033',
      subtitle: '#4B5A70',
      icon: '#172033',
      iconMuted: 'rgba(23, 32, 51, 0.56)',
      buttonBg: 'rgba(23, 32, 51, 0.08)',
      buttonBgActive: 'rgba(23, 32, 51, 0.14)',
      profileBorder: 'rgba(255, 255, 255, 0.75)',
      blurTint: 'light',
    },
    bottomBar: {
      container: 'rgba(248, 250, 252, 0.92)',
      gradient: ['rgba(248, 250, 252, 0.92)', 'rgba(243, 244, 246, 0.9)'],
      border: 'rgba(15, 23, 42, 0.08)',
      shadow: 'rgba(14, 24, 41, 0.16)',
      active: '#3A4AF4',
      inactive: 'rgba(23, 32, 51, 0.56)',
      pillBackground: 'rgba(59, 90, 246, 0.12)',
      glow: 'rgba(91, 141, 239, 0.45)',
      fabGradient: ['#5B8DEF', '#7B9CF6'],
      fabBorder: 'rgba(255, 255, 255, 0.9)',
      fabLabel: '#172033',
    },
  },
};

const darkColors: ThemeColors = {
  // Enhanced dark mode with vibrant colors from our Bold design system
  background: '#0A0A0A', // Deeper, richer black
  surface: '#1A1A1A', // Dark gray with subtle warmth
  surfaceVariant: '#2A2A2A', // Medium dark for cards
  
  textPrimary: '#FFFFFF', // Pure white for maximum contrast
  textSecondary: '#E0E0E0', // Light gray for secondary text
  textTertiary: '#B0B0B0', // Medium gray for tertiary text
  textInverse: '#0A0A0A', // Dark text for light backgrounds
  text: '#FFFFFF',
  
  primary: Colors.primary[400], // Bright blue for primary actions
  primaryLight: Colors.primary[300], // Lighter blue for hover states
  primaryDark: Colors.primary[500], // Darker blue for pressed states
  secondary: Colors.secondary[400], // Bright green for success
  accent: Colors.accent.purple, // Vibrant purple for accents
  
  success: '#00D4AA', // Brighter green for better dark mode visibility
  warning: '#FFB800', // Brighter amber for warnings
  error: '#FF6B6B', // Brighter red for errors
  info: '#4ECDC4', // Bright cyan for info
  
  border: '#3A3A3A', // Subtle borders that don't overwhelm
  borderLight: '#2A2A2A', // Lighter borders for subtle separation
  
  ripple: 'rgba(255, 255, 255, 0.15)', // More visible ripple effect
  overlay: 'rgba(0, 0, 0, 0.8)', // Stronger overlay for modals
  
  card: '#1A1A1A', // Dark cards with subtle elevation
  modal: '#1A1A1A', // Consistent with card colors
  input: '#2A2A2A', // Slightly lighter than surface for inputs
  placeholder: '#808080', // Better contrast for placeholder text

  nav: {
    topBar: {
      gradient: ['rgba(21, 32, 43, 0.94)', 'rgba(41, 33, 52, 0.92)'],
      overlay: 'rgba(12, 18, 28, 0.35)',
      border: 'rgba(148, 163, 184, 0.12)',
      text: '#F5F7FF',
      subtitle: 'rgba(226, 232, 240, 0.78)',
      icon: '#F5F7FF',
      iconMuted: 'rgba(229, 231, 235, 0.58)',
      buttonBg: 'rgba(255, 255, 255, 0.06)',
      buttonBgActive: 'rgba(159, 167, 255, 0.18)',
      profileBorder: 'rgba(159, 167, 255, 0.65)',
      blurTint: 'dark',
    },
    bottomBar: {
      container: 'rgba(14, 19, 29, 0.92)',
      gradient: ['rgba(14, 19, 29, 0.92)', 'rgba(28, 22, 36, 0.9)'],
      border: 'rgba(148, 163, 184, 0.18)',
      shadow: 'rgba(8, 11, 19, 0.45)',
      active: '#A8B2FF',
      inactive: 'rgba(226, 232, 240, 0.64)',
      pillBackground: 'rgba(90, 108, 255, 0.22)',
      glow: 'rgba(168, 182, 255, 0.55)',
      fabGradient: ['#7F89FF', '#9DA7FF'],
      fabBorder: 'rgba(255, 255, 255, 0.35)',
      fabLabel: '#F5F7FF',
    },
  },
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, setSettings } = useProfileStore();
  const [currentTheme, setCurrentTheme] = useState<Theme>('light');

  const resolveTheme = (preference?: string): Theme =>
    preference === 'dark' ? 'dark' : 'light';

  // Determine the effective theme
  const effectiveTheme = resolveTheme(settings.theme);
  const isDark = effectiveTheme === 'dark';

  // Get colors based on effective theme
  const colors = isDark ? darkColors : lightColors;

  // Update theme when settings change
  useEffect(() => {
    setCurrentTheme(resolveTheme(settings.theme));
  }, [settings.theme]);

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
    // Return a safe default theme instead of throwing an error
    // This prevents the race condition during app initialization
    return {
      theme: 'light',
      isDark: false,
      colors: lightColors,
      setTheme: () => {},
    };
  }
  return context;
};

// Safe color utility function to prevent undefined color issues
export const getSafeColor = (color: string | undefined, fallback: string = '#60A5FA'): string => {
  if (!color || color === 'undefined' || color.includes('undefined')) {
    return fallback;
  }
  return color;
};

// Safe color with alpha utility
export const getSafeColorWithAlpha = (color: string | undefined, alpha: string, fallback: string = '#60A5FA'): string => {
  let safeColor = color ?? fallback;

  if (
    safeColor === 'undefined' ||
    safeColor === 'null' ||
    safeColor.includes('undefined') ||
    safeColor.includes('null')
  ) {
    safeColor = fallback;
  }

  if (!safeColor.startsWith('#')) {
    safeColor = fallback;
  }

  return safeColor + alpha;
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