import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ============================================================================
// UNIFIED BOLD DESIGN SYSTEM FOR BILLCHOP
// Inspired by Local Finances App + Modern Dashboard Aesthetic
// ============================================================================

// Enhanced Color Palette - Bold & Vibrant (Local Finances Inspired)
export const Colors = {
  // Primary Brand Colors - Bold & Modern
  primary: {
    50: '#F0F9FF',
    100: '#E0F2FE',
    200: '#BAE6FD',
    300: '#7DD3FC',
    400: '#38BDF8',
    500: '#0EA5E9', // Bright Blue
    600: '#0284C7',
    700: '#0369A1',
    800: '#075985',
    900: '#0C4A6E',
  },
  
  // Secondary Colors - Vibrant & Energetic
  secondary: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E', // Success Green (Local Finances)
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14532D',
  },
  
  // Accent Colors - Bold & Eye-Catching
  accent: {
    purple: '#8B5CF6', // Vibrant Purple (Local Finances)
    orange: '#F97316', // Bright Orange
    pink: '#EC4899',   // Bright Pink
    teal: '#06B6D4',   // Bright Cyan (Local Finances)
    amber: '#F59E0B',  // Vibrant Amber
    indigo: '#6366F1', // Modern Indigo
    rose: '#F43F5E',   // Bold Rose
    emerald: '#10B981', // Emerald Green (Local Finances)
  },
  
  // Semantic Colors - High Contrast & Clear
  semantic: {
    success: '#10B981', // Emerald Green (Local Finances)
    warning: '#F59E0B', // Amber
    error: '#EF4444',   // Red (Local Finances)
    info: '#3B82F6',    // Blue (Local Finances)
    danger: '#DC2626',  // Dark Red
    caution: '#D97706', // Dark Amber
  },
  
  // Neutral Colors - Modern & Clean
  neutral: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },
  
  // Background Colors - Clean & Modern
  background: {
    primary: '#FFFFFF',
    secondary: '#F8FAFC',
    tertiary: '#F1F5F9',
    dark: '#0F172A',
    darkSecondary: '#1E293B',
    darkTertiary: '#334155',
  },
  
  // Text Colors - High Contrast & Readable
  text: {
    primary: '#0F172A',
    secondary: '#475569',
    tertiary: '#64748B',
    inverse: '#FFFFFF',
    muted: '#94A3B8',
    accent: '#3B82F6',
  },

  // Card Colors - Modern & Elevated
  card: {
    primary: '#FFFFFF',
    secondary: '#F8FAFC',
    accent: '#F0F9FF',
    success: '#F0FDF4',
    warning: '#FFFBEB',
    error: '#FEF2F2',
    info: '#EFF6FF',
  },

  // Border Colors - Subtle & Modern
  border: {
    primary: '#E2E8F0',
    secondary: '#F1F5F9',
    accent: '#CBD5E1',
    success: '#BBF7D0',
    warning: '#FED7AA',
    error: '#FECACA',
    info: '#BFDBFE',
  },

  // Shadow Colors - Subtle & Modern
  shadow: {
    light: 'rgba(0, 0, 0, 0.05)',
    medium: 'rgba(0, 0, 0, 0.1)',
    heavy: 'rgba(0, 0, 0, 0.15)',
    colored: 'rgba(59, 130, 246, 0.15)',
  }
};

// Enhanced Typography Scale - Bold & Modern
export const Typography = {
  // Display Text - Bold & Impactful
  display: {
    large: {
      fontSize: 36,
      fontWeight: '800' as const,
      lineHeight: 44,
      letterSpacing: -0.8,
    },
    medium: {
      fontSize: 28,
      fontWeight: '700' as const,
      lineHeight: 36,
      letterSpacing: -0.5,
    },
    small: {
      fontSize: 24,
      fontWeight: '700' as const,
      lineHeight: 32,
      letterSpacing: -0.3,
    },
  },
  
  // Heading Text - Clear Hierarchy
  heading: {
    h1: {
      fontSize: 32,
      fontWeight: '700' as const,
      lineHeight: 40,
      letterSpacing: -0.5,
    },
    h2: {
      fontSize: 28,
      fontWeight: '600' as const,
      lineHeight: 36,
      letterSpacing: -0.3,
    },
    h3: {
      fontSize: 24,
      fontWeight: '600' as const,
      lineHeight: 32,
      letterSpacing: -0.2,
    },
    h4: {
      fontSize: 20,
      fontWeight: '600' as const,
      lineHeight: 28,
      letterSpacing: -0.1,
    },
    h5: {
      fontSize: 18,
      fontWeight: '600' as const,
      lineHeight: 26,
      letterSpacing: 0,
    },
    h6: {
      fontSize: 16,
      fontWeight: '600' as const,
      lineHeight: 24,
      letterSpacing: 0,
    },
  },
  
  // Body Text - Readable & Clean
  body: {
    large: {
      fontSize: 18,
      fontWeight: '400' as const,
      lineHeight: 28,
      letterSpacing: 0,
    },
    medium: {
      fontSize: 16,
      fontWeight: '400' as const,
      lineHeight: 24,
      letterSpacing: 0,
    },
    small: {
      fontSize: 14,
      fontWeight: '400' as const,
      lineHeight: 20,
      letterSpacing: 0,
    },
    caption: {
      fontSize: 12,
      fontWeight: '400' as const,
      lineHeight: 16,
      letterSpacing: 0,
    },
  },
  
  // Button Text - Bold & Actionable
  button: {
    large: {
      fontSize: 18,
      fontWeight: '600' as const,
      lineHeight: 24,
      letterSpacing: 0,
    },
    medium: {
      fontSize: 16,
      fontWeight: '600' as const,
      lineHeight: 20,
      letterSpacing: 0,
    },
    small: {
      fontSize: 14,
      fontWeight: '600' as const,
      lineHeight: 18,
      letterSpacing: 0,
    },
  },
  
  // Label Text - Clear & Informative
  label: {
    large: {
      fontSize: 16,
      fontWeight: '500' as const,
      lineHeight: 20,
      letterSpacing: 0,
    },
    medium: {
      fontSize: 14,
      fontWeight: '500' as const,
      lineHeight: 18,
      letterSpacing: 0,
    },
    small: {
      fontSize: 12,
      fontWeight: '500' as const,
      lineHeight: 16,
      letterSpacing: 0,
    },
  }
};

// Enhanced Spacing Scale - Consistent & Modern
export const Spacing = {
  // Micro Spacing
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  
  // Component Spacing
  component: {
    padding: 16,
    margin: 16,
    gap: 12,
    radius: 12,
  },
  
  // Layout Spacing
  layout: {
    padding: 20,
    margin: 20,
    gap: 16,
    section: 32,
  },
  
  // Screen Spacing
  screen: {
    padding: 24,
    margin: 24,
    gap: 20,
    section: 40,
  }
};

// Enhanced Border Radius Scale - Modern & Consistent
export const BorderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  full: 9999,
  
  // Component Specific
  button: 12,
  card: 16,
  input: 12,
  modal: 20,
};

// Enhanced Shadow Scale - Modern & Subtle
export const Shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: Colors.shadow.light,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: Colors.shadow.medium,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: Colors.shadow.heavy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 6,
  },
  colored: {
    shadowColor: Colors.shadow.colored,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  }
};

// Enhanced Card Styles - Modern & Elevated
export const CardStyles = {
  primary: {
    backgroundColor: Colors.card.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.component.padding,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border.primary,
  },
  secondary: {
    backgroundColor: Colors.card.secondary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.component.padding,
    ...Shadows.sm,
    borderWidth: 1,
    borderColor: Colors.border.secondary,
  },
  accent: {
    backgroundColor: Colors.card.accent,
    borderRadius: BorderRadius.lg,
    padding: Spacing.component.padding,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border.info,
  },
  success: {
    backgroundColor: Colors.card.success,
    borderRadius: BorderRadius.lg,
    padding: Spacing.component.padding,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border.success,
  },
  warning: {
    backgroundColor: Colors.card.warning,
    borderRadius: BorderRadius.lg,
    padding: Spacing.component.padding,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border.warning,
  },
  error: {
    backgroundColor: Colors.card.error,
    borderRadius: BorderRadius.lg,
    padding: Spacing.component.padding,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border.error,
  },
  info: {
    backgroundColor: Colors.card.info,
    borderRadius: BorderRadius.lg,
    padding: Spacing.component.padding,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border.info,
  },
};

// Enhanced Button Styles - Bold & Actionable
export const ButtonStyles = {
  primary: {
    backgroundColor: Colors.primary[500],
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    ...Shadows.sm,
  },
  secondary: {
    backgroundColor: Colors.card.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border.primary,
  },
  success: {
    backgroundColor: Colors.semantic.success,
      borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    ...Shadows.sm,
    },
  warning: {
    backgroundColor: Colors.semantic.warning,
    borderRadius: BorderRadius.button,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg,
    ...Shadows.sm,
  },
  error: {
    backgroundColor: Colors.semantic.error,
      borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    ...Shadows.sm,
    },
  ghost: {
    backgroundColor: 'transparent',
      borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    },
  };

// Enhanced Input Styles - Modern & Clean
export const InputStyles = {
    primary: {
    backgroundColor: Colors.card.primary,
    borderRadius: BorderRadius.input,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.component.padding,
    borderWidth: 1,
    borderColor: Colors.border.primary,
    ...Shadows.sm,
  },
  focused: {
    backgroundColor: Colors.card.primary,
    borderRadius: BorderRadius.input,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.component.padding,
    borderWidth: 2,
      borderColor: Colors.primary[500],
    ...Shadows.md,
  },
  error: {
    backgroundColor: Colors.card.error,
    borderRadius: BorderRadius.input,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.component.padding,
    borderWidth: 2,
      borderColor: Colors.semantic.error,
    ...Shadows.sm,
  },
};

// Enhanced Gradient Presets - Bold & Modern
export const Gradients = {
  primary: ['#0EA5E9', '#3B82F6'],
  secondary: ['#22C55E', '#10B981'],
  accent: ['#8B5CF6', '#EC4899'],
  success: ['#10B981', '#059669'],
  warning: ['#F59E0B', '#D97706'],
  error: ['#EF4444', '#DC2626'],
  info: ['#3B82F6', '#1D4ED8'],
  sunset: ['#F97316', '#EC4899'],
  ocean: ['#06B6D4', '#0891B2'],
  forest: ['#22C55E', '#16A34A'],
};

// Enhanced Animation Presets - Smooth & Modern
export const Animations = {
  duration: {
    fast: 200,
    normal: 300,
    slow: 500,
  },
  easing: {
    ease: 'ease',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
  },
  scale: {
    pressed: 0.95,
    hover: 1.05,
  },
  opacity: {
    pressed: 0.8,
    disabled: 0.5,
  },
};

// Enhanced Icon Sizes - Consistent & Scalable
export const IconSizes = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
  
  // Component Specific
  button: 20,
  card: 24,
  header: 28,
  hero: 48,
};

// Enhanced Z-Index Scale - Proper Layering
export const ZIndex = {
  base: 0,
  card: 1,
  button: 2,
  modal: 10,
  overlay: 20,
  tooltip: 30,
  dropdown: 40,
  notification: 50,
  toast: 60,
};

// Enhanced Breakpoints - Responsive Design
export const Breakpoints = {
  mobile: 480,
  tablet: 768,
  desktop: 1024,
  wide: 1280,
};

// Enhanced Theme Utilities - Dynamic & Adaptive
export const ThemeUtils = {
  // Get contrast color for text on colored backgrounds
  getContrastColor: (backgroundColor: string): string => {
    // Simple contrast logic - can be enhanced with proper color theory
    const hex = backgroundColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 128 ? Colors.text.primary : Colors.text.inverse;
  },
  
  // Get alpha version of color
  getAlphaColor: (color: string, alpha: number): string => {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  },
  
  // Get complementary color
  getComplementaryColor: (color: string): string => {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    return `#${(255 - r).toString(16).padStart(2, '0')}${(255 - g).toString(16).padStart(2, '0')}${(255 - b).toString(16).padStart(2, '0')}`;
  },
};

// Enhanced Component Mixins - Reusable Styles
export const ComponentMixins = {
  // Card with hover effect
  cardHover: {
    ...CardStyles.primary,
    transform: [{ scale: 1.02 }],
    ...Shadows.lg,
  },
  
  // Button with pressed effect
  buttonPressed: {
    transform: [{ scale: Animations.scale.pressed }],
    opacity: Animations.opacity.pressed,
  },
  
  // Input with focus effect
  inputFocused: {
    ...InputStyles.focused,
    transform: [{ scale: 1.01 }],
  },
  
  // Icon with background
  iconWithBackground: (color: string, size: number = IconSizes.md) => ({
    width: size + 16,
    height: size + 16,
    borderRadius: (size + 16) / 2,
    backgroundColor: color,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  }),
};

// Enhanced Layout Utilities - Consistent Spacing
export const LayoutUtils = {
  // Standard section spacing
  section: {
    marginBottom: Spacing.layout.section,
    paddingHorizontal: Spacing.layout.padding,
  },
  
  // Standard card spacing
  card: {
    marginBottom: Spacing.component.margin,
    padding: Spacing.component.padding,
  },
  
  // Standard button spacing
  button: {
    marginVertical: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  
  // Standard input spacing
  input: {
    marginBottom: Spacing.component.margin,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.component.padding,
  },
};

// Export all enhanced design tokens
export default {
  Colors,
  Typography,
  Spacing,
  BorderRadius,
  Shadows,
  CardStyles,
  ButtonStyles,
  InputStyles,
  Gradients,
  Animations,
  IconSizes,
  ZIndex,
  Breakpoints,
  ThemeUtils,
  ComponentMixins,
  LayoutUtils,
};
