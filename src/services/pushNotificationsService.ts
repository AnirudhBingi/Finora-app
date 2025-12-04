import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs, 
  addDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { firestore as db } from '../lib/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
// import * as Device from 'expo-device'; // Temporarily disabled due to installation issues
// import Constants from 'expo-constants'; // Temporarily disabled due to installation issues

// Mock Device implementation
const Device = {
  isDevice: true,
  deviceType: 'PHONE',
  osName: 'iOS',
  osVersion: '15.0',
  brand: 'Apple',
  modelName: 'iPhone',
  isPhysicalDevice: true,
};

// Mock Constants implementation
const Constants = {
  expoConfig: {
    extra: {
      eas: {
        projectId: 'mock-project-id',
      },
    },
  },
  manifest: {
    expo: {
      name: 'expense-tracker',
      slug: 'expense-tracker',
    },
  },
};

export interface NotificationChannel {
  id: string;
  name: string;
  description: string;
  importance: 'min' | 'low' | 'default' | 'high' | 'max';
  sound: boolean;
  vibration: boolean;
  lights: boolean;
  enabled: boolean;
}

export interface NotificationTemplate {
  id: string;
  name: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  category: 'expense' | 'budget' | 'goal' | 'settlement' | 'reminder' | 'social' | 'system';
  priority: 'min' | 'low' | 'default' | 'high' | 'max';
  sound?: string;
  vibration?: boolean;
  lights?: boolean;
  autoCancel: boolean;
  sticky: boolean;
}

export interface NotificationSettings {
  userId: string;
  enablePushNotifications: boolean;
  enableEmailNotifications: boolean;
  enableSmsNotifications: boolean;
  quietHours: {
    enabled: boolean;
    start: string; // HH:MM format
    end: string; // HH:MM format
  };
  channels: Record<string, boolean>;
  categories: Record<string, boolean>;
  frequency: 'immediate' | 'hourly' | 'daily' | 'weekly';
  batchNotifications: boolean;
  maxNotificationsPerDay: number;
}

export interface NotificationHistory {
  id: string;
  userId: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  category: string;
  priority: string;
  sentAt: Date;
  delivered: boolean;
  opened: boolean;
  clicked: boolean;
  errorMessage?: string;
}

export interface NotificationAnalytics {
  userId: string;
  totalSent: number;
  totalDelivered: number;
  totalOpened: number;
  totalClicked: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  averageDeliveryTime: number;
  lastNotificationSent: Date;
}

class PushNotificationsService {
  private readonly COLLECTION_NAME = 'notifications';
  private readonly TEMPLATES_COLLECTION = 'notification_templates';
  private readonly SETTINGS_COLLECTION = 'notification_settings';
  private readonly HISTORY_COLLECTION = 'notification_history';
  private readonly ANALYTICS_COLLECTION = 'notification_analytics';
  
  private expoPushToken: string | null = null;
  private notificationListener: any = null;
  private responseListener: any = null;

  constructor() {
    this.initializeNotifications();
  }

  // Initialize notifications
  private async initializeNotifications(): Promise<void> {
    try {
      // Configure notification behavior
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });

      // Register for push notifications
      await this.registerForPushNotifications();

      // Set up notification listeners
      this.setupNotificationListeners();
    } catch (error: any) {
      console.error('❌ Failed to initialize notifications:', error);
    }
  }

  // Register for push notifications
  async registerForPushNotifications(): Promise<string | null> {
    try {
      if (!Device.isDevice) {
        console.log('❌ Must use physical device for push notifications');
        return null;
      }

      // Skip push notifications in development mode (Expo Go)
      if (__DEV__) {
        console.log('📱 Running in development mode - using local notifications only');
        return null;
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('❌ Failed to get push token for push notification');
        return null;
      }

      // Get push token using Firebase project ID from env
        // Skip push notifications in development mode (Expo Go)
        console.log('📱 Running in development mode - using local notifications only');
        return null;
      this.expoPushToken = token;

      // Configure notification channels for Android
      if (Platform.OS === 'android') {
        await this.createNotificationChannels();
      }

      return token;
    } catch (error: any) {
      console.error('❌ Failed to register for push notifications:', error);
      return null;
    }
  }

  // Create notification channels (Android)
  private async createNotificationChannels(): Promise<void> {
    try {
      const channels: NotificationChannel[] = [
        {
          id: 'expense',
          name: 'Expense Notifications',
          description: 'Notifications for expense-related activities',
          importance: 'high',
          sound: true,
          vibration: true,
          lights: true,
          enabled: true
        },
        {
          id: 'budget',
          name: 'Budget Notifications',
          description: 'Notifications for budget alerts and updates',
          importance: 'default',
          sound: true,
          vibration: false,
          lights: true,
          enabled: true
        },
        {
          id: 'settlement',
          name: 'Settlement Notifications',
          description: 'Notifications for bill settlements and payments',
          importance: 'high',
          sound: true,
          vibration: true,
          lights: true,
          enabled: true
        },
        {
          id: 'social',
          name: 'Social Notifications',
          description: 'Notifications for community and social activities',
          importance: 'default',
          sound: false,
          vibration: false,
          lights: false,
          enabled: true
        },
        {
          id: 'system',
          name: 'System Notifications',
          description: 'System and security notifications',
          importance: 'max',
          sound: true,
          vibration: true,
          lights: true,
          enabled: true
        }
      ];

      for (const channel of channels) {
        await Notifications.setNotificationChannelAsync(channel.id, {
          name: channel.name,
          description: channel.description,
          importance: Notifications.AndroidImportance[channel.importance.toUpperCase() as keyof typeof Notifications.AndroidImportance],
          sound: channel.sound,
          vibrationPattern: channel.vibration ? [0, 250, 250, 250] : undefined,
          lightColor: channel.lights ? '#FF0000' : undefined,
        });
      }
    } catch (error: any) {
      console.error('❌ Failed to create notification channels:', error);
    }
  }

  // Set up notification listeners
  private setupNotificationListeners(): void {
    // Listener for notifications received while app is foregrounded
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('📱 Notification received:', notification);
      this.handleNotificationReceived(notification);
    });

    // Listener for when a user taps on or interacts with a notification
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('📱 Notification response:', response);
      this.handleNotificationResponse(response);
    });
  }

  // Handle notification received
  private async handleNotificationReceived(notification: Notifications.Notification): Promise<void> {
    try {
      // Update notification history
      await this.updateNotificationHistory(notification.request.identifier, {
        delivered: true,
        deliveredAt: new Date()
      });

      // Update analytics
      await this.updateNotificationAnalytics(notification.request.content.data?.userId, 'delivered');
    } catch (error: any) {
      console.error('❌ Failed to handle notification received:', error);
    }
  }

  // Handle notification response
  private async handleNotificationResponse(response: Notifications.NotificationResponse): Promise<void> {
    try {
      const notification = response.notification;
      
      // Update notification history
      await this.updateNotificationHistory(notification.request.identifier, {
        opened: true,
        clicked: true,
        openedAt: new Date()
      });

      // Update analytics
      await this.updateNotificationAnalytics(notification.request.content.data?.userId, 'opened');

      // Handle specific notification actions
      const data = notification.request.content.data;
      if (data?.action) {
        await this.handleNotificationAction(data.action, data);
      }
    } catch (error: any) {
      console.error('❌ Failed to handle notification response:', error);
    }
  }

  // Handle notification action
  private async handleNotificationAction(action: string, data: any): Promise<void> {
    try {
      switch (action) {
        case 'view_expense':
          // Navigate to expense details
          break;
        case 'settle_bill':
          // Navigate to settlement screen
          break;
        case 'view_budget':
          // Navigate to budget details
          break;
        case 'view_goal':
          // Navigate to goal details
          break;
        default:
          console.log('Unknown notification action:', action);
      }
    } catch (error: any) {
      console.error('❌ Failed to handle notification action:', error);
    }
  }

  // Send push notification
  async sendPushNotification(userId: string, templateId: string, data?: Record<string, any>): Promise<boolean> {
    try {
      if (!userId || !templateId) {
        return false;
      }

      // Get notification template
      const template = await this.getNotificationTemplate(templateId);
      if (!template) {
        return false;
      }

      // Check if user has notifications enabled
      const settings = await this.getNotificationSettings(userId);
      if (!settings?.enablePushNotifications) {
        return false;
      }

      // Check quiet hours
      if (this.isInQuietHours(settings)) {
        return false;
      }

      // Create notification
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: template.title,
          body: template.body,
          data: { ...template.data, ...data, userId, templateId },
          sound: template.sound ? 'default' : undefined,
        },
        trigger: null, // Send immediately
      });

      // Save to history
      await this.saveNotificationHistory({
        id: notificationId,
        userId,
        title: template.title,
        body: template.body,
        data: { ...template.data, ...data },
        category: template.category,
        priority: template.priority,
        sentAt: new Date(),
        delivered: false,
        opened: false,
        clicked: false
      });

      // Update analytics
      await this.updateNotificationAnalytics(userId, 'sent');

      return true;
    } catch (error: any) {
      console.error('❌ Failed to send push notification:', error);
      return false;
    }
  }

  // Send scheduled notification
  async sendScheduledNotification(userId: string, templateId: string, triggerDate: Date, data?: Record<string, any>): Promise<boolean> {
    try {
      if (!userId || !templateId || !triggerDate) {
        return false;
      }

      const template = await this.getNotificationTemplate(templateId);
      if (!template) {
        return false;
      }

      const settings = await this.getNotificationSettings(userId);
      if (!settings?.enablePushNotifications) {
        return false;
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: template.title,
          body: template.body,
          data: { ...template.data, ...data, userId, templateId },
          sound: template.sound ? 'default' : undefined,
        },
        trigger: triggerDate,
      });

      await this.saveNotificationHistory({
        id: notificationId,
        userId,
        title: template.title,
        body: template.body,
        data: { ...template.data, ...data },
        category: template.category,
        priority: template.priority,
        sentAt: new Date(),
        delivered: false,
        opened: false,
        clicked: false
      });

      return true;
    } catch (error: any) {
      console.error('❌ Failed to send scheduled notification:', error);
      return false;
    }
  }

  // Send batch notifications
  async sendBatchNotifications(userId: string, notifications: Array<{ templateId: string; data?: Record<string, any> }>): Promise<{ success: number; failed: number }> {
    try {
      if (!userId || !notifications.length) {
        return { success: 0, failed: 0 };
      }

      let success = 0;
      let failed = 0;

      for (const notification of notifications) {
        const result = await this.sendPushNotification(userId, notification.templateId, notification.data);
        if (result) {
          success++;
        } else {
          failed++;
        }
      }

      return { success, failed };
    } catch (error: any) {
      console.error('❌ Failed to send batch notifications:', error);
      return { success: 0, failed: notifications.length };
    }
  }

  // Get notification templates
  async getNotificationTemplates(category?: string): Promise<NotificationTemplate[]> {
    try {
      const templatesRef = collection(db, this.TEMPLATES_COLLECTION);
      let q = query(templatesRef);

      if (category) {
        q = query(q, where('category', '==', category));
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as NotificationTemplate[];
    } catch (error: any) {
      console.error('❌ Failed to get notification templates:', error);
      return [];
    }
  }

  // Get notification template
  async getNotificationTemplate(templateId: string): Promise<NotificationTemplate | null> {
    try {
      if (!templateId) {
        return null;
      }

      const templateRef = doc(db, this.TEMPLATES_COLLECTION, templateId);
      const templateDoc = await getDoc(templateRef);

      if (templateDoc.exists()) {
        return { id: templateDoc.id, ...templateDoc.data() } as NotificationTemplate;
      }

      return null;
    } catch (error: any) {
      console.error('❌ Failed to get notification template:', error);
      return null;
    }
  }

  // Get notification settings
  async getNotificationSettings(userId: string): Promise<NotificationSettings | null> {
    try {
      if (!userId) {
        return null;
      }

      const settingsRef = doc(db, this.SETTINGS_COLLECTION, userId);
      const settingsDoc = await getDoc(settingsRef);

      if (settingsDoc.exists()) {
        return settingsDoc.data() as NotificationSettings;
      }

      // Return default settings
      return {
        userId,
        enablePushNotifications: true,
        enableEmailNotifications: false,
        enableSmsNotifications: false,
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00'
        },
        channels: {
          expense: true,
          budget: true,
          settlement: true,
          social: true,
          system: true
        },
        categories: {
          expense: true,
          budget: true,
          goal: true,
          settlement: true,
          reminder: true,
          social: true,
          system: true
        },
        frequency: 'immediate',
        batchNotifications: false,
        maxNotificationsPerDay: 50
      };
    } catch (error: any) {
      console.error('❌ Failed to get notification settings:', error);
      return null;
    }
  }

  // Update notification settings
  async updateNotificationSettings(userId: string, settings: Partial<NotificationSettings>): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      const settingsRef = doc(db, this.SETTINGS_COLLECTION, userId);
      await setDoc(settingsRef, {
        userId,
        ...settings
      }, { merge: true });

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update notification settings:', error);
      return false;
    }
  }

  // Get notification history
  async getNotificationHistory(userId: string, limit: number = 50): Promise<NotificationHistory[]> {
    try {
      if (!userId) {
        return [];
      }

      const historyRef = collection(db, this.HISTORY_COLLECTION);
      const q = query(
        historyRef,
        where('userId', '==', userId),
        orderBy('sentAt', 'desc'),
        limit(limit)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        sentAt: doc.data().sentAt?.toDate() || new Date()
      })) as NotificationHistory[];
    } catch (error: any) {
      console.error('❌ Failed to get notification history:', error);
      return [];
    }
  }

  // Get notification analytics
  async getNotificationAnalytics(userId: string): Promise<NotificationAnalytics | null> {
    try {
      if (!userId) {
        return null;
      }

      const analyticsRef = doc(db, this.ANALYTICS_COLLECTION, userId);
      const analyticsDoc = await getDoc(analyticsRef);

      if (analyticsDoc.exists()) {
        return {
          ...analyticsDoc.data(),
          lastNotificationSent: analyticsDoc.data().lastNotificationSent?.toDate() || new Date()
        } as NotificationAnalytics;
      }

      return null;
    } catch (error: any) {
      console.error('❌ Failed to get notification analytics:', error);
      return null;
    }
  }

  // Cancel notification
  async cancelNotification(notificationId: string): Promise<boolean> {
    try {
      if (!notificationId) {
        return false;
      }

      await Notifications.cancelScheduledNotificationAsync(notificationId);
      return true;
    } catch (error: any) {
      console.error('❌ Failed to cancel notification:', error);
      return false;
    }
  }

  // Cancel all notifications
  async cancelAllNotifications(): Promise<boolean> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      return true;
    } catch (error: any) {
      console.error('❌ Failed to cancel all notifications:', error);
      return false;
    }
  }

  // Get badge count
  async getBadgeCount(): Promise<number> {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch (error: any) {
      console.error('❌ Failed to get badge count:', error);
      return 0;
    }
  }

  // Set badge count
  async setBadgeCount(count: number): Promise<boolean> {
    try {
      await Notifications.setBadgeCountAsync(count);
      return true;
    } catch (error: any) {
      console.error('❌ Failed to set badge count:', error);
      return false;
    }
  }

  // Check if in quiet hours
  private isInQuietHours(settings: NotificationSettings): boolean {
    if (!settings.quietHours.enabled) {
      return false;
    }

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const startTime = this.parseTime(settings.quietHours.start);
    const endTime = this.parseTime(settings.quietHours.end);

    if (startTime <= endTime) {
      return currentTime >= startTime && currentTime <= endTime;
    } else {
      return currentTime >= startTime || currentTime <= endTime;
    }
  }

  // Parse time string (HH:MM) to minutes
  private parseTime(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  }

  // Save notification history
  private async saveNotificationHistory(history: Omit<NotificationHistory, 'id'>): Promise<void> {
    try {
      const historyRef = collection(db, this.HISTORY_COLLECTION);
      await addDoc(historyRef, {
        ...history,
        createdAt: serverTimestamp()
      });
    } catch (error: any) {
      console.error('❌ Failed to save notification history:', error);
    }
  }

  // Update notification history
  private async updateNotificationHistory(notificationId: string, updates: Partial<NotificationHistory>): Promise<void> {
    try {
      const historyRef = collection(db, this.HISTORY_COLLECTION);
      const q = query(historyRef, where('id', '==', notificationId));
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const docRef = snapshot.docs[0].ref;
        await updateDoc(docRef, {
          ...updates,
          updatedAt: serverTimestamp()
        });
      }
    } catch (error: any) {
      console.error('❌ Failed to update notification history:', error);
    }
  }

  // Update notification analytics
  private async updateNotificationAnalytics(userId: string, event: 'sent' | 'delivered' | 'opened' | 'clicked'): Promise<void> {
    try {
      if (!userId) {
        return;
      }

      const analyticsRef = doc(db, this.ANALYTICS_COLLECTION, userId);
      const analyticsDoc = await getDoc(analyticsRef);

      let analytics: NotificationAnalytics;

      if (analyticsDoc.exists()) {
        analytics = analyticsDoc.data() as NotificationAnalytics;
      } else {
        analytics = {
          userId,
          totalSent: 0,
          totalDelivered: 0,
          totalOpened: 0,
          totalClicked: 0,
          deliveryRate: 0,
          openRate: 0,
          clickRate: 0,
          averageDeliveryTime: 0,
          lastNotificationSent: new Date()
        };
      }

      switch (event) {
        case 'sent':
          analytics.totalSent++;
          analytics.lastNotificationSent = new Date();
          break;
        case 'delivered':
          analytics.totalDelivered++;
          break;
        case 'opened':
          analytics.totalOpened++;
          break;
        case 'clicked':
          analytics.totalClicked++;
          break;
      }

      // Calculate rates
      analytics.deliveryRate = analytics.totalSent > 0 ? (analytics.totalDelivered / analytics.totalSent) * 100 : 0;
      analytics.openRate = analytics.totalDelivered > 0 ? (analytics.totalOpened / analytics.totalDelivered) * 100 : 0;
      analytics.clickRate = analytics.totalOpened > 0 ? (analytics.totalClicked / analytics.totalOpened) * 100 : 0;

      await setDoc(analyticsRef, analytics);
    } catch (error: any) {
      console.error('❌ Failed to update notification analytics:', error);
    }
  }

  // Cleanup
  destroy(): void {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
    }
    
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
    }
  }
}

export const pushNotificationsService = new PushNotificationsService();
