/**
 * @fileoverview Notification Feature Operations
 */

import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  getDocs,
  query,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { getFirestore } from "../../lib/firebase";
import { sanitizeForFirestore } from "../../utils/firestoreSanitizer";

const db = getFirestore();

export const notificationOperations = {
  async createNotification(notification: any): Promise<string> {
    const userId = notification.userId;
    if (!userId) {
      throw new Error("createNotification: missing userId");
    }

    const notificationsRef = collection(db, "users", userId, "notifications");
    const docRef = await addDoc(
      notificationsRef,
      sanitizeForFirestore({
        ...notification,
        createdAt: serverTimestamp(),
        isRead: false,
      })
    );
    return docRef.id;
  },

  async deleteNotification(notificationId: string, userId: string): Promise<void> {
    if (!userId) {
      throw new Error("deleteNotification: userId required for scoped delete");
    }
    const notificationRef = doc(db, "users", userId, "notifications", notificationId);
    await deleteDoc(notificationRef);
  },

  async clearUserNotifications(userId: string): Promise<void> {
    if (!userId) {
      throw new Error("clearUserNotifications: userId required");
    }
    const notificationsRef = collection(db, "users", userId, "notifications");
    const snapshot = await getDocs(query(notificationsRef));
    const batch = writeBatch(db);
    snapshot.docs.forEach((docSnapshot) => batch.delete(docSnapshot.ref));
    await batch.commit();
  },
};

