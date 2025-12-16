/**
 * Icon Helper Utilities
 * 
 * Provides consistent icon naming across the app
 * Follows the rule: filled = active/selected, outline = inactive/unselected
 */

import { Ionicons } from '@expo/vector-icons';

/**
 * Get consistent icon name based on active state
 * 
 * @param baseName - Base icon name (without -outline suffix)
 * @param isActive - Whether the icon represents an active/selected state
 * @returns Full icon name with appropriate suffix
 * 
 * @example
 * // Tab icon
 * const iconName = getIconName('home', selectedTab === 'home');
 * // Returns: 'home' when active, 'home-outline' when inactive
 * 
 * @example
 * // Checkbox
 * const iconName = getIconName('checkbox', isChecked);
 * // Returns: 'checkbox' when checked, 'checkbox-outline' when unchecked
 */
export const getIconName = (
  baseName: string,
  isActive: boolean
): keyof typeof Ionicons.glyphMap => {
  // Icons that don't have outline variants
  const noOutlineIcons = [
    'flash',
    'ellipsis-horizontal',
    'ellipsis-vertical',
    'git-branch',
  ];

  if (noOutlineIcons.includes(baseName)) {
    return baseName as keyof typeof Ionicons.glyphMap;
  }

  return isActive 
    ? (baseName as keyof typeof Ionicons.glyphMap)
    : (`${baseName}-outline` as keyof typeof Ionicons.glyphMap);
};

/**
 * Common icon mappings for consistency
 * Use these constants instead of hardcoding icon names
 */
export const ICONS = {
  // Navigation
  HOME: 'home',
  BACK: 'chevron-back',
  FORWARD: 'chevron-forward',
  CLOSE: 'close',
  MENU: 'menu',
  MORE: 'ellipsis-horizontal',
  
  // Actions
  ADD: 'add',
  EDIT: 'create',
  DELETE: 'trash',
  SAVE: 'checkmark',
  CANCEL: 'close',
  SEARCH: 'search',
  FILTER: 'funnel',
  SETTINGS: 'settings',
  
  // People & Social
  PERSON: 'person',
  PEOPLE: 'people',
  GROUP: 'people-circle',
  FRIEND: 'person-add',
  
  // Money & Payments
  MONEY: 'cash',
  WALLET: 'wallet',
  CARD: 'card',
  RECEIPT: 'receipt',
  BILL: 'document-text',
  
  // Status & Indicators
  SUCCESS: 'checkmark-circle',
  ERROR: 'alert-circle',
  WARNING: 'warning',
  INFO: 'information-circle',
  
  // Split & Balance
  SPLIT: 'git-branch',
  BALANCE: 'analytics',
  SETTLE: 'swap-vertical',
  OWED: 'arrow-down-circle',
  OWES: 'arrow-up-circle',
  
  // Features
  SCAN: 'scan',
  CAMERA: 'camera',
  GALLERY: 'images',
  VOICE: 'mic',
  AI: 'sparkles',
  
  // Time
  CLOCK: 'time',
  CALENDAR: 'calendar',
  HISTORY: 'time-outline',
  
  // Categories
  FOOD: 'restaurant',
  GROCERIES: 'basket',
  SHOPPING: 'cart',
  ENTERTAINMENT: 'film',
  HEALTHCARE: 'heart',
  EDUCATION: 'school',
  UTILITIES: 'flash',
  RENT: 'home',
  TRANSPORTATION: 'car',
  OTHER: 'list',
  
  // UI Elements
  DROPDOWN: 'chevron-down',
  EXPAND: 'chevron-down',
  COLLAPSE: 'chevron-up',
  CHECKBOX: 'checkbox',
  RADIO: 'radio-button-on',
  STAR: 'star',
  HEART: 'heart',
  
  // Quick Actions
  QUICK_SETTLE: 'flash',
  SHARE: 'share',
  COPY: 'copy',
  LINK: 'link',
} as const;

/**
 * Get category icon by category name
 */
export const getCategoryIcon = (category: string): keyof typeof Ionicons.glyphMap => {
  const categoryMap: Record<string, keyof typeof Ionicons.glyphMap> = {
    food: ICONS.FOOD,
    groceries: ICONS.GROCERIES,
    shopping: ICONS.SHOPPING,
    entertainment: ICONS.ENTERTAINMENT,
    healthcare: ICONS.HEALTHCARE,
    education: ICONS.EDUCATION,
    utilities: ICONS.UTILITIES,
    rent: ICONS.RENT,
    transportation: ICONS.TRANSPORTATION,
    other: ICONS.OTHER,
  };

  return categoryMap[category.toLowerCase()] || ICONS.OTHER;
};

/**
 * Get balance status icon
 */
export const getBalanceIcon = (balance: number): keyof typeof Ionicons.glyphMap => {
  if (balance > 0) return ICONS.OWED;   // They owe you (money coming in)
  if (balance < 0) return ICONS.OWES;   // You owe them (money going out)
  return ICONS.SUCCESS;                  // All settled
};

/**
 * Get balance color based on amount
 */
export const getBalanceColor = (balance: number) => {
  if (balance > 0) return '#10B981'; // Green - positive
  if (balance < 0) return '#EF4444'; // Red - negative
  return '#6B7280'; // Gray - neutral
};

