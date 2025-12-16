/**
 * Events Service Module
 * Handles community events CRUD and interactions
 */

import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import type { CommunityEvent } from '../../../../types/community';
import { mapCommunityEvent, getPaginatedDocs } from '../utils';

const db = getFirestore();
const eventsCollection = collection(db, 'community_events');

const writeTimestamps = () => ({
  updatedAt: serverTimestamp(),
});

export const eventsService = {
  async getEvents(options: { pageSize?: number; lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null } = {}) {
    const result = await getPaginatedDocs<CommunityEvent>({
      collectionRef: eventsCollection,
      mapper: mapCommunityEvent,
      pageSize: options.pageSize,
      lastDocSnapshot: options.lastDocSnapshot ?? null,
    });
    return result.items ?? [];
  },
  async createEvent(event: Omit<CommunityEvent, 'id'>) {
    const docRef = await addDoc(eventsCollection, {
      ...event,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },
  async getEvent(eventId: string) {
    const snapshot = await getDoc(doc(db, 'community_events', eventId));
    return snapshot.exists() ? mapCommunityEvent(snapshot as DocumentData) : null;
  },
  async deleteEvent(eventId: string, _userId?: string) {
    await deleteDoc(doc(db, 'community_events', eventId));
  },
  async getAnnouncements() {
    const announcementsCollection = collection(db, 'community_announcements');
    const snapshot = await getDocs(query(announcementsCollection, orderBy('createdAt', 'desc'), limit(10)));
    return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() ?? {}) }));
  },
  async likeEvent(eventId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for like operation');
    // Only update likes and likedBy fields to match Firestore security rules
    // Note: Firestore rules expect likedBy as object, but this collection uses array
    // For now, we'll use arrayUnion but this may need data migration
    await updateDoc(doc(db, 'community_events', eventId), {
      likedBy: arrayUnion(userId),
    });
  },
  async unlikeEvent(eventId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for unlike operation');
    // Only update likes and likedBy fields to match Firestore security rules
    await updateDoc(doc(db, 'community_events', eventId), {
      likedBy: arrayRemove(userId),
    });
  },
  async saveEvent(eventId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'community_events', eventId), {
      savedBy: arrayUnion(userId),
      ...writeTimestamps(),
    });
  },
  async unsaveEvent(eventId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'community_events', eventId), {
      savedBy: arrayRemove(userId),
      ...writeTimestamps(),
    });
  },
  async rsvpToEvent(eventId: string, userId: string, status: 'going' | 'maybe' | 'not_going') {
    if (!userId) throw new Error('UserId is required for RSVP operation');
    
    const eventRef = doc(db, 'community_events', eventId);
    const eventDoc = await getDoc(eventRef);
    
    if (!eventDoc.exists()) {
      throw new Error('Event not found');
    }
    
    const eventData = eventDoc.data();
    const currentAttendees = eventData?.currentAttendees ?? 0;
    const currentAttendeesList = eventData?.attendees ?? [];
    const currentRsvpStatus = eventData?.rsvpStatus ?? {};
    const previousStatus = currentRsvpStatus[userId];
    
    // Update RSVP status
    const newRsvpStatus = {
      ...currentRsvpStatus,
      [userId]: status,
    };
    
    let newAttendeesList = [...currentAttendeesList];
    let newAttendeesCount = currentAttendees;
    
    // Handle attendee list updates based on RSVP status
    if (status === 'going') {
      // Add to attendees if not already there
      if (!currentAttendeesList.includes(userId)) {
        newAttendeesList = [...currentAttendeesList, userId];
        newAttendeesCount = currentAttendees + 1;
      } else if (previousStatus !== 'going') {
        // User was maybe/not_going, now going - count already includes them, just update status
        newAttendeesCount = currentAttendees;
      }
    } else if (previousStatus === 'going') {
      // User was going, now maybe/not_going - remove from count
      newAttendeesList = currentAttendeesList.filter(id => id !== userId);
      newAttendeesCount = Math.max(0, currentAttendees - 1);
    }
    
    await updateDoc(eventRef, {
      rsvpStatus: newRsvpStatus,
      attendees: newAttendeesList,
      currentAttendees: newAttendeesCount,
      ...writeTimestamps(),
    });
  },
  async updateEvent(eventId: string, updates: Partial<CommunityEvent>) {
    await updateDoc(doc(db, 'community_events', eventId), {
      ...updates,
      ...writeTimestamps(),
    });
  },
};

