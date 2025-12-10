/**
 * ✅ PHASE 3: Types split into domain-specific files to prevent heap exhaustion
 * 
 * This file now re-exports types from domain-specific files instead of defining them all here.
 * This prevents Metro from loading 1145 lines when importing a single type.
 * 
 * ✅ USE DIRECT IMPORTS (recommended):
 * ```typescript
 * // ✅ CORRECT - Direct import from domain file
 * import type { User, FriendRequest } from '@/types/user';
 * import type { Expense, Budget, FinancialGoal } from '@/types/expense';
 * import type { Chore, ChoreCategory } from '@/types/chore';
 * 
 * // ⚠️ ACCEPTABLE - Import from index (still works, but loads more)
 * import type { User, Expense } from '@/types';
 * ```
 * 
 * @module types
 * @version 4.0.0 - Memory Optimized (Split Architecture)
 */

// User-related types
export type {
  User,
  FriendRequest,
  FriendshipStatus,
  Friendship
} from './user';

// Expense-related types
export type {
  Expense,
  Balance,
  PersonalExpense,
  Budget,
  FinancialGoal,
  SpendingInsight,
  ExpenseCategory,
  IncomeCategory
} from './expense';

// Chore-related types
export type {
  Chore,
  ChoreLeaderboard,
  GrabTaskNotification,
  ChoreAcceptance,
  ChoreCategory
} from './chore';

// Service-related types
export type {
  ServiceResponse,
  ServiceError,
  AIChatContext,
  AIChatMessage,
  AIChatResponse,
  SpendingPatternAnalysis,
  CategorySpending,
  SpendingTrend,
  CoachingInsight,
  FinancialCoachingInsights,
  BillSplitCalculation,
  ErrorLogContext,
  ShareContent,
  SocialShareData,
  BalanceBreakdown,
  FraudDetectionParams,
  TransactionData,
  FraudDetectionResult,
  ValidationRule,
  FieldValidationResult,
  ValidationResult,
  CacheEntry,
  CacheStats
} from './service';

// Transaction-related types
export type {
  Transaction
} from './transaction';

// Group-related types
export type {
  Group
} from './group';

// Ride-related types
export type {
  RideShare,
  FavoriteRider
} from './ride';

// Analytics types
export type {
  UnusualSpending,
  Anomaly, // Alias for backward compatibility
  SpendingHabit,
  SpendingPattern, // Alias for backward compatibility
  UnifiedHealthScore,
  Forecast,
  Scenario,
  BillchopAnalytics,
  CashFlowNode,
  CashFlowLink,
  SankeyCashFlowData,
  PatternInsight,
  HealthScoreComponent
} from './analytics';

// Common types
export type {
  Currency,
  AppSettings,
  ChatMessage
} from './common';

// Community-related types
export type {
  CommunityMember,
  DependencyScore,
  CommunityInsight,
  ReliabilityScore,
  CommunityBadge,
  VibeTag,
  RoomListing,
  RoommateSearch,
  MarketplaceItem,
  MarketplaceTransaction,
  CommunityLeaderboard,
  CommunityReport,
  OnboardingChecklist,
  PeerMentor,
  QuickHelpChat,
  CommunityPost,
  FeedComment,
  FeedItem,
  CommunityEvent,
  CommunityAnnouncement
} from './community';

// Navigation types (already in separate file)
export type { RootStackParamList, NavigationProp } from './navigation';

// Settlement types (already in separate file)
export type {
  PaymentMethod,
  SettlementStatus,
  SettlementHistory,
  SettlementSummary,
  SettlementAnalytics,
  SettlementReminder,
  SettlementPlan
} from './settlement';

// ✅ FIXED: Removed barrel exports to prevent circular dependencies and module explosion
// Use direct imports instead:
// import type { RootStackParamList } from './types/navigation';
// import type { PaymentMethod, SettlementStatus } from './types/settlement';
