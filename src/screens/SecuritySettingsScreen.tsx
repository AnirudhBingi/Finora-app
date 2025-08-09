import React from 'react';
import { View, Text, Pressable, Alert, FlatList } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ScreenTopBar } from '../components/TopBar';

export default function SecuritySettingsScreen() {
  const { colors } = useTheme();
  const [twoFA, setTwoFA] = React.useState(true);
  const sessions = [{ id: 'this', device: 'This device', lastActive: 'Just now' }, { id: 'other', device: 'Pixel 7', lastActive: '2d ago' }];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTopBar title="Security" subtitle="Protect your account" />
      <View style={{ padding: 16 }}>
        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Two-Factor Authentication</Text>
        <Pressable onPress={() => setTwoFA(v => !v)} style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Enable 2FA</Text>
          <Text style={{ color: colors.textSecondary }}>{twoFA ? 'On' : 'Off'}</Text>
        </Pressable>

        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Active Sessions</Text>
        <FlatList
          data={sessions}
          keyExtractor={(s) => s.id}
          renderItem={({ item }) => (
            <View style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{item.device}</Text>
              <Pressable onPress={() => Alert.alert('Sign out session', `Signed out ${item.device}`)}>
                <Text style={{ color: colors.error, fontWeight: '600' }}>Sign out</Text>
              </Pressable>
            </View>
          )}
        />
      </View>
    </View>
  );
}


