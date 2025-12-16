/**
 * Push Notifications Service
 * 
 * Handles push notification registration, permissions, and token management.
 * Integrates with Firebase Cloud Messaging (FCM) via Expo Notifications.
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuth } from '../lib/firebase';
import { getFirestore } from '../lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { getCurrentUserId } from '../utils/authUtils';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface PushNotificationToken {
  token: string;
  deviceId: string;
  platform: 'ios' | 'android' | 'web';
  registeredAt: Date;
  lastUsedAt: Date;
}

class PushNotificationService {
  private token: string | null = null;
  private isRegistered = false;
  private cachedDeviceId: string | null = null;

  /**
   * Get device ID with fallback for Expo Go
   */
  private async getDeviceId(): Promise<string> {
    // Try to use expo-device's getDeviceIdAsync if available
    if (Device.getDeviceIdAsync && typeof Device.getDeviceIdAsync === 'function') {
      try {
        return await Device.getDeviceIdAsync();
      } catch (error) {
        console.warn('Failed to get device ID from expo-device:', error);
      }
    }

    // Fallback: Use cached device ID or generate one
    if (this.cachedDeviceId) {
      return this.cachedDeviceId;
    }

    // Try to get from AsyncStorage
    try {
      const storedId = await AsyncStorage.getItem('deviceId');
      if (storedId) {
        this.cachedDeviceId = storedId;
        return storedId;
      }
    } catch (error) {
      console.warn('Failed to get device ID from storage:', error);
    }

    // Generate a new device ID and store it
    const newDeviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.cachedDeviceId = newDeviceId;
    
    try {
      await AsyncStorage.setItem('deviceId', newDeviceId);
    } catch (error) {
      console.warn('Failed to store device ID:', error);
    }

    return newDeviceId;
  }

  /**
   * Request notification permissions
   */
  async requestPermissions(): Promise<boolean> {
    if (!Device.isDevice) {
      console.warn('Push notifications only work on physical devices');
      return false;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Failed to get push notification permissions');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  }

  /**
   * Register for push notifications and save token to Firebase
   */
  async registerForPushNotifications(): Promise<string | null> {
    if (this.isRegistered && this.token) {
      return this.token;
    }

    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      return null;
    }

    try {
      // Get Expo push token
      // Note: EXPO_PUBLIC_PROJECT_ID should be set in app.config.js or .env
      const projectId = process.env.EXPO_PUBLIC_PROJECT_ID || 
                       (require('../../app.config.js').expo?.extra?.eas?.projectId);
      const tokenData = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined
      );

      this.token = tokenData.data;
      this.isRegistered = true;

      // Save token to Firebase
      const userId = getCurrentUserId();
      if (userId && this.token) {
        await this.saveTokenToFirebase(userId, this.token);
      }

      // Configure Android channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      return this.token;
    } catch (error) {
      console.error('Error registering for push notifications:', error);
      return null;
    }
  }

  /**
   * Save push token to Firebase
   */
  private async saveTokenToFirebase(userId: string, token: string): Promise<void> {
    try {
      const db = getFirestore();
      const deviceId = await this.getDeviceId();
      const platform = Platform.OS as 'ios' | 'android' | 'web';

      const tokenData: PushNotificationToken = {
        token,
        deviceId,
        platform,
        registeredAt: new Date(),
        lastUsedAt: new Date(),
      };

      const tokenRef = doc(db, 'users', userId, 'pushTokens', deviceId);
      await setDoc(tokenRef, tokenData, { merge: true });
    } catch (error) {
      console.error('Error saving push token to Firebase:', error);
    }
  }

  /**
   * Get stored push token
   */
  async getStoredToken(userId: string): Promise<string | null> {
    try {
      const db = getFirestore();
      const deviceId = await this.getDeviceId();
      const tokenRef = doc(db, 'users', userId, 'pushTokens', deviceId);
      const tokenSnap = await getDoc(tokenRef);

      if (tokenSnap.exists()) {
        const data = tokenSnap.data() as PushNotificationToken;
        return data.token;
      }

      return null;
    } catch (error) {
      console.error('Error getting stored push token:', error);
      return null;
    }
  }

  /**
   * Unregister from push notifications
   */
  async unregister(): Promise<void> {
    try {
      const userId = getCurrentUserId();
      if (userId) {
        const db = getFirestore();
        const deviceId = await this.getDeviceId();
        const tokenRef = doc(db, 'users', userId, 'pushTokens', deviceId);
        await setDoc(tokenRef, { token: null }, { merge: true });
      }

      this.token = null;
      this.isRegistered = false;
    } catch (error) {
      console.error('Error unregistering push notifications:', error);
    }
  }

  /**
   * Get current token
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * Check if registered
   */
  isRegisteredForPush(): boolean {
    return this.isRegistered;
  }

  /**
   * Set up notification listeners
   */
  setupNotificationListeners(
    onNotificationReceived?: (notification: Notifications.Notification) => void,
    onNotificationTapped?: (response: Notifications.NotificationResponse) => void
  ): () => void {
    // Listener for notifications received while app is foregrounded
    const receivedListener = Notifications.addNotificationReceivedListener((notification) => {
      onNotificationReceived?.(notification);
    });

    // Listener for user tapping on notification
    const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
      onNotificationTapped?.(response);
    });

    // Return cleanup function
    return () => {
      Notifications.removeNotificationSubscription(receivedListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  }

  /**
   * Schedule a local notification (for testing or reminders)
   */
  async scheduleLocalNotification(
    title: string,
    body: string,
    data?: any,
    trigger?: Notifications.NotificationTriggerInput
  ): Promise<string> {
    try {
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: true,
        },
        trigger: trigger || null, // null = immediate
      });

      return identifier;
    } catch (error) {
      console.error('Error scheduling local notification:', error);
      throw error;
    }
  }

  /**
   * Cancel a scheduled notification
   */
  async cancelNotification(identifier: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  }

  /**
   * Cancel all scheduled notifications
   */
  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error canceling all notifications:', error);
    }
  }

  /**
   * Get badge count
   */
  async getBadgeCount(): Promise<number> {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch (error) {
      console.error('Error getting badge count:', error);
      return 0;
    }
  }

  /**
   * Set badge count
   */
  async setBadgeCount(count: number): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.error('Error setting badge count:', error);
    }
  }
}

export const pushNotificationService = new PushNotificationService();

