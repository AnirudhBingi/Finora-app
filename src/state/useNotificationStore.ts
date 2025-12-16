import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationOperations } from "../features/notifications/operations";

export interface Notification {
  id: string;
  title: string;
  /**
   * Optional short message/body. Some callers use `body` instead; both are
   * kept for backward compatibility.
   */
  message?: string;
  body?: string;
  /**
   * High-level notification type used for routing and filtering.
   * 
   * - Core domains: expense/chore/budget/settlement/reminder/goal/social
   * - Legacy/UX-focused: message/payment/community/listing/system
   */
  type:
    | 'expense'
    | 'chore'
    | 'budget'
    | 'settlement'
    | 'reminder'
    | 'goal'
    | 'social'
    | 'message'
    | 'payment'
    | 'community'
    | 'listing'
    | 'system';
  category: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  isRead: boolean;
  actionable?: boolean;
  /**
   * Structured payload for actions/navigation. Older callers may still use
   * `data`; keep both to avoid crashes.
   */
  actionData?: any;
  data?: any;
  userId: string;
}

export interface NotificationSettings {
  enabled: boolean;
  expenses: {
    newExpense: boolean;
    expenseUpdated: boolean;
    paymentReminder: boolean;
    weeklyReport: boolean;
    splitRequestReceived: boolean;  // When added to a new split
    itemAssigned: boolean;          // When items are assigned in item-based split
  };
  chores: {
    choreAssigned: boolean;
    choreCompleted: boolean;
    choreOverdue: boolean;
    pointsEarned: boolean;
  };
  budgets: {
    budgetExceeded: boolean;
    budgetWarning: boolean;
    monthlyReport: boolean;
  };
  social: {
    friendAdded: boolean;
    groupInvite: boolean;
    mentionInComment: boolean;
  };
  goals: {
    goalCompleted: boolean;
    milestoneReached: boolean;
    reminderToSave: boolean;
  };
  settlements: {
    paymentReceived: boolean;
    paymentRequest: boolean;
    settlementReminder: boolean;
    reminderSent: boolean;          // When someone sends you a reminder
    settlementConfirmed: boolean;   // When settlement is confirmed
  };
  templates: {
    templateSaved: boolean;         // When you save a new template
    templateSuggested: boolean;     // When system suggests a template
  };
  general: {
    sound: boolean;
    vibration: boolean;
    quietHours: {
      enabled: boolean;
      startTime: string;
      endTime: string;
    };
  };
  reminders: {
    defaultReminderHours: number;  // Default hours before due date (e.g., 24)
    defaultSnoozeHours: number;    // Default snooze duration (e.g., 24)
    autoRemind: boolean;            // Auto-remind if not paid
    maxReminders: number;           // Max reminders per payment (e.g., 3)
  };
}

interface NotificationState {
  notifications: Notification[];
  settings: NotificationSettings;
  
  // Notification actions
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt'>) => void;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: (userId: string) => void;
  deleteNotification: (notificationId: string) => void;
  clearAllNotifications: (userId: string) => void;
  
  // Settings actions
  updateSettings: (updates: Partial<NotificationSettings>) => void;
  updateCategorySettings: (category: keyof NotificationSettings, updates: any) => void;
  
  // Utility functions
  getUnreadCount: (userId: string) => number;
  getNotificationsByType: (userId: string, type: Notification['type']) => Notification[];
  shouldShowNotification: (type: Notification['type'], category: string) => boolean;
}

const defaultSettings: NotificationSettings = {
  enabled: true,
  expenses: {
    newExpense: true,
    expenseUpdated: true,
    paymentReminder: true,
    weeklyReport: false,
    splitRequestReceived: true,
    itemAssigned: true
  },
  chores: {
    choreAssigned: true,
    choreCompleted: true,
    choreOverdue: true,
    pointsEarned: true
  },
  budgets: {
    budgetExceeded: true,
    budgetWarning: true,
    monthlyReport: false
  },
  social: {
    friendAdded: true,
    groupInvite: true,
    mentionInComment: true
  },
  goals: {
    goalCompleted: true,
    milestoneReached: true,
    reminderToSave: false
  },
  settlements: {
    paymentReceived: true,
    paymentRequest: true,
    settlementReminder: true,
    reminderSent: true,
    settlementConfirmed: true
  },
  templates: {
    templateSaved: false,
    templateSuggested: true
  },
  general: {
    sound: true,
    vibration: true,
    quietHours: {
      enabled: false,
      startTime: '22:00',
      endTime: '08:00'
    }
  },
  reminders: {
    defaultReminderHours: 24,  // Remind 24 hours before due
    defaultSnoozeHours: 24,     // Snooze for 24 hours
    autoRemind: true,          // Auto-remind if not paid
    maxReminders: 3             // Max 3 reminders per payment
  }
};

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: [],
      settings: defaultSettings,
      
      addNotification: async (notificationData) => {
        // ✅ FIXED: Ensure userId is present before creating notification
        if (!notificationData.userId) {
          // Try to get userId from auth store if not provided
          try {
            const { getCurrentUserId } = await import('../utils/authUtils');
            const userId = getCurrentUserId();
            if (!userId) {
              console.warn('⚠️ Cannot create notification: userId is missing');
              return;
            }
            notificationData.userId = userId;
          } catch (error) {
            console.warn('⚠️ Cannot create notification: failed to get userId', error);
            return;
          }
        }

        const tempNotification = {
          ...notificationData,
          id: Date.now().toString(), // Temporary ID for optimistic update
          createdAt: new Date()
        };
        
        // Check if notifications should be shown based on settings
        if (!get().shouldShowNotification(notificationData.type, notificationData.category)) {
          return;
        }
        
        set((state) => ({ notifications: [tempNotification, ...state.notifications] }));
        
        try {
          // Create notification in Firebase and get the generated ID
          await notificationOperations.createNotification(tempNotification);
          
          // Note: Notifications typically don't need ID sync since they're not updated after creation
          // But we could update the ID if needed for consistency
        } catch (error) {
          set((state) => ({ notifications: state.notifications.filter(n => n.id !== tempNotification.id) }));
          console.error('Failed to add notification:', error);
        }
      },
      
      markAsRead: (notificationId) => set((state) => ({
        notifications: state.notifications.map(n => 
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      })),
      
      markAllAsRead: (userId) => set((state) => ({
        notifications: state.notifications.map(n => 
          n.userId === userId ? { ...n, isRead: true } : n
        )
      })),
      
      deleteNotification: async (notificationId) => {
        const prevNotifications = get().notifications;
        const target = prevNotifications.find(n => n.id === notificationId);
        set((state) => ({ notifications: state.notifications.filter(n => n.id !== notificationId) }));
        try {
          if (!target?.userId) {
            throw new Error("deleteNotification requires userId");
          }
          await notificationOperations.deleteNotification(notificationId, target.userId);
        } catch (error) {
          set({ notifications: prevNotifications });
          console.error('Failed to delete notification:', error);
        }
      },
      
      clearAllNotifications: async (userId) => {
        const prevNotifications = get().notifications;
        set((state) => ({ notifications: state.notifications.filter(n => n.userId !== userId) }));
        try {
          await notificationOperations.clearUserNotifications(userId);
        } catch (error) {
          set({ notifications: prevNotifications });
          console.error('Failed to clear notifications:', error);
        }
      },
      
      updateSettings: (updates) => set((state) => ({
        settings: { ...state.settings, ...updates }
      })),
      
      updateCategorySettings: (category, updates) => set((state) => ({
        settings: {
          ...state.settings,
          [category]: { ...((state.settings as any)[category] || {}), ...(updates as any) }
        }
      })),
      
      getUnreadCount: (userId) => {
        return get().notifications.filter(n => n.userId === userId && !n.isRead).length;
      },
      
      getNotificationsByType: (userId, type) => {
        return get().notifications.filter(n => n.userId === userId && n.type === type);
      },
      
      shouldShowNotification: (type, category) => {
        const settings = get().settings;
        if (!settings.enabled) return false;
        
        switch (type) {
          case 'expense':
            return settings.expenses[category as keyof typeof settings.expenses] ?? true;
          case 'chore':
            return settings.chores[category as keyof typeof settings.chores] ?? true;
          case 'budget':
            return settings.budgets[category as keyof typeof settings.budgets] ?? true;
          case 'social':
            return settings.social[category as keyof typeof settings.social] ?? true;
          case 'goal':
            return settings.goals[category as keyof typeof settings.goals] ?? true;
          case 'settlement':
            return settings.settlements[category as keyof typeof settings.settlements] ?? true;
          case 'reminder':
            // Reminders use a different settings structure (reminders object)
            // For now, check if reminders are enabled in general settings
            // Category-specific reminder settings can be added later if needed
            return settings.reminders?.autoRemind ?? true;
          default:
            return true;
        }
      }
    }),
    {
      name: 'notification-storage',
      storage: {
        getItem: async (name) => {
          const value = await AsyncStorage.getItem(name);
          return value ? JSON.parse(value) : null;
        },
        setItem: async (name, value) => {
          await AsyncStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: async (name) => {
          await AsyncStorage.removeItem(name);
        },
      },
    }
  )
);