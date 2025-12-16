/**
 * Comments Service Module
 * Handles feed comments CRUD
 */

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { DocumentData } from 'firebase/firestore';
import type { FeedComment } from '../../../../types/community';
import { mapFeedComment } from '../utils';

const db = getFirestore();

const commentCollections: Record<string, string> = {
  post: 'post_comments',
  marketplace: 'marketplace_comments',
  room: 'room_comments',
  roommate: 'roommate_comments',
  event: 'event_comments',
};

export const commentsService = {
  async addComment(comment: Omit<FeedComment, 'id' | 'likes' | 'userLiked' | 'createdAt' | 'updatedAt'> & {
    contentType: keyof typeof commentCollections;
    parentCommentId?: string;
  }) {
    const collectionName = commentCollections[comment.contentType] ?? 'post_comments';
    const docRef = await addDoc(collection(db, collectionName), {
      ...comment,
      likes: 0,
      userLiked: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const created = await getDoc(docRef);
    return created.exists()
      ? mapFeedComment(created as DocumentData)
      : ({ ...comment, id: docRef.id, likes: 0, userLiked: false, createdAt: new Date(), updatedAt: new Date() } as FeedComment);
  },
  async getComments(contentId: string, contentType: keyof typeof commentCollections): Promise<FeedComment[]> {
    const collectionName = commentCollections[contentType] ?? 'post_comments';
    try {
      // Try query with index (contentId + createdAt)
      const snapshot = await getDocs(
        query(collection(db, collectionName), where('contentId', '==', contentId), orderBy('createdAt', 'asc')),
      );
      return snapshot.docs.map(mapFeedComment);
    } catch (error: any) {
      // If index is missing, fallback to query without orderBy and sort in memory
      if (error?.code === 'failed-precondition' && error?.message?.includes('index')) {
        console.warn('⚠️ Firestore index missing, using fallback query for comments');
        const snapshot = await getDocs(
          query(collection(db, collectionName), where('contentId', '==', contentId)),
        );
        const comments = snapshot.docs.map(mapFeedComment);
        // Sort by createdAt in memory
        return comments.sort((a, b) => {
          const aTime = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
          const bTime = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
          return aTime - bTime;
        });
      }
      // Re-throw other errors
      throw error;
    }
  },
  async updateComment(
    commentId: string,
    contentType: keyof typeof commentCollections,
    updates: { content?: string }
  ) {
    const collectionName = commentCollections[contentType] ?? 'post_comments';
    await updateDoc(doc(db, collectionName, commentId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  },
  async likeComment(commentId: string, contentType: keyof typeof commentCollections, userId: string) {
    const collectionName = commentCollections[contentType] ?? 'post_comments';
    const commentRef = doc(db, collectionName, commentId);
    const commentSnap = await getDoc(commentRef);
    
    if (!commentSnap.exists()) {
      throw new Error('Comment not found');
    }
    
    const commentData = commentSnap.data();
    const currentLikes = commentData.likes || 0;
    const likedBy = commentData.likedBy || {};
    const isLiked = likedBy[userId] === true;
    
    if (isLiked) {
      // Unlike
      const newLikedBy = { ...likedBy };
      delete newLikedBy[userId];
      await updateDoc(commentRef, {
        likes: Math.max(0, currentLikes - 1),
        likedBy: newLikedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      // Like
      await updateDoc(commentRef, {
        likes: currentLikes + 1,
        [`likedBy.${userId}`]: true,
        updatedAt: serverTimestamp(),
      });
    }
  },
  
  async unlikeComment(commentId: string, contentType: keyof typeof commentCollections, userId: string) {
    const collectionName = commentCollections[contentType] ?? 'post_comments';
    const commentRef = doc(db, collectionName, commentId);
    const commentSnap = await getDoc(commentRef);
    
    if (!commentSnap.exists()) {
      throw new Error('Comment not found');
    }
    
    const commentData = commentSnap.data();
    const currentLikes = commentData.likes || 0;
    const likedBy = commentData.likedBy || {};
    
    const newLikedBy = { ...likedBy };
    delete newLikedBy[userId];
    
    await updateDoc(commentRef, {
      likes: Math.max(0, currentLikes - 1),
      likedBy: newLikedBy,
      updatedAt: serverTimestamp(),
    });
  },
  async deleteComment(commentId: string, contentType: keyof typeof commentCollections, _contentId: string) {
    const collectionName = commentCollections[contentType] ?? 'post_comments';
    await deleteDoc(doc(db, collectionName, commentId));
  },
};

