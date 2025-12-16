import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useCommunityRoomsStore } from '../state/stores/useCommunityRoomsStore';
import { useCommunityMarketplaceStore } from '../state/stores/useCommunityMarketplaceStore';
import TopBar from '../components/TopBar';
import { OptimizedFlatList } from '../components/OptimizedFlatList';

export default function MyListingsScreen() {
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const roomListings = useCommunityRoomsStore((state) => state.roomListings);
  const marketplaceItems = useCommunityMarketplaceStore((state) => state.items);
  const insets = useSafeAreaInsets();
  const mineRooms = roomListings.filter(l => l.userId === currentUser?.id);
  const mineItems = marketplaceItems.filter(i => i.userId === currentUser?.id);
  const data = [
    ...mineRooms.map(r => ({ type: 'room', id: r.id, title: r.title, subtitle: `$${r.rent}/mo` })),
    ...mineItems.map(i => ({ type: 'marketplace', id: i.id, title: i.title, subtitle: `$${i.price}` }))
  ];
  const bottomPadding = Math.max((insets?.bottom || 0) + 120, 160);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="My Listings"
      />
      <OptimizedFlatList
        data={data}
        keyExtractor={(it) => `${it.type}-${it.id}`}
        renderItem={({ item }) => (
          <TouchableOpacity style={{ marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{item.title}</Text>
            <Text style={{ color: colors.textSecondary }}>{item.subtitle}</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: bottomPadding,
        }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 80 }}>
            <Text style={{ color: colors.textSecondary }}>No listings yet</Text>
          </View>
        }
      />
    </View>
  );
}


