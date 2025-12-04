import { AccessibilityInfo, Platform } from 'react-native';

export interface AccessibilityConfig {
  screenReaderEnabled: boolean;
  highContrastEnabled: boolean;
  largeTextEnabled: boolean;
  reduceMotionEnabled: boolean;
  voiceOverEnabled: boolean;
  talkBackEnabled: boolean;
}

export interface AccessibilityFeatures {
  announceForAccessibility: (message: string) => void;
  setAccessibilityFocus: (ref: any) => void;
  isScreenReaderEnabled: () => Promise<boolean>;
  isReduceMotionEnabled: () => Promise<boolean>;
  getAccessibilityConfig: () => Promise<AccessibilityConfig>;
}

class AccessibilityService {
  private static instance: AccessibilityService;
  private config: AccessibilityConfig = {
    screenReaderEnabled: false,
    highContrastEnabled: false,
    largeTextEnabled: false,
    reduceMotionEnabled: false,
    voiceOverEnabled: false,
    talkBackEnabled: false
  };

  public static getInstance(): AccessibilityService {
    if (!AccessibilityService.instance) {
      AccessibilityService.instance = new AccessibilityService();
    }
    return AccessibilityService.instance;
  }

  /**
   * Initialize accessibility service
   */
  async initialize(): Promise<void> {
    try {
      this.config = await this.getAccessibilityConfig();
      console.log('Accessibility service initialized:', this.config);
    } catch (error) {
      console.error('Error initializing accessibility service:', error);
    }
  }

  /**
   * Announce message to screen readers
   */
  announceForAccessibility(message: string): void {
    try {
      if (this.config.screenReaderEnabled) {
        AccessibilityInfo.announceForAccessibility(message);
      }
    } catch (error) {
      console.error('Error announcing for accessibility:', error);
    }
  }

  /**
   * Set accessibility focus on element
   */
  setAccessibilityFocus(ref: any): void {
    try {
      if (this.config.screenReaderEnabled && ref && ref.current) {
        ref.current.setAccessibilityFocus();
      }
    } catch (error) {
      console.error('Error setting accessibility focus:', error);
    }
  }

  /**
   * Check if screen reader is enabled
   */
  async isScreenReaderEnabled(): Promise<boolean> {
    try {
      const isEnabled = await AccessibilityInfo.isScreenReaderEnabled();
      this.config.screenReaderEnabled = isEnabled;
      return isEnabled;
    } catch (error) {
      console.error('Error checking screen reader status:', error);
      return false;
    }
  }

  /**
   * Check if reduce motion is enabled
   */
  async isReduceMotionEnabled(): Promise<boolean> {
    try {
      const isEnabled = await AccessibilityInfo.isReduceMotionEnabled();
      this.config.reduceMotionEnabled = isEnabled;
      return isEnabled;
    } catch (error) {
      console.error('Error checking reduce motion status:', error);
      return false;
    }
  }

  /**
   * Get comprehensive accessibility configuration
   */
  async getAccessibilityConfig(): Promise<AccessibilityConfig> {
    try {
      const [screenReaderEnabled, reduceMotionEnabled] = await Promise.all([
        this.isScreenReaderEnabled(),
        this.isReduceMotionEnabled()
      ]);

      return {
        screenReaderEnabled,
        reduceMotionEnabled,
        highContrastEnabled: false, // TODO: Implement high contrast detection
        largeTextEnabled: false, // TODO: Implement large text detection
        voiceOverEnabled: Platform.OS === 'ios' && screenReaderEnabled,
        talkBackEnabled: Platform.OS === 'android' && screenReaderEnabled
      };
    } catch (error) {
      console.error('Error getting accessibility config:', error);
      return this.config;
    }
  }

  /**
   * Get accessibility props for components
   */
  getAccessibilityProps(props: {
    label?: string;
    hint?: string;
    role?: string;
    state?: any;
    value?: string;
    min?: number;
    max?: number;
    step?: number;
  }) {
    const baseProps = {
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
        text: props.value.toString()
      };
    }

    if (props.min !== undefined && props.max !== undefined) {
      baseProps.accessibilityValue = {
        min: props.min,
        max: props.max,
        now: props.value || 0,
        text: `${props.value || 0} of ${props.max}`
      };
    }

    return baseProps;
  }

  /**
   * Get accessibility props for images
   */
  getImageAccessibilityProps(props: {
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
   * Get accessibility props for lists
   */
  getListAccessibilityProps(props: {
    label: string;
    hint?: string;
    itemCount: number;
    currentIndex?: number;
  }) {
    return {
      accessible: true,
      accessibilityLabel: props.label,
      accessibilityHint: props.hint,
      accessibilityRole: 'list',
      accessibilityState: {
        expanded: true,
        itemCount: props.itemCount,
        currentIndex: props.currentIndex
      }
    };
  }

  /**
   * Get accessibility props for form inputs
   */
  getInputAccessibilityProps(props: {
    label: string;
    hint?: string;
    required?: boolean;
    error?: string;
    value?: string;
    placeholder?: string;
  }) {
    return {
      accessible: true,
      accessibilityLabel: props.label,
      accessibilityHint: props.hint,
      accessibilityRole: 'text',
      accessibilityState: {
        disabled: false,
        required: props.required || false
      },
      accessibilityValue: {
        text: props.value || props.placeholder || ''
      },
      accessibilityInvalid: !!props.error,
      accessibilityErrorMessage: props.error
    };
  }

  /**
   * Get accessibility props for buttons
   */
  getButtonAccessibilityProps(props: {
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
        pressed: props.pressed || false
      }
    };
  }

  /**
   * Get accessibility props for navigation
   */
  getNavigationAccessibilityProps(props: {
    label: string;
    hint?: string;
    current?: boolean;
  }) {
    return {
      accessible: true,
      accessibilityLabel: props.label,
      accessibilityHint: props.hint,
      accessibilityRole: 'tab',
      accessibilityState: {
        selected: props.current || false
      }
    };
  }

  /**
   * Create accessible touchable component
   */
  createAccessibleTouchable(props: {
    onPress: () => void;
    label: string;
    hint?: string;
    disabled?: boolean;
    style?: any;
  }) {
    return {
      ...props,
      ...this.getButtonAccessibilityProps({
        label: props.label,
        hint: props.hint,
        disabled: props.disabled
      }),
      onPress: () => {
        this.announceForAccessibility(`Pressed ${props.label}`);
        props.onPress();
      }
    };
  }

  /**
   * Create accessible image component
   */
  createAccessibleImage(props: {
    source: any;
    label: string;
    hint?: string;
    decorative?: boolean;
    style?: any;
  }) {
    return {
      ...props,
      ...this.getImageAccessibilityProps({
        label: props.label,
        hint: props.hint,
        decorative: props.decorative
      })
    };
  }

  /**
   * Create accessible text component
   */
  createAccessibleText(props: {
    children: React.ReactNode;
    label?: string;
    hint?: string;
    role?: string;
    style?: any;
  }) {
    return {
      ...props,
      ...this.getAccessibilityProps({
        label: props.label,
        hint: props.hint,
        role: props.role || 'text'
      })
    };
  }

  /**
   * Get current accessibility configuration
   */
  getCurrentConfig(): AccessibilityConfig {
    return { ...this.config };
  }

  /**
   * Update accessibility configuration
   */
  updateConfig(newConfig: Partial<AccessibilityConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Check if accessibility features are enabled
   */
  isAccessibilityEnabled(): boolean {
    return this.config.screenReaderEnabled || 
           this.config.highContrastEnabled || 
           this.config.largeTextEnabled;
  }

  /**
   * Get accessibility recommendations for content
   */
  getContentRecommendations(content: {
    hasImages: boolean;
    hasVideos: boolean;
    hasAudio: boolean;
    textLength: number;
    hasHeadings: boolean;
  }): string[] {
    const recommendations: string[] = [];

    if (content.hasImages && !content.hasHeadings) {
      recommendations.push('Add alt text for images');
    }

    if (content.hasVideos) {
      recommendations.push('Provide captions for videos');
    }

    if (content.hasAudio) {
      recommendations.push('Provide transcripts for audio content');
    }

    if (content.textLength > 1000 && !content.hasHeadings) {
      recommendations.push('Add headings to break up long text');
    }

    return recommendations;
  }
}

export default AccessibilityService;
