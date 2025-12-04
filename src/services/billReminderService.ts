// Bill Reminder Management Service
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
  Timestamp,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { NotificationService } from './notificationService';

export interface BillReminder {
  id: string;
  userId: string;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  category: 'utilities' | 'rent' | 'insurance' | 'subscription' | 'loan' | 'credit_card' | 'other';
  dueDate: Date;
  frequency: 'monthly' | 'quarterly' | 'yearly' | 'weekly' | 'one_time';
  isActive: boolean;
  reminderDays: number[]; // Days before due date to send reminders (e.g., [7, 3, 1])
  lastPaidDate?: Date;
  nextDueDate: Date;
  paymentMethod?: string;
  merchant?: string;
  accountNumber?: string; // Last 4 digits
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  notificationIds: string[]; // Expo notification IDs
}

export interface BillReminderStats {
  totalBills: number;
  activeBills: number;
  overdueBills: number;
  upcomingBills: number;
  totalMonthlyAmount: number;
  categoryBreakdown: Record<string, number>;
}

class BillReminderService {
  private static instance: BillReminderService;
  private reminders: BillReminder[] = [];
  private readonly STORAGE_KEY = 'bill_reminders';

  private constructor() {}

  public static getInstance(): BillReminderService {
    if (!BillReminderService.instance) {
      BillReminderService.instance = new BillReminderService();
    }
    return BillReminderService.instance;
  }

  /**
   * Create a new bill reminder
   */
  async createReminder(
    userId: string,
    reminderData: Omit<BillReminder, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'notificationIds'>
  ): Promise<string | null> {
    try {
      if (!userId || !reminderData.title || !reminderData.amount) {
        console.warn('❌ [BillReminder] Invalid input data');
        return null;
      }

      const reminder: Omit<BillReminder, 'id'> = {
        ...reminderData,
        userId,
        notificationIds: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Calculate next due date
      reminder.nextDueDate = this.calculateNextDueDate(reminder.dueDate, reminder.frequency);

      // Save to Firebase - ensure all fields are properly defined
      const firebaseData: any = {
        userId: reminder.userId,
        title: reminder.title,
        amount: reminder.amount,
        currency: reminder.currency,
        category: reminder.category,
        frequency: reminder.frequency,
        isActive: reminder.isActive,
        reminderDays: reminder.reminderDays,
        nextDueDate: serverTimestamp(),
        notificationIds: reminder.notificationIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        dueDate: serverTimestamp(),
      };

      // Only add optional fields if they have values
      if (reminder.description) {
        firebaseData.description = reminder.description;
      }
      if (reminder.lastPaidDate) {
        firebaseData.lastPaidDate = serverTimestamp();
      }
      if (reminder.paymentMethod) {
        firebaseData.paymentMethod = reminder.paymentMethod;
      }
      if (reminder.merchant) {
        firebaseData.merchant = reminder.merchant;
      }
      if (reminder.accountNumber) {
        firebaseData.accountNumber = reminder.accountNumber;
      }
      if (reminder.notes) {
        firebaseData.notes = reminder.notes;
      }

      const docRef = await addDoc(collection(db, 'billReminders'), firebaseData);

      // Schedule notifications
      await this.scheduleReminderNotifications(docRef.id, reminder);

      // Cache locally
      await this.cacheReminderLocally({ ...reminder, id: docRef.id });

      console.log('✅ [BillReminder] Reminder created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ [BillReminder] Failed to create reminder:', error);
      return null;
    }
  }

  /**
   * Get all reminders for a user
   */
  async getUserReminders(userId: string): Promise<BillReminder[]> {
    try {
      if (!userId) {
        console.warn('❌ [BillReminder] No userId provided');
        return [];
      }

      // Try cache first
      const cached = await this.getRemindersFromCache(userId);
      if (cached.length > 0) {
        return cached;
      }

      // Fetch from Firebase
      const q = query(
        collection(db, 'billReminders'),
        where('userId', '==', userId),
        orderBy('nextDueDate', 'asc')
      );

      const snapshot = await getDocs(q);
      const reminders: BillReminder[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate?.() || new Date(),
        dueDate: doc.data().dueDate?.toDate?.() || new Date(),
        nextDueDate: doc.data().nextDueDate?.toDate?.() || new Date(),
        lastPaidDate: doc.data().lastPaidDate?.toDate?.() || undefined,
      } as BillReminder));

      // Cache locally
      await this.cacheRemindersLocally(reminders);

      return reminders;
    } catch (error) {
      console.error('❌ [BillReminder] Failed to get reminders:', error);
      return [];
    }
  }

  /**
   * Mark a bill as paid and reschedule if recurring
   */
  async markAsPaid(reminderId: string, paidAmount?: number): Promise<boolean> {
    try {
      const reminders = await this.getRemindersFromCache('');
      const reminder = reminders.find((r) => r.id === reminderId);

      if (!reminder) {
        console.warn('❌ [BillReminder] Reminder not found:', reminderId);
        return false;
      }

      const now = new Date();
      const updates: Partial<BillReminder> = {
        lastPaidDate: now,
        updatedAt: now,
      };

      // If recurring, calculate next due date
      if (reminder.frequency !== 'one_time') {
        updates.nextDueDate = this.calculateNextDueDate(reminder.nextDueDate, reminder.frequency);
        
        // Cancel old notifications and schedule new ones
        await this.cancelReminderNotifications(reminderId);
        await this.scheduleReminderNotifications(reminderId, { ...reminder, ...updates });
      } else {
        // One-time bill - mark as inactive
        updates.isActive = false;
        await this.cancelReminderNotifications(reminderId);
      }

      // Update in Firebase
      await updateDoc(doc(db, 'billReminders', reminderId), {
        ...updates,
        updatedAt: serverTimestamp(),
        lastPaidDate: serverTimestamp(),
        nextDueDate: updates.nextDueDate ? serverTimestamp() : null,
      });

      // Update local cache
      const updatedReminder = { ...reminder, ...updates };
      await this.cacheReminderLocally(updatedReminder);

      // Send payment confirmation notification
      await NotificationService.sendBillPaidNotification(
        reminder.userId,
        reminder.title,
        paidAmount || reminder.amount
      );

      console.log('✅ [BillReminder] Marked as paid:', reminderId);
      return true;
    } catch (error) {
      console.error('❌ [BillReminder] Failed to mark as paid:', error);
      return false;
    }
  }

  /**
   * Update an existing reminder
   */
  async updateReminder(
    reminderId: string,
    updates: Partial<BillReminder>
  ): Promise<boolean> {
    try {
      // Cancel existing notifications
      await this.cancelReminderNotifications(reminderId);

      // Update in Firebase
      await updateDoc(doc(db, 'billReminders', reminderId), {
        ...updates,
        updatedAt: serverTimestamp(),
        nextDueDate: updates.nextDueDate ? serverTimestamp() : null,
        lastPaidDate: updates.lastPaidDate ? serverTimestamp() : null,
      });

      // Update local cache
      const reminders = await this.getRemindersFromCache('');
      const index = reminders.findIndex((r) => r.id === reminderId);
      if (index !== -1) {
        reminders[index] = { ...reminders[index], ...updates };
        await this.cacheRemindersLocally(reminders);
      }

      // Schedule new notifications if active
      if (updates.isActive !== false) {
        const updatedReminder = reminders[index];
        await this.scheduleReminderNotifications(reminderId, updatedReminder);
      }

      console.log('✅ [BillReminder] Reminder updated:', reminderId);
      return true;
    } catch (error) {
      console.error('❌ [BillReminder] Failed to update reminder:', error);
      return false;
    }
  }

  /**
   * Delete a reminder
   */
  async deleteReminder(reminderId: string): Promise<boolean> {
    try {
      // Cancel notifications
      await this.cancelReminderNotifications(reminderId);

      // Delete from Firebase
      await deleteDoc(doc(db, 'billReminders', reminderId));

      // Remove from local cache
      const reminders = await this.getRemindersFromCache('');
      const filtered = reminders.filter((r) => r.id !== reminderId);
      await this.cacheRemindersLocally(filtered);

      console.log('✅ [BillReminder] Reminder deleted:', reminderId);
      return true;
    } catch (error) {
      console.error('❌ [BillReminder] Failed to delete reminder:', error);
      return false;
    }
  }

  /**
   * Get reminder statistics
   */
  async getReminderStats(userId: string): Promise<BillReminderStats> {
    try {
      const reminders = await this.getUserReminders(userId);
      const now = new Date();

      const activeReminders = reminders.filter((r) => r.isActive);
      const overdueReminders = activeReminders.filter((r) => r.nextDueDate < now);
      const upcomingReminders = activeReminders.filter(
        (r) => r.nextDueDate >= now && r.nextDueDate <= new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
      );

      const totalMonthlyAmount = activeReminders.reduce((sum, r) => {
        const monthlyAmount = this.getMonthlyAmount(r.amount, r.frequency);
        return sum + monthlyAmount;
      }, 0);

      const categoryBreakdown: Record<string, number> = {};
      activeReminders.forEach((r) => {
        categoryBreakdown[r.category] = (categoryBreakdown[r.category] || 0) + 1;
      });

      return {
        totalBills: reminders.length,
        activeBills: activeReminders.length,
        overdueBills: overdueReminders.length,
        upcomingBills: upcomingReminders.length,
        totalMonthlyAmount,
        categoryBreakdown,
      };
    } catch (error) {
      console.error('❌ [BillReminder] Failed to get stats:', error);
      return {
        totalBills: 0,
        activeBills: 0,
        overdueBills: 0,
        upcomingBills: 0,
        totalMonthlyAmount: 0,
        categoryBreakdown: {},
      };
    }
  }

  /**
   * Subscribe to reminder changes
   */
  subscribeToUserReminders(
    userId: string,
    callback: (reminders: BillReminder[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, 'billReminders'),
        where('userId', '==', userId),
        orderBy('nextDueDate', 'asc')
      );

      return onSnapshot(
        q,
        (snapshot) => {
          const reminders: BillReminder[] = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate?.() || new Date(),
            updatedAt: doc.data().updatedAt?.toDate?.() || new Date(),
            dueDate: doc.data().dueDate?.toDate?.() || new Date(),
            nextDueDate: doc.data().nextDueDate?.toDate?.() || new Date(),
            lastPaidDate: doc.data().lastPaidDate?.toDate?.() || undefined,
          } as BillReminder));

          // Cache locally
          this.cacheRemindersLocally(reminders);

          callback(reminders);
        },
        (error) => {
          console.error('❌ [BillReminder] Subscription error:', error);
          callback([]);
        }
      );
    } catch (error) {
      console.error('❌ [BillReminder] Failed to subscribe:', error);
      return () => {};
    }
  }

  /**
   * Create default reminders for new users
   */
  async createDefaultReminders(userId: string): Promise<void> {
    try {
      const defaultReminders: Omit<
        BillReminder,
        'id' | 'userId' | 'createdAt' | 'updatedAt' | 'notificationIds'
      >[] = [
        {
          title: 'Rent Payment',
          description: 'Monthly rent payment',
          amount: 1200,
          currency: 'USD',
          category: 'rent',
          dueDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1),
          frequency: 'monthly',
          isActive: true,
          reminderDays: [7, 3, 1],
          merchant: 'Landlord',
        },
        {
          title: 'Electricity Bill',
          description: 'Monthly electricity bill',
          amount: 85,
          currency: 'USD',
          category: 'utilities',
          dueDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 15),
          frequency: 'monthly',
          isActive: true,
          reminderDays: [7, 3, 1],
          merchant: 'Electric Company',
        },
        {
          title: 'Phone Bill',
          description: 'Monthly phone service',
          amount: 65,
          currency: 'USD',
          category: 'utilities',
          dueDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 20),
          frequency: 'monthly',
          isActive: true,
          reminderDays: [7, 3, 1],
          merchant: 'Phone Carrier',
        },
      ];

      for (const reminder of defaultReminders) {
        await this.createReminder(userId, reminder);
      }

      console.log('✅ [BillReminder] Default reminders created');
    } catch (error) {
      console.error('❌ [BillReminder] Failed to create defaults:', error);
    }
  }

  // ===== PRIVATE HELPER METHODS =====

  private calculateNextDueDate(currentDate: Date, frequency: string): Date {
    const nextDate = new Date(currentDate);
    
    switch (frequency) {
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
      case 'quarterly':
        nextDate.setMonth(nextDate.getMonth() + 3);
        break;
      case 'yearly':
        nextDate.setFullYear(nextDate.getFullYear() + 1);
        break;
      default:
        // one_time - return same date
        break;
    }
    
    return nextDate;
  }

  private getMonthlyAmount(amount: number, frequency: string): number {
    switch (frequency) {
      case 'weekly':
        return amount * 4.33; // Average weeks per month
      case 'monthly':
        return amount;
      case 'quarterly':
        return amount / 3;
      case 'yearly':
        return amount / 12;
      default:
        return amount;
    }
  }

  private async scheduleReminderNotifications(reminderId: string, reminder: BillReminder): Promise<void> {
    try {
      if (!reminder.isActive) return;

      const notificationIds: string[] = [];
      const dueDate = new Date(reminder.nextDueDate);

      for (const daysBefore of reminder.reminderDays) {
        const reminderDate = new Date(dueDate);
        reminderDate.setDate(reminderDate.getDate() - daysBefore);

        // Only schedule if reminder date is in the future
        if (reminderDate > new Date()) {
          const notificationId = await Notifications.scheduleNotificationAsync({
            content: {
              title: `💰 Bill Reminder: ${reminder.title}`,
              body: `$${reminder.amount} due in ${daysBefore} day${daysBefore > 1 ? 's' : ''}`,
              data: {
                reminderId,
                type: 'bill_reminder',
                amount: reminder.amount,
                dueDate: dueDate.toISOString(),
              },
            },
            trigger: reminderDate,
          });

          notificationIds.push(notificationId);
        }
      }

      // Update reminder with notification IDs
      await updateDoc(doc(db, 'billReminders', reminderId), {
        notificationIds,
        updatedAt: serverTimestamp(),
      });

      console.log('✅ [BillReminder] Notifications scheduled:', notificationIds.length);
    } catch (error) {
      console.error('❌ [BillReminder] Failed to schedule notifications:', error);
    }
  }

  private async cancelReminderNotifications(reminderId: string): Promise<void> {
    try {
      const reminders = await this.getRemindersFromCache('');
      const reminder = reminders.find((r) => r.id === reminderId);

      if (reminder && reminder.notificationIds.length > 0) {
        for (const notificationId of reminder.notificationIds) {
          await Notifications.cancelScheduledNotificationAsync(notificationId);
        }

        // Clear notification IDs
        await updateDoc(doc(db, 'billReminders', reminderId), {
          notificationIds: [],
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('❌ [BillReminder] Failed to cancel notifications:', error);
    }
  }

  private async cacheReminderLocally(reminder: BillReminder): Promise<void> {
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
      console.error('❌ [BillReminder] Failed to cache reminder:', error);
    }
  }

  private async cacheRemindersLocally(reminders: BillReminder[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(reminders));
    } catch (error) {
      console.error('❌ [BillReminder] Failed to cache reminders:', error);
    }
  }

  private async getRemindersFromCache(userId: string): Promise<BillReminder[]> {
    try {
      const cached = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!cached) return [];

      const parsed = JSON.parse(cached) as BillReminder[];
      
      // Filter by userId if provided
      const filtered = userId ? parsed.filter((r) => r.userId === userId) : parsed;
      
      // Parse dates
      return filtered.map((r) => ({
        ...r,
        createdAt: new Date(r.createdAt),
        updatedAt: new Date(r.updatedAt),
        dueDate: new Date(r.dueDate),
        nextDueDate: new Date(r.nextDueDate),
        lastPaidDate: r.lastPaidDate ? new Date(r.lastPaidDate) : undefined,
      }));
    } catch (error) {
      console.error('❌ [BillReminder] Failed to get from cache:', error);
      return [];
    }
  }
}

export const billReminderService = BillReminderService.getInstance();
export default billReminderService;
