import { db } from './firebase';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot,
  serverTimestamp,
  increment,
  arrayUnion,
  arrayRemove,
  getDoc
} from 'firebase/firestore';
import { CommunityPost, FeedComment } from '../types';

export class CommunityPostService {
  private postsCollection = collection(db, 'communityPosts');
  private commentsCollection = collection(db, 'postComments');

  // Create a new community post
  async createPost(postData: Omit<CommunityPost, 'id' | 'createdAt' | 'updatedAt' | 'likes' | 'comments' | 'shares' | 'views' | 'userLiked' | 'userCommented' | 'userShared'>): Promise<string> {
    try {
      const post = {
        ...postData,
        likes: 0,
        comments: 0,
        shares: 0,
        views: 0,
        userLiked: false,
        userCommented: false,
        userShared: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        status: 'active' as const
      };

      const docRef = await addDoc(this.postsCollection, post);
      return docRef.id;
    } catch (error) {
      console.error('Error creating community post:', error);
      throw new Error('Failed to create post');
    }
  }

  // Get posts with real-time updates
  subscribeToPosts(
    category: string = 'all',
    userId?: string,
    callback: (posts: CommunityPost[]) => void
  ) {
    let q = query(this.postsCollection, where('status', '==', 'active'), orderBy('createdAt', 'desc'));

    if (category !== 'all') {
      q = query(q, where('type', '==', category));
    }

    if (userId) {
      q = query(q, where('userId', '==', userId));
    }

    return onSnapshot(q, (snapshot) => {
      const posts: CommunityPost[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          expiresAt: data.expiresAt?.toDate()
        } as CommunityPost);
      });
      callback(posts);
    });
  }

  // Get posts by type (marketplace, accommodation, etc.)
  async getPostsByType(type: string, limitCount: number = 20): Promise<CommunityPost[]> {
    try {
      const q = query(
        this.postsCollection,
        where('type', '==', type),
        where('status', '==', 'active'),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      const snapshot = await getDocs(q);
      const posts: CommunityPost[] = [];
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          expiresAt: data.expiresAt?.toDate()
        } as CommunityPost);
      });

      return posts;
    } catch (error) {
      console.error('Error getting posts by type:', error);
      throw new Error('Failed to fetch posts');
    }
  }

  // Get posts by location
  async getPostsByLocation(city: string, country: string): Promise<CommunityPost[]> {
    try {
      const q = query(
        this.postsCollection,
        where('location.city', '==', city),
        where('location.country', '==', country),
        where('status', '==', 'active'),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const posts: CommunityPost[] = [];
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          expiresAt: data.expiresAt?.toDate()
        } as CommunityPost);
      });

      return posts;
    } catch (error) {
      console.error('Error getting posts by location:', error);
      throw new Error('Failed to fetch posts by location');
    }
  }

  // Like/unlike a post
  async toggleLike(postId: string, userId: string): Promise<void> {
    try {
      const postRef = doc(this.postsCollection, postId);
      const postDoc = await getDoc(postRef);
      
      if (!postDoc.exists()) {
        throw new Error('Post not found');
      }

      const postData = postDoc.data();
      const isLiked = postData.likedBy?.includes(userId);

      if (isLiked) {
        // Unlike
        await updateDoc(postRef, {
          likes: increment(-1),
          likedBy: arrayRemove(userId)
        });
      } else {
        // Like
        await updateDoc(postRef, {
          likes: increment(1),
          likedBy: arrayUnion(userId)
        });
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      throw new Error('Failed to update like');
    }
  }

  // Add comment to a post
  async addComment(postId: string, comment: Omit<FeedComment, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const commentData = {
        ...comment,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const docRef = await addDoc(this.commentsCollection, commentData);
      
      // Update post comment count
      const postRef = doc(this.postsCollection, postId);
      await updateDoc(postRef, {
        comments: increment(1)
      });

      return docRef.id;
    } catch (error) {
      console.error('Error adding comment:', error);
      throw new Error('Failed to add comment');
    }
  }

  // Get comments for a post
  subscribeToComments(
    postId: string,
    callback: (comments: FeedComment[]) => void
  ) {
    const q = query(
      this.commentsCollection,
      where('postId', '==', postId),
      orderBy('createdAt', 'asc')
    );

    return onSnapshot(q, (snapshot) => {
      const comments: FeedComment[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        comments.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as FeedComment);
      });
      callback(comments);
    });
  }

  // Share a post
  async sharePost(postId: string, userId: string): Promise<void> {
    try {
      const postRef = doc(this.postsCollection, postId);
      await updateDoc(postRef, {
        shares: increment(1),
        sharedBy: arrayUnion(userId)
      });
    } catch (error) {
      console.error('Error sharing post:', error);
      throw new Error('Failed to share post');
    }
  }

  // Update post
  async updatePost(postId: string, updates: Partial<CommunityPost>): Promise<void> {
    try {
      const postRef = doc(this.postsCollection, postId);
      await updateDoc(postRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error updating post:', error);
      throw new Error('Failed to update post');
    }
  }

  // Delete post
  async deletePost(postId: string): Promise<void> {
    try {
      const postRef = doc(this.postsCollection, postId);
      await updateDoc(postRef, {
        status: 'removed',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error deleting post:', error);
      throw new Error('Failed to delete post');
    }
  }

  // Get user's posts
  async getUserPosts(userId: string): Promise<CommunityPost[]> {
    try {
      const q = query(
        this.postsCollection,
        where('userId', '==', userId),
        where('status', '==', 'active'),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const posts: CommunityPost[] = [];
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          expiresAt: data.expiresAt?.toDate()
        } as CommunityPost);
      });

      return posts;
    } catch (error) {
      console.error('Error getting user posts:', error);
      throw new Error('Failed to fetch user posts');
    }
  }

  // Search posts
  async searchPosts(searchTerm: string, category?: string): Promise<CommunityPost[]> {
    try {
      let q = query(
        this.postsCollection,
        where('status', '==', 'active'),
        orderBy('createdAt', 'desc')
      );

      if (category && category !== 'all') {
        q = query(q, where('type', '==', category));
      }

      const snapshot = await getDocs(q);
      const posts: CommunityPost[] = [];
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        const post = {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          expiresAt: data.expiresAt?.toDate()
        } as CommunityPost;

        // Filter by search term
        if (searchTerm.toLowerCase().includes(searchTerm.toLowerCase()) ||
            post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
            post.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))) {
          posts.push(post);
        }
      });

      return posts;
    } catch (error) {
      console.error('Error searching posts:', error);
      throw new Error('Failed to search posts');
    }
  }

  // Get trending posts (most liked/commented in last 7 days)
  async getTrendingPosts(): Promise<CommunityPost[]> {
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const q = query(
        this.postsCollection,
        where('status', '==', 'active'),
        where('createdAt', '>=', sevenDaysAgo),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const posts: CommunityPost[] = [];
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          expiresAt: data.expiresAt?.toDate()
        } as CommunityPost);
      });

      // Sort by engagement (likes + comments)
      return posts.sort((a, b) => (b.likes + b.comments) - (a.likes + a.comments));
    } catch (error) {
      console.error('Error getting trending posts:', error);
      throw new Error('Failed to fetch trending posts');
    }
  }

  // Report/flag a post
  async reportPost(postId: string, userId: string, reason: string): Promise<void> {
    try {
      const postRef = doc(this.postsCollection, postId);
      await updateDoc(postRef, {
        flaggedBy: arrayUnion({ userId, reason, timestamp: serverTimestamp() }),
        status: 'flagged'
      });
    } catch (error) {
      console.error('Error reporting post:', error);
      throw new Error('Failed to report post');
    }
  }
}

export const communityPostService = new CommunityPostService();
