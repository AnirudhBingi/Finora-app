/**
 * Design Tokens - Standardized spacing, sizing, and styling constants
 * 
 * Usage:
 *   import { SPACING, ICON_SIZES, RADIUS } from '@/constants/designTokens';
 *   style={{ padding: SPACING.lg, borderRadius: RADIUS.md }}
 */

/**
 * Spacing Scale
 * Use consistently across all components
 */
export const SPACING = {
  xs: 4,   // Tight spacing (icon margins)
  sm: 8,   // Component internal spacing
  md: 12,  // Default card padding
  lg: 16,  // Section spacing
  xl: 24,  // Major section gaps
  '2xl': 32, // Screen edges
} as const;

/**
 * Icon Sizes
 * Semantic sizing for different contexts
 */
export const ICON_SIZES = {
  xs: 16,  // Inline icons (next to text)
  sm: 20,  // List item icons
  md: 24,  // Action button icons
  lg: 32,  // Feature icons (prominent)
  xl: 48,  // Empty state icons
  '2xl': 64, // Hero/marketing icons
} as const;

/**
 * Border Radius
 * Consistent rounding for all elements
 */
export const RADIUS = {
  sm: 8,   // Buttons, inputs
  md: 12,  // Cards
  lg: 16,  // Modals, sheets
  xl: 24,  // Modal tops
  full: 9999, // Avatars, chips (fully rounded)
} as const;

/**
 * Typography Scale
 * Font sizes for different text elements
 */
export const FONT_SIZES = {
  xs: 10,   // Captions, labels
  sm: 12,   // Secondary text
  base: 14, // Body text
  md: 16,   // Emphasized text
  lg: 18,   // Section headers
  xl: 20,   // Screen titles
  '2xl': 24, // Large numbers
  '3xl': 32, // Hero amounts
  '4xl': 48, // Mega displays
} as const;

/**
 * Font Weights
 * Semantic weights for hierarchy
 */
export const FONT_WEIGHTS = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

/**
 * Icon Style Rules
 * When to use filled vs outline
 */
export const ICON_STYLES = {
  ACTIVE: 'filled',    // Selected/active state
  INACTIVE: 'outline', // Unselected/inactive state
} as const;

/**
 * Animation Durations
 * Consistent timing for all animations
 */
export const ANIMATION = {
  fast: 150,    // Quick feedback
  normal: 250,  // Standard transitions
  slow: 400,    // Deliberate animations
  verySlow: 600, // Major state changes
} as const;

/**
 * Shadow Elevations
 * Consistent depth/elevation across components
 */
export const SHADOWS = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
} as const;

/**
 * Touch Target Sizes
 * Minimum touch targets for accessibility
 */
export const TOUCH_TARGET = {
  min: 44,    // Minimum for accessibility (44x44)
  comfortable: 48, // Comfortable tap target
  large: 56,  // Large, prominent actions
} as const;

/**
 * Layout Constants
 * Common layout dimensions
 */
export const LAYOUT = {
  screenPadding: SPACING.lg, // 16px
  cardPadding: SPACING.lg,   // 16px
  listItemHeight: 72,         // Standard list item
  headerHeight: 56,           // Header bar height
  tabBarHeight: 64,           // Bottom tab bar
  fabSize: 56,                // Floating action button
} as const;

/**
 * Z-Index Layers
 * Stacking order for overlays
 */
export const Z_INDEX = {
  base: 0,
  dropdown: 10,
  sticky: 20,
  overlay: 30,
  modal: 40,
  toast: 50,
  tooltip: 60,
} as const;

// Type exports for TypeScript intellisense
export type SpacingKey = keyof typeof SPACING;
export type IconSizeKey = keyof typeof ICON_SIZES;
export type RadiusKey = keyof typeof RADIUS;
export type FontSizeKey = keyof typeof FONT_SIZES;
export type ShadowKey = keyof typeof SHADOWS;

