import type { FriendRequest, Friendship } from '../../types';
import { getFirestore } from '../../lib/firebase';

type RequestListener = (requests: FriendRequest[]) => void;

const createId = (prefix: string) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

// Keep listeners for cleanup
const requestListeners = new Map<string, Set<RequestListener>>();
const unsubscribeFunctions = new Map<string, () => void>();

// Helper to convert Firestore timestamp to Date
const convertTimestamp = (value: any): Date => {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return value.toDate();
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return new Date(value);
  }
  return new Date();
};

// Helper to convert FriendRequest from Firestore
const convertFriendRequest = (doc: any): FriendRequest => {
  const data = doc.data();
  return {
    id: doc.id,
    fromUserId: data.fromUserId || '',
    fromUserName: data.fromUserName || '',
    fromUserEmail: data.fromUserEmail || '',
    toUserId: data.toUserId || '',
    toUserName: data.toUserName || '',
    toUserEmail: data.toUserEmail || '',
    status: data.status || 'pending',
    message: data.message || '',
    createdAt: convertTimestamp(data.createdAt),
    respondedAt: data.respondedAt ? convertTimestamp(data.respondedAt) : undefined,
  };
};

// Helper to convert Friendship from Firestore
const convertFriendship = (doc: any): Friendship => {
  const data = doc.data();
  return {
    id: doc.id,
    user1Id: data.user1Id || '',
    user2Id: data.user2Id || '',
    status: data.status || 'active',
    createdAt: convertTimestamp(data.createdAt),
    lastInteractionAt: data.lastInteractionAt ? convertTimestamp(data.lastInteractionAt) : new Date(),
    sharedExpenses: data.sharedExpenses || 0,
    sharedChores: data.sharedChores || 0,
    totalTransactions: data.totalTransactions || 0,
    averageSettlementTime: data.averageSettlementTime || 0,
    trustScore: data.trustScore || 0.5,
    notificationPreferences: data.notificationPreferences || {
      expenses: true,
      chores: true,
      settlements: true,
      community: true,
    },
  };
};

export interface FriendsService {
  requests: {
    create: (request: FriendRequest) => Promise<string>;
    update: (requestId: string, updates: Partial<FriendRequest>) => Promise<void>;
    onChange: (userId: string, cb: RequestListener) => Promise<() => void>;
  };
  friendships: {
    list: (userId: string) => Promise<Friendship[]>;
    create: (friendship: Friendship) => Promise<string>;
    validate: (userId: string, friendId: string) => Promise<boolean>;
  };
}

export const friendsService: FriendsService = {
  requests: {
    async create(request: FriendRequest) {
      const db = getFirestore();
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      
      const id = request.id ?? createId('request');
      const record = {
        ...request,
        id,
        createdAt: request.createdAt || serverTimestamp(),
        respondedAt: request.respondedAt || null,
      };
      
      // Remove id from the record (Firestore will use the document ID)
      const { id: _, ...recordWithoutId } = record;
      
      const docRef = await addDoc(collection(db, 'friendRequests'), recordWithoutId);
      return docRef.id;
    },
    
    async update(requestId: string, updates: Partial<FriendRequest>) {
      const db = getFirestore();
      const { doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
      
      const updateData: any = { ...updates };
      if (updates.respondedAt) {
        updateData.respondedAt = serverTimestamp();
      }
      
      await updateDoc(doc(db, 'friendRequests', requestId), updateData);
    },
    
    async onChange(userId: string, cb: RequestListener) {
      const db = getFirestore();
      const { collection, query, where, or, onSnapshot } = await import('firebase/firestore');
      
      // Query friend requests where user is either sender or receiver
      const requestsRef = collection(db, 'friendRequests');
      const q = query(
        requestsRef,
        or(
          where('fromUserId', '==', userId),
          where('toUserId', '==', userId)
        )
      );
      
      // Register listener first so it gets the initial data
      if (!requestListeners.has(userId)) {
        requestListeners.set(userId, new Set());
      }
      requestListeners.get(userId)!.add(cb);
      
      // Set up real-time listener
      const listenerKey = `requests:${userId}`;
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const requests: FriendRequest[] = [];
          snapshot.forEach((doc) => {
            requests.push(convertFriendRequest(doc));
          });
          
          // Notify all listeners for this userId
          const listeners = requestListeners.get(userId);
          if (listeners) {
            listeners.forEach((listener) => listener(requests));
          }
        },
        (error) => {
          console.error('❌ Error listening to friend requests:', error);
        }
      );
      
      // Store unsubscribe function
      unsubscribeFunctions.set(listenerKey, unsubscribe);
      
      // Return cleanup function
      return () => {
        requestListeners.get(userId)?.delete(cb);
        if (requestListeners.get(userId)?.size === 0) {
          requestListeners.delete(userId);
          unsubscribeFunctions.get(listenerKey)?.();
          unsubscribeFunctions.delete(listenerKey);
        }
      };
    }
  },
  
  friendships: {
    async list(
      userId: string,
      options?: { pageSize?: number; lastDocSnapshot?: any }
    ) {
      const db = getFirestore();
      const { collection, query, where, or, getDocs, orderBy, limit: limitFn, startAfter: startAfterFn, QueryDocumentSnapshot } = await import('firebase/firestore');
      
      const friendshipsRef = collection(db, 'friendships');
      
      if (options?.pageSize || options?.lastDocSnapshot !== undefined) {
        // For pagination, use a simpler query (Firestore OR with pagination is complex)
        // We'll paginate user1Id queries and merge with user2Id if needed
        const pageSize = options.pageSize ?? 20;
        const constraints = [
          where('user1Id', '==', userId),
          orderBy('createdAt', 'desc'),
          ...(options.lastDocSnapshot ? [startAfterFn(options.lastDocSnapshot)] : []),
          limitFn(pageSize),
        ];
        const snapshot = await getDocs(query(friendshipsRef, ...constraints));
        const friendships = snapshot.docs.map(convertFriendship);
        return {
          friendships,
          hasMore: snapshot.docs.length === pageSize,
          lastDoc: snapshot.docs.at(-1) ?? null,
        };
      }
      
      const q = query(
        friendshipsRef,
        or(
          where('user1Id', '==', userId),
          where('user2Id', '==', userId)
        )
      );
      
      const snapshot = await getDocs(q);
      const friendships: Friendship[] = [];
      snapshot.forEach((doc) => {
        friendships.push(convertFriendship(doc));
      });
      
      return friendships;
    },
    
    async create(friendship: Friendship) {
      const db = getFirestore();
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      
      const id = friendship.id ?? createId('friendship');
      const record = {
        ...friendship,
        id,
        createdAt: friendship.createdAt || serverTimestamp(),
        lastInteractionAt: friendship.lastInteractionAt || serverTimestamp(),
      };
      
      // Remove id from the record (Firestore will use the document ID)
      const { id: _, ...recordWithoutId } = record;
      
      const docRef = await addDoc(collection(db, 'friendships'), recordWithoutId);
      return docRef.id;
    },
    
    async validate(userId: string, friendId: string) {
      const db = getFirestore();
      const { collection, query, where, getDocs } = await import('firebase/firestore');
      
      const friendshipsRef = collection(db, 'friendships');
      
      // Check both possible combinations (user1-user2 and user2-user1)
      const q1 = query(
        friendshipsRef,
        where('user1Id', '==', userId),
        where('user2Id', '==', friendId)
      );
      
      const q2 = query(
        friendshipsRef,
        where('user1Id', '==', friendId),
        where('user2Id', '==', userId)
      );
      
      const [snapshot1, snapshot2] = await Promise.all([
        getDocs(q1),
        getDocs(q2)
      ]);
      
      return !snapshot1.empty || !snapshot2.empty;
    }
  }
};

export default friendsService;

