import React from 'react';
import { View, Text, Pressable, FlatList } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { ScreenTopBar } from '../components/TopBar';

export default function CommunityPreferencesScreen() {
  const { colors } = useTheme();
  const { settings, setSettings, deleteCommunitySearch } = useUserStore();
  const prefs = settings.communityPreferences || { defaultCity: '', defaultTab: 'feed', savedSearches: [] };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTopBar title="Community Preferences" subtitle="Defaults and saved searches" />
      <View style={{ padding: 16 }}>
        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Defaults</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          {(['feed','members','leaderboard','marketplace','rooms'] as const).map(tab => (
            <Pressable key={tab} onPress={() => setSettings({ communityPreferences: { ...prefs, defaultTab: tab } as any })} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: prefs.defaultTab === tab ? colors.primary : colors.surface }}>
              <Text style={{ color: prefs.defaultTab === tab ? colors.textInverse : colors.textPrimary, fontWeight: '600' }}>{tab}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 12 }}>Saved Searches</Text>
        <FlatList
          data={prefs.savedSearches}
          keyExtractor={(s) => s.id}
          renderItem={({ item }) => (
            <View style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{item.name} • {item.tab}</Text>
              <Pressable onPress={() => deleteCommunitySearch(item.id)}>
                <Text style={{ color: colors.error, fontWeight: '600' }}>Delete</Text>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={<Text style={{ color: colors.textSecondary }}>No saved searches</Text>}
        />
      </View>
    </View>
  );
}


