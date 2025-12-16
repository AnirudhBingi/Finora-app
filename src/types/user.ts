/**
 * User-related type definitions
 * 
 * @module types/user
 */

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
  homeCurrency?: string;
  location?: string; // Simple string for city/location
  useCase?: 'personal' | 'roommate' | 'group' | 'business';
  profileImage?: string | null;
  
  preferences?: {
    currency?: string;
    homeCurrency?: string;
    language?: string;
    bio?: string;
    blockedUsers?: string[];
    notifications?: {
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
      // Profile display settings
      showLocation?: boolean;
      showPhone?: boolean;
      showEmail?: boolean;
      allowVibeTagsFromFriends?: boolean;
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

