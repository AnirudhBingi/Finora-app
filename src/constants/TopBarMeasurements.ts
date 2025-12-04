/**
 * Standardized TopBar Measurements
 * 
 * All TopBars across the application must use these exact measurements
 * to ensure visual consistency and prevent jarring transitions between screens.
 * 
 * CURRENT MEASUREMENTS (Balanced 28px design):
 * - Total height: 28px (balanced for content space and usability)
 * - paddingTop: Safe area only
 * - paddingBottom: 4px
 * - minHeight: 28px
 * - buttonSize: 28px (matches height for perfect fit)
 * - buttonIconSize: 16px (balanced for 28px buttons)
 * - profileSize: 28px (matches height for perfect fit)
 * - titleFontSize: 16px (balanced for 28px height)
 * - subtitleFontSize: 12px (proportional to title)
 */

import { Platform } from 'react-native';

export const TOPBAR_MEASUREMENTS = {
  // Padding - Balanced for optimal content space
  paddingTop: (insets: number) => Math.max(insets, 0), // Minimal safe area only
  paddingBottom: 4, // Comfortable padding
  paddingHorizontal: 12, // Comfortable horizontal spacing
  
  // Heights - Balanced 28px target
  minHeight: (insets: number) => Math.max(insets, 28), // Balanced height
  
  // Button sizes - Optimized for 28px height
  buttonSize: 28, // Matches TopBar height
  buttonRadius: 14, // Proportional to button size
  buttonIconSize: 16, // Balanced for 28px buttons
  buttonMarginRight: 8, // Consistent spacing
  buttonMarginRightSmall: 6, // Consistent spacing
  
  // Profile picture - Optimized for 28px height
  profileSize: 28, // Matches TopBar height
  profileRadius: 14, // Proportional to profile size
  profileIconSize: 16, // Balanced for 28px profile
  
  // Typography - Optimized for 28px height
  titleFontSize: 16, // Balanced for 28px height
  titleFontWeight: '600' as const, // Slightly lighter for better readability
  titleLetterSpacing: 0.2, // Better spacing
  
  subtitleFontSize: 12, // Proportional to 16px title
  subtitleFontWeight: '500' as const,
  subtitleLineHeight: 14, // Proportional to font size
  subtitleMarginTop: 1, // Compact spacing
  
  // Small text - Optimized for 28px height
  smallTextFontSize: 11, // Balanced for 28px height
  smallTextIconSize: 12, // Balanced icon size
  smallTextMarginLeft: 4, // Compact spacing
  
  // Notification badge - Optimized for 28px height
  badgeSize: 14, // Balanced badge size
  badgeRadius: 7, // Proportional to badge size
  badgeFontSize: 9, // Readable in smaller badge
  badgeFontWeight: '700' as const,
  badgeOffset: -2, // Better positioning
  
  // Progress indicators - Readable and consistent across all variants
  progressHeight: 2, // Maintained for visibility
  progressRadius: 1, // Proportional
  progressMarginRight: 8, // Comfortable spacing
  progressTextSize: 12, // Readable and consistent across all variants
  progressTextWeight: '600' as const,
  
  // Buttons with text - Optimized for 28px height
  textButtonPaddingH: 10, // Comfortable padding
  textButtonPaddingV: 4, // Balanced vertical padding
  textButtonRadius: 14, // Proportional
  textButtonFontSize: 13, // Balanced for 28px height
  textButtonFontWeight: '600' as const,
  textButtonMarginRight: 6, // Consistent spacing
  
  // Safe area insets handling - Ultra-minimal for 16px height
  getSafeTopPadding: (insets: number) => Math.max(insets, 0), // Only system safe area, no extra padding
  
  // Background opacity
  buttonBackgroundOpacity: 0.15,
  buttonPressedBackgroundOpacity: 0.2,
  
  // Colors (use rgba for consistency)
  whiteColor: '#FFFFFF',
  whiteOpacity90: 'rgba(255,255,255,0.9)',
  whiteOpacity80: 'rgba(255,255,255,0.8)',
  whiteOpacity15: 'rgba(255,255,255,0.15)',
  whiteOpacity20: 'rgba(255,255,255,0.2)',
  
  // Badge/Pill badges - Optimized for 28px height
  badgePaddingH: 8,
  badgePaddingV: 3,
  badgeIconSize: 12,
  badgeFontSizeText: 11,
  badgeLetterSpacing: 0.5,
  badgeMarginLeft: 4,
  badgeMarginBottom: 0,
} as const;

/**
 * Get consistent font family based on platform
 */
export const getTopBarFontFamily = (weight: 'regular' | 'medium' | 'bold' = 'regular') => {
  if (Platform.OS === 'ios') {
    switch (weight) {
      case 'bold': return 'SF Pro Display';
      case 'medium': return 'SF Pro Text';
      default: return 'SF Pro Text';
    }
  }
  switch (weight) {
    case 'bold': return 'sans-serif-bold';
    case 'medium': return 'sans-serif-medium';
    default: return 'sans-serif';
  }
};

