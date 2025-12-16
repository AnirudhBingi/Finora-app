// Updated to use advancedFeaturesService facade (Phase 10)
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

type ReminderService = typeof import('./reminderService').default;
type EnhancedCurrencyServiceModule = typeof import('../services/facade/advancedFeatures/internal/utilities/EnhancedCurrencyService');
type EnhancedCurrencyServiceInstance = EnhancedCurrencyServiceModule['enhancedCurrencyService'];
type NotificationPayload = {
  userId: string;
  type: string;
  data?: Record<string, unknown>;
};

type AchievementCallback = (achievements: unknown[]) => void;

type SendPushParams = Record<string, unknown>;

interface NotificationServiceInstance {
  initialize(): Promise<void>;
  setupNotificationChannels(): Promise<void>;
  scheduleNotification(payload: NotificationPayload): Promise<void>;
  cancelNotification(notificationId: string): Promise<void>;
  registerForPushNotifications(): Promise<string | null>;
  sendPushNotification(params: SendPushParams): Promise<void>;
  sendMessageNotification(
    senderName: string,
    messagePreview: string,
    chatId: string,
    recipientId: string
  ): Promise<void>;
  initializeUserAchievements(userId: string): Promise<void>;
  trackAchievement(userId: string, achievementId: string, progressIncrement?: number): Promise<void>;
  trackAction(userId: string, achievementId: string, progressIncrement?: number): Promise<void>;
  getAchievements(userId: string): Promise<unknown[]>;
  subscribeToAchievements(userId: string, callback: AchievementCallback): Promise<() => void>;
  getUserAchievements(userId: string): Promise<unknown[]>;
  updateBadgeCount(count: number): Promise<void>;
  clearBadge(): Promise<void>;
  sendSplitRequestNotification(
    userId: string,
    creatorName: string,
    expenseTitle: string,
    totalAmount: number,
    amountOwed: number,
    expenseId: string
  ): Promise<void>;
  sendBillPaidNotification(userId: string, title: string, amount: number): Promise<void>;
  sendBillReminderNotification(
    userId: string,
    title: string,
    amount: number,
    daysUntilDue: number,
    dueDate?: Date
  ): Promise<void>;
}

export async function loadReminderService(): Promise<ReminderService> {
  const module = await import('./reminderService');
  return module.default;
}

export async function loadEnhancedCurrencyService(): Promise<EnhancedCurrencyServiceInstance> {
  const module = (await import(
    '../services/facade/advancedFeatures/internal/utilities/EnhancedCurrencyService'
  )) as EnhancedCurrencyServiceModule;
  return module.enhancedCurrencyService;
}

// Updated to use facade (Phase 10)
export async function loadNotificationService(): Promise<NotificationServiceInstance> {
  // Return facade wrapper that matches NotificationService interface
  return {
    initialize: advancedFeaturesService.notifications.initialize,
    setupNotificationChannels: advancedFeaturesService.notifications.setupChannels,
    scheduleNotification: async (_payload: NotificationPayload) => {
      await advancedFeaturesService.notifications.scheduleNotification();
    },
    cancelNotification: async (_notificationId: string) => {
      await advancedFeaturesService.notifications.cancelNotification();
    },
    registerForPushNotifications: advancedFeaturesService.notifications.registerForPushNotifications,
    sendPushNotification: async (_params: SendPushParams) => {
      await advancedFeaturesService.notifications.sendPushNotification();
    },
    sendMessageNotification: async (senderName, messagePreview, chatId, recipientId) => {
      console.log('sendMessageNotification (offline stub)', {
        senderName,
        messagePreview,
        chatId,
        recipientId,
      });
      await advancedFeaturesService.notifications.sendPushNotification();
    },
    initializeUserAchievements: advancedFeaturesService.notifications.initializeUserAchievements,
    trackAchievement: advancedFeaturesService.notifications.trackAchievement,
    trackAction: advancedFeaturesService.notifications.trackAchievement,
    getAchievements: advancedFeaturesService.notifications.getAchievements,
    subscribeToAchievements: advancedFeaturesService.notifications.subscribeToAchievements,
    getUserAchievements: advancedFeaturesService.notifications.getUserAchievements,
    updateBadgeCount: advancedFeaturesService.notifications.updateBadgeCount,
    clearBadge: advancedFeaturesService.notifications.clearBadge,
    sendSplitRequestNotification: advancedFeaturesService.notifications.sendSplitRequestNotification,
    sendBillPaidNotification: advancedFeaturesService.notifications.sendBillPaidNotification,
    sendBillReminderNotification: advancedFeaturesService.notifications.sendBillReminderNotification,
  } as NotificationServiceInstance;
}

export type { Reminder, ReminderMode, ReminderType } from './reminderService';
export type {
  BudgetUsage,
  GoalProgress,
  FinancialOverview,
} from '../services/facade/advancedFeaturesService';
export type { CategorySpending, CoachingInsight } from '../types/service';
export type { SpendingInsight } from '../types/expense';
// TODO: Add BalanceBreakdown type export to facade
// export type { BalanceBreakdown } from '../services/facade/advancedFeaturesService';
export type {
  EnhancedAIResponse,
  EnhancedAIChatOptions,
  ConversationMessage,
} from '../services/facade/advancedFeaturesService';
export type {
  ReceiptData,
  ReceiptItem,
  UniversalReceiptData,
  UniversalReceiptItem,
  AnalysisOptions,
} from '../services/facade/advancedFeaturesService';
// TODO: Add notification types export to facade
// export type {
//   NotificationData,
//   PushNotification,
//   NotificationChannel,
//   NotificationSettings,
// } from '../services/facade/advancedFeaturesService';

