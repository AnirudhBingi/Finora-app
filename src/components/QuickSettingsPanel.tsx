import React from 'react';
import { View, Text, Pressable, StyleSheet, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Animated, { 
  useAnimatedStyle, 
  withTiming, 
  interpolate, 
  Extrapolation, 
  useSharedValue, 
  Easing,
  useAnimatedReaction,
  runOnJS,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useNavigationChromeStore } from '../state/useNavigationChromeStore';
import { useNotificationStore } from '../state/useNotificationStore';

interface QuickSettingsPanelProps {
  routeName: string;
}

export function QuickSettingsPanel({ routeName }: QuickSettingsPanelProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { colors, isDark, setTheme } = useTheme();
  const { 
    settings: notificationSettings, 
    updateSettings: updateNotificationSettings 
  } = useNotificationStore();
  
  const chromeState = useNavigationChromeStore((state) => state.routes[routeName]);
  const setQuickSettingsVisible = useNavigationChromeStore((state) => state.setQuickSettingsVisible);
  
  const quickSettingsVisible = chromeState?.quickSettingsVisible ?? false;
  const quickSettingsProgress = useSharedValue(quickSettingsVisible ? 1 : 0);
  const [quickSettingsMounted, setQuickSettingsMounted] = React.useState(quickSettingsVisible);

  React.useEffect(() => {
    quickSettingsProgress.value = withTiming(quickSettingsVisible ? 1 : 0, {
      duration: 250,
      easing: Easing.out(Easing.quad),
    });
  }, [quickSettingsVisible, quickSettingsProgress]);

  useAnimatedReaction(
    () => quickSettingsProgress.value > 0.05,
    (visible) => {
      runOnJS(setQuickSettingsMounted)(visible);
    },
    []
  );

  const handleClose = React.useCallback(() => {
    setQuickSettingsVisible(routeName, false);
  }, [routeName, setQuickSettingsVisible]);

  const handleThemeToggle = React.useCallback(
    (value: boolean) => {
      setTheme(value ? 'dark' : 'light');
    },
    [setTheme]
  );

  const handleNotificationsPress = React.useCallback(() => {
    (navigation as any).navigate('NotificationCenter');
    handleClose();
  }, [navigation, handleClose]);

  const handleSettingsPress = React.useCallback(() => {
    (navigation as any).navigate('Settings');
    handleClose();
  }, [navigation, handleClose]);

  const quickSettingsAnimatedStyle = useAnimatedStyle(() => ({
    opacity: quickSettingsProgress.value,
    transform: [
      {
        translateY: interpolate(quickSettingsProgress.value, [0, 1], [-20, 0], Extrapolation.CLAMP),
      },
      {
        scale: interpolate(quickSettingsProgress.value, [0, 1], [0.95, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: quickSettingsProgress.value * 0.3,
    pointerEvents: quickSettingsProgress.value > 0.5 ? 'auto' : 'none',
  }));

  if (!quickSettingsMounted) {
    return null;
  }

  const iconPrimaryColor = colors.nav?.topBar?.icon || (isDark ? '#FFFFFF' : '#0F172A');
  const borderColor = colors.nav?.topBar?.border || (isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.08)');
  const quickSettingsBackground = isDark ? 'rgba(14,19,29,0.98)' : 'rgba(255,255,255,0.98)';
  const quickSettingsBorder = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.08)';

  return (
    <>
      {/* Backdrop */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: isDark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.3)',
            zIndex: 9998,
          },
          backdropAnimatedStyle,
        ]}
        pointerEvents="box-none"
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
        />
      </Animated.View>

      {/* Quick Settings Panel */}
      <Animated.View
        pointerEvents="box-none"
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 9999,
            alignItems: 'center',
            paddingTop: insets.top,
          },
        ]}
      >
        <Animated.View
          style={[
            {
              marginTop: 80,
              marginHorizontal: 16,
              borderRadius: 20,
              padding: 20,
              backgroundColor: quickSettingsBackground,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: quickSettingsBorder,
              shadowColor: isDark ? 'rgba(0,0,0,0.6)' : 'rgba(15,23,42,0.25)',
              shadowOpacity: 1,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 16 },
              elevation: 24,
              minWidth: 300,
              maxWidth: 420,
              width: '90%',
            },
            quickSettingsAnimatedStyle,
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: iconPrimaryColor }}>
              Quick Settings
            </Text>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                handleClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="Close quick settings panel"
              style={{ padding: 8, borderRadius: 20, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }}
            >
              <Ionicons name="close" size={20} color={iconPrimaryColor} />
            </Pressable>
          </View>

          {/* Dark Mode Toggle */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, paddingVertical: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name="moon-outline" size={20} color={iconPrimaryColor} />
              <Text style={{ fontSize: 15, fontWeight: '600', color: iconPrimaryColor }}>
                Dark mode
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={handleThemeToggle}
              thumbColor={isDark ? '#F5F5F5' : '#FFFFFF'}
              trackColor={{
                true: 'rgba(159,167,255,0.6)',
                false: 'rgba(23,32,51,0.25)',
              }}
            />
          </View>

          {/* Notifications Toggle */}
          {notificationSettings && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, paddingVertical: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Ionicons name="notifications-outline" size={20} color={iconPrimaryColor} />
                <Text style={{ fontSize: 15, fontWeight: '600', color: iconPrimaryColor }}>
                  Notifications
                </Text>
              </View>
              <Switch
                value={notificationSettings.enabled ?? true}
                onValueChange={(value) => {
                  Haptics.selectionAsync().catch(() => undefined);
                  updateNotificationSettings({ enabled: value });
                }}
                thumbColor={notificationSettings.enabled !== false ? '#F5F5F5' : '#FFFFFF'}
                trackColor={{
                  true: 'rgba(159,167,255,0.6)',
                  false: 'rgba(23,32,51,0.25)',
                }}
              />
            </View>
          )}

          {/* Divider */}
          <View style={{ 
            height: StyleSheet.hairlineWidth, 
            backgroundColor: borderColor, 
            marginVertical: 12,
            opacity: 0.4 
          }} />

          {/* Quick Actions */}
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              handleNotificationsPress();
            }}
            accessibilityRole="button"
            accessibilityLabel="Open notifications"
            style={{ 
              flexDirection: 'row', 
              alignItems: 'center', 
              gap: 12, 
              paddingVertical: 12,
              paddingHorizontal: 4,
              borderRadius: 12,
              backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
            }}
          >
            <Ionicons name="notifications-outline" size={20} color={iconPrimaryColor} />
            <Text style={{ fontSize: 15, fontWeight: '600', color: iconPrimaryColor, flex: 1 }}>
              Notifications Center
            </Text>
            <Ionicons name="chevron-forward" size={18} color={iconPrimaryColor} style={{ opacity: 0.5 }} />
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              handleSettingsPress();
            }}
            accessibilityRole="button"
            accessibilityLabel="Open full settings"
            style={{ 
              flexDirection: 'row', 
              alignItems: 'center', 
              gap: 12, 
              paddingVertical: 12,
              paddingHorizontal: 4,
              borderRadius: 12,
              backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
              marginTop: 8,
            }}
          >
            <Ionicons name="settings-outline" size={20} color={iconPrimaryColor} />
            <Text style={{ fontSize: 15, fontWeight: '600', color: iconPrimaryColor, flex: 1 }}>
              Full Settings
            </Text>
            <Ionicons name="chevron-forward" size={18} color={iconPrimaryColor} style={{ opacity: 0.5 }} />
          </Pressable>
        </Animated.View>
      </Animated.View>
    </>
  );
}

