import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import TopBar from '../components/TopBar';
import { useRideLoggerStore } from '../state/useRideLoggerStore';
import { BoldCard } from '../components/UIComponents';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function RiderManagerScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const { friends } = useFriendsStore();
  const { favoriteRiders, addFavoriteRider, removeFavoriteRider } = useRideLoggerStore();
  const insets = useSafeAreaInsets();

  const [search, setSearch] = useState('');

  const filteredFriends = (friends || []).filter(f => f.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Manage Riders"
        subtitle="Favorites, rates & defaults"
      />
      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ 
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120)
        }}
      >
        <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>Add from Friends</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search friends"
            placeholderTextColor={colors.textSecondary}
            style={{ padding: 12, borderRadius: 8, backgroundColor: colors.surfaceVariant, color: colors.textPrimary, marginBottom: 12 }}
          />
          {(filteredFriends.length === 0) ? (
            <View>
              <Text style={{ color: colors.textSecondary, marginBottom: 12 }}>No friends found.</Text>
              <Pressable onPress={() => navigation.navigate('AddFriend')} style={{ padding: 12, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: '600' }}>Add Friend</Text>
              </Pressable>
            </View>
          ) : (
            filteredFriends.map((f) => {
              const isFav = !!favoriteRiders.find(r => r.id === f.id);
              return (
                <View key={f.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{f.name}</Text>
                  {isFav ? (
                    <Pressable onPress={() => removeFavoriteRider(f.id)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: colors.error + '20' }}>
                      <Text style={{ color: colors.error, fontWeight: '600', fontSize: 12 }}>Remove</Text>
                    </Pressable>
                  ) : (
                    <Pressable onPress={() => addFavoriteRider({ id: f.id, name: f.name, rate: 0.5, rateType: 'per_mile', commonDestination: '' } as any)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: colors.primary }}>
                      <Text style={{ color: '#fff', fontWeight: '600', fontSize: 12 }}>Add</Text>
                    </Pressable>
                  )}
                </View>
              );
            })
          )}
        </BoldCard>

        <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>Favorite Riders</Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>{favoriteRiders.length}</Text>
          </View>
          {/* Removed chip row; friends handled above */}
          {favoriteRiders.length === 0 ? (
            <Text style={{ color: colors.textSecondary }}>No riders yet. Add a rider above.</Text>
          ) : (
            favoriteRiders.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600', color: colors.textPrimary }}>{r.name}</Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>{r.rateType === 'fixed' ? `$${r.rate.toFixed(2)} fixed` : `$${r.rate.toFixed(2)}/mile`}</Text>
                  {r.commonDestination ? (
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>📍 {r.commonDestination}</Text>
                  ) : null}
                </View>
                <Pressable onPress={() => removeFavoriteRider(r.id)} style={{ padding: 8, borderRadius: 8, backgroundColor: colors.error + '20' }}>
                  <Ionicons name="trash-outline" size={16} color={colors.error} />
                </Pressable>
              </View>
            ))
          )}
        </BoldCard>
      </ScrollView>
    </View>
  );
}
