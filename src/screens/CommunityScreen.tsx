import React, { useState, useEffect } from 'react';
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
  Pressable
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useChoreStore } from '../state/useChoreStore';
import { 
  CommunityMember, 
  CommunityPost,
  FeedComment,
  RoomListing,
  RoommateSearch,
  MarketplaceItem,
  CommunityBadge,
  VibeTag
} from '../types';
import Animated, { FadeInUp, FadeInDown, SlideInRight } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

// Community post categories with proper functionality
const POST_CATEGORIES = [
  { id: 'all', label: 'All Posts', icon: 'grid', color: '#3B82F6' },
  { id: 'accommodation', label: 'Housing', icon: 'home', color: '#10B981' },
  { id: 'marketplace', label: 'Marketplace', icon: 'bag', color: '#F59E0B' },
  { id: 'roommate_search', label: 'Roommates', icon: 'people', color: '#8B5CF6' },
  { id: 'event', label: 'Events', icon: 'calendar', color: '#EC4899' },
  { id: 'question', label: 'Questions', icon: 'help-circle', color: '#06B6D4' },
  { id: 'general', label: 'General', icon: 'chatbubble', color: '#84CC16' }
];

// Marketplace categories
const MARKETPLACE_CATEGORIES = [
  { id: 'furniture', label: 'Furniture', icon: 'bed', color: '#10B981' },
  { id: 'electronics', label: 'Electronics', icon: 'laptop', color: '#3B82F6' },
  { id: 'kitchen', label: 'Kitchen', icon: 'restaurant', color: '#F59E0B' },
  { id: 'bedding', label: 'Bedding', icon: 'bed-outline', color: '#8B5CF6' },
  { id: 'decor', label: 'Decor', icon: 'color-palette', color: '#EC4899' },
  { id: 'other', label: 'Other', icon: 'cube', color: '#6B7280' }
];

// Room types for accommodation posts
const ROOM_TYPES = [
  { id: 'private', label: 'Private Room', icon: 'person' },
  { id: 'shared', label: 'Shared Room', icon: 'people' },
  { id: 'studio', label: 'Studio', icon: 'home' },
  { id: 'apartment', label: 'Full Apartment', icon: 'business' }
];

export default function CommunityScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { 
    currentUser, 
    settings
  } = useUserStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'feed' | 'marketplace' | 'rooms' | 'roommates' | 'members'>('feed');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState<'post' | 'marketplace' | 'room' | 'roommate'>('post');
  const [showFilters, setShowFilters] = useState(false);
  
  const isDark = settings.theme === 'dark';

  useEffect(() => {
    loadCommunityData();
  }, []);

  const loadCommunityData = async () => {
    setRefreshing(true);
    try {
      // Mock data loading - replace with actual API calls when available
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error('Error loading community data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    loadCommunityData();
  };

  // Mock community posts for demonstration
  const mockPosts: CommunityPost[] = [
    {
      id: '1',
      userId: '1',
      userName: 'Sarah Chen',
      userProfilePicture: 'https://via.placeholder.com/50',
      userReliabilityScore: 95,
      type: 'accommodation',
      title: 'Cozy Room Available in Downtown',
      content: 'Beautiful private room available in a 3-bedroom apartment. Walking distance to university and shopping center. Looking for a quiet, clean roommate.',
      images: ['https://via.placeholder.com/300x200'],
      location: { city: 'San Francisco', country: 'USA' },
      accommodationDetails: {
        rent: 1200,
        currency: 'USD',
        roomType: 'private',
        availableFrom: new Date('2024-02-01'),
        leaseTerm: 'monthly',
        utilities: 100,
        deposit: 1200
      },
      tags: ['student-friendly', 'quiet', 'clean'],
      likes: 12,
      comments: 5,
      shares: 2,
      views: 45,
      userLiked: false,
      userCommented: false,
      userShared: false,
      isActive: true,
      isVerified: true,
      isPublic: true,
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
      status: 'active'
    },
    {
      id: '2',
      userId: '2',
      userName: 'Mike Rodriguez',
      userProfilePicture: 'https://via.placeholder.com/50',
      userReliabilityScore: 88,
      type: 'marketplace',
      title: 'Moving Sale - Furniture & Electronics',
      content: 'Selling everything before moving abroad. All items in excellent condition. Negotiable prices for quick sale.',
      images: ['https://via.placeholder.com/300x200'],
      location: { city: 'San Francisco', country: 'USA' },
      marketplaceDetails: {
        price: 500,
        currency: 'USD',
        category: 'furniture',
        condition: 'like_new',
        isNegotiable: true
      },
      tags: ['moving-sale', 'furniture', 'electronics'],
      likes: 8,
      comments: 3,
      shares: 1,
      views: 32,
      userLiked: false,
      userCommented: false,
      userShared: false,
      isActive: true,
      isVerified: true,
      createdAt: new Date('2024-01-14'),
      updatedAt: new Date('2024-01-14'),
      status: 'active'
    },
    {
      id: '3',
      userId: '3',
      userName: 'Emma Thompson',
      userProfilePicture: 'https://via.placeholder.com/50',
      userReliabilityScore: 92,
      type: 'roommate_search',
      title: 'Looking for Roommate in Mission District',
      content: 'Graduate student seeking a roommate for a 2-bedroom apartment. Prefer someone quiet and studious. Budget around $1500/month.',
      images: [],
      location: { city: 'San Francisco', country: 'USA' },
      roommateSearchDetails: {
        budget: { min: 1400, max: 1600, currency: 'USD' },
        roommateCount: 1,
        moveInDate: new Date('2024-02-01'),
        lifestyleTags: ['quiet', 'studious', 'clean']
      },
      tags: ['graduate-student', 'mission-district', 'quiet'],
      likes: 15,
      comments: 7,
      shares: 3,
      views: 67,
      userLiked: false,
      userCommented: false,
      userShared: false,
      isActive: true,
      isVerified: true,
      createdAt: new Date('2024-01-13'),
      updatedAt: new Date('2024-01-13'),
      status: 'active'
    }
  ];

  const renderPostCard = ({ item }: { item: CommunityPost }) => {
    const isCurrentUser = item.userId === currentUser?.id;
    
    return (
      <Animated.View entering={FadeInUp.delay(100)}>
        <View style={[
          styles.postCard,
          { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }
        ]}>
          {/* Post Header */}
          <View style={styles.postHeader}>
            <Image
              source={{ uri: item.userProfilePicture || 'https://via.placeholder.com/50' }}
              style={styles.postUserAvatar}
            />
            <View style={styles.postUserInfo}>
              <Text style={[styles.postUserName, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                {item.userName}
                {isCurrentUser && ' (You)'}
              </Text>
              <View style={styles.postMeta}>
                <Text style={[styles.postLocation, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  {item.location?.city}, {item.location?.country}
                </Text>
                <Text style={[styles.postTime, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  {getTimeAgo(item.createdAt)}
                </Text>
              </View>
            </View>
            <View style={styles.postReliability}>
              <Text style={[styles.reliabilityScore, { color: getReliabilityColor(item.userReliabilityScore) }]}>
                {item.userReliabilityScore}
              </Text>
              <Text style={[styles.reliabilityLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                Reliability
              </Text>
            </View>
          </View>

          {/* Post Type Badge */}
          <View style={[styles.postTypeBadge, { backgroundColor: getPostTypeColor(item.type) }]}>
            <Text style={styles.postTypeText}>{getPostTypeLabel(item.type)}</Text>
          </View>

          {/* Post Content */}
          <Text style={[styles.postTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
            {item.title}
          </Text>
          <Text style={[styles.postContent, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
            {item.content}
          </Text>

          {/* Post Images */}
          {item.images && item.images.length > 0 && (
            <View style={styles.postImages}>
              {item.images.map((image, index) => (
                <Image
                  key={index}
                  source={{ uri: image }}
                  style={styles.postImage}
                  resizeMode="cover"
                />
              ))}
            </View>
          )}

          {/* Post Details based on type */}
          {renderPostDetails(item)}

          {/* Post Tags */}
          {item.tags.length > 0 && (
            <View style={styles.postTags}>
              {item.tags.map((tag, index) => (
                <View
                  key={index}
                  style={[styles.postTag, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}
                >
                  <Text style={[styles.postTagText, { color: isDark ? '#D1D5DB' : '#374151' }]}>
                    {tag.replace('_', ' ')}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Post Actions */}
          <View style={styles.postActions}>
            <TouchableOpacity
              style={[styles.postAction, item.userLiked && { backgroundColor: '#FEE2E2' }]}
              onPress={() => handleLikePost(item.id)}
            >
              <Ionicons 
                name={item.userLiked ? 'heart' : 'heart-outline'} 
                size={20} 
                color={item.userLiked ? '#EF4444' : isDark ? '#9CA3AF' : '#6B7280'} 
              />
              <Text style={[styles.postActionText, { color: item.userLiked ? '#EF4444' : isDark ? '#9CA3AF' : '#6B7280' }]}>
                {item.likes}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.postAction}
              onPress={() => handleCommentPost(item.id)}
            >
              <Ionicons name="chatbubble-outline" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.postActionText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                {item.comments}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.postAction}
              onPress={() => handleSharePost(item.id)}
            >
              <Ionicons name="share-outline" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.postActionText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                {item.shares}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.postAction}
              onPress={() => handleContactUser(item.userId)}
            >
              <Ionicons name="mail-outline" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.postActionText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                Contact
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    );
  };

  const renderPostDetails = (post: CommunityPost) => {
    switch (post.type) {
      case 'accommodation':
        return (
          <View style={styles.postDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="cash-outline" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.detailText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                ${post.accommodationDetails?.rent}/month
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="bed-outline" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.detailText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                {post.accommodationDetails?.roomType} • Available {post.accommodationDetails?.availableFrom.toLocaleDateString()}
              </Text>
            </View>
          </View>
        );
      
      case 'marketplace':
        return (
          <View style={styles.postDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="pricetag-outline" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.detailText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                ${post.marketplaceDetails?.price} • {post.marketplaceDetails?.condition} condition
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="cube-outline" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.detailText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                {post.marketplaceDetails?.category} • {post.marketplaceDetails?.isNegotiable ? 'Negotiable' : 'Fixed Price'}
              </Text>
            </View>
          </View>
        );
      
      case 'roommate_search':
        return (
          <View style={styles.postDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="wallet-outline" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.detailText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                Budget: ${post.roommateSearchDetails?.budget.min}-${post.roommateSearchDetails?.budget.max}/month
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.detailText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                Move-in: {post.roommateSearchDetails?.moveInDate.toLocaleDateString()}
              </Text>
            </View>
          </View>
        );
      
      default:
        return null;
    }
  };

  const renderCreatePostModal = () => (
    <Modal
      visible={showCreateModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={[styles.modalContainer, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowCreateModal(false)}>
            <Ionicons name="close" size={24} color={isDark ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
            Create {getCreateTypeLabel(createType)}
          </Text>
          <TouchableOpacity style={styles.modalPublishButton}>
            <Text style={styles.modalPublishText}>Publish</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Post Type Selection */}
          <View style={styles.createTypeSelector}>
            {[
              { id: 'post', label: 'General Post', icon: 'chatbubble' },
              { id: 'marketplace', label: 'Sell Item', icon: 'bag' },
              { id: 'room', label: 'List Room', icon: 'home' },
              { id: 'roommate', label: 'Find Roommate', icon: 'people' }
            ].map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.createTypeButton,
                  createType === type.id && { backgroundColor: '#3B82F6' }
                ]}
                onPress={() => setCreateType(type.id as any)}
              >
                <Ionicons 
                  name={type.icon as keyof typeof Ionicons.glyphMap} 
                  size={20} 
                  color={createType === type.id ? 'white' : isDark ? '#9CA3AF' : '#6B7280'} 
                />
                <Text style={[
                  styles.createTypeButtonText,
                  { color: createType === type.id ? 'white' : isDark ? '#9CA3AF' : '#6B7280' }
                ]}>
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Create Form based on type */}
          {renderCreateForm()}
        </ScrollView>
      </View>
    </Modal>
  );

  const renderCreateForm = () => {
    switch (createType) {
      case 'post':
        return (
          <View style={styles.createForm}>
            <TextInput
              style={[styles.createInput, { 
                color: isDark ? '#F9FAFB' : '#111827',
                backgroundColor: isDark ? '#374151' : '#F9FAFB'
              }]}
              placeholder="What's on your mind?"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
              multiline
              numberOfLines={4}
            />
            <TextInput
              style={[styles.createInput, { 
                color: isDark ? '#F9FAFB' : '#111827',
                backgroundColor: isDark ? '#374151' : '#F9FAFB'
              }]}
              placeholder="Add tags (optional)"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
            />
          </View>
        );
      
      case 'marketplace':
        return (
          <View style={styles.createForm}>
            <TextInput
              style={[styles.createInput, { 
                color: isDark ? '#F9FAFB' : '#111827',
                backgroundColor: isDark ? '#374151' : '#F9FAFB'
              }]}
              placeholder="Item title"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
            />
            <TextInput
              style={[styles.createInput, { 
                color: isDark ? '#F9FAFB' : '#111827',
                backgroundColor: isDark ? '#374151' : '#F9FAFB'
              }]}
              placeholder="Description"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
              multiline
              numberOfLines={3}
            />
            <View style={styles.createRow}>
              <TextInput
                style={[styles.createInputHalf, { 
                  color: isDark ? '#F9FAFB' : '#111827',
                  backgroundColor: isDark ? '#374151' : '#F9FAFB'
                }]}
                placeholder="Price"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                keyboardType="numeric"
              />
              <TouchableOpacity style={styles.createDropdown}>
                <Text style={[styles.createDropdownText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  Category
                </Text>
                <Ionicons name="chevron-down" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
          </View>
        );
      
      case 'room':
        return (
          <View style={styles.createForm}>
            <TextInput
              style={[styles.createInput, { 
                color: isDark ? '#F9FAFB' : '#111827',
                backgroundColor: isDark ? '#374151' : '#F9FAFB'
              }]}
              placeholder="Room title"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
            />
            <TextInput
              style={[styles.createInput, { 
                color: isDark ? '#F9FAFB' : '#111827',
                backgroundColor: isDark ? '#374151' : '#F9FAFB'
              }]}
              placeholder="Description"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
              multiline
              numberOfLines={3}
            />
            <View style={styles.createRow}>
              <TextInput
                style={[styles.createInputHalf, { 
                  color: isDark ? '#F9FAFB' : '#111827',
                  backgroundColor: isDark ? '#374151' : '#F9FAFB'
                }]}
                placeholder="Rent/month"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                keyboardType="numeric"
              />
              <TouchableOpacity style={styles.createDropdown}>
                <Text style={[styles.createDropdownText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  Room Type
                </Text>
                <Ionicons name="chevron-down" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
          </View>
        );
      
      case 'roommate':
        return (
          <View style={styles.createForm}>
            <TextInput
              style={[styles.createInput, { 
                color: isDark ? '#F9FAFB' : '#111827',
                backgroundColor: isDark ? '#374151' : '#F9FAFB'
              }]}
              placeholder="Looking for roommate"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
            />
            <TextInput
              style={[styles.createInput, { 
                color: isDark ? '#F9FAFB' : '#111827',
                backgroundColor: isDark ? '#374151' : '#F9FAFB'
              }]}
              placeholder="Tell us about yourself and what you're looking for"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
              multiline
              numberOfLines={4}
            />
            <View style={styles.createRow}>
              <TextInput
                style={[styles.createInputHalf, { 
                  color: isDark ? '#F9FAFB' : '#111827',
                  backgroundColor: isDark ? '#374151' : '#F9FAFB'
                }]}
                placeholder="Min budget"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                keyboardType="numeric"
              />
              <TextInput
                style={[styles.createInputHalf, { 
                  color: isDark ? '#F9FAFB' : '#111827',
                  backgroundColor: isDark ? '#374151' : '#F9FAFB'
                }]}
                placeholder="Max budget"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                keyboardType="numeric"
              />
            </View>
          </View>
        );
      
      default:
        return null;
    }
  };

  const renderTabContent = () => {
    switch (selectedTab) {
      case 'feed':
        return (
          <FlatList
            data={mockPosts}
            renderItem={renderPostCard}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.postsList}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="chatbubble" size={64} color={isDark ? '#6B7280' : '#9CA3AF'} />
                <Text style={[styles.emptyStateText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  No posts yet
                </Text>
                <Text style={[styles.emptyStateSubtext, { color: isDark ? '#6B7280' : '#9CA3AF' }]}>
                  Be the first to share something with the community!
                </Text>
              </View>
            }
          />
        );
      
      case 'marketplace':
        return (
          <View style={styles.marketplaceContainer}>
            <Text style={[styles.placeholderText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              🛍️ Marketplace Coming Soon!
            </Text>
          </View>
        );
      
      case 'rooms':
        return (
          <View style={styles.roomsContainer}>
            <Text style={[styles.placeholderText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              🏠 Room Listings Coming Soon!
            </Text>
          </View>
        );
      
      case 'roommates':
        return (
          <View style={styles.roommatesContainer}>
            <Text style={[styles.placeholderText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              👥 Roommate Search Coming Soon!
            </Text>
          </View>
        );
      
      case 'members':
        return (
          <View style={styles.membersContainer}>
            <Text style={[styles.placeholderText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              👥 Community Members Coming Soon!
            </Text>
          </View>
        );
      
      default:
        return null;
    }
  };

  // Helper functions
  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    return date.toLocaleDateString();
  };

  const getReliabilityColor = (score: number) => {
    if (score >= 80) return '#10B981';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const getPostTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      accommodation: '#10B981',
      marketplace: '#F59E0B',
      roommate_search: '#8B5CF6',
      event: '#EC4899',
      question: '#06B6D4',
      general: '#84CC16'
    };
    return colors[type] || '#6B7280';
  };

  const getPostTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      accommodation: 'Housing',
      marketplace: 'Marketplace',
      roommate_search: 'Roommate Search',
      event: 'Event',
      question: 'Question',
      general: 'General'
    };
    return labels[type] || type;
  };

  const getCreateTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      post: 'Post',
      marketplace: 'Item',
      room: 'Room',
      roommate: 'Roommate Search'
    };
    return labels[type] || type;
  };

  // Action handlers
  const handleLikePost = (postId: string) => {
    Alert.alert('Like Post', 'Post liked!');
  };

  const handleCommentPost = (postId: string) => {
    Alert.alert('Comment', 'Comment feature coming soon!');
  };

  const handleSharePost = (postId: string) => {
    Alert.alert('Share Post', 'Share feature coming soon!');
  };

  const handleContactUser = (userId: string) => {
    Alert.alert('Contact User', 'Contact feature coming soon!');
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#111827' : '#F9FAFB' }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={[styles.headerTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          Community
        </Text>
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: '#3B82F6' }]}
          onPress={() => setShowCreateModal(true)}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
        <Ionicons name="search" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
        <TextInput
          style={[styles.searchInput, { color: isDark ? '#F9FAFB' : '#111827' }]}
          placeholder="Search posts, items, rooms..."
          placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category Tabs */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.categoryTabs}
        contentContainerStyle={styles.categoryTabsContent}
      >
        {POST_CATEGORIES.map((category) => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryTab,
              selectedCategory === category.id && { backgroundColor: category.color }
            ]}
            onPress={() => setSelectedCategory(category.id)}
          >
            <Ionicons 
              name={category.icon as keyof typeof Ionicons.glyphMap} 
              size={20} 
              color={selectedCategory === category.id ? 'white' : category.color} 
            />
            <Text style={[
              styles.categoryTabText,
              { color: selectedCategory === category.id ? 'white' : category.color }
            ]}>
              {category.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Tab Navigation */}
      <View style={styles.tabNavigation}>
        {[
          { id: 'feed', label: 'Feed', icon: 'home' },
          { id: 'marketplace', label: 'Marketplace', icon: 'bag' },
          { id: 'rooms', label: 'Rooms', icon: 'home' },
          { id: 'roommates', label: 'Roommates', icon: 'people' },
          { id: 'members', label: 'Members', icon: 'people-circle' }
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.tabButton,
              selectedTab === tab.id && { backgroundColor: isDark ? '#374151' : '#E5E7EB' }
            ]}
            onPress={() => setSelectedTab(tab.id as any)}
          >
            <Ionicons 
              name={tab.icon as keyof typeof Ionicons.glyphMap} 
              size={20} 
              color={selectedTab === tab.id ? '#3B82F6' : isDark ? '#9CA3AF' : '#6B7280'} 
            />
            <Text style={[
              styles.tabLabel,
              { color: selectedTab === tab.id ? '#3B82F6' : isDark ? '#9CA3AF' : '#6B7280' }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      <View style={styles.tabContent}>
        {renderTabContent()}
      </View>

      {/* Create Post Modal */}
      {renderCreatePostModal()}

      {/* Refresh Control */}
      <RefreshControl
        refreshing={refreshing}
        onRefresh={handleRefresh}
        colors={['#3B82F6']}
        tintColor={isDark ? '#9CA3AF' : '#6B7280'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  createButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
  },
  categoryTabs: {
    marginBottom: 20,
  },
  categoryTabsContent: {
    paddingHorizontal: 20,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryTabText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  filterButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sortButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  tabNavigation: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 12,
  },
  tabLabel: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '500',
  },
  tabContent: {
    flex: 1,
  },
  postsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  postCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  postUserAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  postUserInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  postUserName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postLocation: {
    fontSize: 14,
    marginRight: 10,
  },
  postTime: {
    fontSize: 12,
  },
  postReliability: {
    alignItems: 'flex-end',
  },
  reliabilityScore: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  reliabilityLabel: {
    fontSize: 10,
  },
  postTypeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 12,
  },
  postTypeText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  postTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  postContent: {
    fontSize: 14,
    marginBottom: 12,
  },
  postImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  postImage: {
    width: (width - 40 - 16) / 2, // Two images per row
    height: 150,
    borderRadius: 10,
    marginRight: 8,
    marginBottom: 8,
  },
  postDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
    marginBottom: 4,
  },
  detailText: {
    fontSize: 14,
  },
  postTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  postTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 4,
  },
  postTagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  postAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  postActionText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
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
  placeholderText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 60,
  },
  leaderboardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  marketplaceContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  roomsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  insightsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    flex: 1,
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalPublishButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  modalPublishText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  createTypeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  createTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  createTypeButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  createForm: {
    marginBottom: 20,
  },
  createInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  createInputHalf: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  createRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  createDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  createDropdownText: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filtersModal: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  filtersContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  filterOptionText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '500',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
}); 