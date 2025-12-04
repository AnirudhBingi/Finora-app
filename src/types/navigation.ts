import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { Expense, User } from './index';

// Root Stack Parameter List
export type RootStackParamList = {
  // Main navigation
  MainTabs: undefined;
  Billchop: undefined;
  Chores: { openAdd?: boolean };
  PersonalFinance: { selectedMode?: 'local' | 'home'; initialType?: 'income' | 'expense' } | undefined;
  Community: undefined;
  Settings: undefined;
  UserGuide: undefined;
  
  // Feature screens
  ReceiptScan: undefined;
  BillchopCreate: { editExpense?: Expense };
  ChoreCreate: { 
    quickChore?: {
      title: string;
      category: string;
      difficulty: string;
      points: number;
    };
  } | undefined;
  SettleUp: { groupId?: string; friendId?: string; groupName?: string };
  SettlementConfirmation: {
    friendId: string;
    friendName: string;
    amount: number;
    type: 'payment' | 'receipt';
    groupMembers?: Array<{
      memberId: string;
      memberName: string;
      amount: number;
      type: 'owes' | 'owed';
    }>;
  };
  Analytics: { selectedMode?: 'local' | 'home' } | undefined;
  SmartInsights: undefined;
  CreateRide: { selectedPassenger?: string; rideDescription?: string } | undefined;
  AddFriend: { addAsFavoriteRider?: boolean } | undefined;
  CreateGroup: { 
    returnTo?: string;
    onGroupCreated?: (groupId: string) => void;
  } | undefined;
  FriendRequests: undefined;
  
  // Settings & Account screens
  UserAccount: undefined;
  SecuritySettings: undefined;
  AccessibilitySettings: undefined;
  
  // Additional feature screens
  RideLogger: undefined;
  RideshareHistory: undefined;
  RiderManager: undefined;
  RideDetails: { rideId: string };
  
  // ExpensesScreen Ecosystem - Detail Screens
  ExpenseDetail: { expenseId: string };
  GroupDetail: { groupId: string; initialTab?: 'overview' | 'expenses' | 'members' | 'tasks' };
  FriendDetail: { friendId: string; initialTab?: 'overview' | 'expenses' };
  
  // Community features
  MyPosts: undefined;
  MyListings: undefined;
  UserProfile: { userId?: string; initialTab?: string };
  CommunityPreferences: undefined;
  
  // Community Detail Screens
  PostDetail: { postId: string };
  MarketplaceItemDetail: { itemId: string };
  RoomListingDetail: { roomId: string };
  RoommateSearchDetail: { searchId: string };
  EventDetail: { eventId: string };
  
  // Auth & onboarding
  WelcomeOnboarding: { onComplete?: () => void } | undefined;
  UnifiedLogin: { onAuthSuccess?: () => void } | undefined;
  
  // Search and navigation
  Search: undefined;
  NotificationCenter: undefined;
  
  // Chat and messaging
  Chat: { otherUserId: string; chatId?: string };
  CommunityFeed: undefined;
  ListingDetail: { itemType: 'room' | 'marketplace'; item: any };
  
  // Additional screens used in Dashboard
  BudgetManager: { selectedMode: 'local' | 'home'; budgetId?: string; prefill?: any };
  GoalManager: { selectedMode: 'local' | 'home'; goalId?: string; prefill?: any };
  BillReminders: undefined;
  HelpCenter: undefined;
  CommunityGuidelines: undefined;
  Dashboard: undefined;
  
  // AI and Currency features
  AIChat: undefined;
  CurrencySelection: undefined;
  
  // NEWLY WIRED SCREENS (Option B - Critical Features)
  EditChore: { choreId: string };
  OnboardingChecklist: undefined;
  TermsOfService: undefined;
  CreateListing: { type: 'marketplace' | 'room' };
  ExpenseHistory: undefined;
  Leaderboard: undefined;
};

// Navigation prop types for screens
export type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Route prop types for screens
export type RouteProps<T extends keyof RootStackParamList> = RouteProp<RootStackParamList, T>;

// Screen-specific navigation props
export type AddFriendScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'AddFriend'>;
export type FriendRequestsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'FriendRequests'>;
export type UserAccountScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'UserAccount'>;
export type DashboardScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;
export type BillchopCreateScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'BillchopCreate'>;
export type ChoresScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Chores'>;
export type PersonalScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'PersonalFinance'>;
export type EnhancedCommunityScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Community'>;
export type SettingsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Settings'>;
export type UserGuideScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'UserGuide'>;
export type AnalyticsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Analytics'>;
export type SmartInsightsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'SmartInsights'>;
export type CreateRideScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateRide'>;
export type CreateGroupScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateGroup'>;
export type ExpenseDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ExpenseDetail'>;
export type GroupDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'GroupDetail'>;
export type FriendDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'FriendDetail'>;
export type ReceiptScanScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ReceiptScan'>;
export type RideLoggerScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'RideLogger'>;
export type RideLogScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'RideLog'>;
export type RideshareHistoryScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'RideshareHistory'>;
export type NotificationCenterScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'NotificationCenter'>;
export type SearchScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Search'>;
export type UserProfileScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'UserProfile'>;
export type MyPostsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MyPosts'>;
export type MyListingsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MyListings'>;
export type SecuritySettingsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'SecuritySettings'>;
export type AccessibilitySettingsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'AccessibilitySettings'>;
export type WelcomeOnboardingScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'WelcomeOnboarding'>;
export type UnifiedLoginScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'UnifiedLogin'>;
export type AIChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'AIChat'>;
export type CurrencySelectionScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CurrencySelection'>;

// Newly wired screen navigation props
export type EditChoreScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'EditChore'>;
export type OnboardingChecklistScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'OnboardingChecklist'>;
export type TermsOfServiceScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'TermsOfService'>;
export type CreateListingScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateListing'>;
export type ExpenseHistoryScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ExpenseHistory'>;
export type BillRemindersScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'BillReminders'>;

// Newly wired screen route props
export type EditChoreRouteProp = RouteProp<RootStackParamList, 'EditChore'>;
export type CreateListingRouteProp = RouteProp<RootStackParamList, 'CreateListing'>;

// Auth callback types
export type AuthSuccessCallback = (user: User) => void;

// Navigation function types
export type NavigateFunction = (screen: keyof RootStackParamList, params?: any) => void;
export type GoBackFunction = () => void;
