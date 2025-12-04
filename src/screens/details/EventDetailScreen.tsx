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
import { CommunityEvent } from '../../types';
import { UnifiedCommunityService } from '../../services/UnifiedCommunityService';
import { BoldCard, BoldActionButton } from '../../components/UIComponents';
import { handleContactAction, handleShareAction, handleReportAction, createShareContent, getContactInfo } from '../../utils/detailScreenUtils';
import Animated, { FadeInUp } from 'react-native-reanimated';
// Optimized imports to avoid Metro resolver warnings
import { isAfter } from 'date-fns/isAfter';
import { isBefore } from 'date-fns/isBefore';
import { formatPostDate, formatEventDate, formatEventTime } from '../../utils/dateUtils';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type EventDetailRouteProp = RouteProp<RootStackParamList, 'EventDetail'>;

interface EventDetailScreenProps {
  navigation: NavigationProp;
  route: EventDetailRouteProp;
}

export default function EventDetailScreen({ navigation, route }: EventDetailScreenProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useUserStore();
  const [event, setEvent] = useState<CommunityEvent | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<'going' | 'maybe' | 'not_going' | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const { eventId } = route.params;

  useEffect(() => {
    loadEventDetails();
  }, [eventId]);

  const loadEventDetails = async () => {
    try {
      setIsLoading(true);
      const communityService = UnifiedCommunityService.getInstance();
      
      // Load event details
      const eventData = await communityService.getCommunityEvent(eventId);
      setEvent(eventData);
      
      // Check if user has saved/liked this event
      if (currentUser) {
        setIsSaved(eventData?.userSaved || false);
        setIsLiked(eventData?.userLiked || false);
        setRsvpStatus(eventData?.userRsvp || null);
      }
    } catch (error) {
      console.error('Error loading event details:', error);
      Alert.alert('Error', 'Failed to load event details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadEventDetails();
    setRefreshing(false);
  };

  const handleLike = async () => {
    if (!event || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newLikedState = !isLiked;
      
      if (newLikedState) {
        await communityService.likeCommunityEvent(eventId, currentUser.id);
      } else {
        await communityService.unlikeCommunityEvent(eventId, currentUser.id);
      }
      
      setIsLiked(newLikedState);
      setEvent(prev => prev ? {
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
    if (!event || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newSavedState = !isSaved;
      
      if (newSavedState) {
        await communityService.saveCommunityEvent(eventId, currentUser.id);
      } else {
        await communityService.unsaveCommunityEvent(eventId, currentUser.id);
      }
      
      setIsSaved(newSavedState);
    } catch (error) {
      console.error('Error toggling save:', error);
      Alert.alert('Error', 'Failed to update save status');
    }
  };

  const handleRSVP = (status: 'going' | 'maybe' | 'not_going') => {
    if (!event || !currentUser) return;
    
    Alert.alert(
      'RSVP to Event',
      `Are you sure you want to RSVP as "${status.replace('_', ' ')}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => updateRSVP(status) }
      ]
    );
  };

  const updateRSVP = async (status: 'going' | 'maybe' | 'not_going') => {
    if (!event || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      await communityService.updateEventRSVP(eventId, currentUser.id, status);
      
      setRsvpStatus(status);
      setEvent(prev => prev ? {
        ...prev,
        userRsvp: status,
        attendees: status === 'going' ? prev.attendees + 1 : prev.attendees,
        maybeAttendees: status === 'maybe' ? prev.maybeAttendees + 1 : prev.maybeAttendees,
      } : null);
      
      Alert.alert('Success', `You have RSVP'd as ${status.replace('_', ' ')}`);
    } catch (error) {
      console.error('Error updating RSVP:', error);
      Alert.alert('Error', 'Failed to update RSVP status');
    }
  };

  const handleShare = async () => {
    if (!event) return;
    
    try {
      const shareData = createShareContent(
        'event',
        event.id,
        event.title,
        event.description,
        event.images?.[0]
      );
      await handleShareAction(shareData);
    } catch (error) {
      console.error('Error sharing event:', error);
      Alert.alert('Error', 'Failed to share event');
    }
  };

  const handleReport = async () => {
    if (!event || !currentUser) return;
    
    try {
      await handleReportAction(
        event.id,
        'event',
        event.title,
        currentUser.id,
        currentUser.name || 'Anonymous'
      );
    } catch (error) {
      console.error('Error reporting event:', error);
      Alert.alert('Error', 'Failed to report event');
    }
  };

  const renderImageGallery = () => {
    if (!event?.images || event.images.length === 0) return null;
    
    return (
      <View style={{ marginVertical: 16 }}>
        <FlatList
          data={event.images}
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
        {event.images.length > 1 && (
          <View style={{
            flexDirection: 'row',
            justifyContent: 'center',
            marginTop: 12,
          }}>
            {event.images.map((_, index) => (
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

  const renderEventStatus = () => {
    if (!event) return null;
    
    const now = new Date();
    const eventDate = new Date(event.date);
    const isUpcoming = isAfter(eventDate, now);
    const isPast = isBefore(eventDate, now);
    
    let statusColor = colors.textSecondary;
    let statusText = 'Unknown';
    
    if (isPast) {
      statusColor = colors.textSecondary;
      statusText = 'Past Event';
    } else if (isUpcoming) {
      statusColor = colors.success;
      statusText = 'Upcoming';
    }
    
    return (
      <View style={{
        backgroundColor: statusColor + '20',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        alignSelf: 'flex-start',
        marginBottom: 16,
      }}>
        <Text style={{
          fontSize: 12,
          color: statusColor,
          fontWeight: '600',
        }}>
          {statusText}
        </Text>
      </View>
    );
  };

  const renderAttendees = () => {
    if (!event) return null;
    
    return (
      <View style={{ marginBottom: 16 }}>
        <Text style={{
          fontSize: 18,
          fontWeight: '600',
          color: colors.textPrimary,
          marginBottom: 12,
        }}>
          Attendees
        </Text>
        
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          backgroundColor: colors.surface,
          padding: 16,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
        }}>
          <View style={{ alignItems: 'center' }}>
            <Text style={{
              fontSize: 24,
              fontWeight: '700',
              color: colors.success,
            }}>
              {event.attendees}
            </Text>
            <Text style={{
              fontSize: 12,
              color: colors.textSecondary,
            }}>
              Going
            </Text>
          </View>
          
          <View style={{ alignItems: 'center' }}>
            <Text style={{
              fontSize: 24,
              fontWeight: '700',
              color: colors.warning,
            }}>
              {event.maybeAttendees}
            </Text>
            <Text style={{
              fontSize: 12,
              color: colors.textSecondary,
            }}>
              Maybe
            </Text>
          </View>
          
          <View style={{ alignItems: 'center' }}>
            <Text style={{
              fontSize: 24,
              fontWeight: '700',
              color: colors.textPrimary,
            }}>
              {event.maxAttendees || '∞'}
            </Text>
            <Text style={{
              fontSize: 12,
              color: colors.textSecondary,
            }}>
              Max
            </Text>
          </View>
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
        <Text style={{ color: colors.textPrimary }}>Loading event details...</Text>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Ionicons name="calendar-outline" size={64} color={colors.textSecondary} />
        <Text style={{
          fontSize: 18,
          color: colors.textSecondary,
          marginTop: 16,
        }}>
          Event not found
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Event Details"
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

        {/* Event Content */}
        <BoldCard color={colors.surface} style={{ margin: 16, marginBottom: 0 }}>
          {/* Organizer Info */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Image
              source={{ uri: event.organizerProfilePicture || 'https://via.placeholder.com/50' }}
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
                {event.organizerName}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
              }}>
                {formatPostDate(event.createdAt)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Ionicons name="star" size={12} color="#F59E0B" />
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginLeft: 4,
                }}>
                  {event.organizerRating?.toFixed(1) || 'New organizer'}
                </Text>
              </View>
            </View>
          </View>

          {/* Event Status */}
          {renderEventStatus()}

          {/* Event Title */}
          <Text style={{
            fontSize: 24,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 8,
          }}>
            {event.title}
          </Text>

          {/* Event Description */}
          <Text style={{
            fontSize: 16,
            color: colors.textPrimary,
            lineHeight: 24,
            marginBottom: 16,
          }}>
            {event.description}
          </Text>

          {/* Event Details */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 12,
            }}>
              Event Details
            </Text>
            
            <View style={{ gap: 12 }}>
              {/* Date & Time */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}>
                <Ionicons name="calendar-outline" size={16} color={colors.primary} />
                <Text style={{
                  fontSize: 14,
                  color: colors.textPrimary,
                  marginLeft: 8,
                  flex: 1,
                }}>
                  {formatEventDate(event.date)}
                </Text>
              </View>
              
              {/* Time */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}>
                <Ionicons name="time-outline" size={16} color={colors.primary} />
                <Text style={{
                  fontSize: 14,
                  color: colors.textPrimary,
                  marginLeft: 8,
                  flex: 1,
                }}>
                  {formatEventTime(event.date)} - {formatEventTime(event.endDate)}
                </Text>
              </View>
              
              {/* Location */}
              {event.location && (
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}>
                  <Ionicons name="location-outline" size={16} color={colors.primary} />
                  <Text style={{
                    fontSize: 14,
                    color: colors.textPrimary,
                    marginLeft: 8,
                    flex: 1,
                  }}>
                    {event.location}
                  </Text>
                </View>
              )}
              
              {/* Category */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}>
                <Ionicons name="pricetag-outline" size={16} color={colors.primary} />
                <Text style={{
                  fontSize: 14,
                  color: colors.textPrimary,
                  marginLeft: 8,
                  flex: 1,
                }}>
                  {event.category}
                </Text>
              </View>
            </View>
          </View>

          {/* Attendees */}
          {renderAttendees()}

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
              {event.views} views
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              {event.shares} shares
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
        
        {/* RSVP Buttons */}
        <View style={{ marginTop: 12, flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title="Going"
              icon="checkmark-circle-outline"
              variant={rsvpStatus === 'going' ? 'success' : 'accent'}
              size="small"
              onPress={() => handleRSVP('going')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title="Maybe"
              icon="help-circle-outline"
              variant={rsvpStatus === 'maybe' ? 'warning' : 'accent'}
              size="small"
              onPress={() => handleRSVP('maybe')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title="Not Going"
              icon="close-circle-outline"
              variant={rsvpStatus === 'not_going' ? 'error' : 'accent'}
              size="small"
              onPress={() => handleRSVP('not_going')}
            />
          </View>
        </View>
      </View>
    </View>
  );
}
