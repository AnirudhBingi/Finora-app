import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Image, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { communityService } from '../services/facade/communityService';
import { CommunityPost, MarketplaceItem, RoomListing } from '../types';
import Animated, { FadeInRight, FadeInUp } from 'react-native-reanimated';

interface OtherListingsSectionProps {
  userId: string;
  userName: string;
  currentListingId: string;
  listingType: 'post' | 'marketplace' | 'room';
  maxItems?: number;
}

export default function OtherListingsSection({
  userId,
  userName,
  currentListingId,
  listingType,
  maxItems = 5
}: OtherListingsSectionProps) {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const [listings, setListings] = useState<Array<CommunityPost | MarketplaceItem | RoomListing>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOtherListings();
  }, [userId, listingType]);

  const loadOtherListings = async () => {
    try {
      setLoading(true);
      const services = communityService;
      let items: Array<CommunityPost | MarketplaceItem | RoomListing> = [];

      console.log(`Loading other ${listingType} listings for user ${userId}`);

      if (listingType === 'post') {
        const result = await services.posts.getPosts({ pageSize: maxItems + 1 });
        const posts = result.posts ?? [];
        items = posts.filter((post) => post.id !== currentListingId && post.userId === userId).slice(0, maxItems);
      } else if (listingType === 'marketplace') {
        const result = await services.marketplace.getMarketplaceItems({ pageSize: maxItems + 1 });
        const marketplaceItems = result.items ?? [];
        items = marketplaceItems.filter((item) => item.id !== currentListingId && item.userId === userId).slice(0, maxItems);
      } else if (listingType === 'room') {
        const result = await services.rooms.getRoomListings({ pageSize: maxItems + 1 });
        const rooms = result.listings ?? [];
        items = rooms.filter((room) => room.id !== currentListingId && room.userId === userId).slice(0, maxItems);
      }

      setListings(items);
    } catch (error) {
      console.error(`Error loading other ${listingType} listings for user ${userId}:`, error);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleListingPress = (item: CommunityPost | MarketplaceItem | RoomListing) => {
    try {
      if (listingType === 'post') {
        (navigation as any).navigate('UnifiedCommunityDetail', { contentId: item.id, contentType: 'post' });
      } else if (listingType === 'marketplace') {
        (navigation as any).navigate('UnifiedCommunityDetail', { contentId: item.id, contentType: 'marketplace' });
      } else if (listingType === 'room') {
        (navigation as any).navigate('UnifiedCommunityDetail', { contentId: item.id, contentType: 'room' });
      }
    } catch (error) {
      console.error('Navigation error:', error);
    }
  };

  const handleViewAll = () => {
    try {
      (navigation as any).navigate('UserProfile', { userId });
    } catch (error) {
      console.error('Navigation error:', error);
    }
  };

  if (loading) {
    return (
      <View style={{ 
        marginHorizontal: 16, 
        marginVertical: 16,
        padding: 20,
        backgroundColor: colors.surface,
        borderRadius: 16,
        alignItems: 'center'
      }}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={{ 
          marginTop: 8, 
          fontSize: 12, 
          color: colors.textSecondary 
        }}>
          Loading other listings...
        </Text>
      </View>
    );
  }

  if (listings.length === 0) {
    return null; // Don't show section if no other listings
  }

  const getListingImage = (item: CommunityPost | MarketplaceItem | RoomListing) => {
    if ('photos' in item && Array.isArray(item.photos) && item.photos.length > 0) {
      return item.photos[0];
    }
    if ('images' in item && Array.isArray(item.images) && item.images.length > 0) {
      return item.images[0];
    }
    return null;
  };

  const getListingPrice = (item: CommunityPost | MarketplaceItem | RoomListing) => {
    if ('price' in item && typeof item.price === 'number') return `$${item.price}`;
    if ('rent' in item && typeof item.rent === 'number') return `$${item.rent}/mo`;
    return null;
  };

  return (
    <Animated.View entering={FadeInUp.delay(200)}>
      <View style={{ marginBottom: 16 }}>
        {/* Section Header */}
        <View style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          marginHorizontal: 16,
          marginBottom: 12
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="grid-outline" size={18} color={colors.primary} />
            <Text style={{
              fontSize: 16,
              fontWeight: '700',
              color: colors.textPrimary,
            }}>
              Other Listings by {userName}
            </Text>
          </View>
          
          <Pressable onPress={handleViewAll}>
            <Text style={{
              fontSize: 13,
              fontWeight: '600',
              color: colors.primary
            }}>
              View All
            </Text>
          </Pressable>
        </View>

        {/* Horizontal Scroll of Listings */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {listings.map((item, index) => {
            const image = getListingImage(item);
            const price = getListingPrice(item);

            return (
              <Animated.View 
                key={item.id} 
                entering={FadeInRight.delay(index * 100)}
              >
                <Pressable
                  onPress={() => handleListingPress(item)}
                  style={({ pressed }) => ({
                    width: 160,
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1
                  })}
                >
                  {/* Image */}
                  {image ? (
                    <Image 
                      source={{ uri: image }} 
                      style={{ 
                        width: '100%', 
                        height: 120,
                        backgroundColor: colors.surfaceVariant
                      }} 
                    />
                  ) : (
                    <View style={{
                      width: '100%',
                      height: 120,
                      backgroundColor: colors.surfaceVariant,
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Ionicons 
                        name={
                          listingType === 'marketplace' ? 'bag-outline' : 
                          listingType === 'room' ? 'home-outline' : 
                          'document-text-outline'
                        } 
                        size={32} 
                        color={colors.textTertiary} 
                      />
                    </View>
                  )}

                  {/* Content */}
                  <View style={{ padding: 12 }}>
                    {/* Title */}
                    <Text 
                      numberOfLines={2} 
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: colors.textPrimary,
                        marginBottom: 6,
                        lineHeight: 18
                      }}
                    >
                      {item.title}
                    </Text>

                    {/* Price */}
                    {price && (
                      <Text style={{
                        fontSize: 15,
                        fontWeight: '700',
                        color: colors.primary,
                        marginBottom: 4
                      }}>
                        {price}
                      </Text>
                    )}

                    {/* Status Badge */}
                    <View style={{
                      backgroundColor: item.status === 'active' ? colors.success + '20' : colors.textTertiary + '20',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                      alignSelf: 'flex-start'
                    }}>
                      <Text style={{
                        fontSize: 10,
                        fontWeight: '600',
                        color: item.status === 'active' ? colors.success : colors.textTertiary,
                        textTransform: 'capitalize'
                      }}>
                        {item.status || 'Active'}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
        </ScrollView>

        {/* View All Profile Link */}
        <Pressable 
          onPress={handleViewAll}
          style={{
            marginHorizontal: 16,
            marginTop: 12,
            padding: 12,
            backgroundColor: colors.surfaceVariant,
            borderRadius: 10,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            borderWidth: 1,
            borderColor: colors.border
          }}
        >
          <Text style={{
            fontSize: 13,
            fontWeight: '600',
            color: colors.primary
          }}>
            View {userName}'s Full Profile
          </Text>
          <Ionicons name="arrow-forward" size={14} color={colors.primary} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

