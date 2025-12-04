// Payment Reminder Service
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
import * as Notifications from 'expo-notifications';
import { NotificationService } from './notificationService';

export interface PaymentReminder {
  id: string;
  expenseId: string;
  userId: string; // Who owes the money
  creditorId: string; // Who is owed the money
  amount: number;
  currency: string;
  reminderDate: Date;
  urgency: 'gentle' | 'normal' | 'urgent';
  customMessage?: string;
  status: 'pending' | 'sent' | 'completed' | 'cancelled';
  autoRemind: boolean;
  frequency?: 'once' | 'daily' | 'weekly';
  lastSent?: Date;
  createdAt: Date;
}

export interface ReminderSettings {
  enabled: boolean;
  defaultUrgency: 'gentle' | 'normal' | 'urgent';
  autoRemindThreshold: number; // Amount threshold for auto-reminders
  defaultReminderDays: number; // Days after expense creation
  quietHoursStart?: string; // HH:MM format
  quietHoursEnd?: string; // HH:MM format
}

class PaymentReminderService {
  private static instance: PaymentReminderService;
  private activeReminders: Map<string, PaymentReminder> = new Map();

  private constructor() {
    this.initializeNotifications();
  }

  public static getInstance(): PaymentReminderService {
    if (!PaymentReminderService.instance) {
      PaymentReminderService.instance = new PaymentReminderService();
    }
    return PaymentReminderService.instance;
  }

  private async initializeNotifications() {
    try {
      await Notifications.requestPermissionsAsync();
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to initialize notifications:', error);
    }
  }

  /**
   * Schedule a payment reminder
   */
  async scheduleReminder(
    reminderData: Omit<PaymentReminder, 'id' | 'status' | 'createdAt'>
  ): Promise<string | null> {
    try {
      if (!reminderData.userId || !reminderData.creditorId || !reminderData.amount) {
        console.warn('❌ [PaymentReminder] Invalid reminder data');
        return null;
      }

      const reminder: Omit<PaymentReminder, 'id'> = {
        ...reminderData,
        status: 'pending',
        createdAt: new Date(),
      };

      const docRef = await addDoc(collection(db, 'paymentReminders'), {
        ...reminder,
        reminderDate: reminderData.reminderDate,
        createdAt: serverTimestamp(),
      });

      // Schedule local notification
      await this.scheduleLocalNotification(
        { ...reminder, id: docRef.id },
        reminderData.reminderDate
      );

      console.log('✅ [PaymentReminder] Reminder scheduled:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to schedule reminder:', error);
      return null;
    }
  }

  /**
   * Send a gentle payment reminder
   */
  async sendGentleReminder(
    userId: string,
    creditorId: string,
    creditorName: string,
    amount: number,
    currency: string = 'USD'
  ): Promise<boolean> {
    try {
      const message = this.generateReminderMessage(
        amount,
        currency,
        creditorName,
        'gentle'
      );

      // Send notification
      await NotificationService.scheduleLocalNotification({
        title: '💙 Friendly Reminder',
        body: message,
        data: {
          type: 'payment_reminder',
          userId,
          creditorId,
          amount,
          urgency: 'gentle',
        },
        sound: true,
        priority: 'normal',
      });

      // Save to Firebase
      await NotificationService.createNotificationDocument(
        userId,
        'payment',
        '💙 Friendly Reminder',
        message,
        {
          type: 'payment_reminder',
          creditorId,
          amount,
          urgency: 'gentle',
        }
      );

      console.log('✅ [PaymentReminder] Gentle reminder sent');
      return true;
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to send gentle reminder:', error);
      return false;
    }
  }

  /**
   * Send an urgent payment reminder
   */
  async sendUrgentReminder(
    userId: string,
    creditorId: string,
    creditorName: string,
    amount: number,
    daysOverdue: number,
    currency: string = 'USD'
  ): Promise<boolean> {
    try {
      const message = this.generateUrgentMessage(
        amount,
        currency,
        creditorName,
        daysOverdue
      );

      await NotificationService.scheduleLocalNotification({
        title: '⚠️ Payment Overdue',
        body: message,
        data: {
          type: 'payment_reminder',
          userId,
          creditorId,
          amount,
          urgency: 'urgent',
          daysOverdue,
        },
        sound: true,
        priority: 'high',
      });

      await NotificationService.createNotificationDocument(
        userId,
        'payment',
        '⚠️ Payment Overdue',
        message,
        {
          type: 'payment_reminder',
          creditorId,
          amount,
          urgency: 'urgent',
          daysOverdue,
        }
      );

      console.log('✅ [PaymentReminder] Urgent reminder sent');
      return true;
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to send urgent reminder:', error);
      return false;
    }
  }

  /**
   * Auto-schedule reminders for pending payments
   */
  async autoScheduleReminders(
    userId: string,
    expenses: any[],
    settings: ReminderSettings
  ): Promise<void> {
    try {
      if (!settings.enabled) return;

      for (const expense of expenses) {
        // Check if user owes money and amount exceeds threshold
        const userShare = this.calculateUserShare(expense, userId);
        const isPaidByUser = expense.paidBy === userId;

        if (!isPaidByUser && userShare > 0 && userShare >= settings.autoRemindThreshold) {
          // Calculate reminder date
          const reminderDate = new Date();
          reminderDate.setDate(reminderDate.getDate() + settings.defaultReminderDays);

          // Check if reminder already exists
          const existingReminder = await this.getReminderForExpense(
            expense.id,
            userId
          );

          if (!existingReminder) {
            await this.scheduleReminder({
              expenseId: expense.id,
              userId,
              creditorId: expense.paidBy,
              amount: userShare,
              currency: expense.currency || 'USD',
              reminderDate,
              urgency: settings.defaultUrgency,
              autoRemind: true,
              frequency: 'once',
            });
          }
        }
      }

      console.log('✅ [PaymentReminder] Auto-reminders scheduled');
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to auto-schedule reminders:', error);
    }
  }

  /**
   * Get all reminders for a user
   */
  async getUserReminders(userId: string): Promise<PaymentReminder[]> {
    try {
      const q = query(
        collection(db, 'paymentReminders'),
        where('userId', '==', userId),
        where('status', '==', 'pending'),
        orderBy('reminderDate', 'asc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(
        (doc) =>
          ({
            id: doc.id,
            ...doc.data(),
            reminderDate: doc.data().reminderDate?.toDate?.() || new Date(),
            lastSent: doc.data().lastSent?.toDate?.(),
            createdAt: doc.data().createdAt?.toDate?.() || new Date(),
          } as PaymentReminder)
      );
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to get reminders:', error);
      return [];
    }
  }

  /**
   * Cancel a reminder
   */
  async cancelReminder(reminderId: string): Promise<boolean> {
    try {
      await updateDoc(doc(db, 'paymentReminders', reminderId), {
        status: 'cancelled',
      });

      // Cancel local notification
      await this.cancelLocalNotification(reminderId);

      console.log('✅ [PaymentReminder] Reminder cancelled:', reminderId);
      return true;
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to cancel reminder:', error);
      return false;
    }
  }

  /**
   * Mark reminder as completed
   */
  async completeReminder(reminderId: string): Promise<boolean> {
    try {
      await updateDoc(doc(db, 'paymentReminders', reminderId), {
        status: 'completed',
      });

      console.log('✅ [PaymentReminder] Reminder completed:', reminderId);
      return true;
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to complete reminder:', error);
      return false;
    }
  }

  /**
   * Subscribe to user reminders
   */
  subscribeToUserReminders(
    userId: string,
    callback: (reminders: PaymentReminder[]) => void
  ): () => void {
    try {
      const q = query(
        collection(db, 'paymentReminders'),
        where('userId', '==', userId),
        where('status', '==', 'pending'),
        orderBy('reminderDate', 'asc')
      );

      return onSnapshot(
        q,
        (snapshot) => {
          const reminders: PaymentReminder[] = snapshot.docs.map(
            (doc) =>
              ({
                id: doc.id,
                ...doc.data(),
                reminderDate: doc.data().reminderDate?.toDate?.() || new Date(),
                lastSent: doc.data().lastSent?.toDate?.(),
                createdAt: doc.data().createdAt?.toDate?.() || new Date(),
              } as PaymentReminder)
          );

          callback(reminders);
        },
        (error) => {
          console.error('❌ [PaymentReminder] Subscription error:', error);
          callback([]);
        }
      );
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to subscribe:', error);
      return () => {};
    }
  }

  // ===== PRIVATE HELPER METHODS =====

  private async scheduleLocalNotification(
    reminder: PaymentReminder,
    triggerDate: Date
  ): Promise<void> {
    try {
      const message = this.generateReminderMessage(
        reminder.amount,
        reminder.currency,
        '', // creditorName will be resolved from expense
        reminder.urgency
      );

      const trigger = {
        date: triggerDate,
      };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: this.getReminderTitle(reminder.urgency),
          body: message,
          data: {
            reminderId: reminder.id,
            type: 'payment_reminder',
          },
          sound: true,
        },
        trigger,
        identifier: reminder.id,
      });

      console.log('✅ [PaymentReminder] Local notification scheduled');
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to schedule local notification:', error);
    }
  }

  private async cancelLocalNotification(reminderId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(reminderId);
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to cancel local notification:', error);
    }
  }

  private generateReminderMessage(
    amount: number,
    currency: string,
    creditorName: string,
    urgency: 'gentle' | 'normal' | 'urgent'
  ): string {
    const formattedAmount = `${currency} ${amount.toFixed(2)}`;

    switch (urgency) {
      case 'gentle':
        return `Hey! Just a friendly reminder that you owe ${creditorName} ${formattedAmount}. No rush! 😊`;
      case 'normal':
        return `Reminder: You owe ${creditorName} ${formattedAmount}. Consider settling up when convenient.`;
      case 'urgent':
        return `Important: You owe ${creditorName} ${formattedAmount}. Please settle up soon.`;
      default:
        return `You owe ${creditorName} ${formattedAmount}.`;
    }
  }

  private generateUrgentMessage(
    amount: number,
    currency: string,
    creditorName: string,
    daysOverdue: number
  ): string {
    const formattedAmount = `${currency} ${amount.toFixed(2)}`;
    return `Your payment of ${formattedAmount} to ${creditorName} is ${daysOverdue} days overdue. Please settle up as soon as possible.`;
  }

  private getReminderTitle(urgency: 'gentle' | 'normal' | 'urgent'): string {
    switch (urgency) {
      case 'gentle':
        return '💙 Friendly Reminder';
      case 'normal':
        return '⏰ Payment Reminder';
      case 'urgent':
        return '⚠️ Payment Overdue';
      default:
        return 'Payment Reminder';
    }
  }

  private calculateUserShare(expense: any, userId: string): number {
    if (!expense.splitBetween || !expense.splitBetween.includes(userId)) {
      return 0;
    }

    if (expense.splitMethod === 'custom' && expense.splitAmounts) {
      return expense.splitAmounts[userId] || 0;
    } else if (expense.splitMethod === 'percentage' && expense.splitPercentages) {
      return (expense.amount * (expense.splitPercentages[userId] || 0)) / 100;
    } else {
      // Equal split
      return expense.amount / expense.splitBetween.length;
    }
  }

  private async getReminderForExpense(
    expenseId: string,
    userId: string
  ): Promise<PaymentReminder | null> {
    try {
      const q = query(
        collection(db, 'paymentReminders'),
        where('expenseId', '==', expenseId),
        where('userId', '==', userId),
        where('status', '==', 'pending')
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;

      const doc = snapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
        reminderDate: doc.data().reminderDate?.toDate?.() || new Date(),
        lastSent: doc.data().lastSent?.toDate?.(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date(),
      } as PaymentReminder;
    } catch (error) {
      console.error('❌ [PaymentReminder] Failed to get reminder for expense:', error);
      return null;
    }
  }
}

export const paymentReminderService = PaymentReminderService.getInstance();
export default paymentReminderService;

