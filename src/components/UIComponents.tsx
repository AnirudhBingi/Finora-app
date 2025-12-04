import React, { memo } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import AppIcon from './AppIcon';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from './DesignSystem';
import { useTheme, getSafeColor, getSafeColorWithAlpha } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

// Text rendering safety check
const SafeText = ({ content, style }: { content: any; style?: any }) => {
  if (React.isValidElement(content)) return content;
  if (typeof content === 'string' || typeof content === 'number') {
    return <Text style={style}>{content}</Text>;
  }
  if (content === null || content === undefined) return null;
  // For any other type, convert to string and wrap in Text
  return <Text style={style}>{String(content)}</Text>;
};

// ============================================================================
// ULTRA-MODERN UI COMPONENT LIBRARY
// ============================================================================

// Enhanced Button System - Consistent across all screens
export const Button = memo(({ 
  variant = 'primary',
  size = 'medium',
  onPress,
  disabled = false,
  loading = false,
  icon,
  iconPosition = 'left',
  children,
  style,
  fullWidth = false,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success' | 'warning';
  size?: 'small' | 'medium' | 'large' | 'xl';
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  iconPosition?: 'left' | 'right';
  children: React.ReactNode;
  style?: any;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}) => {
  const buttonStyles = {
    small: {
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.lg,
      minHeight: 36,
    },
    medium: {
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg,
      borderRadius: BorderRadius.lg,
      minHeight: 44,
    },
    large: {
      paddingVertical: Spacing.lg,
      paddingHorizontal: Spacing.xl,
      borderRadius: BorderRadius.lg,
      minHeight: 52,
    },
    xl: {
      paddingVertical: Spacing.xl,
      paddingHorizontal: Spacing.xxl,
      borderRadius: BorderRadius.lg,
      minHeight: 60,
    },
  };

  const variantStyles = {
    primary: {
      backgroundColor: Colors.primary[500],
      borderColor: Colors.primary[500],
      borderWidth: 0,
    },
    secondary: {
      backgroundColor: Colors.secondary[500],
      borderColor: Colors.secondary[500],
      borderWidth: 0,
    },
    outline: {
      backgroundColor: 'transparent',
      borderColor: Colors.primary[500],
      borderWidth: 1.5,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: 0,
    },
    danger: {
      backgroundColor: Colors.semantic.error,
      borderColor: Colors.semantic.error,
      borderWidth: 0,
    },
    success: {
      backgroundColor: Colors.semantic.success,
      borderColor: Colors.semantic.success,
      borderWidth: 0,
    },
    warning: {
      backgroundColor: Colors.semantic.warning,
      borderColor: Colors.semantic.warning,
      borderWidth: 0,
    },
  };

  const textColors = {
    primary: Colors.text.inverse,
    secondary: Colors.text.inverse,
    outline: Colors.primary[500],
    ghost: Colors.primary[500],
    danger: Colors.text.inverse,
    success: Colors.text.inverse,
    warning: Colors.text.inverse,
  };

  const iconColors = {
    primary: Colors.text.inverse,
    secondary: Colors.text.inverse,
    outline: Colors.primary[500],
    ghost: Colors.primary[500],
    danger: Colors.text.inverse,
    success: Colors.text.inverse,
    warning: Colors.text.inverse,
  };

  // Enhanced input validation
  const handlePress = () => {
    if (disabled || loading || !onPress) return;
    try {
      onPress();
    } catch (error) {
      // Silent error handling for button presses
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled || loading}
      style={[
        buttonStyles[size],
        variantStyles[variant],
        Shadows.md,
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.5 : 1,
          width: fullWidth ? '100%' : 'auto',
        },
        style,
      ]}
      activeOpacity={0.8}
      accessibilityLabel={accessibilityLabel || (typeof children === 'string' ? children : 'Button')}
      accessibilityHint={accessibilityHint}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      {...props}
    >
      {loading ? (
        <View style={{ marginRight: Spacing.sm }}>
          {/* Enhanced loading spinner */}
          <View style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            borderWidth: 2,
            borderColor: iconColors[variant],
            borderTopColor: 'transparent',
            // animation: 'spin 1s linear infinite', // Removed for React Native compatibility
          }} />
        </View>
      ) : (
        <>
          {icon && iconPosition === 'left' ? (
            <AppIcon 
              name={icon}
              size={size === 'small' ? 16 : size === 'medium' ? 18 : size === 'large' ? 20 : 22}
              color={iconColors[variant]}
              style={{ marginRight: Spacing.sm }}
            />
          ) : null}
          
          <Text style={[
            {
              fontSize: size === 'xl' ? 18 : size === 'large' ? 16 : size === 'medium' ? 14 : 12,
              fontWeight: '600',
              color: textColors[variant]
            }
          ]}>
            {children}
          </Text>
          
          {icon && iconPosition === 'right' ? (
            <AppIcon 
              name={icon}
              size={size === 'small' ? 16 : size === 'medium' ? 18 : size === 'large' ? 20 : 22}
              color={iconColors[variant]}
              style={{ marginLeft: Spacing.sm }}
            />
          ) : null}
        </>
      )}
    </TouchableOpacity>
  );
});

// Enhanced Card System - Consistent elevation and styling
export const Card = ({ 
  children, 
  variant = 'default',
  padding = 'default',
  style,
  onPress,
  ...props 
}: {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined' | 'interactive';
  padding?: 'none' | 'small' | 'default' | 'large';
  style?: any;
  onPress?: () => void;
}) => {
  const cardStyles = {
    default: {
      backgroundColor: Colors.background.primary,
      borderColor: Colors.neutral[200],
      borderWidth: 1,
      ...Shadows.sm,
    },
    elevated: {
      backgroundColor: Colors.background.primary,
      borderColor: 'transparent',
      borderWidth: 0,
      ...Shadows.lg,
    },
    outlined: {
      backgroundColor: Colors.background.primary,
      borderColor: Colors.neutral[300],
      borderWidth: 1.5,
      ...Shadows.none,
    },
    interactive: {
      backgroundColor: Colors.background.primary,
      borderColor: Colors.neutral[200],
      borderWidth: 1,
      ...Shadows.sm,
    },
  };

  const paddingStyles = {
    none: { padding: 0 },
    small: { padding: Spacing.sm },
    default: { padding: Spacing.component.padding },
    large: { padding: Spacing.lg },
  };

  const CardContent = (
    <View
      style={[
        {
          borderRadius: BorderRadius.card,
        },
        cardStyles[variant],
        paddingStyles[padding],
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.95}
        style={{ marginBottom: Spacing.sm }}
      >
        {CardContent}
      </TouchableOpacity>
    );
  }

  return CardContent;
};

// Enhanced Input System - Consistent form styling
export const Input = ({ 
  placeholder,
  value,
  onChangeText,
  icon,
  iconPosition = 'left',
  label,
  error,
  helperText,
  style,
  accessibilityLabel,
  accessibilityHint,
  maxLength,
  ...props 
}: {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  icon?: string;
  iconPosition?: 'left' | 'right';
  label?: string;
  error?: string;
  helperText?: string;
  style?: any;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  maxLength?: number;
}) => {
  const hasError = !!error;
  
  return (
    <View style={{ marginBottom: Spacing.md }}>
      {label && (
        <Text style={[
          Typography.body.medium,
          { 
            color: Colors.text.primary, 
            marginBottom: Spacing.xs,
            fontWeight: '500',
          }
        ]}>
          {label}
        </Text>
      )}
      
      <View style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: Colors.background.secondary,
          borderColor: hasError ? Colors.semantic.error : Colors.neutral[300],
          borderWidth: hasError ? 2 : 1,
          borderRadius: BorderRadius.input,
          paddingHorizontal: Spacing.md,
          paddingVertical: Spacing.md,
        },
        hasError && Shadows.sm,
        style,
      ]}>
        {icon && iconPosition === 'left' ? (
          <AppIcon 
            name={icon}
            size={20}
            color={hasError ? Colors.semantic.error : Colors.text.tertiary}
            style={{ marginRight: Spacing.sm }}
          />
        ) : null}
        
        <TextInput
          placeholder={placeholder}
          value={value}
          onChangeText={(text) => {
            if (onChangeText) {
              try {
                onChangeText(text);
              } catch (error) {
                // Silent error handling for text input
              }
            }
          }}
          placeholderTextColor={Colors.text.muted}
          style={[
            Typography.body.medium,
            {
              flex: 1,
              color: Colors.text.primary,
            },
          ]}
          accessibilityLabel={accessibilityLabel || label || placeholder}
          accessibilityHint={accessibilityHint}
          accessibilityRole="text"
          maxLength={maxLength}
          {...props}
        />
        
        {icon && iconPosition === 'right' ? (
          <AppIcon 
            name={icon}
            size={20}
            color={hasError ? Colors.semantic.error : Colors.text.tertiary}
            style={{ marginLeft: Spacing.sm }}
          />
        ) : null}
      </View>
      
      {(error || helperText) && (
        <Text style={[
          Typography.body.small,
          { 
            color: hasError ? Colors.semantic.error : Colors.text.secondary,
            marginTop: Spacing.xs,
            marginLeft: Spacing.xs,
          }
        ]}>
          {error || helperText}
        </Text>
      )}
    </View>
  );
};

// Enhanced Search Input
export const SearchInput = ({ 
  placeholder = "Search...",
  value,
  onChangeText,
  onClear,
  style,
  ...props 
}: {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  onClear?: () => void;
  style?: any;
}) => {
  return (
    <View style={[
      {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background.secondary,
        borderColor: Colors.neutral[300],
        borderWidth: 1,
        borderRadius: BorderRadius.input,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.md,
      },
      style,
    ]}>
      <AppIcon 
        name={'search' as any}
        size={20}
        color={Colors.text.tertiary}
        style={{ marginRight: Spacing.sm }}
      />
      
      <TextInput
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={Colors.text.muted}
        style={[
          Typography.body.medium,
          {
            flex: 1,
            color: Colors.text.primary,
          },
        ]}
        {...props}
      />
      
      {value && onClear && (
        <TouchableOpacity onPress={onClear} style={{ marginLeft: Spacing.sm }}>
          <AppIcon 
            name={'close-circle' as any}
            size={20}
            color={Colors.text.tertiary}
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

// Enhanced Tab System - Redesigned for Better Spacing
export const TabBar = ({ 
  tabs, 
  activeTab, 
  onTabPress,
  style,
  ...props 
}: {
  tabs: Array<{ key: string; label: string; icon?: string }>;
  activeTab: string;
  onTabPress: (key: string) => void;
  style?: any;
}) => {
  const { colors, isDark } = useTheme();
  
  return (
    <View style={[
      {
        flexDirection: 'row',
        backgroundColor: isDark ? '#1F2937' : '#F8FAFC',
        borderRadius: 16,
        padding: 6,
        marginVertical: 8,
        borderWidth: 1,
        borderColor: isDark ? '#374151' : '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      },
      style,
    ]} {...props}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onTabPress(tab.key)}
            style={[
              {
                flex: 1,
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 12,
                paddingHorizontal: 8,
                borderRadius: 12,
                backgroundColor: isActive ? colors.primary : 'transparent',
                minHeight: 60,
                marginHorizontal: 2,
              },
            ]}
            activeOpacity={0.8}
          >
            {tab.icon && (
              <AppIcon 
                name={tab.icon}
                size={20}
                color={isActive ? '#FFFFFF' : colors.textSecondary}
                style={{ marginBottom: 4 }}
              />
            )}
            
            <Text 
              style={[
                {
                  fontSize: 11,
                  fontWeight: isActive ? '700' : '500',
                  color: isActive ? '#FFFFFF' : colors.textSecondary,
                  textAlign: 'center',
                  lineHeight: 14,
                  letterSpacing: 0.2,
                }
              ]}
              numberOfLines={2}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};


// Enhanced Section Header - Compact & Eye-Catching Design
export const SectionHeader = ({ 
  title, 
  subtitle, 
  action, 
  icon,
  style,
  variant = 'default', // New variant prop
  ...props 
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  icon?: string;
  style?: any;
  variant?: 'default' | 'modern' | 'minimal';
}) => {
  // Defensive check to ensure title is a string - always convert to string, never allow null/undefined
  const safeTitle = typeof title === 'string' && title.trim() !== '' ? title : String(title || '');
  // Ensure subtitle is either a valid non-empty string or undefined (never null, empty string, or other falsy values)
  const safeSubtitle = (typeof subtitle === 'string' && subtitle.trim() !== '') 
    ? subtitle 
    : (subtitle && (typeof subtitle === 'string' || typeof subtitle === 'number'))
      ? String(subtitle).trim()
      : undefined;
  const { colors, isDark } = useTheme();
  
  // Additional safety checks for colors object
  if (!colors) {
    console.warn('SectionHeader: colors object is undefined');
    return null;
  }
  
  // Ensure all color properties are safe
  const safeColors = {
    ...colors,
    primary: colors.primary ?? '#60A5FA',
    textPrimary: colors.textPrimary ?? '#000000',
    textSecondary: colors.textSecondary ?? '#666666',
  };
  
  // Additional validation to ensure colors are valid hex values
  const validateColor = (color: string): string => {
    if (!color || typeof color !== 'string' || color === 'undefined' || color === 'null' || !color.startsWith('#')) {
      return '#60A5FA';
    }
    return color;
  };
  
  // Validate all colors
  safeColors.primary = validateColor(safeColors.primary);
  safeColors.textPrimary = validateColor(safeColors.textPrimary);
  safeColors.textSecondary = validateColor(safeColors.textSecondary);
  
  // Create a completely safe color function that never fails
  const getSafeColorWithAlphaLocal = (color: string, alpha: string): string => {
    const validColor = validateColor(color);
    return validColor + alpha;
  };

  // Bulletproof action rendering
  const renderAction = () => {
    if (!action) return null;
    
    // If it's already a valid React element, return it
    if (React.isValidElement(action)) {
      return action;
    }
    
    // If it's a string or number, wrap it in Text
    if (typeof action === 'string' || typeof action === 'number') {
      return <Text style={{ color: safeColors.textPrimary }}>{action}</Text>;
    }
    
    // If it's null or undefined, return null
    if (action === null || action === undefined) {
      return null;
    }
    
    // For any other type, convert to string and wrap in Text
    return <Text style={{ color: safeColors.textPrimary }}>{String(action)}</Text>;
  };
  
  // Modern variant with gradient background
  if (variant === 'modern') {
    return (
      <View
        style={[
          {
            marginBottom: Spacing.sm, // Compact spacing
            marginTop: Spacing.md,   // A bit more space on top
          },
          style,
        ]}
        {...props}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
            {icon ? (
              <View style={{
                width: 28, // Smaller icon container
                height: 28,
                borderRadius: 14,
                backgroundColor: getSafeColorWithAlpha(safeColors.primary, '15'),
                alignItems: 'center' as const,
                justifyContent: 'center' as const,
                marginRight: 10,
              }}>
                <AppIcon name={icon} size={14} color={getSafeColor(safeColors.primary)} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 16, // Smaller title
                fontWeight: '600',
                color: safeColors.textPrimary,
                letterSpacing: 0.2,
              }}>
                {safeTitle}
              </Text>
            </View>
          </View>
          
          {action ? (
            <View style={{ marginLeft: Spacing.sm }}>
              {renderAction()}
            </View>
          ) : null}
        </View>
      </View>
    );
  }
  
  // Minimal variant with just text
  if (variant === 'minimal') {
    return (
      <View
        style={[
          {
            marginBottom: Spacing.sm,
            marginTop: Spacing.sm,
          },
          style,
        ]}
        {...props}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
            {icon ? (
              <AppIcon 
                name={icon} 
                size={16} 
                color={safeColors.primary} 
                style={{ marginRight: 8 }} 
              />
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: colors.textPrimary,
                marginBottom: safeSubtitle ? 1 : 0,
                letterSpacing: 0.4,
              }}>
                {safeTitle}
              </Text>
              {safeSubtitle ? (
                <Text style={{
                  fontSize: 11,
                  fontWeight: '400',
                  color: colors.textSecondary,
                  opacity: 0.6,
                  letterSpacing: 0.3,
                }}>
                  {safeSubtitle}
                </Text>
              ) : null}
            </View>
          </View>
          
          {action ? (
            <View style={{ marginLeft: Spacing.sm }}>
              {renderAction()}
            </View>
          ) : null}
        </View>
      </View>
    );
  }
  
  // Default variant - compact design
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: Spacing.md, // Reduced from lg to md
          marginTop: Spacing.sm,
        },
        style,
      ]}
      {...props}
    >
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
        {icon ? (
          <View style={{
            width: 28, // Reduced from 32
            height: 28, // Reduced from 32
            borderRadius: 14, // Reduced from 16
            backgroundColor: '#60A5FA15', // Static color with alpha
            alignItems: 'center' as const,
            justifyContent: 'center' as const,
            marginRight: 10, // Reduced from 12
            borderWidth: 1,
            borderColor: '#60A5FA30', // Static color with alpha
          }}>
            <AppIcon name={icon} size={14} color={getSafeColor(safeColors.primary)} />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[
            {
              fontSize: 16, // Much smaller than h3 (24px)
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: safeSubtitle ? 2 : 0, // Reduced spacing
              letterSpacing: 0.2,
            }
          ]}>
            {safeTitle}
          </Text>
          {safeSubtitle ? (
            <Text style={[
              {
                fontSize: 12, // Smaller subtitle
                fontWeight: '400',
                color: colors.textSecondary,
                opacity: 0.8,
                letterSpacing: 0.1,
              }
            ]}>
              {safeSubtitle}
            </Text>
          ) : null}
        </View>
      </View>
      
      {action ? (
        <View style={{ marginLeft: Spacing.sm }}>
          {renderAction()}
        </View>
      ) : null}
    </View>
  );
};

// Enhanced Metric Card
export const MetricCard = ({ 
  title, 
  value, 
  subtitle, 
  icon, 
  color = Colors.primary[500],
  onPress,
  style,
  ...props 
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: string;
  color?: string;
  onPress?: () => void;
  style?: any;
}) => {
  const CardContent = (
    <View
      style={[
        {
          backgroundColor: Colors.background.primary,
          borderRadius: BorderRadius.card,
          padding: Spacing.component.padding,
          borderLeftWidth: 4,
          borderLeftColor: color,
          ...Shadows.sm,
        },
        style,
      ]}
      {...props}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={[
            Typography.body.small,
            { color: Colors.text.secondary, marginBottom: Spacing.xs }
          ]}>
            {typeof title === 'string' ? title : String(title || '')}
          </Text>
          
          <Text style={[
            Typography.heading.h2,
            { color: Colors.text.primary, marginBottom: subtitle ? Spacing.xs : 0 }
          ]}>
            {typeof value === 'string' || typeof value === 'number' ? value : String(value || '')}
          </Text>
          
          {subtitle && (
            <Text style={[
              Typography.body.small,
              { color: Colors.text.tertiary }
            ]}>
              {typeof subtitle === 'string' ? subtitle : String(subtitle || '')}
            </Text>
          )}
        </View>
        
        {icon && (
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: color + '20',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <AppIcon name={icon} size={24} color={color} />
          </View>
        )}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.95}>
        {CardContent}
      </TouchableOpacity>
    );
  }

  return CardContent;
};

// Enhanced Action Button Grid
export const ActionGrid = ({ 
  actions, 
  columns = 2,
  style,
  ...props 
}: {
  actions: Array<{
    title: string;
    icon: string;
    color: string;
    onPress: () => void;
  }>;
  columns?: number;
  style?: any;
}) => {
  return (
    <View style={[
      {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
      },
      style,
    ]} {...props}>
      {actions.map((action, index) => (
        <TouchableOpacity
          key={index}
          onPress={action.onPress}
          style={{
            width: `${100 / columns - 2}%`,
            backgroundColor: action.color,
            borderRadius: BorderRadius.lg,
            padding: Spacing.lg,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: Spacing.md,
            ...Shadows.md,
          }}
          activeOpacity={0.8}
        >
          <AppIcon 
            name={action.icon} 
            size={32} 
            color={Colors.text.inverse} 
            style={{ marginBottom: Spacing.sm }}
          />
          
          <Text style={[
            Typography.button.medium,
            { color: Colors.text.inverse, textAlign: 'center' }
          ]}>
            {typeof action.title === 'string' ? action.title : String(action.title || '')}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

// ============================================================================
// NEW BOLD UI COMPONENTS - Enhanced Design System
// ============================================================================

// Bold Card - Modern & Elevated with Vibrant Colors
export const BoldCard: React.FC<{
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'error' | 'info' | 'accent';
  color?: string;
  gradient?: boolean;
  onPress?: () => void;
  style?: any;
}> = ({ children, variant = 'primary', color, gradient = false, onPress, style }) => {
  const { colors, isDark } = useTheme();
  
  const getCardStyle = () => {
    if (color) {
      return {
        backgroundColor: color,
        borderColor: color,
      };
    }
    
    const variantColors = {
      primary: colors.primary || '#60A5FA',
      success: colors.success || '#10B981',
      warning: colors.warning || '#F59E0B',
      error: colors.error || '#EF4444',
      info: colors.info || '#3B82F6',
      accent: colors.accent || '#8B5CF6',
    };
    
    return {
      backgroundColor: variantColors[variant],
      borderColor: variantColors[variant],
    };
  };
  
  const cardStyle = [
    {
      borderRadius: 16,
      padding: 20,
      marginVertical: 8,
      marginHorizontal: 0, // let parent control horizontal spacing for full-width utilization
      borderWidth: 1,
      shadowColor: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 8,
      elevation: 4,
    },
    getCardStyle(),
    style,
  ];
  
  // Helper function to ensure all children are properly wrapped
  const renderChildren = () => {
    // Handle string children
    if (typeof children === 'string') {
      return <Text style={{ color: colors.textPrimary }}>{children}</Text>;
    }
    // Handle number children (they need to be wrapped in Text too)
    if (typeof children === 'number') {
      return <Text style={{ color: colors.textPrimary }}>{children}</Text>;
    }
    // Handle boolean - React Native doesn't render booleans, so return null
    if (typeof children === 'boolean') {
      return null;
    }
    // Handle null/undefined
    if (children == null) {
      return null;
    }
    // For valid React elements or arrays, return as-is
    return children;
  };

  if (onPress) {
    return (
      <TouchableOpacity style={cardStyle} onPress={onPress} activeOpacity={0.9}>
        {renderChildren()}
      </TouchableOpacity>
    );
  }
  
  return <View style={cardStyle}>{renderChildren()}</View>;
};

// Utility: compute perceived brightness (0-1) from hex color
function getPerceivedLuminance(hexColor: string): number {
  // Defensive programming: handle undefined, null, or invalid colors
  if (!hexColor || typeof hexColor !== 'string') {
    console.warn('getPerceivedLuminance: Invalid color provided:', hexColor);
    return 0.5; // Default to medium luminance
  }
  
  try {
    const hex = hexColor.replace('#', '');
    
    // Validate hex color format
    if (hex.length !== 6 || !/^[0-9A-Fa-f]{6}$/.test(hex)) {
      console.warn('getPerceivedLuminance: Invalid hex color format:', hexColor);
      return 0.5; // Default to medium luminance
    }
    
    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;
    
    // WCAG relative luminance approximation
    const a = [r, g, b].map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  } catch (error) {
    console.warn('getPerceivedLuminance: Error calculating luminance:', error);
    return 0.5; // Default to medium luminance
  }
}

// Bold Metric Card - High Impact Financial Metrics
export const BoldMetricCard: React.FC<{
  title: string;
  value: string;
  subtitle?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  icon?: string;
  color?: string;
  variant?: 'primary' | 'success' | 'warning' | 'error' | 'info';
  onPress?: () => void;
  style?: any;
}> = ({ title, value, subtitle, trend, trendValue, icon, color, variant = 'primary', onPress, style }) => {
  const { colors } = useTheme();

  const getVariantColor = () => {
    if (color) return color;
    const variantColors = {
      primary: colors.primary || '#60A5FA',
      success: colors.success || '#10B981',
      warning: colors.warning || '#F59E0B',
      error: colors.error || '#EF4444',
      info: colors.info || '#3B82F6',
    };
    return variantColors[variant] || (colors.primary || '#60A5FA'); // Fallback to primary color
  };

  const cardColor = getVariantColor() || '#0EA5E9'; // Fallback color
  // Decide text color from background luminance (higher -> dark text)
  const luminance = getPerceivedLuminance(cardColor);
  const useDarkText = luminance > 0.55; // green/blue -> dark; red -> light
  const baseText = useDarkText ? colors.textPrimary : 'white';
  const secondaryText = useDarkText ? colors.textSecondary : 'rgba(255,255,255,0.85)';
  const chipBg = useDarkText ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.25)';

  return (
    <BoldCard
      variant={variant}
      color={cardColor}
      onPress={onPress}
      style={[
        {
          height: 110,
          justifyContent: 'space-between',
          padding: 12,
        },
        style,
      ]}
    >
      {/* Header Section - Title and Icon */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, fontWeight: '600', color: baseText, marginRight: 8, opacity: 0.9 }}>{typeof title === 'string' ? title : String(title || '')}</Text>
        {icon && (
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: chipBg, alignItems: 'center', justifyContent: 'center' }}>
            <AppIcon name={icon} size={16} color={baseText} />
          </View>
        )}
      </View>

      {/* Main Value */}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontSize: 24, fontWeight: '800', color: baseText, lineHeight: 28, marginTop: 4 }}>
        {typeof value === 'string' || typeof value === 'number' ? value : String(value || '')}
      </Text>

      {/* Subtitle / Trend */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {subtitle ? (
          <Text numberOfLines={1} style={{ fontSize: 12, color: secondaryText }}>{typeof subtitle === 'string' ? subtitle : String(subtitle || '')}</Text>
        ) : <View />}
        {trend && trendValue && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppIcon name={trend === 'up' ? 'trending-up' : trend === 'down' ? 'trending-down' : 'remove' as any} size={14} color={secondaryText} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: secondaryText, marginLeft: 4 }}>{typeof trendValue === 'string' || typeof trendValue === 'number' ? trendValue : String(trendValue || '')}</Text>
          </View>
        )}
      </View>
    </BoldCard>
  );
};

// Compact Friend Request Card - Smaller, more elegant design
export const CompactFriendRequestCard: React.FC<{
  title: string;
  value: string;
  subtitle?: string;
  icon?: string;
  color?: string;
  variant?: 'primary' | 'success' | 'warning' | 'error' | 'info' | 'accent';
  onPress?: () => void;
}> = ({ title, value, subtitle, icon, color, variant = 'primary', onPress }) => {
  const { colors } = useTheme();

  const getVariantColor = () => {
    if (color) return color;
    const variantColors = {
      primary: colors.primary || '#60A5FA',
      success: colors.success || '#10B981',
      warning: colors.warning || '#F59E0B',
      error: colors.error || '#EF4444',
      info: colors.info || '#3B82F6',
      accent: colors.accent || '#8B5CF6',
    };
    return variantColors[variant] || (colors.primary || '#60A5FA');
  };

  const cardColor = getVariantColor();
  const luminance = getPerceivedLuminance(cardColor);
  const useDarkText = luminance > 0.55;
  const baseText = useDarkText ? colors.textPrimary : 'white';
  const secondaryText = useDarkText ? colors.textSecondary : 'rgba(255,255,255,0.8)';
  const iconBg = useDarkText ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.2)';

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={{
        backgroundColor: cardColor,
        borderRadius: 12,
        padding: 12,
        flex: 1,
        marginHorizontal: 4,
        shadowColor: cardColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
      }}
    >
      {/* Header with Icon */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text style={{ 
          fontSize: 12, 
          fontWeight: '600', 
          color: baseText, 
          opacity: 0.9,
          flex: 1 
        }}>
          {title}
        </Text>
        {icon && (
          <View style={{ 
            width: 24, 
            height: 24, 
            borderRadius: 12, 
            backgroundColor: iconBg, 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}>
            <AppIcon name={icon} size={12} color={baseText} />
          </View>
        )}
      </View>

      {/* Main Value */}
      <Text style={{ 
        fontSize: 20, 
        fontWeight: '700', 
        color: baseText, 
        marginBottom: 4,
        textAlign: 'center'
      }}>
        {value}
      </Text>

      {/* Subtitle */}
      {subtitle && (
        <Text style={{ 
          fontSize: 10, 
          color: secondaryText, 
          textAlign: 'center',
          lineHeight: 12
        }}>
          {subtitle}
        </Text>
      )}
    </TouchableOpacity>
  );
};

// Bold Action Button - High Impact Interactive Elements
export const BoldActionButton: React.FC<{
  title: string;
  subtitle?: string;
  icon?: string;
  color?: string;
  variant?: 'primary' | 'success' | 'warning' | 'error' | 'accent' | 'secondary';
  size?: 'small' | 'medium' | 'large';
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: any;
  fullWidth?: boolean;
}> = ({ title, subtitle, icon, color, variant = 'primary', size = 'large', onPress, disabled = false, loading = false, style, fullWidth = false }) => {
  const { colors, isDark } = useTheme();

  const getVariantColor = () => {
    if (color) return color;
    const variantColors = { 
      primary: colors.primary || '#60A5FA', 
      success: colors.success || '#10B981', 
      warning: colors.warning || '#F59E0B', 
      error: colors.error || '#EF4444', 
      accent: colors.accent || '#8B5CF6',
      secondary: colors.surfaceVariant || '#E5E7EB'
    };
    return variantColors[variant] || (colors.primary || '#60A5FA'); // Fallback to primary color
  };

  const buttonColor = getVariantColor() || '#0EA5E9'; // Fallback color
  // Decide text/icon colors from background luminance (higher -> dark text)
  const luminance = getPerceivedLuminance(buttonColor);
  const useDarkText = luminance > 0.55 || variant === 'secondary';
  const titleColor = useDarkText ? colors.textPrimary : 'white';
  const subtitleColor = useDarkText ? colors.textSecondary : 'rgba(255,255,255,0.85)';
  const iconBg = useDarkText ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.25)';
  const iconColor = useDarkText ? colors.textPrimary : 'white';

  const sizeStyles = {
    small: { paddingVertical: 10, paddingHorizontal: 12, minHeight: 40 },
    medium: { paddingVertical: 12, paddingHorizontal: 16, minHeight: 48 },
    large: { paddingVertical: 14, paddingHorizontal: 20, minHeight: 56 },
  } as const;

  // Compute a dynamic minWidth so long labels are not truncated.
  const baseMinWidth = size === 'small' ? 120 : size === 'medium' ? 140 : 164;
  const titleLen = (typeof title === 'string' ? title.length : String(title || '').length);
  const estimatedText = Math.max(0, titleLen) * 9; // ~9px per character
  const iconAllowance = icon ? 24 : 0;
  const dynamicMinWidth = Math.min(360, Math.max(baseMinWidth, estimatedText + iconAllowance + (size === 'large' ? 56 : size === 'medium' ? 48 : 40)));

  return (
    <TouchableOpacity
      style={[
        {
          backgroundColor: buttonColor,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: buttonColor,
          shadowColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.15)',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 1,
          shadowRadius: 8,
          elevation: 4,
          opacity: disabled || loading ? 0.6 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          minWidth: dynamicMinWidth,
          maxWidth: fullWidth ? '100%' : undefined,
        },
        sizeStyles[size],
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.9}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
        {icon && (
          <AppIcon 
            name={icon}
            size={size === 'large' ? 20 : size === 'medium' ? 18 : 16}
            color={iconColor}
            style={{ marginRight: title ? 6 : 0 }}
          />
        )}
        {loading ? (
          <ActivityIndicator size="small" color={iconColor} />
        ) : (
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.9} style={{ 
              fontSize: size === 'large' ? 16 : size === 'medium' ? 15 : 14, 
              fontWeight: '700', 
              color: titleColor, 
              marginBottom: subtitle ? 4 : 0,
              textAlign: 'center'
            }}>
              {typeof title === 'string' ? title : String(title || '')}
            </Text>
            {subtitle && (
              <Text numberOfLines={2} style={{ 
                fontSize: size === 'large' ? 12 : size === 'medium' ? 11 : 10, 
                color: subtitleColor,
                textAlign: 'center',
                lineHeight: size === 'large' ? 16 : size === 'medium' ? 15 : 14
              }}>
                {typeof subtitle === 'string' ? subtitle : String(subtitle || '')}
              </Text>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

// Bold Quick Action Grid - Modern Action Layout
export const BoldQuickActionGrid: React.FC<{
  actions: Array<{ title: string; subtitle: string; icon: string; color: string; onPress: () => void; }>;
  columns?: number;
}> = ({ actions, columns = 2 }) => {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 12 }}>
      {actions.map((action, index) => (
        <View key={index} style={{ width: `${100 / columns}%`, paddingHorizontal: 6, paddingVertical: 4 }}>
          <BoldActionButton title={action.title} subtitle={action.subtitle} icon={action.icon} color={action.color} size="small" onPress={action.onPress} fullWidth />
        </View>
      ))}
    </View>
  );
};

// Bold Financial Overview - High Impact Financial Summary (Personal Finance Only)
export const BoldFinancialOverview: React.FC<{
  income: string;
  expenses: string;
  balance: string;
  trend?: 'up' | 'down' | 'neutral';
  onPress?: () => void;
}> = ({ income, expenses, balance, trend = 'up', onPress }) => {
  const { colors, isDark } = useTheme();
  
  return (
    <BoldCard
      color={Colors.accent.purple} // Purple main balance card as requested
      onPress={onPress}
      style={{
        marginVertical: 16,
        padding: 24,
        minHeight: 180, // Reduced height since we removed split bill balances
      }}
    >
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <Text style={{
          fontSize: 14,
          fontWeight: '600',
          color: 'rgba(255, 255, 255, 0.9)', // Suitable text color for purple background
          marginBottom: 8,
          textAlign: 'center',
        }}>
          Available Balance
        </Text>
        
        <Text style={{
          fontSize: 36,
          fontWeight: '800',
          color: 'white', // High contrast white for balance on purple
          marginBottom: 8,
          textAlign: 'center',
          lineHeight: 44,
        }}>
          {typeof balance === 'string' || typeof balance === 'number' ? balance : String(balance || '')}
        </Text>
        
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: trend === 'up' ? getSafeColorWithAlpha(colors.success, '20') : getSafeColorWithAlpha(colors.error, '20'),
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 20,
        }}>
          <Ionicons 
            name={trend === 'up' ? 'trending-up' : 'trending-down'} 
            size={16} 
            color={trend === 'up' ? colors.success : colors.error} 
          />
          <Text style={{
            fontSize: 12,
            fontWeight: '600',
            color: trend === 'up' ? colors.success : colors.error,
            marginLeft: 4,
          }}>
            {trend === 'up' ? 'Growing' : 'Decreasing'} this month
          </Text>
        </View>
      </View>
      
      {/* Personal Finance Row */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <View style={{ alignItems: 'center' }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: getSafeColorWithAlpha(colors.success, '20'),
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 6,
          }}>
            <Ionicons name="arrow-up" size={20} color={colors.success} />
          </View>
          <Text style={{
            fontSize: 14,
            fontWeight: '700',
            color: 'white',
            marginBottom: 2,
            textAlign: 'center',
          }}>
            {typeof income === 'string' || typeof income === 'number' ? income : String(income || '')}
          </Text>
          <Text style={{
            fontSize: 10,
            color: 'rgba(255, 255, 255, 0.8)',
            textAlign: 'center',
          }}>
            Income
          </Text>
        </View>
        
        <View style={{ alignItems: 'center' }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: getSafeColorWithAlpha(colors.error, '20'),
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 6,
          }}>
            <Ionicons name="arrow-down" size={20} color={colors.error} />
          </View>
          <Text style={{
            fontSize: 14,
            fontWeight: '700',
            color: 'white',
            marginBottom: 2,
            textAlign: 'center',
          }}>
            {typeof expenses === 'string' || typeof expenses === 'number' ? expenses : String(expenses || '')}
          </Text>
          <Text style={{
            fontSize: 10,
            color: 'rgba(255, 255, 255, 0.8)',
            textAlign: 'center',
          }}>
            Expenses
          </Text>
        </View>
      </View>
    </BoldCard>
  );
};

// Bold Owes You Card - Separate card for money owed to you
export const BoldOwesYouCard: React.FC<{
  amount: number;
  onPress?: () => void;
}> = ({ amount, onPress }) => {
  const { colors } = useTheme();
  
  return (
    <BoldCard
      color={Colors.accent.emerald} // Green for positive money flow
      onPress={onPress}
      style={{
        marginVertical: 8,
        marginHorizontal: 8,
        padding: 20,
        minHeight: 120,
        flex: 1,
      }}
    >
      <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 12,
        }}>
          <Ionicons name="people" size={24} color="white" />
        </View>
        
        <Text style={{
          fontSize: 24,
          fontWeight: '800',
          color: 'white',
          marginBottom: 4,
          textAlign: 'center',
        }}>
          ${amount.toFixed(2)}
        </Text>
        
        <Text style={{
          fontSize: 12,
          fontWeight: '600',
          color: 'rgba(255, 255, 255, 0.9)',
          textAlign: 'center',
        }}>
          Owes You
        </Text>
      </View>
    </BoldCard>
  );
};

// Bold You Owe Card - Separate card for money you owe
export const BoldYouOweCard: React.FC<{
  amount: number;
  onPress?: () => void;
}> = ({ amount, onPress }) => {
  const { colors } = useTheme();
  
  return (
    <BoldCard
      color={Colors.accent.orange} // Orange for money you owe
      onPress={onPress}
      style={{
        marginVertical: 8,
        marginHorizontal: 8,
        padding: 20,
        minHeight: 120,
        flex: 1,
      }}
    >
      <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 12,
        }}>
          <Ionicons name="person" size={24} color="white" />
        </View>
        
        <Text style={{
          fontSize: 24,
          fontWeight: '800',
          color: 'white',
          marginBottom: 4,
          textAlign: 'center',
        }}>
          ${amount.toFixed(2)}
        </Text>
        
        <Text style={{
          fontSize: 12,
          fontWeight: '600',
          color: 'rgba(255, 255, 255, 0.9)',
          textAlign: 'center',
        }}>
          You Owe
        </Text>
      </View>
    </BoldCard>
  );
};

// ============================================================================
// ADVANCED UI COMPONENTS - Enhanced Design System
// ============================================================================

// Enhanced Loading Spinner
export const LoadingSpinner = ({ 
  size = 'medium',
  color = Colors.primary[500],
  style,
  ...props 
}: {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  style?: any;
}) => {
  const sizeMap = {
    small: 20,
    medium: 32,
    large: 48,
  };

  return (
    <View style={[
      {
        alignItems: 'center',
        justifyContent: 'center',
        padding: Spacing.md,
      },
      style,
    ]} {...props}>
      <View style={{
        width: sizeMap[size],
        height: sizeMap[size],
        borderRadius: sizeMap[size] / 2,
        borderWidth: 3,
        borderColor: color + '30',
        borderTopColor: color,
        // Note: Animation would be handled by react-native-reanimated in production
      }} />
    </View>
  );
};

// Enhanced Progress Bar
export const ProgressBar = ({ 
  progress = 0,
  color = Colors.primary[500],
  backgroundColor = Colors.neutral[200],
  height = 8,
  showPercentage = false,
  style,
  ...props 
}: {
  progress?: number;
  color?: string;
  backgroundColor?: string;
  height?: number;
  showPercentage?: boolean;
  style?: any;
}) => {
  // Enhanced input validation
  const validatedProgress = Math.max(0, Math.min(100, progress || 0));
  
  return (
    <View style={[
      {
        width: '100%',
        height,
        backgroundColor,
        borderRadius: height / 2,
        overflow: 'hidden',
      },
      style,
    ]} {...props}>
      <View style={{
        width: `${validatedProgress}%`,
        height: '100%',
        backgroundColor: color,
        borderRadius: height / 2,
      }} />
      {showPercentage && (
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Text style={{
            fontSize: 10,
            fontWeight: '600',
            color: validatedProgress > 50 ? Colors.text.inverse : Colors.text.primary,
          }}>
            {Math.round(validatedProgress)}%
          </Text>
        </View>
      )}
    </View>
  );
};

// Enhanced Badge Component
export const Badge = ({ 
  text,
  variant = 'primary',
  size = 'medium',
  style,
  ...props 
}: {
  text: string;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
  size?: 'small' | 'medium' | 'large';
  style?: any;
}) => {
  const variantColors = {
    primary: Colors.primary[500],
    secondary: Colors.secondary[500],
    success: Colors.semantic.success,
    warning: Colors.semantic.warning,
    error: Colors.semantic.error,
    info: Colors.semantic.info,
  };

  const sizeStyles = {
    small: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      fontSize: 10,
      borderRadius: BorderRadius.sm,
    },
    medium: {
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      fontSize: 12,
      borderRadius: BorderRadius.md,
    },
    large: {
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.md,
      fontSize: 14,
      borderRadius: BorderRadius.lg,
    },
  };

  return (
    <View style={[
      {
        backgroundColor: variantColors[variant],
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'flex-start',
      },
      sizeStyles[size],
      style,
    ]} {...props}>
      <Text style={{
        color: Colors.text.inverse,
        fontWeight: '600',
        fontSize: sizeStyles[size].fontSize,
      }}>
        {typeof text === 'string' ? text : String(text || '')}
      </Text>
    </View>
  );
};

// Enhanced Toggle Switch
export const ToggleSwitch = ({ 
  value = false,
  onValueChange,
  disabled = false,
  color = Colors.primary[500],
  style,
  ...props 
}: {
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  color?: string;
  style?: any;
}) => {
  const handlePress = () => {
    if (disabled || !onValueChange) return;
    try {
      onValueChange(!value);
    } catch (error) {
      // Silent error handling
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled}
      style={[
        {
          width: 50,
          height: 30,
          borderRadius: 15,
          backgroundColor: value ? color : Colors.neutral[300],
          padding: 2,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
      activeOpacity={0.8}
      accessibilityLabel={`Toggle switch ${value ? 'on' : 'off'}`}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      {...props}
    >
      <View style={{
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: Colors.background.primary,
        transform: [{ translateX: value ? 20 : 0 }],
        ...Shadows.sm,
      }} />
    </TouchableOpacity>
  );
};

// Enhanced Modal Component
export const Modal = ({ 
  visible = false,
  onClose,
  children,
  title,
  style,
  ...props 
}: {
  visible?: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  title?: string;
  style?: any;
}) => {
  if (!visible) return null;

  const handleBackdropPress = () => {
    if (onClose) {
      try {
        onClose();
      } catch (error) {
        // Silent error handling
      }
    }
  };

  return (
    <View style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <TouchableOpacity
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
        onPress={handleBackdropPress}
        activeOpacity={1}
      />
      
      <View style={[
        {
          backgroundColor: Colors.background.primary,
          borderRadius: BorderRadius.modal,
          padding: Spacing.lg,
          margin: Spacing.lg,
          maxWidth: '90%',
          maxHeight: '80%',
          ...Shadows.lg,
        },
        style,
      ]} {...props}>
        {title && (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: Spacing.md,
          }}>
            <Text style={[
              Typography.heading.h3,
              { color: Colors.text.primary }
            ]}>
              {typeof title === 'string' ? title : String(title || '')}
            </Text>
            {onClose && (
              <TouchableOpacity
                onPress={onClose}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: Colors.neutral[100],
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityLabel="Close modal"
                accessibilityRole="button"
              >
                <Ionicons name="close" size={20} color={Colors.text.secondary} />
              </TouchableOpacity>
            )}
          </View>
        )}
        {children}
      </View>
    </View>
  );
};

// Enhanced Toast Component
export const Toast = ({ 
  message,
  type = 'info',
  visible = false,
  duration = 3000,
  onHide,
  style,
  ...props 
}: {
  message: string;
  type?: 'success' | 'warning' | 'error' | 'info';
  visible?: boolean;
  duration?: number;
  onHide?: () => void;
  style?: any;
}) => {
  const [isVisible, setIsVisible] = React.useState(visible);

  React.useEffect(() => {
    if (visible) {
      setIsVisible(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onHide) {
          try {
            onHide();
          } catch (error) {
            // Silent error handling
          }
        }
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [visible, duration, onHide]);

  if (!isVisible) return null;

  const typeColors = {
    success: Colors.semantic.success,
    warning: Colors.semantic.warning,
    error: Colors.semantic.error,
    info: Colors.semantic.info,
  };

  const typeIcons = {
    success: 'checkmark-circle',
    warning: 'warning',
    error: 'close-circle',
    info: 'information-circle',
  };

  return (
    <View style={{
      position: 'absolute',
      top: 60,
      left: Spacing.lg,
      right: Spacing.lg,
      zIndex: 2000,
    }}>
      <View style={[
        {
          backgroundColor: typeColors[type],
          borderRadius: BorderRadius.lg,
          padding: Spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          ...Shadows.lg,
        },
        style,
      ]} {...props}>
        <AppIcon 
          name={typeIcons[type] as any}
          size={20}
          color={Colors.text.inverse}
          style={{ marginRight: Spacing.sm }}
        />
        <Text style={[
          Typography.body.medium,
          { 
            color: Colors.text.inverse,
            flex: 1,
          }
        ]}>
          {typeof message === 'string' ? message : String(message || '')}
        </Text>
      </View>
    </View>
  );
};

// Enhanced Skeleton Loader
export const SkeletonLoader = ({ 
  width = '100%',
  height = 20,
  borderRadius = BorderRadius.md,
  style,
  ...props 
}: {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}) => {
  return (
    <View style={[
      {
        width,
        height,
        backgroundColor: Colors.neutral[200],
        borderRadius,
        opacity: 0.6,
      },
      style,
    ]} {...props} />
  );
};

// Export all UI components
export default {
  Button,
  Card,
  Input,
  SearchInput,
  TabBar,
  SectionHeader,
  MetricCard,
  ActionGrid,
  BoldCard,
  BoldMetricCard,
  CompactFriendRequestCard,
  BoldActionButton,
  BoldQuickActionGrid,
  BoldFinancialOverview,
  BoldOwesYouCard,
  BoldYouOweCard,
  LoadingSpinner,
  ProgressBar,
  Badge,
  ToggleSwitch,
  Modal,
  Toast,
  SkeletonLoader,
};
