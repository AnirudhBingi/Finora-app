/**
 * Posts Service Module
 * Handles community posts CRUD and interactions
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
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import type { CommunityPost } from '../../../../types/community';
import { mapCommunityPost, getPaginatedDocs } from '../utils';

const db = getFirestore();
const postsCollection = collection(db, 'community_posts');

const writeTimestamps = () => ({
  updatedAt: serverTimestamp(),
});

export const postsService = {
  async getPosts(options: { pageSize?: number; lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null } = {}) {
    const result = await getPaginatedDocs<CommunityPost>({
      collectionRef: postsCollection,
      mapper: mapCommunityPost,
      pageSize: options.pageSize,
      lastDocSnapshot: options.lastDocSnapshot ?? null,
    });
    return { posts: result.items ?? [], hasMore: result.hasMore, lastDoc: result.lastDoc };
  },
  async createPost(post: Omit<CommunityPost, 'id'>) {
    const docRef = await addDoc(postsCollection, {
      ...post,
      likes: 0,
      comments: 0,
      shares: 0,
      views: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },
  async updatePost(postId: string, updates: Partial<CommunityPost>) {
    await updateDoc(doc(db, 'community_posts', postId), {
      ...updates,
      ...writeTimestamps(),
    });
  },
  async deletePost(postId: string, _userId?: string) {
    await deleteDoc(doc(db, 'community_posts', postId));
  },
  async getPost(postId: string) {
    const snapshot = await getDoc(doc(db, 'community_posts', postId));
    return snapshot.exists() ? mapCommunityPost(snapshot as DocumentData) : null;
  },
  async list() {
    const snapshot = await getDocs(query(postsCollection, orderBy('createdAt', 'desc'), limit(20)));
    return snapshot.docs.map(mapCommunityPost);
  },
  async likePost(postId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for like operation');
    // Only update likes and likedBy fields to match Firestore security rules
    // The rule requires keys().hasOnly() so we can't add updatedAt
    await updateDoc(doc(db, 'community_posts', postId), {
      likes: increment(1),
      [`likedBy.${userId}`]: true,
    });
  },
  async unlikePost(postId: string, userId?: string) {
    if (!userId) throw new Error('UserId is required for unlike operation');
    // Only update likes and likedBy fields to match Firestore security rules
    await updateDoc(doc(db, 'community_posts', postId), {
      likes: increment(-1),
      [`likedBy.${userId}`]: false,
    });
  },
  async savePost(postId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'community_posts', postId), {
      savedBy: arrayUnion(userId),
      ...writeTimestamps(),
    });
  },
  async unsavePost(postId: string, userId?: string) {
    if (!userId) return;
    await updateDoc(doc(db, 'community_posts', postId), {
      savedBy: arrayRemove(userId),
      ...writeTimestamps(),
    });
  },
};

