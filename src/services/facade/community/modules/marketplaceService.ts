/**
 * Marketplace Service Module
 * Handles marketplace items CRUD and interactions
 */

import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  increment,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import type { MarketplaceItem } from '../../../../types/community';
import { mapMarketplaceItem, getPaginatedDocs } from '../utils';

const db = getFirestore();
const marketplaceCollection = collection(db, 'marketplace_items');

const writeTimestamps = () => ({
  updatedAt: serverTimestamp(),
});

export const marketplaceService = {
  async getMarketplaceItems(
    options: { pageSize?: number; lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null } = {},
  ) {
    const result = await getPaginatedDocs<MarketplaceItem>({
      collectionRef: marketplaceCollection,
      mapper: mapMarketplaceItem,
      pageSize: options.pageSize,
      lastDocSnapshot: options.lastDocSnapshot ?? null,
    });
    return { items: result.items, hasMore: result.hasMore, lastDoc: result.lastDoc };
  },
  async createMarketplaceItem(item: Omit<MarketplaceItem, 'id'>) {
    const docRef = await addDoc(marketplaceCollection, {
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },
  async getMarketplaceItem(itemId: string) {
    const snapshot = await getDoc(doc(db, 'marketplace_items', itemId));
    return snapshot.exists() ? mapMarketplaceItem(snapshot as DocumentData) : null;
  },
  async deleteItem(itemId: string, _userId?: string) {
    await deleteDoc(doc(db, 'marketplace_items', itemId));
  },
  async likeItem(itemId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for like operation');
    // Only update likes and likedBy fields to match Firestore security rules
    await updateDoc(doc(db, 'marketplace_items', itemId), {
      likes: increment(1),
      [`likedBy.${userId}`]: true,
    });
  },
  async unlikeItem(itemId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for unlike operation');
    // Only update likes and likedBy fields to match Firestore security rules
    await updateDoc(doc(db, 'marketplace_items', itemId), {
      likes: increment(-1),
      [`likedBy.${userId}`]: false,
    });
  },
  async saveItem(itemId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'marketplace_items', itemId), {
      savedBy: arrayUnion(userId),
      ...writeTimestamps(),
    });
  },
  async unsaveItem(itemId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'marketplace_items', itemId), {
      savedBy: arrayRemove(userId),
      ...writeTimestamps(),
    });
  },
  async updateMarketplaceItem(itemId: string, updates: Partial<MarketplaceItem>) {
    await updateDoc(doc(db, 'marketplace_items', itemId), {
      ...updates,
      ...writeTimestamps(),
    });
  },
};

