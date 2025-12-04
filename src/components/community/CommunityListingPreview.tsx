import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface CommunityListingPreviewProps {
  listingId: string;
  listingType: 'marketplace' | 'room' | 'roommate' | 'event';
  listingTitle: string;
  listingPrice?: number;
  listingImage?: string;
}

/**
 * Preview card showing the listing context in community chats
 */
export default function CommunityListingPreview({
  listingId,
  listingType,
  listingTitle,
  listingPrice,
  listingImage,
}: CommunityListingPreviewProps) {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NavigationProp>();

  const getIcon = () => {
    switch (listingType) {
      case 'marketplace':
        return 'bag-outline';
      case 'room':
        return 'home-outline';
      case 'roommate':
        return 'people-outline';
      case 'event':
        return 'calendar-outline';
      default:
        return 'document-outline';
    }
  };

  const getTypeLabel = () => {
    switch (listingType) {
      case 'marketplace':
        return 'Marketplace Item';
      case 'room':
        return 'Room Listing';
      case 'roommate':
        return 'Roommate Search';
      case 'event':
        return 'Community Event';
      default:
        return 'Listing';
    }
  };

  const handlePress = () => {
    navigation.navigate('UnifiedCommunityDetail', {
      contentId: listingId,
      contentType: listingType as any,
    });
  };

  return (
    <Pressable
      onPress={handlePress}
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
          borderColor: isDark ? '#374151' : '#E5E7EB',
        },
      ]}
    >
      <View style={styles.content}>
        {/* Icon or Image */}
        {listingImage ? (
          <Image source={{ uri: listingImage }} style={styles.image} />
        ) : (
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: isDark ? '#374151' : '#E5E7EB' },
            ]}
          >
            <Ionicons name={getIcon()} size={24} color={colors.primary} />
          </View>
        )}

        {/* Listing Info */}
        <View style={styles.info}>
          <Text
            style={[styles.typeLabel, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {getTypeLabel()}
          </Text>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={2}
          >
            {listingTitle}
          </Text>
          {listingPrice !== undefined && (
            <Text style={[styles.price, { color: colors.primary }]}>
              ${listingPrice.toFixed(2)}
            </Text>
          )}
        </View>

        {/* Arrow Icon */}
        <Ionicons
          name="chevron-forward"
          size={20}
          color={colors.textTertiary}
          style={styles.arrow}
        />
      </View>

      {/* "About this listing" label */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textTertiary }]}>
          💬 Chatting about this listing • Tap to view details
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  typeLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
  },
  arrow: {
    marginLeft: 8,
  },
  footer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  footerText: {
    fontSize: 11,
    textAlign: 'center',
  },
});

