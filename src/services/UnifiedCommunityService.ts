import { firestoreService, storageService, functionsService } from "./firebase";
import {
  CommunityPost,
  CommunityMember,
  CommunityBadge,
  VibeTag,
  RoomListing,
  RoommateSearch,
  MarketplaceItem,
  MarketplaceTransaction,
  CommunityLeaderboard,
  ReliabilityScore,
  User,
  RoomListingStatus,
  MarketplaceItemStatus,
} from "../types";
import { CommunityInsightsService } from "./CommunityInsightsService";

export class UnifiedCommunityService {
  private static instance: UnifiedCommunityService;
  private insightsService: CommunityInsightsService;

  private constructor() {
    this.insightsService = CommunityInsightsService.getInstance();
  }

  public static getInstance(): UnifiedCommunityService {
    if (!UnifiedCommunityService.instance) {
      UnifiedCommunityService.instance = new UnifiedCommunityService();
    }
    return UnifiedCommunityService.instance;
  }

  // ==================== COMMUNITY POSTS ====================

  /**
   * Create a new community post
   */
  async createCommunityPost(postData: Omit<CommunityPost, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Upload images if provided
      let imageUrls: string[] = [];
      if (postData.images && postData.images.length > 0) {
        imageUrls = await Promise.all(
          postData.images.map(async (image, index) => {
            const fileName = `community-posts/${postData.userId}/${Date.now()}_${index}.jpg`;
            return await storageService.uploadFile(fileName, image);
          }),
        );
      }

      const postId = await firestoreService.createDocument("community_posts", {
        ...postData,
        images: imageUrls,
        likes: 0,
        comments: 0,
        shares: 0,
        views: 0,
        userLiked: false,
        userCommented: false,
        userShared: false,
        isActive: true,
        isVerified: false,
        status: "active",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("✅ Community post created successfully:", postId);
      return postId;
    } catch (error) {
      console.error("❌ Failed to create community post:", error);
      throw error;
    }
  }

  /**
   * Get community posts with filters
   */
  async getCommunityPosts(filters?: {
    type?: string;
    userId?: string;
    category?: string;
    location?: string;
    limit?: number;
  }): Promise<CommunityPost[]> {
    try {
      let query = firestoreService.createQuery("community_posts");

      if (filters?.type && filters.type !== "all") {
        query = query.where("type", "==", filters.type);
      }

      if (filters?.userId) {
        query = query.where("userId", "==", filters.userId);
      }

      if (filters?.category) {
        query = query.where("tags", "array-contains", filters.category);
      }

      if (filters?.location) {
        query = query.where("location.city", "==", filters.location);
      }

      query = query.where("isActive", "==", true);
      query = query.orderBy("createdAt", "desc");

      if (filters?.limit) {
        query = query.limit(filters.limit);
      }

      const posts = await firestoreService.queryDocuments(query);
      return posts as CommunityPost[];
    } catch (error) {
      console.error("❌ Failed to get community posts:", error);
      return [];
    }
  }

  /**
   * Update community post
   */
  async updateCommunityPost(postId: string, updates: Partial<CommunityPost>): Promise<void> {
    try {
      await firestoreService.updateDocument("community_posts", postId, {
        ...updates,
        updatedAt: new Date(),
      });
      console.log("✅ Community post updated successfully");
    } catch (error) {
      console.error("❌ Failed to update community post:", error);
      throw error;
    }
  }

  /**
   * Delete community post
   */
  async deleteCommunityPost(postId: string): Promise<void> {
    try {
      await firestoreService.updateDocument("community_posts", postId, {
        isActive: false,
        status: "removed",
        updatedAt: new Date(),
      });
      console.log("✅ Community post deleted successfully");
    } catch (error) {
      console.error("❌ Failed to delete community post:", error);
      throw error;
    }
  }

  // ==================== ROOM LISTINGS ====================

  /**
   * Create a new room listing
   */
  async createRoomListing(listingData: Omit<RoomListing, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Upload photos if provided
      let photoUrls: string[] = [];
      if (listingData.photos && listingData.photos.length > 0) {
        photoUrls = await Promise.all(
          listingData.photos.map(async (photo, index) => {
            const fileName = `room-listings/${listingData.userId}/${Date.now()}_${index}.jpg`;
            return await storageService.uploadFile(fileName, photo);
          }),
        );
      }

      const listingId = await firestoreService.createDocument("room_listings", {
        ...listingData,
        photos: photoUrls,
        status: "active",
        views: 0,
        inquiries: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("✅ Room listing created successfully:", listingId);
      return listingId;
    } catch (error) {
      console.error("❌ Failed to create room listing:", error);
      throw error;
    }
  }

  /**
   * Get room listings with filters
   */
  async getRoomListings(filters?: {
    city?: string;
    state?: string;
    maxRent?: number;
    roomType?: "shared" | "private";
    limit?: number;
  }): Promise<RoomListing[]> {
    try {
      let query = firestoreService.createQuery("room_listings");

      if (filters?.city) {
        query = query.where("city", "==", filters.city);
      }

      if (filters?.state) {
        query = query.where("state", "==", filters.state);
      }

      if (filters?.maxRent) {
        query = query.where("rent", "<=", filters.maxRent);
      }

      if (filters?.roomType) {
        query = query.where("roomType", "==", filters.roomType);
      }

      query = query.where("status", "==", "active");
      query = query.orderBy("createdAt", "desc");

      if (filters?.limit) {
        query = query.limit(filters.limit);
      }

      const listings = await firestoreService.queryDocuments(query);
      return listings as RoomListing[];
    } catch (error) {
      console.error("❌ Failed to get room listings:", error);
      return [];
    }
  }

  // ==================== MARKETPLACE ====================

  /**
   * Create marketplace item
   */
  async createMarketplaceItem(itemData: Omit<MarketplaceItem, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Upload photos if provided
      let photoUrls: string[] = [];
      if (itemData.photos && itemData.photos.length > 0) {
        photoUrls = await Promise.all(
          itemData.photos.map(async (photo, index) => {
            const fileName = `marketplace/${itemData.userId}/${Date.now()}_${index}.jpg`;
            return await storageService.uploadFile(fileName, photo);
          }),
        );
      }

      const itemId = await firestoreService.createDocument("marketplace_items", {
        ...itemData,
        photos: photoUrls,
        status: "active",
        views: 0,
        inquiries: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("✅ Marketplace item created successfully:", itemId);
      return itemId;
    } catch (error) {
      console.error("❌ Failed to create marketplace item:", error);
      throw error;
    }
  }

  /**
   * Get marketplace items with filters
   */
  async getMarketplaceItems(filters?: {
    category?: string;
    maxPrice?: number;
    condition?: string;
    userId?: string;
    limit?: number;
  }): Promise<MarketplaceItem[]> {
    try {
      let query = firestoreService.createQuery("marketplace_items");

      if (filters?.category) {
        query = query.where("category", "==", filters.category);
      }

      if (filters?.maxPrice) {
        query = query.where("price", "<=", filters.maxPrice);
      }

      if (filters?.condition) {
        query = query.where("condition", "==", filters.condition);
      }

      if (filters?.userId) {
        query = query.where("userId", "==", filters.userId);
      }

      query = query.where("status", "==", "active");
      query = query.orderBy("createdAt", "desc");

      if (filters?.limit) {
        query = query.limit(filters.limit);
      }

      const items = await firestoreService.queryDocuments(query);
      return items as MarketplaceItem[];
    } catch (error) {
      console.error("❌ Failed to get marketplace items:", error);
      return [];
    }
  }

  // ==================== ROOMMATE SEARCH ====================

  /**
   * Create roommate search
   */
  async createRoommateSearch(searchData: Omit<RoommateSearch, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      const searchId = await firestoreService.createDocument("roommate_searches", {
        ...searchData,
        status: "active",
        views: 0,
        inquiries: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("✅ Roommate search created successfully:", searchId);
      return searchId;
    } catch (error) {
      console.error("❌ Failed to create roommate search:", error);
      throw error;
    }
  }

  /**
   * Get roommate searches with filters
   */
  async getRoommateSearches(filters?: {
    city?: string;
    maxBudget?: number;
    moveInDate?: Date;
    limit?: number;
  }): Promise<RoommateSearch[]> {
    try {
      let query = firestoreService.createQuery("roommate_searches");

      if (filters?.city) {
        query = query.where("location.city", "==", filters.city);
      }

      if (filters?.maxBudget) {
        query = query.where("budget.max", "<=", filters.maxBudget);
      }

      if (filters?.moveInDate) {
        query = query.where("moveInDate", ">=", filters.moveInDate);
      }

      query = query.where("status", "==", "active");
      query = query.orderBy("createdAt", "desc");

      if (filters?.limit) {
        query = query.limit(filters.limit);
      }

      const searches = await firestoreService.queryDocuments(query);
      return searches as RoommateSearch[];
    } catch (error) {
      console.error("❌ Failed to get roommate searches:", error);
      return [];
    }
  }

  // ==================== COMMUNITY MEMBERS ====================

  /**
   * Get community members
   */
  async getCommunityMembers(filters?: {
    city?: string;
    interests?: string[];
    limit?: number;
  }): Promise<CommunityMember[]> {
    try {
      let query = firestoreService.createQuery("community_members");

      if (filters?.city) {
        query = query.where("location.city", "==", filters.city);
      }

      if (filters?.interests && filters.interests.length > 0) {
        query = query.where("interests", "array-contains-any", filters.interests);
      }

      query = query.where("isActive", "==", true);
      query = query.orderBy("reliabilityScore", "desc");

      if (filters?.limit) {
        query = query.limit(filters.limit);
      }

      const members = await firestoreService.queryDocuments(query);
      return members as CommunityMember[];
    } catch (error) {
      console.error("❌ Failed to get community members:", error);
      return [];
    }
  }

  // ==================== RELIABILITY SCORES ====================

  /**
   * Get reliability score for a user
   */
  async getReliabilityScore(userId: string): Promise<ReliabilityScore | null> {
    try {
      const score = await firestoreService.getDocument("reliability_scores", userId);
      return score as ReliabilityScore;
    } catch (error) {
      console.error("❌ Failed to get reliability score:", error);
      return null;
    }
  }

  /**
   * Create reliability score
   */
  async createReliabilityScore(scoreData: Omit<ReliabilityScore, "id">): Promise<string> {
    try {
      const scoreId = await firestoreService.createDocument("reliability_scores", {
        ...scoreData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log("✅ Reliability score created successfully:", scoreId);
      return scoreId;
    } catch (error) {
      console.error("❌ Failed to create reliability score:", error);
      throw error;
    }
  }

  /**
   * Update reliability score
   */
  async updateReliabilityScore(userId: string, scoreData: Partial<ReliabilityScore>): Promise<void> {
    try {
      await firestoreService.updateDocument("reliability_scores", userId, {
        ...scoreData,
        updatedAt: new Date(),
      });
      console.log("✅ Reliability score updated successfully");
    } catch (error) {
      console.error("❌ Failed to update reliability score:", error);
      throw error;
    }
  }

  // ==================== COMMUNITY BADGES ====================

  /**
   * Get user badges
   */
  async getUserBadges(userId: string): Promise<CommunityBadge[]> {
    try {
      const query = firestoreService
        .createQuery("community_badges")
        .where("userId", "==", userId)
        .where("isActive", "==", true);

      const badges = await firestoreService.queryDocuments(query);
      return badges as CommunityBadge[];
    } catch (error) {
      console.error("❌ Failed to get user badges:", error);
      return [];
    }
  }

  // ==================== VIBE TAGS ====================

  /**
   * Get vibe tags for a user
   */
  async getUserVibeTags(userId: string): Promise<VibeTag[]> {
    try {
      const query = firestoreService
        .createQuery("vibe_tags")
        .where("userId", "==", userId)
        .where("isActive", "==", true);

      const tags = await firestoreService.queryDocuments(query);
      return tags as VibeTag[];
    } catch (error) {
      console.error("❌ Failed to get user vibe tags:", error);
      return [];
    }
  }

  /**
   * Add vibe tag for a user
   */
  async addVibeTag(tagData: Omit<VibeTag, "id">): Promise<string> {
    try {
      const tagId = await firestoreService.createDocument("vibe_tags", {
        ...tagData,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log("✅ Vibe tag added successfully:", tagId);
      return tagId;
    } catch (error) {
      console.error("❌ Failed to add vibe tag:", error);
      throw error;
    }
  }

  /**
   * Subscribe to user reliability score changes
   */
  subscribeToUserReliabilityScore(userId: string, callback: (score: ReliabilityScore) => void): () => void {
    try {
      const unsubscribe = firestoreService.subscribeToDocument("reliability_scores", userId, (doc) => {
        if (doc) {
          callback(doc as ReliabilityScore);
        }
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to reliability score:", error);
      return () => {};
    }
  }

  /**
   * Subscribe to user badges
   */
  subscribeToUserBadges(userId: string, callback: (badges: CommunityBadge[]) => void): () => void {
    try {
      const unsubscribe = firestoreService.subscribeToCollection("community_badges", (docs) => {
        const userBadges = docs.filter((doc: any) => doc.userId === userId && doc.isActive);
        callback(userBadges as CommunityBadge[]);
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to user badges:", error);
      throw error;
    }
  }

  /**
   * Subscribe to room listings
   */
  subscribeToRoomListings(callback: (listings: RoomListing[]) => void): () => void {
    try {
      const unsubscribe = firestoreService.subscribeToCollection("room_listings", (docs) => {
        const activeListings = docs.filter((doc: any) => doc.status === "active");
        callback(activeListings as RoomListing[]);
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to room listings:", error);
      throw error;
    }
  }

  /**
   * Subscribe to marketplace items
   */
  subscribeToMarketplaceItems(callback: (items: MarketplaceItem[]) => void): () => void {
    try {
      const unsubscribe = firestoreService.subscribeToCollection("marketplace_items", (docs) => {
        const activeItems = docs.filter((doc: any) => doc.status === "active");
        callback(activeItems as MarketplaceItem[]);
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to marketplace items:", error);
      return () => {};
    }
  }

  // ==================== COMMUNITY LEADERBOARDS ====================

  /**
   * Get community leaderboards
   */
  async getCommunityLeaderboards(type: "reliability" | "activity" | "helpfulness"): Promise<CommunityLeaderboard[]> {
    try {
      const query = firestoreService
        .createQuery("community_leaderboards")
        .where("type", "==", type)
        .where("isActive", "==", true)
        .orderBy("updatedAt", "desc");

      const leaderboards = await firestoreService.queryDocuments(query);
      return leaderboards as CommunityLeaderboard[];
    } catch (error) {
      console.error("❌ Failed to get community leaderboards:", error);
      return [];
    }
  }

  // ==================== COMMUNITY INSIGHTS ====================

  /**
   * Get community insights for a user
   */
  async getCommunityInsights(
    userId: string,
    communityId: string,
    users: User[],
    expenses: any[],
    budgets: any[],
    goals: any[],
    communityPosts: CommunityPost[],
    roomListings: RoomListing[],
    marketplaceItems: MarketplaceItem[],
  ) {
    try {
      return await this.insightsService.generateCommunityInsights(
        userId,
        communityId,
        users,
        expenses,
        budgets,
        goals,
        communityPosts,
        roomListings,
        marketplaceItems,
      );
    } catch (error) {
      console.error("❌ Failed to get community insights:", error);
      throw error;
    }
  }

  // ==================== ENGAGEMENT ACTIONS ====================

  /**
   * Like a community post
   */
  async likePost(postId: string, userId: string): Promise<void> {
    try {
      const post = await firestoreService.getDocument("community_posts", postId);
      if (!post) throw new Error("Post not found");

      const newLikes = (post.likes || 0) + 1;
      await firestoreService.updateDocument("community_posts", postId, {
        likes: newLikes,
        updatedAt: new Date(),
      });

      console.log("✅ Post liked successfully");
    } catch (error) {
      console.error("❌ Failed to like post:", error);
      throw error;
    }
  }

  /**
   * Comment on a community post
   */
  async commentOnPost(postId: string, userId: string, comment: string): Promise<void> {
    try {
      const post = await firestoreService.getDocument("community_posts", postId);
      if (!post) throw new Error("Post not found");

      const newComments = (post.comments || 0) + 1;
      await firestoreService.updateDocument("community_posts", postId, {
        comments: newComments,
        updatedAt: new Date(),
      });

      // Create comment document
      await firestoreService.createDocument("post_comments", {
        postId,
        userId,
        comment,
        createdAt: new Date(),
      });

      console.log("✅ Comment added successfully");
    } catch (error) {
      console.error("❌ Failed to add comment:", error);
      throw error;
    }
  }

  /**
   * Share a community post
   */
  async sharePost(postId: string, userId: string): Promise<void> {
    try {
      const post = await firestoreService.getDocument("community_posts", postId);
      if (!post) throw new Error("Post not found");

      const newShares = (post.shares || 0) + 1;
      await firestoreService.updateDocument("community_posts", postId, {
        shares: newShares,
        updatedAt: new Date(),
      });

      console.log("✅ Post shared successfully");
    } catch (error) {
      console.error("❌ Failed to share post:", error);
      throw error;
    }
  }

  // ==================== SEARCH FUNCTIONALITY ====================

  /**
   * Search across all community content
   */
  async searchCommunity(
    query: string,
    filters?: {
      type?: string;
      category?: string;
      location?: string;
      limit?: number;
    },
  ): Promise<{
    posts: CommunityPost[];
    rooms: RoomListing[];
    marketplace: MarketplaceItem[];
    roommates: RoommateSearch[];
  }> {
    try {
      const searchResults = {
        posts: [] as CommunityPost[],
        rooms: [] as RoomListing[],
        marketplace: [] as MarketplaceItem[],
        roommates: [] as RoommateSearch[],
      };

      // Search posts
      if (!filters?.type || filters.type === "all" || filters.type === "post") {
        const postsQuery = firestoreService
          .createQuery("community_posts")
          .where("isActive", "==", true)
          .where("title", ">=", query)
          .where("title", "<=", query + "\uf8ff");

        searchResults.posts = (await firestoreService.queryDocuments(postsQuery)) as CommunityPost[];
      }

      // Search rooms
      if (!filters?.type || filters.type === "all" || filters.type === "room") {
        const roomsQuery = firestoreService
          .createQuery("room_listings")
          .where("status", "==", "active")
          .where("title", ">=", query)
          .where("title", "<=", query + "\uf8ff");

        searchResults.rooms = (await firestoreService.queryDocuments(roomsQuery)) as RoomListing[];
      }

      // Search marketplace
      if (!filters?.type || filters.type === "all" || filters.type === "marketplace") {
        const marketplaceQuery = firestoreService
          .createQuery("marketplace_items")
          .where("status", "==", "active")
          .where("title", ">=", query)
          .where("title", "<=", query + "\uf8ff");

        searchResults.marketplace = (await firestoreService.queryDocuments(marketplaceQuery)) as MarketplaceItem[];
      }

      // Search roommates
      if (!filters?.type || filters.type === "all" || filters.type === "roommate") {
        const roommatesQuery = firestoreService
          .createQuery("roommate_searches")
          .where("status", "==", "active")
          .where("title", ">=", query)
          .where("title", "<=", query + "\uf8ff");

        searchResults.roommates = (await firestoreService.queryDocuments(roommatesQuery)) as RoommateSearch[];
      }

      // Apply limit if specified
      if (filters?.limit) {
        searchResults.posts = searchResults.posts.slice(0, filters.limit);
        searchResults.rooms = searchResults.rooms.slice(0, filters.limit);
        searchResults.marketplace = searchResults.marketplace.slice(0, filters.limit);
        searchResults.roommates = searchResults.roommates.slice(0, filters.limit);
      }

      return searchResults;
    } catch (error) {
      console.error("❌ Failed to search community:", error);
      return {
        posts: [],
        rooms: [],
        marketplace: [],
        roommates: [],
      };
    }
  }

  // ==================== ANALYTICS & INSIGHTS ====================

  /**
   * Get community statistics
   */
  async getCommunityStats(): Promise<{
    totalMembers: number;
    totalPosts: number;
    totalRooms: number;
    totalMarketplaceItems: number;
    activeUsers: number;
  }> {
    try {
      const [members, posts, rooms, marketplace] = await Promise.all([
        firestoreService.queryDocuments(
          firestoreService.createQuery("community_members").where("isActive", "==", true),
        ),
        firestoreService.queryDocuments(firestoreService.createQuery("community_posts").where("isActive", "==", true)),
        firestoreService.queryDocuments(firestoreService.createQuery("room_listings").where("status", "==", "active")),
        firestoreService.queryDocuments(
          firestoreService.createQuery("marketplace_items").where("status", "==", "active"),
        ),
      ]);

      return {
        totalMembers: members.length,
        totalPosts: posts.length,
        totalRooms: rooms.length,
        totalMarketplaceItems: marketplace.length,
        activeUsers: members.filter((m: any) => m.lastActiveAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length,
      };
    } catch (error) {
      console.error("❌ Failed to get community stats:", error);
      return {
        totalMembers: 0,
        totalPosts: 0,
        totalRooms: 0,
        totalMarketplaceItems: 0,
        activeUsers: 0,
      };
    }
  }
}
