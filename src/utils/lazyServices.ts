// Updated to use advancedFeaturesService facade (Phase 10)
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

type ReminderService = typeof import('./reminderService').default;
type FinancialInsightsServiceInstance = typeof import('../services/FinancialInsightsService').financialInsightsService;
type EnhancedCurrencyServiceInstance = typeof import('../services/EnhancedCurrencyService').enhancedCurrencyService;
type ReceiptAnalysisServiceInstance = typeof import('../services/ReceiptAnalysisService').receiptAnalysisService;
type NotificationServiceInstance = typeof import('../services/notifications/notificationService').notificationService;

export async function loadReminderService(): Promise<ReminderService> {
  const module = await import('./reminderService');
  return module.default;
}

export async function loadFinancialInsightsService(): Promise<FinancialInsightsServiceInstance> {
  const module = await import('../services/FinancialInsightsService');
  return module.financialInsightsService;
}

// Updated to use facade (Phase 10)
export async function loadEnhancedCurrencyService(): Promise<EnhancedCurrencyServiceInstance> {
  // Return facade wrapper that matches EnhancedCurrencyService interface
  return {
    convertCurrency: advancedFeaturesService.utilities.convertCurrency,
    getExchangeRate: advancedFeaturesService.utilities.getExchangeRate,
    calculateBalanceBreakdown: advancedFeaturesService.utilities.calculateBalanceBreakdown,
    // Add other methods as needed for backward compatibility
  } as EnhancedCurrencyServiceInstance;
}

// Updated to use facade (Phase 10)
// Updated to use facade (Phase 10)
export async function loadNotificationService(): Promise<NotificationServiceInstance> {
  // Return facade wrapper that matches NotificationService interface
  return {
    scheduleNotification: advancedFeaturesService.notifications.scheduleNotification,
    cancelNotification: advancedFeaturesService.notifications.cancelNotification,
    registerForPushNotifications: advancedFeaturesService.notifications.registerForPushNotifications,
    sendPushNotification: advancedFeaturesService.notifications.sendPushNotification,
    // Add other methods as needed for backward compatibility
  } as NotificationServiceInstance;
}

export type { Reminder, ReminderMode, ReminderType } from './reminderService';
export type {
  BudgetUsage,
  GoalProgress,
  FinancialOverview,
  CategorySpending,
  SpendingInsight,
} from '../services/FinancialInsightsService';
export type { BalanceBreakdown } from '../services/EnhancedCurrencyService';
export type {
  EnhancedAIResponse,
  EnhancedAIChatOptions,
  CoachingInsight,
  ConversationMessage,
} from '../services/AIService';
export type {
  ReceiptData,
  ReceiptItem,
  UniversalReceiptData,
  UniversalReceiptItem,
  AnalysisOptions,
  ReceiptRegion,
  SegmentationResult,
  ValidationIssue,
  ValidationResult,
} from '../services/ReceiptAnalysisService';
export type {
  NotificationData,
  PushNotification,
  NotificationChannel,
  NotificationSettings,
} from '../services/notifications/notificationService';

