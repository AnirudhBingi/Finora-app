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
  writeBatch
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';
import { 
  ReliabilityScore, 
  CommunityBadge, 
  VibeTag, 
  RoomListing, 
  MarketplaceItem,
  MarketplaceTransaction,
  CommunityLeaderboard
} from '../types';

export class FirebaseCommunityService {
  
  // ===== RELIABILITY SCORES =====
  static async getReliabilityScore(userId: string): Promise<ReliabilityScore | null> {
    try {
      const docRef = doc(db, 'reliability_scores', userId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as ReliabilityScore;
      }
      return null;
    } catch (error) {
      console.error('Error getting reliability score:', error);
      return null;
    }
  }

  static async updateReliabilityScore(userId: string, scoreData: Partial<ReliabilityScore>): Promise<void> {
    try {
      const docRef = doc(db, 'reliability_scores', userId);
      await updateDoc(docRef, {
        ...scoreData,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error updating reliability score:', error);
      throw error;
    }
  }

  static async createReliabilityScore(scoreData: Omit<ReliabilityScore, 'id'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'reliability_scores'), {
        ...scoreData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creating reliability score:', error);
      throw error;
    }
  }

  // ===== BADGES =====
  static async getUserBadges(userId: string): Promise<CommunityBadge[]> {
    try {
      const q = query(
        collection(db, 'community_badges'),
        where('userId', '==', userId),
        where('isActive', '==', true),
        orderBy('earnedAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as CommunityBadge);
    } catch (error) {
      console.error('Error getting user badges:', error);
      return [];
    }
  }

  static async awardBadge(badgeData: Omit<CommunityBadge, 'id'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'community_badges'), {
        ...badgeData,
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error awarding badge:', error);
      throw error;
    }
  }

  // ===== VIBE TAGS =====
  static async getUserVibeTags(userId: string): Promise<VibeTag[]> {
    try {
      const q = query(
        collection(db, 'vibe_tags'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as VibeTag);
    } catch (error) {
      console.error('Error getting user vibe tags:', error);
      return [];
    }
  }

  static async addVibeTag(vibeTagData: Omit<VibeTag, 'id'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'vibe_tags'), {
        ...vibeTagData,
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error adding vibe tag:', error);
      throw error;
    }
  }

  static async verifyVibeTag(tagId: string, verifierId: string): Promise<void> {
    try {
      const docRef = doc(db, 'vibe_tags', tagId);
      await updateDoc(docRef, {
        verificationCount: increment(1),
        verifiedBy: arrayUnion(verifierId),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error verifying vibe tag:', error);
      throw error;
    }
  }

  // ===== ROOM LISTINGS =====
  static async getRoomListings(filters?: {
    city?: string;
    state?: string;
    maxRent?: number;
    roomType?: 'shared' | 'private';
  }): Promise<RoomListing[]> {
    try {
      let q = query(collection(db, 'room_listings'), where('isActive', '==', true));
      
      if (filters?.city) {
        q = query(q, where('city', '==', filters.city));
      }
      if (filters?.maxRent) {
        q = query(q, where('rent', '<=', filters.maxRent));
      }
      if (filters?.roomType) {
        q = query(q, where('roomType', '==', filters.roomType));
      }
      
      q = query(q, orderBy('createdAt', 'desc'));
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as RoomListing);
    } catch (error) {
      console.error('Error getting room listings:', error);
      return [];
    }
  }

  static async createRoomListing(listingData: Omit<RoomListing, 'id'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'room_listings'), {
        ...listingData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creating room listing:', error);
      throw error;
    }
  }

  // ===== MARKETPLACE ITEMS =====
  static async getMarketplaceItems(filters?: {
    category?: string;
    maxPrice?: number;
    condition?: string;
  }): Promise<MarketplaceItem[]> {
    try {
      let q = query(collection(db, 'marketplace_items'), where('isActive', '==', true));
      
      if (filters?.category) {
        q = query(q, where('category', '==', filters.category));
      }
      if (filters?.maxPrice) {
        q = query(q, where('price', '<=', filters.maxPrice));
      }
      if (filters?.condition) {
        q = query(q, where('condition', '==', filters.condition));
      }
      
      q = query(q, orderBy('createdAt', 'desc'));
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as MarketplaceItem);
    } catch (error) {
      console.error('Error getting marketplace items:', error);
      return [];
    }
  }

  static async createMarketplaceItem(itemData: Omit<MarketplaceItem, 'id'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'marketplace_items'), {
        ...itemData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creating marketplace item:', error);
      throw error;
    }
  }

  // ===== PHOTO UPLOAD =====
  static async uploadPhoto(file: File, path: string): Promise<string> {
    try {
      const storageRef = ref(storage, path);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading photo:', error);
      throw error;
    }
  }

  static async deletePhoto(path: string): Promise<void> {
    try {
      const storageRef = ref(storage, path);
      await deleteObject(storageRef);
    } catch (error) {
      console.error('Error deleting photo:', error);
      throw error;
    }
  }

  // ===== LEADERBOARDS =====
  static async getCommunityLeaderboard(type: 'global' | 'university' | 'city', filter?: string): Promise<CommunityLeaderboard> {
    try {
      const q = query(
        collection(db, 'community_leaderboards'),
        where('type', '==', type),
        where('filter', '==', filter || ''),
        orderBy('updatedAt', 'desc'),
        limit(1)
      );
      
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        return { id: doc.id, ...doc.data() } as CommunityLeaderboard;
      }
      
      // Return empty leaderboard if none exists
      return {
        id: '',
        type: type === 'university' ? 'school' : type,
        scope: type === 'global' ? 'global' : filter || '',
        period: 'all_time',
        entries: [],
        lastUpdated: new Date(),
        nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000),
        totalParticipants: 0
      };
    } catch (error: any) {
      console.error('Error getting community leaderboard:', error);
      
      // Check if it's an index error
      if (error.message && error.message.includes('requires an index')) {
        console.log('Firestore index not found for community leaderboards. Creating empty leaderboard.');
        
        // Return empty leaderboard for index errors
        return {
          id: 'empty-leaderboard',
          type: type === 'university' ? 'school' : type,
          scope: type === 'global' ? 'global' : filter || '',
          period: 'all_time',
          entries: [],
          lastUpdated: new Date(),
          nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000),
          totalParticipants: 0
        };
      }
      
      throw error;
    }
  }

  // ===== REAL-TIME LISTENERS =====
  static subscribeToUserReliabilityScore(userId: string, callback: (score: ReliabilityScore | null) => void) {
    const docRef = doc(db, 'reliability_scores', userId);
    return onSnapshot(docRef, (doc) => {
      if (doc.exists()) {
        callback({ id: doc.id, ...doc.data() } as ReliabilityScore);
      } else {
        callback(null);
      }
    });
  }

  static subscribeToUserBadges(userId: string, callback: (badges: CommunityBadge[]) => void) {
    const q = query(
      collection(db, 'community_badges'),
      where('userId', '==', userId),
      where('isActive', '==', true)
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const badges = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as CommunityBadge);
      callback(badges);
    });
  }

  static subscribeToRoomListings(callback: (listings: RoomListing[]) => void) {
    const q = query(
      collection(db, 'room_listings'),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const listings = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as RoomListing);
      callback(listings);
    });
  }

  static subscribeToMarketplaceItems(callback: (items: MarketplaceItem[]) => void) {
    const q = query(
      collection(db, 'marketplace_items'),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const items = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as MarketplaceItem);
      callback(items);
    });
  }

  // ===== BATCH OPERATIONS =====
  static async batchUpdateReliabilityScores(updates: Array<{ userId: string; scoreData: Partial<ReliabilityScore> }>): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      updates.forEach(({ userId, scoreData }) => {
        const docRef = doc(db, 'reliability_scores', userId);
        batch.update(docRef, {
          ...scoreData,
          updatedAt: serverTimestamp()
        });
      });
      
      await batch.commit();
    } catch (error) {
      console.error('Error batch updating reliability scores:', error);
      throw error;
    }
  }
}

// Helper functions for Firestore operations
const increment = (n: number) => ({ increment: n });
const arrayUnion = (...elements: any[]) => ({ arrayUnion: elements }); 