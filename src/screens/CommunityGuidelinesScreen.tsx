import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ScreenTopBar } from '../components/TopBar';

export default function CommunityGuidelinesScreen() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTopBar title="Community Guidelines" subtitle="Keep BillChop safe and helpful" />
      <ScrollView style={{ padding: 16 }}>
        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Be respectful</Text>
        <Text style={{ color: colors.textSecondary, lineHeight: 20 }}>
          Treat others with respect. No harassment, scams, or inappropriate content.
        </Text>
      </ScrollView>
    </View>
  );
}


