import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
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
  ActivityIndicator,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OptimizedFlatList from '../../components/OptimizedFlatList';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { PanGestureHandler, PinchGestureHandler, State } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { isAfter } from 'date-fns';
import { isBefore } from 'date-fns';

import TopBar from '../../components/TopBar';
import UserAvatar from '../../components/UserAvatar';
import ShareModal from '../../components/community/ShareModal';
import PosterProfileCard from '../../components/PosterProfileCard';
import { useTheme } from '../../context/ThemeContext';
import { useProfileStore } from '../../state/stores/useProfileStore';
import { getCurrentUserId } from '../../utils/authUtils';
import { selectEngagementState, selectLikeCount, selectCommentCount } from '../../utils/communityEngagementSelectors';
import { 
  CommunityPost, 
  MarketplaceItem, 
  RoomListing, 
  RoommateSearch, 
  CommunityEvent,
  FeedComment,
  ReliabilityScore
} from '../../types';
import { communityService } from '../../services/facade/communityService';
import { advancedFeaturesService } from '../../services/facade/advancedFeaturesService';
import { loadCommunityOverview } from '../../state/stores/communityDataLoader';
import { devConsole } from '../../utils/consoleCleanup';

// Navigation types
type UnifiedCommunityDetailScreenNavigationProp = NativeStackNavigationProp<{
  UnifiedCommunityDetail: {
    contentId: string;
    contentType: string;
    content?: any;
  };
  UserProfile: { userId: string };
  Chat: { userId: string; userName: string; userAvatar?: string };
  [key: string]: any;
}>;

type UnifiedCommunityDetailScreenRouteProp = RouteProp<{
  UnifiedCommunityDetail: {
    contentId: string;
    contentType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
    content?: any;
    openComments?: boolean;
  };
}, 'UnifiedCommunityDetail'>;

interface UnifiedCommunityDetailScreenProps {
  navigation: UnifiedCommunityDetailScreenNavigationProp;
  route: UnifiedCommunityDetailScreenRouteProp;
}

// Union type for all community content
type CommunityContent = CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent;

// Type guards to identify content type
const isCommunityPost = (content: CommunityContent): content is CommunityPost => {
  return 'content' in content && 'title' in content && !('price' in content) && !('rent' in content);
};

const isMarketplaceItem = (content: CommunityContent): content is MarketplaceItem => {
  return 'price' in content && 'category' in content && 'condition' in content;
};

const isRoomListing = (content: CommunityContent): content is RoomListing => {
  return 'roomType' in content && 'rent' in content && 'leaseTerm' in content;
};

const isRoommateSearch = (content: CommunityContent): content is RoommateSearch => {
  return 'budget' in content && 'preferredGender' in content && 'lifestyle' in content;
};

const isCommunityEvent = (content: CommunityContent): content is CommunityEvent => {
  return 'eventDate' in content && 'eventTime' in content && 'location' in content;
};

const UnifiedCommunityDetailScreen = React.memo(function UnifiedCommunityDetailScreen({ navigation, route }: UnifiedCommunityDetailScreenProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useProfileStore();
  const { contentId, contentType, openComments } = route.params;
  
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  const userId = getCurrentUserId();
  const [content, setContent] = useState<CommunityContent | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<'going' | 'maybe' | 'not_going' | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [reliabilityScore, setReliabilityScore] = useState<ReliabilityScore | null>(null);
  const [showReliabilityBreakdown, setShowReliabilityBreakdown] = useState(false);
  
  // ✅ NEW: Image zoom state
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  // Image preview modal state
  const [imagePreviewVisible, setImagePreviewVisible] = useState(false);
  const [imagePreviewIndex, setImagePreviewIndex] = useState(0);
  const [imagePreviewList, setImagePreviewList] = useState<string[]>([]);
  
  // ✅ NEW: ScrollView refs for auto-scrolling
  const scrollViewRef = useRef<ScrollView>(null);
  const commentsSectionRef = useRef<View>(null);

  // Helper function to render images
  const renderImages = (images: string[], colors: any) => {
    if (!images || images.length === 0) return null;
    
    const screenWidth = Dimensions.get('window').width;
    const cardHorizontalPadding = 16;
    const imageWidth = Math.max(0, screenWidth - (cardHorizontalPadding * 2));
    const imageHeight = Math.round(imageWidth * 0.75);

    return (
      <View style={{ marginVertical: 16 }}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 4 }}
        >
          {images.map((image, index) => {
            // Check if image is HEIC format
            const isHeic = image.toLowerCase().endsWith('.heic') || image.toLowerCase().endsWith('.heif');
            
            return (
              <TouchableOpacity
                key={index}
                style={{
                  width: imageWidth,
                  height: imageHeight,
                  marginRight: 12,
                  borderRadius: 12,
                  overflow: 'hidden',
                  backgroundColor: colors.surface,
                }}
                onPress={() => {
                  setImagePreviewList(images);
                  setImagePreviewIndex(index);
                  setImagePreviewVisible(true);
                }}
              >
                <Image
                  source={{ uri: image }}
                  style={{
                    width: '100%',
                    height: '100%',
                    resizeMode: 'cover',
                  }}
                  onError={() => {
                    devConsole.log('❌ Failed to load image:', image);
                    if (isHeic) {
                      devConsole.warn('⚠️ HEIC images are not supported. Please convert to JPEG/PNG format.');
                    }
                  }}
                />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  // Helper function to render content-specific details
  // Memoized to prevent excessive re-renders - COMPREHENSIVE VERSION
  const renderContentSpecificDetails = useCallback((content: CommunityContent, colors: any) => {
    // ========== POST DETAIL VIEW ==========
    if (isCommunityPost(content)) {
      const postImages = (content as any).photos || (content as any).images || content.images || [];
      const postTags = content.tags || [];
      const postLocation = content.location;
      
      return (
        <View>
          {/* Title */}
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 }}>
            {content.title || 'Untitled Post'}
          </Text>
          
          {/* Post Type Badge */}
          {content.type && (
            <View style={{ marginBottom: 16 }}>
              <View style={{
                alignSelf: 'flex-start',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: colors.primary + '20',
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.primary,
                  textTransform: 'capitalize',
                }}>
                  {content.type.replace('_', ' ')}
                </Text>
              </View>
            </View>
          )}
          
          {/* Content Text */}
          {content.content && (
            <Text style={{ 
              fontSize: 16, 
              color: colors.textPrimary, 
              lineHeight: 24, 
              marginBottom: 16 
            }}>
              {content.content}
            </Text>
          )}
          
          {/* Images */}
          {postImages.length > 0 && renderImages(postImages, colors)}
          
          {/* Tags */}
          {postTags.length > 0 && (
            <View style={{ 
              flexDirection: 'row', 
              flexWrap: 'wrap', 
              marginTop: 16,
              gap: 8,
            }}>
              {postTags.map((tag, index) => (
                <View
                  key={index}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant,
                  }}
                >
                  <Text style={{
                    fontSize: 13,
                    fontWeight: '500',
                    color: colors.primary,
                  }}>
                    #{tag}
                  </Text>
                </View>
              ))}
            </View>
          )}
          
          {/* Location */}
          {postLocation && (
            <View style={{ 
              flexDirection: 'row', 
              alignItems: 'center', 
              marginTop: 16,
            }}>
              <Ionicons name="location-outline" size={18} color={colors.textSecondary} />
              <Text style={{ 
                fontSize: 14, 
                color: colors.textSecondary, 
                marginLeft: 8 
              }}>
                {postLocation.city}{postLocation.country && `, ${postLocation.country}`}
              </Text>
            </View>
          )}
        </View>
      );
    }
    
    // ========== MARKETPLACE ITEM DETAIL VIEW ==========
    if (isMarketplaceItem(content)) {
      const isSeller = userId === content.userId;
      const isAvailable = content.status === 'available';
      const itemImages = content.photos || (content as any).images || [];
      const categoryMap: { [key: string]: string } = {
        'furniture': 'Furniture',
        'electronics': 'Electronics',
        'kitchen': 'Kitchen',
        'bedding': 'Bedding',
        'decor': 'Decor',
        'clothing': 'Clothing',
        'books': 'Books',
        'other': 'Other',
      };
      const conditionMap: { [key: string]: string } = {
        'new': 'New',
        'like_new': 'Like New',
        'good': 'Good',
        'fair': 'Fair',
        'poor': 'Poor',
      };
      
      return (
        <View>
          {/* Title */}
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 }}>
            {content.title}
          </Text>
          
          {/* Price */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 32, fontWeight: 'bold', color: colors.primary, marginBottom: 4 }}>
              ${Number(content.price).toLocaleString()}
              {content.currency && content.currency !== 'USD' && ` ${content.currency}`}
            </Text>
            {content.isNegotiable && (
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                Price negotiable
              </Text>
            )}
          </View>
          
          {/* Status and Condition Badges */}
          <View style={{ 
            flexDirection: 'row', 
            flexWrap: 'wrap',
            marginBottom: 16,
            gap: 8,
          }}>
            <View style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              backgroundColor: isAvailable ? colors.success + '20' : colors.error + '20',
            }}>
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: isAvailable ? colors.success : colors.error,
                textTransform: 'capitalize',
              }}>
                {content.status}
              </Text>
            </View>
            {content.condition && (
              <View style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: colors.surfaceVariant,
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}>
                  {conditionMap[content.condition] || content.condition}
                </Text>
              </View>
            )}
            {content.category && (
              <View style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: colors.primary + '15',
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.primary,
                }}>
                  {categoryMap[content.category] || content.category}
                </Text>
              </View>
            )}
          </View>
          
          {/* Description */}
          {content.description && (
            <Text style={{ 
              fontSize: 16, 
              color: colors.textPrimary, 
              lineHeight: 24, 
              marginBottom: 20 
            }}>
              {content.description}
            </Text>
          )}
          
          {/* Images */}
          {itemImages.length > 0 && renderImages(itemImages, colors)}
          
          {/* Details Section */}
          <View style={{
            marginTop: 24,
            padding: 16,
            backgroundColor: colors.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16,
            }}>
              Details
            </Text>
            
            {/* Location */}
            {(content.city || content.pickupLocation) && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="location-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Location
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {content.city || 'Not specified'}
                    {content.pickupLocation && ` • ${content.pickupLocation}`}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Availability */}
            {(content.availableFrom || content.availableUntil) && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Availability
                  </Text>
                  {content.availableFrom && (
                    <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                      Available from: {new Date(content.availableFrom).toLocaleDateString()}
                    </Text>
                  )}
                  {content.availableUntil && (
                    <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                      Until: {new Date(content.availableUntil).toLocaleDateString()}
                    </Text>
                  )}
                </View>
              </View>
            )}
            
            {/* Bundle Info */}
            {content.isBundle && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="cube-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Bundle Deal
                  </Text>
                  {content.bundleDiscount && (
                    <Text style={{ fontSize: 15, color: colors.primary, fontWeight: '600' }}>
                      {content.bundleDiscount}% discount on bundle
                    </Text>
                  )}
                </View>
              </View>
            )}
          </View>
          
          {/* Contact Seller Button */}
          {!isSeller && isAvailable && userId && (
            <TouchableOpacity
              onPress={() => handleContactSeller(content)}
              style={{
                marginTop: 20,
                marginBottom: 16,
                paddingVertical: 16,
                paddingHorizontal: 20,
                borderRadius: 12,
                backgroundColor: colors.primary,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="chatbubble-ellipses" size={22} color="#fff" style={{ marginRight: 10 }} />
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#fff',
              }}>
                Contact Seller
              </Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }
    
    // ========== ROOM LISTING DETAIL VIEW ==========
    if (isRoomListing(content)) {
      const roomImages = content.photos || (content as any).images || [];
      const leaseTermMap: { [key: string]: string } = {
        'monthly': 'Monthly',
        '6_months': '6 Months',
        '12_months': '12 Months',
        'flexible': 'Flexible',
      };
      const totalCost = (content.rent || 0) + (content.utilities || 0);
      
      return (
        <View>
          {/* Title */}
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 }}>
            {content.title}
          </Text>
          
          {/* Pricing */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 32, fontWeight: 'bold', color: colors.primary, marginBottom: 4 }}>
              ${Number(content.rent).toLocaleString()}/month
            </Text>
            {content.utilities && content.utilities > 0 && (
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                + ${Number(content.utilities).toLocaleString()}/month utilities
              </Text>
            )}
            <Text style={{ fontSize: 16, color: colors.textPrimary, marginTop: 4, fontWeight: '600' }}>
              Total: ${Number(totalCost).toLocaleString()}/month
            </Text>
            {content.deposit && content.deposit > 0 && (
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                Deposit: ${Number(content.deposit).toLocaleString()}
              </Text>
            )}
          </View>
          
          {/* Status and Type Badges */}
          <View style={{ 
            flexDirection: 'row', 
            flexWrap: 'wrap',
            marginBottom: 16,
            gap: 8,
          }}>
            <View style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              backgroundColor: content.status === 'active' ? colors.success + '20' : colors.error + '20',
            }}>
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: content.status === 'active' ? colors.success : colors.error,
                textTransform: 'capitalize',
              }}>
                {content.status}
              </Text>
            </View>
            {content.roomType && (
              <View style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: colors.primary + '15',
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.primary,
                  textTransform: 'capitalize',
                }}>
                  {content.roomType === 'private' ? 'Private Room' : 'Shared Room'}
                </Text>
              </View>
            )}
            {content.furnished && (
              <View style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: colors.surfaceVariant,
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}>
                  Furnished
                </Text>
              </View>
            )}
            {content.petFriendly && (
              <View style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: colors.success + '20',
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.success,
                }}>
                  Pet Friendly
                </Text>
              </View>
            )}
            {content.smokingAllowed === false && (
              <View style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: colors.surfaceVariant,
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}>
                  No Smoking
                </Text>
              </View>
            )}
          </View>
          
          {/* Description */}
          {content.description && (
            <Text style={{ 
              fontSize: 16, 
              color: colors.textPrimary, 
              lineHeight: 24, 
              marginBottom: 20 
            }}>
              {content.description}
            </Text>
          )}
          
          {/* Images */}
          {roomImages.length > 0 && renderImages(roomImages, colors)}
          
          {/* Details Section */}
          <View style={{
            marginTop: 24,
            padding: 16,
            backgroundColor: colors.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16,
            }}>
              Property Details
            </Text>
            
            {/* Address */}
            {(content.address || content.city) && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="location-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Address
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {content.address || 'Address not specified'}
                    {content.city && `, ${content.city}`}
                    {content.state && `, ${content.state}`}
                    {content.zipCode && ` ${content.zipCode}`}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Available From */}
            {content.availableFrom && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Available From
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {new Date(content.availableFrom).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Lease Term */}
            {content.leaseTerm && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="document-text-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Lease Term
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {leaseTermMap[content.leaseTerm] || content.leaseTerm}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Amenities */}
            {content.lifestyleTags && content.lifestyleTags.length > 0 && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="star-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                    Amenities
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {content.lifestyleTags.map((tag, index) => (
                      <View
                        key={index}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 12,
                          backgroundColor: colors.primary + '15',
                        }}
                      >
                        <Text style={{
                          fontSize: 12,
                          color: colors.primary,
                        }}>
                          {tag}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>
      );
    }
    
    // ========== ROOMMATE SEARCH DETAIL VIEW ==========
    if (isRoommateSearch(content)) {
      const searchImages = (content as any).photos || (content as any).images || [];
      const leaseTermMap: { [key: string]: string } = {
        'monthly': 'Monthly',
        '6_months': '6 Months',
        '12_months': '12 Months',
        'flexible': 'Flexible',
      };
      const genderMap: { [key: string]: string } = {
        'male': 'Male',
        'female': 'Female',
        'any': 'Any',
      };
      
      return (
        <View>
          {/* Title */}
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 }}>
            {content.title}
          </Text>
          
          {/* Budget */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
              Budget Range
            </Text>
            <Text style={{ fontSize: 28, fontWeight: 'bold', color: colors.primary }}>
              ${Number(content.budget.min).toLocaleString()} - ${Number(content.budget.max).toLocaleString()}/month
              {content.budget.currency && content.budget.currency !== 'USD' && ` ${content.budget.currency}`}
            </Text>
          </View>
          
          {/* Status Badge */}
          <View style={{ marginBottom: 16 }}>
            <View style={{
              alignSelf: 'flex-start',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              backgroundColor: content.status === 'active' ? colors.success + '20' : colors.error + '20',
            }}>
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: content.status === 'active' ? colors.success : colors.error,
                textTransform: 'capitalize',
              }}>
                {content.status}
              </Text>
            </View>
          </View>
          
          {/* Description */}
          {content.description && (
            <Text style={{ 
              fontSize: 16, 
              color: colors.textPrimary, 
              lineHeight: 24, 
              marginBottom: 20 
            }}>
              {content.description}
            </Text>
          )}
          
          {/* Images */}
          {searchImages.length > 0 && renderImages(searchImages, colors)}
          
          {/* Details Section */}
          <View style={{
            marginTop: 24,
            padding: 16,
            backgroundColor: colors.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16,
            }}>
              Search Criteria
            </Text>
            
            {/* Preferred Cities */}
            {content.preferredCities && content.preferredCities.length > 0 && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="location-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Preferred Locations
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {content.preferredCities.join(', ')}
                  </Text>
                  {content.maxDistance && (
                    <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
                      Within {content.maxDistance}km
                    </Text>
                  )}
                </View>
              </View>
            )}
            
            {/* Move-in Date */}
            {content.moveInDate && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Move-in Date
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {new Date(content.moveInDate).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Lease Term */}
            {content.leaseTerm && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="document-text-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Lease Term
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {leaseTermMap[content.leaseTerm] || content.leaseTerm}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Roommate Count */}
            {content.roommateCount !== undefined && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="people-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Looking For
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {content.roommateCount} roommate{content.roommateCount !== 1 ? 's' : ''}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Gender Preference */}
            {content.genderPreference && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="person-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Gender Preference
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {genderMap[content.genderPreference] || content.genderPreference}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Age Range */}
            {content.ageRange && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="time-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Age Range
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {content.ageRange.min} - {content.ageRange.max} years old
                  </Text>
                </View>
              </View>
            )}
            
            {/* Lifestyle Tags */}
            {content.lifestyleTags && content.lifestyleTags.length > 0 && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="star-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                    Lifestyle Preferences
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {content.lifestyleTags.map((tag, index) => (
                      <View
                        key={index}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 12,
                          backgroundColor: colors.primary + '15',
                        }}
                      >
                        <Text style={{
                          fontSize: 12,
                          color: colors.primary,
                        }}>
                          {tag}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}
            
            {/* Preferences */}
            <View style={{ 
              flexDirection: 'row', 
              flexWrap: 'wrap',
              marginTop: 8,
              gap: 8,
            }}>
              {content.petFriendly && (
                <View style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: colors.success + '20',
                }}>
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: colors.success,
                  }}>
                    Pet Friendly
                  </Text>
                </View>
              )}
              {content.smokingAllowed === false && (
                <View style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceVariant,
                }}>
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: colors.textSecondary,
                  }}>
                    No Smoking
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      );
    }
    
    // ========== EVENT DETAIL VIEW ==========
    if (isCommunityEvent(content)) {
      const eventImages = content.images || (content as any).photos || [];
      const eventTypeMap: { [key: string]: string } = {
        'meetup': 'Meetup',
        'workshop': 'Workshop',
        'social': 'Social',
        'study_group': 'Study Group',
        'other': 'Other',
      };
      const isOrganizer = userId === content.organizerId;
      const attendeeCount = content.currentAttendees || content.attendees?.length || 0;
      
      return (
        <View>
          {/* Title */}
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 }}>
            {content.title}
          </Text>
          
          {/* Event Type Badge */}
          {content.eventType && (
            <View style={{ marginBottom: 16 }}>
              <View style={{
                alignSelf: 'flex-start',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: colors.primary + '20',
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.primary,
                }}>
                  {eventTypeMap[content.eventType] || content.eventType}
                </Text>
              </View>
            </View>
          )}
          
          {/* Description */}
          {content.description && (
            <Text style={{ 
              fontSize: 16, 
              color: colors.textPrimary, 
              lineHeight: 24, 
              marginBottom: 20 
            }}>
              {content.description}
            </Text>
          )}
          
          {/* Images */}
          {eventImages.length > 0 && renderImages(eventImages, colors)}
          
          {/* Event Details Section */}
          <View style={{
            marginTop: 24,
            padding: 16,
            backgroundColor: colors.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16,
            }}>
              Event Information
            </Text>
            
            {/* Date & Time */}
            {content.startDate && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Start Date & Time
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {new Date(content.startDate).toLocaleString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            )}
            
            {content.endDate && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="time-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    End Date & Time
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {new Date(content.endDate).toLocaleString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Location */}
            {content.location && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <Ionicons name="location-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Location
                  </Text>
                  <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                    {content.location.address || 'Address not specified'}
                    {content.location.city && `, ${content.location.city}`}
                  </Text>
                </View>
              </View>
            )}
            
            {/* Attendees */}
            <View style={{ 
              flexDirection: 'row', 
              alignItems: 'flex-start',
              marginBottom: 12,
            }}>
              <Ionicons name="people-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                  Attendees
                </Text>
                <Text style={{ fontSize: 15, color: colors.textPrimary }}>
                  {attendeeCount} {content.maxAttendees ? `of ${content.maxAttendees}` : ''} {attendeeCount === 1 ? 'person' : 'people'} {content.maxAttendees ? 'registered' : 'attending'}
                </Text>
              </View>
            </View>
            
            {/* Status */}
            {content.status && (
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'flex-start',
              }}>
                <Ionicons name="flag-outline" size={20} color={colors.textSecondary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 }}>
                    Status
                  </Text>
                  <Text style={{ 
                    fontSize: 15, 
                    color: content.status === 'upcoming' ? colors.primary : 
                           content.status === 'ongoing' ? colors.success : 
                           content.status === 'completed' ? colors.textSecondary : colors.error,
                    fontWeight: '600',
                    textTransform: 'capitalize',
                  }}>
                    {content.status}
                  </Text>
                </View>
              </View>
            )}
          </View>
          
          {/* RSVP Section - Only show if not organizer and event is upcoming */}
          {!isOrganizer && content.status === 'upcoming' && userId && (
            <View style={{
              marginTop: 20,
              padding: 16,
              backgroundColor: colors.surface,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
            }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '600',
                color: colors.textPrimary,
                marginBottom: 16,
              }}>
                RSVP
              </Text>
              
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => handleRSVP(content.id, 'going')}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    backgroundColor: rsvpStatus === 'going' ? colors.success : colors.success + '20',
                    borderWidth: 1,
                    borderColor: rsvpStatus === 'going' ? colors.success : colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons 
                    name={rsvpStatus === 'going' ? 'checkmark-circle' : 'checkmark-circle-outline'} 
                    size={20} 
                    color={rsvpStatus === 'going' ? '#fff' : colors.success} 
                    style={{ marginRight: 8 }}
                  />
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: rsvpStatus === 'going' ? '#fff' : colors.success,
                  }}>
                    Going
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={() => handleRSVP(content.id, 'maybe')}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    backgroundColor: rsvpStatus === 'maybe' ? colors.warning : colors.warning + '20',
                    borderWidth: 1,
                    borderColor: rsvpStatus === 'maybe' ? colors.warning : colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons 
                    name={rsvpStatus === 'maybe' ? 'help-circle' : 'help-circle-outline'} 
                    size={20} 
                    color={rsvpStatus === 'maybe' ? '#fff' : colors.warning} 
                    style={{ marginRight: 8 }}
                  />
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: rsvpStatus === 'maybe' ? '#fff' : colors.warning,
                  }}>
                    Maybe
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={() => handleRSVP(content.id, 'not_going')}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    backgroundColor: rsvpStatus === 'not_going' ? colors.error : colors.error + '20',
                    borderWidth: 1,
                    borderColor: rsvpStatus === 'not_going' ? colors.error : colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons 
                    name={rsvpStatus === 'not_going' ? 'close-circle' : 'close-circle-outline'} 
                    size={20} 
                    color={rsvpStatus === 'not_going' ? '#fff' : colors.error} 
                    style={{ marginRight: 8 }}
                  />
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: rsvpStatus === 'not_going' ? '#fff' : colors.error,
                  }}>
                    Can't Go
                  </Text>
                </TouchableOpacity>
              </View>
              
              {rsvpStatus && (
                <Text style={{
                  fontSize: 13,
                  color: colors.textSecondary,
                  marginTop: 12,
                  textAlign: 'center',
                }}>
                  Your RSVP: {rsvpStatus === 'going' ? 'Going' : rsvpStatus === 'maybe' ? 'Maybe' : "Can't Go"}
                </Text>
              )}
            </View>
          )}
        </View>
      );
    }
    
    // Fallback for unknown content types
    return (
      <View>
        <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>
          Unknown Content
        </Text>
        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
          Content Type: Unknown
        </Text>
      </View>
    );
  }, [userId, rsvpStatus, handleContactSeller, handleRSVP]);
  
  // ✅ Comment state
  const [newComment, setNewComment] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [likeCount, setLikeCount] = useState<number>(0);
  const [commentCount, setCommentCount] = useState<number>(0);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState<string>('');
  const [replyingToComment, setReplyingToComment] = useState<FeedComment | null>(null);

  // Load comments when showComments is true
  useEffect(() => {
    if (showComments && content) {
      loadComments();
    }
  }, [showComments, contentId, contentType, content]);

  // ✅ Auto-open comments if requested from navigation
  useEffect(() => {
    if (openComments && content && !showComments) {
      setShowComments(true);
      // Scroll to comments section after a brief delay to allow content to render
      setTimeout(() => {
        if (commentsSectionRef.current && scrollViewRef.current) {
          // Use onLayout to get the position and scroll
          commentsSectionRef.current.measure((x, y, width, height, pageX, pageY) => {
            if (scrollViewRef.current) {
              scrollViewRef.current.scrollTo({ y: pageY - 100, animated: true }); // Offset for better visibility
            }
          });
        }
      }, 500); // Increased delay to ensure content is rendered
    }
  }, [openComments, content, showComments]);

  // Load comments function
  const loadComments = async () => {
    if (!content) return;
    
    setLoadingComments(true);
    try {
      const services = communityService;
      let loadedComments: FeedComment[] = [];
      
      switch (contentType) {
        case 'post':
          loadedComments = await services.comments.getComments(contentId, 'post');
          break;
        case 'marketplace':
          loadedComments = await services.comments.getComments(contentId, 'marketplace');
          break;
        case 'room':
          loadedComments = await services.comments.getComments(contentId, 'room');
          break;
        case 'roommate':
          loadedComments = await services.comments.getComments(contentId, 'roommate');
          break;
        case 'event':
          loadedComments = await services.comments.getComments(contentId, 'event');
          break;
        default:
          devConsole.log('❓ Unknown content type for comments:', contentType);
      }
      
      setComments(loadedComments);
    } catch (error) {
      devConsole.error('❌ Failed to load comments:', error);
      Alert.alert('Error', 'Failed to load comments');
    } finally {
      setLoadingComments(false);
    }
  };

  // Edit comment function
  const handleEditComment = async (commentId: string, newContent: string) => {
    if (!newContent.trim() || !userId || !content) return;

    try {
      await communityService.comments.updateComment(commentId, contentType, { content: newContent });
      
      // Update comment in local state
      setComments(prev => prev.map(c => 
        c.id === commentId 
          ? { ...c, content: newContent, updatedAt: new Date() }
          : c
      ));
    } catch (error) {
      devConsole.error('❌ Failed to edit comment:', error);
      Alert.alert('Error', 'Failed to edit comment');
      throw error;
    }
  };

  // Handle reply to comment
  const handleReplyToComment = (comment: FeedComment) => {
    setReplyingToComment(comment);
    // Focus on comment input (will be handled by scroll/ref)
  };

  // Post comment function - uses unified comment submission
  const handlePostComment = async () => {
    if (!newComment.trim() || !content || !userId || isPostingComment) return;
    
    setIsPostingComment(true);
    try {
      // ✅ Use unified comment submission helper for consistency
      const { submitCommentUnified } = await import('../../utils/communityCommentHelpers');
      const parentCommentId = replyingToComment?.id;
      const result = await submitCommentUnified(contentId, contentType, newComment.trim(), parentCommentId);
      
      if (!result.success) {
        Alert.alert('Error', result.error || 'Failed to post comment');
        return;
      }
      
      // Optimistically add comment to local list (will be refreshed from server)
      const newCommentData: FeedComment = {
        id: result.commentId || `comment_${Date.now()}`,
        contentId,
        contentType,
        content: newComment.trim(),
        userId: userId,
        userName: currentUser?.name ?? 'You',
        userProfilePicture: currentUser?.profilePicture ?? null,
        timestamp: new Date(),
        createdAt: new Date(),
        likes: 0,
        replies: 0,
        isLiked: false,
        isDeleted: false,
      } as any;
      
      // If replying, add to replies; otherwise add as new top-level comment
      if (replyingToComment) {
        setComments(prev => prev.map(c => 
          c.id === replyingToComment.id 
            ? { ...c, replies: (c.replies || 0) + 1 } 
            : c
        ));
        // Add reply to comments list
        const replyComment: FeedComment = {
          ...newCommentData,
          parentCommentId: replyingToComment.id,
        } as FeedComment;
        setComments(prev => [...prev, replyComment]);
      } else {
        setComments(prev => [newCommentData, ...prev]);
      }
      setCommentCount((c) => c + 1); // Optimistic count
      setNewComment('');
      setReplyingToComment(null); // Clear reply state
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Reload comments to get server state (includes updated count on parent)
      await loadComments();
      
      // Also refresh the content to get updated comment count
      await loadContentDetails();
    } catch (error) {
      devConsole.error('❌ Failed to post comment:', error);
      Alert.alert('Error', 'Failed to post comment');
    } finally {
      setIsPostingComment(false);
    }
  };

  // ✅ Load content details
  const loadContentDetails = async () => {
    if (!contentId || !contentType) {
      devConsole.warn('⚠️ Missing contentId or contentType');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      devConsole.log('🔄 Loading content details:', { contentId, contentType });

      const services = communityService;
      let loadedContent: CommunityContent | null = null;

      // Load content based on type
      switch (contentType) {
        case 'post':
          devConsole.log('📝 Loading community post...');
          loadedContent = await services.posts.getPost(contentId);
          break;
        case 'marketplace':
          devConsole.log('🛒 Loading marketplace item...');
          loadedContent = await services.marketplace.getMarketplaceItem(contentId);
          break;
        case 'room':
          devConsole.log('🏠 Loading room listing...');
          loadedContent = await services.rooms.getRoomListing(contentId);
          break;
        case 'roommate':
          devConsole.log('👥 Loading roommate search...');
          loadedContent = await services.rooms.getRoommateSearch(contentId);
          break;
        case 'event':
          devConsole.log('🎉 Loading community event...');
          loadedContent = await services.events.getEvent(contentId);
          break;
        default:
          devConsole.warn('⚠️ Unknown content type:', contentType);
          setIsLoading(false);
          return;
      }

      if (!loadedContent) {
        devConsole.warn('⚠️ Content not found:', contentId);
        setIsLoading(false);
        return;
      }

      devConsole.log('✅ Content loaded successfully:', loadedContent);
      setContent(loadedContent);
      
      // Set RSVP status for events
      if (isCommunityEvent(loadedContent) && userId && loadedContent.rsvpStatus) {
        setRsvpStatus(loadedContent.rsvpStatus[userId] || null);
      } else {
        setRsvpStatus(null);
      }

    } catch (error) {
      devConsole.error('❌ Failed to load content details:', error);
      Alert.alert('Error', 'Failed to load content details. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!userId) return;
    
    try {
      // Find the comment first to determine current state
      const comment = comments.find(c => c.id === commentId);
      if (!comment) return;
      
      const wasLiked = comment.userLiked || (comment as any).isLiked || false;
      
      // Optimistic update
      setComments(prev => prev.map(c => {
        if (c.id === commentId) {
          return {
            ...c,
            likes: wasLiked ? Math.max(0, (c.likes || 0) - 1) : (c.likes || 0) + 1,
            userLiked: !wasLiked,
            isLiked: !wasLiked,
          } as FeedComment;
        }
        return c;
      }));
      
      // Call service (likeComment handles both like and unlike)
      await communityService.comments.likeComment(commentId, contentType, userId);
    } catch (error) {
      devConsole.error('❌ Failed to like/unlike comment:', error);
      // Revert optimistic update on error
      const comment = comments.find(c => c.id === commentId);
      if (comment) {
        setComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              likes: comment.likes || 0,
              userLiked: comment.userLiked || false,
              isLiked: comment.userLiked || false,
            } as FeedComment;
          }
          return c;
        }));
      }
      Alert.alert('Error', 'Failed to like comment');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadContentDetails();
    setRefreshing(false);
  };

  // Load content on mount
  useEffect(() => {
    loadContentDetails();
  }, [contentId, contentType]);

  // After content loads, derive initial liked/saved and counts using centralized selectors
  useEffect(() => {
    if (!content || !userId) return;
    try {
      const engagement = selectEngagementState(content, userId);
      setIsLiked(engagement.isLiked);
      setIsSaved(engagement.isSaved);
      setLikeCount(engagement.likeCount);
      setCommentCount(engagement.commentCount);
    } catch (error) {
      devConsole.warn('⚠️ Error deriving engagement state:', error);
    }
  }, [content, userId]);

  // ✅ Animation values
  const likeScale = useSharedValue(1);
  const saveScale = useSharedValue(1);
  
  // ✅ Animated styles
  const likeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeScale.value }],
  }));
  
  const saveAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: saveScale.value }],
  }));

  const animateLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    likeScale.value = withTiming(1.3, { duration: 100 }, () => {
      likeScale.value = withTiming(1, { duration: 100 });
    });
  };

  const animateSave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveScale.value = withTiming(1.3, { duration: 100 }, () => {
      saveScale.value = withTiming(1, { duration: 100 });
    });
  };

  const handleLike = async () => {
    if (!content || !userId) return;

    try {
      const services = communityService;
      const newLikedState = !isLiked;

      // ✅ SECURITY: Update like status using authenticated userId
      switch (contentType) {
        case 'post':
          if (newLikedState) {
            await services.posts.likePost(contentId, userId);
          } else {
            await services.posts.unlikePost(contentId, userId);
          }
          break;
        case 'marketplace':
          if (newLikedState) {
            await services.marketplace.likeItem(contentId, userId);
          } else {
            await services.marketplace.unlikeItem(contentId, userId);
          }
          break;
        case 'room':
          if (newLikedState) {
            await services.rooms.likeRoomListing(contentId, userId);
          } else {
            await services.rooms.unlikeRoomListing(contentId, userId);
          }
          break;
        case 'roommate':
          if (newLikedState) {
            await services.rooms.likeRoommateSearch(contentId, userId);
          } else {
            await services.rooms.unlikeRoommateSearch(contentId, userId);
          }
          break;
        case 'event':
          if (newLikedState) {
            await services.events.likeEvent(contentId, userId);
          } else {
            await services.events.unlikeEvent(contentId, userId);
          }
          break;
      }

      setIsLiked(newLikedState);
      setLikeCount((c) => Math.max(0, c + (newLikedState ? 1 : -1))); // Optimistic like count
      animateLike();

      // ✅ Background refresh to sync feed cards
      try {
        await loadCommunityOverview({ forceRefresh: true });
      } catch {}
    } catch (error) {
      devConsole.error('❌ Failed to update like status:', error);
      Alert.alert('Error', 'Failed to update like status');
    }
  };

  const handleSave = async () => {
    if (!content || !userId) return; // ✅ SECURITY: Use authenticated userId

    try {
      const services = communityService;
      const newSavedState = !isSaved;

      // ✅ SECURITY: Update save status using authenticated userId
      switch (contentType) {
        case 'post':
          if (newSavedState) {
            await services.posts.savePost(contentId, userId);
          } else {
            await services.posts.unsavePost(contentId, userId);
          }
          break;
        case 'marketplace':
          if (newSavedState) {
            await services.marketplace.saveItem(contentId, userId);
          } else {
            await services.marketplace.unsaveItem(contentId, userId);
          }
          break;
        case 'room':
          if (newSavedState) {
            await services.rooms.saveRoomListing(contentId, userId);
          } else {
            await services.rooms.unsaveRoomListing(contentId, userId);
          }
          break;
        case 'roommate':
          if (newSavedState) {
            await services.rooms.saveRoommateSearch(contentId, userId);
          } else {
            await services.rooms.unsaveRoommateSearch(contentId, userId);
          }
          break;
        case 'event':
          if (newSavedState) {
            await services.events.saveEvent(contentId, userId);
          } else {
            await services.events.unsaveEvent(contentId, userId);
          }
          break;
      }

      setIsSaved(newSavedState);
      animateSave();

      // ✅ Background refresh to sync feed cards
      try {
        await loadCommunityOverview({ forceRefresh: true });
      } catch {}
    } catch (error) {
      devConsole.error('❌ Failed to update save status:', error);
      setIsSaved(!isSaved);
      Alert.alert('Error', 'Failed to update save status');
    }
  };

  // Helper functions to extract content-specific data
  const getContentTitle = (content: CommunityContent): string => {
    if (isCommunityPost(content)) return content.title;
    if (isMarketplaceItem(content)) return content.title;
    if (isRoomListing(content)) return content.title;
    if (isRoommateSearch(content)) return content.title;
    if (isCommunityEvent(content)) return content.title;
    return '';
  };

  const getTopBarTitle = (): string => {
    if (!content) return 'Loading...';
    switch (contentType) {
      case 'post': return 'Community Post';
      case 'marketplace': return 'Marketplace Item';
      case 'room': return 'Room Listing';
      case 'roommate': return 'Roommate Search';
      case 'event': return 'Community Event';
      default: return 'Community Content';
    }
  };

  const [showShareModal, setShowShareModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReportReason, setSelectedReportReason] = useState<string>('');
  const [reportDescription, setReportDescription] = useState<string>('');

  const handleShare = async () => {
    if (!content) return;
    setShowShareModal(true);
  };

  const handleRSVP = async (eventId: string, status: 'going' | 'maybe' | 'not_going') => {
    if (!userId || !content || !isCommunityEvent(content)) return;

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const previousStatus = content.rsvpStatus?.[userId] || null;
      
      // Optimistic update
      setRsvpStatus(status);
      if (content.rsvpStatus) {
        content.rsvpStatus[userId] = status;
      } else {
        content.rsvpStatus = { [userId]: status };
      }
      
      // Update attendee count optimistically
      if (status === 'going' && previousStatus !== 'going') {
        content.currentAttendees = (content.currentAttendees || 0) + 1;
        if (!content.attendees.includes(userId)) {
          content.attendees.push(userId);
        }
      } else if (previousStatus === 'going' && status !== 'going') {
        content.currentAttendees = Math.max(0, (content.currentAttendees || 0) - 1);
        content.attendees = content.attendees.filter(id => id !== userId);
      }
      
      setContent({ ...content });
      
      // Call service
      await communityService.events.rsvpToEvent(eventId, userId, status);
      
      // Send notification to event organizer
      if (status === 'going' && content.organizerId && content.organizerId !== userId) {
        try {
          const { useNotificationStore } = await import('../../state/useNotificationStore');
          await useNotificationStore.getState().addNotification({
            userId: content.organizerId,
            type: 'community',
            category: 'event_rsvp',
            title: 'New RSVP!',
            body: `${currentUser?.name || 'Someone'} is going to "${content.title}"`,
            priority: 'normal',
            isRead: false,
            data: {
              contentType: 'event',
              contentId: eventId,
              actionUrl: `/community/event/${eventId}`,
            },
          } as any);
        } catch (error) {
          console.log('Failed to send RSVP notification:', error);
        }
      }
      
      // Refresh to get updated data
      await loadContentDetails();
    } catch (error) {
      devConsole.error('❌ Failed to update RSVP:', error);
      Alert.alert('Error', 'Failed to update RSVP. Please try again.');
      // Revert optimistic update
      await loadContentDetails();
    }
  };

  const handleReport = async () => {
    if (!content || !currentUser) return;
    setShowReportModal(true);
  };

  const handleConfirmReport = async () => {
    if (!content || !currentUser || !selectedReportReason) {
      Alert.alert('Error', 'Please select a reason for reporting.');
      return;
    }
    
    try {
      const contentTitle = getContentTitle(content);
      await advancedFeaturesService.utilities.media.reporting.reportContent({
        contentId: contentId,
        contentType: contentType,
        reporterId: currentUser?.id || 'anonymous',
        reporterName: currentUser?.name || 'Community member',
        contentTitle,
        reportedUserId: (content as any).userId || (content as any).sellerId || (content as any).ownerId || (content as any).organizerId,
        reason: selectedReportReason,
        description: reportDescription || '',
      });
      
      Alert.alert('Reported', 'Thank you for your report. Our team will review it shortly.');
      setShowReportModal(false);
      setSelectedReportReason('');
      setReportDescription('');
    } catch (error) {
      devConsole.error('❌ Failed to report content:', error);
      Alert.alert('Error', 'Failed to submit report. Please try again.');
    }
  };

  const handleOptionsPress = () => {
    Alert.alert(
      'Options',
      'What would you like to do?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Report', style: 'destructive', onPress: handleReport },
        { text: 'Share', onPress: handleShare },
      ]
    );
  };

  const handleViewProfile = () => {
    if (!content) return;
    // Use the same fallback logic as the avatar to get the correct user ID
    const targetUserId = (content as any).userId || 
                         (content as any).author?.id || 
                         (content as any).sellerId || 
                         (content as any).ownerId;
    if (targetUserId) {
      navigation.navigate('MySpace', { userId: targetUserId });
    } else {
      devConsole.warn('⚠️ Could not determine user ID for profile navigation', content);
    }
  };

  const handleContactSeller = (marketplaceItem: MarketplaceItem) => {
    if (!marketplaceItem || !userId) return;
    
    // Don't allow contacting yourself
    if (marketplaceItem.userId === userId) {
      Alert.alert('Notice', 'You cannot contact yourself about your own listing.');
      return;
    }
    
    // Navigate to chat with seller, including marketplace context
    navigation.navigate('Chat', {
      otherUserId: marketplaceItem.userId,
      chatType: 'community',
      communityContext: {
        listingId: marketplaceItem.id,
        listingType: 'marketplace',
        listingTitle: marketplaceItem.title,
        listingPrice: marketplaceItem.price,
        listingImage: marketplaceItem.photos?.[0] || marketplaceItem.coverImage,
      },
    });
  };

  const handleMessage = () => {
    if (!content) return;
    navigation.navigate('Chat', {
      otherUserId: (content as any).userId || (content as any).sellerId,
      userName: (content as any).userName || 'User',
      userAvatar: (content as any).userAvatar,
    });
  };

  // ✅ PERFORMANCE: Only log render state when key dependencies change, not on every render
  const prevRenderStateRef = useRef<{ isLoading: boolean; contentId: string; contentType: string } | null>(null);
  useEffect(() => {
    const currentState = { isLoading, contentId, contentType };
    const prevState = prevRenderStateRef.current;
    
    // Only log if key state actually changed
    if (!prevState || 
        prevState.isLoading !== currentState.isLoading ||
        prevState.contentId !== currentState.contentId ||
        prevState.contentType !== currentState.contentType) {
      devConsole.log('🔍 Render state changed:', { 
        isLoading, 
        content: content ? 'exists' : 'null',
        contentId, 
        contentType,
        contentTitle: content ? getContentTitle(content) : 'N/A'
      });
      prevRenderStateRef.current = currentState;
    }
  }, [isLoading, contentId, contentType, content]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: colors.textPrimary, fontSize: 16 }}>Loading...</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 8 }}>
          {contentType}: {contentId}
        </Text>
      </View>
    );
  }

  if (!content) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: colors.textPrimary, fontSize: 16 }}>Content not found</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 8 }}>
          {contentType}: {contentId}
        </Text>
      </View>
    );
  }

  // ✅ SECURITY: Use authenticated userId for ownership check
  const isOwnContent = userId === (content as any).userId;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Standard TopBar with proper title */}
      <TopBar
        variant="screen"
        title={getTopBarTitle()}
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        ref={scrollViewRef}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingBottom: Math.max((insets?.bottom || 0) + 200, 240),
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Main Content - Instagram-style with padding */}
        <View style={{ paddingHorizontal: 16, paddingTop: 24 }}>
          {/* User Profile Header */}
          {content && (
            <View style={{
              marginBottom: 24,
              paddingBottom: 20,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}>
              <Pressable 
                onPress={handleViewProfile}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <UserAvatar
                  user={{
                    id: (content as any).userId || (content as any).author?.id || (content as any).sellerId || (content as any).ownerId || (content as any).organizerId,
                    name: (content as any).userName || (content as any).author?.name || (content as any).sellerName || (content as any).ownerName || (content as any).organizerName,
                    profilePicture: (content as any).userProfilePicture || (content as any).userAvatar || (content as any).author?.avatar || (content as any).sellerAvatar || (content as any).userImage,
                    profileImage: (content as any).userProfileImage,
                    avatar: (content as any).userAvatar,
                  } as any}
                  size={56}
                  containerStyle={{ marginRight: 12 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 17,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 4,
                  }}>
                    {(content as any).userName || (content as any).author?.name || (content as any).sellerName || (content as any).ownerName || (content as any).organizerName || 'User'}
                  </Text>
                  {(content as any).userReliabilityScore !== undefined && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                      <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
                      <Text style={{
                        fontSize: 13,
                        color: colors.textSecondary,
                        marginLeft: 4,
                      }}>
                        Reliability: {(content as any).userReliabilityScore}/100
                      </Text>
                    </View>
                  )}
                  <Text style={{
                    fontSize: 12,
                    color: colors.textTertiary,
                  }}>
                    {(() => {
                      try {
                        const createdDate = (content as any).createdAt || (content as any).timestamp;
                        if (!createdDate) return 'Recently';
                        const date = createdDate instanceof Date ? createdDate : new Date(createdDate);
                        const now = new Date();
                        const diffMs = now.getTime() - date.getTime();
                        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                        if (diffHours < 1) return 'Just now';
                        if (diffHours < 24) return `${diffHours}h ago`;
                        const diffDays = Math.floor(diffHours / 24);
                        if (diffDays < 7) return `${diffDays}d ago`;
                        return date.toLocaleDateString();
                      } catch {
                        return 'Recently';
                      }
                    })()}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
          )}

          {/* Content Type Specific Details */}
          {content ? renderContentSpecificDetails(content, colors) : null}

          {/* Removed extraneous helper text ("New post", "Be the first to share") */}
        </View>

        {/* Comments Section */}
        {showComments && (
          <View 
            ref={commentsSectionRef}
            style={{
            paddingHorizontal: 16,
            paddingTop: 24,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16,
            }}>
              Comments ({commentCount})
            </Text>

            {/* Comments List */}
            {loadingComments ? (
              <View style={{
                padding: 20,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={{
                  color: colors.textSecondary,
                  fontSize: 14,
                  marginTop: 8,
                }}>
                  Loading comments...
                </Text>
              </View>
            ) : comments.length === 0 ? (
              <View style={{
                padding: 20,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Ionicons name="chatbubble-outline" size={32} color={colors.textSecondary} />
                <Text style={{
                  color: colors.textSecondary,
                  fontSize: 14,
                  marginTop: 8,
                  textAlign: 'center',
                }}>
                  No comments yet. Be the first to comment!
                </Text>
              </View>
            ) : (() => {
              // Separate parent comments and replies
              const parentComments = comments.filter(c => !c.parentCommentId);
              const repliesMap: { [key: string]: FeedComment[] } = {};
              comments.filter(c => c.parentCommentId).forEach(reply => {
                if (!repliesMap[reply.parentCommentId!]) {
                  repliesMap[reply.parentCommentId!] = [];
                }
                repliesMap[reply.parentCommentId!].push(reply);
              });

              const renderCommentItem = (item: FeedComment, isNested: boolean = false) => {
                const isOwnComment = item.userId === userId;
                const isEditing = editingCommentId === item.id;
                const replies = repliesMap[item.id] || [];
                
                return (
                  <View key={item.id}>
                    <View style={{
                      flexDirection: 'row',
                      marginBottom: 16,
                      paddingBottom: replies.length > 0 ? 0 : 16,
                      borderBottomWidth: replies.length > 0 ? 0 : 1,
                      borderBottomColor: colors.border,
                      paddingLeft: isNested ? 32 : 0,
                      backgroundColor: isNested ? colors.surfaceVariant + '40' : 'transparent',
                      borderRadius: isNested ? 8 : 0,
                      padding: isNested ? 8 : 0,
                    }}>
                      <Pressable onPress={() => navigation.navigate('MySpace', { userId: item.userId })}>
                        <UserAvatar
                          user={{
                            id: item.userId,
                            name: item.userName,
                            profilePicture: (item as any).userProfilePicture,
                            profileImage: (item as any).userProfileImage,
                            avatar: (item as any).userAvatar,
                          } as any}
                          size={40}
                          containerStyle={{ marginRight: 12 }}
                        />
                      </Pressable>
                      <View style={{ flex: 1 }}>
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 4,
                        }}>
                          <Pressable 
                            onPress={() => navigation.navigate('MySpace', { userId: item.userId })}
                            style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                          >
                            <Text style={{
                              fontSize: 14,
                              fontWeight: '600',
                              color: colors.textPrimary,
                              marginRight: 8,
                            }}>
                              {item.userName}
                            </Text>
                            <Text style={{
                              fontSize: 12,
                              color: colors.textSecondary,
                            }}>
                              {new Date(item.createdAt).toLocaleDateString()}
                            </Text>
                          </Pressable>
                          
                          {/* Edit/Delete buttons for own comments */}
                          {isOwnComment && !isEditing && (
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                              <Pressable
                                onPress={() => {
                                  setEditingCommentId(item.id);
                                  setEditingCommentText(item.content);
                                }}
                              >
                                <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                              </Pressable>
                              <Pressable
                                onLongPress={() => {
                                  Alert.alert(
                                    'Delete comment',
                                    'Are you sure you want to delete this comment?',
                                    [
                                      { text: 'Cancel', style: 'cancel' },
                                      { 
                                        text: 'Delete', 
                                        style: 'destructive', 
                                        onPress: async () => {
                                          try {
                                            await communityService.comments.deleteComment(item.id, contentType, contentId);
                                            setComments(prev => prev.filter(c => c.id !== item.id));
                                            setCommentCount(c => Math.max(0, c - 1));
                                          } catch (err) {
                                            devConsole.error('❌ Failed to delete comment:', err);
                                            Alert.alert('Error', 'Failed to delete comment');
                                          }
                                        }
                                      }
                                    ]
                                  );
                                }}
                              >
                                <Ionicons name="trash-outline" size={18} color={colors.error} />
                              </Pressable>
                            </View>
                          )}
                        </View>
                        
                        {isEditing ? (
                          <View>
                            <TextInput
                              style={{
                                backgroundColor: colors.surfaceVariant,
                                borderRadius: 8,
                                padding: 12,
                                fontSize: 14,
                                color: colors.textPrimary,
                                borderWidth: 1,
                                borderColor: colors.border,
                                minHeight: 60,
                                textAlignVertical: 'top',
                              }}
                              value={editingCommentText}
                              onChangeText={setEditingCommentText}
                              multiline
                              autoFocus
                              maxLength={500}
                            />
                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, justifyContent: 'flex-end' }}>
                              <Pressable
                                onPress={() => {
                                  setEditingCommentId(null);
                                  setEditingCommentText('');
                                }}
                                style={{
                                  paddingHorizontal: 16,
                                  paddingVertical: 8,
                                  borderRadius: 8,
                                  backgroundColor: colors.surfaceVariant,
                                }}
                              >
                                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
                              </Pressable>
                              <Pressable
                                onPress={async () => {
                                  try {
                                    await handleEditComment(item.id, editingCommentText);
                                    setEditingCommentId(null);
                                    setEditingCommentText('');
                                  } catch (err) {
                                    // Error already handled in handleEditComment
                                  }
                                }}
                                style={{
                                  paddingHorizontal: 16,
                                  paddingVertical: 8,
                                  borderRadius: 8,
                                  backgroundColor: editingCommentText.trim() ? colors.primary : colors.surfaceVariant,
                                }}
                                disabled={!editingCommentText.trim()}
                              >
                                <Text style={{ 
                                  color: editingCommentText.trim() ? '#fff' : colors.textTertiary, 
                                  fontWeight: '600' 
                                }}>
                                  Save
                                </Text>
                              </Pressable>
                            </View>
                          </View>
                        ) : (
                          <>
                            <Text style={{
                              fontSize: 14,
                              color: colors.textPrimary,
                              lineHeight: 20,
                            }}>
                              {item.content}
                            </Text>
                            
                            {/* Like and Reply buttons */}
                            <View style={{ flexDirection: 'row', marginTop: 8, alignItems: 'center', gap: 16 }}>
                              {/* Like Comment Button */}
                              <Pressable
                                onPress={() => handleLikeComment(item.id)}
                                style={{ flexDirection: 'row', alignItems: 'center' }}
                              >
                                <Ionicons 
                                  name={item.userLiked || (item as any).isLiked ? 'heart' : 'heart-outline'} 
                                  size={16} 
                                  color={item.userLiked || (item as any).isLiked ? colors.error : colors.textSecondary} 
                                />
                                {item.likes !== undefined && item.likes > 0 && (
                                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginLeft: 4 }}>
                                    {item.likes}
                                  </Text>
                                )}
                              </Pressable>
                              
                              {/* Reply button (only for non-nested comments) */}
                              {!isNested && (
                                <Pressable
                                  onPress={() => handleReplyToComment(item)}
                                  style={{ flexDirection: 'row', alignItems: 'center' }}
                                >
                                  <Ionicons name="chatbubble-outline" size={14} color={colors.textSecondary} />
                                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginLeft: 4 }}>
                                    Reply {replies.length > 0 && `(${replies.length})`}
                                  </Text>
                                </Pressable>
                              )}
                            </View>
                          </>
                        )}
                      </View>
                    </View>
                    
                    {/* Render nested replies */}
                    {replies.length > 0 && !isNested && (
                      <View style={{ marginLeft: 52, marginTop: -16, marginBottom: 16 }}>
                        {replies.map(reply => renderCommentItem(reply, true))}
                      </View>
                    )}
                  </View>
                );
              };

              return (
                <OptimizedFlatList
                  data={parentComments}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => renderCommentItem(item, false)}
                  scrollEnabled={false}
                />
              );
            })()}

            {/* Comment Input */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: 16,
              paddingTop: 16,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}>
              <UserAvatar
                user={currentUser as any}
                size={40}
                containerStyle={{ marginRight: 12 }}
              />
              <TextInput
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 20,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  fontSize: 14,
                  color: colors.textPrimary,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
                placeholder="Add a comment..."
                placeholderTextColor={colors.textSecondary}
                value={newComment}
                onChangeText={setNewComment}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                style={{
                  marginLeft: 8,
                  padding: 8,
                  borderRadius: 20,
                  backgroundColor: newComment.trim() ? colors.primary : colors.surface,
                }}
                onPress={handlePostComment}
                disabled={!newComment.trim() || isPostingComment}
              >
                {isPostingComment ? (
                  <ActivityIndicator size="small" color={colors.textInverse} />
                ) : (
                  <Ionicons
                    name="send"
                    size={16}
                    color={newComment.trim() ? colors.textInverse : colors.textSecondary}
                  />
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Action Bar - Fixed */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 12,
        paddingBottom: Math.max(insets?.bottom || 0, 16),
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.background,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 8,
      }}>
        {/* User Avatar */}
        <Pressable onPress={handleViewProfile}>
          <UserAvatar
            user={{
              id: (content as any).userId || (content as any).author?.id || (content as any).sellerId || (content as any).ownerId,
              name: (content as any).userName || (content as any).author?.name || (content as any).sellerName || (content as any).ownerName,
              profilePicture: (content as any).userProfilePicture || (content as any).userAvatar || (content as any).author?.avatar || (content as any).sellerAvatar || (content as any).userImage,
              profileImage: (content as any).userProfileImage,
              avatar: (content as any).userAvatar,
            } as any}
            size={48}
          />
        </Pressable>

        {/* Like Button */}
        <Pressable onPress={handleLike}>
          <Animated.View style={[likeAnimatedStyle, { flexDirection: 'row', alignItems: 'center' }]}>
            <Ionicons 
              name={isLiked ? 'heart' : 'heart-outline'} 
              size={28} 
              color={isLiked ? colors.error : colors.textSecondary} 
            />
            <Text style={{ marginLeft: 6, color: colors.textPrimary, fontSize: 14, fontWeight: '600' }}>{likeCount}</Text>
          </Animated.View>
        </Pressable>

        {/* Comment Button */}
        <Pressable 
          onPress={() => {
            setShowComments(!showComments);
            if (!showComments) {
              // Scroll to comments after a brief delay
              setTimeout(() => {
                if (commentsSectionRef.current && scrollViewRef.current) {
                  commentsSectionRef.current.measure((x, y, width, height, pageX, pageY) => {
                    if (scrollViewRef.current) {
                      scrollViewRef.current.scrollTo({ y: pageY - 100, animated: true });
                    }
                  });
                }
              }, 300);
            }
          }}
          style={{ position: 'relative' }}
        >
          <Ionicons 
            name="chatbubble-outline" 
            size={28} 
            color={showComments ? colors.primary : colors.textSecondary} 
          />
          {commentCount > 0 && (
            <View style={{
              position: 'absolute',
              top: -4,
              right: -4,
              backgroundColor: colors.error,
              borderRadius: 10,
              minWidth: 20,
              height: 20,
              paddingHorizontal: 6,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Text style={{
                fontSize: 10,
                fontWeight: 'bold',
                color: '#fff',
              }}>
                {commentCount > 99 ? '99+' : commentCount}
              </Text>
            </View>
          )}
        </Pressable>

        {/* Message Button - Only for non-own content */}
        {!isOwnContent && (
          <Pressable onPress={handleMessage}>
            <Ionicons 
              name="mail-outline" 
              size={28} 
              color={colors.primary} 
            />
          </Pressable>
        )}

        {/* Save Button */}
        <Pressable onPress={handleSave}>
          <Animated.View style={saveAnimatedStyle}>
            <Ionicons 
              name={isSaved ? 'bookmark' : 'bookmark-outline'} 
              size={28} 
              color={isSaved ? colors.success : colors.textSecondary} 
            />
          </Animated.View>
        </Pressable>

        {/* Share Button */}
        <Pressable onPress={handleShare}>
          <Ionicons 
            name="share-outline" 
            size={28} 
            color={colors.textSecondary} 
          />
        </Pressable>

        {/* Report Button - Only for non-own content */}
        {!isOwnContent && (
          <Pressable onPress={handleReport}>
            <Ionicons 
              name="flag-outline" 
              size={28} 
              color={colors.textSecondary} 
            />
          </Pressable>
        )}
      </View>

  {/* Image Preview Modal */}
  <Modal
    visible={imagePreviewVisible}
    transparent={true}
    animationType="fade"
    onRequestClose={() => setImagePreviewVisible(false)}
  >
    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center' }}>
      <TouchableOpacity
        onPress={() => setImagePreviewVisible(false)}
        style={{ position: 'absolute', top: 48, right: 24, padding: 8 }}
        accessibilityLabel="Close image preview"
      >
        <Ionicons name="close" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      {imagePreviewList[imagePreviewIndex] && (
        <Image
          source={{ uri: imagePreviewList[imagePreviewIndex] }}
          style={{ width: '92%', height: '70%', resizeMode: 'contain' }}
        />
      )}

      <View style={{ position: 'absolute', width: '100%', height: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable
          onPress={() => setImagePreviewIndex(i => Math.max(0, i - 1))}
          style={{ width: '30%', height: '100%' }}
          accessibilityLabel="Previous image"
        />
        <Pressable
          onPress={() => setImagePreviewIndex(i => Math.min(imagePreviewList.length - 1, i + 1))}
          style={{ width: '30%', height: '100%' }}
          accessibilityLabel="Next image"
        />
      </View>
    </View>
  </Modal>

      {/* Share Modal */}
      <ShareModal
        visible={showShareModal}
        item={content as any}
        itemType={contentType as any}
        onClose={() => setShowShareModal(false)}
      />

      {/* Report Modal */}
      {showReportModal && (
        <Modal
          visible={showReportModal}
          transparent
          animationType="slide"
          onRequestClose={() => {
            setShowReportModal(false);
            setSelectedReportReason('');
            setReportDescription('');
          }}
        >
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
            onPress={() => {
              setShowReportModal(false);
              setSelectedReportReason('');
              setReportDescription('');
            }}
          >
            <Pressable
              style={{ 
                backgroundColor: colors.surface, 
                borderTopLeftRadius: 24, 
                borderTopRightRadius: 24, 
                padding: 20, 
                maxHeight: '80%',
              }}
              onPress={(e) => e.stopPropagation()}
            >
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary }}>
                    Report Content
                  </Text>
                  <Pressable
                    onPress={() => {
                      setShowReportModal(false);
                      setSelectedReportReason('');
                      setReportDescription('');
                    }}
                  >
                    <Ionicons name="close" size={24} color={colors.textSecondary} />
                  </Pressable>
                </View>
                
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 16 }}>
                  Help us understand the problem. Why are you reporting this content?
                </Text>
                
                {['Spam', 'Harassment or Bullying', 'Hate Speech', 'Inappropriate Content', 'Misinformation', 'Copyright Violation', 'Other'].map((reason) => (
                  <Pressable
                    key={reason}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      backgroundColor: selectedReportReason === reason ? colors.primary + '15' : colors.surfaceVariant,
                      marginBottom: 10,
                      borderWidth: 1,
                      borderColor: selectedReportReason === reason ? colors.primary : colors.border,
                    }}
                    onPress={() => setSelectedReportReason(reason)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '500' }}>{reason}</Text>
                      {selectedReportReason === reason && (
                        <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                      )}
                    </View>
                  </Pressable>
                ))}
                
                {selectedReportReason && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                      Additional Details (Optional)
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: colors.surfaceVariant,
                        borderRadius: 12,
                        padding: 12,
                        color: colors.textPrimary,
                        fontSize: 14,
                        minHeight: 100,
                        textAlignVertical: 'top',
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                      placeholder="Provide more context about your report..."
                      placeholderTextColor={colors.textTertiary}
                      value={reportDescription}
                      onChangeText={setReportDescription}
                      multiline
                      maxLength={500}
                    />
                    <Text style={{ fontSize: 12, color: colors.textTertiary, marginTop: 4, textAlign: 'right' }}>
                      {reportDescription.length}/500
                    </Text>
                  </View>
                )}
                
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 24, marginBottom: 8 }}>
                  <Pressable
                    style={{ 
                      flex: 1, 
                      padding: 14, 
                      borderRadius: 12, 
                      backgroundColor: colors.surfaceVariant,
                      alignItems: 'center',
                    }}
                    onPress={() => {
                      setShowReportModal(false);
                      setSelectedReportReason('');
                      setReportDescription('');
                    }}
                  >
                    <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '600' }}>Cancel</Text>
                  </Pressable>
                  
                  <Pressable
                    style={{ 
                      flex: 1, 
                      padding: 14, 
                      borderRadius: 12, 
                      backgroundColor: selectedReportReason ? colors.error : colors.surfaceVariant,
                      alignItems: 'center',
                    }}
                    onPress={handleConfirmReport}
                    disabled={!selectedReportReason}
                  >
                    <Text style={{ 
                      color: selectedReportReason ? '#fff' : colors.textTertiary, 
                      fontSize: 16, 
                      fontWeight: '600' 
                    }}>
                      Submit Report
                    </Text>
                  </Pressable>
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
});

export default UnifiedCommunityDetailScreen;