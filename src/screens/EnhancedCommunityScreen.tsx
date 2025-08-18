import React, { useState, useEffect, useCallback } from "react";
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
  Share,
  Pressable,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useUserStore } from "../state/useUserStore";
import { useTheme } from "../context/ThemeContext";
import {
  CommunityPost,
  CommunityMember,
  CommunityBadge,
  VibeTag,
  RoomListing,
  RoommateSearch,
  MarketplaceItem,
  CommunityLeaderboard,
  ReliabilityScore,
} from "../types";
import { UnifiedCommunityService } from "../services/UnifiedCommunityService";
import { CommunityInsightsService } from "../services/CommunityInsightsService";
import Animated, { FadeInUp, FadeInDown, SlideInRight } from "react-native-reanimated";
import { format } from "date-fns";

const { width } = Dimensions.get("window");

// Enhanced community categories with better organization
const ENHANCED_CATEGORIES = [
  { id: "all", label: "All", icon: "grid", color: "#3B82F6", description: "View all community content" },
  { id: "feed", label: "Feed", icon: "home", color: "#10B981", description: "Community posts and updates" },
  { id: "marketplace", label: "Marketplace", icon: "bag", color: "#F59E0B", description: "Buy and sell items" },
  { id: "housing", label: "Housing", icon: "home", color: "#8B5CF6", description: "Room listings and searches" },
  { id: "roommates", label: "Roommates", icon: "people", color: "#EC4899", description: "Find roommates" },
  { id: "events", label: "Events", icon: "calendar", color: "#06B6D4", description: "Community events" },
  { id: "insights", label: "Insights", icon: "analytics", color: "#84CC16", description: "Community analytics" },
];

// Enhanced marketplace categories
const ENHANCED_MARKETPLACE_CATEGORIES = [
  { id: "furniture", label: "Furniture", icon: "bed", color: "#10B981", count: 0 },
  { id: "electronics", label: "Electronics", icon: "laptop", color: "#3B82F6", count: 0 },
  { id: "kitchen", label: "Kitchen", icon: "restaurant", color: "#F59E0B", count: 0 },
  { id: "bedding", label: "Bedding", icon: "bed-outline", color: "#8B5CF6", count: 0 },
  { id: "decor", label: "Decor", icon: "color-palette", color: "#EC4899", count: 0 },
  { id: "books", label: "Books", icon: "library", color: "#06B6D4", count: 0 },
  { id: "clothing", label: "Clothing", icon: "shirt", color: "#84CC16", count: 0 },
  { id: "other", label: "Other", icon: "cube", color: "#6B7280", count: 0 },
];

// Enhanced room types
const ENHANCED_ROOM_TYPES = [
  { id: "private", label: "Private Room", icon: "person", description: "Your own space" },
  { id: "shared", label: "Shared Room", icon: "people", description: "Split with roommate" },
  { id: "studio", label: "Studio", icon: "home", description: "Self-contained unit" },
  { id: "apartment", label: "Full Apartment", icon: "business", description: "Complete apartment" },
  { id: "house", label: "House", icon: "business", description: "Shared house" },
];

// Enhanced insights sections
const INSIGHTS_SECTIONS = [
  { id: "overview", label: "Overview", icon: "stats-chart", color: "#3B82F6" },
  { id: "spending", label: "Spending", icon: "trending-down", color: "#EF4444" },
  { id: "savings", label: "Savings", icon: "trending-up", color: "#10B981" },
  { id: "goals", label: "Goals", icon: "flag", color: "#F59E0B" },
  { id: "community", label: "Community", icon: "people", color: "#8B5CF6" },
];

export default function EnhancedCommunityScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { currentUser, settings, users, expenses, budgets, goals } = useUserStore();

  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState<"post" | "marketplace" | "room" | "roommate">("post");
  const [showFilters, setShowFilters] = useState(false);
  const [showInsights, setShowInsights] = useState(false);

  // Data states
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [roomListings, setRoomListings] = useState<RoomListing[]>([]);
  const [marketplaceItems, setMarketplaceItems] = useState<MarketplaceItem[]>([]);
  const [roommateSearches, setRoommateSearches] = useState<RoommateSearch[]>([]);
  const [communityMembers, setCommunityMembers] = useState<CommunityMember[]>([]);
  const [communityStats, setCommunityStats] = useState<any>(null);
  const [communityInsights, setCommunityInsights] = useState<any>(null);

  // Services
  const communityService = UnifiedCommunityService.getInstance();
  const insightsService = CommunityInsightsService.getInstance();

  useEffect(() => {
    loadCommunityData();
  }, []);

  const loadCommunityData = async () => {
    setRefreshing(true);
    setIsLoading(true);
    try {
      // Load all community data in parallel with better error handling
      const [posts, rooms, marketplace, roommates, members, stats] = await Promise.allSettled([
        communityService.getCommunityPosts({ limit: 50 }),
        communityService.getRoomListings({ limit: 20 }),
        communityService.getMarketplaceItems({ limit: 30 }),
        communityService.getRoommateSearches({ limit: 15 }),
        communityService.getCommunityMembers({ limit: 25 }),
        communityService.getCommunityStats(),
      ]);

      // Handle successful results
      if (posts.status === "fulfilled") setCommunityPosts(posts.value);
      if (rooms.status === "fulfilled") setRoomListings(rooms.value);
      if (marketplace.status === "fulfilled") setMarketplaceItems(marketplace.value);
      if (roommates.status === "fulfilled") setRoommateSearches(roommates.value);
      if (members.status === "fulfilled") setCommunityMembers(members.value);
      if (stats.status === "fulfilled") setCommunityStats(stats.value);

      // Load insights if user has data
      if (currentUser && expenses.length > 0) {
        try {
          const insights = await communityService.getCommunityInsights(
            currentUser.id,
            "community-1", // Default community ID
            users,
            expenses,
            budgets,
            goals,
            posts.status === "fulfilled" ? posts.value : [],
            rooms.status === "fulfilled" ? rooms.value : [],
            marketplace.status === "fulfilled" ? marketplace.value : [],
          );
          setCommunityInsights(insights);
        } catch (error) {
          console.log("Insights not available yet:", error);
        }
      }
    } catch (error) {
      console.error("Error loading community data:", error);
      // Don't show alert for network errors, just log them
      if (error instanceof Error && error.message.includes("network")) {
        console.log("Network error, will retry on refresh");
      }
    } finally {
      setRefreshing(false);
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    loadCommunityData();
  };

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;

    try {
      const results = await communityService.searchCommunity(searchQuery, {
        limit: 20,
      });

      // Update relevant state based on results
      if (results.posts?.length > 0) setCommunityPosts(results.posts);
      if (results.rooms?.length > 0) setRoomListings(results.rooms);
      if (results.marketplace?.length > 0) setMarketplaceItems(results.marketplace);
      if (results.roommates?.length > 0) setRoommateSearches(results.roommates);
    } catch (error) {
      console.error("Search failed:", error);
      // Don't show error to user for search failures
    }
  }, [searchQuery]);

  const handleLikePost = async (postId: string) => {
    if (!currentUser) return;

    try {
      await communityService.likePost(postId, currentUser.id);
      // Update local state
      setCommunityPosts((prev) =>
        prev.map((post) => (post.id === postId ? { ...post, likes: (post.likes || 0) + 1, userLiked: true } : post)),
      );
    } catch (error) {
      console.error("Failed to like post:", error);
      // Revert optimistic update on error
      setCommunityPosts((prev) =>
        prev.map((post) =>
          post.id === postId ? { ...post, likes: Math.max(0, (post.likes || 0) - 1), userLiked: false } : post,
        ),
      );
    }
  };

  const handleCommentPost = async (postId: string, comment: string) => {
    if (!currentUser) return;

    try {
      await communityService.commentOnPost(postId, currentUser.id, comment);
      // Update local state
      setCommunityPosts((prev) =>
        prev.map((post) =>
          post.id === postId ? { ...post, comments: (post.comments || 0) + 1, userCommented: true } : post,
        ),
      );
    } catch (error) {
      console.error("Failed to comment on post:", error);
      // Revert optimistic update on error
      setCommunityPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, comments: Math.max(0, (post.comments || 0) - 1), userCommented: false }
            : post,
        ),
      );
    }
  };

  const handleSharePost = async (post: CommunityPost) => {
    try {
      await Share.share({
        message: `${post.title}\n\n${post.content}\n\nShared from BillChop Community`,
        title: post.title,
      });

      // Update share count
      await communityService.sharePost(post.id, currentUser?.id || "");
      setCommunityPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, shares: (p.shares || 0) + 1, userShared: true } : p)),
      );
    } catch (error) {
      console.error("Failed to share post:", error);
      // Don't revert share count as the native share was successful
    }
  };

  // Render enhanced category tabs
  const renderCategoryTabs = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.categoryTabs}
      contentContainerStyle={styles.categoryTabsContent}
    >
      {ENHANCED_CATEGORIES.map((category) => (
        <TouchableOpacity
          key={category.id}
          style={[styles.categoryTab, selectedCategory === category.id && { backgroundColor: category.color }]}
          onPress={() => setSelectedCategory(category.id)}
        >
          <Ionicons
            name={category.icon as keyof typeof Ionicons.glyphMap}
            size={20}
            color={selectedCategory === category.id ? "white" : category.color}
          />
          <Text
            style={[styles.categoryTabText, { color: selectedCategory === category.id ? "white" : category.color }]}
          >
            {category.label}
          </Text>
          {category.description && (
            <Text
              style={[
                styles.categoryDescription,
                { color: selectedCategory === category.id ? "rgba(255,255,255,0.8)" : colors.textSecondary },
              ]}
            >
              {category.description}
            </Text>
          )}
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  // Render community stats overview
  const renderCommunityStats = () => (
    <View style={[styles.statsContainer, { backgroundColor: colors.surface }]}>
      <Text style={[styles.statsTitle, { color: colors.textPrimary }]}>Community Overview</Text>
      <View style={styles.statsGrid}>
        {communityStats &&
          [
            { label: "Members", value: communityStats.totalMembers, icon: "people", color: "#3B82F6" },
            { label: "Posts", value: communityStats.totalPosts, icon: "chatbubble", color: "#10B981" },
            { label: "Rooms", value: communityStats.totalRooms, icon: "home", color: "#F59E0B" },
            { label: "Items", value: communityStats.totalMarketplaceItems, icon: "bag", color: "#8B5CF6" },
          ].map((stat, index) => (
            <View key={index} style={[styles.statCard, { backgroundColor: colors.surfaceVariant }]}>
              <Ionicons name={stat.icon as keyof typeof Ionicons.glyphMap} size={24} color={stat.color} />
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
            </View>
          ))}
      </View>
    </View>
  );

  // Render community insights
  const renderCommunityInsights = () => {
    if (!communityInsights) return null;

    return (
      <View style={[styles.insightsContainer, { backgroundColor: colors.surface }]}>
        <Text style={[styles.insightsTitle, { color: colors.textPrimary }]}>Your Community Insights</Text>

        {/* Peer Benchmarks */}
        <View style={styles.insightSection}>
          <Text style={[styles.insightSectionTitle, { color: colors.textPrimary }]}>How You Compare</Text>
          <View style={styles.benchmarkCards}>
            <View style={[styles.benchmarkCard, { backgroundColor: colors.surfaceVariant }]}>
              <Text style={[styles.benchmarkLabel, { color: colors.textSecondary }]}>Spending</Text>
              <Text style={[styles.benchmarkValue, { color: colors.textPrimary }]}>
                {communityInsights.peerBenchmarks.spendingComparison.peerPercentile.toFixed(0)}%
              </Text>
              <Text style={[styles.benchmarkDescription, { color: colors.textSecondary }]}>
                {communityInsights.peerBenchmarks.spendingComparison.peerPercentile > 50 ? "Above" : "Below"} average
              </Text>
            </View>
            <View style={[styles.benchmarkCard, { backgroundColor: colors.surfaceVariant }]}>
              <Text style={[styles.benchmarkLabel, { color: colors.textSecondary }]}>Savings</Text>
              <Text style={[styles.benchmarkValue, { color: colors.textPrimary }]}>
                {communityInsights.peerBenchmarks.savingsComparison.peerPercentile.toFixed(0)}%
              </Text>
              <Text style={[styles.benchmarkDescription, { color: colors.textSecondary }]}>
                {communityInsights.peerBenchmarks.savingsComparison.peerPercentile > 50 ? "Above" : "Below"} average
              </Text>
            </View>
          </View>
        </View>

        {/* Recommendations */}
        {communityInsights.recommendations.length > 0 && (
          <View style={styles.insightSection}>
            <Text style={[styles.insightSectionTitle, { color: colors.textPrimary }]}>Recommendations</Text>
            {communityInsights.recommendations.slice(0, 3).map((rec: any, index: number) => (
              <View key={index} style={[styles.recommendationCard, { backgroundColor: colors.surfaceVariant }]}>
                <Text style={[styles.recommendationTitle, { color: colors.textPrimary }]}>{rec.title}</Text>
                <Text style={[styles.recommendationDescription, { color: colors.textSecondary }]}>
                  {rec.description}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  // Render content based on selected category
  const renderContent = () => {
    switch (selectedCategory) {
      case "feed":
        return (
          <View style={styles.contentSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Community Feed</Text>
            {communityPosts.length > 0 ? (
              <FlatList
                data={communityPosts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => renderPostCard(item)}
                showsVerticalScrollIndicator={false}
                style={styles.postsList}
              />
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="chatbubble-outline" size={48} color={colors.textSecondary} />
                <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                  No posts yet. Be the first to share something!
                </Text>
              </View>
            )}
          </View>
        );

      case "marketplace":
        return (
          <View style={styles.contentSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Marketplace</Text>
            {marketplaceItems.length > 0 ? (
              <FlatList
                data={marketplaceItems}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => renderMarketplaceItem(item)}
                showsVerticalScrollIndicator={false}
                numColumns={2}
                style={styles.marketplaceGrid}
              />
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="bag-outline" size={48} color={colors.textSecondary} />
                <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>No items for sale yet.</Text>
              </View>
            )}
          </View>
        );

      case "housing":
        return (
          <View style={styles.contentSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Housing</Text>
            {roomListings.length > 0 ? (
              <FlatList
                data={roomListings}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => renderRoomListing(item)}
                showsVerticalScrollIndicator={false}
                style={styles.roomsList}
              />
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="home-outline" size={48} color={colors.textSecondary} />
                <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                  No room listings available.
                </Text>
              </View>
            )}
          </View>
        );

      case "roommates":
        return (
          <View style={styles.contentSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Roommate Search</Text>
            {roommateSearches.length > 0 ? (
              <FlatList
                data={roommateSearches}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => renderRoommateSearch(item)}
                showsVerticalScrollIndicator={false}
                style={styles.roommatesList}
              />
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color={colors.textSecondary} />
                <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                  No roommate searches active.
                </Text>
              </View>
            )}
          </View>
        );

      case "insights":
        return (
          <View style={styles.contentSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Community Insights</Text>
            {renderCommunityInsights()}
          </View>
        );

      default:
        return (
          <View style={styles.contentSection}>
            {renderCommunityStats()}
            {renderCommunityInsights()}
            <View style={styles.quickActions}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quick Actions</Text>
              <View style={styles.quickActionsGrid}>
                {[
                  { label: "Create Post", icon: "add-circle", action: () => setShowCreateModal(true) },
                  {
                    label: "List Item",
                    icon: "bag-add",
                    action: () => {
                      setCreateType("marketplace");
                      setShowCreateModal(true);
                    },
                  },
                  { label: "Find Room", icon: "search", action: () => setSelectedCategory("housing") },
                  { label: "View Insights", icon: "analytics", action: () => setSelectedCategory("insights") },
                ].map((action, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.quickActionCard, { backgroundColor: colors.surfaceVariant }]}
                    onPress={action.action}
                  >
                    <Ionicons name={action.icon as keyof typeof Ionicons.glyphMap} size={32} color={colors.primary} />
                    <Text style={[styles.quickActionLabel, { color: colors.textPrimary }]}>{action.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        );
    }
  };

  // Render post card
  const renderPostCard = (post: CommunityPost) => (
    <Animated.View entering={FadeInUp} style={[styles.postCard, { backgroundColor: colors.surface }]}>
      <View style={styles.postHeader}>
        <Image
          source={{ uri: post.userProfilePicture || "https://via.placeholder.com/40" }}
          style={styles.postAvatar}
        />
        <View style={styles.postHeaderInfo}>
          <Text style={[styles.postUserName, { color: colors.textPrimary }]}>{post.userName}</Text>
          <Text style={[styles.postTime, { color: colors.textSecondary }]}>
            {format(new Date(post.createdAt), "MMM d, h:mm a")}
          </Text>
        </View>
        <View style={styles.postReliability}>
          <Ionicons name="star" size={16} color="#F59E0B" />
          <Text style={[styles.reliabilityScore, { color: colors.textSecondary }]}>
            {post.userReliabilityScore.toFixed(1)}
          </Text>
        </View>
      </View>

      <Text style={[styles.postTitle, { color: colors.textPrimary }]}>{post.title}</Text>
      <Text style={[styles.postContent, { color: colors.textSecondary }]}>{post.content}</Text>

      {post.images && post.images.length > 0 && <Image source={{ uri: post.images[0] }} style={styles.postImage} />}

      <View style={styles.postActions}>
        <TouchableOpacity
          style={[styles.postAction, post.userLiked && { backgroundColor: colors.primary + "20" }]}
          onPress={() => handleLikePost(post.id)}
        >
          <Ionicons
            name={post.userLiked ? "heart" : "heart-outline"}
            size={20}
            color={post.userLiked ? colors.primary : colors.textSecondary}
          />
          <Text style={[styles.postActionText, { color: post.userLiked ? colors.primary : colors.textSecondary }]}>
            {post.likes || 0}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.postAction}>
          <Ionicons name="chatbubble-outline" size={20} color={colors.textSecondary} />
          <Text style={[styles.postActionText, { color: colors.textSecondary }]}>{post.comments || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.postAction} onPress={() => handleSharePost(post)}>
          <Ionicons name="share-outline" size={20} color={colors.textSecondary} />
          <Text style={[styles.postActionText, { color: colors.textSecondary }]}>{post.shares || 0}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  // Render marketplace item
  const renderMarketplaceItem = (item: MarketplaceItem) => (
    <Animated.View entering={FadeInUp} style={[styles.marketplaceCard, { backgroundColor: colors.surface }]}>
      {item.photos && item.photos.length > 0 && (
        <Image source={{ uri: item.photos[0] }} style={styles.marketplaceImage} />
      )}
      <View style={styles.marketplaceInfo}>
        <Text style={[styles.marketplaceTitle, { color: colors.textPrimary }]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={[styles.marketplacePrice, { color: colors.primary }]}>${item.price}</Text>
        <Text style={[styles.marketplaceCategory, { color: colors.textSecondary }]}>{item.category}</Text>
      </View>
    </Animated.View>
  );

  // Render room listing
  const renderRoomListing = (listing: RoomListing) => (
    <Animated.View entering={FadeInUp} style={[styles.roomCard, { backgroundColor: colors.surface }]}>
      {listing.photos && listing.photos.length > 0 && (
        <Image source={{ uri: listing.photos[0] }} style={styles.roomImage} />
      )}
      <View style={styles.roomInfo}>
        <Text style={[styles.roomTitle, { color: colors.textPrimary }]} numberOfLines={2}>
          {listing.title}
        </Text>
        <Text style={[styles.roomPrice, { color: colors.primary }]}>${listing.rent}/month</Text>
        <Text style={[styles.roomType, { color: colors.textSecondary }]}>
          {listing.roomType} • {listing.city}
        </Text>
      </View>
    </Animated.View>
  );

  // Render roommate search
  const renderRoommateSearch = (search: RoommateSearch) => (
    <Animated.View entering={FadeInUp} style={[styles.roommateCard, { backgroundColor: colors.surface }]}>
      <View style={styles.roommateInfo}>
        <Text style={[styles.roommateTitle, { color: colors.textPrimary }]} numberOfLines={2}>
          {search.title}
        </Text>
        <Text style={[styles.roommateBudget, { color: colors.primary }]}>
          Budget: ${search.budget?.min}-${search.budget?.max}/month
        </Text>
        <Text style={[styles.roommateLocation, { color: colors.textSecondary }]}>
          {search.location?.city} • Move-in: {format(new Date(search.moveInDate), "MMM d, yyyy")}
        </Text>
      </View>
    </Animated.View>
  );

  if (isLoading) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, justifyContent: "center", alignItems: "center" },
        ]}
      >
        <Text style={[styles.loadingText, { color: colors.textPrimary }]}>Loading Community...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Community</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.headerButton, { backgroundColor: colors.surfaceVariant }]}
            onPress={() => setShowInsights(!showInsights)}
          >
            <Ionicons name="analytics" size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowCreateModal(true)}
          >
            <Ionicons name="add" size={24} color="white" />
            <Ionicons name="flash" size={16} color="white" style={styles.createButtonIcon} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.surface }]}>
        <Ionicons name="search" size={20} color={colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: colors.textPrimary }]}
          placeholder="Search posts, items, rooms..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category Tabs */}
      {renderCategoryTabs()}

      {/* Content */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[colors.primary]} />}
      >
        {renderContent()}
      </ScrollView>

      {/* Create Modal - Simplified for now */}
      <Modal visible={showCreateModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Create{" "}
              {createType === "post"
                ? "Post"
                : createType === "marketplace"
                  ? "Item"
                  : createType === "room"
                    ? "Listing"
                    : "Search"}
            </Text>
            <TouchableOpacity onPress={() => setShowCreateModal(false)}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            <Text style={[styles.modalPlaceholder, { color: colors.textSecondary }]}>Creation form coming soon...</Text>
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
  loadingText: {
    fontSize: 18,
    fontWeight: "600",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
  },
  headerActions: {
    flexDirection: "row",
    gap: 12,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  createButtonIcon: {
    position: "absolute",
    top: -2,
    right: -2,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 15,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 12,
    maxWidth: width > 768 ? 600 : "100%",
    alignSelf: width > 768 ? "center" : "stretch",
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
  },
  categoryTabs: {
    marginBottom: 20,
  },
  categoryTabsContent: {
    paddingHorizontal: 20,
    alignItems: "flex-start",
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 100,
    maxWidth: 120,
    height: 80,
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 6,
    textAlign: "center",
  },
  categoryDescription: {
    fontSize: 10,
    textAlign: "center",
    marginTop: 4,
    lineHeight: 12,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    maxWidth: width > 768 ? 800 : "100%",
    alignSelf: width > 768 ? "center" : "stretch",
  },
  contentSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
  },
  statsContainer: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    maxWidth: width > 768 ? 800 : "100%",
    alignSelf: width > 768 ? "center" : "stretch",
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "space-between",
  },
  statCard: {
    flex: 1,
    minWidth: width > 768 ? "22%" : "45%",
    maxWidth: width > 768 ? "22%" : "45%",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  insightsContainer: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    maxWidth: width > 768 ? 800 : "100%",
    alignSelf: width > 768 ? "center" : "stretch",
  },
  insightsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  insightSection: {
    marginBottom: 20,
  },
  insightSectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  benchmarkCards: {
    flexDirection: "row",
    gap: 16,
    justifyContent: "space-between",
  },
  benchmarkCard: {
    flex: 1,
    minWidth: width > 768 ? "48%" : "45%",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  benchmarkLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  benchmarkValue: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
  },
  benchmarkDescription: {
    fontSize: 10,
    textAlign: "center",
  },
  recommendationCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  recommendationTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  recommendationDescription: {
    fontSize: 12,
  },
  quickActions: {
    marginTop: 20,
  },
  quickActionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "space-between",
  },
  quickActionCard: {
    width: width > 768 ? "22%" : "45%",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 16,
  },
  quickActionLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 8,
    textAlign: "center",
  },
  postsList: {
    marginBottom: 20,
  },
  postCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  postHeaderInfo: {
    flex: 1,
  },
  postUserName: {
    fontSize: 16,
    fontWeight: "600",
  },
  postTime: {
    fontSize: 12,
    marginTop: 2,
  },
  postReliability: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  reliabilityScore: {
    fontSize: 12,
    fontWeight: "600",
  },
  postTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  postContent: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  postImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    marginBottom: 12,
  },
  postActions: {
    flexDirection: "row",
    gap: 20,
  },
  postAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  postActionText: {
    fontSize: 14,
    fontWeight: "500",
  },
  marketplaceGrid: {
    marginBottom: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  marketplaceCard: {
    width: width > 768 ? "23%" : "48%",
    marginBottom: 12,
    borderRadius: 12,
    overflow: "hidden",
  },
  marketplaceImage: {
    width: "100%",
    height: 120,
  },
  marketplaceInfo: {
    padding: 12,
  },
  marketplaceTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  marketplacePrice: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 2,
  },
  marketplaceCategory: {
    fontSize: 12,
  },
  roomsList: {
    marginBottom: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "space-between",
  },
  roomCard: {
    flexDirection: width > 768 ? "column" : "row",
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    width: width > 768 ? "48%" : "100%",
  },
  roomImage: {
    width: width > 768 ? "100%" : 80,
    height: width > 768 ? 120 : 80,
    borderRadius: 8,
    marginRight: width > 768 ? 0 : 12,
    marginBottom: width > 768 ? 12 : 0,
  },
  roomInfo: {
    flex: 1,
    justifyContent: width > 768 ? "flex-start" : "center",
    paddingLeft: width > 768 ? 0 : 0,
  },
  roomTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  roomPrice: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 2,
  },
  roomType: {
    fontSize: 12,
  },
  roommatesList: {
    marginBottom: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "space-between",
  },
  roommateCard: {
    width: width > 768 ? "48%" : "100%",
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  roommateInfo: {
    flex: 1,
  },
  roommateTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  roommateBudget: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 2,
  },
  roommateLocation: {
    fontSize: 12,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 12,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  modalContent: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  modalPlaceholder: {
    fontSize: 16,
    textAlign: "center",
  },
});
