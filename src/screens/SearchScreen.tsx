import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SearchScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { communityMembers, communityPosts, roomListings, marketplaceItems } = useUserStore();
  const [q, setQ] = useState('');
  const insets = useSafeAreaInsets();

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [] as { type: string; id: string; title: string; payload: any }[];
    const members = communityMembers
      .filter(m => m.userName?.toLowerCase().includes(query))
      .map(m => ({ type: 'member', id: m.id, title: m.userName, payload: m }));
    const posts = communityPosts
      .filter(p => (p.title || '').toLowerCase().includes(query) || (p.content || '').toLowerCase().includes(query))
      .map(p => ({ type: 'post', id: p.id, title: p.title || p.content.slice(0, 40), payload: p }));
    const rooms = roomListings
      .filter(r => (r.title || '').toLowerCase().includes(query))
      .map(r => ({ type: 'room', id: r.id, title: r.title, payload: r }));
    const items = marketplaceItems
      .filter(it => (it.title || '').toLowerCase().includes(query))
      .map(it => ({ type: 'marketplace', id: it.id, title: it.title, payload: it }));
    return [...members, ...posts, ...rooms, ...items].slice(0, 50);
  }, [q, communityMembers, communityPosts, roomListings, marketplaceItems]);

  function handlePress(item: { type: string; payload: any }) {
    if (item.type === 'member') return navigation.navigate('UserProfile' as any, { userId: item.payload.userId });
    if (item.type === 'post') return navigation.navigate('Community' as any);
    if (item.type === 'room') return navigation.navigate('ListingDetail' as any, { itemType: 'room', item: item.payload });
    if (item.type === 'marketplace') return navigation.navigate('ListingDetail' as any, { itemType: 'marketplace', item: item.payload });
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <TopBar
        variant="screen"
        title="Search"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />
      <View style={[styles.searchBar, { backgroundColor: colors.input, borderColor: colors.border }]}> 
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search members, posts, rooms, items"
          placeholderTextColor={colors.placeholder}
          style={[styles.input, { color: colors.textPrimary }]}
          autoFocus
        />
      </View>
      <FlatList
        data={results}
        keyExtractor={(it) => `${it.type}-${it.id}`}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => handlePress(item)} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}> 
            <Text style={[styles.rowText, { color: colors.textPrimary }]}>{item.title}</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{item.type}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={{ color: colors.textSecondary, padding: 16 }}>Type to search…</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBar: { flexDirection: 'row', alignItems: 'center', margin: 12, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  input: { flex: 1, paddingVertical: 10, paddingHorizontal: 8 },
  row: { marginHorizontal: 12, marginBottom: 8, padding: 12, borderRadius: 12, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between' },
  rowText: { fontSize: 14, fontWeight: '600' }
});


