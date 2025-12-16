/**
 * Community-related type definitions
 * 
 * @module types/community
 */

export interface CommunityMember {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  profilePicture?: string;
  // Optional display name used in chat and other UIs
  name?: string;
  
  // Community visibility
  isVisible: boolean;
  showInDirectory: boolean;
  showDependencyScore: boolean;
  
  // Activity metrics
  lastActiveAt: Date;
  totalExpenses: number;
  totalChores: number;
  totalPoints: number;
  
  // Dependency and reliability scores
  dependencyScore: number; // 0.0 to 1.0
  reliabilityScore: number; // 0.0 to 1.0
  responseTime: number; // Average response time in hours
  completionRate: number; // Task completion rate
  
  // Community engagement
  groupsJoined: number;
  friendsCount: number;
  reputation: number; // Community reputation score
  
  // Location for matching
  location?: {
    city: string;
    country: string;
    coordinates?: { latitude: number; longitude: number };
  };
  
  // Preferences for matching
  preferences?: {
    lookingFor: string[];
    maxDistance: number; // in km
    activityLevel: 'low' | 'medium' | 'high';
    budgetRange: 'low' | 'medium' | 'high';
  };
}

export interface DependencyScore {
  id: string;
  userId: string;
  userName: string;
  
  // Calculated scores
  dependencyScore: number; // 0.0 to 1.0 (higher = more dependent)
  reliabilityScore: number; // 0.0 to 1.0 (higher = more reliable)
  activityScore: number; // 0.0 to 1.0 (higher = more active)
  responseScore: number; // 0.0 to 1.0 (higher = faster response)
  
  // Detailed metrics
  metrics: {
    totalExpenses: number;
    totalChores: number;
    completedChores: number;
    pendingChores: number;
    averageResponseTime: number; // in hours
    completionRate: number; // 0.0 to 1.0
    settlementRate: number; // 0.0 to 1.0
    groupParticipation: number; // 0.0 to 1.0
    friendInteractions: number;
    lastActivityDays: number;
  };
  
  // Context-specific scores
  contextScores?: {
    shared_accommodation: number;
    travel: number;
    work: number;
    social: number;
  };
  
  // Historical tracking
  history?: Array<{
    date: Date;
    dependencyScore: number;
    reliabilityScore: number;
    activityScore: number;
  }>;
  
  lastUpdated: Date;
  nextUpdate: Date;
}

export interface CommunityInsight {
  id: string;
  type: 'spending_pattern' | 'dependency_trend' | 'reliability_analysis';
  title: string;
  description: string;
  data: {
    averageExpense?: number;
    topCategories?: string[];
    dependencyTrend?: 'increasing' | 'decreasing' | 'stable';
    reliabilityTrend?: 'increasing' | 'decreasing' | 'stable';
  };
  createdAt: Date;
  expiresAt: Date;
  
  // Visibility settings
  isPublic: boolean;
  targetAudience: 'all' | 'shared_accommodation' | 'travelers';
  location: 'global' | 'city' | 'country';
}

export interface ReliabilityScore {
  id: string;
  userId: string;
  userName: string;
  
  // Main reliability score (0-100)
  score: number; // 0-100
  
  // Component scores - ONLY SHARED ACTIVITIES
  splitBillScore: number; // 0-100 - split bill reliability
  choreScore: number; // 0-100 - chore completion
  verificationScore: number; // 0-100 - account verification status
  
  // Split Bill Trust Metrics (ONLY shared expenses)
  splitBillMetrics: {
    settlementTimeliness: number; // % of settlements within 7 days
    paymentConsistency: number; // % of split bills settled on time
    disputeResolutionRate: number; // % of disputes resolved amicably
    groupParticipationLevel: 'low' | 'medium' | 'high'; // Not specific groups
    currencyDiversity: number; // Number of currencies used in splits
    averageSettlementDays: number; // Days to settle (not amounts)
    totalSplitExpenses: number; // Total shared expenses participated in
    onTimeSettlements: number; // Number of on-time settlements
  };
  
  // Chore Trust Metrics (ONLY shared chores)
  choreMetrics: {
    completionRate: number; // % of assigned group tasks completed
    punctualityScore: number; // % completed on time
    qualityScore: number; // Based on group verification success
    initiativeRate: number; // % of self-initiated vs assigned tasks
    categoryExpertise: string[]; // Categories they excel in
    grabTaskParticipation: number; // % of grab tasks they complete
    totalGroupChores: number; // Total group chores participated in
    completedGroupChores: number; // Number of completed group chores
  };
  
  // Verification & Security Status
  verificationStatus: {
    accountAge: string; // Member since [month/year]
    verificationLevel: 'basic' | 'verified' | 'premium'; // Level, not details
    securityBadges: string[]; // 2FA enabled, secure practices
    platformTrust: 'clean' | 'minor_issues' | 'violations'; // Status only
    lastActivity: string; // Active [timeframe]
  };
  communityScore?: number;
  communityMetrics?: {
    totalContributions: number;
    recentContributions: number;
    averageEngagement: number;
    diversityCount: number;
    lastContributionAt: Date | null;
  };
  
  // Historical tracking
  history: Array<{
    date: Date;
    score: number;
    splitBillScore: number;
    choreScore: number;
    verificationScore: number;
    communityScore?: number;
  }>;
  
  userLocation?: {
    latitude: number;
    longitude: number;
  } | null;

  lastUpdated: Date;
  nextUpdate: Date;
}

export interface CommunityBadge {
  id: string;
  userId: string;
  type: 'verification' | 'achievement' | 'vibe';
  name: string;
  description: string;
  icon: string;
  earnedAt: Date;
  expiresAt?: Date;
  isActive: boolean;
  
  // Badge categories
  category: 'id_verified' | 'top_helper' | 'reliable_payer' | 'quiet' | 'tidy' | 'early_riser' | 'social' | 'studious';
  // Optional brand color used in some UIs
  color?: string;
}

export interface VibeTag {
  id: string;
  userId: string;
  tag: 'quiet' | 'tidy' | 'early_riser' | 'social' | 'studious' | 'party' | 'clean' | 'organized';
  addedBy: string; // User who added the tag
  addedAt: Date;
  isVerified: boolean; // Whether the tag is verified by multiple users
  verificationCount: number;
}

export interface RoomListing {
  id: string;
  userId: string;
  userName: string;
  userReliabilityScore: number;
  
  // Room details
  title: string;
  description: string;
  rent: number;
  currency: string;
  deposit: number;
  utilities: number;
  
  // Location
  address: string;
  city: string;
  state: string;
  zipCode: string;
  coordinates?: { latitude: number; longitude: number };
  
  // Room specifications
  roomType: 'private' | 'shared';
  furnished: boolean;
  availableFrom: Date;
  leaseTerm: 'monthly' | '6_months' | '12_months' | 'flexible';
  
  // Photos
  photos: string[];
  highlightInStories?: boolean;
  storyExpiresAt?: Date;
  
  // Lifestyle filters
  lifestyleTags: string[]; // e.g., ['quiet', 'tidy', 'no_smoking']
  petFriendly: boolean;
  smokingAllowed: boolean;
  
  // Contact and availability
  contactPhone?: string;
  contactEmail?: string;
  availableForViewing: boolean;
  viewingTimes?: string[];
  
  // Status
  status: 'active' | 'pending' | 'rented' | 'expired';
  createdAt: Date;
  updatedAt: Date;
  
  // Escrow information
  escrowEnabled: boolean;
  escrowAmount?: number;
  escrowStatus?: 'pending' | 'held' | 'released' | 'refunded';
}

export interface RoommateSearch {
  id: string;
  userId: string;
  userName: string;
  userReliabilityScore: number;
  
  // Search criteria
  title: string;
  description: string;
  budget: {
    min: number;
    max: number;
    currency: string;
  };
  
  // Location preferences
  preferredCities: string[];
  maxDistance: number; // in km
  
  // Lifestyle preferences
  lifestyleTags: string[];
  petFriendly: boolean;
  smokingAllowed: boolean;
  highlightInStories?: boolean;
  storyExpiresAt?: Date;
  
  // Roommate preferences
  roommateCount: number;
  genderPreference?: 'male' | 'female' | 'any';
  ageRange?: {
    min: number;
    max: number;
  };
  
  // Availability
  moveInDate: Date;
  leaseTerm: 'monthly' | '6_months' | '12_months' | 'flexible';
  
  // Contact
  contactPhone?: string;
  contactEmail?: string;
  
  // Status
  status: 'active' | 'pending' | 'found' | 'expired';
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketplaceItem {
  id: string;
  userId: string;
  userName: string;
  userReliabilityScore: number;
  
  // Item details
  title: string;
  description: string;
  category: 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'clothing' | 'books' | 'other';
  condition: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
  
  // Pricing
  price: number;
  currency: string;
  isNegotiable: boolean;
  
  // Photos
  photos: string[];
  highlightInStories?: boolean;
  storyExpiresAt?: Date;
  
  // Location
  pickupLocation: string;
  city: string;
  coordinates?: { latitude: number; longitude: number };
  
  // Availability
  availableFrom: Date;
  availableUntil: Date;
  
  // Bundle information
  isBundle: boolean;
  bundleItems?: string[]; // IDs of other items in bundle
  bundleDiscount?: number; // percentage discount for bundle
  
  // Status
  status: 'available' | 'pending' | 'sold' | 'expired';
  createdAt: Date;
  updatedAt: Date;
  
  // Pickup scheduling
  pickupScheduling: boolean;
  availablePickupTimes?: string[];
}

export interface MarketplaceTransaction {
  id: string;
  itemId: string;
  sellerId: string;
  buyerId: string;
  sellerName: string;
  buyerName: string;
  
  // Transaction details
  price: number;
  currency: string;
  transactionDate: Date;
  
  // Pickup details
  pickupDate?: Date;
  pickupLocation: string;
  pickupStatus: 'scheduled' | 'completed' | 'cancelled';
  
  // Rating
  sellerRating?: number;
  buyerRating?: number;
  sellerReview?: string;
  buyerReview?: string;
  
  // Status
  status: 'pending' | 'completed' | 'cancelled' | 'disputed';
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunityLeaderboard {
  id: string;
  type: 'global' | 'city' | 'school';
  scope: string; // 'global', city name, or school name
  period: 'weekly' | 'monthly' | 'all_time';
  
  // Leaderboard entries
  entries: Array<{
    userId: string;
    userName: string;
    reliabilityScore: number;
    rank: number;
    totalExpenses: number;
    totalChores: number;
    totalPoints: number;
    lastActiveAt: Date;
  }>;
  
  // Metadata
  lastUpdated: Date;
  nextUpdate: Date;
  totalParticipants: number;
}

export interface CommunityReport {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reportType: 'scam' | 'inappropriate' | 'spam' | 'fake_listing' | 'other';
  description: string;
  evidence?: string[]; // URLs to evidence
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  resolution?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OnboardingChecklist {
  id: string;
  userId: string;
  category: 'essentials' | 'housing' | 'transportation' | 'finances' | 'social';
  
  items: Array<{
    id: string;
    title: string;
    description: string;
    isCompleted: boolean;
    completedAt?: Date;
    priority: 'low' | 'medium' | 'high';
    category: 'ssn' | 'phone' | 'bank' | 'insurance' | 'utilities' | 'other';
    estimatedTime?: string;
    resources?: string[];
    requirements?: string[];
  }>;
  
  progress: number; // 0-100
  totalItems: number;
  completedItems: number;
  lastUpdated: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface PeerMentor {
  id: string;
  mentorId: string;
  menteeId: string;
  mentorName: string;
  menteeName: string;
  
  // Mentorship details
  category: 'housing' | 'finances' | 'social' | 'academic' | 'general';
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  
  // Communication
  lastMessageAt?: Date;
  totalMessages: number;
  
  // Rating
  menteeRating?: number;
  menteeReview?: string;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface QuickHelpChat {
  id: string;
  channelName: string;
  category: 'urgent' | 'housing' | 'finances' | 'social' | 'general';
  description: string;
  
  // Participants
  participants: string[];
  moderators: string[];
  
  // Messages
  messages: Array<{
    id: string;
    userId: string;
    userName: string;
    content: string;
    timestamp: Date;
    isModerator: boolean;
  }>;
  
  // Status
  isActive: boolean;
  createdAt: Date;
  lastActivityAt: Date;
}

export interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  userProfilePicture?: string;
  userReliabilityScore: number;
  
  // Post content
  type: 'accommodation' | 'marketplace' | 'general' | 'roommate_search' | 'event' | 'question' | 'announcement';
  title: string;
  content: string;
  images?: string[];
  
  // Location and details
  location?: {
    city: string;
    country: string;
    coordinates?: { latitude: number; longitude: number };
  };
  
  // Social associations
  groupId?: string; // If post is shared in a specific group
  groupName?: string;
  sharedWithFriends?: string[]; // Specific friends to share with
  isPublic: boolean; // Whether post is visible to all community members
  
  // Category-specific fields
  accommodationDetails?: {
    rent: number;
    currency: string;
    roomType: 'private' | 'shared';
    availableFrom: Date;
    leaseTerm: 'monthly' | '6_months' | '12_months' | 'flexible';
    utilities: number;
    deposit: number;
  };
  
  marketplaceDetails?: {
    price: number;
    currency: string;
    category: 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'clothing' | 'books' | 'other';
    condition: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
    isNegotiable: boolean;
  };
  
  roommateSearchDetails?: {
    budget: {
      min: number;
      max: number;
      currency: string;
    };
    roommateCount: number;
    moveInDate: Date;
    lifestyleTags: string[];
  };
  
  // Engagement metrics
  likes: number;
  comments: number;
  shares: number;
  views: number;
  
  // User interactions (for current user)
  userLiked: boolean;
  userCommented: boolean;
  userShared: boolean;
  
  // Metadata
  tags: string[];
  isActive: boolean;
  isVerified: boolean;
  isStory?: boolean; // Whether this post should appear as a story
  storyExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
  
  // Moderation
  status: 'active' | 'pending' | 'flagged' | 'removed';
  flaggedBy?: string[];
  moderationNotes?: string;
}

export interface FeedComment {
  id: string;
  postId: string;
  contentId?: string;
  contentType?: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  userId: string;
  userName: string;
  userProfilePicture?: string;
  content: string;
  likes: number;
  userLiked: boolean;
  createdAt: Date;
  updatedAt: Date;
  parentCommentId?: string; // For nested replies
}

export interface FeedItem {
  id: string;
  type: 'post' | 'leaderboard_update' | 'badge_awarded' | 'community_event' | 'system_announcement';
  data: CommunityPost | CommunityLeaderboard | CommunityBadge | any;
  createdAt: Date;
  priority: 'high' | 'medium' | 'low';
  isPinned?: boolean;
}

export interface CommunityEvent {
  id: string;
  title: string;
  description: string;
  organizerId: string;
  organizerName: string;
  eventType: 'meetup' | 'workshop' | 'social' | 'study_group' | 'other';
  
  // Event details
  startDate: Date;
  endDate: Date;
  location: {
    address: string;
    city: string;
    coordinates?: { latitude: number; longitude: number };
  };
  
  // Registration
  maxAttendees?: number;
  currentAttendees: number;
  attendees: string[];
  rsvpStatus?: { [userId: string]: 'going' | 'maybe' | 'not_going' }; // RSVP status per user
  isPublic: boolean;
  
  // Media
  images?: string[];
  coverImage?: string;
  highlightInStories?: boolean;
  storyExpiresAt?: Date;
  
  // Status
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunityAnnouncement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'urgent';
  targetAudience: 'all' | 'new_users' | 'verified_users' | 'premium_users';
  
  // Display settings
  isPinned: boolean;
  showUntil: Date;
  priority: 'high' | 'medium' | 'low';
  
  // Engagement
  readBy: string[];
  acknowledgedBy: string[];
  
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
}

