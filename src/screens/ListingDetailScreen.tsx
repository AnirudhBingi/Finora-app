import React from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, Share, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface RouteParams {
  itemType: 'marketplace' | 'room';
  item: any;
}

export default function ListingDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { itemType, item } = route.params as RouteParams;

  const photos: string[] = item?.photos || [];

  async function handleShare() {
    try {
      const message = `${item.title}\n${itemType === 'marketplace' ? `$${item.price}` : `$${item.rent}/mo`}\nOpen BillChop to view.`;
      await Share.share({ message });
    } catch (e) {
      Alert.alert('Error', 'Failed to share');
    }
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ padding: 16 }}>
      {/* Header actions */}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 12 }}>
        <TouchableOpacity onPress={handleShare} style={{ marginRight: 12 }}>
          <Ionicons name="share-outline" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => (navigation as any).navigate('UserProfile', { userId: item.userId })}>
          <Ionicons name="person-circle-outline" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Gallery */}
      {photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {photos.map((uri: string, idx: number) => (
            <Image key={`${uri}-${idx}`} source={{ uri }} style={styles.photo} />
          ))}
        </ScrollView>
      )}

      {/* Title & primary info */}
      <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {itemType === 'marketplace' ? `$${item.price.toFixed?.(2) ?? item.price}` : `$${item.rent}/month`}
      </Text>

      {/* Details */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {itemType === 'marketplace' ? (
          <>
            <DetailRow label="Category" value={item.category} />
            <DetailRow label="Condition" value={item.condition} />
            <DetailRow label="Negotiable" value={item.isNegotiable ? 'Yes' : 'No'} />
          </>
        ) : (
          <>
            <DetailRow label="Lease Term" value={item.leaseTerm} />
            <DetailRow label="Room Type" value={item.roomType} />
            <DetailRow label="Available From" value={new Date(item.availableFrom).toDateString?.() || ''} />
          </>
        )}
      </View>

      {/* Actions */}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
        <TouchableOpacity
          onPress={() => (navigation as any).navigate('Chat', { otherUserId: item.userId })}
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.actionText, { color: colors.textInverse }]}>DM Seller</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => (navigation as any).navigate('UserProfile', { userId: item.userId })}
          style={[styles.actionButton, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}
        >
          <Text style={[styles.actionText, { color: colors.textPrimary }]}>View Profile</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
      <Text style={{ color: colors.textSecondary, fontSize: 14 }}>{label}</Text>
      <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  photo: { width: 240, height: 180, borderRadius: 10, marginRight: 10 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 14, marginBottom: 12 },
  card: { padding: 12, borderRadius: 12, borderWidth: 1 },
  actionButton: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  actionText: { fontSize: 16, fontWeight: '600' }
});


