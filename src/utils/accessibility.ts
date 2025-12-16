/**
 * ✅ CONVERTED: From services/AccessibilityService.ts
 * Accessibility utility functions
 */

import { AccessibilityInfo, Platform } from 'react-native';

export interface AccessibilityConfig {
  screenReaderEnabled: boolean;
  highContrastEnabled: boolean;
  largeTextEnabled: boolean;
  reduceMotionEnabled: boolean;
  voiceOverEnabled: boolean;
  talkBackEnabled: boolean;
}

let cachedConfig: AccessibilityConfig = {
  screenReaderEnabled: false,
  highContrastEnabled: false,
  largeTextEnabled: false,
  reduceMotionEnabled: false,
  voiceOverEnabled: false,
  talkBackEnabled: false,
};

/**
 * Initialize accessibility config
 */
export async function initializeAccessibility(): Promise<void> {
  try {
    cachedConfig = await getAccessibilityConfig();
  } catch (error) {
    console.error('Error initializing accessibility:', error);
  }
}

/**
 * Announce message to screen readers
 */
export function announceForAccessibility(message: string): void {
  try {
    if (cachedConfig.screenReaderEnabled) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  } catch (error) {
    console.error('Error announcing for accessibility:', error);
  }
}

/**
 * Set accessibility focus on element
 */
export function setAccessibilityFocus(ref: any): void {
  try {
    if (cachedConfig.screenReaderEnabled && ref && ref.current) {
      ref.current.setAccessibilityFocus();
    }
  } catch (error) {
    console.error('Error setting accessibility focus:', error);
  }
}

/**
 * Check if screen reader is enabled
 */
export async function isScreenReaderEnabled(): Promise<boolean> {
  try {
    const isEnabled = await AccessibilityInfo.isScreenReaderEnabled();
    cachedConfig.screenReaderEnabled = isEnabled;
    return isEnabled;
  } catch (error) {
    console.error('Error checking screen reader status:', error);
    return false;
  }
}

/**
 * Check if reduce motion is enabled
 */
export async function isReduceMotionEnabled(): Promise<boolean> {
  try {
    const isEnabled = await AccessibilityInfo.isReduceMotionEnabled();
    cachedConfig.reduceMotionEnabled = isEnabled;
    return isEnabled;
  } catch (error) {
    console.error('Error checking reduce motion status:', error);
    return false;
  }
}

/**
 * Get comprehensive accessibility configuration
 */
export async function getAccessibilityConfig(): Promise<AccessibilityConfig> {
  try {
    const [screenReaderEnabled, reduceMotionEnabled] = await Promise.all([
      isScreenReaderEnabled(),
      isReduceMotionEnabled(),
    ]);

    return {
      screenReaderEnabled,
      reduceMotionEnabled,
      highContrastEnabled: false,
      largeTextEnabled: false,
      voiceOverEnabled: Platform.OS === 'ios' && screenReaderEnabled,
      talkBackEnabled: Platform.OS === 'android' && screenReaderEnabled,
    };
  } catch (error) {
    console.error('Error getting accessibility config:', error);
    return cachedConfig;
  }
}

/**
 * Get accessibility props for components
 */
export function getAccessibilityProps(props: {
  label?: string;
  hint?: string;
  role?: string;
  state?: any;
  value?: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  const baseProps: any = {
    accessible: true,
    accessibilityLabel: props.label,
    accessibilityHint: props.hint,
    accessibilityRole: props.role || 'button',
  };

  if (props.state) {
    baseProps.accessibilityState = props.state;
  }

  if (props.value !== undefined) {
    baseProps.accessibilityValue = {
      text: props.value.toString(),
    };
  }

  if (props.min !== undefined && props.max !== undefined) {
    baseProps.accessibilityValue = {
      min: props.min,
      max: props.max,
      now: props.value || 0,
      text: `${props.value || 0} of ${props.max}`,
    };
  }

  return baseProps;
}

/**
 * Get accessibility props for images
 */
export function getImageAccessibilityProps(props: {
  label: string;
  hint?: string;
  decorative?: boolean;
}) {
  return {
    accessible: !props.decorative,
    accessibilityLabel: props.decorative ? undefined : props.label,
    accessibilityHint: props.decorative ? undefined : props.hint,
    accessibilityRole: props.decorative ? 'none' : 'image',
  };
}

/**
 * Get accessibility props for buttons
 */
export function getButtonAccessibilityProps(props: {
  label: string;
  hint?: string;
  disabled?: boolean;
  selected?: boolean;
  pressed?: boolean;
}) {
  return {
    accessible: true,
    accessibilityLabel: props.label,
    accessibilityHint: props.hint,
    accessibilityRole: 'button',
    accessibilityState: {
      disabled: props.disabled || false,
      selected: props.selected || false,
      pressed: props.pressed || false,
    },
  };
}

/**
 * Get current accessibility configuration
 */
export function getCurrentConfig(): AccessibilityConfig {
  return { ...cachedConfig };
}

