import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ScreenTopBar } from '../components/TopBar';

export default function HelpCenterScreen() {
  const { colors } = useTheme();
  const faqs = [
    { q: 'How to split an expense?', a: 'Go to Split, tap + and enter the details. Select members and save.' },
    { q: 'How to create a chore?', a: 'Go to Chores, tap +, set due date and assign members.' },
    { q: 'How to post in Community?', a: 'Community → + Create Post. Choose a type, add content and photos, and post.' },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTopBar title="Help Center" subtitle="FAQs and guides" />
      <ScrollView style={{ padding: 16 }}>
        {faqs.map((item, idx) => (
          <View key={idx} style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 8 }}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{item.q}</Text>
            <Text style={{ color: colors.textSecondary, marginTop: 6 }}>{item.a}</Text>
          </View>
        ))}
        <Pressable onPress={() => {}} style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginTop: 12 }}>
          <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>Contact Support</Text>
          <Text style={{ color: colors.textSecondary, marginTop: 6 }}>Email: support@billchop.com</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}


