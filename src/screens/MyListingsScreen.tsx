import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';

export default function MyListingsScreen() {
  const { colors } = useTheme();
  const { currentUser, roomListings, marketplaceItems } = useUserStore();
  const mineRooms = roomListings.filter(l => l.userId === currentUser?.id);
  const mineItems = marketplaceItems.filter(i => i.userId === currentUser?.id);
  const data = [
    ...mineRooms.map(r => ({ type: 'room', id: r.id, title: r.title, subtitle: `$${r.rent}/mo` })),
    ...mineItems.map(i => ({ type: 'marketplace', id: i.id, title: i.title, subtitle: `$${i.price}` }))
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="My Listings"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />
      <FlatList
        data={data}
        keyExtractor={(it) => `${it.type}-${it.id}`}
        renderItem={({ item }) => (
          <TouchableOpacity style={{ marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{item.title}</Text>
            <Text style={{ color: colors.textSecondary }}>{item.subtitle}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={{ color: colors.textSecondary, padding: 16 }}>No listings yet</Text>}
      />
    </View>
  );
}


