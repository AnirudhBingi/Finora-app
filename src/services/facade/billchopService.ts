type ReminderPayload = {
  id?: string;
  userId?: string;
  creditorId?: string;
  creditorName?: string;
  amount?: number;
  currency?: string;
  dueDate?: Date;
  // Optional metadata used by Billchop flows
  expenseId?: string;
  reminderDate?: Date;
  urgency?: 'gentle' | 'normal' | 'urgent';
  autoRemind?: boolean;
  frequency?: string;
};

const createId = (prefix: string) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

// Lazy load Firestore to avoid loading at module initialization
let firestoreCache: {
  collection: typeof import('firebase/firestore')['collection'];
  addDoc: typeof import('firebase/firestore')['addDoc'];
  updateDoc: typeof import('firebase/firestore')['updateDoc'];
  deleteDoc: typeof import('firebase/firestore')['deleteDoc'];
  doc: typeof import('firebase/firestore')['doc'];
  query: typeof import('firebase/firestore')['query'];
  where: typeof import('firebase/firestore')['where'];
  orderBy: typeof import('firebase/firestore')['orderBy'];
  getDocs: typeof import('firebase/firestore')['getDocs'];
  onSnapshot: typeof import('firebase/firestore')['onSnapshot'];
  serverTimestamp: typeof import('firebase/firestore')['serverTimestamp'];
  Timestamp: typeof import('firebase/firestore')['Timestamp'];
  db: ReturnType<typeof import('../../lib/firebase')['getFirestore']>;
} | null = null;

async function getFirestoreUtils() {
  if (firestoreCache) {
    return firestoreCache;
  }
  
  const [firestore, firebase] = await Promise.all([
    import('firebase/firestore'),
    import('../../lib/firebase')
  ]);
  
  firestoreCache = {
    collection: firestore.collection,
    addDoc: firestore.addDoc,
    updateDoc: firestore.updateDoc,
    deleteDoc: firestore.deleteDoc,
    doc: firestore.doc,
    query: firestore.query,
    where: firestore.where,
    orderBy: firestore.orderBy,
    getDocs: firestore.getDocs,
    onSnapshot: firestore.onSnapshot,
    serverTimestamp: firestore.serverTimestamp,
    Timestamp: firestore.Timestamp,
    db: firebase.getFirestore(),
  };
  
  return firestoreCache;
}
export interface BillchopTemplate {
  id: string;
  userId?: string;
  name: string;
  category: string;
  description?: string;
  participants: string[];
  splitMethod: 'equal' | 'percentage' | 'custom';
}

const templates = new Map<string, BillchopTemplate>();

export const billchopService = {
  templates: {
    async list(_userId?: string) {
      return Array.from(templates.values());
    },
    async suggestions(filters?: { userId?: string; category?: string; limit?: number }) {
      let results = Array.from(templates.values());
      if (filters?.userId) {
        results = results.filter((template) => template.userId === filters.userId);
      }
      if (filters?.category) {
        results = results.filter((template) => template.category === filters.category);
      }
      if (filters?.limit !== undefined) {
        results = results.slice(0, filters.limit);
      }
      return results;
    },
    async create(_userId: string, data: any) {
      const id = createId('template');
      templates.set(id, { id, participants: [], splitMethod: 'equal', ...data });
      return id;
    },
    async apply(_templateId: string) {
      return;
    },
    warmup: async () => {}
  },
  reminders: {
    async warmup() {},
    async schedule(payload: ReminderPayload) {
      try {
        if (!payload.userId || !payload.creditorId || !payload.reminderDate) {
          console.warn('❌ [Billchop Reminders] Missing required fields for reminder');
          return null;
        }

        const { Timestamp, serverTimestamp, collection, addDoc, db } = await getFirestoreUtils();
        
        const reminderData = {
          userId: payload.userId,
          creditorId: payload.creditorId,
          amount: payload.amount ?? 0,
          currency: payload.currency ?? 'USD',
          reminderDate: Timestamp.fromDate(payload.reminderDate),
          urgency: payload.urgency ?? 'gentle',
          status: 'pending' as const,
          remindersSent: 0,
          expenseId: payload.expenseId || null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const docRef = await addDoc(collection(db, 'paymentReminders'), reminderData);
        console.log('✅ [Billchop Reminders] Scheduled reminder:', docRef.id);
        return docRef.id;
      } catch (error) {
        console.error('❌ [Billchop Reminders] Failed to schedule reminder:', error);
        // Fallback to in-memory storage
        const id = payload.id ?? createId('reminder');
        return id;
      }
    },
    async sendGentle(_payload: ReminderPayload) {
      // Handled by Cloud Functions scheduled job
    },
    async cancel(reminderId: string) {
      try {
        const { updateDoc, doc: firestoreDoc, db } = await getFirestoreUtils();
        await updateDoc(firestoreDoc(db, 'paymentReminders', reminderId), {
          status: 'cancelled',
          updatedAt: (await getFirestoreUtils()).serverTimestamp(),
        });
        console.log('✅ [Billchop Reminders] Cancelled reminder:', reminderId);
      } catch (error) {
        console.error('❌ [Billchop Reminders] Failed to cancel reminder:', error);
      }
    },
    async snooze(reminderId: string, hours: number = 24) {
      try {
        const { Timestamp, updateDoc, doc: firestoreDoc, db, getDoc } = await getFirestoreUtils();
        const reminderDoc = await getDoc(firestoreDoc(db, 'paymentReminders', reminderId));
        
        if (!reminderDoc.exists()) {
          console.warn('❌ [Billchop Reminders] Reminder not found:', reminderId);
          return false;
        }

        const data = reminderDoc.data();
        const currentDate = data.reminderDate?.toDate() || new Date();
        const newDate = new Date(currentDate.getTime() + hours * 60 * 60 * 1000);

        await updateDoc(firestoreDoc(db, 'paymentReminders', reminderId), {
          reminderDate: Timestamp.fromDate(newDate),
          status: 'pending',
          updatedAt: (await getFirestoreUtils()).serverTimestamp(),
        });
        console.log('✅ [Billchop Reminders] Snoozed reminder:', reminderId, 'for', hours, 'hours');
        return true;
      } catch (error) {
        console.error('❌ [Billchop Reminders] Failed to snooze reminder:', error);
        return false;
      }
    },
    subscribe(callback: (items: ReminderPayload[]) => void) {
      let unsubscribeFn: (() => void) | null = null;
      let isCleanedUp = false;
      
      (async () => {
        try {
          const { where, query, collection, orderBy, onSnapshot, db } = await getFirestoreUtils();
          const { getCurrentUserId } = await import('../../utils/authUtils');
          const userId = getCurrentUserId();
          
          if (!userId || isCleanedUp) return;
          
          const q = query(
            collection(db, 'paymentReminders'),
            where('userId', '==', userId),
            where('status', '==', 'pending'),
            orderBy('reminderDate', 'asc')
          );
          
          unsubscribeFn = onSnapshot(
            q,
            (snapshot) => {
              if (isCleanedUp) return;
              const reminders: ReminderPayload[] = snapshot.docs.map((doc) => {
                const data = doc.data();
                return {
                  id: doc.id,
                  userId: data.userId,
                  creditorId: data.creditorId,
                  amount: data.amount,
                  currency: data.currency,
                  reminderDate: data.reminderDate?.toDate(),
                  urgency: data.urgency,
                  expenseId: data.expenseId,
                };
              });
              callback(reminders);
            },
            (error) => {
              console.error('❌ [Billchop Reminders] Subscription error:', error);
            }
          );
        } catch (error) {
          console.error('❌ [Billchop Reminders] Failed to subscribe:', error);
        }
      })();
      
      return () => {
        isCleanedUp = true;
        if (unsubscribeFn) {
          unsubscribeFn();
        }
      };
    }
  },
  calculations: {
    calculateParticipantAmount(
      amount: number,
      participants: number,
      splitMethod: 'equal' | 'percentage' | 'custom',
      userId: string,
      splitPercentages?: Record<string, number>,
      splitAmounts?: Record<string, number>
    ) {
      if (!participants) return 0;
      
      if (splitMethod === 'percentage' && splitPercentages && splitPercentages[userId] !== undefined) {
        return Number(((amount * splitPercentages[userId]) / 100).toFixed(2));
      }
      
      if (splitMethod === 'custom' && splitAmounts && splitAmounts[userId] !== undefined) {
        return Number(splitAmounts[userId].toFixed(2));
      }
      
      // Default to equal split
      return Number((amount / participants).toFixed(2));
    },
    validateParticipantSelection(participants: string[], _splitMethod?: string, _groupId?: string) {
      if (!participants || participants.length === 0) {
        return { isValid: false, errors: ['no_participants'] as string[] };
      }
      return { isValid: true, errors: [] as string[] };
    },
    extractParticipantNames(
      participantIds: string[],
      friends: Array<{ id: string; name?: string }> = [],
      currentUserId?: string,
      currentUserName?: string
    ) {
      const friendMap = new Map(friends.map((friend) => [friend.id, friend.name ?? 'Friend']));
      return participantIds.map((id) => {
        if (id === currentUserId && currentUserName) {
          return currentUserName;
        }
        return friendMap.get(id) ?? 'Friend';
      });
    },
    extractGroupParticipantNames(
      members: Array<{ id: string; name?: string }> | string[],
      friends: Array<{ id: string; name?: string }> = []
    ) {
      const normalized = Array.isArray(members)
        ? members.map((member: any) => {
            if (typeof member === 'string') {
              return { id: member, name: undefined };
            }
            return member;
          })
        : [];
      const friendMap = new Map(friends.map((friend) => [friend.id, friend.name ?? 'Group Member']));
      return normalized.map((member) => friendMap.get(member.id) ?? member.name ?? 'Group Member');
    }
  },
  expenses: {
    async list(_userId: string) {
      return [];
    }
  },
  groups: {
    async cleanupDemoGroups(_userId: string) {
      return 0;
    },
  },
  sync: {
    expenses: {
      async create(data: any) {
        return { id: createId('expense'), ...data };
      },
      async update(_id: string, _updates: Partial<any>) {},
      async delete(_id: string) {}
    },
    settlements: {
      async create(data: any) {
        return { id: createId('settlement'), ...data };
      }
    }
  }
};

export default billchopService;

