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
  serverTimestamp,
  enableNetwork,
  disableNetwork,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';
import { firestore as db } from '../lib/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

export interface SyncItem {
  id: string;
  userId: string;
  type: 'expense' | 'budget' | 'goal' | 'group' | 'friend' | 'community_post' | 'marketplace_item' | 'room_listing';
  data: any;
  action: 'create' | 'update' | 'delete';
  timestamp: Date;
  synced: boolean;
  retryCount: number;
  lastError?: string;
}

export interface SyncQueue {
  userId: string;
  items: SyncItem[];
  lastSync: Date;
  isOnline: boolean;
  autoSync: boolean;
  syncInterval: number; // in minutes
}

export interface SyncSettings {
  userId: string;
  enableAutoSync: boolean;
  syncInterval: number; // in minutes
  syncOnWifiOnly: boolean;
  syncOnCharging: boolean;
  maxRetryAttempts: number;
  enableOfflineMode: boolean;
  cacheExpiration: number; // in hours
}

export interface SyncAnalytics {
  userId: string;
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  averageSyncTime: number;
  lastSyncTime: Date;
  dataTransferred: number; // in bytes
  offlineTime: number; // in minutes
}

export interface OfflineCache {
  userId: string;
  data: Record<string, any>;
  timestamp: Date;
  expiresAt: Date;
}

class BackgroundSyncService {
  private readonly SYNC_QUEUE_KEY = 'sync_queue';
  private readonly OFFLINE_CACHE_KEY = 'offline_cache';
  private readonly SYNC_SETTINGS_KEY = 'sync_settings';
  private readonly SYNC_ANALYTICS_KEY = 'sync_analytics';
  
  private syncQueue: SyncQueue | null = null;
  private syncSettings: SyncSettings | null = null;
  private isOnline: boolean = true;
  private syncInterval: NodeJS.Timeout | null = null;
  private networkListener: any = null;

  constructor() {
    this.initializeNetworkListener();
  }

  // Initialize network listener
  private initializeNetworkListener(): void {
    this.networkListener = NetInfo.addEventListener(state => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? false;
      
      if (wasOnline !== this.isOnline) {
        this.handleNetworkChange();
      }
    });
  }

  // Handle network state changes
  private async handleNetworkChange(): Promise<void> {
    if (this.isOnline) {
      await this.performSync();
    } else {
      this.enableOfflineMode();
    }
  }

  // Enable offline mode
  private async enableOfflineMode(): Promise<void> {
    try {
      await disableNetwork(db);
      console.log('📱 Offline mode enabled');
    } catch (error: any) {
      console.error('❌ Failed to enable offline mode:', error);
    }
  }

  // Disable offline mode
  private async disableOfflineMode(): Promise<void> {
    try {
      await enableNetwork(db);
      console.log('📱 Online mode enabled');
    } catch (error: any) {
      console.error('❌ Failed to disable offline mode:', error);
    }
  }

  // Initialize sync service
  async initializeSync(userId: string): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      // Load sync settings
      await this.loadSyncSettings(userId);
      
      // Load sync queue
      await this.loadSyncQueue(userId);
      
      // Start auto sync if enabled
      if (this.syncSettings?.enableAutoSync) {
        this.startAutoSync();
      }

      return true;
    } catch (error: any) {
      console.error('❌ Failed to initialize sync:', error);
      return false;
    }
  }

  // Add item to sync queue
  async addToSyncQueue(userId: string, type: string, data: any, action: 'create' | 'update' | 'delete'): Promise<boolean> {
    try {
      if (!userId || !type || !data) {
        return false;
      }

      const syncItem: SyncItem = {
        id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type: type as any,
        data,
        action,
        timestamp: new Date(),
        synced: false,
        retryCount: 0
      };

      if (!this.syncQueue) {
        this.syncQueue = {
          userId,
          items: [],
          lastSync: new Date(),
          isOnline: this.isOnline,
          autoSync: true,
          syncInterval: 5
        };
      }

      this.syncQueue.items.push(syncItem);
      await this.saveSyncQueue();

      // Try to sync immediately if online
      if (this.isOnline) {
        await this.performSync();
      }

      return true;
    } catch (error: any) {
      console.error('❌ Failed to add to sync queue:', error);
      return false;
    }
  }

  // Perform sync
  async performSync(): Promise<{ success: boolean; syncedCount: number; errorCount: number }> {
    try {
      if (!this.syncQueue || this.syncQueue.items.length === 0) {
        return { success: true, syncedCount: 0, errorCount: 0 };
      }

      let syncedCount = 0;
      let errorCount = 0;

      // Disable offline mode for sync
      await this.disableOfflineMode();

      const batch = writeBatch(db);
      const itemsToRemove: string[] = [];

      for (const item of this.syncQueue.items) {
        try {
          await this.syncItem(item);
          syncedCount++;
          itemsToRemove.push(item.id);
        } catch (error: any) {
          console.error(`❌ Failed to sync item ${item.id}:`, error);
          item.retryCount++;
          item.lastError = error.message;
          errorCount++;

          // Remove item if max retries reached
          if (item.retryCount >= (this.syncSettings?.maxRetryAttempts || 3)) {
            itemsToRemove.push(item.id);
          }
        }
      }

      // Remove synced items
      this.syncQueue.items = this.syncQueue.items.filter(item => !itemsToRemove.includes(item.id));
      this.syncQueue.lastSync = new Date();
      await this.saveSyncQueue();

      // Update analytics
      await this.updateSyncAnalytics(syncedCount, errorCount);

      return { success: true, syncedCount, errorCount };
    } catch (error: any) {
      console.error('❌ Failed to perform sync:', error);
      return { success: false, syncedCount: 0, errorCount: 0 };
    }
  }

  // Sync individual item
  private async syncItem(item: SyncItem): Promise<void> {
    try {
      const collectionName = this.getCollectionName(item.type);
      const docRef = doc(db, collectionName, item.data.id || item.id);

      switch (item.action) {
        case 'create':
          await setDoc(docRef, {
            ...item.data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          break;
        case 'update':
          await updateDoc(docRef, {
            ...item.data,
            updatedAt: serverTimestamp()
          });
          break;
        case 'delete':
          await deleteDoc(docRef);
          break;
      }

      item.synced = true;
    } catch (error: any) {
      throw error;
    }
  }

  // Get collection name for item type
  private getCollectionName(type: string): string {
    const collectionMap: Record<string, string> = {
      'expense': 'expenses',
      'budget': 'budgets',
      'goal': 'goals',
      'group': 'groups',
      'friend': 'friends',
      'community_post': 'community_posts',
      'marketplace_item': 'marketplace_items',
      'room_listing': 'room_listings'
    };

    return collectionMap[type] || 'unknown';
  }

  // Cache data for offline access
  async cacheData(userId: string, key: string, data: any, expirationHours: number = 24): Promise<boolean> {
    try {
      if (!userId || !key || !data) {
        return false;
      }

      const cache: OfflineCache = {
        userId,
        data: { [key]: data },
        timestamp: new Date(),
        expiresAt: new Date(Date.now() + expirationHours * 60 * 60 * 1000)
      };

      const cacheKey = `${this.OFFLINE_CACHE_KEY}_${userId}`;
      await AsyncStorage.setItem(cacheKey, JSON.stringify(cache));

      return true;
    } catch (error: any) {
      console.error('❌ Failed to cache data:', error);
      return false;
    }
  }

  // Get cached data
  async getCachedData(userId: string, key: string): Promise<any> {
    try {
      if (!userId || !key) {
        return null;
      }

      const cacheKey = `${this.OFFLINE_CACHE_KEY}_${userId}`;
      const cachedData = await AsyncStorage.getItem(cacheKey);

      if (!cachedData) {
        return null;
      }

      const cache: OfflineCache = JSON.parse(cachedData);

      // Check if cache is expired
      if (new Date() > new Date(cache.expiresAt)) {
        await AsyncStorage.removeItem(cacheKey);
        return null;
      }

      return cache.data[key] || null;
    } catch (error: any) {
      console.error('❌ Failed to get cached data:', error);
      return null;
    }
  }

  // Clear expired cache
  async clearExpiredCache(userId: string): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      const cacheKey = `${this.OFFLINE_CACHE_KEY}_${userId}`;
      const cachedData = await AsyncStorage.getItem(cacheKey);

      if (!cachedData) {
        return true;
      }

      const cache: OfflineCache = JSON.parse(cachedData);

      if (new Date() > new Date(cache.expiresAt)) {
        await AsyncStorage.removeItem(cacheKey);
      }

      return true;
    } catch (error: any) {
      console.error('❌ Failed to clear expired cache:', error);
      return false;
    }
  }

  // Get sync settings
  async getSyncSettings(userId: string): Promise<SyncSettings | null> {
    try {
      if (!userId) {
        return null;
      }

      await this.loadSyncSettings(userId);
      return this.syncSettings;
    } catch (error: any) {
      console.error('❌ Failed to get sync settings:', error);
      return null;
    }
  }

  // Update sync settings
  async updateSyncSettings(userId: string, settings: Partial<SyncSettings>): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      await this.loadSyncSettings(userId);

      if (!this.syncSettings) {
        this.syncSettings = {
          userId,
          enableAutoSync: true,
          syncInterval: 5,
          syncOnWifiOnly: false,
          syncOnCharging: false,
          maxRetryAttempts: 3,
          enableOfflineMode: true,
          cacheExpiration: 24
        };
      }

      Object.assign(this.syncSettings, settings);
      await this.saveSyncSettings();

      // Restart auto sync if settings changed
      if (this.syncSettings.enableAutoSync) {
        this.startAutoSync();
      } else {
        this.stopAutoSync();
      }

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update sync settings:', error);
      return false;
    }
  }

  // Get sync analytics
  async getSyncAnalytics(userId: string): Promise<SyncAnalytics | null> {
    try {
      if (!userId) {
        return null;
      }

      const analyticsKey = `${this.SYNC_ANALYTICS_KEY}_${userId}`;
      const analyticsData = await AsyncStorage.getItem(analyticsKey);

      if (!analyticsData) {
        return null;
      }

      return JSON.parse(analyticsData);
    } catch (error: any) {
      console.error('❌ Failed to get sync analytics:', error);
      return null;
    }
  }

  // Get sync queue status
  async getSyncQueueStatus(userId: string): Promise<{ pendingCount: number; lastSync: Date | null; isOnline: boolean }> {
    try {
      if (!userId) {
        return { pendingCount: 0, lastSync: null, isOnline: false };
      }

      await this.loadSyncQueue(userId);

      return {
        pendingCount: this.syncQueue?.items.length || 0,
        lastSync: this.syncQueue?.lastSync || null,
        isOnline: this.isOnline
      };
    } catch (error: any) {
      console.error('❌ Failed to get sync queue status:', error);
      return { pendingCount: 0, lastSync: null, isOnline: false };
    }
  }

  // Start auto sync
  private startAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    const intervalMs = (this.syncSettings?.syncInterval || 5) * 60 * 1000;
    this.syncInterval = setInterval(async () => {
      if (this.isOnline && this.syncQueue?.items.length > 0) {
        await this.performSync();
      }
    }, intervalMs);
  }

  // Stop auto sync
  private stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  // Load sync settings
  private async loadSyncSettings(userId: string): Promise<void> {
    try {
      const settingsKey = `${this.SYNC_SETTINGS_KEY}_${userId}`;
      const settingsData = await AsyncStorage.getItem(settingsKey);

      if (settingsData) {
        this.syncSettings = JSON.parse(settingsData);
      } else {
        this.syncSettings = {
          userId,
          enableAutoSync: true,
          syncInterval: 5,
          syncOnWifiOnly: false,
          syncOnCharging: false,
          maxRetryAttempts: 3,
          enableOfflineMode: true,
          cacheExpiration: 24
        };
      }
    } catch (error: any) {
      console.error('❌ Failed to load sync settings:', error);
    }
  }

  // Save sync settings
  private async saveSyncSettings(): Promise<void> {
    try {
      if (!this.syncSettings) {
        return;
      }

      const settingsKey = `${this.SYNC_SETTINGS_KEY}_${this.syncSettings.userId}`;
      await AsyncStorage.setItem(settingsKey, JSON.stringify(this.syncSettings));
    } catch (error: any) {
      console.error('❌ Failed to save sync settings:', error);
    }
  }

  // Load sync queue
  private async loadSyncQueue(userId: string): Promise<void> {
    try {
      const queueKey = `${this.SYNC_QUEUE_KEY}_${userId}`;
      const queueData = await AsyncStorage.getItem(queueKey);

      if (queueData) {
        this.syncQueue = JSON.parse(queueData);
        // Convert timestamp strings back to Date objects
        this.syncQueue!.lastSync = new Date(this.syncQueue!.lastSync);
        this.syncQueue!.items.forEach(item => {
          item.timestamp = new Date(item.timestamp);
        });
      } else {
        this.syncQueue = {
          userId,
          items: [],
          lastSync: new Date(),
          isOnline: this.isOnline,
          autoSync: true,
          syncInterval: 5
        };
      }
    } catch (error: any) {
      console.error('❌ Failed to load sync queue:', error);
    }
  }

  // Save sync queue
  private async saveSyncQueue(): Promise<void> {
    try {
      if (!this.syncQueue) {
        return;
      }

      const queueKey = `${this.SYNC_QUEUE_KEY}_${this.syncQueue.userId}`;
      await AsyncStorage.setItem(queueKey, JSON.stringify(this.syncQueue));
    } catch (error: any) {
      console.error('❌ Failed to save sync queue:', error);
    }
  }

  // Update sync analytics
  private async updateSyncAnalytics(syncedCount: number, errorCount: number): Promise<void> {
    try {
      if (!this.syncQueue?.userId) {
        return;
      }

      const analyticsKey = `${this.SYNC_ANALYTICS_KEY}_${this.syncQueue.userId}`;
      const analyticsData = await AsyncStorage.getItem(analyticsKey);
      
      let analytics: SyncAnalytics;
      
      if (analyticsData) {
        analytics = JSON.parse(analyticsData);
      } else {
        analytics = {
          userId: this.syncQueue.userId,
          totalSyncs: 0,
          successfulSyncs: 0,
          failedSyncs: 0,
          averageSyncTime: 0,
          lastSyncTime: new Date(),
          dataTransferred: 0,
          offlineTime: 0
        };
      }

      analytics.totalSyncs += syncedCount + errorCount;
      analytics.successfulSyncs += syncedCount;
      analytics.failedSyncs += errorCount;
      analytics.lastSyncTime = new Date();

      await AsyncStorage.setItem(analyticsKey, JSON.stringify(analytics));
    } catch (error: any) {
      console.error('❌ Failed to update sync analytics:', error);
    }
  }

  // Cleanup
  destroy(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
    
    if (this.networkListener) {
      this.networkListener();
    }
  }
}

export const backgroundSyncService = new BackgroundSyncService();
