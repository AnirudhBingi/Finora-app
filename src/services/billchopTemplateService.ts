// Billchop Template Management Service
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
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExpenseCategory } from '../types';

export interface BillchopTemplate {
  id: string;
  userId: string;
  name: string;
  description?: string;
  splitMethod: 'equal' | 'percentage' | 'custom' | 'item-based';
  participants: string[];
  participantNames: string[];
  amounts?: Record<string, number>;
  percentages?: Record<string, number>;
  category: ExpenseCategory;
  frequency: 'once' | 'recurring';
  groupId?: string;
  groupName?: string;
  usageCount: number;
  lastUsed: Date;
  createdAt: Date;
  isDefault: boolean;
}

export interface TemplateStats {
  mostUsed: BillchopTemplate[];
  recent: BillchopTemplate[];
  byCategory: Record<ExpenseCategory, BillchopTemplate[]>;
}

class BillchopTemplateService {
  private static instance: BillchopTemplateService;
  private templates: BillchopTemplate[] = [];
  private readonly STORAGE_KEY = 'split_templates'; // Keep for backward compatibility

  private constructor() {}

  public static getInstance(): BillchopTemplateService {
    if (!BillchopTemplateService.instance) {
      BillchopTemplateService.instance = new BillchopTemplateService();
    }
    return BillchopTemplateService.instance;
  }

  /**
   * Create a new billchop template
   */
  async createTemplate(
    userId: string,
    templateData: Omit<BillchopTemplate, 'id' | 'userId' | 'usageCount' | 'lastUsed' | 'createdAt'>
  ): Promise<string | null> {
    try {
      if (!userId || !templateData.name) {
        console.warn('❌ [BillchopTemplate] Invalid input data');
        return null;
      }

      const template: Omit<BillchopTemplate, 'id'> = {
        ...templateData,
        userId,
        usageCount: 0,
        lastUsed: new Date(),
        createdAt: new Date(),
      };

      // Keep Firebase collection name for backward compatibility
      const docRef = await addDoc(collection(db, 'splitTemplates'), {
        ...template,
        createdAt: serverTimestamp(),
        lastUsed: serverTimestamp(),
      });

      // Cache locally
      await this.cacheTemplateLocally({ ...template, id: docRef.id });

      console.log('✅ [BillchopTemplate] Template created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to create template:', error);
      return null;
    }
  }

  /**
   * Get all templates for a user
   */
  async getUserTemplates(userId: string): Promise<BillchopTemplate[]> {
    try {
      if (!userId) {
        console.warn('❌ [BillchopTemplate] No userId provided');
        return [];
      }

      // Try cache first
      const cached = await this.getTemplatesFromCache(userId);
      if (cached.length > 0) {
        return cached;
      }

      // Fetch from Firebase
      const q = query(
        collection(db, 'splitTemplates'),
        where('userId', '==', userId),
        orderBy('lastUsed', 'desc')
      );

      const snapshot = await getDocs(q);
      const templates: BillchopTemplate[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date(),
        lastUsed: doc.data().lastUsed?.toDate?.() || new Date(),
      } as BillchopTemplate));

      // Cache locally
      await this.cacheTemplatesLocally(templates);

      return templates;
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to get templates:', error);
      return [];
    }
  }

  /**
   * Get template suggestions based on context
   */
  async getTemplateSuggestions(
    userId: string,
    category?: ExpenseCategory,
    groupId?: string,
    participants?: string[]
  ): Promise<BillchopTemplate[]> {
    try {
      const allTemplates = await this.getUserTemplates(userId);

      // Filter by context
      let suggestions = allTemplates;

      if (category) {
        suggestions = suggestions.filter((t) => t.category === category);
      }

      if (groupId) {
        suggestions = suggestions.filter((t) => t.groupId === groupId);
      }

      if (participants && participants.length > 0) {
        suggestions = suggestions.filter((t) =>
          participants.some((p) => t.participants.includes(p))
        );
      }

      // Sort by usage and recency
      suggestions.sort((a, b) => {
        const usageDiff = b.usageCount - a.usageCount;
        if (usageDiff !== 0) return usageDiff;
        return b.lastUsed.getTime() - a.lastUsed.getTime();
      });

      return suggestions.slice(0, 5);
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to get suggestions:', error);
      return [];
    }
  }

  /**
   * Apply a template and increment usage count
   */
  async applyTemplate(templateId: string): Promise<BillchopTemplate | null> {
    try {
      const templates = await this.getUserTemplates('');
      const template = templates.find((t) => t.id === templateId);

      if (!template) {
        console.warn('❌ [BillchopTemplate] Template not found:', templateId);
        return null;
      }

      // Increment usage count
      await updateDoc(doc(db, 'splitTemplates', templateId), {
        usageCount: template.usageCount + 1,
        lastUsed: serverTimestamp(),
      });

      // Update local cache
      const updatedTemplate = {
        ...template,
        usageCount: template.usageCount + 1,
        lastUsed: new Date(),
      };
      await this.cacheTemplateLocally(updatedTemplate);

      return updatedTemplate;
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to apply template:', error);
      return null;
    }
  }

  /**
   * Update an existing template
   */
  async updateTemplate(
    templateId: string,
    updates: Partial<BillchopTemplate>
  ): Promise<boolean> {
    try {
      await updateDoc(doc(db, 'splitTemplates', templateId), {
        ...updates,
        lastUsed: serverTimestamp(),
      });

      // Update local cache
      const templates = await this.getTemplatesFromCache('');
      const index = templates.findIndex((t) => t.id === templateId);
      if (index !== -1) {
        templates[index] = { ...templates[index], ...updates };
        await this.cacheTemplatesLocally(templates);
      }

      console.log('✅ [BillchopTemplate] Template updated:', templateId);
      return true;
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to update template:', error);
      return false;
    }
  }

  /**
   * Delete a template
   */
  async deleteTemplate(templateId: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, 'splitTemplates', templateId));

      // Remove from local cache
      const templates = await this.getTemplatesFromCache('');
      const filtered = templates.filter((t) => t.id !== templateId);
      await this.cacheTemplatesLocally(filtered);

      console.log('✅ [BillchopTemplate] Template deleted:', templateId);
      return true;
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to delete template:', error);
      return false;
    }
  }

  /**
   * Get template statistics
   */
  async getTemplateStats(userId: string): Promise<TemplateStats> {
    try {
      const templates = await this.getUserTemplates(userId);

      // Most used templates
      const mostUsed = [...templates]
        .sort((a, b) => b.usageCount - a.usageCount)
        .slice(0, 5);

      // Recent templates
      const recent = [...templates]
        .sort((a, b) => b.lastUsed.getTime() - a.lastUsed.getTime())
        .slice(0, 5);

      // Templates by category
      const byCategory: Record<ExpenseCategory, BillchopTemplate[]> = {} as any;
      templates.forEach((template) => {
        if (!byCategory[template.category]) {
          byCategory[template.category] = [];
        }
        byCategory[template.category].push(template);
      });

      return { mostUsed, recent, byCategory };
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to get stats:', error);
      return { mostUsed: [], recent: [], byCategory: {} as any };
    }
  }

  /**
   * Subscribe to template changes
   */
  subscribeToUserTemplates(
    userId: string,
    callback: (templates: BillchopTemplate[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, 'splitTemplates'),
        where('userId', '==', userId),
        orderBy('lastUsed', 'desc')
      );

      return onSnapshot(
        q,
        (snapshot) => {
          const templates: BillchopTemplate[] = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate?.() || new Date(),
            lastUsed: doc.data().lastUsed?.toDate?.() || new Date(),
          } as BillchopTemplate));

          // Cache locally
          this.cacheTemplatesLocally(templates);

          callback(templates);
        },
        (error) => {
          console.error('❌ [BillchopTemplate] Subscription error:', error);
          callback([]);
        }
      );
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to subscribe:', error);
      return () => {};
    }
  }

  /**
   * Create default templates for new users
   */
  async createDefaultTemplates(userId: string, friends: any[]): Promise<void> {
    try {
      const defaultTemplates: Omit<
        BillchopTemplate,
        'id' | 'userId' | 'usageCount' | 'lastUsed' | 'createdAt'
      >[] = [
        {
          name: 'Dinner Split',
          description: 'Equal split for dinner with friends',
          splitMethod: 'equal',
          participants: friends.slice(0, 3).map((f) => f.id),
          participantNames: friends.slice(0, 3).map((f) => f.name),
          category: 'food',
          frequency: 'once',
          isDefault: true,
        },
        {
          name: 'Grocery Run',
          description: 'Equal split for grocery shopping',
          splitMethod: 'equal',
          participants: friends.slice(0, 2).map((f) => f.id),
          participantNames: friends.slice(0, 2).map((f) => f.name),
          category: 'groceries',
          frequency: 'once',
          isDefault: true,
        },
        {
          name: 'Utilities',
          description: 'Equal split for utilities',
          splitMethod: 'equal',
          participants: friends.map((f) => f.id),
          participantNames: friends.map((f) => f.name),
          category: 'utilities',
          frequency: 'recurring',
          isDefault: true,
        },
      ];

      for (const template of defaultTemplates) {
        await this.createTemplate(userId, template);
      }

      console.log('✅ [BillchopTemplate] Default templates created');
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to create defaults:', error);
    }
  }

  // ===== PRIVATE HELPER METHODS =====

  private async cacheTemplateLocally(template: BillchopTemplate): Promise<void> {
    try {
      const cached = await this.getTemplatesFromCache('');
      const index = cached.findIndex((t) => t.id === template.id);

      if (index !== -1) {
        cached[index] = template;
      } else {
        cached.push(template);
      }

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(cached));
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to cache template:', error);
    }
  }

  private async cacheTemplatesLocally(templates: BillchopTemplate[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(templates));
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to cache templates:', error);
    }
  }

  private async getTemplatesFromCache(userId: string): Promise<BillchopTemplate[]> {
    try {
      const cached = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!cached) return [];

      const parsed = JSON.parse(cached) as BillchopTemplate[];
      
      // Parse dates
      return parsed.map((t) => ({
        ...t,
        createdAt: new Date(t.createdAt),
        lastUsed: new Date(t.lastUsed),
      }));
    } catch (error) {
      console.error('❌ [BillchopTemplate] Failed to get from cache:', error);
      return [];
    }
  }
}

export const billchopTemplateService = BillchopTemplateService.getInstance();
export default billchopTemplateService;

