/**
 * ✅ CONVERTED: From services/reminderService.ts
 * Reminder management hook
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

const db = getFirestore();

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

export function useReminders(userId: string, mode?: ReminderMode) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);

  // Load reminders
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const remindersRef = collection(db, 'reminders');
    let q = query(
      remindersRef,
      where('userId', '==', userId),
      where('isActive', '==', true),
      orderBy('dueDate', 'asc')
    );

    if (mode) {
      q = query(q, where('mode', '==', mode));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reminderList: Reminder[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        reminderList.push({
          id: doc.id,
          ...data,
          dueDate: data.dueDate?.toDate() || new Date(),
          nextDueDate: data.nextDueDate?.toDate() || new Date(),
          lastCompletedDate: data.lastCompletedDate?.toDate(),
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as Reminder);
      });
      setReminders(reminderList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userId, mode]);

  // Create reminder
  const createReminder = useCallback(async (
    reminderData: Omit<Reminder, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'notificationIds' | 'nextDueDate'>
  ): Promise<string | null> => {
    try {
      if (!userId || !reminderData.title) {
        return null;
      }

      const reminder: Omit<Reminder, 'id'> = {
        ...reminderData,
        userId,
        nextDueDate: reminderData.dueDate,
        notificationIds: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const docRef = await addDoc(collection(db, 'reminders'), {
        ...reminder,
        dueDate: reminderData.dueDate,
        nextDueDate: reminderData.dueDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return docRef.id;
    } catch (error) {
      console.error('Failed to create reminder:', error);
      return null;
    }
  }, [userId]);

  // Update reminder
  const updateReminder = useCallback(async (
    reminderId: string,
    updates: Partial<Reminder>
  ) => {
    try {
      const reminderRef = doc(db, 'reminders', reminderId);
      await updateDoc(reminderRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Failed to update reminder:', error);
    }
  }, []);

  // Delete reminder
  const deleteReminder = useCallback(async (reminderId: string) => {
    try {
      const reminderRef = doc(db, 'reminders', reminderId);
      await deleteDoc(reminderRef);
    } catch (error) {
      console.error('Failed to delete reminder:', error);
    }
  }, []);

  // Mark as completed
  const markCompleted = useCallback(async (reminderId: string) => {
    try {
      const reminderRef = doc(db, 'reminders', reminderId);
      await updateDoc(reminderRef, {
        lastCompletedDate: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Failed to mark reminder completed:', error);
    }
  }, []);

  return {
    reminders,
    loading,
    createReminder,
    updateReminder,
    deleteReminder,
    markCompleted,
    upcomingReminders: reminders.filter(r => r.dueDate > new Date()),
    overdueReminders: reminders.filter(r => r.dueDate < new Date() && r.isActive),
  };
}

