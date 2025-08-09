import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ScreenTopBar } from '../components/TopBar';

export default function TermsScreen() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTopBar title="Terms of Service" subtitle="Your agreement with BillChop" />
      <ScrollView style={{ padding: 16 }}>
        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Terms</Text>
        <Text style={{ color: colors.textSecondary, lineHeight: 20 }}>
          By using BillChop, you agree to use the app responsibly and comply with community guidelines.
        </Text>
      </ScrollView>
    </View>
  );
}


