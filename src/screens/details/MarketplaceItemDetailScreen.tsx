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
import { useTheme } from '../../context/ThemeContext';
import { getPresetColor } from '../../utils/darkModeColors';
import { useUserStore } from '../../state/useUserStore';
import { MarketplaceItem } from '../../types';
import { UnifiedCommunityService } from '../../services/UnifiedCommunityService';
import { BoldCard, BoldActionButton } from '../../components/UIComponents';
import { handleContactAction, handleShareAction, handleReportAction, createShareContent, getContactInfo } from '../../utils/detailScreenUtils';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { formatPostDate } from '../../utils/dateUtils';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type MarketplaceItemDetailRouteProp = RouteProp<RootStackParamList, 'MarketplaceItemDetail'>;

interface MarketplaceItemDetailScreenProps {
  navigation: NavigationProp;
  route: MarketplaceItemDetailRouteProp;
}

export default function MarketplaceItemDetailScreen({ navigation, route }: MarketplaceItemDetailScreenProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useUserStore();
  const [item, setItem] = useState<MarketplaceItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const { itemId } = route.params;

  useEffect(() => {
    loadItemDetails();
  }, [itemId]);

  const loadItemDetails = async () => {
    try {
      setIsLoading(true);
      const communityService = UnifiedCommunityService.getInstance();
      
      // Load item details
      const itemData = await communityService.getMarketplaceItem(itemId);
      setItem(itemData);
      
      // Check if user has saved/liked this item
      if (currentUser) {
        setIsSaved(itemData?.userSaved || false);
        setIsLiked(itemData?.userLiked || false);
      }
    } catch (error) {
      console.error('Error loading item details:', error);
      Alert.alert('Error', 'Failed to load item details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadItemDetails();
    setRefreshing(false);
  };

  const handleLike = async () => {
    if (!item || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newLikedState = !isLiked;
      
      if (newLikedState) {
        await communityService.likeMarketplaceItem(itemId, currentUser.id);
      } else {
        await communityService.unlikeMarketplaceItem(itemId, currentUser.id);
      }
      
      setIsLiked(newLikedState);
      setItem(prev => prev ? {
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
    if (!item || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newSavedState = !isSaved;
      
      if (newSavedState) {
        await communityService.saveMarketplaceItem(itemId, currentUser.id);
      } else {
        await communityService.unsaveMarketplaceItem(itemId, currentUser.id);
      }
      
      setIsSaved(newSavedState);
    } catch (error) {
      console.error('Error toggling save:', error);
      Alert.alert('Error', 'Failed to update save status');
    }
  };

  const handleContact = async () => {
    if (!item || !currentUser) return;
    
    try {
      const contactInfo = await getContactInfo(item.sellerId);
      if (contactInfo) {
        await handleContactAction(contactInfo, currentUser.name || 'Anonymous');
      } else {
        Alert.alert('Error', 'Unable to get seller contact information');
      }
    } catch (error) {
      console.error('Error handling contact:', error);
      Alert.alert('Error', 'Failed to get contact information');
    }
  };

  const handleShare = async () => {
    if (!item) return;
    
    try {
      const shareData = createShareContent(
        'marketplace',
        item.id,
        item.title,
        item.description,
        item.images?.[0]
      );
      await handleShareAction(shareData);
    } catch (error) {
      console.error('Error sharing item:', error);
      Alert.alert('Error', 'Failed to share item');
    }
  };

  const handleReport = async () => {
    if (!item || !currentUser) return;
    
    try {
      await handleReportAction(
        item.id,
        'marketplace',
        item.title,
        currentUser.id,
        currentUser.name || 'Anonymous'
      );
    } catch (error) {
      console.error('Error reporting item:', error);
      Alert.alert('Error', 'Failed to report item');
    }
  };

  const renderImageGallery = () => {
    if (!item?.images || item.images.length === 0) return null;
    
    return (
      <View style={{ marginVertical: 16 }}>
        <FlatList
          data={item.images}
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
        {item.images.length > 1 && (
          <View style={{
            flexDirection: 'row',
            justifyContent: 'center',
            marginTop: 12,
          }}>
            {item.images.map((_, index) => (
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

  const renderSimilarItems = () => {
    // TODO: Implement similar items functionality
    return null;
  };

  if (isLoading) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Text style={{ color: colors.textPrimary }}>Loading item...</Text>
      </View>
    );
  }

  if (!item) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Ionicons name="bag-outline" size={64} color={colors.textSecondary} />
        <Text style={{
          fontSize: 18,
          color: colors.textSecondary,
          marginTop: 16,
        }}>
          Item not found
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Image Gallery with Floating Buttons - SettleUp Style */}
        <View style={{ position: 'relative' }}>
          {renderImageGallery()}
          
          {/* Floating Back Button - SettleUp Style */}
          <Pressable 
            onPress={() => navigation.goBack()} 
            style={({ pressed }) => [
              {
                position: 'absolute',
                top: Math.max(insets.top, 25) + 8,  // SettleUp positioning
                left: 16,
                padding: 12,                         // SettleUp measurement
                borderRadius: 20,                    // SettleUp measurement
                backgroundColor: pressed ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.5)',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 5,
              }
            ]}
          >
            <Ionicons name="arrow-back" size={22} color="white" />  {/* SettleUp size: 22px */}
          </Pressable>
          
          {/* Floating Save Button - SettleUp Style */}
          <Pressable 
            onPress={handleSave} 
            style={({ pressed }) => [
              {
                position: 'absolute',
                top: Math.max(insets.top, 25) + 8,
                right: 16,
                padding: 12,
                borderRadius: 20,
                backgroundColor: pressed ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.5)',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 5,
              }
            ]}
          >
            <Ionicons 
              name={isSaved ? 'bookmark' : 'bookmark-outline'} 
              size={22} 
              color="white" 
            />
          </Pressable>
        </View>

        {/* Item Content */}
        <BoldCard color={colors.surface} style={{ margin: 16, marginBottom: 0 }}>
          {/* Seller Info */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Image
              source={{ uri: item.sellerProfilePicture || 'https://via.placeholder.com/50' }}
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
                {item.sellerName}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
              }}>
                {formatPostDate(item.createdAt)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Ionicons name="star" size={12} color={getPresetColor('warning', isDark)} />
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginLeft: 4,
                }}>
                  {item.sellerRating?.toFixed(1) || 'New seller'}
                </Text>
              </View>
            </View>
          </View>

          {/* Item Title */}
          <Text style={{
            fontSize: 24,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 8,
          }}>
            {item.title}
          </Text>

          {/* Price */}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 16 }}>
            <Text style={{
              fontSize: 28,
              fontWeight: '800',
              color: colors.primary,
            }}>
              ${item.price}
            </Text>
            {item.originalPrice && item.originalPrice > item.price && (
              <Text style={{
                fontSize: 16,
                color: colors.textSecondary,
                textDecorationLine: 'line-through',
                marginLeft: 8,
              }}>
                ${item.originalPrice}
              </Text>
            )}
          </View>

          {/* Item Description */}
          <Text style={{
            fontSize: 16,
            color: colors.textPrimary,
            lineHeight: 24,
            marginBottom: 16,
          }}>
            {item.description}
          </Text>

          {/* Item Details */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 12,
            }}>
              Item Details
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
                  {item.category}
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
                  {item.condition}
                </Text>
              </View>
              
              {item.brand && (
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
                    {item.brand}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Location */}
          {item.location && (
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
                {item.location.city}, {item.location.country}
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
              {item.views} views
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              {item.shares} shares
            </Text>
          </View>
        </BoldCard>

        {/* Similar Items */}
        {renderSimilarItems()}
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
          onPress={handleContact}
        />
      </View>
    </View>
  );
}
