import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ScreenTopBar } from '../components/TopBar';

export default function PrivacyPolicyScreen() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTopBar title="Privacy Policy" subtitle="How we handle your data" />
      <ScrollView style={{ padding: 16 }}>
        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Your Privacy</Text>
        <Text style={{ color: colors.textSecondary, lineHeight: 20 }}>
          We respect your privacy. BillChop uses your data to provide features like expense splitting, chores, and community. You control what is visible via Privacy Settings.
        </Text>
      </ScrollView>
    </View>
  );
}