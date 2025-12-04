import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Dimensions,
  Keyboard,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import OptimizedFlatList from '../../components/OptimizedFlatList';
import { useProfileStore } from '../../state/stores/useProfileStore';
// TODO: blockUser - temporarily using useUserStore, should be moved to useFriendsStore
import * as Audio from 'expo-av';
import TopBar from '../../components/TopBar';
import { InstagramStyleFeedCard } from '../../components/community/InstagramStyleFeedCard';
import FilterChips, { Filter } from '../../components/community/FilterChips';
import { CommunityPost, MarketplaceItem, RoomListing, CommunityEvent } from '../../types';
import { RootStackParamList } from '../../types/navigation';
import { communityService } from '../../services/facade/communityService';
import { advancedFeaturesService } from '../../services/facade/advancedFeaturesService';
// Sample data removed - using real Firebase data only

const { width } = Dimensions.get('window');

type SearchResultType = 'post' | 'marketplace' | 'room' | 'event';

interface SearchResult {
  id: string;
  type: SearchResultType;
  data: CommunityPost | MarketplaceItem | RoomListing | CommunityEvent;
  relevanceScore: number;
}

export default function CommunitySearchScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { currentUser } = useProfileStore();
  const searchInputRef = useRef<TextInput>(null);

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [trendingTopics, setTrendingTopics] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeFilters, setActiveFilters] = useState<SearchResultType[]>([]);
  const [selectedItem, setSelectedItem] = useState<SearchResult | null>(null);
  const [showQuickPreview, setShowQuickPreview] = useState(false);

  // Mock data for now
  useEffect(() => {
    setRecentSearches(['room near campus', 'textbooks', 'study group', 'furniture']);
    setTrendingTopics(['roommate', 'textbooks', 'events', 'furniture', 'bike']);
  }, []);

  // Search filters
  const searchFilters: Filter[] = [
    { id: 'all', label: 'All', icon: 'grid', active: activeFilters.length === 0 },
    { id: 'post', label: 'Posts', icon: 'chatbubble', active: activeFilters.includes('post') },
    { id: 'marketplace', label: 'Marketplace', icon: 'bag', active: activeFilters.includes('marketplace') },
    { id: 'room', label: 'Rooms', icon: 'home', active: activeFilters.includes('room') },
    { id: 'event', label: 'Events', icon: 'calendar', active: activeFilters.includes('event') },
  ];

  // Perform search
  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const services = communityService;

      // Fetch data from in-memory stores and perform simple text filtering client-side
      const [postsResult, marketplaceResult, roomListingsResult, events] = await Promise.all([
        services.posts.getPosts(),
        services.marketplace.getMarketplaceItems(),
        services.rooms.getRoomListings(),
        services.events.getEvents(),
      ]);

      const posts = postsResult?.posts ?? [];
      const marketplaceItems = marketplaceResult.items ?? [];
      const roomListings = roomListingsResult.listings ?? [];

      // Combine and format results
      const q = query.toLowerCase();

      const results: SearchResult[] = [
        ...posts
          .filter(post =>
            (post.title || '').toLowerCase().includes(q) ||
            (post.content || '').toLowerCase().includes(q)
          )
          .map((post): SearchResult => ({
            id: post.id,
            type: 'post',
            data: post,
            relevanceScore: 1,
          })),
        ...marketplaceItems
          .filter(item =>
            item.title.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q)
          )
          .map((item): SearchResult => ({
            id: item.id,
            type: 'marketplace',
            data: item,
            relevanceScore: 1,
          })),
        ...roomListings
          .filter(room =>
            room.title.toLowerCase().includes(q) ||
            room.description.toLowerCase().includes(q) ||
            room.city.toLowerCase().includes(q)
          )
          .map((room): SearchResult => ({
            id: room.id,
            type: 'room',
            data: room,
            relevanceScore: 1,
          })),
        ...events
          .filter(event =>
            event.title.toLowerCase().includes(q) ||
            event.description.toLowerCase().includes(q) ||
            event.location.city.toLowerCase().includes(q)
          )
          .map((event): SearchResult => ({
            id: event.id,
            type: 'event',
            data: event,
            relevanceScore: 1,
          })),
      ];

      // Sort by relevance (simple implementation)
      results.sort((a, b) => b.relevanceScore - a.relevanceScore);

      setSearchResults(results);

      // Add to recent searches
      if (query.trim() && !recentSearches.includes(query.trim())) {
        setRecentSearches(prev => [query.trim(), ...prev.slice(0, 4)]);
      }
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle search input
  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    
    // Debounce search
    const timeoutId = setTimeout(() => {
      performSearch(text);
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  // Handle filter press
  const handleFilterPress = (filterId: string) => {
    if (filterId === 'all') {
      setActiveFilters([]);
    } else {
      setActiveFilters(prev => 
        prev.includes(filterId as SearchResultType) 
          ? prev.filter(f => f !== filterId)
          : [...prev, filterId as SearchResultType]
      );
    }
  };

  // Handle recent search tap
  const handleRecentSearch = (query: string) => {
    setSearchQuery(query);
    performSearch(query);
    searchInputRef.current?.blur();
  };

  // Handle trending topic tap
  const handleTrendingTopic = (topic: string) => {
    setSearchQuery(topic);
    performSearch(topic);
    searchInputRef.current?.blur();
  };

  // Filter results based on active filters
  const filteredResults = searchResults.filter(result => {
    if (activeFilters.length === 0) return true;
    return activeFilters.includes(result.type);
  });

  // Render search result
  const renderSearchResult = ({ item }: { item: SearchResult }) => (
    <InstagramStyleFeedCard
      item={{
        id: item.id,
        type: item.type as 'post' | 'marketplace' | 'room' | 'event',
        data: item.data,
        timestamp: item.data.createdAt || new Date(),
      } as any}
      onPress={() => {
        navigation.navigate('UnifiedCommunityDetail', {
          contentId: item.data.id,
          contentType: item.type
        });
      }}
      onLongPress={() => {
        // Show quick preview modal
        setSelectedItem(item);
        setShowQuickPreview(true);
      }}
      onLike={() => {}}
      onComment={() => {}}
      onSave={() => {}}
      onShare={() => {}}
      onOwnerActions={() => {}}
      onViewerActions={() => {}}
      isLiked={false}
      isSaved={false}
      isOwner={false}
    />
  );

  // Render empty state
  const renderEmptyState = () => {
    if (searchQuery.trim()) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="search" size={48} color={colors.textSecondary} />
          <Text style={[styles.emptyStateTitle, { color: colors.textPrimary }]}>
            No results found
          </Text>
          <Text style={[styles.emptyStateSubtitle, { color: colors.textSecondary }]}>
            Try a different search term or check your spelling
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <Ionicons name="search" size={48} color={colors.textSecondary} />
        <Text style={[styles.emptyStateTitle, { color: colors.textPrimary }]}>
          Search Community
        </Text>
        <Text style={[styles.emptyStateSubtitle, { color: colors.textSecondary }]}>
          Find posts, marketplace items, rooms, and events
        </Text>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Recent Searches
            </Text>
            <View style={styles.chipContainer}>
              {recentSearches.map((search, index) => (
                <Pressable
                  key={index}
                  style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => handleRecentSearch(search)}
                >
                  <Ionicons name="time" size={16} color={colors.textSecondary} />
                  <Text style={[styles.chipText, { color: colors.textPrimary }]}>
                    {search}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Trending Topics */}
        {trendingTopics.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Trending Topics
            </Text>
            <View style={styles.chipContainer}>
              {trendingTopics.map((topic, index) => (
                <Pressable
                  key={index}
                  style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => handleTrendingTopic(topic)}
                >
                  <Ionicons name="trending-up" size={16} color={colors.primary} />
                  <Text style={[styles.chipText, { color: colors.textPrimary }]}>
                    {topic}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  // Handle report content
  const handleReportContent = async (item: SearchResult) => {
    if (!currentUser?.id) {
      Alert.alert('Please sign in', 'You need an account to report content.');
      return;
    }
    try {
      await advancedFeaturesService.utilities.media.reporting.reportContent({
        contentId: item.data.id,
        contentType: item.type,
        contentTitle: (item.data as any).title || (item.data as any).name || item.type,
        reporterId: currentUser.id,
        reporterName: currentUser.name || 'Community member',
        reportedUserId:
          (item.data as any).userId ||
          (item.data as any).sellerId ||
          (item.data as any).ownerId ||
          '',
        reason: 'spam',
        description: 'Flagged via search results',
      } as any);
      Alert.alert('Success', 'Content reported successfully. Thank you for helping keep our community safe.');
    } catch (error) {
      console.error('Error reporting content:', error);
      Alert.alert('Error', 'Failed to report content. Please try again.');
    }
  };

  // Handle block user
  const handleBlockUser = async (userId: string) => {
    try {
      const { useFriendsStore } = await import('../../state/stores/useFriendsStore');
      const friendsStore = useFriendsStore.getState();
      await friendsStore.blockUser(userId);
      Alert.alert('Success', 'User blocked successfully.');
      // Remove their content from search results (only items that have a userId)
      setSearchResults(prev =>
        prev.filter(result => {
          const data: any = result.data;
          return data.userId !== userId;
        })
      );
    } catch (error) {
      console.error('Error blocking user:', error);
      Alert.alert('Error', 'Failed to block user. Please try again.');
    }
  };

  const listBottomPadding = Math.max((insets?.bottom || 0) + 120, 200);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header with Search */}
      <TopBar
        variant="search"
        title="Search"
        searchPlaceholder="Search marketplace, rooms, events..."
        searchValue={searchQuery}
        onSearchChange={handleSearchChange}
        onBackPress={() => navigation.goBack()}
        showVoiceSearch={true}
        onVoiceSearchPress={async () => {
          try {
            const AudioAny: any = Audio;
            const { status } = await AudioAny.requestPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Required', 'Microphone access is needed for voice search.');
              return;
            }

            const result = await AudioAny.SpeechRecognition.startAsync({
              language: 'en-US',
              maxAlternatives: 1,
              partialResults: true,
            });

            if (result?.text) {
              setSearchQuery(result.text);
            }
          } catch (error) {
            console.error('Voice search error:', error);
            Alert.alert('Error', 'Voice search is not available. Please type your search.');
          }
        }}
      />

      {/* Search Filters */}
      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
        <FilterChips
          filters={searchFilters}
          onFilterPress={handleFilterPress}
        />
      </View>

      {/* Search Results */}
      <OptimizedFlatList
        data={filteredResults}
        keyExtractor={(item) => item.id}
        renderItem={renderSearchResult}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: listBottomPadding,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  resultsContainer: {
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 100,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  section: {
    width: '100%',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
