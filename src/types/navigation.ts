import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
// ✅ FIXED: Removed circular dependency - import types directly instead of from index
// Expense and User are only used as type references, so we can define minimal types here
type Expense = { id: string; title: string; amount: number; currency: string; date: Date; createdBy: string; splitBetween: string[]; groupId?: string };
type User = { id: string; name: string; email: string };

// Root Stack Parameter List
export type RootStackParamList = {
  // Main navigation
  MainTabs: undefined;
  Billchop: undefined;
  Chores: { openAdd?: boolean };
  ChoreDetail: { choreId: string };
  PersonalFinance: { selectedMode?: 'local' | 'home'; initialType?: 'income' | 'expense'; initialTab?: 'overview' | 'budget' | 'goals' | 'transactions' } | undefined;
  Community: undefined;
  CommunitySearch: undefined;
  Settings: { openCurrencySection?: boolean } | undefined;
  UserGuide: undefined;
  
  // Feature screens
  ReceiptScan: undefined;
  BillchopCreate: { 
    editExpense?: Expense;
    prefillParticipants?: string[];
  };
  ExpenseTemplates: undefined;
  PersonalFinanceTemplates: undefined;
  ReminderTemplates: undefined;
  RideTemplates: undefined;
  ScheduledRides: undefined;
  ChoreTemplates: undefined;
  ChoreVerification: undefined;
  ChoreHistory: undefined;
  RecurringChores: undefined;
  RecurringExpenses: undefined;
  ChoreCreate: { 
    quickChore?: {
      title: string;
      category: string;
      difficulty: string;
      points: number;
    };
    prefillAssignee?: string;
    prefillAssigneeName?: string;
  } | undefined;
  SettleUp: { groupId?: string; friendId?: string; groupName?: string };
  SettlementHistory: undefined;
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
  FinancialHealth: undefined;
  CreateRide: { 
    selectedPassenger?: string;
    selectedPassengerName?: string;
    rideDescription?: string;
    editExpense?: Expense;
    template?: {
      description?: string;
      fromLocation?: string;
      toLocation?: string;
      costType?: 'fixed' | 'per_mile';
      fixedCost?: string;
      distance?: string;
      perMileRate?: string;
    };
  } | undefined;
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
  PrivacySettings: undefined;
  
  // Additional feature screens
  RideLogger: undefined;
  RideHistory: undefined; // Renamed from RideshareHistory for consistency
  RiderManager: undefined;
  RideDetails: { rideId: string };
  
  // ExpensesScreen Ecosystem - Detail Screens
  ExpenseDetail: { expenseId: string };
  GroupDetail: { groupId: string; initialTab?: 'overview' | 'expenses' | 'members' | 'tasks' };
  FriendDetail: { friendId: string; initialTab?: 'overview' | 'expenses' };
  
  // Community features
  MyPosts: undefined;
  MyListings: undefined;
  MySpace: { userId?: string; initialTab?: string };
  CommunityPreferences: undefined;
  
  // Community Detail Screens
  UnifiedCommunityDetail: { contentId: string; contentType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event' };
  SavedItems: undefined;
  ModerationQueue: undefined;
  DraftsList: { filterType?: 'post' | 'marketplace' | 'room' | 'roommate' | 'event' | 'billchop' | 'chore' } | undefined;
  
  // Auth & onboarding
  WelcomeOnboarding: { onComplete?: () => void } | undefined;
  UnifiedLogin: { onAuthSuccess?: () => void } | undefined;
  
  // Search and navigation
  Search: undefined;
  NotificationCenter: undefined;
  
  // Chat and messaging
  Chat: { 
    otherUserId: string; 
    chatId?: string;
    chatType?: 'direct' | 'group' | 'community';
    communityContext?: {
      listingId: string;
      listingType: 'marketplace' | 'room' | 'roommate' | 'event';
      listingTitle: string;
      listingPrice?: number;
      listingImage?: string;
    };
  };
  Inbox: undefined;
  CommunityFeed: undefined;
  
  // Additional screens used in Dashboard
  BudgetManager: { selectedMode: 'local' | 'home'; budgetId?: string; prefill?: any };
  GoalManager: { selectedMode: 'local' | 'home'; goalId?: string; prefill?: any };
  Reminders: undefined;
  HelpCenter: undefined;
  CommunityGuidelines: undefined;
  Dashboard: undefined;
  
  // AI and Currency features
  AIChat: undefined;
  FinancialCoach: undefined;
  CurrencySelection: undefined;
  
  // NEWLY WIRED SCREENS (Option B - Critical Features)
  EditChore: { choreId: string };
  OnboardingChecklist: undefined;
  TermsOfService: undefined;
  CommunityCreation: { 
    type?: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
    initialTab?: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
    editItemId?: string;
    context?: any;
  };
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
export type ChoreDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ChoreDetail'>;
export type PersonalScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'PersonalFinance'>;
export type EnhancedCommunityScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Community'>;
export type SettingsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Settings'>;
export type UserGuideScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'UserGuide'>;
export type AnalyticsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Analytics'>;
export type FinancialHealthScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'FinancialHealth'>;
export type CreateRideScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateRide'>;
export type CreateGroupScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateGroup'>;
export type ExpenseDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ExpenseDetail'>;
export type GroupDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'GroupDetail'>;
export type FriendDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'FriendDetail'>;
export type ReceiptScanScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ReceiptScan'>;
export type RideLoggerScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'RideLogger'>;
export type RideLogScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'RideLogger'>;
export type RideHistoryScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'RideHistory'>;
export type NotificationCenterScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'NotificationCenter'>;
export type SearchScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Search'>;
export type MySpaceScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MySpace'>;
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
// CreateListing screen removed - use MyListings instead
// export type CreateListingScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateListing'>;
export type ExpenseHistoryScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ExpenseHistory'>;

// Newly wired screen route props
export type EditChoreRouteProp = RouteProp<RootStackParamList, 'EditChore'>;
export type ChoreDetailRouteProp = RouteProp<RootStackParamList, 'ChoreDetail'>;
// CreateListing screen removed - use MyListings instead
// export type CreateListingRouteProp = RouteProp<RootStackParamList, 'CreateListing'>;

// Auth callback types
export type AuthSuccessCallback = (user: User) => void;

// Navigation function types
export type NavigateFunction = (screen: keyof RootStackParamList, params?: any) => void;
export type GoBackFunction = () => void;
