// Unified Reminder Management Service
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadNotificationService } from './lazyServices';

// Lazy load Firestore to avoid loading it at module initialization
type FirestoreModule = typeof import('firebase/firestore');
type FirebaseModule = typeof import('../lib/firebase');

let firestoreCache: {
  collection: FirestoreModule['collection'];
  addDoc: FirestoreModule['addDoc'];
  updateDoc: FirestoreModule['updateDoc'];
  deleteDoc: FirestoreModule['deleteDoc'];
  doc: FirestoreModule['doc'];
  query: FirestoreModule['query'];
  where: FirestoreModule['where'];
  orderBy: FirestoreModule['orderBy'];
  getDocs: FirestoreModule['getDocs'];
  onSnapshot: FirestoreModule['onSnapshot'];
  serverTimestamp: FirestoreModule['serverTimestamp'];
  Timestamp: FirestoreModule['Timestamp'];
  db: ReturnType<FirebaseModule['getFirestore']>;
} | null = null;

async function getFirestoreUtils() {
  if (firestoreCache) {
    return firestoreCache;
  }
  
  const [firestore, firebase] = await Promise.all([
    import('firebase/firestore'),
    import('../lib/firebase')
  ]);
  
  firestoreCache = {
    collection: firestore.collection,
    addDoc: firestore.addDoc,
    updateDoc: firestore.updateDoc,
    deleteDoc: firestore.deleteDoc,
    doc: firestore.doc,
    query: firestore.query,
    where: firestore.where,
    orderBy: firestore.orderBy,
    getDocs: firestore.getDocs,
    onSnapshot: firestore.onSnapshot,
    serverTimestamp: firestore.serverTimestamp,
    Timestamp: firestore.Timestamp,
    db: firebase.getFirestore(),
  };
  
  return firestoreCache;
}

export type ReminderType =
  | 'bill'
  | 'emi'
  | 'loan'
  | 'subscription'
  | 'insurance'
  | 'savings'
  | 'other';

export type ReminderMode = 'local' | 'home';

export type ReminderFrequency =
  | 'one_time'
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'quarterly'
  | 'half_yearly'
  | 'yearly'
  | 'custom';

export interface Reminder {
  id: string;
  userId: string;
  mode: ReminderMode;
  title: string;
  reminderType: ReminderType;
  description?: string;
  amount?: number;
  currency?: string;
  merchant?: string;
  notes?: string;
  dueDate: Date;
  nextDueDate: Date;
  frequency: ReminderFrequency;
  customIntervalDays?: number;
  reminderDays: number[];
  isActive: boolean;
  autopayEnabled?: boolean;
  lastCompletedDate?: Date;
  linkedBudgetId?: string;
  linkedBudgetName?: string;
  createdAt: Date;
  updatedAt: Date;
  notificationIds: string[];
}

export interface ReminderStats {
  total: number;
  upcoming: number;
  overdue: number;
  active: number;
  upcomingAmount: number;
  totalsByType: Record<ReminderType, number>;
}

class ReminderService {
  private static instance: ReminderService;
  private reminders: Reminder[] = [];
  private readonly STORAGE_KEY = 'reminders_v1';

  private constructor() {}
  
  private async getDb() {
    const utils = await getFirestoreUtils();
    return utils.db;
  }
  
  private async getFirestoreFunctions() {
    return await getFirestoreUtils();
  }

  public static getInstance(): ReminderService {
    if (!ReminderService.instance) {
      ReminderService.instance = new ReminderService();
    }
    return ReminderService.instance;
  }

  async createReminder(
    userId: string,
    mode: ReminderMode,
    reminderData: Omit<Reminder, 'id' | 'userId' | 'mode' | 'createdAt' | 'updatedAt' | 'notificationIds' | 'nextDueDate'>
  ): Promise<string | null> {
    try {
      if (!userId || !reminderData.title) {
        console.warn('❌ [Reminder] Missing required fields');
        return null;
      }

      const reminder: Omit<Reminder, 'id'> = {
        ...reminderData,
        userId,
        mode,
        notificationIds: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        nextDueDate: this.calculateNextDueDate(reminderData.dueDate, reminderData.frequency, reminderData.customIntervalDays),
      };

      const { Timestamp, serverTimestamp, collection, addDoc, db } = await this.getFirestoreFunctions();
      
      const firebaseData: any = {
        userId: reminder.userId,
        mode: reminder.mode,
        title: reminder.title,
        reminderType: reminder.reminderType,
        description: reminder.description || null,
        amount: reminder.amount ?? null,
        currency: reminder.currency ?? null,
        merchant: reminder.merchant || null,
        notes: reminder.notes || null,
        dueDate: Timestamp.fromDate(reminder.dueDate),
        nextDueDate: Timestamp.fromDate(reminder.nextDueDate),
        frequency: reminder.frequency,
        customIntervalDays: reminder.customIntervalDays ?? null,
        reminderDays: reminder.reminderDays,
        isActive: reminder.isActive,
        autopayEnabled: reminder.autopayEnabled ?? false,
        lastCompletedDate: reminder.lastCompletedDate ? Timestamp.fromDate(reminder.lastCompletedDate) : null,
        linkedBudgetId: reminder.linkedBudgetId || null,
        linkedBudgetName: reminder.linkedBudgetName || null,
        notificationIds: reminder.notificationIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'reminders'), firebaseData);
      const reminderWithId: Reminder = { ...reminder, id: docRef.id };
      await this.scheduleReminderNotifications(docRef.id, reminderWithId);
      await this.cacheReminderLocally(reminderWithId);

      return docRef.id;
    } catch (error) {
      console.error('❌ [Reminder] Failed to create reminder:', error);
      // reminder is out of scope here, use reminderData instead
      try {
        const { Timestamp, serverTimestamp, collection, addDoc, db } = await this.getFirestoreFunctions();
        const legacyRef = await addDoc(
          collection(db, 'billReminders'),
          {
            userId,
            title: reminderData.title,
            amount: reminderData.amount ?? 0,
            currency: reminderData.currency ?? 'USD',
            category: reminderData.reminderType === 'bill' ? 'utilities' : 'other',
            frequency: reminderData.frequency,
            isActive: reminderData.isActive ?? true,
            reminderDays: reminderData.reminderDays,
            nextDueDate: Timestamp.fromDate(reminderData.dueDate),
            notificationIds: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            dueDate: Timestamp.fromDate(reminderData.dueDate),
            description: reminderData.description ?? null,
            merchant: reminderData.merchant ?? null,
            notes: reminderData.notes ?? null,
            autopayEnabled: reminderData.autopayEnabled ?? false,
            linkedBudgetId: reminderData.linkedBudgetId ?? null,
            linkedBudgetName: reminderData.linkedBudgetName ?? null,
          }
        );
        const legacyReminder: Reminder = {
          ...reminderData,
          id: legacyRef.id,
          userId,
          mode,
          notificationIds: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          nextDueDate: this.calculateNextDueDate(reminderData.dueDate, reminderData.frequency, reminderData.customIntervalDays),
        };
        await this.scheduleReminderNotifications(legacyRef.id, legacyReminder);
        await this.cacheReminderLocally(legacyReminder);
        return legacyRef.id;
      } catch (legacyError) {
        console.error('❌ [Reminder] Legacy fallback failed:', legacyError);
        return null;
      }
    }
  }

  async updateReminder(reminderId: string, updates: Partial<Reminder>): Promise<boolean> {
    try {
      const { Timestamp, serverTimestamp, updateDoc, doc: firestoreDoc, db } = await this.getFirestoreFunctions();
      
      const firebaseUpdates: Record<string, any> = {
        updatedAt: serverTimestamp(),
      };

      Object.entries(updates).forEach(([key, value]) => {
        if (value === undefined) {
          return;
        }

        switch (key) {
          case 'dueDate':
            firebaseUpdates.dueDate = Timestamp.fromDate(value as Date);
            break;
          case 'nextDueDate':
            firebaseUpdates.nextDueDate = Timestamp.fromDate(value as Date);
            break;
          case 'lastCompletedDate':
            firebaseUpdates.lastCompletedDate = value ? Timestamp.fromDate(value as Date) : null;
            break;
          default:
            firebaseUpdates[key] = value;
        }
      });

      await updateDoc(firestoreDoc(db, 'reminders', reminderId), firebaseUpdates);

      const cached = await this.getRemindersFromCache('');
      const index = cached.findIndex((r) => r.id === reminderId);
      if (index !== -1) {
        const nextReminder = {
          ...cached[index],
          ...updates,
          updatedAt: new Date(),
        };
        cached[index] = nextReminder;
        await this.cacheRemindersLocally(cached);
        await this.scheduleReminderNotifications(reminderId, nextReminder);
      }

      return true;
    } catch (error) {
      console.error('❌ [Reminder] Failed to update reminder:', error);
      return this.updateLegacyReminder(reminderId, updates);
    }
  }

  async deleteReminder(reminderId: string): Promise<boolean> {
    try {
      const { deleteDoc, doc: firestoreDoc, db } = await this.getFirestoreFunctions();
      await deleteDoc(firestoreDoc(db, 'reminders', reminderId));
      const cached = await this.getRemindersFromCache('');
      const filtered = cached.filter((r) => r.id !== reminderId);
      await this.cacheRemindersLocally(filtered);
      return true;
    } catch (error) {
      console.error('❌ [Reminder] Failed to delete reminder:', error);
      try {
        const { deleteDoc, doc: firestoreDoc, db } = await this.getFirestoreFunctions();
        await deleteDoc(firestoreDoc(db, 'billReminders', reminderId));
        return true;
      } catch (legacyError) {
        console.error('❌ [Reminder] Failed to delete legacy reminder:', legacyError);
        return false;
      }
    }
  }

  async getUserReminders(userId: string, mode?: ReminderMode): Promise<Reminder[]> {
    try {
      if (!userId) {
        console.warn('❌ [Reminder] No userId provided');
        return [];
      }

      const cached = await this.getRemindersFromCache(userId, mode);
      if (cached.length > 0) {
        return cached;
      }

      const { where, query, collection, orderBy, getDocs, db } = await this.getFirestoreFunctions();
      
      const constraints = [where('userId', '==', userId)] as any[];
      if (mode) {
        constraints.push(where('mode', '==', mode));
      }

      const q = query(collection(db, 'reminders'), ...constraints, orderBy('nextDueDate', 'asc'));
      const snapshot = await getDocs(q);
      const reminders: Reminder[] = snapshot.docs.map((docSnap) => this.mapReminderDocument(docSnap.id, docSnap.data()));
      await this.cacheRemindersLocally(reminders);
      return reminders;
    } catch (error) {
      console.error('❌ [Reminder] Failed to load reminders:', error);
      return this.loadLegacyReminders(userId, mode);
    }
  }

  subscribeToReminders(
    userId: string,
    mode: ReminderMode | undefined,
    callback: (reminders: Reminder[]) => void
  ): () => void {
    // This needs to return synchronously, so we'll set up subscription asynchronously
    let unsubscribeFn: (() => void) | null = null;
    let isCleanedUp = false;
    
    (async () => {
      try {
        const { where, query, collection, orderBy, onSnapshot, db } = await this.getFirestoreFunctions();
        
        if (isCleanedUp) return;
        
        const constraints = [where('userId', '==', userId)] as any[];
        if (mode) {
          constraints.push(where('mode', '==', mode));
        }

        const q = query(collection(db, 'reminders'), ...constraints, orderBy('nextDueDate', 'asc'));
        let legacyUnsubscribe: (() => void) | null = null;
        const unsubscribe = onSnapshot(
          q,
          (snapshot) => {
            if (isCleanedUp) return;
            const reminders = snapshot.docs.map((docSnap) => this.mapReminderDocument(docSnap.id, docSnap.data()));
            this.cacheRemindersLocally(reminders);
            callback(reminders);
          },
          (error) => {
            console.error('❌ [Reminder] Subscription error:', error);
            if (!legacyUnsubscribe && !isCleanedUp) {
              legacyUnsubscribe = this.subscribeToLegacyReminders(userId, mode, callback);
            }
          }
        );
        unsubscribeFn = () => {
          unsubscribe();
          if (legacyUnsubscribe) {
            legacyUnsubscribe();
          }
        };
      } catch (error) {
        console.error('❌ [Reminder] Failed to subscribe:', error);
      }
    })();
    
    return () => {
      isCleanedUp = true;
      if (unsubscribeFn) {
        unsubscribeFn();
      }
    };
  }

  async getReminderStats(userId: string, mode?: ReminderMode): Promise<ReminderStats> {
    try {
      const reminders = await this.getUserReminders(userId, mode);
      const now = new Date();

      const activeReminders = reminders.filter((r) => r.isActive);
      const overdue = activeReminders.filter((r) => (r.nextDueDate || r.dueDate) < now);
      const upcoming = activeReminders.filter((r) => {
        const due = r.nextDueDate || r.dueDate;
        return due >= now && due <= new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      });

      const totalsByType = activeReminders.reduce((acc, reminder) => {
        acc[reminder.reminderType] = (acc[reminder.reminderType] || 0) + 1;
        return acc;
      }, {} as Record<ReminderType, number>);

      const upcomingAmount = upcoming.reduce((sum, reminder) => sum + (reminder.amount ?? 0), 0);

      return {
        total: reminders.length,
        active: activeReminders.length,
        overdue: overdue.length,
        upcoming: upcoming.length,
        upcomingAmount,
        totalsByType,
      };
    } catch (error) {
      console.error('❌ [Reminder] Failed to get stats:', error);
      return {
        total: 0,
        active: 0,
        overdue: 0,
        upcoming: 0,
        upcomingAmount: 0,
        totalsByType: {
          bill: 0,
          emi: 0,
          loan: 0,
          subscription: 0,
          insurance: 0,
          savings: 0,
          other: 0,
        },
      };
    }
  }

  async markAsCompleted(reminderId: string): Promise<boolean> {
    try {
      const reminders = await this.getRemindersFromCache('');
      const reminder = reminders.find((r) => r.id === reminderId);

      if (!reminder) {
        console.warn('❌ [Reminder] Reminder not found:', reminderId);
        return false;
      }

      const now = new Date();
      const updates: Partial<Reminder> = {
        lastCompletedDate: now,
        updatedAt: now,
      };

      if (reminder.frequency !== 'one_time') {
        updates.nextDueDate = this.calculateNextDueDate(reminder.nextDueDate || reminder.dueDate, reminder.frequency, reminder.customIntervalDays);
      } else {
        updates.isActive = false;
        updates.nextDueDate = reminder.nextDueDate;
      }

      const success = await this.updateReminder(reminderId, updates);
      if (!success) {
        await this.updateLegacyReminder(reminderId, updates);
      }

      const notificationService = await loadNotificationService();
      await notificationService.sendBillPaidNotification(
        reminder.userId,
        reminder.title,
        reminder.amount ?? 0
      );

      return true;
    } catch (error) {
      console.error('❌ [Reminder] Failed to mark as completed:', error);
      return false;
    }
  }

  async postponeReminder(reminderId: string, days: number = 3): Promise<boolean> {
    try {
      const reminders = await this.getRemindersFromCache('');
      const reminder = reminders.find((r) => r.id === reminderId);

      if (!reminder) {
        console.warn('❌ [Reminder] Reminder not found:', reminderId);
        return false;
      }

      const baseDate = reminder.nextDueDate || reminder.dueDate;
      const newDueDate = new Date(baseDate);
      newDueDate.setDate(newDueDate.getDate() + days);

      const success = await this.updateReminder(reminderId, {
        dueDate: newDueDate,
        nextDueDate: newDueDate,
      });
      if (!success) {
        await this.updateLegacyReminder(reminderId, {
          dueDate: newDueDate,
          nextDueDate: newDueDate,
        });
      }

      return true;
    } catch (error) {
      console.error('❌ [Reminder] Failed to postpone reminder:', error);
      return false;
    }
  }

  // Helpers
  private calculateNextDueDate(currentDate: Date, frequency: ReminderFrequency, customIntervalDays?: number): Date {
    if (frequency === 'one_time') {
      return currentDate;
    }

    const next = new Date(currentDate);
    switch (frequency) {
      case 'weekly':
        next.setDate(next.getDate() + 7);
        break;
      case 'biweekly':
        next.setDate(next.getDate() + 14);
        break;
      case 'monthly':
        next.setMonth(next.getMonth() + 1);
        break;
      case 'quarterly':
        next.setMonth(next.getMonth() + 3);
        break;
      case 'half_yearly':
        next.setMonth(next.getMonth() + 6);
        break;
      case 'yearly':
        next.setFullYear(next.getFullYear() + 1);
        break;
      case 'custom':
        next.setDate(next.getDate() + (customIntervalDays ?? 30));
        break;
    }
    return next;
  }

  private mapReminderDocument(id: string, data: any): Reminder {
    return {
      id,
      userId: data.userId,
      mode: data.mode ?? 'local',
      title: data.title,
      reminderType: data.reminderType ?? 'bill',
      description: data.description ?? undefined,
      amount: typeof data.amount === 'number' ? data.amount : undefined,
      currency: data.currency ?? undefined,
      merchant: data.merchant ?? undefined,
      notes: data.notes ?? undefined,
      dueDate: data.dueDate?.toDate?.() || new Date(),
      nextDueDate: data.nextDueDate?.toDate?.() || new Date(),
      frequency: data.frequency ?? 'one_time',
      customIntervalDays: data.customIntervalDays ?? undefined,
      reminderDays: Array.isArray(data.reminderDays) ? data.reminderDays : [7, 3, 1],
      isActive: data.isActive ?? true,
      autopayEnabled: data.autopayEnabled ?? false,
      lastCompletedDate: data.lastCompletedDate?.toDate?.() || undefined,
      linkedBudgetId: data.linkedBudgetId ?? undefined,
      linkedBudgetName: data.linkedBudgetName ?? undefined,
      createdAt: data.createdAt?.toDate?.() || new Date(),
      updatedAt: data.updatedAt?.toDate?.() || new Date(),
      notificationIds: data.notificationIds ?? [],
    };
  }

  private async mapReminderToLegacyFirebase(reminder: Reminder) {
    const { Timestamp, serverTimestamp } = await this.getFirestoreFunctions();
    return {
      userId: reminder.userId,
      title: reminder.title,
      amount: reminder.amount ?? 0,
      currency: reminder.currency ?? 'USD',
      category: reminder.reminderType === 'bill' ? 'utilities' : 'other',
      frequency: reminder.frequency,
      isActive: reminder.isActive,
      reminderDays: reminder.reminderDays,
      nextDueDate: Timestamp.fromDate(reminder.nextDueDate),
      notificationIds: reminder.notificationIds,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      dueDate: Timestamp.fromDate(reminder.dueDate),
      description: reminder.description ?? null,
      merchant: reminder.merchant ?? null,
      notes: reminder.notes ?? null,
      autopayEnabled: reminder.autopayEnabled ?? false,
      linkedBudgetId: reminder.linkedBudgetId ?? null,
      linkedBudgetName: reminder.linkedBudgetName ?? null,
    };
  }

  private async loadLegacyReminders(userId: string, mode?: ReminderMode): Promise<Reminder[]> {
    try {
      const { where, orderBy, query, collection, getDocs, db } = await this.getFirestoreFunctions();
      const constraints = [where('userId', '==', userId), orderBy('nextDueDate', 'asc')];
      const q = query(collection(db, 'billReminders'), ...constraints);
      const snapshot = await getDocs(q);
      const reminders: Reminder[] = snapshot.docs.map((docSnap) =>
        this.mapLegacyReminderDocument(docSnap.id, docSnap.data(), mode ?? 'local')
      );
      await this.cacheRemindersLocally(reminders);
      return reminders;
    } catch (legacyError) {
      console.error('❌ [Reminder] Failed to load legacy reminders:', legacyError);
      return [];
    }
  }

  private subscribeToLegacyReminders(
    userId: string,
    mode: ReminderMode | undefined,
    callback: (reminders: Reminder[]) => void
  ): () => void {
    // Legacy subscription needs to be async but return synchronously
    let unsubscribeFn: (() => void) | null = null;
    
    (async () => {
      try {
        const { where, query, collection, orderBy, onSnapshot, db } = await this.getFirestoreFunctions();
        const q = query(collection(db, 'billReminders'), where('userId', '==', userId), orderBy('nextDueDate', 'asc'));
        unsubscribeFn = onSnapshot(
          q,
          (snapshot) => {
            const reminders = snapshot.docs.map((docSnap) =>
              this.mapLegacyReminderDocument(docSnap.id, docSnap.data(), mode ?? 'local')
            );
            this.cacheRemindersLocally(reminders);
            callback(reminders);
          },
          (error) => {
            console.error('❌ [Reminder] Legacy subscription error:', error);
            callback([]);
          }
        );
      } catch (legacyError) {
        console.error('❌ [Reminder] Failed to subscribe (legacy):', legacyError);
      }
    })();
    
    return () => {
      if (unsubscribeFn) {
        unsubscribeFn();
      }
    };
  }

  private mapLegacyReminderDocument(id: string, data: any, mode: ReminderMode): Reminder {
    return {
      id,
      userId: data.userId,
      mode,
      title: data.title,
      reminderType: 'bill',
      description: data.description ?? undefined,
      amount: data.amount ?? undefined,
      currency: data.currency ?? undefined,
      merchant: data.merchant ?? undefined,
      notes: data.notes ?? undefined,
      dueDate: data.dueDate?.toDate?.() || new Date(),
      nextDueDate: data.nextDueDate?.toDate?.() || new Date(),
      frequency: data.frequency ?? 'monthly',
      customIntervalDays: undefined,
      reminderDays: Array.isArray(data.reminderDays) ? data.reminderDays : [7, 3, 1],
      isActive: data.isActive ?? true,
      autopayEnabled: data.autopayEnabled ?? false,
      lastCompletedDate: data.lastPaidDate?.toDate?.() || undefined,
      linkedBudgetId: data.linkedBudgetId ?? undefined,
      linkedBudgetName: data.linkedBudgetName ?? undefined,
      createdAt: data.createdAt?.toDate?.() || new Date(),
      updatedAt: data.updatedAt?.toDate?.() || new Date(),
      notificationIds: data.notificationIds ?? [],
    };
  }

  private async updateLegacyReminder(reminderId: string, updates: Partial<Reminder>): Promise<boolean> {
    try {
      const { updateDoc, doc: firestoreDoc, db } = await this.getFirestoreFunctions();
      await updateDoc(firestoreDoc(db, 'billReminders', reminderId), updates);
      return true;
    } catch (legacyError) {
      console.error('❌ [Reminder] Failed to update legacy reminder:', legacyError);
      return false;
    }
  }

  private async scheduleReminderNotifications(reminderId: string, reminder: Reminder) {
    try {
      // For now we rely on NotificationService to create a generic reminder notification
      const daysUntilDue = Math.ceil(
        (reminder.nextDueDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      );

      const notificationService = await loadNotificationService();
      await notificationService.sendBillReminderNotification(
        reminder.userId,
        reminder.title,
        reminder.amount ?? 0,
        daysUntilDue,
        reminder.nextDueDate
      );
    } catch (error) {
      console.error('❌ [Reminder] Failed to schedule notifications:', error);
    }
  }

  private async cacheReminderLocally(reminder: Reminder): Promise<void> {
    try {
      const cached = await this.getRemindersFromCache('');
      const index = cached.findIndex((r) => r.id === reminder.id);
      if (index !== -1) {
        cached[index] = reminder;
      } else {
        cached.push(reminder);
      }
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(cached));
    } catch (error) {
      console.error('❌ [Reminder] Failed to cache reminder:', error);
    }
  }

  private async cacheRemindersLocally(reminders: Reminder[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(reminders));
    } catch (error) {
      console.error('❌ [Reminder] Failed to cache reminders:', error);
    }
  }

  private async getRemindersFromCache(userId: string, mode?: ReminderMode): Promise<Reminder[]> {
    try {
      const cached = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!cached) return [];

      const parsed = JSON.parse(cached) as Reminder[];
      return parsed
        .filter((r) => (!userId || r.userId === userId) && (!mode || r.mode === mode))
        .map((r) => ({
          ...r,
          dueDate: new Date(r.dueDate),
          nextDueDate: new Date(r.nextDueDate),
          createdAt: new Date(r.createdAt),
          updatedAt: new Date(r.updatedAt),
          lastCompletedDate: r.lastCompletedDate ? new Date(r.lastCompletedDate) : undefined,
        }));
    } catch (error) {
      console.error('❌ [Reminder] Failed to get from cache:', error);
      return [];
    }
  }
}

export const reminderService = ReminderService.getInstance();
export default reminderService;

