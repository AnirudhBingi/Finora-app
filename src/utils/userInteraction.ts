import { getFirestore } from '../lib/firebase';
import { doc, getDoc, collection, query, where, getDocs, orderBy, limit, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

export interface SavedItem {
  id: string;
  userId: string;
  itemId: string;
  itemType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  itemTitle: string;
  itemDescription?: string;
  itemImage?: string;
  createdAt: Date;
}

export interface UserInteractionStatus {
  isLiked: boolean;
  isSaved: boolean;
  likeCount: number;
  saveCount?: number;
}

class UserInteractionService {
  private static instance: UserInteractionService;
  private db = getFirestore();

  public static getInstance(): UserInteractionService {
    if (!UserInteractionService.instance) {
      UserInteractionService.instance = new UserInteractionService();
    }
    return UserInteractionService.instance;
  }

  /**
   * Check if user has liked/saved a specific item
   */
  async getUserInteractionStatus(
    itemId: string, 
    itemType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event',
    userId: string
  ): Promise<UserInteractionStatus> {
    try {
      console.log('🔍 Checking user interaction status:', { itemId, itemType, userId });
      console.log('🔍 Firestore instance:', this.db);
      
      if (!this.db) {
        console.error('❌ Firestore instance is null or undefined');
        return {
          isLiked: false,
          isSaved: false,
          likeCount: 0,
        };
      }
      
      // Check like status from the item's likedBy field
      const itemCollection = this.getItemCollection(itemType);
      console.log('🔍 Item collection:', itemCollection);
      
      const itemRef = doc(this.db, itemCollection, itemId);
      const itemDoc = await getDoc(itemRef);
      
      let isLiked = false;
      let likeCount = 0;
      
      if (itemDoc.exists()) {
        const itemData = itemDoc.data();
        isLiked = itemData?.likedBy?.[userId] === true;
        likeCount = itemData?.likes || 0;
      }

      // Check save status
      const savedRef = doc(this.db, "user_saved_items", `${itemId}_${userId}`);
      const savedDoc = await getDoc(savedRef);
      const isSaved = savedDoc.exists();

      console.log('🔍 Interaction status result:', { isLiked, isSaved, likeCount });

      return {
        isLiked,
        isSaved,
        likeCount,
      };
    } catch (error) {
      console.error('Error checking user interaction status:', error);
      return {
        isLiked: false,
        isSaved: false,
        likeCount: 0,
      };
    }
  }

  /**
   * Get user's saved items
   */
  async getUserSavedItems(userId: string, limitCount: number = 20): Promise<SavedItem[]> {
    try {
      if (!this.db) {
        console.error('❌ Firestore instance is null or undefined');
        return [];
      }
      
      const savedItemsCollection = collection(this.db, "user_saved_items");
      const q = query(
        savedItemsCollection,
        where("userId", "==", userId),
        orderBy("createdAt", "desc"),
        limit(limitCount)
      );
      
      const querySnapshot = await getDocs(q);
      const savedItems: SavedItem[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        savedItems.push({
          id: doc.id,
          userId: data.userId,
          itemId: data.itemId,
          itemType: data.itemType,
          itemTitle: data.itemTitle || 'Untitled',
          itemDescription: data.itemDescription || undefined,
          itemImage: data.itemImage || undefined,
          createdAt: data.createdAt?.toDate() || new Date(),
        });
      });
      
      return savedItems;
    } catch (error) {
      console.error('Error getting user saved items:', error);
      return [];
    }
  }

  /**
   * Save an item for a user
   */
  async saveItem(
    itemId: string,
    itemType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event',
    userId: string,
    itemTitle: string,
    itemDescription?: string,
    itemImage?: string
  ): Promise<void> {
    try {
      if (!this.db) {
        console.error('❌ Firestore instance is null or undefined');
        throw new Error('Firestore not initialized');
      }
      
      // Prepare data object, filtering out undefined values
      const itemData: any = {
        userId,
        itemId,
        itemType,
        itemTitle,
        createdAt: serverTimestamp(),
      };
      
      // Only add optional fields if they have values
      if (itemDescription !== undefined && itemDescription !== null) {
        itemData.itemDescription = itemDescription;
      }
      
      if (itemImage !== undefined && itemImage !== null && itemImage !== '') {
        itemData.itemImage = itemImage;
      }
      
      console.log('💾 Saving item with data:', itemData);
      
      const savedItemRef = doc(this.db, "user_saved_items", `${itemId}_${userId}`);
      await setDoc(savedItemRef, itemData);
    } catch (error) {
      console.error('Error saving item:', error);
      throw error;
    }
  }

  /**
   * Unsave an item for a user
   */
  async unsaveItem(itemId: string, userId: string): Promise<void> {
    try {
      if (!this.db) {
        console.error('❌ Firestore instance is null or undefined');
        throw new Error('Firestore not initialized');
      }
      
      const savedRef = doc(this.db, "user_saved_items", `${itemId}_${userId}`);
      await deleteDoc(savedRef);
    } catch (error) {
      console.error('Error unsaving item:', error);
      throw error;
    }
  }

  /**
   * Get the appropriate like collection name
   */
  private getLikeCollection(itemType: string): string {
    switch (itemType) {
      case 'post': return 'post_likes';
      case 'marketplace': return 'marketplace_likes';
      case 'room': return 'room_likes';
      case 'roommate': return 'roommate_likes';
      case 'event': return 'event_likes';
      default: return 'post_likes';
    }
  }

  /**
   * Get the appropriate item collection name
   */
  private getItemCollection(itemType: string): string {
    switch (itemType) {
      case 'post': return 'community_posts';
      case 'marketplace': return 'marketplace_items';
      case 'room': return 'room_listings';
      case 'roommate': return 'roommate_searches';
      case 'event': return 'community_events';
      default: return 'community_posts';
    }
  }
}

export const userInteractionService = UserInteractionService.getInstance();
export default userInteractionService;
