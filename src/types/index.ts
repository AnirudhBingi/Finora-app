export interface User {
  id: string;
  name: string;
  email: string;
  profilePicture?: string;
  phoneNumber?: string;
  avatar?: string;
  isActive?: boolean;
  joinedAt?: Date;
  
  // Enhanced registration fields
  phone?: string;
  preferredCurrency?: string;
  location?: string; // Simple string for city/location
  useCase?: 'personal' | 'roommate' | 'group' | 'business';
  profileImage?: string | null;
  
  preferences?: {
    currency: string;
    language: string;
    notifications: {
      email: boolean;
      sms: boolean;
      push: boolean;
    };
    privacySettings?: {
      showInCommunity: boolean;
      showDependencyScore: boolean;
      showActivityLevel: boolean;
      showInCommunityDirectory?: boolean;
      allowSearchByEmailName?: boolean;
      profileVisibility: 'public' | 'friends' | 'private';
      expenseVisibility: 'public' | 'friends' | 'private';
    };
  };
  createdAt: Date;
  
  // Community-specific fields
  communityStats?: {
    totalExpenses: number;
    totalChores: number;
    totalPoints: number;
    dependencyScore: number; // 0.0 to 1.0
    reliabilityScore: number; // 0.0 to 1.0
    activityLevel: 'low' | 'medium' | 'high';
    lastActiveAt: Date;
    groupsJoined: number;
    friendsCount: number;
    averageResponseTime: number; // in hours
    completionRate: number; // 0.0 to 1.0
  };
  
  // Detailed location for community matching (separate from simple location)
  detailedLocation?: {
    city: string;
    country: string;
    coordinates?: { latitude: number; longitude: number };
    timezone: string;
  };
  
  // Verification status
  verificationStatus?: 'pending' | 'verified' | 'unverified';
  verificationMethod?: 'email' | 'phone' | 'social';
  isPremium?: boolean;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  fromUserName: string;
  fromUserEmail: string;
  toUserId: string;
  toUserName: string;
  toUserEmail: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  message?: string;
  createdAt: Date;
  respondedAt?: Date;
  
  // Enhanced fields for community
  context?: 'shared_accommodation' | 'travel' | 'work' | 'other';
  mutualFriends?: string[];
  commonGroups?: string[];
  suggestedBy?: 'system' | 'mutual_friend' | 'group_member';
}

export interface FriendshipStatus {
  userId: string;
  status: 'none' | 'pending_sent' | 'pending_received' | 'friends' | 'blocked';
  requestId?: string;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  members: string[]; // User IDs
  createdBy: string;
  createdAt: Date;
  isActive?: boolean;
  type?: 'apartment' | 'trip' | 'event' | 'other';
  currency?: string;
  settings?: {
    allowMemberExpenses: boolean;
    requireApproval: boolean;
    splitMethod: 'equal' | 'percentage' | 'amount';
    
    // ✅ NEW: Chore reward pool settings
    rewardPoolEnabled?: boolean;
    pointsToMoneyRate?: number; // e.g., 0.1 means 10 points = $1
    monthlyRewardBudget?: number;
    currentRewardPool?: number;
    lastRewardPoolRefill?: Date;
  };
}

export interface Expense {
  id: string;
  createdBy: string; // User ID who created the expense (for tracking/permissions)
  title: string;
  description?: string;
  amount: number;
  currency: string;
  category: string;
  paidBy: string; // User ID who paid
  splitBetween: string[]; // User IDs sharing the cost
  groupId?: string;
  date: Date;
  createdAt: Date;
  isDraft: boolean;
  receipt?: string; // Image URL
  // Split method properties
  splitMethod?: 'equal' | 'percentage' | 'custom';
  splitPercentages?: { [userId: string]: number };
  splitAmounts?: { [userId: string]: number };
  
  // Rideshare specific properties
  isRideShare?: boolean;
  rideDetails?: {
    type: 'fixed' | 'per_mile';
    distance: number;
    duration: number; // in minutes
    rate: number;
    startLocation?: { latitude: number; longitude: number };
    endLocation?: { latitude: number; longitude: number };
  };
  
  // ✅ NEW: Chore reward specific properties
  isChoreReward?: boolean;
  choreId?: string;
  chorePoints?: number;
  
  // Locked exchange rate (for multi-currency expenses)
  lockedExchangeRate?: {
    rate: number;
    from: string;
    to: string;
    lockedAt: Date;
    source: 'api' | 'fallback';
    provider?: string;
  };
  
  // Version tracking (for conflict resolution)
  version?: number;
  lastModifiedBy?: string;
  lastModifiedAt?: Date;
}

export interface Balance {
  userId: string;
  owes: { [userId: string]: number };
  owedBy: { [userId: string]: number };
}

export interface Transaction {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  currency: string;
  description: string;
  date: Date;
  type: 'settlement' | 'expense' | 'ride' | 'chore_reward';
}

export interface Chore {
  id: string;
  title: string;
  description?: string;
  category: string;
  assignedTo?: string; // User ID or comma-separated member IDs for group chores
  groupId: string;
  points: number;
  dueDate?: Date;
  completedAt?: Date;
  completedBy?: string;
  isRecurring: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
  rotationType?: 'fixed' | 'rotate' | 'random'; // For recurring chores
  priorityLevel?: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  createdBy: string;
  createdAt: Date;
  photo?: string; // Photo URL for task reference
  verificationType?: 'auto' | 'group_approval' | 'time_based';
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  verificationComments?: string;
  estimatedDuration?: number; // in minutes
  actualDuration?: number; // in minutes
  tags?: string[]; // For categorization and search
  calendarEventId?: string; // Calendar event ID for integration
  notificationId?: string; // Push notification ID
  
  // New fields for grab task system
  choreType: 'individual' | 'group' | 'grab'; // Individual, group assigned, or grab task
  grabStatus?: 'available' | 'claimed' | 'accepted' | 'rejected'; // For grab tasks
  claimedBy?: string; // User who claimed the grab task
  claimedAt?: Date; // When the task was claimed
  acceptedAt?: Date; // When the task was accepted
  rejectedAt?: Date; // When the task was rejected
  rejectionReason?: string; // Reason for rejection
  groupMembersNotified?: string[]; // Members who received grab notifications
  
  // Auto-rotation fields
  lastRotatedAt?: Date; // When the chore was last auto-rotated
  rotationReason?: string; // Reason for the last rotation
  autoRotationEnabled?: boolean; // Whether auto-rotation is enabled for this chore
  
  // Version tracking (for conflict resolution)
  version?: number;
  lastModifiedBy?: string;
  lastModifiedAt?: Date;
}

export interface ChoreLeaderboard {
  userId: string;
  totalPoints: number;
  completedChores: number;
  rank: number;
  // Separate tracking for different contexts
  individualPoints: number;
  groupPoints: number;
  grabTaskPoints: number;
  individualChores: number;
  groupChores: number;
  grabTasks: number;
}

export interface GrabTaskNotification {
  id: string;
  choreId: string;
  choreTitle: string;
  groupId: string;
  groupName: string;
  createdBy: string;
  createdByName: string;
  points: number;
  category: string;
  dueDate?: Date;
  notifiedUsers: string[]; // Users who received the notification
  createdAt: Date;
  expiresAt: Date; // When the grab task expires (e.g., 24 hours)
  status: 'active' | 'claimed' | 'expired';
}

export interface ChoreAcceptance {
  id: string;
  choreId: string;
  userId: string;
  userName: string;
  action: 'accept' | 'reject';
  reason?: string; // For rejections
  createdAt: Date;
}

// Removed duplicate ChoreLeaderboard interface

export interface RideShare {
  id: string;
  driverId: string;
  passengers: string[]; // Array of User IDs
  rideDescription: string;
  distance?: number;
  totalCost: number;
  costType: 'fixed' | 'per_mile';
  perMileRate?: number;
  date: Date;
  createdAt: Date;
  isSettled: boolean;
  costPerPerson: number;
}

export interface FavoriteRider {
  userId: string;
  rideCount: number;
  totalAmount: number;
  lastRideDate: Date;
  commonDestinations: string[];
}

export interface PersonalExpense {
  id: string;
  title: string;
  amount: number;
  currency: string;
  category: ExpenseCategory | IncomeCategory;
  type: 'expense' | 'income';
  date: Date;
  description?: string;
  isHomeCountry: boolean;
  userId: string;
  createdAt: Date;
  lockedExchangeRate?: number; // Exchange rate to USD at time of entry
  isRecurring?: boolean;
  recurringPattern?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number; // Every X days/weeks/months/years
    endDate?: Date;
    nextDueDate?: Date;
  };
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
  currency: string;
  period: 'daily' | 'weekly' | 'monthly';
  isHomeCountry: boolean;
  userId: string;
  createdAt: Date;
  alertThreshold: number; // percentage (e.g., 80 for 80%)
  isActive: boolean;
}

export interface FinancialGoal {
  id: string;
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  category: string;
  targetDate: Date;
  isHomeCountry?: boolean;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  isCompleted?: boolean;
  isActive: boolean;
  priority: 'low' | 'medium' | 'high';
  progress: number; // 0-100
  status: 'active' | 'completed' | 'paused' | 'cancelled';
}

export interface SpendingInsight {
  id: string;
  type: 'warning' | 'tip' | 'achievement' | 'trend';
  title: string;
  description: string;
  category?: string;
  amount?: number;
  percentage?: number;
  createdAt: Date;
  isRead: boolean;
  userId: string;
  isHomeCountry: boolean;
}

export interface Currency {
  code: string;
  symbol: string;
  name: string;
  exchangeRate: number; // Relative to USD
}

export interface AppSettings {
  primaryCurrency: string;
  homeCurrency: string;
  theme: 'light' | 'dark' | 'system';
  notifications: {
    expenses: boolean;
    chores: boolean;
    settlements: boolean;
  };
  language: string;
}

export interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  metadata?: {
    expenseId?: string;
    choreId?: string;
    actionPerformed?: string;
  };
}

export type ExpenseCategory = 
  | 'food' 
  | 'transportation' 
  | 'utilities' 
  | 'entertainment' 
  | 'shopping' 
  | 'healthcare' 
  | 'education' 
  | 'rent' 
  | 'groceries' 
  | 'subscriptions'
  | 'coffee'
  | 'gifts'
  | 'travel'
  | 'personal_care'
  | 'fitness'
  | 'other';

export type ChoreCategory = 
  | 'kitchen' 
  | 'bathroom' 
  | 'living_room' 
  | 'bedroom' 
  | 'general_cleaning' 
  | 'laundry' 
  | 'maintenance' 
  | 'outdoor' 
  | 'other';

export type IncomeCategory = 
  | 'salary'
  | 'freelance'
  | 'part_time'
  | 'family_support'
  | 'scholarship'
  | 'investment'
  | 'bonus'
  | 'refund'
  | 'side_hustle'
  | 'rental_income'
  | 'online_sales'
  | 'tutoring'
  | 'gig_work'
  | 'other';

// Community Types
export interface CommunityMember {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  profilePicture?: string;
  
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

export interface Friendship {
  id: string;
  user1Id: string;
  user2Id: string;
  status: 'active' | 'blocked' | 'pending';
  createdAt: Date;
  lastInteractionAt: Date;
  
  // Activity tracking
  sharedExpenses: number;
  sharedChores: number;
  totalTransactions: number;
  averageSettlementTime: number; // in hours
  trustScore: number; // 0.0 to 1.0
  
  // Communication preferences
  notificationPreferences?: {
    expenses: boolean;
    chores: boolean;
    settlements: boolean;
    community: boolean;
  };
}

// Enhanced Community Types for BillChop Community Space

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
  
  // Historical tracking
  history: Array<{
    date: Date;
    score: number;
    splitBillScore: number;
    choreScore: number;
    verificationScore: number;
  }>;
  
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
  category: 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'other';
  condition: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
  
  // Pricing
  price: number;
  currency: string;
  isNegotiable: boolean;
  
  // Photos
  photos: string[];
  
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
    category: 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'other';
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
  isPublic: boolean;
  
  // Media
  images?: string[];
  coverImage?: string;
  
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

// Export navigation types
export * from './navigation';

// Export settlement types
export * from './settlement';