/**
 * ✅ REFACTORED: Enhanced Community Screen
 * 
 * This is a modular version of the community screen that breaks down
 * the large monolithic component into smaller, focused modules.
 */

import React, { useState, useEffect, memo, useMemo, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  StyleSheet,
  TextInput,
  Pressable,
  Modal,
  Alert,
  Animated as RNAnimated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  withTiming,
  interpolate,
  runOnJS,
} from "react-native-reanimated";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigationChromeStore } from "../state/useNavigationChromeStore";

// Import modular components
import { useCommunityDataManager } from './community/CommunityDataManager';
import { useCommunityActions } from './community/CommunityActions';
import { renderCategoryTabs, COMMUNITY_CATEGORIES } from './community/CommunityUIComponents';
import { InstagramStyleFeedCard } from '../components/community/InstagramStyleFeedCard';
import FeedCardSkeleton from '../components/community/FeedCardSkeleton';
import EmptyState from '../components/community/EmptyState';
import CompactLeaderboard from '../components/community/CompactLeaderboard';

// Import existing components
import TopBar from "../components/TopBar";
import PurposeDrivenStories from "../components/community/PurposeDrivenStories";
import QuickPreviewModal from "../components/community/QuickPreviewModal";
import ShareModal from "../components/community/ShareModal";
import QuickCommentModal from "../components/community/QuickCommentModal";
import OwnerActionsModal from "../components/community/OwnerActionsModal";

// Import types and services
import { RootStackParamList, CommunityPost, MarketplaceItem, RoomListing, RoommateSearch, CommunityEvent } from "../types";
import { useTheme } from "../context/ThemeContext";
import { useProfileStore } from "../state/stores/useProfileStore";
import { devConsole } from "../utils/consoleCleanup";
import { getCurrentUserId } from "../utils/authUtils";
import { selectEngagementState } from "../utils/communityEngagementSelectors";
import { communityService, type UnifiedFeedItem } from "../services/facade/communityService";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

const CONTENT_HORIZONTAL_PADDING = 8;

const EnhancedCommunityScreen = memo(function EnhancedCommunityScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useProfileStore();
  
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  const userId = getCurrentUserId();

  // Log mount only once on initial mount (not on every render)
  const hasLoggedMountRef = useRef(false);
  useEffect(() => {
    if (!hasLoggedMountRef.current && userId) {
      devConsole.log('🔍 EnhancedCommunityScreen mounted:', {
        hasCurrentUser: !!currentUser,
        currentUserId: currentUser?.id,
        currentUserName: currentUser?.name,
        effectiveUserId: userId,
        hasUserId: !!userId,
      });
      hasLoggedMountRef.current = true;
    }
  }, [userId, currentUser?.id, currentUser?.name]);

  // Get incoming tab from navigation params
  const incomingTab = (route.params as { initialTab?: string } | undefined)?.initialTab;
  const initialTab = !incomingTab || incomingTab === "all" ? "feed" : incomingTab;

  // UI State
  const [selectedCategory, setSelectedCategory] = useState(initialTab || 'feed');
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<'newest' | 'most_liked' | 'trending'>('newest');
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showCreationMenu, setShowCreationMenu] = useState(false);
  const [showFABPanel, setShowFABPanel] = useState(false);
  const [showInsightsModal, setShowInsightsModal] = useState(false);
  const [showOwnerActionsModal, setShowOwnerActionsModal] = useState(false);
  const [showQuickPreview, setShowQuickPreview] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showQuickComment, setShowQuickComment] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visibleItems, setVisibleItems] = useState<Set<string>>(new Set()); // ✅ PERFORMANCE: Track visible items for lazy loading
  
  // Selected item state
  const [selectedItem, setSelectedItem] = useState<{id: string, type: string, userId: string} | null>(null);
  const [previewItem, setPreviewItem] = useState<CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent | null>(null);
  const [previewType, setPreviewType] = useState<string>('post');
  const [shareItem, setShareItem] = useState<CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent | null>(null);
  const [shareItemType, setShareItemType] = useState<'post' | 'marketplace' | 'room' | 'roommate' | 'event'>('post');
  
  // Comment state
  const [commentItemId, setCommentItemId] = useState('');
  const [commentItemType, setCommentItemType] = useState('post');
  const [commentItemTitle, setCommentItemTitle] = useState('');
  
  // Removed redundant filter state - filters available in search
  
  const updateRouteScroll = useNavigationChromeStore((state) => state.updateRouteScroll);
  const routeName = route.name;
  const lastOffsetRef = useRef(0);
  const directionRef = useRef<'up' | 'down' | 'idle'>('idle');

  const handleOpenSearch = useCallback(() => {
    navigation.navigate("CommunitySearch" as any);
  }, [navigation]);

  const handleJoinCommunity = useCallback(
    () => {
      Alert.alert("Join Community", "This feature is not yet implemented.");
    },
    []
  );

  // Animation state
  const slideAnim = useState(new RNAnimated.Value(0))[0];
  const rotateAnim = useState(new RNAnimated.Value(0))[0];
  const collapseProgress = useSharedValue(0);
  const [storiesCollapsed, setStoriesCollapsed] = useState(false);

  const storyRailAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(collapseProgress.value, [0, 1], [0, -12]) },
      { scale: interpolate(collapseProgress.value, [0, 1], [1, 0.94]) },
    ],
    opacity: interpolate(collapseProgress.value, [0, 1], [1, 0.92]),
  }));

  const tabsAnimatedStyle = useAnimatedStyle(() => ({
    marginTop: interpolate(collapseProgress.value, [0, 1], [12, 6]),
    transform: [{ translateY: interpolate(collapseProgress.value, [0, 1], [0, -8]) }],
    opacity: interpolate(collapseProgress.value, [0, 1], [1, 0.95]),
  }));

  // Use modular data manager
  const {
    communityPosts,
    marketplaceItems,
    roomListings,
    roommateSearches,
    communityEvents,
    isLoading,
    refreshing,
    error: dataError,
    communityStats,
    stories, // Real story data
    markStoryViewed,
    markPostViewed,
    loadCommunityData,
    handleRefresh,
    getUserBudgetForCategory,
    postViews,
    storyWindowMs,
  } = useCommunityDataManager();
  
  // Use dataError from data manager, or local error state
  const displayError = error || dataError;
  
  // ✅ PERFORMANCE: Use FeedAssemblyService to extract feed assembly logic
  const unifiedFeedData = React.useMemo(() => {
    const result = communityService.feed.assembleLocal(
      {
        communityPosts,
        marketplaceItems,
        roomListings,
        roommateSearches,
        communityEvents,
      },
      {
        postViews,
        storyWindowMs,
        userId,
      }
    );
    return result.items;
  }, [communityPosts, marketplaceItems, roomListings, roommateSearches, communityEvents, postViews, storyWindowMs, userId]);
  
  // ✅ PERFORMANCE: Use FeedAssemblyService for filtering and sorting
  const filteredFeedData = React.useMemo(() => {
    // ✅ SAFETY: Ensure unifiedFeedData is always an array
    const safeUnifiedFeedData = Array.isArray(unifiedFeedData) ? unifiedFeedData : [];
    const filtered = communityService.feed.filter(safeUnifiedFeedData, selectedCategory, userId);
    return communityService.feed.sort(filtered, sortBy);
  }, [unifiedFeedData, selectedCategory, userId, sortBy]);
  
  // Use modular actions
  const actions = useCommunityActions(
    currentUser,
    selectedItem,
    setSelectedItem,
    setShowOwnerActionsModal,
    setShowQuickComment,
    setCommentItemId,
    setCommentItemType,
    setCommentItemTitle,
    setShowShareModal,
    setShareItem,
    (type: string) => setShareItemType(type as any)
  );
  
  // Load data on mount - use ref to prevent infinite loops
  const hasLoadedRef = useRef<string | null>(null); // Track which userId we've loaded for
  const loadDataRef = useRef(loadCommunityData);
  loadDataRef.current = loadCommunityData;
  
  useEffect(() => {
    if (!userId) {
      return;
    }
    
    // Only load if we haven't loaded for this userId yet
    if (hasLoadedRef.current === userId) {
      return;
    }
    
    hasLoadedRef.current = userId;
    loadDataRef.current();
  }, [userId]); // Only depend on userId, not loadCommunityData
  
  // ✅ PERFORMANCE: Mark first few items as visible for immediate loading
  useEffect(() => {
    // ✅ SAFETY: Ensure filteredFeedData is an array before accessing length
    if (Array.isArray(filteredFeedData) && filteredFeedData.length > 0) {
      // Mark first 5 items as visible immediately for initial render
      const initialVisible = new Set<string>();
      filteredFeedData.slice(0, 5).forEach(item => {
        if (item?.id) {
          initialVisible.add(item.id);
        }
      });
      // Only update if we have new items
      setVisibleItems(prev => {
        const merged = new Set(prev);
        initialVisible.forEach(id => merged.add(id));
        // Only update if there are new items
        if (merged.size > prev.size) {
          return merged;
        }
        return prev;
      });
    }
  }, [filteredFeedData?.length || 0]); // Only depend on length to avoid infinite loops
  
  // ✅ MEMORY FIX: Clean up visibleItems Set periodically to prevent memory leaks
  useEffect(() => {
    // ✅ SAFETY: Ensure filteredFeedData is an array before accessing
    if (!Array.isArray(filteredFeedData)) {
      return;
    }
    
    // Clean up when feed data changes significantly
    const feedIds = new Set(filteredFeedData.map(item => item.id));
    
    setVisibleItems(prev => {
      const cleaned = new Set<string>();
      
      // Keep only items that are still in the filtered feed
      prev.forEach(id => {
        if (feedIds.has(id)) {
          cleaned.add(id);
        }
      });
      
      // Limit to max 50 visible items to prevent memory issues (reduced from 100)
      if (cleaned.size > 50) {
        const limited = Array.from(cleaned).slice(-50);
        return new Set(limited);
      }
      
      return cleaned;
    });
  }, [filteredFeedData?.length || 0]); // Clean up when feed size changes

  // Event handlers
  const handleCreateContent = (type: string) => {
    setShowCreationMenu(false);
    navigation.navigate('CommunityCreation' as any, { initialTab: type });
  };

  const handleFABPress = () => {
    if (showFABPanel) {
      // Close panel
      setShowFABPanel(false);
      RNAnimated.parallel([
        RNAnimated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        RNAnimated.timing(rotateAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Open panel
      setShowFABPanel(true);
      RNAnimated.parallel([
        RNAnimated.timing(slideAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        RNAnimated.timing(rotateAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const handleFABActionPress = (action: 'messages' | 'create' | 'saved' | 'quick' | 'ride') => {
    setShowFABPanel(false);
    RNAnimated.parallel([
      RNAnimated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      RNAnimated.timing(rotateAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    switch (action) {
      case 'create':
        // Navigate to post creation screen
        navigation.navigate('CommunityCreation' as any, { initialTab: 'post' });
        break;
      case 'messages':
        navigation.navigate('Chat' as any);
        break;
      case 'saved':
        // Navigate to saved items
        setSelectedCategory('saved');
        break;
      case 'quick':
        // Show quick actions modal
        setShowCreationMenu(true);
        break;
      case 'ride':
        // Navigate to ride creation with community context
        navigation.navigate('CreateRide' as any, { 
          rideDescription: 'Ride available in community',
        });
        break;
    }
  };

  const handleSearch = () => {
    navigation.navigate('Search' as any, { 
      query: searchQuery,
      type: 'community'
    });
  };

  // Removed redundant filter functions - filters available in search

  const handleLongPress = (item: any, type: string) => {
    setPreviewItem(item);
    setPreviewType(type);
    setShowQuickPreview(true);
  };

  // Render functions

  const renderUnifiedFeedCard = React.useCallback((item: UnifiedFeedItem) => {
    // ✅ SECURITY: Use authenticated userId for owner check and like/save state
    const ownerId =
      (item.data as any).userId ??
      (item.data as any).ownerId ??
      (item.data as any).sellerId ??
      (item.data as any).hostId ??
      null;
    const isOwner = !!userId && !!ownerId && userId === ownerId;
    
    // ✅ Use centralized selectors for consistent engagement state
    const engagement = selectEngagementState(item.data, userId);
    const { isLiked, isSaved } = engagement;

    // ✅ PERFORMANCE: Check if item is visible for lazy loading
    const isVisible = visibleItems.has(item.id);

    const handleCardPress = () => {
      markPostViewed(item.id, item.timestamp.getTime());
      navigation.navigate('UnifiedCommunityDetail' as any, {
        contentId: item.id,
        contentType: item.type,
      });
    };

    return (
      <InstagramStyleFeedCard
        item={item}
        onPress={handleCardPress}
        onLongPress={() => handleLongPress(item.data, item.type)}
        onLike={async () => {
          await actions.handleLike(item.id, item.type);
          // Refresh feed to show updated like state
          loadCommunityData();
        }}
        onSave={async () => {
          await actions.handleSave(item.id, item.type);
          // Refresh feed to show updated save state
          loadCommunityData();
        }}
        onShare={() => actions.handleShare(item.data, item.type)}
        onComment={() => {
          // ✅ Navigate to detail screen with comments open instead of modal
          navigation.navigate('UnifiedCommunityDetail' as any, {
            contentId: item.id,
            contentType: item.type,
            openComments: true, // Signal to detail screen to open comments
          });
        }}
        onOwnerActions={() => actions.handleOwnerActions(item.id, item.type, ownerId || (item.data as any).author?.id)}
        onViewerActions={() => actions.handleViewerActions(item.id, item.type, ownerId || (item.data as any).author?.id)}
        isLiked={isLiked}
        isSaved={isSaved}
        isOwner={isOwner}
        isVisible={isVisible} // ✅ PERFORMANCE: Pass visibility for lazy loading
      />
    );
  }, [currentUser, navigation, actions, markPostViewed, userId, visibleItems]);

  const renderFeedItem = React.useCallback(({ item, index }: { item: UnifiedFeedItem | any; index: number }) => 
    isLoading && (!Array.isArray(filteredFeedData) || filteredFeedData.length === 0) ? (
      <FeedCardSkeleton key={`skeleton-${index}`} />
    ) : (
      renderUnifiedFeedCard(item as UnifiedFeedItem)
    )
  , [isLoading, filteredFeedData?.length || 0, renderUnifiedFeedCard]);

  const extractKey = React.useCallback((item: UnifiedFeedItem | any, index: number) => {
    if (isLoading && (!Array.isArray(filteredFeedData) || filteredFeedData.length === 0)) {
      return `skeleton-${index}`;
    }
    // Keys must be stable and based on real IDs
    const key = item?.id ? `${item.type}-${item.id}` : `skip-${index}`;
    if (!item?.id) {
      devConsole.warn('⚠️ Feed item missing id encountered during key extraction. Item will be skipped.');
    }
    return key;
  }, [isLoading, filteredFeedData?.length || 0]);

  // ✅ PERFORMANCE: Track visible items for lazy image loading
  const viewabilityConfig = React.useRef({
    itemVisiblePercentThreshold: 50, // Item is considered visible when 50% is visible
    minimumViewTime: 100, // Minimum time item must be visible (ms)
    waitForInteraction: false, // Don't wait for interaction to mark as visible
  }).current;

  const onViewableItemsChanged = React.useCallback(({ viewableItems }: { 
    viewableItems: Array<{ item: UnifiedFeedItem | any; key: string; index: number | null }>; 
    changed?: Array<{ item: UnifiedFeedItem | any; key: string; index: number | null; isViewable: boolean }> 
  }) => {
    // ✅ MEMORY FIX: Only track currently visible items, limit to 50
    const visibleIds = new Set<string>();
    
    // Add all currently viewable items (limit to first 50 for memory efficiency)
    viewableItems.slice(0, 50).forEach(({ item }) => {
      if (item && item.id) {
        visibleIds.add(item.id);
      }
    });
    
    // ✅ MEMORY FIX: Update visible items set, replacing old set instead of merging
    setVisibleItems(visibleIds);
  }, []);

  const handleScroll = useAnimatedScrollHandler((event) => {
    const offsetY = event.contentOffset.y;
    const target = offsetY > 120 ? 1 : 0;
    if (collapseProgress.value !== target) {
      collapseProgress.value = withTiming(target, { duration: 260 });
      runOnJS(setStoriesCollapsed)(target === 1);
    }
    const delta = offsetY - lastOffsetRef.current;
    if (Math.abs(delta) > 2) {
      directionRef.current = delta > 0 ? 'down' : 'up';
      lastOffsetRef.current = offsetY;
    }
    const { contentSize, layoutMeasurement } = event;
    const maxScrollable = Math.max(1, contentSize.height - layoutMeasurement.height);
    const progress = maxScrollable <= 1 ? 0 : Math.min(1, Math.max(0, offsetY / maxScrollable));
    runOnJS(updateRouteScroll)(routeName, {
      scrollY: offsetY,
      direction: directionRef.current,
      progress,
    });
  });

  const renderEnhancedContent = () => {
    return (
      <View style={styles.container}>
        <TopBar
          title="Community"
          variant="community"
          showChatButton={true}
          onChatPress={() => navigation.navigate('Inbox' as any)}
          rightIcon="options-outline"
          onRightPress={() => setShowSortMenu(true)}
        />

        <View style={styles.storySection}>
          <Animated.View style={[styles.storyRailWrapper, storyRailAnimatedStyle]}>
            <PurposeDrivenStories
              stories={stories}
              onStoryPress={(story) => {
                if (story.postData) {
                  navigation.navigate('UnifiedCommunityDetail' as any, {
                    contentId: story.id,
                    contentType: 'post',
                  });
                } else {
                  navigation.navigate('UnifiedCommunityDetail' as any, {
                    contentId: story.id,
                    contentType: story.type,
                  });
                }
              }}
              onCreateStory={() => {
                navigation.navigate('CommunityCreation' as any, { type: 'post' });
              }}
              onNavigateToCreation={(type, context) => {
                navigation.navigate('CommunityCreation' as any, {
                  type: type as any,
                  context: context,
                });
              }}
              onStoryViewed={(story) => markStoryViewed(story.id, story.timestamp.getTime())}
              collapsed={storiesCollapsed}
            />
          </Animated.View>

          <Animated.View style={[styles.tabsWrapper, tabsAnimatedStyle]}>
            {renderCategoryTabs(selectedCategory, setSelectedCategory, isDark)}
          </Animated.View>
        </View>

        {/* Removed redundant filter chips and search bar - now in topbar */}

        {/* Leaderboard - Compact View */}
        {selectedCategory === 'leaderboard' && (
          <View style={{ flex: 1 }}>
            <CompactLeaderboard category="overall" />
            <Pressable
              style={{
                margin: 16,
                padding: 16,
                backgroundColor: colors.primary,
                borderRadius: 12,
                alignItems: 'center',
              }}
              onPress={() => navigation.navigate('Leaderboard' as any)}
            >
              <Text style={{ color: colors.textInverse, fontSize: 16, fontWeight: '600' }}>
                View Full Leaderboard
              </Text>
            </Pressable>
          </View>
        )}

        {/* Feed - Only show for content categories */}
        {selectedCategory !== 'leaderboard' && (
          <AnimatedFlatList
            data={isLoading && (!Array.isArray(filteredFeedData) || filteredFeedData.length === 0) ? Array(5).fill({}) : (filteredFeedData || [])}
            renderItem={renderFeedItem}
            keyExtractor={extractKey}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            // ✅ PERFORMANCE: Add FlatList optimizations to reduce visual lag
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
            windowSize={10}
            initialNumToRender={5}
            updateCellsBatchingPeriod={50}
            // ✅ PERFORMANCE: Track visible items for lazy image loading
            viewabilityConfig={viewabilityConfig}
            onViewableItemsChanged={onViewableItemsChanged}
            // Note: getItemLayout removed - feed cards have variable heights based on content
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.feedContainer,
              { paddingHorizontal: CONTENT_HORIZONTAL_PADDING },
              (!Array.isArray(filteredFeedData) || filteredFeedData.length === 0) && !isLoading && !displayError && styles.emptyContainer
            ]}
            ListEmptyComponent={
              !isLoading && (!Array.isArray(filteredFeedData) || filteredFeedData.length === 0) ? (
                <View style={styles.emptyContainer}>
                  {displayError ? (
                    // ✅ ERROR STATE: Show error with retry button
                    <EmptyState
                      title="Unable to load content"
                      description={displayError}
                      icon="alert-circle-outline"
                      actionText="Try Again"
                      onAction={() => {
                        setError(null);
                        loadCommunityData();
                      }}
                    />
                  ) : (
                    // ✅ EMPTY STATE: Add action button to create content
                    <EmptyState
                      title="No content yet"
                      description="Be the first to share something with the community!"
                      icon="add-circle-outline"
                      actionText="Create Post"
                      onAction={() => {
                        navigation.navigate('CommunityCreation' as any, { initialTab: 'post' });
                      }}
                    />
                  )}
                </View>
              ) : null
            }
          />
        )}

        {/* Sort Menu Modal */}
        <Modal
          visible={showSortMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowSortMenu(false)}
        >
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
            onPress={() => setShowSortMenu(false)}
          >
            <Pressable
              style={{
                backgroundColor: colors.surface,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 20,
                paddingBottom: Math.max(insets.bottom + 20, 20),
              }}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary }}>
                  Sort Feed
                </Text>
                <Pressable onPress={() => setShowSortMenu(false)}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </Pressable>
              </View>
              
              {[
                { id: 'newest' as const, label: 'Newest First', icon: 'time-outline', description: 'Show most recent posts' },
                { id: 'most_liked' as const, label: 'Most Liked', icon: 'heart-outline', description: 'Show posts with most likes' },
                { id: 'trending' as const, label: 'Trending', icon: 'trending-up-outline', description: 'Show trending posts' },
              ].map((option) => (
                <Pressable
                  key={option.id}
                  onPress={() => {
                    setSortBy(option.id);
                    setShowSortMenu(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 16,
                    borderRadius: 12,
                    backgroundColor: sortBy === option.id ? colors.primary + '15' : colors.surfaceVariant,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: sortBy === option.id ? colors.primary : colors.border,
                  }}
                >
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: sortBy === option.id ? colors.primary + '20' : colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Ionicons
                      name={option.icon as any}
                      size={20}
                      color={sortBy === option.id ? colors.primary : colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: colors.textPrimary,
                    }}>
                      {option.label}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2,
                    }}>
                      {option.description}
                    </Text>
                  </View>
                  {sortBy === option.id && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </Pressable>
          </Pressable>
        </Modal>

        {/* Enhanced FAB */}
        <View style={[styles.fabContainer, { bottom: Math.max(100, (insets?.bottom || 0) + 100) }]}>
          {/* FAB Panel */}
          {showFABPanel && (
            <RNAnimated.View
              style={[
                styles.fabPanel,
                {
                  backgroundColor: colors.card,
                  transform: [{
                    translateY: slideAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [100, 0],
                    }),
                  }],
                },
              ]}
            >
              <TouchableOpacity
                style={styles.fabAction}
                onPress={() => handleFABActionPress('create')}
                activeOpacity={0.7}
              >
                <View style={[styles.fabActionIcon, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="create-outline" size={22} color={colors.primary} />
                </View>
                <Text style={[styles.fabActionText, { color: colors.textPrimary }]}>Create Post</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.fabAction}
                onPress={() => handleFABActionPress('messages')}
                activeOpacity={0.7}
              >
                <View style={[styles.fabActionIcon, { backgroundColor: '#10B981' + '20' }]}>
                  <Ionicons name="chatbubbles-outline" size={22} color="#10B981" />
                </View>
                <Text style={[styles.fabActionText, { color: colors.textPrimary }]}>Messages</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.fabAction}
                onPress={() => {
                  setShowFABPanel(false);
                  navigation.navigate('CommunityCreation' as any, { initialTab: 'marketplace' });
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.fabActionIcon, { backgroundColor: '#F59E0B' + '20' }]}>
                  <Ionicons name="bag-outline" size={22} color="#F59E0B" />
                </View>
                <Text style={[styles.fabActionText, { color: colors.textPrimary }]}>Marketplace</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.fabAction}
                onPress={() => {
                  setShowFABPanel(false);
                  navigation.navigate('CommunityCreation' as any, { initialTab: 'room' });
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.fabActionIcon, { backgroundColor: '#8B5CF6' + '20' }]}>
                  <Ionicons name="home-outline" size={22} color="#8B5CF6" />
                </View>
                <Text style={[styles.fabActionText, { color: colors.textPrimary }]}>Room Listing</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.fabAction}
                onPress={() => handleFABActionPress('ride')}
                activeOpacity={0.7}
              >
                <View style={[styles.fabActionIcon, { backgroundColor: '#EF4444' + '20' }]}>
                  <Ionicons name="car-outline" size={22} color="#EF4444" />
                </View>
                <Text style={[styles.fabActionText, { color: colors.textPrimary }]}>Ride Available</Text>
              </TouchableOpacity>
            </RNAnimated.View>
          )}
          
          {/* Main FAB Button */}
          <TouchableOpacity
            style={[styles.fab, { backgroundColor: colors.primary }]}
            onPress={handleFABPress}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Create new content"
            accessibilityHint="Tap to create a new post, marketplace item, room listing, or event"
          >
            <LinearGradient
              colors={['#60A5FA', '#3B82F6', '#2563EB']}
              style={styles.fabGradient}
            >
              <RNAnimated.View
                style={{
                  transform: [{
                    rotate: rotateAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '45deg'],
                    }),
                  }],
                }}
              >
                <Ionicons name={showFABPanel ? "close" : "add"} size={28} color="#FFFFFF" />
              </RNAnimated.View>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Modals */}
        <QuickPreviewModal
          visible={showQuickPreview}
          item={previewItem}
          type={previewType}
          onClose={() => setShowQuickPreview(false)}
          onViewFull={() => {
            if (previewItem) {
              setShowQuickPreview(false);
              navigation.navigate('UnifiedCommunityDetail' as any, {
                contentId: previewItem.id,
                contentType: previewType,
              });
            }
          }}
          onMessage={() => {
            if (previewItem) {
              setShowQuickPreview(false);
              const userId = (previewItem as any).userId || (previewItem as any).sellerId || (previewItem as any).ownerId;
              const userName = (previewItem as any).userName || (previewItem as any).sellerName || (previewItem as any).ownerName;
              const userAvatar = (previewItem as any).userProfilePicture || (previewItem as any).userAvatar || (previewItem as any).sellerAvatar;
              navigation.navigate('Chat' as any, {
                userId,
                userName: userName || 'User',
                userAvatar,
              });
            }
          }}
          onSave={() => {
            if (previewItem && currentUser) {
              actions.handleSave(previewItem.id, previewType);
            }
          }}
        />

        <ShareModal
          visible={showShareModal}
          item={shareItem}
          itemType={shareItemType}
          onClose={() => setShowShareModal(false)}
        />

        <QuickCommentModal
          visible={showQuickComment}
          itemId={commentItemId}
          itemType={commentItemType}
          itemTitle={commentItemTitle}
          onSubmit={async (text) => {
            try {
            await actions.handleSubmitComment(text);
            setShowQuickComment(false);
              // ✅ Unified helper already refreshes store, but refresh feed UI to reflect updated counts
            loadCommunityData();
            } catch (error) {
              // Error already handled by handleSubmitComment
              devConsole.warn('⚠️ Comment submission error handled:', error);
            }
          }}
          onClose={() => setShowQuickComment(false)}
        />

        {/* Owner Actions Modal */}
        <OwnerActionsModal
          visible={showOwnerActionsModal}
          onClose={() => {
            setShowOwnerActionsModal(false);
            setSelectedItem(null);
          }}
          onEdit={() => {
            if (selectedItem) {
              navigation.navigate('CommunityCreation' as any, {
                type: selectedItem.type,
                initialTab: selectedItem.type,
                editItemId: selectedItem.id,
              });
            }
          }}
          onDelete={() => {
            if (selectedItem) {
              actions.handleDeleteContent();
            }
          }}
          onMarkAsSold={() => {
            if (selectedItem) {
              actions.handleMarkAsSold();
            }
          }}
          onDuplicate={() => {
            if (selectedItem) {
              actions.handleDuplicateContent();
            }
          }}
          contentType={selectedItem?.type || 'post'}
          isMarketplace={selectedItem?.type === 'marketplace'}
        />
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {renderEnhancedContent()}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  storySection: {
    paddingTop: 12,
    paddingBottom: 16,
    paddingHorizontal: CONTENT_HORIZONTAL_PADDING,
    backgroundColor: 'transparent',
  },
  storyRailWrapper: {
    marginTop: 12,
    overflow: 'visible',
  },
  tabsWrapper: {
    marginTop: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginRight: 8,
  },
  feedContainer: {
    paddingBottom: 120, // Increased to account for FAB positioning
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  fabContainer: {
    position: 'absolute',
    // Positioned above bottom navigation (68px nav + safe area + padding)
    right: 20,
    zIndex: 1000,
    alignItems: 'flex-end',
  },
  fab: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    overflow: 'hidden',
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabPanel: {
    position: 'absolute',
    bottom: 80,
    right: 0,
    borderRadius: 16,
    padding: 12,
    minWidth: 200,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  fabAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 4,
  },
  fabActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fabActionText: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
});

export default EnhancedCommunityScreen;