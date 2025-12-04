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
import { db } from './firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Shortcut {
  id: string;
  userId: string;
  name: string;
  description: string;
  action: string;
  parameters: Record<string, any>;
  icon: string;
  category: 'finance' | 'expense' | 'budget' | 'goal' | 'community' | 'general';
  platform: 'ios' | 'android' | 'both';
  voiceCommand?: string;
  siriShortcut?: string;
  googleAssistantAction?: string;
  isActive: boolean;
  usageCount: number;
  lastUsed?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ShortcutTemplate {
  id: string;
  name: string;
  description: string;
  action: string;
  parameters: Record<string, any>;
  icon: string;
  category: string;
  platform: string;
  voiceCommand?: string;
  isDefault: boolean;
}

export interface ShortcutAnalytics {
  shortcutId: string;
  userId: string;
  usageCount: number;
  lastUsed: Date;
  averageResponseTime: number;
  successRate: number;
  errorCount: number;
}

export interface ShortcutSettings {
  userId: string;
  enableVoiceShortcuts: boolean;
  enableSiriShortcuts: boolean;
  enableGoogleAssistant: boolean;
  autoCreateShortcuts: boolean;
  shortcutLimit: number;
  notificationOnShortcut: boolean;
}

class ShortcutsService {
  private readonly COLLECTION_NAME = 'shortcuts';
  private readonly TEMPLATES_COLLECTION = 'shortcut_templates';
  private readonly ANALYTICS_COLLECTION = 'shortcut_analytics';
  private readonly SETTINGS_COLLECTION = 'shortcut_settings';

  // Get user's shortcuts
  async getUserShortcuts(userId: string): Promise<Shortcut[]> {
    try {
      if (!userId) {
        return [];
      }

      const shortcutsRef = collection(db, this.COLLECTION_NAME);
      const q = query(
        shortcutsRef,
        where('userId', '==', userId),
        where('isActive', '==', true),
        orderBy('usageCount', 'desc'),
        orderBy('lastUsed', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        lastUsed: doc.data().lastUsed?.toDate()
      })) as Shortcut[];
    } catch (error: any) {
      console.error('❌ Failed to get user shortcuts:', error);
      return [];
    }
  }

  // Create a new shortcut
  async createShortcut(userId: string, shortcutData: Omit<Shortcut, 'id' | 'userId' | 'usageCount' | 'createdAt' | 'updatedAt'>): Promise<string | null> {
    try {
      if (!userId || !shortcutData.name || !shortcutData.action) {
        return null;
      }

      const shortcutRef = collection(db, this.COLLECTION_NAME);
      const docRef = await addDoc(shortcutRef, {
        userId,
        ...shortcutData,
        usageCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      return docRef.id;
    } catch (error: any) {
      console.error('❌ Failed to create shortcut:', error);
      return null;
    }
  }

  // Update shortcut
  async updateShortcut(userId: string, shortcutId: string, updates: Partial<Shortcut>): Promise<boolean> {
    try {
      if (!userId || !shortcutId) {
        return false;
      }

      const shortcutRef = doc(db, this.COLLECTION_NAME, shortcutId);
      await updateDoc(shortcutRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update shortcut:', error);
      return false;
    }
  }

  // Delete shortcut
  async deleteShortcut(userId: string, shortcutId: string): Promise<boolean> {
    try {
      if (!userId || !shortcutId) {
        return false;
      }

      const shortcutRef = doc(db, this.COLLECTION_NAME, shortcutId);
      await deleteDoc(shortcutRef);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to delete shortcut:', error);
      return false;
    }
  }

  // Execute shortcut
  async executeShortcut(userId: string, shortcutId: string, parameters?: Record<string, any>): Promise<{ success: boolean; result?: any; error?: string }> {
    try {
      if (!userId || !shortcutId) {
        return { success: false, error: 'Invalid parameters' };
      }

      const shortcutRef = doc(db, this.COLLECTION_NAME, shortcutId);
      const shortcutDoc = await getDoc(shortcutRef);

      if (!shortcutDoc.exists()) {
        return { success: false, error: 'Shortcut not found' };
      }

      const shortcut = shortcutDoc.data() as Shortcut;
      
      // Update usage count and last used
      await this.updateShortcut(userId, shortcutId, {
        usageCount: shortcut.usageCount + 1,
        lastUsed: new Date()
      });

      // Track analytics
      await this.trackShortcutUsage(userId, shortcutId, true);

      // Execute the shortcut action
      const result = await this.executeAction(shortcut.action, { ...shortcut.parameters, ...parameters });

      return { success: true, result };
    } catch (error: any) {
      console.error('❌ Failed to execute shortcut:', error);
      await this.trackShortcutUsage(userId, shortcutId, false);
      return { success: false, error: error.message };
    }
  }

  // Execute shortcut by voice command
  async executeShortcutByVoice(userId: string, voiceCommand: string): Promise<{ success: boolean; result?: any; error?: string }> {
    try {
      if (!userId || !voiceCommand) {
        return { success: false, error: 'Invalid parameters' };
      }

      const shortcuts = await this.getUserShortcuts(userId);
      const matchingShortcut = shortcuts.find(s => 
        s.voiceCommand && s.voiceCommand.toLowerCase() === voiceCommand.toLowerCase()
      );

      if (!matchingShortcut) {
        return { success: false, error: 'No matching shortcut found' };
      }

      return await this.executeShortcut(userId, matchingShortcut.id);
    } catch (error: any) {
      console.error('❌ Failed to execute shortcut by voice:', error);
      return { success: false, error: error.message };
    }
  }

  // Get shortcut templates
  async getShortcutTemplates(category?: string, platform?: string): Promise<ShortcutTemplate[]> {
    try {
      const templatesRef = collection(db, this.TEMPLATES_COLLECTION);
      let q = query(templatesRef, where('isDefault', '==', true));

      if (category) {
        q = query(q, where('category', '==', category));
      }

      if (platform) {
        q = query(q, where('platform', '==', platform));
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ShortcutTemplate[];
    } catch (error: any) {
      console.error('❌ Failed to get shortcut templates:', error);
      return [];
    }
  }

  // Create shortcut from template
  async createShortcutFromTemplate(userId: string, templateId: string, customizations?: Partial<Shortcut>): Promise<string | null> {
    try {
      if (!userId || !templateId) {
        return null;
      }

      const templateRef = doc(db, this.TEMPLATES_COLLECTION, templateId);
      const templateDoc = await getDoc(templateRef);

      if (!templateDoc.exists()) {
        return null;
      }

      const template = templateDoc.data() as ShortcutTemplate;
      
      const shortcutData: Omit<Shortcut, 'id' | 'userId' | 'usageCount' | 'createdAt' | 'updatedAt'> = {
        name: customizations?.name || template.name,
        description: customizations?.description || template.description,
        action: template.action,
        parameters: { ...template.parameters, ...customizations?.parameters },
        icon: customizations?.icon || template.icon,
        category: template.category as any,
        platform: template.platform as any,
        voiceCommand: customizations?.voiceCommand || template.voiceCommand,
        siriShortcut: customizations?.siriShortcut,
        googleAssistantAction: customizations?.googleAssistantAction,
        isActive: true
      };

      return await this.createShortcut(userId, shortcutData);
    } catch (error: any) {
      console.error('❌ Failed to create shortcut from template:', error);
      return null;
    }
  }

  // Get shortcut analytics
  async getShortcutAnalytics(userId: string, shortcutId?: string): Promise<ShortcutAnalytics[]> {
    try {
      if (!userId) {
        return [];
      }

      const analyticsRef = collection(db, this.ANALYTICS_COLLECTION);
      let q = query(analyticsRef, where('userId', '==', userId));

      if (shortcutId) {
        q = query(q, where('shortcutId', '==', shortcutId));
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        shortcutId: doc.id,
        ...doc.data(),
        lastUsed: doc.data().lastUsed?.toDate() || new Date()
      })) as ShortcutAnalytics[];
    } catch (error: any) {
      console.error('❌ Failed to get shortcut analytics:', error);
      return [];
    }
  }

  // Track shortcut usage
  async trackShortcutUsage(userId: string, shortcutId: string, success: boolean): Promise<void> {
    try {
      if (!userId || !shortcutId) {
        return;
      }

      const analyticsRef = collection(db, this.ANALYTICS_COLLECTION);
      const analyticsId = `${userId}_${shortcutId}`;
      const analyticsDocRef = doc(db, this.ANALYTICS_COLLECTION, analyticsId);
      
      const analyticsDoc = await getDoc(analyticsDocRef);
      
      if (analyticsDoc.exists()) {
        const currentData = analyticsDoc.data();
        await updateDoc(analyticsDocRef, {
          usageCount: currentData.usageCount + 1,
          lastUsed: serverTimestamp(),
          successRate: success ? 
            ((currentData.successRate * currentData.usageCount) + 1) / (currentData.usageCount + 1) :
            (currentData.successRate * currentData.usageCount) / (currentData.usageCount + 1),
          errorCount: success ? currentData.errorCount : currentData.errorCount + 1
        });
      } else {
        await setDoc(analyticsDocRef, {
          shortcutId,
          userId,
          usageCount: 1,
          lastUsed: serverTimestamp(),
          averageResponseTime: 0,
          successRate: success ? 1 : 0,
          errorCount: success ? 0 : 1
        });
      }
    } catch (error: any) {
      console.error('❌ Failed to track shortcut usage:', error);
    }
  }

  // Get shortcut settings
  async getShortcutSettings(userId: string): Promise<ShortcutSettings | null> {
    try {
      if (!userId) {
        return null;
      }

      const settingsRef = doc(db, this.SETTINGS_COLLECTION, userId);
      const settingsDoc = await getDoc(settingsRef);

      if (settingsDoc.exists()) {
        return settingsDoc.data() as ShortcutSettings;
      }

      // Return default settings
      return {
        userId,
        enableVoiceShortcuts: true,
        enableSiriShortcuts: true,
        enableGoogleAssistant: true,
        autoCreateShortcuts: false,
        shortcutLimit: 20,
        notificationOnShortcut: true
      };
    } catch (error: any) {
      console.error('❌ Failed to get shortcut settings:', error);
      return null;
    }
  }

  // Update shortcut settings
  async updateShortcutSettings(userId: string, settings: Partial<ShortcutSettings>): Promise<boolean> {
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
      console.error('❌ Failed to update shortcut settings:', error);
      return false;
    }
  }

  // Get popular shortcuts
  async getPopularShortcuts(limit: number = 10): Promise<Shortcut[]> {
    try {
      const shortcutsRef = collection(db, this.COLLECTION_NAME);
      const q = query(
        shortcutsRef,
        where('isActive', '==', true),
        orderBy('usageCount', 'desc'),
        limit(limit)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        lastUsed: doc.data().lastUsed?.toDate()
      })) as Shortcut[];
    } catch (error: any) {
      console.error('❌ Failed to get popular shortcuts:', error);
      return [];
    }
  }

  // Search shortcuts
  async searchShortcuts(userId: string, query: string): Promise<Shortcut[]> {
    try {
      if (!userId || !query) {
        return [];
      }

      const shortcuts = await this.getUserShortcuts(userId);
      const searchTerm = query.toLowerCase();

      return shortcuts.filter(shortcut => 
        shortcut.name.toLowerCase().includes(searchTerm) ||
        shortcut.description.toLowerCase().includes(searchTerm) ||
        shortcut.category.toLowerCase().includes(searchTerm) ||
        (shortcut.voiceCommand && shortcut.voiceCommand.toLowerCase().includes(searchTerm))
      );
    } catch (error: any) {
      console.error('❌ Failed to search shortcuts:', error);
      return [];
    }
  }

  // Execute action (private method)
  private async executeAction(action: string, parameters: Record<string, any>): Promise<any> {
    try {
      // This would integrate with the actual app services
      // For now, return a mock response
      switch (action) {
        case 'add_expense':
          return { success: true, message: 'Expense added successfully' };
        case 'check_balance':
          return { success: true, balance: 1000 };
        case 'create_budget':
          return { success: true, message: 'Budget created successfully' };
        case 'split_bill':
          return { success: true, message: 'Bill split successfully' };
        default:
          return { success: true, message: 'Action executed successfully' };
      }
    } catch (error: any) {
      console.error('❌ Failed to execute action:', error);
      throw error;
    }
  }

  // Clear shortcut cache
  async clearShortcutCache(userId: string): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      await AsyncStorage.removeItem(`shortcuts_${userId}`);
      return true;
    } catch (error: any) {
      console.error('❌ Failed to clear shortcut cache:', error);
      return false;
    }
  }
}

export const shortcutsService = new ShortcutsService();
