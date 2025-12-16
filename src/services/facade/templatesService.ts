/**
 * Templates Service
 * 
 * Manages templates for expenses, chores, rideshare, and personal finance.
 * Templates allow users to quickly create common items.
 * 
 * @module services/facade/templatesService
 */

import { getFirestore } from '../../lib/firebase';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';

const db = getFirestore();

/**
 * Base template interface
 */
export interface BaseTemplate {
  id: string;
  userId: string;
  name: string;
  category?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  isDefault?: boolean;
  usageCount?: number;
}

/**
 * Expense/BillChop template
 */
export interface ExpenseTemplate extends BaseTemplate {
  type: 'expense';
  amount?: number;
  currency?: string;
  participants: string[];
  splitMethod: 'equal' | 'percentage' | 'custom';
  splitPercentages?: Record<string, number>;
  splitAmounts?: Record<string, number>;
  groupId?: string;
}

/**
 * Chore template
 */
export interface ChoreTemplate extends BaseTemplate {
  type: 'chore';
  points?: number;
  estimatedDuration?: number;
  category: string;
  defaultAssignee?: string;
  groupId?: string;
  isRecurring?: boolean;
  recurringPattern?: string;
}

/**
 * Rideshare template
 */
export interface RideshareTemplate extends BaseTemplate {
  type: 'rideshare';
  fromLocation?: string;
  toLocation?: string;
  rate?: number;
  rateType?: 'fixed' | 'per_mile';
  commonPassengers?: string[];
}

/**
 * Personal Finance template
 */
export interface PersonalFinanceTemplate extends BaseTemplate {
  type: 'personal_finance';
  amount?: number;
  currency?: string;
  category: string;
  isRecurring?: boolean;
  recurringPattern?: string;
  transactionType: 'expense' | 'income';
}

/**
 * Reminder template
 */
export interface ReminderTemplate extends BaseTemplate {
  type: 'reminder';
  reminderType?: 'bill' | 'emi' | 'loan' | 'subscription' | 'insurance' | 'savings' | 'other';
  amount?: number;
  currency?: string;
  merchant?: string;
  frequency?: 'one_time' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'custom';
  customIntervalDays?: number;
  reminderDays?: number[];
  autopayEnabled?: boolean;
  linkedBudgetId?: string;
}

export type Template = ExpenseTemplate | ChoreTemplate | RideshareTemplate | PersonalFinanceTemplate | ReminderTemplate;

const toDate = (value: unknown): Date => {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  const parsed = new Date(value as string);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const mapTemplate = (docSnap: any): Template => {
  const data = docSnap.data();
  const base: BaseTemplate = {
    id: docSnap.id,
    userId: data.userId || '',
    name: data.name || 'Untitled Template',
    category: data.category,
    description: data.description,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    isDefault: data.isDefault || false,
    usageCount: data.usageCount || 0,
  };

  switch (data.type) {
    case 'expense':
      return {
        ...base,
        type: 'expense',
        amount: data.amount,
        currency: data.currency || 'USD',
        participants: Array.isArray(data.participants) ? data.participants : [],
        splitMethod: data.splitMethod || 'equal',
        splitPercentages: data.splitPercentages,
        splitAmounts: data.splitAmounts,
        groupId: data.groupId,
      } as ExpenseTemplate;

    case 'chore':
      return {
        ...base,
        type: 'chore',
        points: data.points,
        estimatedDuration: data.estimatedDuration,
        category: data.category || 'general',
        defaultAssignee: data.defaultAssignee,
        groupId: data.groupId,
        isRecurring: data.isRecurring || false,
        recurringPattern: data.recurringPattern,
      } as ChoreTemplate;

    case 'rideshare':
      return {
        ...base,
        type: 'rideshare',
        fromLocation: data.fromLocation,
        toLocation: data.toLocation,
        rate: data.rate,
        rateType: data.rateType || 'fixed',
        commonPassengers: Array.isArray(data.commonPassengers) ? data.commonPassengers : [],
      } as RideshareTemplate;

    case 'personal_finance':
      return {
        ...base,
        type: 'personal_finance',
        amount: data.amount,
        currency: data.currency || 'USD',
        category: data.category || 'other',
        isRecurring: data.isRecurring || false,
        recurringPattern: data.recurringPattern,
        transactionType: data.transactionType || 'expense',
      } as PersonalFinanceTemplate;

    case 'reminder':
      return {
        ...base,
        type: 'reminder',
        reminderType: data.reminderType || 'bill',
        amount: data.amount,
        currency: data.currency || 'USD',
        merchant: data.merchant,
        frequency: data.frequency || 'monthly',
        customIntervalDays: data.customIntervalDays,
        reminderDays: Array.isArray(data.reminderDays) ? data.reminderDays : [],
        autopayEnabled: data.autopayEnabled || false,
        linkedBudgetId: data.linkedBudgetId,
      } as ReminderTemplate;

    default:
      throw new Error(`Unknown template type: ${data.type}`);
  }
};

const templatesCollection = collection(db, 'templates');

export const templatesService = {
  /**
   * Get all templates for a user
   */
  async getUserTemplates(userId: string, type?: Template['type']): Promise<Template[]> {
    if (!userId) return [];

    const constraints = [
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc'),
    ];

    if (type) {
      constraints.unshift(where('type', '==', type));
    }

    const snapshot = await getDocs(query(templatesCollection, ...constraints));
    return snapshot.docs.map(mapTemplate);
  },

  /**
   * Get a template by ID
   */
  async getTemplate(templateId: string): Promise<Template | null> {
    const docRef = doc(templatesCollection, templateId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return null;
    return mapTemplate(docSnap);
  },

  /**
   * Create a new template
   */
  async createTemplate(template: Omit<Template, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    // Remove undefined values to avoid Firestore errors
    const cleanedTemplate = Object.fromEntries(
      Object.entries(template).filter(([_, value]) => value !== undefined)
    ) as Omit<Template, 'id' | 'createdAt' | 'updatedAt'>;
    
    const payload = {
      ...cleanedTemplate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      usageCount: 0,
    };
    const docRef = await addDoc(templatesCollection, payload);
    return docRef.id;
  },

  /**
   * Update a template
   */
  async updateTemplate(templateId: string, updates: Partial<Template>): Promise<void> {
    const docRef = doc(templatesCollection, templateId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  },

  /**
   * Delete a template
   */
  async deleteTemplate(templateId: string): Promise<void> {
    const docRef = doc(templatesCollection, templateId);
    await deleteDoc(docRef);
  },

  /**
   * Increment usage count (when template is applied)
   */
  async incrementUsage(templateId: string): Promise<void> {
    const docRef = doc(templatesCollection, templateId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const currentCount = docSnap.data().usageCount || 0;
      await updateDoc(docRef, {
        usageCount: currentCount + 1,
        updatedAt: serverTimestamp(),
      });
    }
  },

  /**
   * Get default templates (isDefault: true)
   * Note: userId is empty string for default templates
   */
  async getDefaultTemplates(type?: Template['type']): Promise<Template[]> {
    const constraints = [
      where('isDefault', '==', true),
    ];

    if (type) {
      constraints.unshift(where('type', '==', type));
    }

    // Note: Can't use orderBy with where on different fields in Firestore without composite index
    // So we'll sort in memory after fetching
    const snapshot = await getDocs(query(templatesCollection, ...constraints));
    const templates = snapshot.docs.map(mapTemplate);
    
    // Sort by usage count (descending)
    return templates.sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
  },

  /**
   * Get suggested templates (most used, recent, etc.)
   * Includes both user templates and default templates
   */
  async getSuggestedTemplates(
    userId: string,
    type?: Template['type'],
    limit = 5
  ): Promise<Template[]> {
    // Get user templates
    const userTemplates = userId ? await this.getUserTemplates(userId, type) : [];
    
    // Get default templates
    const defaultTemplates = await this.getDefaultTemplates(type);
    
    // Combine and deduplicate
    const allTemplates = [...userTemplates];
    defaultTemplates.forEach(defaultTemplate => {
      if (!allTemplates.find(t => t.id === defaultTemplate.id)) {
        allTemplates.push(defaultTemplate);
      }
    });
    
    // Sort by usage count and recency
    const sorted = allTemplates.sort((a, b) => {
      const aScore = (a.usageCount || 0) * 2 + (a.updatedAt.getTime() / 1000000);
      const bScore = (b.usageCount || 0) * 2 + (b.updatedAt.getTime() / 1000000);
      return bScore - aScore;
    });

    return sorted.slice(0, limit);
  },
};

