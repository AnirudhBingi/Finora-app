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
  // Memoized to prevent excessive re-renders
  const renderContentSpecificDetails = useCallback((content: CommunityContent, colors: any) => {
    // Reduced logging - only log on first render or when content changes significantly
    if (__DEV__) {
      devConsole.log('🔍 renderContentSpecificDetails called');
    }
    
    if (isCommunityPost(content)) {
      if (__DEV__) {
        devConsole.log('📝 Rendering community post');
      }
      return (
        <View>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>
            {content.title}
          </Text>
          <Text style={{ fontSize: 15, color: colors.textPrimary, lineHeight: 22, marginBottom: 16 }}>
            {content.content}
          </Text>
          {renderImages((content as any).photos || (content as any).images || [], colors)}
        </View>
      );
    }
    
    if (isMarketplaceItem(content)) {
      if (__DEV__) {
        devConsole.log('🛒 Rendering marketplace item');
      }
      return (
        <View>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>
            {content.title}
          </Text>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.primary, marginBottom: 8 }}>
            ${content.price}
          </Text>
          <Text style={{ fontSize: 15, color: colors.textPrimary, lineHeight: 22, marginBottom: 16 }}>
            {content.description}
          </Text>
          {renderImages((content as any).photos || (content as any).images || [], colors)}
        </View>
      );
    }
    
    if (isRoomListing(content)) {
      if (__DEV__) {
        devConsole.log('🏠 Rendering room listing');
      }
      return (
        <View>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>
            {content.title}
          </Text>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.primary, marginBottom: 8 }}>
            ${content.rent}/month
          </Text>
          <Text style={{ fontSize: 15, color: colors.textPrimary, lineHeight: 22, marginBottom: 16 }}>
            {content.description}
          </Text>
          {renderImages((content as any).photos || (content as any).images || [], colors)}
        </View>
      );
    }
    
    if (isRoommateSearch(content)) {
      if (__DEV__) {
        devConsole.log('👥 Rendering roommate search');
      }
      return (
        <View>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>
            {content.title}
          </Text>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.primary, marginBottom: 8 }}>
            Budget: ${(content.budget as any).min}-${(content.budget as any).max}/month
          </Text>
          <Text style={{ fontSize: 15, color: colors.textPrimary, lineHeight: 22, marginBottom: 16 }}>
            {content.description}
          </Text>
          {renderImages((content as any).photos || (content as any).images || [], colors)}
        </View>
      );
    }
    
    if (isCommunityEvent(content)) {
      if (__DEV__) {
        devConsole.log('🎉 Rendering community event');
      }
      return (
        <View>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 8 }}>
            {content.title}
          </Text>
          <Text style={{ fontSize: 15, color: colors.textPrimary, lineHeight: 22, marginBottom: 16 }}>
            {content.description}
          </Text>
          {renderImages((content as any).photos || (content as any).images || [], colors)}
        </View>
      );
    }
    
    // Fallback for unknown content types
    if (__DEV__) {
      devConsole.log('❓ Rendering unknown content type');
    }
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
  }, []);
  
  // ✅ Comment state
  const [newComment, setNewComment] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [likeCount, setLikeCount] = useState<number>(0);
  const [commentCount, setCommentCount] = useState<number>(0);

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

  // Post comment function - uses unified comment submission
  const handlePostComment = async () => {
    if (!newComment.trim() || !content || !userId || isPostingComment) return;
    
    setIsPostingComment(true);
    try {
      // ✅ Use unified comment submission helper for consistency
      const { submitCommentUnified } = await import('../../utils/communityCommentHelpers');
      const result = await submitCommentUnified(contentId, contentType, newComment.trim());
      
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
      
      setComments(prev => [newCommentData, ...prev]);
      setCommentCount((c) => c + 1); // Optimistic count
      setNewComment('');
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

    } catch (error) {
      devConsole.error('❌ Failed to load content details:', error);
      Alert.alert('Error', 'Failed to load content details. Please try again.');
    } finally {
      setIsLoading(false);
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

  const handleShare = async () => {
    if (!content) return;
    setShowShareModal(true);
  };

  const handleReport = async () => {
    if (!content || !currentUser) return;
    setShowReportModal(true);
  };

  const handleConfirmReport = async (reason: string, description: string) => {
    if (!content || !currentUser) return;
    
    try {
      const contentTitle = getContentTitle(content);
      await advancedFeaturesService.utilities.media.reporting.reportContent({
        contentId: contentId,
        contentType: contentType,
        reporterId: currentUser?.id || 'anonymous',
        reporterName: currentUser?.name || 'Community member',
        contentTitle,
        reportedUserId: (content as any).userId || (content as any).sellerId || (content as any).ownerId,
        reason,
        description: description || 'Content reported by user',
      });
      
      Alert.alert('Reported', 'Thank you for your report. Our team will review it shortly.');
      setShowReportModal(false);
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

  const handleMessage = () => {
    if (!content) return;
    navigation.navigate('Chat', {
      userId: (content as any).userId,
      userName: (content as any).userName || 'User',
      userAvatar: (content as any).userAvatar,
    });
  };

  devConsole.log('🔍 Render state:', { 
    isLoading, 
    content: content ? 'exists' : 'null',
    contentId, 
    contentType,
    contentTitle: content ? getContentTitle(content) : 'N/A'
  });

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
            ) : (
              <OptimizedFlatList
                data={comments}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <Pressable
                    onLongPress={() => {
                      if (item.userId !== userId) return;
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
                                const services = communityService;
                                await services.comments.deleteComment(item.id, contentType, contentId);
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
                    style={{
                    flexDirection: 'row',
                    marginBottom: 16,
                    paddingBottom: 16,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  }}
                  >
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
                    <View style={{ flex: 1 }}>
                      <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginBottom: 4,
                      }}>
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
                      </View>
                      <Text style={{
                        fontSize: 14,
                        color: colors.textPrimary,
                        lineHeight: 20,
                      }}>
                        {item.content}
                      </Text>
                    </View>
                  </Pressable>
                )}
                scrollEnabled={false}
              />
            )}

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
        <Pressable onPress={() => setShowComments(!showComments)}>
          <Ionicons 
            name="chatbubble-outline" 
            size={28} 
            color={showComments ? colors.primary : colors.textSecondary} 
          />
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
          animationType="fade"
          onRequestClose={() => setShowReportModal(false)}
        >
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}
            onPress={() => setShowReportModal(false)}
          >
            <Pressable
              style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 20, width: '80%' }}
              onPress={(e) => e.stopPropagation()}
            >
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 16 }}>
                Report Content
              </Text>
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 20 }}>
                Why are you reporting this content?
              </Text>
              {['Spam', 'Inappropriate', 'Misinformation', 'Other'].map((reason) => (
                <Pressable
                  key={reason}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    backgroundColor: colors.background,
                    marginBottom: 8,
                  }}
                  onPress={() => {
                    handleConfirmReport(reason, '');
                    setShowReportModal(false);
                  }}
                >
                  <Text style={{ color: colors.textPrimary, fontSize: 15 }}>{reason}</Text>
                </Pressable>
              ))}
              <Pressable
                style={{ marginTop: 12, padding: 12, alignItems: 'center' }}
                onPress={() => setShowReportModal(false)}
              >
                <Text style={{ color: colors.textSecondary }}>Cancel</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
});

export default UnifiedCommunityDetailScreen;