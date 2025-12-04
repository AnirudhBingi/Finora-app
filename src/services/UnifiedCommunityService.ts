import { firestore as db, storage } from "../lib/firebase";
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  addDoc,
  onSnapshot,
  writeBatch,
  Timestamp,
  serverTimestamp,
  query as firestoreQuery,
  where,
  orderBy,
  limit,
  increment,
  getDocsFromCache,
  getDocsFromServer,
  startAfter,
  QueryDocumentSnapshot,
  DocumentData,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import {
  CommunityPost,
  CommunityMember,
  CommunityBadge,
  CommunityEvent,
  VibeTag,
  RoomListing,
  RoommateSearch,
  MarketplaceItem,
  MarketplaceTransaction,
  CommunityLeaderboard,
  ReliabilityScore,
  User,
  FeedComment,
} from "../types";
import { CommunityInsightsService } from "./CommunityInsightsService";
import { RoommateReliabilityScoringService, RoommateReliabilityScore } from "./RoommateReliabilityScoringService";

export class UnifiedCommunityService {
  private static instance: UnifiedCommunityService;
  private insightsService: CommunityInsightsService;
  private reliabilityScoringService: RoommateReliabilityScoringService;

  private constructor() {
    this.insightsService = CommunityInsightsService.getInstance();
    this.reliabilityScoringService = RoommateReliabilityScoringService.getInstance();
  }

  public static getInstance(): UnifiedCommunityService {
    if (!UnifiedCommunityService.instance) {
      UnifiedCommunityService.instance = new UnifiedCommunityService();
    }
    return UnifiedCommunityService.instance;
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Validate user authentication and permissions
   */
  private async validateUserAccess(userId: string): Promise<boolean> {
    try {
      if (!userId || typeof userId !== 'string') {
        return false;
      }
      const userDoc = await getDoc(doc(db, "users", userId));
      const user = userDoc.data();
      return !!user && user.isActive !== false;
    } catch (error) {
      // User validation failed - return false for security
      return false;
    }
  }

  /**
   * Generate unique ID for community items
   */
  private generateCommunityId(prefix: string): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Upload multiple images with proper error handling
   */
  private async uploadImages(images: string[], userId: string, collection: string): Promise<string[]> {
    if (!images || images.length === 0) return [];
    if (!userId || typeof userId !== 'string') return [];

    try {
      const uploadPromises = images.map(async (image, index) => {
        try {
          if (!image || typeof image !== 'string') {
            throw new Error('Invalid image URI');
          }
          
          const fileName = `${collection}/${userId}/${Date.now()}_${index}.jpg`;
          const storageRef = ref(storage, fileName);
          
          // Convert image URI to blob with timeout
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
          
          const response = await fetch(image, { signal: controller.signal });
          clearTimeout(timeoutId);
          
          if (!response.ok) {
            throw new Error(`Failed to fetch image: ${response.status}`);
          }
          
          const blob = await response.blob();
          
          const snapshot = await uploadBytes(storageRef, blob);
          return await getDownloadURL(snapshot.ref);
        } catch (error) {
          // Individual image upload failed - return empty string
          return '';
        }
      });

      const results = await Promise.all(uploadPromises);
      return results.filter(url => url !== ''); // Filter out failed uploads
    } catch (error) {
      console.error("Image upload failed:", error);
      throw new Error("Failed to upload images. Please try again.");
    }
  }

  // ==================== COMMUNITY POSTS ====================

  /**
   * Create a new community post with enhanced validation
   */
  async createCommunityPost(postData: Omit<CommunityPost, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Validate user access
      if (!(await this.validateUserAccess(postData.userId))) {
        throw new Error("User not authorized to create posts");
      }

      // Validate post data
      if (!postData.title?.trim() || !postData.content?.trim()) {
        throw new Error("Title and content are required");
      }

      if (postData.title.length < 5 || postData.title.length > 100) {
        throw new Error("Title must be between 5 and 100 characters");
      }

      if (postData.content.length < 10 || postData.content.length > 1000) {
        throw new Error("Content must be between 10 and 1000 characters");
      }

      // Upload images if provided
      let imageUrls: string[] = [];
      if (postData.images && postData.images.length > 0) {
        imageUrls = await this.uploadImages(postData.images, postData.userId, "community-posts");
      }

      // Create post with proper metadata
      const postId = this.generateCommunityId("post");
      const now = new Date();

      const postDocument = {
        id: postId,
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
        status: "active" as const,
        createdAt: now,
        updatedAt: now,
        // Add community-specific fields for multi-user scenarios
        communityId: "main", // Main community identifier
        visibility: "public" as const,
        moderationStatus: "approved" as const,
        reportedCount: 0,
        lastModeratedAt: null,
        moderatorId: null,
      };

      await setDoc(doc(db, "community_posts", postId), postDocument);

      // Update user's post count and community activity
      await this.updateUserCommunityStats(postData.userId, "posts", 1);

      // Trigger community insights update
      await this.insightsService.generateCommunityInsights(
        postData.userId,
        "main", // communityId
        [], // users
        [], // expenses
        [], // budgets
        [], // goals
        [], // communityPosts
        [], // roomListings
        [] // marketplaceItems
      );

      console.log("✅ Community post created successfully:", postId);
      return postId;
    } catch (error) {
      console.error("❌ Failed to create community post:", error);
      throw error;
    }
  }


  async getCommunityPosts(filters?: {
    type?: string;
    userId?: string;
    category?: string;
    location?: string;
    limit?: number;
    offset?: number;
    sortBy?: 'recent' | 'popular' | 'trending';
  }): Promise<CommunityPost[]> {
    try {
      const queryConstraints: any[] = [
        where("isActive", "==", true),
        where("moderationStatus", "==", "approved"),
        where("visibility", "==", "public"),
      ];

      if (filters?.type && filters.type !== "all") {
        queryConstraints.push(where("type", "==", filters.type));
      }

      if (filters?.userId) {
        queryConstraints.push(where("userId", "==", filters.userId));
      }

      if (filters?.category) {
        queryConstraints.push(where("tags", "array-contains", filters.category));
      }

      if (filters?.location) {
        queryConstraints.push(where("location.city", "==", filters.location));
      }

      // Add sorting
      let orderByField = "createdAt";
      let orderDirection: "desc" | "asc" = "desc";

      if (filters?.sortBy === "popular") {
        orderByField = "likes";
        orderDirection = "desc";
      } else if (filters?.sortBy === "trending") {
        orderByField = "views";
        orderDirection = "desc";
      }

      queryConstraints.push(orderBy(orderByField, orderDirection));
      queryConstraints.push(limit(filters?.limit || 20));

      const postsQuery = firestoreQuery(collection(db, "community_posts"), ...queryConstraints);
      const postsSnapshot = await getDocs(postsQuery);
      const posts = postsSnapshot.docs.map(doc => doc.data() as CommunityPost);

      // Update view counts for trending posts
      if (filters?.sortBy === "trending") {
        await this.updatePostViews(posts.map(p => p.id));
      }

      return posts;
    } catch (error) {
      console.error("❌ Failed to fetch community posts:", error);
      throw new Error("Failed to load community posts");
    }
  }

  /**
   * Update a community post
   */
  async updateCommunityPost(postId: string, updates: Partial<CommunityPost>): Promise<void> {
    try {
      await updateDoc(doc(db, "community_posts", postId), {
        ...updates,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error("❌ Failed to update community post:", error);
      throw error;
    }
  }

  /**
   * Delete a community post (soft delete)
   */
  async deleteCommunityPost(postId: string): Promise<void> {
    try {
      await updateDoc(doc(db, "community_posts", postId), {
        isActive: false,
        status: "removed",
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error("❌ Failed to delete community post:", error);
      throw error;
    }
  }

  // ==================== ROOM LISTINGS ====================

  /**
   * Create a new room listing with enhanced validation
   */
  async createRoomListing(roomData: Omit<RoomListing, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Validate user access
      if (!(await this.validateUserAccess(roomData.userId))) {
        throw new Error("User not authorized to create room listings");
      }

      // Validate room data
      if (!roomData.title?.trim() || roomData.title.length < 10) {
        throw new Error("Title must be at least 10 characters long");
      }

      if (!roomData.description?.trim() || roomData.description.length < 50) {
        throw new Error("Description must be at least 50 characters long");
      }

      if (!roomData.rent || roomData.rent <= 0) {
        throw new Error("Valid rent amount is required");
      }

      // Upload images if provided
      let imageUrls: string[] = [];
      if (roomData.photos && roomData.photos.length > 0) {
        imageUrls = await this.uploadImages(roomData.photos, roomData.userId, "room-listings");
      }

      // Create room listing
      const roomId = this.generateCommunityId("room");
      const now = new Date();

      const roomDocument = {
        id: roomId,
        ...roomData,
        photos: imageUrls,
        status: "active" as const,
        createdAt: now,
        updatedAt: now,
        // Add community-specific fields
        communityId: "main",
        visibility: "public" as const,
        moderationStatus: "approved" as const,
        reportedCount: 0,
        lastModeratedAt: null,
        moderatorId: null,
        viewCount: 0,
        inquiryCount: 0,
      };

      await setDoc(doc(db, "room_listings", roomId), roomDocument);

      // Update user's listing count
      await this.updateUserCommunityStats(roomData.userId, "listings", 1);

      console.log("✅ Room listing created successfully:", roomId);
      return roomId;
    } catch (error) {
      console.error("❌ Failed to create room listing:", error);
      throw error;
    }
  }

  /**
   * Get room listings with enhanced filtering
   */
  async getRoomListings(filters?: {
    userId?: string;
    roomType?: string;
    maxRent?: number;
    location?: string;
    limit?: number;
  }): Promise<RoomListing[]> {
    try {
      const queryFilters: any[] = [
        where("status", "==", "active"),
        where("moderationStatus", "==", "approved"),
      ];

      if (filters?.userId) {
        queryFilters.push(where("userId", "==", filters.userId));
      }

      if (filters?.roomType) {
        queryFilters.push(where("roomType", "==", filters.roomType));
      }

      if (filters?.maxRent) {
        queryFilters.push(where("rent", "<=", filters.maxRent));
      }

      if (filters?.location) {
        queryFilters.push(where("city", "==", filters.location));
      }

      const listings = await getDocs(
        firestoreQuery(collection(db, "room_listings"), ...queryFilters, orderBy("createdAt", "desc"), limit(filters?.limit || 20))
      ).then(snapshot => snapshot.docs.map(doc => doc.data() as RoomListing));
      return listings;
    } catch (error) {
      console.error("❌ Failed to get room listings:", error);
      throw new Error("Failed to load room listings");
    }
  }

  // ==================== MARKETPLACE ITEMS ====================

  /**
   * Create a new marketplace item with enhanced validation
   */
  async createMarketplaceItem(itemData: Omit<MarketplaceItem, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Validate user access
      if (!(await this.validateUserAccess(itemData.userId))) {
        throw new Error("User not authorized to create marketplace items");
      }

      // Validate item data
      if (!itemData.title?.trim() || itemData.title.length < 5) {
        throw new Error("Title must be at least 5 characters long");
      }

      if (!itemData.description?.trim() || itemData.description.length < 10) {
        throw new Error("Description must be at least 10 characters long");
      }

      if (!itemData.price || itemData.price <= 0) {
        throw new Error("Valid price is required");
      }

      // Upload images if provided
      let imageUrls: string[] = [];
      if (itemData.photos && itemData.photos.length > 0) {
        imageUrls = await this.uploadImages(itemData.photos, itemData.userId, "marketplace-items");
      }

      // Create marketplace item
      const itemId = this.generateCommunityId("item");
      const now = new Date();

      const itemDocument = {
        id: itemId,
        ...itemData,
        photos: imageUrls,
        status: "active" as const,
        createdAt: now,
        updatedAt: now,
        // Add community-specific fields
        communityId: "main",
        visibility: "public" as const,
        moderationStatus: "approved" as const,
        reportedCount: 0,
        lastModeratedAt: null,
        moderatorId: null,
        viewCount: 0,
        inquiryCount: 0,
      };

      await setDoc(doc(db, "marketplace_items", itemId), itemDocument);

      // Update user's item count
      await this.updateUserCommunityStats(itemData.userId, "items", 1);

      console.log("✅ Marketplace item created successfully:", itemId);
      return itemId;
    } catch (error) {
      console.error("❌ Failed to create marketplace item:", error);
      throw error;
    }
  }

  /**
   * Get marketplace items with enhanced filtering
   */
  async getMarketplaceItems(filters?: {
    userId?: string;
    category?: string;
    maxPrice?: number;
    location?: string;
    limit?: number;
  }): Promise<MarketplaceItem[]> {
    try {
      const queryFilters: any[] = [
        where("status", "==", "active"),
        where("moderationStatus", "==", "approved"),
      ];

      if (filters?.userId) {
        queryFilters.push(where("userId", "==", filters.userId));
      }

      if (filters?.category) {
        queryFilters.push(where("category", "==", filters.category));
      }

      if (filters?.maxPrice) {
        queryFilters.push(where("price", "<=", filters.maxPrice));
      }

      if (filters?.location) {
        queryFilters.push(where("city", "==", filters.location));
      }

      const items = await getDocs(
        firestoreQuery(collection(db, "marketplace_items"), ...queryFilters, orderBy("createdAt", "desc"), limit(filters?.limit || 20))
      ).then(snapshot => snapshot.docs.map(doc => doc.data() as MarketplaceItem));
      return items;
    } catch (error) {
      console.error("❌ Failed to get marketplace items:", error);
      throw new Error("Failed to load marketplace items");
    }
  }

  // ==================== ROOMMATE SEARCHES ====================

  /**
   * Create a new roommate search with enhanced validation
   */
  async createRoommateSearch(searchData: Omit<RoommateSearch, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Validate user access
      if (!(await this.validateUserAccess(searchData.userId))) {
        throw new Error("User not authorized to create roommate searches");
      }

      // Validate search data
      if (!searchData.title?.trim() || searchData.title.length < 10) {
        throw new Error("Title must be at least 10 characters long");
      }

      if (!searchData.description?.trim() || searchData.description.length < 50) {
        throw new Error("Description must be at least 50 characters long");
      }

      if (!searchData.budget?.min || !searchData.budget?.max || searchData.budget.min >= searchData.budget.max) {
        throw new Error("Valid budget range is required");
      }

      // Create roommate search
      const searchId = this.generateCommunityId("search");
      const now = new Date();

      const searchDocument = {
        id: searchId,
        ...searchData,
        status: "active" as const,
        createdAt: now,
        updatedAt: now,
        // Add community-specific fields
        communityId: "main",
        visibility: "public" as const,
        moderationStatus: "approved" as const,
        reportedCount: 0,
        lastModeratedAt: null,
        moderatorId: null,
        viewCount: 0,
        responseCount: 0,
      };

      await setDoc(doc(db, "roommate_searches", searchId), searchDocument);

      // Update user's search count
      await this.updateUserCommunityStats(searchData.userId, "searches", 1);

      console.log("✅ Roommate search created successfully:", searchId);
      return searchId;
    } catch (error) {
      console.error("❌ Failed to create roommate search:", error);
      throw error;
    }
  }

  /**
   * Get roommate searches with enhanced filtering
   */
  async getRoommateSearches(filters?: {
    userId?: string;
    maxBudget?: number;
    location?: string;
    limit?: number;
  }): Promise<RoommateSearch[]> {
    try {
      const queryFilters: any[] = [
        where("status", "==", "active"),
        where("moderationStatus", "==", "approved"),
      ];

      if (filters?.userId) {
        queryFilters.push(where("userId", "==", filters.userId));
      }

      if (filters?.maxBudget) {
        queryFilters.push(where("budget.max", "<=", filters.maxBudget));
      }

      if (filters?.location) {
        queryFilters.push(where("preferredCities", "array-contains", filters.location));
      }

      const searches = await getDocs(
        firestoreQuery(collection(db, "roommate_searches"), ...queryFilters, orderBy("createdAt", "desc"), limit(filters?.limit || 20))
      ).then(snapshot => snapshot.docs.map(doc => doc.data() as RoommateSearch));
      return searches;
    } catch (error) {
      console.error("❌ Failed to get roommate searches:", error);
      throw new Error("Failed to load roommate searches");
    }
  }

  // ==================== COMMUNITY EVENTS ====================

  /**
   * Create a new community event with enhanced validation
   */
  async createEvent(eventData: Omit<CommunityEvent, "id" | "createdAt" | "currentAttendees" | "attendees">): Promise<string> {
    try {
      // Validate user access
      if (!(await this.validateUserAccess(eventData.organizerId))) {
        throw new Error("User not authorized to create events");
      }

      // Validate event data
      if (!eventData.title?.trim() || eventData.title.length < 5) {
        throw new Error("Title must be at least 5 characters long");
      }

      if (!eventData.description?.trim() || eventData.description.length < 10) {
        throw new Error("Description must be at least 10 characters long");
      }

      if (!eventData.location?.address?.trim()) {
        throw new Error("Event location is required");
      }

      if (!eventData.location?.city?.trim()) {
        throw new Error("Event city is required");
      }

      if (eventData.startDate >= eventData.endDate) {
        throw new Error("End date must be after start date");
      }

      if (eventData.maxAttendees && eventData.maxAttendees < 1) {
        throw new Error("Max attendees must be at least 1");
      }

      const eventId = `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();

      const eventDocument = {
        ...eventData,
        currentAttendees: 0,
        attendees: [],
        createdAt: now,
        updatedAt: now,
        // Add community-specific fields
        communityId: "main", // Main community identifier
        isActive: true,
        reportedCount: 0,
        lastModeratedAt: null,
        moderatorId: null,
      };

      await setDoc(doc(db, "community_events", eventId), eventDocument);

      // Update user's event count and community activity
      await this.updateUserCommunityStats(eventData.organizerId, "events", 1);

      // Trigger community insights update
      await this.insightsService.generateCommunityInsights(
        eventData.organizerId,
        "main", // communityId
        [], // users
        [], // expenses
        [], // budgets
        [], // goals
        [], // communityPosts
        [], // roomListings
        [] // marketplaceItems
      );

      console.log("✅ Community event created successfully:", eventId);
      return eventId;
    } catch (error) {
      console.error("❌ Failed to create community event:", error);
      throw error;
    }
  }

  /**
   * Get community events with filters
   */
  async getCommunityEvents(filters?: {
    organizerId?: string;
    eventType?: string;
    city?: string;
    status?: string;
    limit?: number;
  }): Promise<CommunityEvent[]> {
    try {
      const queryFilters: any[] = [
        where("isActive", "==", true),
      ];

      if (filters?.organizerId) {
        queryFilters.push(where("organizerId", "==", filters.organizerId));
      }

      if (filters?.eventType) {
        queryFilters.push(where("eventType", "==", filters.eventType));
      }

      if (filters?.city) {
        queryFilters.push(where("location.city", "==", filters.city));
      }

      if (filters?.status) {
        queryFilters.push(where("status", "==", filters.status));
      }

      // Get events without ordering to avoid index requirement
      const eventsSnapshot = await getDocs(
        firestoreQuery(collection(db, "community_events"), ...queryFilters, limit(filters?.limit || 20))
      );
      
      // Sort events by startDate on the client side
      const events = eventsSnapshot.docs
        .map(doc => doc.data() as CommunityEvent)
        .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
      return events;
    } catch (error) {
      console.error("❌ Failed to get community events:", error);
      throw new Error("Failed to load community events");
    }
  }

  // ==================== COMMUNITY MEMBERS ====================

  /**
   * Get community members with enhanced filtering
   */
  async getCommunityMembers(filters?: {
    userId?: string;
    minReliabilityScore?: number;
    limit?: number;
  }): Promise<CommunityMember[]> {
    try {
      const queryFilters: any[] = [
        where("isActive", "==", true),
      ];

      if (filters?.userId) {
        queryFilters.push(where("userId", "==", filters.userId));
      }

      if (filters?.minReliabilityScore) {
        queryFilters.push(where("reliabilityScore", ">=", filters.minReliabilityScore));
      }

      const members = await getDocs(
        firestoreQuery(collection(db, "community_members"), ...queryFilters, orderBy("reliabilityScore", "desc"), limit(filters?.limit || 20))
      ).then(snapshot => snapshot.docs.map(doc => doc.data() as CommunityMember));
      return members;
    } catch (error) {
      console.error("❌ Failed to get community members:", error);
      return [];
    }
  }

  // ==================== RELIABILITY SCORES ====================

  /**
   * Get user reliability score
   */
  async getReliabilityScore(userId: string): Promise<ReliabilityScore | null> {
    try {
      const score = await getDoc(doc(db, "reliability_scores", userId));
      if (!score.exists()) return null;
      return { id: score.id, ...score.data() } as ReliabilityScore;
    } catch (error) {
      console.error("❌ Failed to get reliability score:", error);
      return null;
    }
  }

  /**
   * Get all reliability scores for leaderboard
   */
  async getAllReliabilityScores(): Promise<ReliabilityScore[]> {
    try {
      const scoresRef = collection(db, "reliability_scores");
      const q = firestoreQuery(scoresRef, orderBy("score", "desc"), limit(100));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ReliabilityScore));
    } catch (error) {
      console.error("❌ Failed to get all reliability scores:", error);
      return [];
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User | null> {
    try {
      const userDoc = await getDoc(doc(db, "users", userId));
      if (!userDoc.exists()) return null;
      return { id: userDoc.id, ...userDoc.data() } as User;
    } catch (error) {
      console.error("❌ Failed to get user:", error);
      return null;
    }
  }

  /**
   * Create reliability score
   */
  async createReliabilityScore(scoreData: Omit<ReliabilityScore, "id">): Promise<string> {
    try {
      const scoreId = this.generateCommunityId("score");
      await setDoc(doc(db, "reliability_scores", scoreId), {
        ...scoreData,
        id: scoreId,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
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
      await updateDoc(doc(db, "reliability_scores", userId), {
        ...scoreData,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error("❌ Failed to update reliability score:", error);
      throw error;
    }
  }

  // ==================== USER ACHIEVEMENTS ====================

  /**
   * Get user achievements
   */
  async getUserAchievements(userId: string): Promise<any[]> {
    try {
      const achievementsRef = collection(db, "user_achievements");
      const q = firestoreQuery(achievementsRef, where("userId", "==", userId), orderBy("unlockedAt", "desc"));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error("❌ Failed to get user achievements:", error);
      return [];
    }
  }

  /**
   * Unlock achievement for user
   */
  async unlockAchievement(achievement: {
    userId: string;
    badgeType: string;
    title: string;
    description: string;
  }): Promise<string> {
    try {
      const achievementDoc = {
        ...achievement,
        unlockedAt: serverTimestamp(),
        celebrated: false,
      };
      const docRef = await addDoc(collection(db, "user_achievements"), achievementDoc);
      return docRef.id;
    } catch (error) {
      console.error("❌ Failed to unlock achievement:", error);
      throw error;
    }
  }

  /**
   * Mark achievement as celebrated
   */
  async markAchievementCelebrated(achievementId: string): Promise<void> {
    try {
      await updateDoc(doc(db, "user_achievements", achievementId), {
        celebrated: true,
        celebratedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to mark achievement celebrated:", error);
    }
  }

  // ==================== COMMUNITY BADGES ====================

  /**
   * Get user badges
   */
  async getUserBadges(userId: string): Promise<CommunityBadge[]> {
    try {
      const queryFilters = [
        where("userId", "==", userId),
        where("isActive", "==", true),
      ];

      const badges = await getDocs(
        firestoreQuery(collection(db, "community_badges"), ...queryFilters)
      ).then(snapshot => snapshot.docs.map(doc => doc.data() as CommunityBadge));
      return badges;
    } catch (error) {
      console.error("❌ Failed to get user badges:", error);
      return [];
    }
  }

  // ==================== VIBE TAGS ====================

  /**
   * Get user vibe tags
   */
  async getUserVibeTags(userId: string): Promise<VibeTag[]> {
    try {
      const queryFilters = [
        where("userId", "==", userId),
        where("isActive", "==", true),
      ];

      const tags = await getDocs(
        firestoreQuery(collection(db, "vibe_tags"), ...queryFilters)
      ).then(snapshot => snapshot.docs.map(doc => doc.data() as VibeTag));
      return tags;
    } catch (error) {
      console.error("❌ Failed to get user vibe tags:", error);
      return [];
    }
  }

  /**
   * Add vibe tag
   */
  async addVibeTag(tagData: Omit<VibeTag, "id">): Promise<string> {
    try {
      const tagId = this.generateCommunityId("tag");
      await setDoc(doc(db, "vibe_tags", tagId), {
        ...tagData,
        id: tagId,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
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
      const unsubscribe = onSnapshot(doc(db, "reliability_scores", userId), (doc) => {
        if (doc.exists()) {
          callback(doc.data() as ReliabilityScore);
        }
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to reliability score:", error);
      return () => {};
    }
  }

  /**
   * Subscribe to user badges changes
   */
  subscribeToUserBadges(userId: string, callback: (badges: CommunityBadge[]) => void): () => void {
    try {
      const unsubscribe = onSnapshot(collection(db, "community_badges"), (snapshot) => {
        const userBadges = snapshot.docs
          .filter((doc: any) => doc.data().userId === userId && doc.data().isActive)
          .map((doc: any) => doc.data() as CommunityBadge);
        callback(userBadges);
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to user badges:", error);
      return () => {};
    }
  }

  /**
   * Subscribe to room listings changes
   */
  subscribeToRoomListings(callback: (listings: RoomListing[]) => void): () => void {
    try {
      const unsubscribe = onSnapshot(collection(db, "room_listings"), (snapshot) => {
        const activeListings = snapshot.docs
          .filter((doc: any) => doc.data().status === "active")
          .map((doc: any) => doc.data() as RoomListing);
        callback(activeListings);
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to room listings:", error);
      return () => {};
    }
  }

  /**
   * Subscribe to marketplace items changes
   */
  subscribeToMarketplaceItems(callback: (items: MarketplaceItem[]) => void): () => void {
    try {
      const unsubscribe = onSnapshot(collection(db, "marketplace_items"), (snapshot) => {
        const activeItems = snapshot.docs
          .filter((doc: any) => doc.data().status === "active")
          .map((doc: any) => doc.data() as MarketplaceItem);
        callback(activeItems);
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
  async getCommunityLeaderboards(filters?: {
    type?: string;
    scope?: string;
    period?: string;
  }): Promise<CommunityLeaderboard[]> {
    try {
      const queryFilters: any[] = [];

      if (filters?.type) {
        queryFilters.push(where("type", "==", filters.type));
      }

      if (filters?.scope) {
        queryFilters.push(where("scope", "==", filters.scope));
      }

      if (filters?.period) {
        queryFilters.push(where("period", "==", filters.period));
      }

      const leaderboards = await getDocs(
        firestoreQuery(collection(db, "community_leaderboards"), ...queryFilters, orderBy("updatedAt", "desc"))
      ).then(snapshot => snapshot.docs.map(doc => doc.data() as CommunityLeaderboard));
      return leaderboards;
    } catch (error) {
      console.error("❌ Failed to get community leaderboards:", error);
      return [];
    }
  }

  // ==================== COMMUNITY INSIGHTS ====================

  /**
   * Get community insights for a user
   */
  async getCommunityInsights(userId: string, budgets: any[], goals: any[]): Promise<any> {
    try {
      return await this.insightsService.generateCommunityInsights(
        userId,
        "main", // communityId
        [], // users
        [], // expenses
        budgets,
        goals,
        [], // communityPosts
        [], // roomListings
        [] // marketplaceItems
      );
    } catch (error) {
      console.error("Failed to get community insights:", error);
      return null;
    }
  }


  /**
   * Comment on a post
   */
  async commentOnPost(postId: string, userId: string, comment: string): Promise<void> {
    try {
      const post = await getDoc(doc(db, "community_posts", postId));
      if (!post.exists()) throw new Error("Post not found");

      const newComments = (post.data()?.comments || 0) + 1;
      await updateDoc(doc(db, "community_posts", postId), {
        comments: newComments,
        updatedAt: new Date(),
      });

      // Create comment document
      await setDoc(doc(db, "post_comments", postId), {
        postId,
        userId,
        comment,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error("❌ Failed to comment on post:", error);
      throw error;
    }
  }

  /**
   * Share a post
   */
  async sharePost(postId: string, userId: string): Promise<void> {
    try {
      const post = await getDoc(doc(db, "community_posts", postId));
      if (!post.exists()) throw new Error("Post not found");

      const newShares = (post.data()?.shares || 0) + 1;
      await updateDoc(doc(db, "community_posts", postId), {
        shares: newShares,
        updatedAt: new Date(),
      });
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
      if (!query.trim()) {
        return { posts: [], rooms: [], marketplace: [], roommates: [] };
      }

      const searchQuery = query.toLowerCase().trim();
      const limit = filters?.limit || 10;

      // Search in multiple collections
      const [posts, rooms, marketplace, roommates] = await Promise.all([
        this.searchPosts(searchQuery, filters),
        this.searchRooms(searchQuery, filters),
        this.searchMarketplace(searchQuery, filters),
        this.searchRoommates(searchQuery, filters),
      ]);

      return {
        posts: posts.slice(0, limit),
        rooms: rooms.slice(0, limit),
        marketplace: marketplace.slice(0, limit),
        roommates: roommates.slice(0, limit),
      };
    } catch (error) {
      console.error("❌ Search failed:", error);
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
        getDocs(firestoreQuery(collection(db, "community_members"), where("isActive", "==", true))),
        getDocs(firestoreQuery(collection(db, "community_posts"), where("isActive", "==", true))),
        getDocs(firestoreQuery(collection(db, "room_listings"), where("status", "==", "active"))),
        getDocs(firestoreQuery(collection(db, "marketplace_items"), where("status", "==", "active"))),
      ]);

      return {
        totalMembers: members.docs.length,
        totalPosts: posts.docs.length,
        totalRooms: rooms.docs.length,
        totalMarketplaceItems: marketplace.docs.length,
        activeUsers: members.docs.filter((doc: any) => doc.data().lastActiveAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length,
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

  /**
   * Report inappropriate content
   */
  async reportContent(contentId: string, contentType: string, userId: string, reason: string): Promise<void> {
    try {
      const reportId = this.generateCommunityId("report");
      
      await setDoc(doc(db, "content_reports", reportId), {
        id: reportId,
        contentId,
        contentType,
        reportedBy: userId,
        reason,
        status: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Increment report count on the content
      const collectionName = this.getCollectionName(contentType);
      if (collectionName) {
        await updateDoc(doc(db, collectionName, contentId), {
          reportedCount: increment(1),
          updatedAt: new Date(),
        });
      }

      console.log("✅ Content reported successfully");
    } catch (error) {
      console.error("❌ Failed to report content:", error);
      throw new Error("Failed to report content");
    }
  }

  /**
   * Get collection name for content type
   */
  private getCollectionName(contentType: string): string | null {
    switch (contentType) {
      case "post": return "community_posts";
      case "room": return "room_listings";
      case "marketplace": return "marketplace_items";
      case "roommate": return "roommate_searches";
      default: return null;
    }
  }

  // ==================== PRIVATE HELPER METHODS ====================

  /**
   * Update user's community statistics
   */
  private async updateUserCommunityStats(userId: string, statType: string, incrementValue: number): Promise<void> {
    try {
      const statsRef = doc(db, "user_community_stats", userId);
      const statsDoc = await getDoc(statsRef);
      
      if (statsDoc.exists()) {
        const currentStats = statsDoc.data();
        const currentCount = currentStats[`${statType}Count`] || 0;
        
        await updateDoc(statsRef, {
          [`${statType}Count`]: currentCount + incrementValue,
          lastActivityAt: new Date(),
          updatedAt: new Date(),
        });
      } else {
        // Create new stats document
        await setDoc(statsRef, {
          [`${statType}Count`]: incrementValue,
          lastActivityAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    } catch (error) {
      console.error("Failed to update user community stats:", error);
      // Don't throw error as this is not critical
    }
  }

  /**
   * Update post view counts for trending
   */
  private async updatePostViews(postIds: string[]): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      postIds.forEach(postId => {
        const postRef = doc(db, "community_posts", postId);
        batch.update(postRef, {
          views: increment(1),
          updatedAt: new Date(),
        });
      });

      await batch.commit();
    } catch (error) {
      console.error("Failed to update post views:", error);
      // Don't throw error as this is not critical
    }
  }

  /**
   * Search posts with text matching
   */
  private async searchPosts(query: string, filters?: any): Promise<CommunityPost[]> {
    try {
      const postsQuery = firestoreQuery(
        collection(db, "community_posts"),
        where("isActive", "==", true),
        where("moderationStatus", "==", "approved"),
        orderBy("createdAt", "desc"),
        limit(50)
      );
      
      const postsSnapshot = await getDocs(postsQuery);
      const posts = postsSnapshot.docs.map(doc => doc.data() as CommunityPost);

      return posts.filter(post => 
        post.title.toLowerCase().includes(query) ||
        post.content.toLowerCase().includes(query) ||
        post.tags.some(tag => tag.toLowerCase().includes(query))
      );
    } catch (error) {
      console.error("Post search failed:", error);
      return [];
    }
  }

  /**
   * Search rooms with text matching
   */
  private async searchRooms(query: string, filters?: any): Promise<RoomListing[]> {
    try {
      const roomsQuery = firestoreQuery(
        collection(db, "room_listings"),
        where("status", "==", "active"),
        where("moderationStatus", "==", "approved"),
        orderBy("createdAt", "desc"),
        limit(50)
      );
      
      const roomsSnapshot = await getDocs(roomsQuery);
      const rooms = roomsSnapshot.docs.map(doc => doc.data() as RoomListing);

      return rooms.filter(room => 
        room.title.toLowerCase().includes(query) ||
        room.description.toLowerCase().includes(query) ||
        room.city.toLowerCase().includes(query)
      );
    } catch (error) {
      console.error("Room search failed:", error);
      return [];
    }
  }

  /**
   * Search marketplace items with text matching
   */
  private async searchMarketplace(query: string, filters?: any): Promise<MarketplaceItem[]> {
    try {
      const itemsQuery = firestoreQuery(
        collection(db, "marketplace_items"),
        where("status", "==", "active"),
        where("moderationStatus", "==", "approved"),
        orderBy("createdAt", "desc"),
        limit(50)
      );
      
      const itemsSnapshot = await getDocs(itemsQuery);
      const items = itemsSnapshot.docs.map(doc => doc.data() as MarketplaceItem);

      return items.filter(item => 
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    } catch (error) {
      console.error("Marketplace search failed:", error);
      return [];
    }
  }

  /**
   * Search roommate searches with text matching
   */
  private async searchRoommates(query: string, filters?: any): Promise<RoommateSearch[]> {
    try {
      const searchesQuery = firestoreQuery(
        collection(db, "roommate_searches"),
        where("status", "==", "active"),
        where("moderationStatus", "==", "approved"),
        orderBy("createdAt", "desc"),
        limit(50)
      );
      
      const searchesSnapshot = await getDocs(searchesQuery);
      const searches = searchesSnapshot.docs.map(doc => doc.data() as RoommateSearch);

      return searches.filter(search => 
        search.title.toLowerCase().includes(query) ||
        search.description.toLowerCase().includes(query) ||
        search.preferredCities.some(city => city.toLowerCase().includes(query))
      );
    } catch (error) {
      console.error("Roommate search failed:", error);
      return [];
    }
  }

  // ==================== POST DETAILS & INTERACTIONS ====================

  /**
   * Get a specific community post by ID
   */
  async getCommunityPost(postId: string): Promise<CommunityPost> {
    try {
      const postDoc = await getDoc(doc(db, "community_posts", postId));
      if (!postDoc.exists()) {
        throw new Error("Post not found");
      }
      return postDoc.data() as CommunityPost;
    } catch (error) {
      console.error("❌ Failed to get community post:", error);
      throw new Error("Failed to load post");
    }
  }

  /**
   * Get comments for a specific post
   */
  async getPostComments(postId: string): Promise<FeedComment[]> {
    try {
      const commentsSnapshot = await getDocs(
        firestoreQuery(
          collection(db, "post_comments"),
          where("postId", "==", postId),
          orderBy("createdAt", "desc")
        )
      );
      return commentsSnapshot.docs.map(doc => doc.data() as FeedComment);
    } catch (error) {
      console.error("❌ Failed to get post comments:", error);
      throw new Error("Failed to load comments");
    }
  }

  /**
   * Add a comment to a post
   */
  async addComment(comment: FeedComment): Promise<void> {
    try {
      await setDoc(doc(db, "post_comments", comment.id), {
        ...comment,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to add comment:", error);
      throw new Error("Failed to add comment");
    }
  }

  /**
   * Like a post
   */
  async likePost(postId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Add like to post
      const postRef = doc(db, "community_posts", postId);
      batch.update(postRef, {
        likes: increment(1),
        [`likedBy.${userId}`]: true,
        userLiked: true,
      });
      
      // Add like record
      const likeRef = doc(db, "post_likes", `${postId}_${userId}`);
      batch.set(likeRef, {
        postId,
        userId,
        createdAt: serverTimestamp(),
      });
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to like post:", error);
      throw new Error("Failed to like post");
    }
  }

  /**
   * Unlike a post
   */
  async unlikePost(postId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Remove like from post
      const postRef = doc(db, "community_posts", postId);
      batch.update(postRef, {
        likes: increment(-1),
        [`likedBy.${userId}`]: false,
        userLiked: false,
      });
      
      // Remove like record
      const likeRef = doc(db, "post_likes", `${postId}_${userId}`);
      batch.delete(likeRef);
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to unlike post:", error);
      throw new Error("Failed to unlike post");
    }
  }

  /**
   * Save a post for later
   */
  async savePost(postId: string, userId: string): Promise<void> {
    try {
      const saveRef = doc(db, "saved_posts", `${postId}_${userId}`);
      await setDoc(saveRef, {
        postId,
        userId,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to save post:", error);
      throw new Error("Failed to save post");
    }
  }

  /**
   * Unsave a post
   */
  async unsavePost(postId: string, userId: string): Promise<void> {
    try {
      const saveRef = doc(db, "saved_posts", `${postId}_${userId}`);
      await deleteDoc(saveRef);
    } catch (error) {
      console.error("❌ Failed to unsave post:", error);
      throw new Error("Failed to unsave post");
    }
  }

  /**
   * Report a post
   */
  async reportPost(postId: string, userId: string, reason: string): Promise<void> {
    try {
      const reportRef = doc(db, "post_reports", `${postId}_${userId}_${Date.now()}`);
      await setDoc(reportRef, {
        postId,
        userId,
        reason,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to report post:", error);
      throw new Error("Failed to report post");
    }
  }

  // ==================== MARKETPLACE ITEM DETAILS & INTERACTIONS ====================

  /**
   * Get marketplace item details
   */
  async getMarketplaceItem(itemId: string): Promise<MarketplaceItem> {
    try {
      const docRef = doc(db, "marketplace_items", itemId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as MarketplaceItem;
      } else {
        throw new Error("Marketplace item not found");
      }
    } catch (error) {
      console.error("❌ Failed to get marketplace item:", error);
      throw new Error("Failed to load item details");
    }
  }

  /**
   * Like a marketplace item
   */
  async likeMarketplaceItem(itemId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Add like to item
      const itemRef = doc(db, "marketplace_items", itemId);
      batch.update(itemRef, {
        likes: increment(1),
        [`likedBy.${userId}`]: true,
        userLiked: true,
      });
      
      // Add like record
      const likeRef = doc(db, "marketplace_likes", `${itemId}_${userId}`);
      batch.set(likeRef, {
        itemId,
        userId,
        createdAt: serverTimestamp(),
      });
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to like marketplace item:", error);
      throw new Error("Failed to like item");
    }
  }

  /**
   * Unlike a marketplace item
   */
  async unlikeMarketplaceItem(itemId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Remove like from item
      const itemRef = doc(db, "marketplace_items", itemId);
      batch.update(itemRef, {
        likes: increment(-1),
        [`likedBy.${userId}`]: deleteField(),
        userLiked: false,
      });
      
      // Remove like record
      const likeRef = doc(db, "marketplace_likes", `${itemId}_${userId}`);
      batch.delete(likeRef);
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to unlike marketplace item:", error);
      throw new Error("Failed to unlike item");
    }
  }

  /**
   * Save a marketplace item
   */
  async saveMarketplaceItem(itemId: string, userId: string): Promise<void> {
    try {
      await setDoc(doc(db, "user_saved_items", `${itemId}_${userId}`), {
        userId,
        itemId,
        itemType: "marketplace",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to save marketplace item:", error);
      throw new Error("Failed to save item");
    }
  }

  /**
   * Unsave a marketplace item
   */
  async unsaveMarketplaceItem(itemId: string, userId: string): Promise<void> {
    try {
      const savedRef = doc(db, "user_saved_items", `${itemId}_${userId}`);
      await deleteDoc(savedRef);
    } catch (error) {
      console.error("❌ Failed to unsave marketplace item:", error);
      throw new Error("Failed to unsave item");
    }
  }

  // ==================== ROOM LISTING DETAILS & INTERACTIONS ====================

  /**
   * Get room listing details
   */
  async getRoomListing(roomId: string): Promise<RoomListing> {
    try {
      const docRef = doc(db, "room_listings", roomId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as RoomListing;
      } else {
        throw new Error("Room listing not found");
      }
    } catch (error) {
      console.error("❌ Failed to get room listing:", error);
      throw new Error("Failed to load room details");
    }
  }

  /**
   * Like a room listing
   */
  async likeRoomListing(roomId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Add like to room
      const roomRef = doc(db, "room_listings", roomId);
      batch.update(roomRef, {
        likes: increment(1),
        [`likedBy.${userId}`]: true,
        userLiked: true,
      });
      
      // Add like record
      const likeRef = doc(db, "room_likes", `${roomId}_${userId}`);
      batch.set(likeRef, {
        roomId,
        userId,
        createdAt: serverTimestamp(),
      });
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to like room listing:", error);
      throw new Error("Failed to like room");
    }
  }

  /**
   * Unlike a room listing
   */
  async unlikeRoomListing(roomId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Remove like from room
      const roomRef = doc(db, "room_listings", roomId);
      batch.update(roomRef, {
        likes: increment(-1),
        [`likedBy.${userId}`]: deleteField(),
        userLiked: false,
      });
      
      // Remove like record
      const likeRef = doc(db, "room_likes", `${roomId}_${userId}`);
      batch.delete(likeRef);
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to unlike room listing:", error);
      throw new Error("Failed to unlike room");
    }
  }

  /**
   * Save a room listing
   */
  async saveRoomListing(roomId: string, userId: string): Promise<void> {
    try {
      await setDoc(doc(db, "user_saved_items", `${roomId}_${userId}`), {
        userId,
        itemId: roomId,
        itemType: "room",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to save room listing:", error);
      throw new Error("Failed to save room");
    }
  }

  /**
   * Unsave a room listing
   */
  async unsaveRoomListing(roomId: string, userId: string): Promise<void> {
    try {
      const savedRef = doc(db, "user_saved_items", `${roomId}_${userId}`);
      await deleteDoc(savedRef);
    } catch (error) {
      console.error("❌ Failed to unsave room listing:", error);
      throw new Error("Failed to unsave room");
    }
  }

  // ==================== ROOMMATE SEARCH DETAILS & INTERACTIONS ====================

  /**
   * Get roommate search details
   */
  async getRoommateSearch(searchId: string): Promise<RoommateSearch> {
    try {
      const docRef = doc(db, "roommate_searches", searchId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as RoommateSearch;
      } else {
        throw new Error("Roommate search not found");
      }
    } catch (error) {
      console.error("❌ Failed to get roommate search:", error);
      throw new Error("Failed to load roommate details");
    }
  }

  /**
   * Like a roommate search
   */
  async likeRoommateSearch(searchId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Add like to search
      const searchRef = doc(db, "roommate_searches", searchId);
      batch.update(searchRef, {
        likes: increment(1),
        [`likedBy.${userId}`]: true,
        userLiked: true,
      });
      
      // Add like record
      const likeRef = doc(db, "roommate_likes", `${searchId}_${userId}`);
      batch.set(likeRef, {
        searchId,
        userId,
        createdAt: serverTimestamp(),
      });
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to like roommate search:", error);
      throw new Error("Failed to like roommate");
    }
  }

  /**
   * Unlike a roommate search
   */
  async unlikeRoommateSearch(searchId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Remove like from search
      const searchRef = doc(db, "roommate_searches", searchId);
      batch.update(searchRef, {
        likes: increment(-1),
        [`likedBy.${userId}`]: deleteField(),
        userLiked: false,
      });
      
      // Remove like record
      const likeRef = doc(db, "roommate_likes", `${searchId}_${userId}`);
      batch.delete(likeRef);
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to unlike roommate search:", error);
      throw new Error("Failed to unlike roommate");
    }
  }

  /**
   * Save a roommate search
   */
  async saveRoommateSearch(searchId: string, userId: string): Promise<void> {
    try {
      await setDoc(doc(db, "user_saved_items", `${searchId}_${userId}`), {
        userId,
        itemId: searchId,
        itemType: "roommate",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to save roommate search:", error);
      throw new Error("Failed to save roommate");
    }
  }

  /**
   * Unsave a roommate search
   */
  async unsaveRoommateSearch(searchId: string, userId: string): Promise<void> {
    try {
      const savedRef = doc(db, "user_saved_items", `${searchId}_${userId}`);
      await deleteDoc(savedRef);
    } catch (error) {
      console.error("❌ Failed to unsave roommate search:", error);
      throw new Error("Failed to unsave roommate");
    }
  }

  // ==================== COMMUNITY EVENT DETAILS & INTERACTIONS ====================

  /**
   * Get community event details
   */
  async getCommunityEvent(eventId: string): Promise<CommunityEvent> {
    try {
      const docRef = doc(db, "community_events", eventId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as CommunityEvent;
      } else {
        throw new Error("Community event not found");
      }
    } catch (error) {
      console.error("❌ Failed to get community event:", error);
      throw new Error("Failed to load event details");
    }
  }

  /**
   * Like a community event
   */
  async likeCommunityEvent(eventId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Add like to event
      const eventRef = doc(db, "community_events", eventId);
      batch.update(eventRef, {
        likes: increment(1),
        [`likedBy.${userId}`]: true,
        userLiked: true,
      });
      
      // Add like record
      const likeRef = doc(db, "event_likes", `${eventId}_${userId}`);
      batch.set(likeRef, {
        eventId,
        userId,
        createdAt: serverTimestamp(),
      });
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to like community event:", error);
      throw new Error("Failed to like event");
    }
  }

  /**
   * Unlike a community event
   */
  async unlikeCommunityEvent(eventId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Remove like from event
      const eventRef = doc(db, "community_events", eventId);
      batch.update(eventRef, {
        likes: increment(-1),
        [`likedBy.${userId}`]: deleteField(),
        userLiked: false,
      });
      
      // Remove like record
      const likeRef = doc(db, "event_likes", `${eventId}_${userId}`);
      batch.delete(likeRef);
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to unlike community event:", error);
      throw new Error("Failed to unlike event");
    }
  }

  /**
   * Save a community event
   */
  async saveCommunityEvent(eventId: string, userId: string): Promise<void> {
    try {
      await setDoc(doc(db, "user_saved_items", `${eventId}_${userId}`), {
        userId,
        itemId: eventId,
        itemType: "event",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to save community event:", error);
      throw new Error("Failed to save event");
    }
  }

  /**
   * Unsave a community event
   */
  async unsaveCommunityEvent(eventId: string, userId: string): Promise<void> {
    try {
      const savedRef = doc(db, "user_saved_items", `${eventId}_${userId}`);
      await deleteDoc(savedRef);
    } catch (error) {
      console.error("❌ Failed to unsave community event:", error);
      throw new Error("Failed to unsave event");
    }
  }

  /**
   * Update event RSVP status
   */
  async updateEventRSVP(eventId: string, userId: string, status: 'going' | 'maybe' | 'not_going'): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Update event RSVP
      const eventRef = doc(db, "community_events", eventId);
      batch.update(eventRef, {
        [`rsvp.${userId}`]: status,
        userRsvp: status,
      });
      
      // Add RSVP record
      const rsvpRef = doc(db, "event_rsvps", `${eventId}_${userId}`);
      batch.set(rsvpRef, {
        eventId,
        userId,
        status,
        createdAt: serverTimestamp(),
      });
      
      await batch.commit();
    } catch (error) {
      console.error("❌ Failed to update event RSVP:", error);
      throw new Error("Failed to update RSVP");
    }
  }

  // ===== ROOMMATE RELIABILITY SCORING =====

  /**
   * Calculate roommate reliability score for a user
   */
  async calculateRoommateReliabilityScore(
    userId: string,
    expenses: any[],
    chores: any[],
    transactions: any[],
    friends: any[]
  ): Promise<RoommateReliabilityScore> {
    try {
      return await this.reliabilityScoringService.calculateReliabilityScore(
        userId,
        expenses,
        chores,
        transactions,
        friends
      );
    } catch (error) {
      console.error("❌ Failed to calculate reliability score:", error);
      throw new Error("Failed to calculate reliability score");
    }
  }

  /**
   * Get cached roommate reliability score
   */
  async getRoommateReliabilityScore(userId: string): Promise<RoommateReliabilityScore | null> {
    try {
      return await this.reliabilityScoringService.getReliabilityScore(userId);
    } catch (error) {
      console.error("❌ Failed to get reliability score:", error);
      return null;
    }
  }

  /**
   * Update roommate search with calculated reliability score
   */
  async updateRoommateSearchWithReliabilityScore(
    searchId: string,
    reliabilityScore: RoommateReliabilityScore
  ): Promise<void> {
    try {
      const searchRef = doc(db, "roommate_searches", searchId);
      await updateDoc(searchRef, {
        reliabilityScore: reliabilityScore.breakdown.overallScore,
        reliabilityBreakdown: reliabilityScore.breakdown,
        reliabilityMetrics: reliabilityScore.metrics,
        lastReliabilityUpdate: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Failed to update roommate search with reliability score:", error);
      throw new Error("Failed to update reliability score");
    }
  }
}
