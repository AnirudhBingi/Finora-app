const CollapsedActionButton = ({
  icon,
  onPress,
  color,
}: {
  icon: string;
  onPress: () => void;
  color: string;
}) => (
  <Pressable
    onPress={() => {
      Haptics.selectionAsync().catch(() => undefined);
      onPress();
    }}
    style={{
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.12)',
    }}
    accessibilityRole="button"
    accessibilityLabel={icon}
  >
    <AppIcon name={icon as any} size={20} color={color} />
  </Pressable>
);

import React from 'react';
import { View, Text, Pressable, Platform, TextInput, StyleSheet, Switch } from 'react-native';
import AppIcon from './AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthStore } from '../state/useAuthStore';
import { useTheme } from '../context/ThemeContext';
import { BlurView } from 'expo-blur';
import Animated, { 
  useAnimatedStyle, 
  withTiming, 
  interpolate, 
  Extrapolation, 
  useSharedValue, 
  Easing,
  runOnJS,
  useAnimatedReaction,
} from 'react-native-reanimated';
// import { cn } from '../utils/cn';
import { TOPBAR_MEASUREMENTS } from '../constants/TopBarMeasurements';
import UserAvatar from './UserAvatar';
import { LinearGradient } from 'expo-linear-gradient';
const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);
import { useNavigationChromeStore } from '../state/useNavigationChromeStore';
// ✅ FIXED: Pull auth from profile facade
import { profileService } from '../services/facade/profileService';
const authService = profileService.auth;
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

const PROFILE_ICON_ROUTES = new Set(['Dashboard', 'Billchop', 'Community', 'Chores', 'Settings', 'Chat']);

interface TopBarProps {
  variant?: 'home' | 'screen' | 'modal' | 'community' | 'finance' | 'tabbed' | 'search' | 'detail';
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showSettings?: boolean;
  showProfile?: boolean;
  showNotifications?: boolean;
  rightIcon?: string;
  onRightPress?: () => void;
  pageContext?: string;
  leftIcon?: string;
  onLeftPress?: () => void;
  onBackPress?: () => void; // NEW: Custom back handler
  
  // NEW: Tab Toggle (For You / Discover)
  tabs?: Array<{ id: string; label: string; active: boolean }>;
  onTabChange?: (tabId: string) => void;
  
  // NEW: Search Integration
  showSearchBar?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (text: string) => void;
  showVoiceSearch?: boolean;
  onVoiceSearchPress?: () => void;
  
  // NEW: Progress Indicator (for creation flows)
  showProgress?: boolean;
  progress?: number;  // 0.0 to 1.0
  
  // NEW: Multiple Right Actions
  secondaryRightIcon?: string;
  onSecondaryRightPress?: () => void;
  
  // NEW: Transparency (for detail screens)
  transparent?: boolean;
  blurBackground?: boolean;
  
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

  // Contextual action overrides for collapsed state
  contextActions?: Array<{
    key: string;
    icon: string;
    label?: string;
    onPress: () => void;
    destructive?: boolean;
  }>;
}

export default function TopBar({
  variant = 'screen',
  title,
  subtitle,
  showBack,
  showSettings,
  showProfile,
  showNotifications,
  rightIcon,
  onRightPress,
  pageContext,
  leftIcon,
  onLeftPress,
  onBackPress,
  
  // NEW: Tab Toggle
  tabs,
  onTabChange,
  
  // NEW: Search Integration
  showSearchBar = false,
  searchPlaceholder = 'Search...',
  searchValue = '',
  onSearchChange,
  showVoiceSearch = false,
  onVoiceSearchPress,
  
  // NEW: Progress Indicator
  showProgress = false,
  progress = 0,
  
  // NEW: Multiple Right Actions
  secondaryRightIcon,
  onSecondaryRightPress,
  
  // NEW: Transparency
  transparent = false,
  blurBackground = false,
  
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
  onAnalyticsPress,
  contextActions,
}: TopBarProps) {
  // ✅ STANDARDIZED: Set defaults based on variant for consistency
  // Main screens: Dashboard, Billchop, Community, Chores, PersonalFinance
  const isMainScreen = variant === 'home' || variant === 'community' || variant === 'finance' || variant === 'tabbed';
  const isModal = variant === 'modal';
  
  // Main screens: Always show profile, settings, notifications, no back button
  const defaultShowBack = showBack !== undefined ? showBack : !isMainScreen;
  const defaultShowSettings = showSettings !== undefined ? showSettings : isMainScreen;
  const defaultShowProfile = showProfile !== undefined ? showProfile : isMainScreen;
  const defaultShowNotifications = showNotifications !== undefined ? showNotifications : isMainScreen;
  
  // For modals, ensure back button is shown (as close button)
  const finalShowBack = isModal ? (showBack !== false) : defaultShowBack;
  
  // Use the standardized defaults
  const route = useRoute();
  const routeName = route?.name as string;
  const routeAllowsProfileIcon = routeName ? PROFILE_ICON_ROUTES.has(routeName) : false;
  const showProfileFinal = routeAllowsProfileIcon ? defaultShowProfile : false;
  const showBackFinal = finalShowBack;
  const showSettingsFinal = defaultShowSettings;
  const showNotificationsFinal = defaultShowNotifications;
  
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { currentUser } = useAuthStore(); // Use useAuthStore as source of truth
  const resolvedAuthUser = React.useMemo(() => currentUser ?? authService.getCurrentUser(), [currentUser]);
  const lastKnownUserRef = React.useRef(resolvedAuthUser || null);

  React.useEffect(() => {
    if (currentUser) {
      lastKnownUserRef.current = currentUser;
      return;
    }
    if (resolvedAuthUser) {
      lastKnownUserRef.current = resolvedAuthUser;
    }
  }, [currentUser, resolvedAuthUser]);

  const stableAuthUser = lastKnownUserRef.current;
  const { colors, isDark, setTheme } = useTheme();
  const chromeState = useNavigationChromeStore((state) => state.routes[routeName]);

  const navTop = colors.nav.topBar;
  const hasGradient = Array.isArray(navTop.gradient) && navTop.gradient.length >= 2;
  const gradientColors = (hasGradient
    ? navTop.gradient!
    : [navTop.overlay || colors.surface, navTop.overlay || colors.surface]) as [string, string, ...string[]];
  const useGradient = hasGradient;
  const mainTextColor = navTop.text;
  const subtextColor = navTop.subtitle;
  const iconPrimaryColor = navTop.icon;
  const iconMutedColor = navTop.iconMuted;
  const buttonBackground = navTop.buttonBg;
  const buttonBackgroundActive = navTop.buttonBgActive;
  const borderColor = navTop.border;
  const collapseProgress = useSharedValue(0);
  const TRANSITION_DURATION = 280;
  const TRANSITION_EASING = Easing.bezier(0.4, 0, 0.2, 1);
  const progressShared = useSharedValue(showProgress ? progress : chromeState?.progress ?? 0);
  const basePaddingTop = insets.top;
  const basePaddingBottom = TOPBAR_MEASUREMENTS.paddingBottom;
  const collapsedPaddingTop = Math.max(0, basePaddingTop * 0.6);
  const collapsedPaddingBottom = 6;
  const COMPACT_HORIZONTAL_PAD = TOPBAR_MEASUREMENTS.paddingHorizontal;

  const shouldCollapse =
    chromeState?.scrollY !== undefined
      ? chromeState.scrollY > 64 && chromeState.direction !== 'up'
      : false;
  const derivedProgress = showProgress ? progress : chromeState?.progress ?? 0;
  const [expandedHidden, setExpandedHidden] = React.useState(false);
  const [collapsedVisible, setCollapsedVisible] = React.useState(false);

  React.useEffect(() => {
    collapseProgress.value = withTiming(shouldCollapse ? 1 : 0, {
      duration: TRANSITION_DURATION,
      easing: TRANSITION_EASING,
    });
  }, [shouldCollapse, collapseProgress]);

  const handleNotificationsPress = React.useCallback(() => {
    (navigation as unknown as { navigate: Function }).navigate('NotificationCenter');
  }, [navigation]);

  const handleSettingsPress = React.useCallback(() => {
    (navigation as unknown as { navigate: Function }).navigate('Settings');
  }, [navigation]);

  const handleProfilePress = React.useCallback(() => {
    (navigation as unknown as { navigate: Function }).navigate('MySpace', { userId: undefined });
  }, [navigation]);

  const handleThemeToggle = React.useCallback(
    (value: boolean) => {
      setTheme(value ? 'dark' : 'light');
    },
    [setTheme]
  );

  const collapsedActionItems = React.useMemo(() => {
    const actionMap = new Map<string, { key: string; icon: string; label?: string; onPress: () => void; destructive?: boolean }>();

    if (contextActions?.length) {
      contextActions.forEach((action) => {
        actionMap.set(action.key, action);
      });
    }

    if (showNotificationsFinal) {
      actionMap.set('notifications', {
        key: 'notifications',
        icon: 'notifications-outline',
        label: 'Alerts',
        onPress: handleNotificationsPress,
      });
    }

    if (secondaryRightIcon && onSecondaryRightPress) {
      actionMap.set('secondary-action', {
        key: 'secondary-action',
        icon: secondaryRightIcon,
        label: 'Action',
        onPress: onSecondaryRightPress,
      });
    }

    if (rightIcon && onRightPress) {
      actionMap.set('primary-action', {
        key: 'primary-action',
        icon: rightIcon,
        label: 'Primary',
        onPress: onRightPress,
      });
    }

    if (showSettingsFinal) {
      actionMap.set('settings', {
        key: 'settings',
        icon: 'settings-outline',
        label: 'Settings',
        onPress: handleSettingsPress,
      });
    }

    return Array.from(actionMap.values()).slice(0, 4);
  }, [
    contextActions,
    handleNotificationsPress,
    handleSettingsPress,
    onRightPress,
    onSecondaryRightPress,
    rightIcon,
    secondaryRightIcon,
    showNotificationsFinal,
    showSettingsFinal,
  ]);

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    marginHorizontal: interpolate(collapseProgress.value, [0, 1], [0, 0], Extrapolation.CLAMP),
    marginTop: interpolate(collapseProgress.value, [0, 1], [0, -12], Extrapolation.CLAMP),
    borderTopLeftRadius: interpolate(collapseProgress.value, [0, 1], [24, 18], Extrapolation.CLAMP),
    borderTopRightRadius: interpolate(collapseProgress.value, [0, 1], [24, 18], Extrapolation.CLAMP),
    paddingTop: interpolate(collapseProgress.value, [0, 1], [basePaddingTop, collapsedPaddingTop], Extrapolation.CLAMP),
    paddingBottom: interpolate(collapseProgress.value, [0, 1], [basePaddingBottom, collapsedPaddingBottom], Extrapolation.CLAMP),
    paddingHorizontal: interpolate(
      collapseProgress.value,
      [0, 1],
      [TOPBAR_MEASUREMENTS.paddingHorizontal + 4, COMPACT_HORIZONTAL_PAD + 18],
      Extrapolation.CLAMP
    ),
    transform: [
      {
        scale: interpolate(collapseProgress.value, [0, 0.8, 1], [1, 0.97, 0.96], Extrapolation.CLAMP),
      },
    ],
  }));

  const overlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(collapseProgress.value, [0, 0.4, 1], [1, 0.92, 0.82], Extrapolation.CLAMP),
  }));

  const expandedAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(collapseProgress.value, [0, 1], [0, -18], Extrapolation.CLAMP),
      },
      {
        scale: interpolate(collapseProgress.value, [0, 0.6, 1], [1, 0.96, 0.9], Extrapolation.CLAMP),
      },
    ],
    opacity: interpolate(collapseProgress.value, [0, 0.45, 0.75, 1], [1, 0.72, 0.28, 0], Extrapolation.CLAMP),
  }));

  const collapsedAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(collapseProgress.value, [0, 1], [26, 0], Extrapolation.CLAMP),
      },
      {
        scale: interpolate(collapseProgress.value, [0, 0.35, 1], [0.96, 0.98, 1], Extrapolation.CLAMP),
      },
    ],
    opacity: interpolate(collapseProgress.value, [0, 0.25, 0.55, 1], [0, 0.32, 0.78, 1], Extrapolation.CLAMP),
  }));

  const progressContainerAnimatedStyle = useAnimatedStyle(() => {
    const baseOpacity = progressShared.value > 0.01 ? 1 : 0;
    const collapseOpacity = interpolate(collapseProgress.value, [0, 1], [1, 0], Extrapolation.CLAMP);
    return {
      opacity: baseOpacity * collapseOpacity,
    };
  });

  const progressBarAnimatedStyle = useAnimatedStyle(() => {
    const clamped = Math.max(0, Math.min(1, progressShared.value));
    return {
      width: `${clamped * 100}%`,
    };
  });

  // Quick Settings is now handled by QuickSettingsPanel component at screen level

  useAnimatedReaction(
    () => collapseProgress.value,
    (value, prev) => {
      const previous = prev ?? 0;
      if (value > 0.6 && previous <= 0.6) {
        runOnJS(setExpandedHidden)(true);
        runOnJS(setCollapsedVisible)(true);
      } else if (value < 0.35 && previous >= 0.35) {
        runOnJS(setExpandedHidden)(false);
        runOnJS(setCollapsedVisible)(false);
      }
    },
    []
  );

  // Determine content based on variant
  const renderContent = () => {
    switch (variant) {
      case 'tabbed':
        // For You / Discover toggle variant
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2 }}>
            {tabs && tabs.length > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
                {tabs.map((tab, index) => (
                  <Pressable
                    key={tab.id}
                    onPress={() => onTabChange?.(tab.id)}
                    style={{ alignItems: 'center' }}
                  >
                    <Text style={{
                      fontSize: 18,
                      fontWeight: tab.active ? '700' : '600',
                      color: tab.active ? mainTextColor : iconMutedColor,
                      letterSpacing: 0.3,
                    }}>
                      {tab.label}
                    </Text>
                    {tab.active && (
                      <Animated.View style={{
                        height: 3,
                        width: 40,
                        backgroundColor: mainTextColor,
                        borderRadius: 2,
                        marginTop: 4,
                      }} />
                    )}
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        );
      
      case 'search':
        // Search variant with search bar
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2, paddingHorizontal: 8 }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: buttonBackground,
              borderRadius: 12,
              paddingHorizontal: 12,
              height: 40,
              gap: 8,
            }}>
            <AppIcon name={'search' as any} size={20} color={iconMutedColor} />
              <TextInput
                placeholder={searchPlaceholder}
                placeholderTextColor={iconMutedColor}
                value={searchValue}
                onChangeText={onSearchChange}
                style={{
                  flex: 1,
                  fontSize: 16,
                  color: mainTextColor,
                  paddingVertical: 8,
                }}
                autoFocus={variant === 'search'}
              />
              {showVoiceSearch && (
                <Pressable onPress={onVoiceSearchPress}>
                  <AppIcon name={'mic-outline' as any} size={20} color={iconMutedColor} />
                </Pressable>
              )}
            </View>
          </View>
        );
      
      case 'detail':
        // Detail variant (minimal, for full-screen content)
        return null;
      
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
        // ✅ Clean, minimal style like Finance Builder
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2 }}>
            <Text style={{
              fontSize: 22,
              fontWeight: '700',
              color: colors.textPrimary,
            }}>
              {title || ''}
            </Text>
            {subtitle && (
              <Text style={{
                fontSize: 14,
                fontWeight: '400',
                color: colors.textSecondary,
                marginTop: 2,
              }}>
                {subtitle}
              </Text>
            )}
          </View>
        );
      
      case 'modal':
        // ✅ Clean, minimal style like Finance Builder
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2 }}>
            <Text style={{
              fontSize: 22,
              fontWeight: '700',
              color: colors.textPrimary,
            }}>
              {title || ''}
            </Text>
            {subtitle && (
              <Text style={{
                fontSize: 14,
                fontWeight: '400',
                color: colors.textSecondary,
                marginTop: 2,
              }}>
                {subtitle}
              </Text>
            )}
          </View>
        );
      
      case 'community':
        return (
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 2 }}>
            {/* If tabs are provided, show tabs instead of title/subtitle */}
            {tabs && tabs.length > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
                {tabs.map((tab) => (
                  <Pressable
                    key={tab.id}
                    onPress={() => onTabChange?.(tab.id)}
                    style={{ alignItems: 'center' }}
                  >
                    <Text style={{
                      fontSize: 18,
                      fontWeight: tab.active ? '700' : '600',
                      color: tab.active ? mainTextColor : iconMutedColor,
                      letterSpacing: 0.3,
                    }}>
                      {tab.label}
                    </Text>
                    {tab.active && (
                      <Animated.View style={{
                        height: 3,
                        width: 40,
                        backgroundColor: mainTextColor,
                        borderRadius: 2,
                        marginTop: 4,
                      }} />
                    )}
                  </Pressable>
                ))}
              </View>
            ) : (
              <>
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
              </>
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

  // Render profile picture using UserAvatar component
  const hasActiveNotifications = (notificationCount ?? 0) > 0;

  const renderProfilePicture = () => {
    return (
      <View
        style={{
          width: TOPBAR_MEASUREMENTS.profileSize + 16,
          height: TOPBAR_MEASUREMENTS.profileSize + 16,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <LinearGradient
          colors={
            hasActiveNotifications
              ? ['rgba(244,78,103,0.65)', 'rgba(250,178,102,0.45)']
              : ['rgba(91,141,239,0.35)', 'rgba(123,156,246,0.25)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: TOPBAR_MEASUREMENTS.profileSize + 16,
            height: TOPBAR_MEASUREMENTS.profileSize + 16,
            borderRadius: (TOPBAR_MEASUREMENTS.profileSize + 16) / 2,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: isDark ? 0.85 : 1,
          }}
        >
          <View
            style={{
              width: TOPBAR_MEASUREMENTS.profileSize + 8,
              height: TOPBAR_MEASUREMENTS.profileSize + 8,
              borderRadius: (TOPBAR_MEASUREMENTS.profileSize + 8) / 2,
              backgroundColor: isDark ? 'rgba(14,19,29,0.68)' : 'rgba(255,255,255,0.68)',
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(23,32,51,0.08)',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: hasActiveNotifications ? 'rgba(244,78,103,0.55)' : 'rgba(91,141,239,0.45)',
              shadowOpacity: isDark ? 0.35 : 0.45,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
            }}
          >
            <UserAvatar
              user={stableAuthUser}
              size={TOPBAR_MEASUREMENTS.profileSize}
              showBorder={true}
              borderWidth={hasActiveNotifications ? 3 : 2}
              borderColor={hasActiveNotifications ? '#F44E67' : navTop.profileBorder}
            />
          </View>
        </LinearGradient>
      </View>
    );
  };

  // ✅ STANDARDIZED: Clean, minimal header for screen variant (like Finance Builder)
  const isScreenVariant = variant === 'screen';
  const isMinimalHeader = isScreenVariant || isModal;
  
  const ExpandedTopBarContent = (
    <View 
      style={{ 
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: isMinimalHeader ? 0 : 0,
        paddingBottom: 0,
        paddingTop: 0,
        minHeight: variant === 'modal' ? 48 : (variant === 'home' ? 56 : (isScreenVariant ? 48 : 48)),
        backgroundColor: 'transparent',
        borderBottomWidth: isMinimalHeader ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: borderColor
      }}
    >
      {/* Left Section */}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {showBackFinal && (
          <Pressable
            onPress={() => {
              if (onBackPress) {
                onBackPress();
              } else if (variant === 'modal' && onLeftPress) {
                onLeftPress();
              } else {
                (navigation as unknown as { goBack: () => void }).goBack();
              }
            }}
            style={{
              width: isMinimalHeader ? 40 : TOPBAR_MEASUREMENTS.buttonSize,
              height: isMinimalHeader ? 40 : TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: isMinimalHeader ? 20 : TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: isMinimalHeader ? 12 : TOPBAR_MEASUREMENTS.buttonMarginRight,
              backgroundColor: isMinimalHeader ? 'transparent' : buttonBackground
            }}
          >
            <AppIcon 
              name={isModal ? ('close' as any) : ('arrow-back' as any)} 
              size={isMinimalHeader ? 24 : TOPBAR_MEASUREMENTS.buttonIconSize} 
              color={isMinimalHeader ? colors.textSecondary : iconPrimaryColor} 
            />
          </Pressable>
        )}
        {!showBackFinal && leftIcon && (
          <Pressable
            onPress={onLeftPress}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: TOPBAR_MEASUREMENTS.buttonMarginRight,
              backgroundColor: buttonBackground
            }}
            accessibilityRole="button"
          >
            <AppIcon name={leftIcon as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
          </Pressable>
        )}
        
        {showProfileFinal && (
          <Pressable
            onPress={handleProfilePress}
            style={{
              marginRight: 12,
              borderRadius: (TOPBAR_MEASUREMENTS.profileSize + 16) / 2,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {renderProfilePicture()}
          </Pressable>
        )}
      </View>

      {/* Center Content */}
      <View style={{ flex: 1, justifyContent: 'center' }}>
        {renderContent()}
      </View>

      {/* Right Section */}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {showNotificationsFinal && (
          <Pressable
            onPress={handleNotificationsPress}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
              backgroundColor: buttonBackgroundActive,
              borderWidth: 1,
              borderColor: buttonBackgroundActive,
              position: 'relative'
            }}
          >
            <AppIcon name={'notifications-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
            {/* Notification badge - show only when count is provided */}
            {(typeof notificationCount === 'number' && notificationCount > 0) && (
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
            )}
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
                  backgroundColor: buttonBackground
                }}
              >
                <AppIcon name={'chatbubble-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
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
                  backgroundColor: buttonBackground
                }}
              >
                <AppIcon name={'storefront-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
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
                  backgroundColor: buttonBackground
                }}
              >
                <AppIcon name={'add-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
              </Pressable>
            )}
            {showNotificationBadge && notificationCount > 0 && (
              <Pressable
                onPress={handleNotificationsPress}
                style={{
                  width: TOPBAR_MEASUREMENTS.buttonSize,
                  height: TOPBAR_MEASUREMENTS.buttonSize,
                  borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
                  backgroundColor: buttonBackground,
                  position: 'relative'
                }}
              >
                <AppIcon name={'notifications-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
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
                  backgroundColor: buttonBackground
                }}
              >
                <AppIcon name={'analytics-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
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
                  backgroundColor: buttonBackground
                }}
              >
                <AppIcon name={'list-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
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
                  backgroundColor: buttonBackground
                }}
              >
                <AppIcon name={'wallet-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
              </Pressable>
            )}
          </>
        )}
        
        {/* Only show secondary right icon if explicitly provided and not a dev search button */}
        {secondaryRightIcon && onSecondaryRightPress && secondaryRightIcon !== 'search' && (
          <Pressable
            onPress={onSecondaryRightPress}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: TOPBAR_MEASUREMENTS.buttonMarginRightSmall,
              backgroundColor: buttonBackground
            }}
          >
            <AppIcon 
              name={secondaryRightIcon as any} 
              size={TOPBAR_MEASUREMENTS.buttonIconSize} 
              color={iconPrimaryColor}
            />
          </Pressable>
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
              backgroundColor: buttonBackground,
              // ✅ Enhanced styling for mode switcher
              ...(rightIcon === 'swap-horizontal' && {
                backgroundColor: buttonBackgroundActive,
                borderWidth: 2,
                borderColor: buttonBackgroundActive,
                shadowColor: buttonBackgroundActive,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.4,
                shadowRadius: 4,
                elevation: 4,
              })
            }}
          >
            <AppIcon 
              name={rightIcon as any} 
              size={TOPBAR_MEASUREMENTS.buttonIconSize} 
              color={iconPrimaryColor}
              style={{
                // ✅ Add slight rotation for swap-horizontal to make it more dynamic
                ...(rightIcon === 'swap-horizontal' && {
                  transform: [{ rotate: '90deg' }]
                })
              }}
            />
          </Pressable>
        )}
        
        {showSettingsFinal && (
          <Pressable
            onPress={handleSettingsPress}
            style={{
              width: TOPBAR_MEASUREMENTS.buttonSize,
              height: TOPBAR_MEASUREMENTS.buttonSize,
              borderRadius: TOPBAR_MEASUREMENTS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: buttonBackground
            }}
          >
            <AppIcon name={'settings-outline' as any} size={TOPBAR_MEASUREMENTS.buttonIconSize} color={iconPrimaryColor} />
          </Pressable>
        )}
      </View>
    </View>
  );

  // Quick Settings styling moved to QuickSettingsPanel component

  const leftCollapsedIcon = collapsedActionItems.find((action) => action.key === 'notifications');
  const rightCollapsedIcon = collapsedActionItems.find((action) => action.key === 'settings');

  const gradientContent = (
    <View style={{ position: 'relative', zIndex: 100 }}>
      <AnimatedLinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          {
            paddingTop: basePaddingTop,
            paddingBottom: basePaddingBottom,
            paddingHorizontal: TOPBAR_MEASUREMENTS.paddingHorizontal,
            minHeight: insets.top + 44,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            overflow: 'hidden',
          },
          containerAnimatedStyle,
        ]}
      >
      {navTop.overlay && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: navTop.overlay },
            overlayAnimatedStyle,
          ]}
        />
      )}


      {!expandedHidden && (
        <Animated.View
          style={expandedAnimatedStyle}
        >
          {ExpandedTopBarContent}
        </Animated.View>
      )}

      {collapsedVisible && (
        <Animated.View
          style={[
            collapsedAnimatedStyle,
            {
              width: '100%',
              paddingHorizontal: TOPBAR_MEASUREMENTS.paddingHorizontal + 2,
              paddingTop: 14,
              paddingBottom: 4,
            },
          ]}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {leftCollapsedIcon && (
                <CollapsedActionButton
                  icon={leftCollapsedIcon.icon}
                  onPress={leftCollapsedIcon.onPress}
                  color={leftCollapsedIcon.destructive ? '#EF4444' : iconPrimaryColor}
                />
              )}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {rightCollapsedIcon && (
                <CollapsedActionButton
                  icon={rightCollapsedIcon.icon}
                  onPress={rightCollapsedIcon.onPress}
                  color={rightCollapsedIcon.destructive ? '#EF4444' : iconPrimaryColor}
                />
              )}
            </View>
          </View>
        </Animated.View>
      )}

      {showProgress && (
        <View
          style={{
            height: 12,
            borderRadius: 6,
            overflow: 'hidden',
            marginTop: 12,
            backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(23,32,51,0.08)',
          }}
        >
          <View
            style={{
              height: '100%',
              borderRadius: 6,
              backgroundColor: iconPrimaryColor,
              width: `${Math.max(0, Math.min(1, progress)) * 100}%`,
            }}
          />
        </View>
      )}
      </AnimatedLinearGradient>
    </View>
  );

  // For transparent variant (detail screens with image backgrounds)
  if (transparent) {
    const Wrapper = blurBackground ? BlurView : View;
    const wrapperProps = blurBackground ? { intensity: 80, tint: navTop.blurTint } : {};

    return (
      <Wrapper
        {...wrapperProps}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          paddingTop: insets.top,
          paddingHorizontal: 16,
          paddingBottom: 12,
          backgroundColor: blurBackground ? undefined : (navTop.overlay || 'rgba(0,0,0,0.3)'),
        }}
      >
        {ExpandedTopBarContent}
      </Wrapper>
    );
  }

  if (useGradient) {
    return gradientContent;
  }

  return (
    <View style={{ position: 'relative', zIndex: 100 }}>
      <Animated.View
        style={[
          {
            backgroundColor: gradientColors[0] || colors.surface,
            paddingTop: basePaddingTop,
            paddingBottom: basePaddingBottom,
            paddingHorizontal: TOPBAR_MEASUREMENTS.paddingHorizontal,
            minHeight: insets.top + 44,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            overflow: 'hidden',
          },
          containerAnimatedStyle,
        ]}
      >
      {navTop.overlay && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: navTop.overlay }, overlayAnimatedStyle]}
        />
      )}
      {!expandedHidden && (
        <Animated.View
          style={[
            {
              borderBottomWidth: variant === 'modal' ? 0 : StyleSheet.hairlineWidth,
              borderBottomColor: borderColor,
              paddingBottom: 4,
            },
            expandedAnimatedStyle,
          ]}
        >
          {ExpandedTopBarContent}
        </Animated.View>
      )}
      {collapsedVisible && (
        <Animated.View
          style={[
            collapsedAnimatedStyle,
            {
              width: '100%',
              paddingHorizontal: TOPBAR_MEASUREMENTS.paddingHorizontal + 2,
              paddingTop: 6,
            },
          ]}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {leftCollapsedIcon && (
                <CollapsedActionButton
                  icon={leftCollapsedIcon.icon}
                  onPress={leftCollapsedIcon.onPress}
                  color={leftCollapsedIcon.destructive ? '#EF4444' : iconPrimaryColor}
                />
              )}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {rightCollapsedIcon && (
                <CollapsedActionButton
                  icon={rightCollapsedIcon.icon}
                  onPress={rightCollapsedIcon.onPress}
                  color={rightCollapsedIcon.destructive ? '#EF4444' : iconPrimaryColor}
                />
              )}
            </View>
          </View>
        </Animated.View>
      )}
      {showProgress && (
        <View
          style={{
            height: 12,
            borderRadius: 6,
            overflow: 'hidden',
            marginTop: 12,
            backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(23,32,51,0.08)',
          }}
        >
          <View
            style={{
              height: '100%',
              borderRadius: 6,
              backgroundColor: iconPrimaryColor,
              width: `${Math.max(0, Math.min(1, progress)) * 100}%`,
            }}
          />
        </View>
      )}
      </Animated.View>
    </View>
  );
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