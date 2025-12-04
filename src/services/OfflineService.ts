import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './firebase';

export interface OfflineAction {
  id: string;
  type: 'create' | 'update' | 'delete' | 'like' | 'unlike' | 'save' | 'unsave' | 'comment' | 'rsvp';
  collection: string;
  documentId: string;
  data: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface SyncStatus {
  isOnline: boolean;
  pendingActions: number;
  lastSyncTime: number;
  syncInProgress: boolean;
}

class OfflineService {
  private static instance: OfflineService;
  private isOnline: boolean = true;
  private syncInProgress: boolean = false;
  private pendingActions: OfflineAction[] = [];
  private syncListeners: ((status: SyncStatus) => void)[] = [];

  public static getInstance(): OfflineService {
    if (!OfflineService.instance) {
      OfflineService.instance = new OfflineService();
    }
    return OfflineService.instance;
  }

  /**
   * Initialize offline service
   */
  async initialize(): Promise<void> {
    try {
      // Load pending actions from storage
      await this.loadPendingActions();
      
      // Set up network listener
      NetInfo.addEventListener(state => {
        this.isOnline = state.isConnected ?? false;
        this.notifyListeners();
        
        if (this.isOnline && this.pendingActions.length > 0) {
          this.syncPendingActions();
        }
      });

      // Check initial network state
      const netInfo = await NetInfo.fetch();
      this.isOnline = netInfo.isConnected ?? false;
      
      console.log('Offline service initialized. Online:', this.isOnline);
    } catch (error) {
      console.error('Error initializing offline service:', error);
    }
  }

  /**
   * Add action to offline queue
   */
  async addOfflineAction(action: Omit<OfflineAction, 'id' | 'timestamp' | 'retryCount'>): Promise<string> {
    try {
      const offlineAction: OfflineAction = {
        ...action,
        id: `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        retryCount: 0,
        maxRetries: action.maxRetries || 3
      };

      this.pendingActions.push(offlineAction);
      await this.savePendingActions();
      this.notifyListeners();

      console.log('Added offline action:', offlineAction.type, offlineAction.collection);
      return offlineAction.id;
    } catch (error) {
      console.error('Error adding offline action:', error);
      throw error;
    }
  }

  /**
   * Execute action immediately if online, otherwise queue it
   */
  async executeAction<T>(
    action: () => Promise<T>,
    offlineAction: Omit<OfflineAction, 'id' | 'timestamp' | 'retryCount'>
  ): Promise<T> {
    if (this.isOnline) {
      try {
        const result = await action();
        return result;
      } catch (error) {
        // If action fails, add to offline queue
        await this.addOfflineAction(offlineAction);
        throw error;
      }
    } else {
      // Queue action for later execution
      await this.addOfflineAction(offlineAction);
      throw new Error('Action queued for offline execution');
    }
  }

  /**
   * Sync pending actions when online
   */
  async syncPendingActions(): Promise<void> {
    if (this.syncInProgress || !this.isOnline || this.pendingActions.length === 0) {
      return;
    }

    this.syncInProgress = true;
    this.notifyListeners();

    try {
      console.log(`Syncing ${this.pendingActions.length} pending actions...`);
      
      const actionsToSync = [...this.pendingActions];
      const successfulActions: string[] = [];
      const failedActions: OfflineAction[] = [];

      for (const action of actionsToSync) {
        try {
          await this.executeOfflineAction(action);
          successfulActions.push(action.id);
        } catch (error) {
          console.error(`Failed to sync action ${action.id}:`, error);
          
          action.retryCount++;
          if (action.retryCount < action.maxRetries) {
            failedActions.push(action);
          } else {
            console.error(`Action ${action.id} exceeded max retries, removing from queue`);
          }
        }
      }

      // Remove successful actions and update failed ones
      this.pendingActions = failedActions;
      await this.savePendingActions();
      
      console.log(`Sync completed. ${successfulActions.length} successful, ${failedActions.length} failed`);
    } catch (error) {
      console.error('Error syncing pending actions:', error);
    } finally {
      this.syncInProgress = false;
      this.notifyListeners();
    }
  }

  /**
   * Execute a single offline action
   */
  private async executeOfflineAction(action: OfflineAction): Promise<void> {
    const { type, collection: collectionName, documentId, data } = action;

    switch (type) {
      case 'create':
        await setDoc(doc(db, collectionName, documentId), {
          ...data,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        break;

      case 'update':
        await updateDoc(doc(db, collectionName, documentId), {
          ...data,
          updatedAt: new Date()
        });
        break;

      case 'delete':
        await deleteDoc(doc(db, collectionName, documentId));
        break;

      case 'like':
        await this.handleLikeAction(collectionName, documentId, data);
        break;

      case 'unlike':
        await this.handleUnlikeAction(collectionName, documentId, data);
        break;

      case 'save':
        await this.handleSaveAction(collectionName, documentId, data);
        break;

      case 'unsave':
        await this.handleUnsaveAction(collectionName, documentId, data);
        break;

      case 'comment':
        await this.handleCommentAction(collectionName, documentId, data);
        break;

      case 'rsvp':
        await this.handleRSVPAction(collectionName, documentId, data);
        break;

      default:
        throw new Error(`Unknown action type: ${type}`);
    }
  }

  /**
   * Handle like action
   */
  private async handleLikeAction(collectionName: string, documentId: string, data: any): Promise<void> {
    const docRef = doc(db, collectionName, documentId);
    await updateDoc(docRef, {
      likes: data.likes,
      [`likedBy.${data.userId}`]: true,
      userLiked: true,
      updatedAt: new Date()
    });
  }

  /**
   * Handle unlike action
   */
  private async handleUnlikeAction(collectionName: string, documentId: string, data: any): Promise<void> {
    const docRef = doc(db, collectionName, documentId);
    await updateDoc(docRef, {
      likes: data.likes,
      [`likedBy.${data.userId}`]: false,
      userLiked: false,
      updatedAt: new Date()
    });
  }

  /**
   * Handle save action
   */
  private async handleSaveAction(collectionName: string, documentId: string, data: any): Promise<void> {
    const savedRef = doc(db, 'user_saved_items', `${documentId}_${data.userId}`);
    await setDoc(savedRef, {
      userId: data.userId,
      itemId: documentId,
      itemType: data.itemType,
      createdAt: new Date()
    });
  }

  /**
   * Handle unsave action
   */
  private async handleUnsaveAction(collectionName: string, documentId: string, data: any): Promise<void> {
    const savedRef = doc(db, 'user_saved_items', `${documentId}_${data.userId}`);
    await deleteDoc(savedRef);
  }

  /**
   * Handle comment action
   */
  private async handleCommentAction(collectionName: string, documentId: string, data: any): Promise<void> {
    const commentRef = doc(db, 'post_comments', data.commentId);
    await setDoc(commentRef, {
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }

  /**
   * Handle RSVP action
   */
  private async handleRSVPAction(collectionName: string, documentId: string, data: any): Promise<void> {
    const docRef = doc(db, collectionName, documentId);
    await updateDoc(docRef, {
      [`rsvp.${data.userId}`]: data.status,
      userRsvp: data.status,
      updatedAt: new Date()
    });
  }

  /**
   * Load pending actions from storage
   */
  private async loadPendingActions(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('offline_actions');
      if (stored) {
        this.pendingActions = JSON.parse(stored);
        console.log(`Loaded ${this.pendingActions.length} pending actions`);
      }
    } catch (error) {
      console.error('Error loading pending actions:', error);
      this.pendingActions = [];
    }
  }

  /**
   * Save pending actions to storage
   */
  private async savePendingActions(): Promise<void> {
    try {
      await AsyncStorage.setItem('offline_actions', JSON.stringify(this.pendingActions));
    } catch (error) {
      console.error('Error saving pending actions:', error);
    }
  }

  /**
   * Get sync status
   */
  getSyncStatus(): SyncStatus {
    return {
      isOnline: this.isOnline,
      pendingActions: this.pendingActions.length,
      lastSyncTime: this.pendingActions.length > 0 ? Math.min(...this.pendingActions.map(a => a.timestamp)) : 0,
      syncInProgress: this.syncInProgress
    };
  }

  /**
   * Add sync status listener
   */
  addSyncListener(listener: (status: SyncStatus) => void): () => void {
    this.syncListeners.push(listener);
    return () => {
      const index = this.syncListeners.indexOf(listener);
      if (index > -1) {
        this.syncListeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify listeners of status changes
   */
  private notifyListeners(): void {
    const status = this.getSyncStatus();
    this.syncListeners.forEach(listener => listener(status));
  }

  /**
   * Force sync pending actions
   */
  async forceSync(): Promise<void> {
    if (this.isOnline) {
      await this.syncPendingActions();
    } else {
      throw new Error('Cannot sync while offline');
    }
  }

  /**
   * Clear all pending actions
   */
  async clearPendingActions(): Promise<void> {
    this.pendingActions = [];
    await this.savePendingActions();
    this.notifyListeners();
  }

  /**
   * Get pending actions count
   */
  getPendingActionsCount(): number {
    return this.pendingActions.length;
  }

  /**
   * Check if device is online
   */
  isDeviceOnline(): boolean {
    return this.isOnline;
  }

  /**
   * Get offline actions for debugging
   */
  getPendingActions(): OfflineAction[] {
    return [...this.pendingActions];
  }
}

export default OfflineService;
