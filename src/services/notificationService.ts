import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { db } from './firebase';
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

    // Get push token using project ID from env (printed at startup)
    const token = await Notifications.getExpoPushTokenAsync({
      projectId: process.env.EXPO_PUBLIC_VIBECODE_PROJECT_ID as string,
    });

    return token;
  }

  static async scheduleLocalNotification(notification: PushNotification) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: notification.title,
        body: notification.body,
        data: notification.data || {},
        sound: notification.sound !== false,
      },
      trigger: null, // Send immediately
    });
  }

  // Firestore persistence
  static async createNotificationDocument(userId: string, type: NotificationData['type'], title: string, body: string, data?: Record<string, any>) {
    try {
      const ref = collection(db, 'notifications');
      await addDoc(ref, {
        userId,
        type,
        title,
        body,
        data: data || {},
        isRead: false,
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      // Non-fatal for local-only pushes
      console.log('createNotificationDocument error:', e);
    }
  }

  static async sendMessageNotification(
    senderName: string,
    messagePreview: string,
    chatId: string,
    userId: string
  ) {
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
    const ref = collection(db, 'notifications');
    const q = query(ref, where('userId', '==', userId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, snap => {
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
    });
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
} 