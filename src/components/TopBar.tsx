import React from 'react';
import { View, Text, Pressable, Image, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
// import { cn } from '../utils/cn';
import { PrimaryGradient } from './OptimizedGradient';
import { TOPBAR_MEASUREMENTS } from '../constants/TopBarMeasurements';

interface TopBarProps {
  variant?: 'home' | 'screen' | 'modal' | 'community' | 'finance';
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showSettings?: boolean;
  showProfile?: boolean;
  showNotifications?: boolean;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightPress?: () => void;
  pageContext?: string; // NEW: Show current page context
  leftIcon?: keyof typeof Ionicons.glyphMap; // NEW: Optional left icon (e.g., close for modals)
  onLeftPress?: () => void; // NEW: Left icon handler
  
  // Community-specific features
  showNotificationBadge?: boolean;
  showCreateButton?: boolean;
  showMarketplaceButton?: boolean;
  showChatButton?: boolean;
  onCreatePress?: () => void;
  onMarketplacePress?: () => void;
  onChatPress?: () => void;
  notificationCount?: number;
  
  // Finance-specific features
  showBalance?: boolean;
  showBudget?: boolean;
  showTransactions?: boolean;
  showAnalytics?: boolean;
  currentBalance?: number;
  budgetAmount?: number;
  onBudgetPress?: () => void;
  onTransactionsPress?: () => void;
  onAnalyticsPress?: () => void;
}

export default function TopBar({
  variant = 'screen',
  title,
  subtitle,
  showBack = false,
  showSettings = true,
  showProfile = true,
  showNotifications = true,
  rightIcon,
  onRightPress,
  pageContext,
  leftIcon,
  onLeftPress,
  
  // Community-specific features
  showNotificationBadge = false,
  showCreateButton = false,
  showMarketplaceButton = false,
  showChatButton = false,
  onCreatePress,
  onMarketplacePress,
  onChatPress,
  notificationCount = 0,
  
  // Finance-specific features
  showBalance = false,
  showBudget = false,
  showTransactions = false,
  showAnalytics = false,
  currentBalance = 0,
  budgetAmount = 0,
  onBudgetPress,
  onTransactionsPress,
  onAnalyticsPress
}: TopBarProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { currentUser } = useUserStore();
  const { colors } = useTheme();

  // Always use gradient background for consistent colorful appearance
  const shouldUseGradient = true;
  
  // Use lighter, more pleasant gradient colors for all screens
  const bgColor = 'transparent'; // Always transparent for gradient
  const mainTextColor = '#FFFFFF'; // Always white text for better contrast
  const subtextColor = 'rgba(255,255,255,0.9)'; // Slightly transparent white
  const borderColor = 'transparent'; // No border needed with gradient

  // Determine content based on variant
  const renderContent = () => {
    switch (variant) {
      case 'home':
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2 }}>
            <Text 
              style={{ 
                fontSize: TOPBAR_MEASUREMENTS.titleFontSize,
                fontWeight: TOPBAR_MEASUREMENTS.titleFontWeight,
                color: mainTextColor,
                letterSpacing: TOPBAR_MEASUREMENTS.titleLetterSpacing,
                fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif-medium',
                textShadowColor: 'rgba(0,0,0,0.25)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 2
              }}
            >
              {title || 'FINORA'}
            </Text>
          </View>
        );
      
      case 'screen':
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2 }}>
            {title && (
              <Text 
                style={{ 
                  fontSize: TOPBAR_MEASUREMENTS.titleFontSize,
                  fontWeight: TOPBAR_MEASUREMENTS.titleFontWeight,
                  color: mainTextColor,
                  letterSpacing: TOPBAR_MEASUREMENTS.titleLetterSpacing,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif-medium',
                  textShadowColor: 'rgba(0,0,0,0.25)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 2
                }}
              >
                {title}
              </Text>
            )}
            {subtitle && (
              <Text 
                style={{ 
                  fontSize: TOPBAR_MEASUREMENTS.subtitleFontSize,
                  fontWeight: TOPBAR_MEASUREMENTS.subtitleFontWeight,
                  color: subtextColor,
                  marginTop: TOPBAR_MEASUREMENTS.subtitleMarginTop,
                  lineHeight: TOPBAR_MEASUREMENTS.subtitleLineHeight,
                  letterSpacing: 0.2,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif',
                  opacity: 0.9
                }}
              >
                {subtitle}
              </Text>
            )}
          </View>
        );
      
      case 'modal':
        return (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 2 }}>
            {title && (
              <Text 
                style={{ 
                  fontSize: TOPBAR_MEASUREMENTS.titleFontSize, 
                  fontWeight: TOPBAR_MEASUREMENTS.titleFontWeight, 
                  color: mainTextColor,
                  letterSpacing: TOPBAR_MEASUREMENTS.titleLetterSpacing,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif-medium',
                  textShadowColor: 'rgba(0,0,0,0.25)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 2
                }}
              >
                {title}
              </Text>
            )}
          </View>
        );
      
      case 'community':
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2 }}>
            {title && (
              <Text 
                style={{ 
                  fontSize: TOPBAR_MEASUREMENTS.titleFontSize,
                  fontWeight: TOPBAR_MEASUREMENTS.titleFontWeight, 
                  color: mainTextColor,
                  letterSpacing: TOPBAR_MEASUREMENTS.titleLetterSpacing,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif-medium',
                  textShadowColor: 'rgba(0,0,0,0.25)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 2
                }}
              >
                {title}
              </Text>
            )}
            {subtitle && (
              <Text 
                style={{ 
                  fontSize: TOPBAR_MEASUREMENTS.subtitleFontSize,
                  fontWeight: TOPBAR_MEASUREMENTS.subtitleFontWeight, 
                  color: subtextColor,
                  marginTop: TOPBAR_MEASUREMENTS.subtitleMarginTop,
                  lineHeight: TOPBAR_MEASUREMENTS.subtitleLineHeight,
                  letterSpacing: 0.2,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif',
                  opacity: 0.9
                }}
              >
                {subtitle}
              </Text>
            )}
          </View>
        );
      
      case 'finance':
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2 }}>
            {title && (
              <Text 
                style={{ 
                  fontSize: TOPBAR_MEASUREMENTS.titleFontSize,
                  fontWeight: TOPBAR_MEASUREMENTS.titleFontWeight, 
                  color: mainTextColor,
                  letterSpacing: TOPBAR_MEASUREMENTS.titleLetterSpacing,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif-medium',
                  textShadowColor: 'rgba(0,0,0,0.25)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 2
                }}
              >
                {title}
              </Text>
            )}
            {subtitle && (
              <Text 
                style={{ 
                  fontSize: TOPBAR_MEASUREMENTS.subtitleFontSize,
                  fontWeight: TOPBAR_MEASUREMENTS.subtitleFontWeight, 
                  color: subtextColor,
                  marginTop: TOPBAR_MEASUREMENTS.subtitleMarginTop,
                  lineHeight: TOPBAR_MEASUREMENTS.subtitleLineHeight,
                  letterSpacing: 0.2,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif',
                  opacity: 0.9
                }}
              >
                {subtitle}
              </Text>
            )}
          </View>
        );
    }
  };

  // Render profile picture or fallback to initials
  const renderProfilePicture = () => {
    // Prioritize enhanced profile image, then fallback to legacy fields
    const profileImage = currentUser?.profileImage || currentUser?.profilePicture || currentUser?.avatar;
    
    if (profileImage && typeof profileImage === 'string' && profileImage.trim().length > 0) {
      return (
        <Image 
          source={{ uri: profileImage }}
          style={{ 
            width: TOPBAR_MEASUREMENTS.profileSize,
            height: TOPBAR_MEASUREMENTS.profileSize,
            borderRadius: TOPBAR_MEASUREMENTS.profileRadius,
            borderWidth: 2, 
            borderColor: shouldUseGradient ? 'rgba(255,255,255,0.25)' : `${colors.primary}30` // Lighter border to match new theme
          }}
        />
      );
    } else {
      // Fallback to initials with user's name
      const initials = currentUser?.name && typeof currentUser.name === 'string' 
        ? currentUser.name.split(' ').filter(n => n && n.trim().length > 0).map(n => n.trim().charAt(0)).join('').toUpperCase() || 'U'
        : 'U';
      return (
        <View 
          style={{ 
            width: TOPBAR_MEASUREMENTS.profileSize,
            height: TOPBAR_MEASUREMENTS.profileSize,
            borderRadius: TOPBAR_MEASUREMENTS.profileRadius, 
            alignItems: 'center', 
            justifyContent: 'center',
            backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.2)' : colors.primary,
            borderWidth: 2,
            borderColor: shouldUseGradient ? 'rgba(255,255,255,0.6)' : colors.primary,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
            elevation: 5
          }}
        >
          <Text style={{ 
            color: '#FFFFFF', 
            fontSize: TOPBAR_MEASUREMENTS.profileIconSize,
            fontWeight: '900',
            textShadowColor: 'rgba(0,0,0,0.3)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 2
          }}>
            {initials && typeof initials === 'string' && initials.length > 0 ? initials : 'U'}
          </Text>
        </View>
      );
    }
  };

  const TopBarContent = (
    <View 
      style={{ 
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: shouldUseGradient ? 0 : 12, // Reduced padding when using gradient wrapper
        paddingBottom: shouldUseGradient ? 0 : TOPBAR_MEASUREMENTS.paddingBottom, // Zero padding for ultra-minimal
        paddingTop: shouldUseGradient ? 0 : (variant === 'modal' ? Math.max(2, 0) : (variant === 'home' ? TOPBAR_MEASUREMENTS.paddingTop(insets.top) : Math.max(2, 0))), // Ultra-minimal padding
        minHeight: variant === 'modal' ? 28 : (variant === 'home' ? 28 : 28), // Balanced 28px for all variants
        backgroundColor: bgColor,
        borderBottomWidth: variant === 'modal' ? 0 : 1,
        borderBottomColor: borderColor
      }}
    >
      {/* Left Section */}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {showBack && (
          <Pressable
            onPress={() => {
              if (variant === 'modal' && onLeftPress) {
                onLeftPress();
              } else {
                (navigation as unknown as { goBack: () => void }).goBack();
              }
            }}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: TOPBAR_MEASUREMENTS.buttonMarginRight,
              backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant
            }}
          >
            <Ionicons name="chevron-back" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
          </Pressable>
        )}
        {!showBack && leftIcon && (
          <Pressable
            onPress={onLeftPress}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: TOPBAR_MEASUREMENTS.buttonMarginRight,
              backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant
            }}
            accessibilityRole="button"
          >
            <Ionicons name={leftIcon} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
          </Pressable>
        )}
        
        {showProfile && variant === 'home' && (
          <Pressable
            onPress={() => (navigation as unknown as { navigate: Function }).navigate('UserProfile', { userId: undefined })}
            style={{ 
              marginRight: 12,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.3)',
              borderRadius: TOPBAR_MEASUREMENTS.profileRadius
            }}
          >
            {renderProfilePicture()}
          </Pressable>
        )}
      </View>

      {/* Center Content */}
      <View style={{ flex: 1 }}>
        {renderContent()}
      </View>

      {/* Right Section */}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {showNotifications && variant === 'home' && (
          <Pressable
            onPress={() => (navigation as unknown as { navigate: Function }).navigate('NotificationCenter')}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
              backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.25)' : colors.surfaceVariant, // More visible button background
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.3)',
              position: 'relative'
            }}
          >
            <Ionicons name="notifications-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
            {/* Notification badge */}
            <View style={{
              position: 'absolute',
              top: TOPBAR_MEASUREMENTS.badgeOffset,
              right: TOPBAR_MEASUREMENTS.badgeOffset,
              width: TOPBAR_MEASUREMENTS.badgeSize,
              height: TOPBAR_MEASUREMENTS.badgeSize,
              borderRadius: TOPBAR_MEASUREMENTS.badgeRadius,
              backgroundColor: '#EF4444',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Text style={{ 
                color: '#FFFFFF', 
                fontSize: TOPBAR_MEASUREMENTS.badgeFontSize,
                fontWeight: TOPBAR_MEASUREMENTS.badgeFontWeight
              }}>
                3
              </Text>
            </View>
          </Pressable>
        )}
        
        {/* Community-specific buttons */}
        {variant === 'community' && (
          <>
            {showChatButton && onChatPress && (
              <Pressable
                onPress={onChatPress}
                style={{
                  width: TOPBAR_MEASUREMENTS.buttonSize,
                  height: TOPBAR_MEASUREMENTS.buttonSize,
                  borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
                  backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant
                }}
              >
                <Ionicons name="chatbubble-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
              </Pressable>
            )}
            {showMarketplaceButton && onMarketplacePress && (
              <Pressable
                onPress={onMarketplacePress}
                style={{
                  width: TOPBAR_MEASUREMENTS.buttonSize,
                  height: TOPBAR_MEASUREMENTS.buttonSize,
                  borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
                  backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant
                }}
              >
                <Ionicons name="storefront-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
              </Pressable>
            )}
            {showCreateButton && onCreatePress && (
              <Pressable
                onPress={onCreatePress}
                style={{
                  width: TOPBAR_MEASUREMENTS.buttonSize,
                  height: TOPBAR_MEASUREMENTS.buttonSize,
                  borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
                  backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant
                }}
              >
                <Ionicons name="add-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
              </Pressable>
            )}
            {showNotificationBadge && notificationCount > 0 && (
              <Pressable
                onPress={() => (navigation as unknown as { navigate: Function }).navigate('NotificationCenter')}
                style={{
                  width: TOPBAR_MEASUREMENTS.buttonSize,
                  height: TOPBAR_MEASUREMENTS.buttonSize,
                  borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
                  backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant,
                  position: 'relative'
                }}
              >
                <Ionicons name="notifications-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
                <View style={{
                  position: 'absolute',
                  top: TOPBAR_MEASUREMENTS.badgeOffset,
                  right: TOPBAR_MEASUREMENTS.badgeOffset,
                  width: TOPBAR_MEASUREMENTS.badgeSize,
                  height: TOPBAR_MEASUREMENTS.badgeSize,
                  borderRadius: TOPBAR_MEASUREMENTS.badgeRadius,
                  backgroundColor: '#EF4444',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Text style={{ 
                    color: '#FFFFFF', 
                    fontSize: TOPBAR_MEASUREMENTS.badgeFontSize,
                    fontWeight: TOPBAR_MEASUREMENTS.badgeFontWeight
                  }}>
                    {notificationCount > 99 ? '99+' : notificationCount}
                  </Text>
                </View>
              </Pressable>
            )}
          </>
        )}
        
        {/* Finance-specific buttons */}
        {variant === 'finance' && (
          <>
            {showAnalytics && onAnalyticsPress && (
              <Pressable
                onPress={onAnalyticsPress}
                style={{
                  width: TOPBAR_MEASUREMENTS.buttonSize,
                  height: TOPBAR_MEASUREMENTS.buttonSize,
                  borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
                  backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant
                }}
              >
                <Ionicons name="analytics-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
              </Pressable>
            )}
            {showTransactions && onTransactionsPress && (
              <Pressable
                onPress={onTransactionsPress}
                style={{
                  width: TOPBAR_MEASUREMENTS.buttonSize,
                  height: TOPBAR_MEASUREMENTS.buttonSize,
                  borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
                  backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant
                }}
              >
                <Ionicons name="list-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
              </Pressable>
            )}
            {showBudget && onBudgetPress && (
              <Pressable
                onPress={onBudgetPress}
                style={{
                  width: TOPBAR_MEASUREMENTS.buttonSize,
                  height: TOPBAR_MEASUREMENTS.buttonSize,
                  borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
                  backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant
                }}
              >
                <Ionicons name="wallet-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
              </Pressable>
            )}
          </>
        )}
        
        {rightIcon && onRightPress && (
          <Pressable
            onPress={onRightPress}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
              backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant,
              // ✅ Enhanced styling for mode switcher
              ...(rightIcon === 'swap-horizontal' && {
                backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.25)' : colors.primary,
                borderWidth: 2,
                borderColor: shouldUseGradient ? 'rgba(255,255,255,0.4)' : colors.primary,
                shadowColor: shouldUseGradient ? 'rgba(255,255,255,0.3)' : colors.primary,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.4,
                shadowRadius: 4,
                elevation: 4,
              })
            }}
          >
            <Ionicons 
              name={rightIcon} 
              size={TOPBAR_MEASUREMENTS.buttonIconSize} 
              color={rightIcon === 'swap-horizontal' ? (shouldUseGradient ? mainTextColor : 'white') : mainTextColor}
              style={{
                // ✅ Add slight rotation for swap-horizontal to make it more dynamic
                ...(rightIcon === 'swap-horizontal' && {
                  transform: [{ rotate: '90deg' }]
                })
              }}
            />
          </Pressable>
        )}
        
        {showSettings && (
          <Pressable
            onPress={() => (navigation as unknown as { navigate: Function }).navigate('Settings')}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: shouldUseGradient ? 'rgba(255,255,255,0.15)' : colors.surfaceVariant // Lighter button background
            }}
          >
            <Ionicons name="settings-outline" size={TOPBAR_MEASUREMENTS.buttonIconSize} color={mainTextColor} />
          </Pressable>
        )}
      </View>
    </View>
  );

  // For home variant, wrap in optimized gradient to match dashboard
  if (shouldUseGradient) {
    // Ultra-minimal measurements for maximum content space
    const isModal = variant === 'modal';
    
    return (
      <PrimaryGradient style={{
        paddingTop: insets.top, // Safe area only
        paddingBottom: TOPBAR_MEASUREMENTS.paddingBottom, // Comfortable padding
        paddingHorizontal: TOPBAR_MEASUREMENTS.paddingHorizontal,
        minHeight: insets.top + 44, // Standard height with safe area
      }}>
        {TopBarContent}
      </PrimaryGradient>
    );
  }

  return TopBarContent;
}

// Specialized TopBar variants for common use cases
export const HomeTopBar = (props: Partial<TopBarProps>) => (
  <TopBar 
    {...props} 
    variant="home" 
    showProfile={true}
    showSettings={true}
  />
);

export const ScreenTopBar = (props: Partial<TopBarProps>) => (
  <TopBar 
    {...props} 
    variant="screen"
    showBack={true}
    showSettings={true}
  />
);