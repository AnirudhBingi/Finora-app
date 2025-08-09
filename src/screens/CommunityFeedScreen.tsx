import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  RefreshControl,
  StyleSheet,
  Dimensions,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Share
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import { 
  CommunityPost, 
  FeedItem, 
  FeedComment, 
  CommunityEvent, 
  CommunityAnnouncement,
  CommunityMember,
  CommunityLeaderboard,
  RoomListing,
  MarketplaceItem,
  RoommateSearch
} from '../types';
import { CommunityFeedService } from '../services/communityFeedService';
import { FeedAlgorithmService } from '../services/feedAlgorithmService';
import { format } from 'date-fns';

const { width } = Dimensions.get('window');

function PostMediaPager({ images }: { images: string[] }) {
  const [index, setIndex] = useState(0);
  if (!images || images.length === 0) return null;
  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / e.nativeEvent.layoutMeasurement.width);
          if (i !== index) setIndex(i);
        }}
        scrollEventThrottle={16}
        style={{ width: '100%' }}
      >
        {images.map((uri, i) => (
          <Image key={`${uri}-${i}`} source={{ uri }} style={{ width: width - 32, height: 240, borderRadius: 12, marginRight: i === images.length - 1 ? 0 : 0 }} resizeMode="cover" />
        ))}
      </ScrollView>
      {images.length > 1 && (
        <View style={{ position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9999 }}>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{index + 1}/{images.length}</Text>
        </View>
      )}
    </View>
  );
}

export default function CommunityFeedScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { 
    currentUser, 
    settings, 
    feedItems,
    communityPosts,
    communityEvents,
    communityAnnouncements,
    communityMembers,
    communityLeaderboards,
    roomListings,
    marketplaceItems,
    roommateSearches
  } = useUserStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'feed' | 'members' | 'leaderboard' | 'marketplace' | 'rooms' | 'events' | 'requests'>('feed');
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [membersQuery, setMembersQuery] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [roomFilters, setRoomFilters] = useState<{ minRent?: string; maxRent?: string; roomType?: string; city?: string }>({});
  const [marketFilters, setMarketFilters] = useState<{ category?: string; minPrice?: string; maxPrice?: string }>({});
  
  // Demo-mode helpers
  const isDemoFeed = (communityPosts?.length || 0) === 0;
  const [demoCommentsByPostId, setDemoCommentsByPostId] = useState<Record<string, FeedComment[]>>({});
  
  // Create post form states
  const [postType, setPostType] = useState<CommunityPost['type']>('general');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postImages, setPostImages] = useState<string[]>([]);
  
  // Type-specific form fields
  const [accommodationRent, setAccommodationRent] = useState('');
  const [accommodationLeaseTerm, setAccommodationLeaseTerm] = useState('');
  const [accommodationRoomType, setAccommodationRoomType] = useState('');
  const [accommodationLocation, setAccommodationLocation] = useState('');
  
  const [marketplacePrice, setMarketplacePrice] = useState('');
  const [marketplaceCategory, setMarketplaceCategory] = useState('');
  const [marketplaceCondition, setMarketplaceCondition] = useState('');
  
  const [roommateBudget, setRoommateBudget] = useState('');
  const [roommateLocation, setRoommateLocation] = useState('');
  const [roommatePreferences, setRoommatePreferences] = useState('');
  
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventCapacity, setEventCapacity] = useState('');
  
  // Demo data for visual QA when backend lists are empty
  const [demoPosts, setDemoPosts] = useState<CommunityPost[]>([
    {
      id: 'demo-post-1',
      userId: 'u1',
      userName: 'Alex Johnson',
      userProfilePicture: 'https://i.pravatar.cc/100?img=12',
      userReliabilityScore: 0.9,
      type: 'general',
      title: 'Welcome to the neighborhood! 👋',
      content: 'Moving to Sunnyvale next week. Any recommendations for good coffee spots?',
      images: [],
      likes: 12,
      comments: 3,
      shares: 1,
      views: 87,
      userLiked: false,
      userCommented: false,
      userShared: false,
      tags: ['coffee', 'moving'],
      isActive: true,
      isVerified: false,
      status: 'active',
      flaggedBy: [],
      isPublic: true,
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    },
    {
      id: 'demo-post-2',
      userId: 'u2',
      userName: 'Priya Singh',
      userProfilePicture: 'https://i.pravatar.cc/100?img=32',
      userReliabilityScore: 0.86,
      type: 'marketplace',
      title: 'Selling standing desk',
      content: 'Fully adjustable, great condition. Pickup near N San Jose.',
      images: ['https://images.unsplash.com/photo-1527430253228-e93688616381?q=80&w=1200&auto=format&fit=crop'],
      likes: 8,
      comments: 2,
      shares: 0,
      views: 55,
      userLiked: false,
      userCommented: false,
      userShared: false,
      tags: ['desk', 'furniture'],
      isActive: true,
      isVerified: false,
      status: 'active',
      flaggedBy: [],
      isPublic: true,
      marketplaceDetails: { price: 120, currency: 'USD', category: 'furniture', condition: 'good', isNegotiable: true },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    },
  ]);
  const demoMembers: CommunityMember[] = [
    { id: 'm1', userId: 'u1', userName: 'Alex Johnson', profilePicture: 'https://i.pravatar.cc/100?img=12', preferences: { lookingFor: ['Roommate', 'Coffee Buddies'] } as any } as any,
    { id: 'm2', userId: 'u2', userName: 'Priya Singh', profilePicture: 'https://i.pravatar.cc/100?img=32', preferences: { lookingFor: ['Carpool'] } as any } as any,
    { id: 'm3', userId: 'u3', userName: 'Diego Ramirez', profilePicture: 'https://i.pravatar.cc/100?img=15', preferences: { lookingFor: ['Basketball'] } as any } as any,
  ];
  const demoLeaderboards: CommunityLeaderboard[] = [
    {
      id: 'lb1',
      title: 'Reliability',
      metric: 'score',
      period: 'monthly',
      entries: [
        { userId: 'u1', userName: 'Alex Johnson', score: 98 as any, reliabilityScore: 98 as any, rank: 1 } as any,
        { userId: 'u2', userName: 'Priya Singh', score: 95 as any, reliabilityScore: 95 as any, rank: 2 } as any,
        { userId: 'u3', userName: 'Diego Ramirez', score: 93 as any, reliabilityScore: 93 as any, rank: 3 } as any,
      ],
    } as any,
  ];
  const demoRooms: RoomListing[] = [
    { id: 'r1', title: 'Bright private room near SJSU', rent: 950 as any, roomType: 'private' as any, city: 'San Jose' } as any,
    { id: 'r2', title: 'Shared room in 2B2B', rent: 650 as any, roomType: 'shared' as any, city: 'Sunnyvale' } as any,
  ];
  const demoMarketplace: MarketplaceItem[] = [
    { id: 'mk1', title: 'Microwave - Like new', price: 40 as any, photos: ['https://images.unsplash.com/photo-1599148400620-4cb3b01d8b5b?q=80&w=1200&auto=format&fit=crop'] } as any,
    { id: 'mk2', title: 'Queen mattress', price: 120 as any, photos: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=1200&auto=format&fit=crop'] } as any,
  ];

  useEffect(() => {
    loadFeed();
    loadCommunityData();
    loadSavedPosts();
  }, []);

  const loadFeed = async () => {
    if (!currentUser) return;
    
    setRefreshing(true);
    try {
      // Load posts directly from CommunityFeedService
      const posts = await CommunityFeedService.getPosts();
      console.log('Loaded community posts:', posts.length);
    } catch (error) {
      console.error('Error loading feed:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const loadCommunityData = async () => {
    if (!currentUser) return;
    
    try {
      // Load community data from user store
      console.log('Loading community data...');
    } catch (error) {
      console.error('Error loading community data:', error);
    }
  };

  const loadSavedPosts = async () => {
    try {
      if (!currentUser) return;
      const ids = await CommunityFeedService.getSavedPostIds(currentUser.id);
      setSavedPostIds(ids);
    } catch (e) {
      // non-fatal
    }
  };

  const handleRefresh = () => {
    loadFeed();
  };

  const handleCreatePost = async () => {
    if (!currentUser || !postContent.trim()) {
      Alert.alert('Error', 'Please enter some content for your post');
      return;
    }

    try {
      const leaseMap = (raw: string): 'monthly' | '6_months' | '12_months' | 'flexible' => {
        const v = raw.toLowerCase();
        if (v.includes('6')) return '6_months';
        if (v.includes('12')) return '12_months';
        if (v.includes('month')) return 'monthly';
        return 'flexible';
      };
      const roomTypeMap = (raw: string): 'private' | 'shared' => raw.toLowerCase().includes('share') ? 'shared' : 'private';
      const mktCategoryMap = (raw: string): 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'other' => {
        const v = raw.toLowerCase();
        if (v.includes('furniture')) return 'furniture';
        if (v.includes('elect')) return 'electronics';
        if (v.includes('kitchen')) return 'kitchen';
        if (v.includes('bedding')) return 'bedding';
        if (v.includes('decor')) return 'decor';
        return 'other';
      };
      const conditionMap = (raw: string): 'new' | 'like_new' | 'good' | 'fair' | 'poor' => {
        const v = raw.toLowerCase();
        if (v.includes('new')) return v.includes('like') ? 'like_new' : 'new';
        if (v.includes('good')) return 'good';
        if (v.includes('fair')) return 'fair';
        if (v.includes('poor')) return 'poor';
        return 'good';
      };

      const newPost: Omit<CommunityPost, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        userProfilePicture: currentUser.profilePicture,
        userReliabilityScore: 0.8,
        type: postType,
        title: postTitle,
        content: postContent,
        images: [],
        likes: 0,
        comments: 0,
        shares: 0,
        views: 0,
        userLiked: false,
        userCommented: false,
        userShared: false,
        tags: [],
        isActive: true,
        isVerified: false,
        status: 'active',
        flaggedBy: [],
        isPublic: true,
        // Type-specific details
        accommodationDetails: postType === 'accommodation' ? {
          rent: parseFloat(accommodationRent) || 0,
          currency: 'USD',
          roomType: roomTypeMap(accommodationRoomType),
          availableFrom: new Date(),
          leaseTerm: leaseMap(accommodationLeaseTerm),
          utilities: parseFloat(accommodationRent) * 0.1 || 0,
          deposit: parseFloat(accommodationRent) || 0
        } : undefined,
        marketplaceDetails: postType === 'marketplace' ? {
          price: parseFloat(marketplacePrice) || 0,
          currency: 'USD',
          category: mktCategoryMap(marketplaceCategory),
          condition: conditionMap(marketplaceCondition),
          isNegotiable: true
        } : undefined,
        roommateSearchDetails: postType === 'roommate_search' ? {
          budget: { min: Math.max(0, (parseFloat(roommateBudget) || 0) * 0.8), max: (parseFloat(roommateBudget) || 0) * 1.2, currency: 'USD' },
          roommateCount: 1,
          moveInDate: new Date(),
          lifestyleTags: roommatePreferences ? roommatePreferences.split(',').map(s => s.trim()).filter(Boolean) : []
        } : undefined
      };

      const postId = await CommunityFeedService.createPost(newPost);
      if (postImages.length > 0) {
        await CommunityFeedService.uploadPostImagesFromUris(postImages, postId);
      }
      setShowCreateModal(false);
      resetForm();
      loadFeed();
      Alert.alert('Success', 'Post created successfully!');
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post. Please try again.');
    }
  };

  const handleSharePost = async (item: CommunityPost) => {
    try {
      const message = `${item.title ? `${item.title}\n` : ''}${item.content}\n\nOpen the app to view.`;
      await Share.share({ message });
      if (communityPosts && communityPosts.length > 0) {
        await CommunityFeedService.incrementPostShareCount(item.id);
        loadFeed();
      } else {
        setDemoPosts(list => list.map(p => p.id === item.id ? { ...p, shares: (p.shares || 0) + 1 } as CommunityPost : p));
      }
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  const handlePickImages = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'We need gallery access to attach photos.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 5,
        quality: 0.8
      });
      if (result.canceled) return;
      const uris = (result.assets || []).map(a => a.uri).filter(Boolean) as string[];
      setPostImages(prev => [...prev, ...uris].slice(0, 10));
    } catch (e) {
      Alert.alert('Error', 'Failed to pick images');
    }
  };

  const handleToggleSavePost = async (postId: string) => {
    if (!currentUser) return;
    const isSaved = savedPostIds.includes(postId);
    try {
      if (communityPosts && communityPosts.length === 0) {
        // Demo mode: just toggle locally
        setSavedPostIds(ids => isSaved ? ids.filter(id => id !== postId) : [...ids, postId]);
        return;
      }
      if (isSaved) {
        await CommunityFeedService.unsavePostForUser(currentUser.id, postId);
        setSavedPostIds(ids => ids.filter(id => id !== postId));
      } else {
        await CommunityFeedService.savePostForUser(currentUser.id, postId);
        setSavedPostIds(ids => [...ids, postId]);
      }
    } catch (e) {
      Alert.alert('Error', isSaved ? 'Unable to unsave post' : 'Unable to save post');
    }
  };

  const handleReportPost = async (postId: string) => {
    if (!currentUser) return;
    try {
      if (communityPosts && communityPosts.length === 0) {
        Alert.alert('Reported', 'Thanks for the report. (Demo)');
        return;
      }
      await CommunityFeedService.reportPost(postId, currentUser.id);
      Alert.alert('Reported', 'Thanks for the report. We will review this post.');
    } catch (e) {
      Alert.alert('Error', 'Failed to report post');
    }
  };

  const resetForm = () => {
    setPostTitle('');
    setPostContent('');
    setPostImages([]);
    setPostType('general');
    setAccommodationRent('');
    setAccommodationLeaseTerm('');
    setAccommodationRoomType('');
    setAccommodationLocation('');
    setMarketplacePrice('');
    setMarketplaceCategory('');
    setMarketplaceCondition('');
    setRoommateBudget('');
    setRoommateLocation('');
    setRoommatePreferences('');
    setEventDate('');
    setEventLocation('');
    setEventCapacity('');
  };

  const handleLikePost = async (postId: string) => {
    if (communityPosts && communityPosts.length === 0) {
      // Demo mode: toggle locally
      setDemoPosts(prev => prev.map(p => {
        if (p.id !== postId) return p;
        const nextLiked = !p.userLiked;
        return { ...p, userLiked: nextLiked, likes: Math.max(0, (p.likes || 0) + (nextLiked ? 1 : -1)) } as CommunityPost;
      }));
      return;
    }
    if (!currentUser) return;
    try {
      await CommunityFeedService.likePost(postId, currentUser.id);
      loadFeed();
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const handleAddComment = async () => {
    if (!selectedPost || !newComment.trim()) {
      Alert.alert('Error', 'Please enter a comment');
      return;
    }

    try {
      if (isDemoFeed) {
        const local: FeedComment = {
          id: `demo-c-${Date.now()}` as any,
          postId: selectedPost.id,
          userId: currentUser?.id || 'demo-user',
          userName: currentUser?.name || 'Demo User',
          userProfilePicture: currentUser?.profilePicture,
          content: newComment,
          likes: 0,
          userLiked: false,
          createdAt: new Date() as any,
          updatedAt: new Date() as any,
        };
        setDemoCommentsByPostId(map => ({
          ...map,
          [selectedPost.id]: [local, ...(map[selectedPost.id] || [])]
        }));
        // bump comment count on the demo post
        setDemoPosts(prev => prev.map(p => p.id === selectedPost.id ? { ...p, comments: (p.comments || 0) + 1 } as CommunityPost : p));
        setComments(prev => [local, ...prev]);
        setNewComment('');
        return;
      }

      if (!currentUser) {
        Alert.alert('Error', 'Please sign in to comment.');
        return;
      }

      const comment: Omit<FeedComment, 'id' | 'createdAt' | 'updatedAt'> = {
        postId: selectedPost.id,
        userId: currentUser.id,
        userName: currentUser.name,
        userProfilePicture: currentUser.profilePicture,
        content: newComment,
        likes: 0,
        userLiked: false
      };

      await CommunityFeedService.createComment(comment);
      setShowCommentModal(false);
      setNewComment('');
      setSelectedPost(null);
      loadFeed();
    } catch (error) {
      console.error('Error adding comment:', error);
      Alert.alert('Error', 'Failed to add comment. Please try again.');
    }
  };

  const loadComments = async (postId: string) => {
    setCommentsLoading(true);
    try {
      if (isDemoFeed) {
        const existing = demoCommentsByPostId[postId];
        if (existing && existing.length > 0) {
          setComments(existing);
        } else {
          const seed: FeedComment[] = [
            { id: 'seed-1' as any, postId, userId: 'u2', userName: 'Priya Singh', userProfilePicture: 'https://i.pravatar.cc/100?img=32', content: 'Welcome! Try Voyager Coffee on Santa Clara St.', likes: 1, userLiked: false, createdAt: new Date() as any, updatedAt: new Date() as any },
            { id: 'seed-2' as any, postId, userId: 'u3', userName: 'Diego Ramirez', userProfilePicture: 'https://i.pravatar.cc/100?img=15', content: 'Philz Mint Mojito is a classic too!', likes: 0, userLiked: false, createdAt: new Date() as any, updatedAt: new Date() as any },
          ];
          setDemoCommentsByPostId(map => ({ ...map, [postId]: seed }));
          setComments(seed);
        }
      } else {
        const list = await CommunityFeedService.getComments(postId);
        setComments(list);
      }
    } catch {}
    setCommentsLoading(false);
  };

  const renderPostCard = ({ item }: { item: CommunityPost }) => {
    const isCurrentUser = item.userId === currentUser?.id;
    
    return (
      <View style={[
        styles.postCard,
        { backgroundColor: colors.card, borderColor: colors.border }
      ]}>
        {/* Post Header */}
        <View style={styles.postHeader}>
          <View style={styles.userInfo}>
            <Image 
              source={{ uri: item.userProfilePicture || 'https://via.placeholder.com/40' }}
              style={styles.userAvatar}
            />
            <View style={styles.userDetails}>
              <Text style={[styles.userName, { color: colors.textPrimary }]}>
                {item.userName}
              </Text>
              <Text style={[styles.postTime, { color: colors.textSecondary }]}>
                {format(new Date(item.createdAt), 'MMM d, yyyy')}
              </Text>
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.moreButton}
            onPress={() => {
              const actions: { text: string; onPress: () => void }[] = [];
              const isSaved = savedPostIds.includes(item.id);
              actions.push({ text: isSaved ? 'Unsave' : 'Save', onPress: () => handleToggleSavePost(item.id) });
              actions.push({ text: 'Report', onPress: () => handleReportPost(item.id) });
              if (isCurrentUser) {
                actions.push({ text: 'Delete', onPress: async () => { try { await CommunityFeedService.deletePost(item.id); loadFeed(); } catch {} } });
              }
              Alert.alert('Post options', undefined, [
                ...actions.map(a => ({ text: a.text, onPress: a.onPress })),
                { text: 'Cancel', style: 'cancel' }
              ]);
            }}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Post Type Badge */}
        <View style={[styles.postTypeBadge, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
          <Ionicons 
            name={getPostTypeIcon(item.type)} 
            size={16} 
            color="#3B82F6" 
          />
          <Text style={[styles.postTypeText, { color: colors.textSecondary }]}>
            {item.type.replace('_', ' ').toUpperCase()}
          </Text>
        </View>

        {/* Post Content (tap opens profile) */}
        <TouchableOpacity onPress={() => (navigation as any).navigate('UserProfile', { userId: item.userId, initialTab: 'listings' })} activeOpacity={0.8}>
        <View style={styles.postContent}>
          {item.title && (
            <Text style={[styles.postTitle, { color: colors.textPrimary }]}>
              {item.title}
            </Text>
          )}
          <Text style={[styles.postText, { color: colors.textSecondary }]}>
            {item.content}
          </Text>
        </View>
        </TouchableOpacity>

        {/* Media (tap opens profile listings) */}
        {item.images && item.images.length > 0 && (
          <TouchableOpacity onPress={() => (navigation as any).navigate('UserProfile', { userId: item.userId, initialTab: 'listings' })} activeOpacity={0.85}>
            <View style={[styles.postImages, { marginHorizontal: -8 }]}> 
              <PostMediaPager images={item.images} />
            </View>
          </TouchableOpacity>
        )}

        {/* Post Details */}
        {item.accommodationDetails && (
          <View style={[styles.postDetails, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              💰 ${item.accommodationDetails.rent}/{item.accommodationDetails.leaseTerm}
            </Text>
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              🏠 {item.accommodationDetails.roomType} room
            </Text>
          </View>
        )}

        {item.marketplaceDetails && (
          <View style={[styles.postDetails, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              💰 ${item.marketplaceDetails.price}
            </Text>
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              📦 {item.marketplaceDetails.category}
            </Text>
          </View>
        )}

        {/* Post Actions */}
        <View style={[styles.postActions, { borderTopColor: colors.border }]}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleLikePost(item.id)}
          >
            <Ionicons 
              name={item.userLiked ? "heart" : "heart-outline"} 
              size={20} 
              color={item.userLiked ? "#EF4444" : "#6B7280"} 
            />
            <Text style={[
              styles.actionText,
              { color: item.userLiked ? "#EF4444" : colors.textSecondary }
            ]}>
              {item.likes}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => {
              setSelectedPost(item);
              setShowCommentModal(true);
              loadComments(item.id);
            }}
          >
            <Ionicons name="chatbubble-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.actionText, { color: colors.textSecondary }]}>
              {item.comments}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={() => handleSharePost(item)}>
            <Ionicons name="share-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.actionText, { color: colors.textSecondary }]}> 
              {item.shares}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={() => handleToggleSavePost(item.id)}>
            <Ionicons name={savedPostIds.includes(item.id) ? 'bookmark' : 'bookmark-outline'} size={20} color={savedPostIds.includes(item.id) ? colors.primary : colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const getPostTypeIcon = (type: CommunityPost['type']) => {
    const icons: Record<CommunityPost['type'], string> = {
      accommodation: 'home',
      marketplace: 'bag',
      general: 'chatbubble',
      roommate_search: 'people',
      event: 'calendar',
      question: 'help-circle',
      announcement: 'megaphone'
    };
    return (icons[type] || 'chatbubble') as any;
  };

  const renderPostTypeFields = () => {
    switch (postType) {
      case 'accommodation':
        return (
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Accommodation Details
            </Text>
            <TextInput
              placeholder="Monthly Rent ($)"
              value={accommodationRent}
              onChangeText={setAccommodationRent}
              keyboardType="numeric"
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Lease Term (e.g., 12 months)"
              value={accommodationLeaseTerm}
              onChangeText={setAccommodationLeaseTerm}
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Room Type (e.g., Private, Shared)"
              value={accommodationRoomType}
              onChangeText={setAccommodationRoomType}
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Location/Address"
              value={accommodationLocation}
              onChangeText={setAccommodationLocation}
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
          </View>
        );

      case 'marketplace':
        return (
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Item Details
            </Text>
            <TextInput
              placeholder="Price ($)"
              value={marketplacePrice}
              onChangeText={setMarketplacePrice}
              keyboardType="numeric"
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Category (e.g., Electronics, Furniture)"
              value={marketplaceCategory}
              onChangeText={setMarketplaceCategory}
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Condition (e.g., New, Like New, Used)"
              value={marketplaceCondition}
              onChangeText={setMarketplaceCondition}
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
          </View>
        );

      case 'roommate_search':
        return (
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Roommate Preferences
            </Text>
            <TextInput
              placeholder="Monthly Budget ($)"
              value={roommateBudget}
              onChangeText={setRoommateBudget}
              keyboardType="numeric"
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Preferred Location"
              value={roommateLocation}
              onChangeText={setRoommateLocation}
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Preferences (e.g., Non-smoker, Pet-friendly)"
              value={roommatePreferences}
              onChangeText={setRoommatePreferences}
              multiline
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, height: 80, borderColor: colors.border }]}
            />
          </View>
        );

      case 'event':
        return (
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Event Details
            </Text>
            <TextInput
              placeholder="Event Date (MM/DD/YYYY)"
              value={eventDate}
              onChangeText={setEventDate}
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Event Location"
              value={eventLocation}
              onChangeText={setEventLocation}
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
            <TextInput
              placeholder="Capacity (number of people)"
              value={eventCapacity}
              onChangeText={setEventCapacity}
              keyboardType="numeric"
              placeholderTextColor={colors.placeholder}
              style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
            />
          </View>
        );

      default:
        return null;
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'feed':
        return (
          <FlatList
            data={(communityPosts && communityPosts.length > 0) ? communityPosts : demoPosts}
            renderItem={renderPostCard}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.textPrimary}
              />
            }
            contentContainerStyle={styles.feedContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="newspaper" size={64} color={colors.textSecondary} />
                <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                  No posts yet
                </Text>
                <Text style={[styles.emptyStateSubtext, { color: colors.textTertiary }]}>
                  Be the first to share something with your community!
                </Text>
              </View>
            }
          />
        );

      case 'members':
        return (
          <View style={styles.tabContent}>
            <TextInput
              placeholder="Search members..."
              value={membersQuery}
              onChangeText={setMembersQuery}
              placeholderTextColor={colors.placeholder}
              style={[styles.searchInput, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, borderWidth: 1 }]}
            />
            <FlatList
              data={(communityMembers.length ? communityMembers : demoMembers).filter(m => m.userName?.toLowerCase().includes(membersQuery.toLowerCase()))}
              renderItem={({ item }) => (
                <View style={[styles.memberCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
                  <Image source={{ uri: item.profilePicture || 'https://via.placeholder.com/48' }} style={styles.memberAvatar} />
                  <View style={styles.memberInfo}>
                    <Text style={[styles.memberName, { color: colors.textPrimary }]}> 
                      {item.userName}
                    </Text>
                    <Text style={[styles.memberRole, { color: colors.textSecondary }]}> 
                      {item.preferences?.lookingFor?.join(', ') || 'Member'}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => (navigation as any).navigate('UserProfile', { userId: item.userId })}
                      style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.primary, borderRadius: 12 }}
                    >
                      <Text style={{ color: colors.textInverse, fontWeight: '600' }}>View</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => (navigation as any).navigate('Chat', { otherUserId: item.userId })}
                      style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.surface, borderRadius: 12, borderColor: colors.border, borderWidth: 1 }}
                    >
                      <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>DM</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={async () => {
                        if (!currentUser) return;
                        try {
                          await useUserStore.getState().sendFriendRequest(item.userId);
                          Alert.alert('Request sent', `Friend request sent to ${item.userName}`);
                        } catch (e) {
                          Alert.alert('Error', 'Failed to send friend request');
                        }
                      }}
                      style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.secondary, borderRadius: 12 }}
                    >
                      <Text style={{ color: colors.textInverse, fontWeight: '600' }}>Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              keyExtractor={(item) => item.id}
            />
          </View>
        );

      case 'leaderboard':
        return (
          <View style={styles.tabContent}>
            <FlatList
              data={(communityLeaderboards.length ? communityLeaderboards : demoLeaderboards).flatMap(lb => lb.entries.map(e => ({ ...e, leaderboardId: lb.id })))}
              renderItem={({ item }) => (
                <View style={[styles.leaderboardCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
                  <Text style={[styles.rankText, { color: colors.textPrimary }]}> 
                    #{item.rank}
                  </Text>
                  <Text style={[styles.leaderboardName, { color: colors.textPrimary }]}> 
                    {item.userName}
                  </Text>
                  <Text style={[styles.leaderboardScore, { color: colors.textSecondary }]}> 
                    {item.reliabilityScore}
                  </Text>
                </View>
              )}
              keyExtractor={(item) => `${item.leaderboardId}-${item.userId}`}
            />
          </View>
        );

      case 'marketplace':
        return (
          <View style={styles.tabContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <TouchableOpacity style={[styles.createButton, { backgroundColor: colors.primary }]} onPress={() => (navigation as any).navigate('CreateListing')}> 
                <Text style={[styles.createButtonText, { color: colors.textInverse }]}>Sell Item</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowFilterModal(true)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Filters</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.createButton, { backgroundColor: colors.primary }]} onPress={() => (navigation as any).navigate('CreateListing')}> 
              <Text style={[styles.createButtonText, { color: colors.textInverse }]}>
                Sell Item
              </Text>
            </TouchableOpacity>
            <FlatList
              data={(marketplaceItems.length ? marketplaceItems : demoMarketplace).filter(it => {
                const okCategory = marketFilters.category ? it.category === marketFilters.category : true;
                const okMin = marketFilters.minPrice ? it.price >= parseFloat(marketFilters.minPrice) : true;
                const okMax = marketFilters.maxPrice ? it.price <= parseFloat(marketFilters.maxPrice) : true;
                return okCategory && okMin && okMax;
              })}
              renderItem={({ item }) => (
                <TouchableOpacity style={[styles.marketplaceCard, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => (navigation as any).navigate('ListingDetail', { itemType: 'marketplace', item })}> 
              <Image source={{ uri: (item.photos && item.photos[0]) || 'https://via.placeholder.com/300x150' }} style={styles.marketplaceImage} />
                  <View style={styles.marketplaceInfo}>
                    <Text style={[styles.marketplaceTitle, { color: colors.textPrimary }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.marketplacePrice, { color: colors.textSecondary }]}>
                  ${item.price.toFixed(2)}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.id}
            />
          </View>
        );

      case 'rooms':
        return (
          <View style={styles.tabContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <TouchableOpacity style={[styles.createButton, { backgroundColor: colors.primary }]} onPress={() => (navigation as any).navigate('CreateListing')}> 
                <Text style={[styles.createButtonText, { color: colors.textInverse }]}>List Room</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowFilterModal(true)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Filters</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={(roomListings.length ? roomListings : demoRooms).filter(r => {
                const okType = roomFilters.roomType ? r.roomType === roomFilters.roomType : true;
                const okMin = roomFilters.minRent ? r.rent >= parseFloat(roomFilters.minRent) : true;
                const okMax = roomFilters.maxRent ? r.rent <= parseFloat(roomFilters.maxRent) : true;
                const okCity = roomFilters.city ? (r.city || '').toLowerCase() === roomFilters.city.toLowerCase() : true;
                return okType && okMin && okMax && okCity;
              })}
              renderItem={({ item }) => (
                <TouchableOpacity style={[styles.roomCard, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => (navigation as any).navigate('ListingDetail', { itemType: 'room', item })}> 
                  <Text style={[styles.roomTitle, { color: colors.textPrimary }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.roomPrice, { color: colors.textSecondary }]}> 
                    ${item.rent}/month
                  </Text>
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.id}
            />
          </View>
        );

      case 'events':
        return (
          <View style={styles.tabContent}>
            <View style={styles.emptyState}>
              <Ionicons name="calendar" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                No events yet
              </Text>
              <TouchableOpacity style={[styles.createButton, { backgroundColor: colors.primary }]} onPress={async () => {
                try {
                  if (!currentUser) return;
                  await CommunityFeedService.createEvent({
                    title: 'Community Meetup',
                    description: 'Coffee chat with neighbors',
                    organizerId: currentUser.id,
                    organizerName: currentUser.name,
                    eventType: 'meetup',
                    status: 'upcoming',
                    location: { city: 'Local', country: 'US' },
                    startDate: new Date(),
                    endDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
                    isPublic: true,
                    currentAttendees: 0,
                    attendees: [],
                  } as any);
                  Alert.alert('Event created', 'Your event has been created.');
                } catch (e) {
                  Alert.alert('Error', 'Failed to create event');
                }
              }}> 
                <Text style={[styles.createButtonText, { color: colors.textInverse }]}>
                  Create Event
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );

      case 'requests':
        return (
          <View style={styles.tabContent}>
            <View style={styles.emptyState}>
              <Ionicons name="mail" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                No requests
              </Text>
              <Text style={[styles.emptyStateSubtext, { color: colors.textTertiary }]}>
                Friend requests will appear here
              </Text>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Community
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerButton} onPress={() => (navigation as any).navigate('Search') }>
            <Ionicons name="search" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton} onPress={() => (navigation as any).navigate('NotificationCenter')}>
            <Ionicons name="notifications" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.createButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowCreateModal(true)}
          >
            <Ionicons name="add" size={24} color={colors.textInverse} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tab Navigation - Fixed-height chip row */}
      <View style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 36 }}>
          {[
            { id: 'feed', label: 'Feed' },
            { id: 'members', label: 'Members' },
            { id: 'leaderboard', label: 'Leaders' },
            { id: 'marketplace', label: 'Market' },
            { id: 'rooms', label: 'Rooms' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveTab(tab.id as any)}
              style={{
                height: 32,
                paddingHorizontal: 12,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: activeTab === tab.id ? 'transparent' : colors.border,
                backgroundColor: activeTab === tab.id ? colors.primary : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 8
              }}
            >
              <Text style={{ color: activeTab === tab.id ? colors.textInverse : colors.textSecondary, fontWeight: '700', fontSize: 12 }}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Content */}
      <View style={[styles.content, { backgroundColor: colors.background }]}>
        {renderTabContent()}
      </View>

      {/* Filters Modal (reuses Create Post modal styling) */}
      <Modal visible={showFilterModal} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={[styles.modalContainer, { backgroundColor: colors.modal }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}> 
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Text style={[styles.cancelButton, { color: colors.primary }]}>Close</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Filters</Text>
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Text style={[styles.postButton, { color: colors.primary }]}>Done</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={[styles.modalContent, { backgroundColor: colors.modal }]} contentContainerStyle={{ paddingBottom: 24 }}> 
            {activeTab === 'rooms' && (
              <View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Rooms</Text>
                <TextInput placeholder="Min Rent" value={roomFilters.minRent} onChangeText={(v) => setRoomFilters(s => ({ ...s, minRent: v }))} placeholderTextColor={colors.placeholder} style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, marginBottom: 8 }]} />
                <TextInput placeholder="Max Rent" value={roomFilters.maxRent} onChangeText={(v) => setRoomFilters(s => ({ ...s, maxRent: v }))} placeholderTextColor={colors.placeholder} style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, marginBottom: 8 }]} />
                <TextInput placeholder="Room Type (private/shared)" value={roomFilters.roomType} onChangeText={(v) => setRoomFilters(s => ({ ...s, roomType: v }))} placeholderTextColor={colors.placeholder} style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, marginBottom: 8 }]} />
                <TextInput placeholder="City" value={roomFilters.city} onChangeText={(v) => setRoomFilters(s => ({ ...s, city: v }))} placeholderTextColor={colors.placeholder} style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]} />
              </View>
            )}
            {activeTab === 'marketplace' && (
              <View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Marketplace</Text>
                <TextInput placeholder="Category (furniture/electronics/...)" value={marketFilters.category} onChangeText={(v) => setMarketFilters(s => ({ ...s, category: v }))} placeholderTextColor={colors.placeholder} style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, marginBottom: 8 }]} />
                <TextInput placeholder="Min Price" value={marketFilters.minPrice} onChangeText={(v) => setMarketFilters(s => ({ ...s, minPrice: v }))} placeholderTextColor={colors.placeholder} style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, marginBottom: 8 }]} />
                <TextInput placeholder="Max Price" value={marketFilters.maxPrice} onChangeText={(v) => setMarketFilters(s => ({ ...s, maxPrice: v }))} placeholderTextColor={colors.placeholder} style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]} />
              </View>
            )}
            {['feed', 'members', 'leaderboard', 'events', 'requests'].includes(activeTab) && (
              <Text style={{ color: colors.textSecondary }}>No filters for this tab.</Text>
            )}
            <View style={{ height: 24 }} />
            <TouchableOpacity onPress={() => {
              // Save a quick search with current tab + filters
              const name = `${activeTab} ${new Date().toLocaleTimeString()}`;
              useUserStore.getState().saveCommunitySearch({
                name,
                tab: activeTab as any,
                filters: activeTab === 'rooms' ? roomFilters : marketFilters
              });
              Alert.alert('Saved', 'Search saved to preferences');
            }} style={{ alignSelf: 'flex-start', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}>
              <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Save this Search</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
      {/* Create Post Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <KeyboardAvoidingView 
          style={[styles.modalContainer, { backgroundColor: colors.modal }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={() => setShowCreateModal(false)}>
              <Text style={[styles.cancelButton, { color: colors.primary }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Create Post
            </Text>
            <TouchableOpacity onPress={handleCreatePost}>
              <Text style={[styles.postButton, { color: colors.primary }]}>
                Post
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={[styles.modalContent, { backgroundColor: colors.modal }]} contentContainerStyle={{ paddingBottom: 24 }}> 
            {/* Post Type Selector */}
            <View style={styles.typeSelector}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Post Type
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {['general', 'accommodation', 'marketplace', 'roommate_search', 'event', 'question'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      { borderColor: colors.border, borderWidth: 1 },
                      postType === type && { backgroundColor: colors.primary, borderColor: 'transparent' }
                    ]}
                    onPress={() => setPostType(type as CommunityPost['type'])}
                  >
                    <Text style={[
                      styles.typeButtonText,
                      postType === type && { color: colors.textInverse }
                    ]}>
                      {type.replace('_', ' ').toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Post Title */}
            <View style={styles.inputContainer}>
              <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>
                Title (Optional)
              </Text>
                <TextInput
                placeholder="Enter post title..."
                value={postTitle}
                onChangeText={setPostTitle}
                  placeholderTextColor={colors.placeholder}
                  style={[styles.input, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
              />
            </View>

            {/* Post Content */}
            <View style={styles.inputContainer}>
              <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>
                Content
              </Text>
                <TextInput
                placeholder="What's on your mind?"
                value={postContent}
                onChangeText={setPostContent}
                multiline
                numberOfLines={4}
                  placeholderTextColor={colors.placeholder}
                  style={[styles.textArea, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
              />
            </View>

            {/* Post Type Specific Fields */}
            {renderPostTypeFields()}

            {/* Media Picker */}
            <View style={{ marginBottom: 20 }}>
              <Text style={[styles.inputLabel, { color: colors.textPrimary, marginBottom: 8 }]}>Photos</Text>
              <TouchableOpacity onPress={handlePickImages} style={{ alignSelf: 'flex-start', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Add Photos</Text>
              </TouchableOpacity>
              {postImages.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                  {postImages.map((uri, idx) => (
                    <View key={`${uri}-${idx}`} style={{ marginRight: 8 }}>
                      <Image source={{ uri }} style={{ width: 96, height: 96, borderRadius: 8 }} />
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Comment Modal */}
      <Modal visible={showCommentModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modalContainer, { backgroundColor: colors.modal }]}> 
          <View style={[styles.modalHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: 1 }]}> 
            <TouchableOpacity onPress={() => setShowCommentModal(false)}>
              <Text style={[styles.cancelButton, { color: colors.primary }]}>Close</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Comments</Text>
            <View style={{ width: 48 }} />
          </View>
          <FlatList
            data={comments}
            keyExtractor={(c) => c.id}
            refreshing={commentsLoading}
            onRefresh={() => selectedPost && loadComments(selectedPost.id)}
            contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
            renderItem={({ item }) => (
              <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                <Image source={{ uri: item.userProfilePicture || 'https://via.placeholder.com/36' }} style={{ width: 36, height: 36, borderRadius: 18, marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{item.userName}</Text>
                  <Text style={{ color: colors.textSecondary }}>{item.content}</Text>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 24 }}>No comments yet</Text>
            }
          />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, paddingHorizontal: 12, paddingVertical: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TextInput
                placeholder="Write a comment..."
                placeholderTextColor={colors.placeholder}
                value={newComment}
                onChangeText={setNewComment}
                style={{ flex: 1, backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border, borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 }}
              />
              <TouchableOpacity onPress={handleAddComment} style={{ paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.primary, borderRadius: 16 }}>
                <Text style={{ color: colors.textInverse, fontWeight: '700' }}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginRight: 8,
  },
  createButton: {
    backgroundColor: '#3B82F6',
    padding: 8,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  tabContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingVertical: 6,
  },
  tabContentContainer: {
    paddingHorizontal: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginHorizontal: 4,
    borderRadius: 9999,
  },
  activeTab: {
    borderBottomWidth: 0,
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  segmentContainer: {
    flexDirection: 'row',
    paddingVertical: 4,
  },
  segmentItem: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9999,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  feedContainer: {
    padding: 16,
  },
  postCard: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  postTime: {
    fontSize: 12,
  },
  moreButton: {
    padding: 4,
  },
  postTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  postTypeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 4,
  },
  postContent: {
    marginBottom: 12,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  postText: {
    fontSize: 16,
    lineHeight: 24,
  },
  postImages: {
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 8,
  },
  postDetails: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  detailText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  postActions: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  actionText: {
    fontSize: 14,
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  searchInput: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    fontSize: 16,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  memberRole: {
    fontSize: 14,
  },
  leaderboardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  rankText: {
    fontSize: 18,
    fontWeight: '700',
    marginRight: 16,
    minWidth: 30,
  },
  leaderboardName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  leaderboardScore: {
    fontSize: 14,
  },
  marketplaceCard: {
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  marketplaceImage: {
    width: '100%',
    height: 150,
  },
  marketplaceInfo: {
    padding: 16,
  },
  marketplaceTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  marketplacePrice: {
    fontSize: 14,
  },
  roomCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  roomTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  roomPrice: {
    fontSize: 14,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  cancelButton: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  postButton: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  typeSelector: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  typeButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
  },
  textArea: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    minHeight: 100,
    textAlignVertical: 'top',
  },
}); 