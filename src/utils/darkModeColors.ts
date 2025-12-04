/**
 * Dark Mode Color Adjustments Utility
 * 
 * This utility provides consistent color adjustments for dark mode across the entire app.
 * All bright, vibrant colors are mapped to softer, pastel versions that are easier on the eyes
 * in dark mode while maintaining visual hierarchy and brand identity.
 */

export interface ColorAdjustmentOptions {
  isDark: boolean;
  opacity?: number; // Optional opacity to append (e.g., '20' for 20%)
}

/**
 * Comprehensive color mapping for dark mode
 * Maps bright colors to softer, pastel versions
 */
const DARK_MODE_COLOR_MAP: Record<string, string> = {
  // Reds (Error, Danger)
  '#EF4444': '#F87171', // Red 500 -> Red 400
  '#DC2626': '#EF4444', // Red 600 -> Red 500
  '#B91C1C': '#DC2626', // Red 700 -> Red 600
  '#991B1B': '#B91C1C', // Red 800 -> Red 700
  
  // Oranges
  '#F97316': '#FB923C', // Orange 500 -> Orange 400
  '#EA580C': '#F97316', // Orange 600 -> Orange 500
  
  // Ambers (Warning)
  '#F59E0B': '#FCD34D', // Amber 500 -> Amber 300
  '#D97706': '#F59E0B', // Amber 600 -> Amber 500
  '#B45309': '#D97706', // Amber 700 -> Amber 600
  
  // Yellows
  '#EAB308': '#FDE047', // Yellow 500 -> Yellow 300
  '#CA8A04': '#EAB308', // Yellow 600 -> Yellow 500
  
  // Limes
  '#84CC16': '#BEF264', // Lime 500 -> Lime 300
  '#65A30D': '#84CC16', // Lime 600 -> Lime 500
  
  // Greens (Success)
  '#10B981': '#34D399', // Green 500 -> Green 400
  '#059669': '#10B981', // Green 600 -> Green 500
  '#047857': '#059669', // Green 700 -> Green 600
  '#065F46': '#047857', // Green 800 -> Green 700
  
  // Emeralds
  '#10B981': '#34D399', // Emerald 500 -> Emerald 400
  '#059669': '#10B981', // Emerald 600 -> Emerald 500
  
  // Teals
  '#14B8A6': '#2DD4BF', // Teal 500 -> Teal 400
  '#0D9488': '#14B8A6', // Teal 600 -> Teal 500
  
  // Cyans (Info)
  '#06B6D4': '#22D3EE', // Cyan 500 -> Cyan 400
  '#0891B2': '#06B6D4', // Cyan 600 -> Cyan 500
  '#0E7490': '#0891B2', // Cyan 700 -> Cyan 600
  
  // Blues (Primary)
  '#3B82F6': '#60A5FA', // Blue 500 -> Blue 400
  '#2563EB': '#3B82F6', // Blue 600 -> Blue 500
  '#1D4ED8': '#2563EB', // Blue 700 -> Blue 600
  '#1E40AF': '#1D4ED8', // Blue 800 -> Blue 700
  
  // Indigos
  '#6366F1': '#818CF8', // Indigo 500 -> Indigo 400
  '#4F46E5': '#6366F1', // Indigo 600 -> Indigo 500
  '#4338CA': '#4F46E5', // Indigo 700 -> Indigo 600
  
  // Purples
  '#8B5CF6': '#A78BFA', // Purple 500 -> Purple 400
  '#7C3AED': '#9333EA', // Purple 600 -> Purple 500
  '#6D28D9': '#7C3AED', // Purple 700 -> Purple 600
  '#5B21B6': '#6D28D9', // Purple 800 -> Purple 700
  
  // Violets
  '#8B5CF6': '#A78BFA', // Violet 500 -> Violet 400
  '#7C3AED': '#8B5CF6', // Violet 600 -> Violet 500
  
  // Fuchsias
  '#D946EF': '#E879F9', // Fuchsia 500 -> Fuchsia 400
  '#C026D3': '#D946EF', // Fuchsia 600 -> Fuchsia 500
  
  // Pinks
  '#EC4899': '#F472B6', // Pink 500 -> Pink 400
  '#DB2777': '#EC4899', // Pink 600 -> Pink 500
  '#BE185D': '#DB2777', // Pink 700 -> Pink 600
  '#F472B6': '#FBCFE8', // Pink 400 -> Pink 200 (for very light needs)
  
  // Roses
  '#F43F5E': '#FB7185', // Rose 500 -> Rose 400
  '#E11D48': '#F43F5E', // Rose 600 -> Rose 500
  
  // Grays (for muted elements)
  '#6B7280': '#9CA3AF', // Gray 500 -> Gray 400
  '#4B5563': '#6B7280', // Gray 600 -> Gray 500
  '#374151': '#4B5563', // Gray 700 -> Gray 600
  '#9CA3AF': '#D1D5DB', // Gray 400 -> Gray 300
};

/**
 * Adjusts a color for dark mode
 * @param color - The original color hex code
 * @param options - Adjustment options including isDark flag and optional opacity
 * @returns Adjusted color (or original if not in dark mode or no mapping exists)
 */
export function adjustColorForDarkMode(
  color: string,
  options: ColorAdjustmentOptions
): string {
  const { isDark, opacity } = options;
  
  if (!isDark) {
    return opacity ? `${color}${opacity}` : color;
  }
  
  // Normalize color to uppercase
  const normalizedColor = color.toUpperCase();
  
  // Get adjusted color from map
  const adjustedColor = DARK_MODE_COLOR_MAP[normalizedColor] || color;
  
  // Append opacity if provided
  return opacity ? `${adjustedColor}${opacity}` : adjustedColor;
}

/**
 * Adjusts an array of colors for dark mode (useful for gradients)
 * @param colors - Array of color hex codes
 * @param isDark - Whether dark mode is active
 * @returns Array of adjusted colors
 */
export function adjustGradientForDarkMode(
  colors: string[],
  isDark: boolean
): string[] {
  return colors.map(color => adjustColorForDarkMode(color, { isDark }));
}

/**
 * Get text color that contrasts well with a given background
 * In dark mode, use dark text on pastel backgrounds for better readability
 * @param backgroundColor - The background color
 * @param isDark - Whether dark mode is active
 * @param lightTextColor - Color to use in light mode (default: 'white')
 * @param darkTextColor - Color to use in dark mode (default: '#111827')
 * @returns Appropriate text color
 */
export function getContrastTextColor(
  backgroundColor: string,
  isDark: boolean,
  lightTextColor: string = 'white',
  darkTextColor: string = '#111827'
): string {
  // In dark mode, use dark text on pastel backgrounds
  // In light mode, use light text on vibrant backgrounds
  return isDark ? darkTextColor : lightTextColor;
}

/**
 * Adjust shadow opacity for dark mode (usually needs to be higher)
 * @param baseOpacity - The base shadow opacity
 * @param isDark - Whether dark mode is active
 * @returns Adjusted shadow opacity
 */
export function adjustShadowOpacity(baseOpacity: number, isDark: boolean): number {
  return isDark ? Math.min(baseOpacity * 1.5, 1) : baseOpacity;
}

/**
 * Common color presets for quick access
 */
export const COLOR_PRESETS = {
  success: {
    light: '#10B981',
    dark: '#34D399',
  },
  error: {
    light: '#EF4444',
    dark: '#F87171',
  },
  warning: {
    light: '#F59E0B',
    dark: '#FCD34D',
  },
  info: {
    light: '#06B6D4',
    dark: '#22D3EE',
  },
  primary: {
    light: '#3B82F6',
    dark: '#60A5FA',
  },
  purple: {
    light: '#8B5CF6',
    dark: '#A78BFA',
  },
  pink: {
    light: '#EC4899',
    dark: '#F472B6',
  },
};

/**
 * Get a preset color adjusted for dark mode
 * @param preset - The preset name
 * @param isDark - Whether dark mode is active
 * @returns The appropriate color
 */
export function getPresetColor(
  preset: keyof typeof COLOR_PRESETS,
  isDark: boolean
): string {
  return isDark ? COLOR_PRESETS[preset].dark : COLOR_PRESETS[preset].light;
}

