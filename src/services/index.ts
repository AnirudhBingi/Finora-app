/**
 * Services Index
 * 
 * Central export point for all services.
 * Provides clean imports throughout the application.
 * 
 * @module services
 */

// ===== EXISTING SERVICES =====

// Core services
export { authService } from './authService';
export { default as dataSyncService } from './dataSyncService';

// Currency services
export { CurrencyService } from './CurrencyService';
export { enhancedCurrencyService, EnhancedCurrencyService } from './EnhancedCurrencyService';

// Real-time and sync services
export { RealtimeService } from './realtimeService';
export { backgroundSyncService } from './backgroundSyncService';
export { default as OfflineService } from './OfflineService';

// Community services
export { UnifiedCommunityService } from './UnifiedCommunityService';
export { ReliabilityScoreService } from './reliabilityScoreService';
export { EnhancedTrustMetricsService } from './EnhancedTrustMetricsService';

// Notification services
export { NotificationService } from './notificationService';

// AI services
export { AIFinancialCoach } from './AIFinancialCoach';
export { SafeAIService } from './SafeAIService';
export { EnhancedAIService } from './EnhancedAIService';

// ===== NEW SERVICES (P0 & P1 IMPLEMENTATIONS) =====

// Performance optimization
export { balanceCacheService } from './balanceCacheService';
export type { CacheStats } from './balanceCacheService';

// Reliability enhancements
export { 
  ReconnectionManager,
  createWebSocketReconnectionManager,
  createFirebaseReconnectionManager
} from './reconnectionManager';
export type { 
  ReconnectionConfig, 
  ReconnectionStatus, 
  ReconnectionState 
} from './reconnectionManager';

// Data safety
export { 
  conflictResolutionService,
  withConflictDetection
} from './conflictResolutionService';
export type { 
  Conflict, 
  ConflictResolution, 
  ConflictResolutionType 
} from './conflictResolutionService';

// API redundancy
export { multiProviderCurrencyService } from './multiProviderCurrencyService';
export type { ProviderStats } from './multiProviderCurrencyService';

// Settlement tracking
export { settlementHistoryService } from './settlementHistoryService';

// Exchange rate locking
export { lockedExchangeRateService } from './lockedExchangeRateService';
export type { LockedExchangeRate, ExpenseWithLockedRate } from './lockedExchangeRateService';

// ===== RE-EXPORTS FOR CONVENIENCE =====

// Types (commonly used together with services)
export type {
  SettlementHistory,
  SettlementSummary,
  SettlementAnalytics,
  SettlementReminder,
  SettlementPlan,
  PaymentMethod,
  SettlementStatus
} from '../types/settlement';

