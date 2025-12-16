/**
 * Rooms Service Module
 * Handles room listings and roommate searches CRUD and interactions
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
import type { RoomListing, RoommateSearch } from '../../../../types/community';
import { mapRoomListing, mapRoommateSearch, getPaginatedDocs } from '../utils';

const db = getFirestore();
const roomListingsCollection = collection(db, 'room_listings');
const roommateSearchCollection = collection(db, 'roommate_searches');

const writeTimestamps = () => ({
  updatedAt: serverTimestamp(),
});

export const roomsService = {
  async getRoomListings(
    options: { pageSize?: number; lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null } = {},
  ) {
    const result = await getPaginatedDocs<RoomListing>({
      collectionRef: roomListingsCollection,
      mapper: mapRoomListing,
      pageSize: options.pageSize,
      lastDocSnapshot: options.lastDocSnapshot ?? null,
    });
    return { listings: result.items, hasMore: result.hasMore, lastDoc: result.lastDoc };
  },
  async getRoommateSearches() {
    const snapshot = await getDocs(query(roommateSearchCollection, orderBy('createdAt', 'desc'), limit(20)));
    return snapshot.docs.map(mapRoommateSearch);
  },
  async createRoomListing(listing: Omit<RoomListing, 'id'>) {
    const docRef = await addDoc(roomListingsCollection, {
      ...listing,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },
  async createRoommateSearch(search: Omit<RoommateSearch, 'id'>) {
    const docRef = await addDoc(roommateSearchCollection, {
      ...search,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },
  async getRoomListing(listingId: string) {
    const snapshot = await getDoc(doc(db, 'room_listings', listingId));
    return snapshot.exists() ? mapRoomListing(snapshot as DocumentData) : null;
  },
  async getRoommateSearch(searchId: string) {
    const snapshot = await getDoc(doc(db, 'roommate_searches', searchId));
    return snapshot.exists() ? mapRoommateSearch(snapshot as DocumentData) : null;
  },
  async deleteRoomListing(listingId: string, _userId?: string) {
    await deleteDoc(doc(db, 'room_listings', listingId));
  },
  async deleteRoommateSearch(searchId: string, _userId?: string) {
    await deleteDoc(doc(db, 'roommate_searches', searchId));
  },
  async likeRoomListing(listingId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for like operation');
    // Only update likes and likedBy fields to match Firestore security rules
    // Note: Firestore rules expect likedBy as object, but this collection uses array
    // For now, we'll use arrayUnion but this may need data migration
    await updateDoc(doc(db, 'room_listings', listingId), {
      likedBy: arrayUnion(userId),
    });
  },
  async unlikeRoomListing(listingId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for unlike operation');
    // Only update likes and likedBy fields to match Firestore security rules
    await updateDoc(doc(db, 'room_listings', listingId), {
      likedBy: arrayRemove(userId),
    });
  },
  async likeRoommateSearch(searchId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for like operation');
    // Only update likes and likedBy fields to match Firestore security rules
    await updateDoc(doc(db, 'roommate_searches', searchId), {
      likedBy: arrayUnion(userId),
    });
  },
  async unlikeRoommateSearch(searchId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for unlike operation');
    // Only update likes and likedBy fields to match Firestore security rules
    await updateDoc(doc(db, 'roommate_searches', searchId), {
      likedBy: arrayRemove(userId),
    });
  },
  async saveRoomListing(listingId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'room_listings', listingId), {
      savedBy: arrayUnion(userId),
      ...writeTimestamps(),
    });
  },
  async unsaveRoomListing(listingId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'room_listings', listingId), {
      savedBy: arrayRemove(userId),
      ...writeTimestamps(),
    });
  },
  async saveRoommateSearch(searchId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'roommate_searches', searchId), {
      savedBy: arrayUnion(userId),
      ...writeTimestamps(),
    });
  },
  async unsaveRoommateSearch(searchId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'roommate_searches', searchId), {
      savedBy: arrayRemove(userId),
      ...writeTimestamps(),
    });
  },
};

