import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  Timestamp,
  arrayUnion,
  arrayRemove,
  increment
} from 'firebase/firestore';
import { setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';
import { 
  CommunityPost, 
  FeedComment, 
  FeedItem, 
  CommunityEvent, 
  CommunityAnnouncement 
} from '../types';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

export class CommunityFeedService {
  
  // ===== COMMUNITY POSTS =====
  static async createPost(post: Omit<CommunityPost, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const postsRef = collection(db, 'community_posts');
      const docRef = await addDoc(postsRef, sanitizeForFirestore({
        ...post,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      return docRef.id;
    } catch (error) {
      console.error('Error creating community post:', error);
      throw error;
    }
  }

  static async getPosts(filters?: {
    type?: CommunityPost['type'];
    userId?: string;
    city?: string;
    tags?: string[];
    limit?: number;
  }): Promise<CommunityPost[]> {
    try {
      const postsRef = collection(db, 'community_posts');
      let q = query(postsRef, where('isActive', '==', true));
      
      if (filters?.type) {
        q = query(q, where('type', '==', filters.type));
      }
      
      if (filters?.userId) {
        q = query(q, where('userId', '==', filters.userId));
      }
      
      if (filters?.city) {
        q = query(q, where('location.city', '==', filters.city));
      }
      
      q = query(q, orderBy('createdAt', 'desc'), limit(filters?.limit || 50));
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          expiresAt: data.expiresAt?.toDate(),
          accommodationDetails: data.accommodationDetails ? {
            ...data.accommodationDetails,
            availableFrom: data.accommodationDetails.availableFrom?.toDate()
          } : undefined,
          roommateSearchDetails: data.roommateSearchDetails ? {
            ...data.roommateSearchDetails,
            moveInDate: data.roommateSearchDetails.moveInDate?.toDate()
          } : undefined
        } as CommunityPost;
      });
    } catch (error) {
      console.error('Error fetching community posts:', error);
      return [];
    }
  }

  static async updatePost(postId: string, updates: Partial<CommunityPost>): Promise<void> {
    try {
      const postRef = doc(db, 'community_posts', postId);
      await updateDoc(postRef, sanitizeForFirestore({
        ...updates,
        updatedAt: serverTimestamp()
      }));
    } catch (error) {
      console.error('Error updating community post:', error);
      throw error;
    }
  }

  static async deletePost(postId: string): Promise<void> {
    try {
      const postRef = doc(db, 'community_posts', postId);
      await deleteDoc(postRef);
    } catch (error) {
      console.error('Error deleting community post:', error);
      throw error;
    }
  }

  static async likePost(postId: string, userId: string): Promise<void> {
    try {
      const postRef = doc(db, 'community_posts', postId);
      await updateDoc(postRef, {
        likes: increment(1),
        userLiked: arrayUnion(userId)
      });
    } catch (error) {
      console.error('Error liking post:', error);
      throw error;
    }
  }

  static async unlikePost(postId: string, userId: string): Promise<void> {
    try {
      const postRef = doc(db, 'community_posts', postId);
      await updateDoc(postRef, {
        likes: increment(-1),
        userLiked: arrayRemove(userId)
      });
    } catch (error) {
      console.error('Error unliking post:', error);
      throw error;
    }
  }

  // ===== COMMENTS =====
  static async createComment(comment: Omit<FeedComment, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const commentsRef = collection(db, 'feed_comments');
      const docRef = await addDoc(commentsRef, sanitizeForFirestore({
        ...comment,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      
      // Update post comment count
      const postRef = doc(db, 'community_posts', comment.postId);
      await updateDoc(postRef, {
        comments: increment(1)
      });
      
      return docRef.id;
    } catch (error) {
      console.error('Error creating comment:', error);
      throw error;
    }
  }

  static async getComments(postId: string): Promise<FeedComment[]> {
    try {
      const commentsRef = collection(db, 'feed_comments');
      const q = query(
        commentsRef,
        where('postId', '==', postId),
        orderBy('createdAt', 'asc')
      );
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as FeedComment;
      });
    } catch (error) {
      console.error('Error fetching comments:', error);
      return [];
    }
  }

  static async likeComment(commentId: string, userId: string): Promise<void> {
    try {
      const commentRef = doc(db, 'feed_comments', commentId);
      await updateDoc(commentRef, {
        likes: increment(1),
        userLiked: arrayUnion(userId)
      });
    } catch (error) {
      console.error('Error liking comment:', error);
      throw error;
    }
  }

  // ===== FEED GENERATION =====
  static async generateFeed(userId: string, filters?: {
    type?: FeedItem['type'];
    limit?: number;
  }): Promise<FeedItem[]> {
    try {
      const feedItems: FeedItem[] = [];
      
      // Get community posts
      const posts = await this.getPosts({ limit: filters?.limit || 20 });
      posts.forEach(post => {
        feedItems.push({
          id: `post-${post.id}`,
          type: 'post',
          data: post,
          createdAt: post.createdAt,
          priority: post.isVerified ? 'high' : 'medium'
        });
      });
      
      // Get community events
      const events = await this.getCommunityEvents({ limit: filters?.limit || 10 });
      events.forEach(event => {
        feedItems.push({
          id: `event-${event.id}`,
          type: 'community_event',
          data: event,
          createdAt: event.createdAt,
          priority: 'high'
        });
      });
      
      // Get announcements
      const announcements = await this.getAnnouncements({ limit: filters?.limit || 5 });
      announcements.forEach(announcement => {
        feedItems.push({
          id: `announcement-${announcement.id}`,
          type: 'system_announcement',
          data: announcement,
          createdAt: announcement.createdAt,
          priority: announcement.priority,
          isPinned: announcement.isPinned
        });
      });
      
      // Sort by priority and date
      return feedItems.sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority];
        const bPriority = priorityOrder[b.priority];
        
        if (aPriority !== bPriority) {
          return bPriority - aPriority;
        }
        
        return b.createdAt.getTime() - a.createdAt.getTime();
      });
    } catch (error) {
      console.error('Error generating feed:', error);
      return [];
    }
  }

  // ===== COMMUNITY EVENTS =====
  static async createEvent(event: Omit<CommunityEvent, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const eventsRef = collection(db, 'community_events');
      const docRef = await addDoc(eventsRef, sanitizeForFirestore({
        ...event,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      return docRef.id;
    } catch (error) {
      console.error('Error creating community event:', error);
      throw error;
    }
  }

  static async getCommunityEvents(filters?: {
    status?: CommunityEvent['status'];
    eventType?: CommunityEvent['eventType'];
    city?: string;
    limit?: number;
  }): Promise<CommunityEvent[]> {
    try {
      const eventsRef = collection(db, 'community_events');
      let q = query(eventsRef);
      
      if (filters?.status) {
        q = query(q, where('status', '==', filters.status));
      }
      
      if (filters?.eventType) {
        q = query(q, where('eventType', '==', filters.eventType));
      }
      
      if (filters?.city) {
        q = query(q, where('location.city', '==', filters.city));
      }
      
      q = query(q, orderBy('startDate', 'asc'), limit(filters?.limit || 20));
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          startDate: data.startDate?.toDate() || new Date(),
          endDate: data.endDate?.toDate() || new Date(),
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as CommunityEvent;
      });
    } catch (error) {
      console.error('Error fetching community events:', error);
      return [];
    }
  }

  // ===== ANNOUNCEMENTS =====
  static async createAnnouncement(announcement: Omit<CommunityAnnouncement, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const announcementsRef = collection(db, 'community_announcements');
      const docRef = await addDoc(announcementsRef, sanitizeForFirestore({
        ...announcement,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      return docRef.id;
    } catch (error) {
      console.error('Error creating announcement:', error);
      throw error;
    }
  }

  static async getAnnouncements(filters?: {
    type?: CommunityAnnouncement['type'];
    targetAudience?: CommunityAnnouncement['targetAudience'];
    limit?: number;
  }): Promise<CommunityAnnouncement[]> {
    try {
      const announcementsRef = collection(db, 'community_announcements');
      let q = query(announcementsRef);
      
      if (filters?.type) {
        q = query(q, where('type', '==', filters.type));
      }
      
      if (filters?.targetAudience) {
        q = query(q, where('targetAudience', '==', filters.targetAudience));
      }
      
      q = query(q, orderBy('createdAt', 'desc'), limit(filters?.limit || 10));
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          showUntil: data.showUntil?.toDate() || new Date()
        } as CommunityAnnouncement;
      });
    } catch (error) {
      console.error('Error fetching announcements:', error);
      return [];
    }
  }

  // ===== MEDIA UPLOAD =====
  static async uploadPostImage(file: File, postId: string): Promise<string> {
    try {
      const imageRef = ref(storage, `community_posts/${postId}/${Date.now()}`);
      await uploadBytes(imageRef, file);
      return await getDownloadURL(imageRef);
    } catch (error) {
      console.error('Error uploading post image:', error);
      throw error;
    }
  }

  static async uploadPostImagesFromUris(uris: string[], postId: string): Promise<string[]> {
    try {
      const urls: string[] = [];
      for (let i = 0; i < uris.length; i++) {
        const uri = uris[i];
        const response = await fetch(uri);
        const blob = await response.blob();
        const imageRef = ref(storage, `community_posts/${postId}/${Date.now()}-${i}`);
        await uploadBytes(imageRef, blob);
        const url = await getDownloadURL(imageRef);
        urls.push(url);
      }
      if (urls.length > 0) {
        const postRef = doc(db, 'community_posts', postId);
        await updateDoc(postRef, { images: arrayUnion(...urls), updatedAt: serverTimestamp() });
      }
      return urls;
    } catch (error) {
      console.error('Error uploading images from URIs:', error);
      throw error;
    }
  }

  static async incrementPostShareCount(postId: string): Promise<void> {
    try {
      const postRef = doc(db, 'community_posts', postId);
      await updateDoc(postRef, { shares: increment(1) });
    } catch (error) {
      console.error('Error incrementing share count:', error);
    }
  }

  static async reportPost(postId: string, userId: string, reason?: string): Promise<void> {
    try {
      const postRef = doc(db, 'community_posts', postId);
      await updateDoc(postRef, {
        flaggedBy: arrayUnion(userId),
        flags: increment(1),
        lastFlagReason: reason || null,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error reporting post:', error);
      throw error;
    }
  }

  // ===== SAVED POSTS =====
  static async savePostForUser(userId: string, postId: string): Promise<void> {
    try {
      const savedRef = doc(db, `users/${userId}/saved_posts/${postId}`);
      await setDoc(savedRef, { postId, createdAt: serverTimestamp() });
    } catch (error) {
      console.error('Error saving post for user:', error);
      throw error;
    }
  }

  static async unsavePostForUser(userId: string, postId: string): Promise<void> {
    try {
      const savedRef = doc(db, `users/${userId}/saved_posts/${postId}`);
      await deleteDoc(savedRef);
    } catch (error) {
      console.error('Error unsaving post for user:', error);
      throw error;
    }
  }

  static async getSavedPostIds(userId: string): Promise<string[]> {
    try {
      const savedRef = collection(db, `users/${userId}/saved_posts`);
      const snap = await getDocs(savedRef);
      return snap.docs.map(d => d.id);
    } catch (error) {
      console.error('Error fetching saved posts:', error);
      return [];
    }
  }

  // ===== REAL-TIME LISTENERS =====
  static subscribeToFeed(callback: (feedItems: FeedItem[]) => void) {
    const postsRef = collection(db, 'community_posts');
    const q = query(postsRef, where('isActive', '==', true), orderBy('createdAt', 'desc'), limit(50));
    
    return onSnapshot(q, async (querySnapshot) => {
      const posts = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as CommunityPost;
      });
      
      const feedItems: FeedItem[] = posts.map(post => ({
        id: `post-${post.id}`,
        type: 'post',
        data: post,
        createdAt: post.createdAt,
        priority: post.isVerified ? 'high' : 'medium'
      }));
      
      callback(feedItems);
    });
  }
} 