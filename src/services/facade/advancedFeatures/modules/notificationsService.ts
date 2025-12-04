/**
 * Notifications Service Module
 * Handles push notifications, achievements, and notification scheduling
 */

import { asyncVoid } from '../utils';

const achievementsStore = new Map<string, string[]>();

export const notificationsService = {
  initialize: asyncVoid,
  setupChannels: asyncVoid,
  registerForPushNotifications: async () => null,
  scheduleNotification: asyncVoid,
  cancelNotification: asyncVoid,
  sendPushNotification: asyncVoid,
  initializeUserAchievements: async (userId: string) => {
    if (!achievementsStore.has(userId)) achievementsStore.set(userId, []);
  },
  trackAchievement: async (userId: string, achievementId: string, _value?: number) => {
    const list = achievementsStore.get(userId) ?? [];
    if (!list.includes(achievementId)) list.push(achievementId);
    achievementsStore.set(userId, list);
  },
  getAchievements: async () => [],
  updateBadgeCount: asyncVoid,
  clearBadge: asyncVoid,
  sendSplitRequestNotification: async (
    _userId: string,
    _creatorName: string,
    _expenseTitle: string,
    _totalAmount: number,
    _amountOwed: number,
    _expenseId: string
  ) => {},
  sendBillPaidNotification: async (_userId: string, _title: string, _amount: number) => {},
  sendBillReminderNotification: async (
    _userId: string,
    _title: string,
    _amount: number,
    _daysUntilDue: number,
    _dueDate?: Date
  ) => {},
  subscribeToAchievements: async (_userId: string, listener: (achievements: string[]) => void) => {
    listener([]);
    return () => {};
  },
  getUserAchievements: async (userId: string) => achievementsStore.get(userId) ?? []
};

