import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Dimensions,
  Pressable,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../../components/TopBar';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../state/useUserStore';
import { RoomListing } from '../../types';
import { UnifiedCommunityService } from '../../services/UnifiedCommunityService';
import { BoldCard, BoldActionButton } from '../../components/UIComponents';
import { handleContactAction, handleShareAction, handleReportAction, createShareContent, getContactInfo } from '../../utils/detailScreenUtils';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { safeFormatDate, formatAvailabilityDate, formatPostDate } from '../../utils/dateUtils';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RoomListingDetailRouteProp = RouteProp<RootStackParamList, 'RoomListingDetail'>;

interface RoomListingDetailScreenProps {
  navigation: NavigationProp;
  route: RoomListingDetailRouteProp;
}

export default function RoomListingDetailScreen({ navigation, route }: RoomListingDetailScreenProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useUserStore();
  const [room, setRoom] = useState<RoomListing | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const { roomId } = route.params;

  useEffect(() => {
    loadRoomDetails();
  }, [roomId]);

  const loadRoomDetails = async () => {
    try {
      setIsLoading(true);
      const communityService = UnifiedCommunityService.getInstance();
      
      // Load room details
      const roomData = await communityService.getRoomListing(roomId);
      setRoom(roomData);
      
      // Check if user has saved/liked this room
      if (currentUser) {
        setIsSaved(roomData?.userSaved || false);
        setIsLiked(roomData?.userLiked || false);
      }
    } catch (error) {
      console.error('Error loading room details:', error);
      Alert.alert('Error', 'Failed to load room details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRoomDetails();
    setRefreshing(false);
  };

  const handleLike = async () => {
    if (!room || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newLikedState = !isLiked;
      
      if (newLikedState) {
        await communityService.likeRoomListing(roomId, currentUser.id);
      } else {
        await communityService.unlikeRoomListing(roomId, currentUser.id);
      }
      
      setIsLiked(newLikedState);
      setRoom(prev => prev ? {
        ...prev,
        likes: prev.likes + (newLikedState ? 1 : -1),
        userLiked: newLikedState
      } : null);
    } catch (error) {
      console.error('Error toggling like:', error);
      Alert.alert('Error', 'Failed to update like status');
    }
  };

  const handleSave = async () => {
    if (!room || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newSavedState = !isSaved;
      
      if (newSavedState) {
        await communityService.saveRoomListing(roomId, currentUser.id);
      } else {
        await communityService.unsaveRoomListing(roomId, currentUser.id);
      }
      
      setIsSaved(newSavedState);
    } catch (error) {
      console.error('Error toggling save:', error);
      Alert.alert('Error', 'Failed to update save status');
    }
  };

  const handleInquiry = async () => {
    if (!room || !currentUser) return;
    
    try {
      const contactInfo = await getContactInfo(room.landlordId);
      if (contactInfo) {
        Alert.alert(
          'Contact Landlord',
          'How would you like to contact the landlord?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Message', onPress: async () => {
              await handleContactAction(contactInfo, currentUser.name || 'Anonymous');
            }},
            { text: 'Call', onPress: async () => {
              await handleContactAction(contactInfo, currentUser.name || 'Anonymous');
            }},
            { text: 'Email', onPress: async () => {
              await handleContactAction(contactInfo, currentUser.name || 'Anonymous');
            }},
            { text: 'Schedule Viewing', onPress: () => {
              // TODO: Implement viewing scheduling with calendar integration
              Alert.alert('Schedule Viewing', 'Viewing scheduling will be implemented with calendar integration');
            }}
          ]
        );
      } else {
        Alert.alert('Error', 'Unable to get landlord contact information');
      }
    } catch (error) {
      console.error('Error handling inquiry:', error);
      Alert.alert('Error', 'Failed to get contact information');
    }
  };

  const handleShare = async () => {
    if (!room) return;
    
    try {
      const shareData = createShareContent(
        'room',
        room.id,
        room.title,
        room.description,
        room.images?.[0]
      );
      await handleShareAction(shareData);
    } catch (error) {
      console.error('Error sharing room:', error);
      Alert.alert('Error', 'Failed to share room listing');
    }
  };

  const handleReport = async () => {
    if (!room || !currentUser) return;
    
    try {
      await handleReportAction(
        room.id,
        'room',
        room.title,
        currentUser.id,
        currentUser.name || 'Anonymous'
      );
    } catch (error) {
      console.error('Error reporting room:', error);
      Alert.alert('Error', 'Failed to report room listing');
    }
  };

  const renderImageGallery = () => {
    if (!room?.images || room.images.length === 0) return null;
    
    return (
      <View style={{ marginVertical: 16 }}>
        <FlatList
          data={room.images}
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          onMomentumScrollEnd={(event) => {
            const index = Math.round(event.nativeEvent.contentOffset.x / width);
            setCurrentImageIndex(index);
          }}
          keyExtractor={(item, index) => `image_${index}`}
          renderItem={({ item: imageUrl }) => (
            <Image
              source={{ uri: imageUrl }}
              style={{
                width: width,
                height: 300,
                resizeMode: 'cover',
              }}
            />
          )}
        />
        
        {/* Image indicators */}
        {room.images.length > 1 && (
          <View style={{
            flexDirection: 'row',
            justifyContent: 'center',
            marginTop: 12,
          }}>
            {room.images.map((_, index) => (
              <View
                key={index}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: index === currentImageIndex ? colors.primary : colors.border,
                  marginHorizontal: 4,
                }}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderAmenities = () => {
    if (!room?.amenities || room.amenities.length === 0) return null;
    
    return (
      <View style={{ marginBottom: 16 }}>
        <Text style={{
          fontSize: 18,
          fontWeight: '600',
          color: colors.textPrimary,
          marginBottom: 12,
        }}>
          Amenities
        </Text>
        
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {room.amenities.map((amenity, index) => (
            <View
              key={index}
              style={{
                backgroundColor: colors.primary + '20',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}
            >
              <Text style={{
                fontSize: 12,
                color: colors.primary,
                fontWeight: '500',
              }}>
                {amenity}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderAvailability = () => {
    if (!room?.availability) return null;
    
    return (
      <View style={{ marginBottom: 16 }}>
        <Text style={{
          fontSize: 18,
          fontWeight: '600',
          color: colors.textPrimary,
          marginBottom: 12,
        }}>
          Availability
        </Text>
        
        <View style={{
          backgroundColor: colors.surface,
          padding: 12,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: colors.border,
        }}>
          <Text style={{
            fontSize: 14,
            color: colors.textPrimary,
          }}>
            Available: {formatAvailabilityDate(room.availableFrom)}
          </Text>
          <Text style={{
            fontSize: 12,
            color: colors.textSecondary,
            marginTop: 4,
          }}>
            {room.availability.flexible ? 'Flexible dates' : 'Fixed dates'}
          </Text>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Text style={{ color: colors.textPrimary }}>Loading room details...</Text>
      </View>
    );
  }

  if (!room) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Ionicons name="home-outline" size={64} color={colors.textSecondary} />
        <Text style={{
          fontSize: 18,
          color: colors.textSecondary,
          marginTop: 16,
        }}>
          Room not found
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Room Details"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />

      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Images */}
        {renderImageGallery()}

        {/* Room Content */}
        <BoldCard color={colors.surface} style={{ margin: 16, marginBottom: 0 }}>
          {/* Landlord Info */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Image
              source={{ uri: room.landlordProfilePicture || 'https://via.placeholder.com/50' }}
              style={{
                width: 50,
                height: 50,
                borderRadius: 25,
                marginRight: 12,
              }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: colors.textPrimary,
              }}>
                {room.landlordName}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
              }}>
                {formatPostDate(room.createdAt)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Ionicons name="star" size={12} color="#F59E0B" />
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginLeft: 4,
                }}>
                  {room.landlordRating?.toFixed(1) || 'New landlord'}
                </Text>
              </View>
            </View>
          </View>

          {/* Room Title */}
          <Text style={{
            fontSize: 24,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 8,
          }}>
            {room.title}
          </Text>

          {/* Price */}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 16 }}>
            <Text style={{
              fontSize: 28,
              fontWeight: '800',
              color: colors.primary,
            }}>
              ${room.price}
            </Text>
            <Text style={{
              fontSize: 16,
              color: colors.textSecondary,
              marginLeft: 4,
            }}>
              /month
            </Text>
            {room.originalPrice && room.originalPrice > room.price && (
              <Text style={{
                fontSize: 16,
                color: colors.textSecondary,
                textDecorationLine: 'line-through',
                marginLeft: 8,
              }}>
                ${room.originalPrice}/month
              </Text>
            )}
          </View>

          {/* Room Description */}
          <Text style={{
            fontSize: 16,
            color: colors.textPrimary,
            lineHeight: 24,
            marginBottom: 16,
          }}>
            {room.description}
          </Text>

          {/* Room Details */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 12,
            }}>
              Room Details
            </Text>
            
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <View style={{
                backgroundColor: colors.primary + '20',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
                <Text style={{
                  fontSize: 12,
                  color: colors.primary,
                  fontWeight: '500',
                }}>
                  {room.roomType}
                </Text>
              </View>
              
              <View style={{
                backgroundColor: colors.success + '20',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
                <Text style={{
                  fontSize: 12,
                  color: colors.success,
                  fontWeight: '500',
                }}>
                  {room.size} sq ft
                </Text>
              </View>
              
              <View style={{
                backgroundColor: colors.warning + '20',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
                <Text style={{
                  fontSize: 12,
                  color: colors.warning,
                  fontWeight: '500',
                }}>
                  {room.bedrooms} bed • {room.bathrooms} bath
                </Text>
              </View>
            </View>
          </View>

          {/* Amenities */}
          {renderAmenities()}

          {/* Availability */}
          {renderAvailability()}

          {/* Location */}
          {room.location && (
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
              <Text style={{
                fontSize: 14,
                color: colors.textSecondary,
                marginLeft: 6,
              }}>
                {room.location.address}, {room.location.city}, {room.location.country}
              </Text>
            </View>
          )}

          {/* Engagement Stats */}
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 16,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              {room.views} views
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              {room.shares} shares
            </Text>
          </View>
        </BoldCard>
      </ScrollView>

      {/* Action Buttons */}
      <View style={{
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingBottom: Math.max(insets.bottom, 12),
      }}>
        {/* Action Buttons with Better Visual Design */}
        <View style={{ 
          flexDirection: 'row', 
          gap: 8,
          marginBottom: 16,
          paddingHorizontal: 4
        }}>
          {/* Like Button */}
          <Pressable
            onPress={handleLike}
            style={{
              flex: 1,
              backgroundColor: isLiked ? colors.error + '20' : colors.surface,
              borderWidth: 1,
              borderColor: isLiked ? colors.error : colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name={isLiked ? 'heart' : 'heart-outline'} 
              size={20} 
              color={isLiked ? colors.error : colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: isLiked ? colors.error : colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              {isLiked ? 'Liked' : 'Like'}
            </Text>
          </Pressable>

          {/* Save Button */}
          <Pressable
            onPress={handleSave}
            style={{
              flex: 1,
              backgroundColor: isSaved ? colors.success + '20' : colors.surface,
              borderWidth: 1,
              borderColor: isSaved ? colors.success : colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name={isSaved ? 'bookmark' : 'bookmark-outline'} 
              size={20} 
              color={isSaved ? colors.success : colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: isSaved ? colors.success : colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              {isSaved ? 'Saved' : 'Save'}
            </Text>
          </Pressable>

          {/* Share Button */}
          <Pressable
            onPress={handleShare}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name="share-outline" 
              size={20} 
              color={colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              Share
            </Text>
          </Pressable>

          {/* Report Button */}
          <Pressable
            onPress={handleReport}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name="flag-outline" 
              size={20} 
              color={colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              Report
            </Text>
          </Pressable>
        </View>
        
        {/* Message Button */}
        <BoldActionButton
          title="Message"
          icon="chatbubble-outline"
          variant="primary"
          size="medium"
          onPress={handleInquiry}
        />
      </View>
    </View>
  );
}
