import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { firestore as db } from '../lib/firebase';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  getDocs,
  onSnapshot,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';

export interface NotificationData {
  id: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  type: 'message' | 'listing' | 'community' | 'payment' | 'system';
  userId: string;
  isRead: boolean;
  createdAt: Date;
}

export interface PushNotification {
  title: string;
  body: string;
  data?: Record<string, any>;
  sound?: boolean;
  priority?: 'default' | 'normal' | 'high';
}

export class NotificationService {
  static async initialize() {
    // Configure notification behavior
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });

    // Request permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return;
    }

    // For Expo Go, push notifications are limited
    // We'll skip push token generation in Expo Go and use local notifications instead
    if (__DEV__) {
      console.log('📱 Running in development mode - using local notifications only');
      return null;
    }
    
    // Note: Push token generation requires Firebase config but uses Firebase Cloud Messaging
    // which is handled separately. We don't directly use the projectId here.
    
      try {
        // Skip push notifications in development mode (Expo Go)
        console.log('📱 Running in development mode - using local notifications only');
        return null;
      } catch (error: any) {
      // Handle specific projectId error gracefully
      if (error.message && error.message.includes('projectId')) {
        console.log('📱 Push notifications require proper projectId configuration');
        console.log('💡 Using local notifications instead');
      } else {
        console.warn('⚠️ Push notifications not available - using local notifications only');
        console.log('💡 To enable push notifications, use a development build instead of Expo Go');
      }
      return null;
    }
  }

  static async scheduleLocalNotification(notification: PushNotification) {
    try {
      // Enhanced input validation
      if (!notification || typeof notification !== 'object') {
        return;
      }

      if (!notification.title || typeof notification.title !== 'string') {
        return;
      }

      if (!notification.body || typeof notification.body !== 'string') {
        return;
      }

      // Validate data
      const validatedData = notification.data && typeof notification.data === 'object' 
        ? notification.data 
        : {};

      await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: validatedData,
          sound: notification.sound !== false,
        },
        trigger: null, // Send immediately
      });
    } catch (error) {
      // Silent error handling for notifications to avoid disrupting user experience
    }
  }

  // Firestore persistence
  static async createNotificationDocument(userId: string, type: NotificationData['type'], title: string, body: string, data?: Record<string, any>) {
    try {
      // Enhanced input validation
      if (!userId || typeof userId !== 'string') {
        return;
      }

      if (!type || typeof type !== 'string') {
        return;
      }

      if (!title || typeof title !== 'string') {
        return;
      }

      if (!body || typeof body !== 'string') {
        return;
      }

      // Validate data
      const validatedData = data && typeof data === 'object' ? data : {};

      const ref = collection(db, 'notifications');
      await addDoc(ref, {
        userId,
        type,
        title,
        body,
        data: validatedData,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      // Non-fatal for local-only pushes
    }
  }

  static async sendMessageNotification(
    senderName: string,
    messagePreview: string,
    chatId: string,
    userId: string
  ) {
    try {
      // Enhanced input validation
      if (!senderName || typeof senderName !== 'string') {
        return;
      }

      if (!messagePreview || typeof messagePreview !== 'string') {
        return;
      }

      if (!chatId || typeof chatId !== 'string') {
        return;
      }

      if (!userId || typeof userId !== 'string') {
        return;
      }

      const notification: PushNotification = {
        title: `New message from ${senderName}`,
        body: messagePreview,
        data: {
          type: 'message',
          chatId,
          senderId: userId,
        },
        sound: true,
        priority: 'high',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'message', notification.title, notification.body, notification.data);
    } catch (error) {
      // Silent error handling for notifications
    }
  }

  static async sendListingNotification(
    listingTitle: string,
    action: 'created' | 'updated' | 'sold',
    listingId: string,
    userId: string
  ) {
    const actionText = action === 'created' ? 'posted' : action === 'updated' ? 'updated' : 'sold';
    
    const notification: PushNotification = {
      title: `Listing ${actionText}`,
      body: `${listingTitle} has been ${actionText}`,
      data: {
        type: 'listing',
        listingId,
        action,
        userId,
      },
      sound: true,
    };

    await this.scheduleLocalNotification(notification);
    await this.createNotificationDocument(userId, 'listing', notification.title, notification.body, notification.data);
  }

  static async sendPaymentNotification(
    amount: number,
    action: 'received' | 'sent' | 'refunded',
    transactionId: string,
    userId: string
  ) {
    try {
      // Enhanced input validation
      if (typeof amount !== 'number' || isNaN(amount) || amount < 0) {
        return;
      }

      if (!action || !['received', 'sent', 'refunded'].includes(action)) {
        return;
      }

      if (!transactionId || typeof transactionId !== 'string') {
        return;
      }

      if (!userId || typeof userId !== 'string') {
        return;
      }

      const actionText = action === 'received' ? 'received' : action === 'sent' ? 'sent' : 'refunded';
      
      const notification: PushNotification = {
        title: `Payment ${actionText}`,
        body: `$${amount.toFixed(2)} has been ${actionText}`,
        data: {
          type: 'payment',
          transactionId,
          action,
          userId,
        },
        sound: true,
        priority: 'high',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'payment', notification.title, notification.body, notification.data);
    } catch (error) {
      // Silent error handling for notifications
    }
  }

  static async sendCommunityNotification(
    title: string,
    body: string,
    type: 'badge' | 'friend_request' | 'reliability_update',
    userId: string
  ) {
    const notification: PushNotification = {
      title,
      body,
      data: {
        type: 'community',
        communityType: type,
        userId,
      },
      sound: true,
    };

    await this.scheduleLocalNotification(notification);
    await this.createNotificationDocument(userId, 'community', notification.title, notification.body, notification.data);
  }

  static async sendBadgeNotification(badgeName: string, userId: string) {
    await this.sendCommunityNotification(
      'New Badge Earned!',
      `Congratulations! You've earned the "${badgeName}" badge.`,
      'badge',
      userId
    );
  }

  static async sendFriendRequestNotification(senderName: string, userId: string) {
    await this.sendCommunityNotification(
      'New Friend Request',
      `${senderName} sent you a friend request.`,
      'friend_request',
      userId
    );
  }

  static async sendReliabilityUpdateNotification(newScore: number, userId: string) {
    await this.sendCommunityNotification(
      'Reliability Score Updated',
      `Your reliability score is now ${newScore}. Keep up the great work!`,
      'reliability_update',
      userId
    );
  }

  static async getNotificationHistory(userId: string): Promise<NotificationData[]> {
    try {
      const ref = collection(db, 'notifications');
      const q = query(ref, where('userId', '==', userId), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => {
        const data: any = d.data();
        return {
          id: d.id,
          title: data.title,
          body: data.body,
          data: data.data || {},
          type: data.type,
          userId: data.userId,
          isRead: !!data.isRead,
          createdAt: data.createdAt?.toDate?.() || new Date(),
        } as NotificationData;
      });
    } catch (e) {
      console.error('getNotificationHistory error:', e);
      return [];
    }
  }

  static async markAsRead(notificationId: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
    } catch (e) {
      console.error('markAsRead error:', e);
    }
  }

  static async markAllAsRead(userId: string): Promise<void> {
    try {
      const ref = collection(db, 'notifications');
      const q = query(ref, where('userId', '==', userId), where('isRead', '==', false));
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      snap.docs.forEach(d => batch.update(d.ref, { isRead: true }));
      await batch.commit();
    } catch (e) {
      console.error('markAllAsRead error:', e);
    }
  }

  static async deleteNotification(notificationId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'notifications', notificationId));
    } catch (e) {
      console.error('deleteNotification error:', e);
    }
  }

  static async getUnreadCount(userId: string): Promise<number> {
    const ref = collection(db, 'notifications');
    const q = query(ref, where('userId', '==', userId), where('isRead', '==', false));
    const snap = await getDocs(q);
    return snap.size;
  }

  static subscribeToUserNotifications(userId: string, cb: (items: NotificationData[]) => void) {
    try {
      const ref = collection(db, 'notifications');
      const q = query(ref, where('userId', '==', userId), orderBy('createdAt', 'desc'));
      return onSnapshot(q, 
        (snap) => {
          try {
            const items = snap.docs.map(d => {
              const data: any = d.data();
              return {
                id: d.id,
                title: data.title,
                body: data.body,
                data: data.data || {},
                type: data.type,
                userId: data.userId,
                isRead: !!data.isRead,
                createdAt: data.createdAt?.toDate?.() || new Date(),
              } as NotificationData;
            });
            cb(items);
          } catch (error) {
            console.error('❌ Error processing notification snapshot:', error);
            cb([]);
          }
        },
        (error) => {
          console.error('❌ Error in notification subscription:', error);
          cb([]);
        }
      );
    } catch (error) {
      console.error('❌ Failed to set up notification subscription:', error);
      return () => {};
    }
  }

  static async setupNotificationChannels() {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });

      await Notifications.setNotificationChannelAsync('messages', {
        name: 'Messages',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });

      await Notifications.setNotificationChannelAsync('payments', {
        name: 'Payments',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }
  }

  // Enhanced Notification Methods

  // Send expense notification
  static async sendExpenseNotification(
    expenseTitle: string,
    amount: number,
    action: 'created' | 'updated' | 'settled',
    userId: string,
    splitWith?: string[]
  ) {
    try {
      if (!expenseTitle || typeof expenseTitle !== 'string') return;
      if (typeof amount !== 'number' || isNaN(amount) || amount < 0) return;
      if (!action || !['created', 'updated', 'settled'].includes(action)) return;
      if (!userId || typeof userId !== 'string') return;

      const actionText = action === 'created' ? 'created' : action === 'updated' ? 'updated' : 'settled';
      const splitText = splitWith && splitWith.length > 1 ? ` split with ${splitWith.length - 1} others` : '';
      
      const notification: PushNotification = {
        title: `Expense ${actionText}`,
        body: `${expenseTitle} ($${amount.toFixed(2)})${splitText}`,
        data: {
          type: 'expense',
          expenseTitle,
          amount,
          action,
          userId,
          splitWith: splitWith || []
        },
        sound: true,
        priority: 'high',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      // Silent error handling
    }
  }

  // Send chore notification
  static async sendChoreNotification(
    choreTitle: string,
    action: 'assigned' | 'completed' | 'overdue',
    userId: string,
    points?: number
  ) {
    try {
      if (!choreTitle || typeof choreTitle !== 'string') return;
      if (!action || !['assigned', 'completed', 'overdue'].includes(action)) return;
      if (!userId || typeof userId !== 'string') return;

      const actionText = action === 'assigned' ? 'assigned' : action === 'completed' ? 'completed' : 'overdue';
      const pointsText = points && action === 'completed' ? ` (+${points} points)` : '';
      
      const notification: PushNotification = {
        title: `Chore ${actionText}`,
        body: `${choreTitle}${pointsText}`,
        data: {
          type: 'chore',
          choreTitle,
          action,
          userId,
          points: points || 0
        },
        sound: true,
        priority: action === 'overdue' ? 'high' : 'normal',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      // Silent error handling
    }
  }

  // Send budget notification
  static async sendBudgetNotification(
    budgetName: string,
    action: 'exceeded' | 'warning' | 'achieved',
    userId: string,
    amount?: number,
    limit?: number
  ) {
    try {
      if (!budgetName || typeof budgetName !== 'string') return;
      if (!action || !['exceeded', 'warning', 'achieved'].includes(action)) return;
      if (!userId || typeof userId !== 'string') return;

      let body = budgetName;
      if (amount !== undefined && limit !== undefined) {
        const percentage = Math.round((amount / limit) * 100);
        body += ` (${percentage}% of $${limit.toFixed(2)} limit)`;
      }
      
      const notification: PushNotification = {
        title: `Budget ${action}`,
        body,
        data: {
          type: 'budget',
          budgetName,
          action,
          userId,
          amount: amount || 0,
          limit: limit || 0
        },
        sound: true,
        priority: action === 'exceeded' ? 'high' : 'normal',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      // Silent error handling
    }
  }

  // Send goal notification
  static async sendGoalNotification(
    goalTitle: string,
    action: 'completed' | 'milestone' | 'reminder',
    userId: string,
    progress?: number,
    target?: number
  ) {
    try {
      if (!goalTitle || typeof goalTitle !== 'string') return;
      if (!action || !['completed', 'milestone', 'reminder'].includes(action)) return;
      if (!userId || typeof userId !== 'string') return;

      let body = goalTitle;
      if (progress !== undefined && target !== undefined) {
        const percentage = Math.round((progress / target) * 100);
        body += ` (${percentage}% complete)`;
      }
      
      const notification: PushNotification = {
        title: `Goal ${action}`,
        body,
        data: {
          type: 'goal',
          goalTitle,
          action,
          userId,
          progress: progress || 0,
          target: target || 0
        },
        sound: true,
        priority: action === 'completed' ? 'high' : 'normal',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      // Silent error handling
    }
  }

  // Send settlement notification
  static async sendSettlementNotification(
    amount: number,
    action: 'request' | 'received' | 'sent',
    userId: string,
    fromUser?: string,
    toUser?: string
  ) {
    try {
      if (typeof amount !== 'number' || isNaN(amount) || amount < 0) return;
      if (!action || !['request', 'received', 'sent'].includes(action)) return;
      if (!userId || typeof userId !== 'string') return;

      let body = `$${amount.toFixed(2)}`;
      if (action === 'request' && fromUser) {
        body = `Request from ${fromUser}: ${body}`;
      } else if (action === 'received' && fromUser) {
        body = `Received from ${fromUser}: ${body}`;
      } else if (action === 'sent' && toUser) {
        body = `Sent to ${toUser}: ${body}`;
      }
      
      const notification: PushNotification = {
        title: `Settlement ${action}`,
        body,
        data: {
          type: 'settlement',
          amount,
          action,
          userId,
          fromUser: fromUser || '',
          toUser: toUser || ''
        },
        sound: true,
        priority: 'high',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      // Silent error handling
    }
  }

  // Send reminder notification
  static async sendReminderNotification(
    reminderTitle: string,
    reminderType: 'expense' | 'chore' | 'budget' | 'goal',
    userId: string,
    dueDate?: Date
  ) {
    try {
      if (!reminderTitle || typeof reminderTitle !== 'string') return;
      if (!reminderType || !['expense', 'chore', 'budget', 'goal'].includes(reminderType)) return;
      if (!userId || typeof userId !== 'string') return;

      let body = reminderTitle;
      if (dueDate) {
        const now = new Date();
        const diffHours = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60));
        if (diffHours > 0) {
          body += ` (due in ${diffHours} hours)`;
        } else {
          body += ' (overdue)';
        }
      }
      
      const notification: PushNotification = {
        title: `Reminder: ${reminderType}`,
        body,
        data: {
          type: 'reminder',
          reminderTitle,
          reminderType,
          userId,
          dueDate: dueDate?.toISOString() || ''
        },
        sound: true,
        priority: 'normal',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      // Silent error handling
    }
  }

  // Batch notification operations
  static async batchMarkAsRead(notificationIds: string[]): Promise<void> {
    try {
      if (!Array.isArray(notificationIds) || notificationIds.length === 0) return;

      const batch = writeBatch(db);
      notificationIds.forEach(id => {
        if (id && typeof id === 'string') {
          const docRef = doc(db, 'notifications', id);
          batch.update(docRef, { isRead: true });
        }
      });
      
      await batch.commit();
    } catch (error) {
      // Silent error handling
    }
  }

  // ===== SPLIT-SPECIFIC NOTIFICATION METHODS =====
  
  /**
   * Send split request notification
   * When someone adds you to a new split expense
   */
  static async sendSplitRequestNotification(
    userId: string,
    creatorName: string,
    expenseTitle: string,
    amount: number,
    yourShare: number,
    expenseId: string
  ) {
    try {
      if (!userId || !creatorName || !expenseTitle) return;
      
      const notification: PushNotification = {
        title: '💰 New Split Request',
        body: `${creatorName} added you to "${expenseTitle}" ($${amount.toFixed(2)}). Your share: $${yourShare.toFixed(2)}`,
        data: {
          type: 'split_request',
          expenseId,
          creatorName,
          expenseTitle,
          amount,
          yourShare,
          userId,
        },
        sound: true,
        priority: 'high',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      console.error('Failed to send split request notification:', error);
    }
  }

  /**
   * Send item assignment notification
   * When items are assigned to you in item-based split
   */
  static async sendItemAssignedNotification(
    userId: string,
    itemNames: string[],
    totalCost: number,
    expenseTitle: string,
    expenseId: string
  ) {
    try {
      if (!userId || !itemNames || itemNames.length === 0) return;
      
      const itemsList = itemNames.slice(0, 2).join(', ') + (itemNames.length > 2 ? `, +${itemNames.length - 2} more` : '');
      
      const notification: PushNotification = {
        title: '🧾 Items Assigned to You',
        body: `${expenseTitle}: ${itemsList} ($${totalCost.toFixed(2)})`,
        data: {
          type: 'item_assigned',
          expenseId,
          items: itemNames,
          totalCost,
          userId,
        },
        sound: true,
        priority: 'normal',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      console.error('Failed to send item assigned notification:', error);
    }
  }

  /**
   * Send template saved notification
   * When user saves a new split template
   */
  static async sendTemplateSavedNotification(
    userId: string,
    templateName: string
  ) {
    try {
      if (!userId || !templateName) return;
      
      const notification: PushNotification = {
        title: '✨ Template Saved',
        body: `"${templateName}" is now available as a quick template for future splits!`,
        data: {
          type: 'template_saved',
          templateName,
          userId,
        },
        sound: false,
        priority: 'normal',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'system', notification.title, notification.body, notification.data);
    } catch (error) {
      console.error('Failed to send template saved notification:', error);
    }
  }

  /**
   * Send settlement confirmed notification
   * When a settlement is successfully recorded
   */
  static async sendSettlementConfirmedNotification(
    userId: string,
    amount: number,
    otherPersonName: string,
    type: 'paid' | 'received'
  ) {
    try {
      if (!userId || !otherPersonName) return;
      
      const notification: PushNotification = {
        title: type === 'paid' ? '✅ Payment Confirmed' : '✅ Payment Received',
        body: `$${amount.toFixed(2)} ${type === 'paid' ? `to ${otherPersonName}` : `from ${otherPersonName}`}`,
        data: {
          type: 'settlement_confirmed',
          amount,
          otherPersonName,
          settlementType: type,
          userId,
        },
        sound: true,
        priority: 'high',
      };

      await this.scheduleLocalNotification(notification);
      await this.createNotificationDocument(userId, 'payment', notification.title, notification.body, notification.data);
    } catch (error) {
      console.error('Failed to send settlement confirmed notification:', error);
    }
  }

  // Get notification statistics
  static async getNotificationStats(userId: string): Promise<any> {
    try {
      if (!userId || typeof userId !== 'string') {
        return {
          total: 0,
          unread: 0,
          byType: {},
          recentCount: 0
        };
      }

      const notifications = await this.getNotificationHistory(userId);
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const stats = {
        total: notifications.length,
        unread: notifications.filter(n => !n.isRead).length,
        byType: {} as Record<string, number>,
        recentCount: notifications.filter(n => n.createdAt >= oneWeekAgo).length
      };

      // Count by type
      notifications.forEach(notification => {
        stats.byType[notification.type] = (stats.byType[notification.type] || 0) + 1;
      });

      return stats;
    } catch (error) {
      return {
        total: 0,
        unread: 0,
        byType: {},
        recentCount: 0
      };
    }
  }

  /**
   * Send bill reminder notification
   */
  static async sendBillReminderNotification(
    userId: string,
    billTitle: string,
    amount: number,
    daysUntilDue: number,
    dueDate: Date
  ): Promise<void> {
    try {
      const notification = {
        userId,
        type: 'bill_reminder',
        title: `💰 Bill Reminder: ${billTitle}`,
        message: `$${amount.toFixed(2)} due in ${daysUntilDue} day${daysUntilDue > 1 ? 's' : ''}`,
        data: {
          billTitle,
          amount,
          daysUntilDue,
          dueDate: dueDate.toISOString(),
        },
        priority: daysUntilDue <= 1 ? 'high' : 'medium',
        createdAt: new Date(),
        isRead: false,
      };

      await this.createNotification(notification);
      console.log('✅ Bill reminder notification sent');
    } catch (error) {
      console.error('❌ Failed to send bill reminder notification:', error);
    }
  }

  /**
   * Send bill paid confirmation notification
   */
  static async sendBillPaidNotification(
    userId: string,
    billTitle: string,
    amount: number
  ): Promise<void> {
    try {
      const notification = {
        userId,
        type: 'bill_paid',
        title: `✅ Bill Paid: ${billTitle}`,
        message: `Successfully paid $${amount.toFixed(2)}`,
        data: {
          billTitle,
          amount,
        },
        priority: 'low',
        createdAt: new Date(),
        isRead: false,
      };

      await this.createNotification(notification);
      console.log('✅ Bill paid notification sent');
    } catch (error) {
      console.error('❌ Failed to send bill paid notification:', error);
    }
  }

  /**
   * Send chore assignment notification
   */
  static async sendChoreAssignmentNotification(
    userId: string,
    choreTitle: string,
    category: string,
    reason: string
  ): Promise<void> {
    try {
      const notification = {
        userId,
        type: 'chore_assignment',
        title: `🧹 New Chore: ${choreTitle}`,
        message: `You've been assigned a ${category} chore. ${reason}`,
        data: {
          choreTitle,
          category,
          reason,
        },
        priority: 'medium',
        createdAt: new Date(),
        isRead: false,
      };

      await this.createNotification(notification);
      console.log('✅ Chore assignment notification sent');
    } catch (error) {
      console.error('❌ Failed to send chore assignment notification:', error);
    }
  }
} 