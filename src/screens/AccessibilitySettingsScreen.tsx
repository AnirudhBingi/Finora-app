import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { ScreenTopBar } from '../components/TopBar';

export default function AccessibilitySettingsScreen() {
  const { colors } = useTheme();
  const { settings, setSettings } = useUserStore();
  const a11y = settings.accessibility || { fontScale: 'medium', reduceMotion: false, highContrast: false, haptics: true };

  function toggle(key: keyof typeof a11y) {
    setSettings({ accessibility: { ...a11y, [key]: !a11y[key] } as any });
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTopBar title="Accessibility" subtitle="Adjust visual and interaction preferences" />
      <View style={{ padding: 16 }}>
        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Display</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          {(['small', 'medium', 'large'] as const).map(size => (
            <Pressable key={size} onPress={() => setSettings({ accessibility: { ...a11y, fontScale: size } })} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: a11y.fontScale === size ? colors.primary : colors.surface }}>
              <Text style={{ color: a11y.fontScale === size ? colors.textInverse : colors.textPrimary, fontWeight: '600' }}>{size}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Interaction</Text>
        {[{ key: 'reduceMotion', label: 'Reduce Motion' }, { key: 'highContrast', label: 'High Contrast' }, { key: 'haptics', label: 'Haptics' }].map(opt => (
          <Pressable key={opt.key} onPress={() => toggle(opt.key as any)} style={{ paddingVertical: 12, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{opt.label}</Text>
            <Text style={{ color: colors.textSecondary }}>{a11y[opt.key as keyof typeof a11y] ? 'On' : 'Off'}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}


