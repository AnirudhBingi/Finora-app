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
  // Ride-specific notifications
  sendRideRequestNotification: async function(
    _passengerId: string,
    _driverName: string,
    _rideDescription: string,
    _fromLocation: string | undefined,
    _toLocation: string | undefined,
    _amount: number,
    _expenseId: string
  ) {
    // Use sendSplitRequestNotification for now, but with ride-specific message
    const locationInfo = _fromLocation && _toLocation 
      ? ` (${_fromLocation} → ${_toLocation})`
      : '';
    return notificationsService.sendSplitRequestNotification(
      _passengerId,
      _driverName,
      `🚗 Ride Request: ${_rideDescription}${locationInfo}`,
      _amount,
      _amount,
      _expenseId
    );
  },
  sendRideAcceptedNotification: async (
    _driverId: string,
    _passengerName: string,
    _rideDescription: string,
    _expenseId: string
  ) => {
    // Notify driver that passenger accepted the ride
    // Use sendSplitRequestNotification pattern but with acceptance message
    // For now, we'll use the notification store to create a proper notification
    try {
      const { useNotificationStore } = await import('../../../state/useNotificationStore');
      const notificationStore = useNotificationStore.getState();
      
      notificationStore.addNotification({
        title: '🚗 Ride Accepted',
        body: `${_passengerName} accepted your ride: ${_rideDescription}`,
        type: 'expense',
        category: 'ride_accepted',
        priority: 'medium',
        userId: _driverId,
        createdAt: new Date(),
        isRead: false,
        actionable: true,
        actionData: {
          type: 'ride_accepted',
          expenseId: _expenseId,
          passengerName: _passengerName,
          rideDescription: _rideDescription,
        },
        data: {
          expenseId: _expenseId,
          type: 'ride_accepted',
        },
      });
      
      console.log(`✅ Ride acceptance notification created for driver ${_driverId}`);
    } catch (error) {
      console.error('Failed to create ride acceptance notification:', error);
      // Fallback to console log
      console.log(`Ride accepted: ${_passengerName} accepted ride ${_rideDescription}`);
    }
  },
  sendRideCompletedNotification: async (
    _passengerId: string,
    _driverName: string,
    _rideDescription: string,
    _amount: number,
    _expenseId: string
  ) => {
    // Notify passenger that ride is completed
    console.log(`Ride completed: ${_rideDescription}, amount: ${_amount}`);
    // For now, this is handled by sendSplitRequestNotification in RideLoggerScreen
  },
  sendRidePaymentReceivedNotification: async (
    _driverId: string,
    _passengerName: string,
    _amount: number,
    _expenseId: string
  ) => {
    // Notify driver that payment was received
    console.log(`Payment received: ${_passengerName} paid $${_amount} for ride`);
  },
  subscribeToAchievements: async (_userId: string, listener: (achievements: string[]) => void) => {
    listener([]);
    return () => {};
  },
  getUserAchievements: async (userId: string) => achievementsStore.get(userId) ?? []
};

