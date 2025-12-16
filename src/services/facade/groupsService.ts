import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  QueryDocumentSnapshot,
  limit,
  startAfter,
} from 'firebase/firestore';
import type { Group } from '../../types/group';

type GroupListener = (items: Group[]) => void;

const db = getFirestore();
const groupsCollection = collection(db, 'groups');

const toDate = (value: unknown, fallback = new Date()): Date => {
  if (!value) return fallback;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  const parsed = new Date(value as string);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
};

const mapGroup = (docSnap: DocumentData): Group => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    name: data.name ?? 'Group',
    description: data.description ?? undefined,
    members: Array.isArray(data.members) ? data.members : [],
    createdBy: data.createdBy ?? '',
    createdAt: toDate(data.createdAt),
    isActive: data.isActive ?? true,
    type: data.type ?? 'other',
    currency: data.currency ?? 'USD',
    settings: data.settings ?? {},
  };
};

const normalizeMembers = (members?: string[]) =>
  Array.isArray(members) ? members.filter((member): member is string => typeof member === 'string') : [];

export const groupsService = {
  records: {
    async create(group: Group) {
      const payload = {
        ...group,
        members: normalizeMembers(group.members),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (group.id) {
        await setDoc(doc(db, 'groups', group.id), payload, { merge: true });
        return group.id;
      }

      const docRef = await addDoc(groupsCollection, payload);
      return docRef.id;
    },
    async update(groupId: string, updates: Partial<Group>) {
      await updateDoc(doc(db, 'groups', groupId), {
        ...updates,
        members: updates.members ? normalizeMembers(updates.members) : undefined,
        updatedAt: serverTimestamp(),
      });
    },
    async delete(groupId: string) {
      await deleteDoc(doc(db, 'groups', groupId));
    },
    async list(
      userId: string,
      options?: { pageSize?: number; lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null }
    ) {
      if (!userId) return options?.pageSize ? { groups: [], hasMore: false, lastDoc: null } : [];
      
      if (options?.pageSize || options?.lastDocSnapshot !== undefined) {
        const constraints = [
          where('members', 'array-contains', userId),
          orderBy('createdAt', 'desc'),
          ...(options.lastDocSnapshot ? [startAfter(options.lastDocSnapshot)] : []),
          limit(options.pageSize ?? 20),
        ];
        const snapshot = await getDocs(query(groupsCollection, ...constraints));
        const groups = snapshot.docs.map(mapGroup);
        return {
          groups,
          hasMore: snapshot.docs.length === (options.pageSize ?? 20),
          lastDoc: snapshot.docs.at(-1) ?? null,
        };
      }
      
      const snapshot = await getDocs(
        query(groupsCollection, where('members', 'array-contains', userId), orderBy('createdAt', 'desc')),
      );
      return snapshot.docs.map(mapGroup);
    },
    subscribe(userId: string, listener: GroupListener) {
      if (!userId) {
        listener([]);
        return () => {};
      }

      const unsubscribe = onSnapshot(
        query(groupsCollection, where('members', 'array-contains', userId)),
        (snapshot) => {
          listener(snapshot.docs.map(mapGroup));
        },
      );

      return () => {
        unsubscribe();
      };
    },
    async cleanup(_userId: string) {
      return [];
    },
  },
  invites: {
    async share(_method: 'email' | 'sms' | 'share') {},
    async openQRCode(_navigation: any) {},
  },
  conflicts: {
    resolveManually(conflictId: string, _resolution: any) {
      return { id: conflictId, resolved: true };
    },
  },
};

export default groupsService;

