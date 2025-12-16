/**
 * Community Data Management - OPTIMIZED
 * 
 * Simplified data management that uses the community store directly
 * instead of maintaining redundant state.
 */

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommunityPost, MarketplaceItem, RoomListing, RoommateSearch, CommunityEvent } from '../../types';
import { useProfileStore } from '../../state/stores/useProfileStore';
import { useFriendsStore } from '../../state/stores/useFriendsStore';
import { useCommunityPostsStore } from '../../state/stores/useCommunityPostsStore';
import { useCommunityMarketplaceStore } from '../../state/stores/useCommunityMarketplaceStore';
import { useCommunityRoomsStore } from '../../state/stores/useCommunityRoomsStore';
import { useCommunityMetaStore } from '../../state/stores/useCommunityMetaStore';
import { loadCommunityOverview } from '../../state/stores/communityDataLoader';
import { usePersonalFinanceStore } from '../../state/stores/usePersonalFinanceStore';
import { useAuthStore } from '../../state/useAuthStore';
import { devConsole } from '../../utils/consoleCleanup';
import { getStoryTheme } from '../../components/community/theme';

const STORY_NEW_WINDOW_HOURS = 24;
const STORY_NEW_WINDOW_MS = STORY_NEW_WINDOW_HOURS * 60 * 60 * 1000;

type StoryMetadata = {
  id: string;
  label: string;
  value: string;
};

type StoryPreview = {
  headline: string;
  tagline?: string;
  metadata: StoryMetadata[];
  accentColor: string;
  overlayIcon: string;
  primaryImage?: string;
  callout?: string;
};

export interface StoryItem {
  id: string;
  userId: string;
  userName: string;
  userImage: string;
  type: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  hasNew: boolean;
  timestamp: Date;
  // Full post data for story posts
  postData?: CommunityPost;
  preview?: StoryPreview;
  media?: string[];
  expiresAt?: Date | null;
}

export interface CommunityDataState {
  // ✅ IMPROVED: Using proper TypeScript types
  communityPosts: CommunityPost[];
  marketplaceItems: MarketplaceItem[];
  roomListings: RoomListing[];
  roommateSearches: RoommateSearch[];
  communityEvents: CommunityEvent[];
  
  // UI state
  isLoading: boolean;
  refreshing: boolean;
  stories: StoryItem[];
  storyViews: Record<string, number>;
  postViews: Record<string, number>;
  storyWindowMs: number;
  
  // Stats - computed from store data
  communityStats: {
    totalMembers: number;
    totalPosts: number;
    totalItems: number;
    totalRooms: number;
    totalSearches: number;
    totalEvents: number;
  };
}

export interface CommunityDataActions {
  loadCommunityData: () => Promise<void>;
  handleRefresh: () => void;
  loadStories: () => void;
  getUserBudgetForCategory: (category: 'housing' | 'shopping') => number;
  markStoryViewed: (storyId: string, viewedAt: number) => void;
  markPostViewed: (postId: string, viewedAt: number) => void;
}

export const useCommunityDataManager = () => {
  const { currentUser: profileUser } = useProfileStore();
  const { currentUser: userStoreUser } = useProfileStore();
  const { getCurrentUser } = useAuthStore();
  const { friends } = useFriendsStore();
  const {
    posts: communityPosts,
    isLoading: postsLoading,
  } = useCommunityPostsStore();

  const {
    items: marketplaceItems,
    isLoading: marketplaceLoading,
  } = useCommunityMarketplaceStore();

  const {
    roomListings,
    roommateSearches,
    isLoading: roomsLoading,
  } = useCommunityRoomsStore();

  const {
    events: communityEvents,
    isLoading: metaLoading,
  } = useCommunityMetaStore();
  const { budgets } = usePersonalFinanceStore();
  
  // ✅ FIXED: Use fallback to get current user from multiple sources
  const currentUser = profileUser || userStoreUser || (getCurrentUser() ? {
    id: getCurrentUser()!.id,
    name: getCurrentUser()!.name || getCurrentUser()!.email || 'User',
    email: getCurrentUser()!.email || '',
  } as any : null);

  // UI state only
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [storyViews, setStoryViews] = useState<Record<string, number>>({});
  const [postViews, setPostViews] = useState<Record<string, number>>({});

  const storyViewsKey = currentUser?.id ? `community_story_views_${currentUser.id}` : null;
  const postViewsKey = currentUser?.id ? `community_post_views_${currentUser.id}` : null;

  useEffect(() => {
    if (!storyViewsKey || !postViewsKey) {
      return;
    }

    let isMounted = true;

    const loadViewMaps = async () => {
      try {
        const [storedStories, storedPosts] = await Promise.all([
          AsyncStorage.getItem(storyViewsKey),
          AsyncStorage.getItem(postViewsKey),
        ]);

        if (!isMounted) {
          return;
        }

        if (storedStories) {
          try {
            setStoryViews(JSON.parse(storedStories));
          } catch (error) {
            devConsole.warn('⚠️ Failed to parse stored story views', error);
            setStoryViews({});
          }
        } else {
          setStoryViews({});
        }

        if (storedPosts) {
          try {
            setPostViews(JSON.parse(storedPosts));
          } catch (error) {
            devConsole.warn('⚠️ Failed to parse stored post views', error);
            setPostViews({});
          }
        } else {
          setPostViews({});
        }
      } catch (error) {
        devConsole.warn('⚠️ Failed to load view tracking maps', error);
      }
    };

    loadViewMaps();

    return () => {
      isMounted = false;
    };
  }, [storyViewsKey, postViewsKey]);

  const persistViewMap = useCallback(async (key: string | null, value: Record<string, number>) => {
    if (!key) {
      return;
    }
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      devConsole.warn('⚠️ Failed to persist view map', { key, error });
    }
  }, []);

  // ✅ OPTIMIZED: Compute stats from store data using useMemo
  const communityStats = useMemo(
    () => ({
      totalMembers: friends.length,
      totalPosts: communityPosts.length,
      totalItems: marketplaceItems.length,
      totalRooms: roomListings.length,
      totalSearches: roommateSearches.length,
      totalEvents: communityEvents.length,
    }),
    [
      friends.length,
      communityPosts.length,
      marketplaceItems.length,
      roomListings.length,
      roommateSearches.length,
      communityEvents.length,
    ]
  );

  const determineStoryFreshness = useCallback((createdAt: Date | string, expiresAt?: Date | string | null, lastViewedAt?: number) => {
    const createdAtMsRaw = new Date(createdAt).getTime();
    const createdAtMs = Number.isFinite(createdAtMsRaw) ? createdAtMsRaw : Date.now();
    const now = Date.now();
    const expiresAtMsRaw = expiresAt ? new Date(expiresAt).getTime() : undefined;
    const expiresAtMs = expiresAtMsRaw && Number.isFinite(expiresAtMsRaw) ? expiresAtMsRaw : undefined;
    const isWithinWindow = now - createdAtMs <= STORY_NEW_WINDOW_MS;
    const notExpired = !expiresAtMs ? true : expiresAtMs > now;
    const isUnread = !lastViewedAt || lastViewedAt < createdAtMs;
    return { createdAtMs, isWithinWindow, notExpired, isUnread };
  }, []);

  const normalizeMedia = useCallback((sources: Array<string | undefined | null>) => {
    const seen = new Set<string>();
    const media: string[] = [];
    sources.forEach((src) => {
      if (!src || typeof src !== 'string') {
        return;
      }
      if (seen.has(src)) {
        return;
      }
      seen.add(src);
      media.push(src);
    });
    return media;
  }, []);

  const buildPreviewMetadata = (entries: Array<StoryMetadata | null | undefined>) =>
    entries.filter((entry): entry is StoryMetadata => Boolean(entry && entry.value));

  const buildStoryPreview = useCallback((entry: CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent, type: StoryItem['type']): StoryPreview => {
    switch (type) {
      case 'marketplace': {
        const item = entry as MarketplaceItem;
        const theme = getStoryTheme('marketplace', false);
        const primaryImage = normalizeMedia([ (item as any).coverImage, ...(item.photos || []) ])[0];
        return {
          headline: item.title,
          tagline: item.city || undefined,
          metadata: buildPreviewMetadata([
            item.price !== undefined && item.price !== null ? { id: 'price', label: 'Price', value: `$${Number(item.price).toLocaleString()}` } : null,
            item.condition ? { id: 'condition', label: 'Condition', value: item.condition } : null,
          ]),
          accentColor: theme.accent,
          overlayIcon: 'bag-handle-outline',
          primaryImage,
          callout: item.city || undefined,
        };
      }
      case 'room': {
        const room = entry as RoomListing;
        const theme = getStoryTheme('room', false);
        const primaryImage = normalizeMedia([ (room as any).coverImage, ...(room.photos || []) ])[0];
        return {
          headline: room.title,
          tagline: room.city || undefined,
          metadata: buildPreviewMetadata([
            room.rent ? { id: 'rent', label: 'Rent', value: `$${Number(room.rent).toLocaleString()}/mo` } : null,
            room.roomType ? { id: 'type', label: 'Type', value: room.roomType === 'private' ? 'Private' : 'Shared' } : null,
            room.availableFrom ? { id: 'available', label: 'Available', value: new Date(room.availableFrom).toLocaleDateString() } : null,
          ]),
          accentColor: theme.accent,
          overlayIcon: 'home-outline',
          primaryImage,
          callout: room.city || undefined,
        };
      }
      case 'roommate': {
        const search = entry as RoommateSearch;
        const theme = getStoryTheme('roommate', false);
        const preferredCitiesText = Array.isArray(search.preferredCities)
          ? search.preferredCities.slice(0, 2).join(', ')
          : undefined;
        const primaryImage = normalizeMedia([ (search as any).coverImage, ...(((search as any).photos as string[]) || []) ])[0];
        return {
          headline: search.title,
          tagline: preferredCitiesText,
          metadata: buildPreviewMetadata([
            search.budget ? { id: 'budget', label: 'Budget', value: `$${search.budget.min} - $${search.budget.max}` } : null,
            (search as any).moveInDate ? { id: 'moveIn', label: 'Move In', value: new Date((search as any).moveInDate).toLocaleDateString() } : null,
          ]),
          accentColor: theme.accent,
          overlayIcon: 'people-outline',
          primaryImage,
          callout: preferredCitiesText,
        };
      }
      case 'event': {
        const event = entry as CommunityEvent;
        const theme = getStoryTheme('event', false);
        const primaryImage = normalizeMedia([event.coverImage, ...(event.images || [])])[0];
        return {
          headline: event.title,
          tagline: event.location?.city || undefined,
          metadata: buildPreviewMetadata([
            event.startDate ? { id: 'starts', label: 'Starts', value: new Date(event.startDate).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) } : null,
            event.endDate ? { id: 'ends', label: 'Ends', value: new Date(event.endDate).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) } : null,
          ]),
          accentColor: theme.accent,
          overlayIcon: 'calendar-outline',
          primaryImage,
          callout: event.location?.city || undefined,
        };
      }
      default: {
        const post = entry as CommunityPost;
        const theme = getStoryTheme('post', false);
        const contentSnippet = post.content ? `${post.content}`.replace(/\s+/g, ' ').trim() : '';
        const clipped = contentSnippet.length > 140 ? `${contentSnippet.slice(0, 140)}…` : contentSnippet;
        const firstTag = post.tags && post.tags.length > 0 ? `#${post.tags[0]}` : undefined;
        return {
          headline: post.title || clipped || 'Story update',
          tagline: clipped || undefined,
          metadata: buildPreviewMetadata([
            post.tags && post.tags.length > 1 ? { id: 'tag', label: 'Tag', value: `#${post.tags.slice(0, 2).join(' #')}` } : (firstTag ? { id: 'tag', label: 'Tag', value: firstTag } : null),
            post.likes ? { id: 'likes', label: 'Likes', value: `${post.likes}` } : null,
          ]),
          accentColor: theme.accent,
          overlayIcon: 'sparkles-outline',
          primaryImage: normalizeMedia([ (post as any).coverImage, ...(post.images || []), ...(((post as any).photos as string[]) || []) ])[0],
          callout: undefined,
        };
      }
    }
  }, [buildPreviewMetadata, normalizeMedia]);

  // Use refs to track previous values and prevent unnecessary recalculations
  const prevStoriesRef = useRef<string>(''); // Store serialized story IDs
  const isCalculatingRef = useRef(false); // Guard against concurrent calls

  const loadStories = useCallback(() => {
    // Guard: Prevent concurrent calls
    if (isCalculatingRef.current) {
      return;
    }
    isCalculatingRef.current = true;

    try {
      const recentContent: StoryItem[] = [];

      const buildStoryItem = (
        base: Omit<StoryItem, 'hasNew' | 'preview' | 'timestamp' | 'expiresAt'> & {
          createdAt: Date | string;
          expiresAt?: Date | string | null;
          preview: StoryPreview;
          media: string[];
        }
      ): StoryItem | null => {
        const { createdAt, expiresAt, preview, media, ...rest } = base;
        const viewedTimestamp = storyViews[rest.id];
        const { createdAtMs, isWithinWindow, notExpired, isUnread } = determineStoryFreshness(createdAt, expiresAt, viewedTimestamp);
        if (!notExpired) {
          return null;
        }
        return {
          ...rest,
          timestamp: new Date(createdAtMs),
          hasNew: isWithinWindow && isUnread,
          preview,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          media,
        };
      };

      // Story posts
      const storyPosts = communityPosts
      .filter(post => (post as any).isStory === true && post.status === 'active')
      .sort((a, b) => new Date((b as any).createdAt).getTime() - new Date((a as any).createdAt).getTime())
      .slice(0, 10);

    storyPosts.forEach(post => {
      const media = normalizeMedia([(post as any).coverImage, ...(post.images || []), ...(((post as any).photos as string[]) || [])]);
      const storyItem = buildStoryItem({
        id: post.id,
        userId: post.userId,
        userName: post.userName,
        userImage: (post as any).userProfilePicture || (post as any).userAvatar || (post as any).userImage || '',
        type: 'post',
        createdAt: (post as any).createdAt,
        expiresAt: ((post as any).storyExpiresAt as Date | undefined) || null,
        preview: buildStoryPreview(post, 'post'),
        media,
        postData: post,
      });
      if (storyItem) {
        recentContent.push(storyItem);
      }
    });

    // Highlighted marketplace items
    marketplaceItems
      .filter(item => (item as any).highlightInStories === true)
      .sort((a, b) => new Date((b as any).createdAt).getTime() - new Date((a as any).createdAt).getTime())
      .slice(0, 8)
      .forEach(item => {
        const media = normalizeMedia([((item as any).coverImage as string) || undefined, ...(item.photos || [])]);
        const storyItem = buildStoryItem({
          id: item.id,
          userId: (item as any).sellerId || item.userId,
          userName: (item as any).sellerName || item.userName,
          userImage: (item as any).sellerAvatar || (item as any).userProfilePicture || (item as any).sellerImage || '',
          type: 'marketplace',
          createdAt: (item as any).createdAt,
          expiresAt: ((item as any).storyExpiresAt as Date | undefined) || null,
          preview: buildStoryPreview(item, 'marketplace'),
          media,
        });
        if (storyItem) {
          recentContent.push(storyItem);
        }
      });

    // Highlighted room listings
    roomListings
      .filter(room => (room as any).highlightInStories === true)
      .sort((a, b) => new Date((b as any).createdAt).getTime() - new Date((a as any).createdAt).getTime())
      .slice(0, 8)
      .forEach(room => {
        const media = normalizeMedia([((room as any).coverImage as string) || undefined, ...(room.photos || [])]);
        const storyItem = buildStoryItem({
          id: room.id,
          userId: room.userId,
          userName: room.userName,
          userImage: (room as any).userProfilePicture || (room as any).ownerAvatar || '',
          type: 'room',
          createdAt: room.createdAt,
          expiresAt: ((room as any).storyExpiresAt as Date | undefined) || null,
          preview: buildStoryPreview(room, 'room'),
          media,
        });
        if (storyItem) {
          recentContent.push(storyItem);
        }
      });

    // Highlighted roommate searches
    roommateSearches
      .filter(search => (search as any).highlightInStories === true)
      .sort((a, b) => new Date((b as any).createdAt).getTime() - new Date((a as any).createdAt).getTime())
      .slice(0, 8)
      .forEach(search => {
        const media = normalizeMedia([((search as any).coverImage as string) || undefined, ...(((search as any).photos as string[]) || [])]);
        const storyItem = buildStoryItem({
          id: search.id,
          userId: search.userId,
          userName: search.userName,
          userImage: (search as any).userProfilePicture || (search as any).userAvatar || '',
          type: 'roommate',
          createdAt: search.createdAt,
          expiresAt: ((search as any).storyExpiresAt as Date | undefined) || null,
          preview: buildStoryPreview(search, 'roommate'),
          media,
        });
        if (storyItem) {
          recentContent.push(storyItem);
        }
      });

    // Highlighted events
    communityEvents
      .filter(event => (event as any).highlightInStories === true)
      .sort((a, b) => new Date((b as any).createdAt).getTime() - new Date((a as any).createdAt).getTime())
      .slice(0, 8)
      .forEach(event => {
        const media = normalizeMedia([((event as any).coverImage as string) || undefined, ...(event.images || [])]);
        const storyItem = buildStoryItem({
          id: event.id,
          userId: event.organizerId,
          userName: event.organizerName,
          userImage: (event as any).organizerAvatar || event.images?.[0] || '',
          type: 'event',
          createdAt: event.createdAt,
          expiresAt: ((event as any).storyExpiresAt as Date | undefined) || event.endDate,
          preview: buildStoryPreview(event, 'event'),
          media,
        });
        if (storyItem) {
          recentContent.push(storyItem);
        }
      });

    if (recentContent.length === 0 && communityPosts.length > 0) {
      communityPosts
        .slice(0, 6)
        .forEach(post => {
          if (!post?.id) {
            return;
          }
          const postMedia = post as unknown as { coverImage?: string; images?: string[]; photos?: string[] };
          const media = normalizeMedia([
            postMedia.coverImage,
            ...(postMedia.images || []),
            ...(postMedia.photos || []),
          ]);
          const fallbackStory = buildStoryItem({
            id: post.id,
            userId: post.userId,
            userName: post.userName,
            userImage: post.userProfilePicture || (post as any).userAvatar || (post as any).userImage || '',
            type: 'post',
            createdAt: post.createdAt,
            expiresAt: (post as any).storyExpiresAt || null,
            preview: buildStoryPreview(post, 'post'),
            media,
            postData: post,
          });
          if (fallbackStory) {
            recentContent.push(fallbackStory);
          }
        });
    }

      // Limit total stories and sort by freshness
      const sortedStories = recentContent
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 20);

      // Serialize story IDs for comparison
      const storyIds = sortedStories.map(s => s.id).sort().join(',');
      
      // Only update if stories actually changed to prevent infinite loops
      if (prevStoriesRef.current === storyIds) {
        isCalculatingRef.current = false;
        return; // No change, skip update
      }
      
      prevStoriesRef.current = storyIds;
      setStories(sortedStories);
    } finally {
      isCalculatingRef.current = false;
    }
  }, [
    communityPosts,
    marketplaceItems,
    roomListings,
    roommateSearches,
    communityEvents,
    storyViews,
    determineStoryFreshness,
    normalizeMedia,
    buildStoryPreview,
  ]);

  // Use ref to store the latest loadStories function
  const loadStoriesRef = useRef(loadStories);
  loadStoriesRef.current = loadStories;

  // Use useEffect with stable dependencies (lengths) to call loadStories when data changes
  // This prevents infinite loops by only triggering when data actually changes
  const dataLengthsRef = useRef({
    posts: communityPosts.length,
    items: marketplaceItems.length,
    rooms: roomListings.length,
    searches: roommateSearches.length,
    events: communityEvents.length,
  });

  useEffect(() => {
    const currentLengths = {
      posts: communityPosts.length,
      items: marketplaceItems.length,
      rooms: roomListings.length,
      searches: roommateSearches.length,
      events: communityEvents.length,
    };

    // Only call loadStories if data lengths changed (actual data change)
    const hasChanged = 
      currentLengths.posts !== dataLengthsRef.current.posts ||
      currentLengths.items !== dataLengthsRef.current.items ||
      currentLengths.rooms !== dataLengthsRef.current.rooms ||
      currentLengths.searches !== dataLengthsRef.current.searches ||
      currentLengths.events !== dataLengthsRef.current.events;

    if (hasChanged) {
      dataLengthsRef.current = currentLengths;
      // Call via ref to avoid dependency on loadStories function
      loadStoriesRef.current();
    }
  }, [
    communityPosts.length,
    marketplaceItems.length,
    roomListings.length,
    roommateSearches.length,
    communityEvents.length,
    // NOTE: loadStories NOT in dependencies - using ref instead
  ]);
  
  // Guard to prevent concurrent calls to loadCommunityData
  const isLoadingDataRef = useRef(false);

  const loadCommunityData = useCallback(async () => {
    // Guard: Prevent concurrent calls
    if (isLoadingDataRef.current) {
      return;
    }

    if (!currentUser?.id) {
      devConsole.log('❌ No current user, skipping data load');
      setError('Please sign in to view community content');
      return;
    }

    isLoadingDataRef.current = true;
    devConsole.log('🔄 Loading community data for user:', currentUser.id);
    setError(null);

    try {
      await loadCommunityOverview();
      devConsole.log('📊 Community data loaded successfully');
      // Call loadStories via ref to avoid dependency issues
      loadStoriesRef.current();
    } catch (error: any) {
      const errorMessage = error?.message || 'Failed to load community content. Please try again.';
      devConsole.error('❌ Failed to load community data:', error);
      setError(errorMessage);
    } finally {
      isLoadingDataRef.current = false;
    }
  }, [currentUser?.id]); // Removed loadStories from dependencies

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setError(null);
    loadCommunityData().finally(() => setRefreshing(false));
  }, [loadCommunityData]);

  const getUserBudgetForCategory = useCallback((category: 'housing' | 'shopping'): number => {
    if (!currentUser?.id || !budgets.length) {
      return category === 'housing' ? 3000 : 1000;
    }

    const budget = budgets.find(
      (b) => b.category === category && b.userId === currentUser.id
    );

    return typeof budget?.limit === 'number' ? budget.limit : category === 'housing' ? 3000 : 1000;
  }, [budgets, currentUser?.id]);

  const markStoryViewed = useCallback((storyId: string, viewedAt: number) => {
    if (!storyViewsKey) {
      return;
    }
    setStoryViews(prev => {
      if (prev[storyId] && prev[storyId] >= viewedAt) {
        return prev;
      }
      const next = { ...prev, [storyId]: viewedAt };
      persistViewMap(storyViewsKey, next);
      return next;
    });
  }, [storyViewsKey, persistViewMap]);

  const markPostViewed = useCallback((postId: string, viewedAt: number) => {
    if (!postViewsKey) {
      return;
    }
    setPostViews(prev => {
      if (prev[postId] && prev[postId] >= viewedAt) {
        return prev;
      }
      const next = { ...prev, [postId]: viewedAt };
      persistViewMap(postViewsKey, next);
      return next;
    });
  }, [postViewsKey, persistViewMap]);

  const isLoading =
    postsLoading ||
    marketplaceLoading ||
    roomsLoading ||
    metaLoading;

  return {
    // ✅ OPTIMIZED: Use store data directly instead of local state
    communityPosts,
    marketplaceItems,
    roomListings,
    roommateSearches,
    communityEvents,
    isLoading,
    refreshing,
    error,
    stories,
    storyViews,
    postViews,
    storyWindowMs: STORY_NEW_WINDOW_MS,
    communityStats, // Computed from store data
    
    // Actions
    loadCommunityData,
    handleRefresh,
    loadStories,
    getUserBudgetForCategory,
    markStoryViewed,
    markPostViewed,
  };
};
