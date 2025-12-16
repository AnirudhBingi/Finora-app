/**
 * ✅ CONVERTED: From services/paymentReminderService.ts
 * Payment reminder management hook
 */

import { useState, useEffect, useCallback } from 'react';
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
  Unsubscribe,
} from 'firebase/firestore';
import { getFirestore } from '../lib/firebase';
import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';

const db = getFirestore();

export interface PaymentReminder {
  id: string;
  expenseId: string;
  userId: string;
  creditorId: string;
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

export function usePaymentReminders(userId: string) {
  const [reminders, setReminders] = useState<PaymentReminder[]>([]);
  const [loading, setLoading] = useState(true);

  // Load reminders
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const remindersRef = collection(db, 'paymentReminders');
    const q = query(
      remindersRef,
      where('userId', '==', userId),
      where('status', '!=', 'cancelled'),
      orderBy('reminderDate', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reminderList: PaymentReminder[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        reminderList.push({
          id: doc.id,
          ...data,
          reminderDate: data.reminderDate?.toDate() || new Date(),
          lastSent: data.lastSent?.toDate(),
          createdAt: data.createdAt?.toDate() || new Date(),
        } as PaymentReminder);
      });
      setReminders(reminderList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userId]);

  // Schedule reminder
  const scheduleReminder = useCallback(async (
    reminderData: Omit<PaymentReminder, 'id' | 'status' | 'createdAt'>
  ): Promise<string | null> => {
    try {
      if (!reminderData.userId || !reminderData.creditorId || !reminderData.amount) {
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
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Payment Reminder',
          body: `You owe ${reminderData.amount} ${reminderData.currency}`,
          data: { reminderId: docRef.id, expenseId: reminderData.expenseId },
        },
        trigger: reminderData.reminderDate
          ? {
              type: SchedulableTriggerInputTypes.DATE,
              date: reminderData.reminderDate,
            }
          : null,
      });

      return docRef.id;
    } catch (error) {
      console.error('Failed to schedule reminder:', error);
      return null;
    }
  }, []);

  // Cancel reminder
  const cancelReminder = useCallback(async (reminderId: string) => {
    try {
      const reminderRef = doc(db, 'paymentReminders', reminderId);
      await updateDoc(reminderRef, {
        status: 'cancelled',
      });
    } catch (error) {
      console.error('Failed to cancel reminder:', error);
    }
  }, []);

  // Mark as completed
  const markCompleted = useCallback(async (reminderId: string) => {
    try {
      const reminderRef = doc(db, 'paymentReminders', reminderId);
      await updateDoc(reminderRef, {
        status: 'completed',
      });
    } catch (error) {
      console.error('Failed to mark reminder completed:', error);
    }
  }, []);

  return {
    reminders,
    loading,
    scheduleReminder,
    cancelReminder,
    markCompleted,
    pendingReminders: reminders.filter(r => r.status === 'pending'),
    upcomingReminders: reminders.filter(r => 
      r.status === 'pending' && r.reminderDate > new Date()
    ),
  };
}
