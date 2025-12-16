import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Timestamp,
  DocumentData,
  QueryConstraint,
  QueryDocumentSnapshot,
  limit,
  startAfter,
} from 'firebase/firestore';
import type { Chore } from '../../types/chore';

export type ChoreTemplate = {
  id?: string;
  title: string;
  name?: string; // Alias for title for backward compatibility
  description?: string;
  category?: string;
  points?: number;
  defaultRecurrence?: string;
};

export type RotationConfig = {
  frequency: 'daily' | 'weekly' | 'monthly';
  startDate: Date;
  enabled?: boolean;
  rotationInterval?: 'daily' | 'weekly' | 'monthly';
  strategies?: Array<{ type: string; weight: number }>;
  fairnessThreshold?: number;
  workloadThreshold?: number;
  preferenceWeight?: number;
};

export type RotationStrategy = {
  type: string;
  weight: number;
};

export type AutoRotationConfig = RotationConfig;

const db = getFirestore();
const choresCollection = collection(db, 'chores');

const toDate = (value: unknown): Date | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  const parsed = new Date(value as string);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
};

const ensureStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length > 0) : [];

const mapChore = (docSnap: DocumentData): Chore => {
  const data = docSnap.data();
  const participantsFromDoc = ensureStringArray(data.participants ?? data.assignees);
  const baseChore: Chore = {
    id: docSnap.id,
    title: data.title ?? 'Untitled',
    description: data.description ?? undefined,
    category: data.category ?? 'general',
    assignedTo: data.assignedTo ?? data.assigneeId ?? undefined,
    groupId: data.groupId ?? '',
    points: Number(data.points ?? 0),
    dueDate: toDate(data.dueDate),
    completedAt: toDate(data.completedAt),
    completedBy: data.completedBy ?? undefined,
    isRecurring: Boolean(data.isRecurring),
    recurringPattern: data.recurringPattern,
    rotationType: data.rotationType ?? undefined,
    priorityLevel: data.priorityLevel ?? undefined,
    status: data.status ?? 'pending',
    createdBy: data.createdBy ?? '',
    createdAt: toDate(data.createdAt) ?? new Date(),
    updatedAt: toDate(data.updatedAt ?? data.lastModifiedAt ?? data.createdAt),
    photo: data.photo ?? undefined,
    verificationType: data.verificationType ?? undefined,
    verificationStatus: data.verificationStatus ?? undefined,
    verificationComments: data.verificationComments ?? undefined,
    estimatedDuration: typeof data.estimatedDuration === 'number' ? data.estimatedDuration : undefined,
    actualDuration: typeof data.actualDuration === 'number' ? data.actualDuration : undefined,
    tags: Array.isArray(data.tags) ? data.tags : undefined,
    calendarEventId: data.calendarEventId ?? undefined,
    notificationId: data.notificationId ?? undefined,
    choreType: data.choreType ?? 'individual',
    grabStatus: data.grabStatus ?? undefined,
    claimedBy: data.claimedBy ?? undefined,
    claimedAt: toDate(data.claimedAt),
    acceptedAt: toDate(data.acceptedAt),
    rejectedAt: toDate(data.rejectedAt),
    rejectionReason: data.rejectionReason ?? undefined,
    groupMembersNotified: Array.isArray(data.groupMembersNotified) ? data.groupMembersNotified : undefined,
    lastRotatedAt: toDate(data.lastRotatedAt),
    rotationReason: data.rotationReason ?? undefined,
    autoRotationEnabled: typeof data.autoRotationEnabled === 'boolean' ? data.autoRotationEnabled : undefined,
    version: typeof data.version === 'number' ? data.version : undefined,
    lastModifiedBy: data.lastModifiedBy ?? undefined,
    lastModifiedAt: toDate(data.lastModifiedAt),
  };
  const derivedParticipants = [
    ...participantsFromDoc,
    baseChore.assignedTo,
    baseChore.createdBy,
    baseChore.claimedBy,
    ...(baseChore.groupMembersNotified ?? []),
  ].filter((value): value is string => typeof value === 'string' && value.length > 0);
  const participants = Array.from(new Set(derivedParticipants));

  return {
    ...baseChore,
    participants,
    assignees: participants.length > 0 ? participants : baseChore.assignees,
  };
};

const writeTimestamps = () => ({
  updatedAt: serverTimestamp(),
  lastModifiedAt: serverTimestamp(),
});

const getChoreDoc = (choreId: string) => doc(db, 'chores', choreId);

const mergeChores = (...lists: Chore[][]) => {
  const map = new Map<string, Chore>();
  lists.flat().forEach((chore) => {
    if (chore?.id) {
      map.set(chore.id, chore);
    }
  });
  return Array.from(map.values()).sort((a, b) => {
    const aTime = (a.lastModifiedAt ?? a.updatedAt ?? a.completedAt ?? a.createdAt ?? new Date()).getTime();
    const bTime = (b.lastModifiedAt ?? b.updatedAt ?? b.completedAt ?? b.createdAt ?? new Date()).getTime();
    return bTime - aTime;
  });
};

const fetchChores = async (constraints: QueryConstraint[]) => {
  const snapshot = await getDocs(query(choresCollection, ...constraints));
  return snapshot.docs.map(mapChore);
};

const fetchPaginatedChores = async ({
  constraints,
  pageSize = 20,
  lastDocSnapshot,
}: {
  constraints: QueryConstraint[];
  pageSize?: number;
  lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null;
}) => {
  const queryConstraints = [
    ...constraints,
    ...(lastDocSnapshot ? [startAfter(lastDocSnapshot)] : []),
    limit(pageSize),
  ];
  const snapshot = await getDocs(query(choresCollection, ...queryConstraints));
  const chores = snapshot.docs.map(mapChore);
  return {
    chores,
    hasMore: snapshot.docs.length === pageSize,
    lastDoc: snapshot.docs.at(-1) ?? null,
  };
};

const subscribeAndMerge = (
  configs: Array<{ key: string; constraints: QueryConstraint[] }>,
  listener: (chores: Chore[]) => void,
  onError?: (error: unknown) => void,
) => {
  const buckets: Record<string, Chore[]> = {};

  const emit = () => {
    const chores = mergeChores(...Object.values(buckets));
    listener(chores);
  };

  const unsubscribes = configs.map(({ key, constraints }) =>
    onSnapshot(
      query(choresCollection, ...constraints),
      (snapshot) => {
        buckets[key] = snapshot.docs.map(mapChore);
        emit();
      },
      (error) => onError?.(error),
    ),
  );

  return () => {
    unsubscribes.forEach((unsub) => unsub());
  };
};

const categoryList = [
  { id: 'cleaning', label: 'Cleaning', name: 'Cleaning', icon: 'sparkles', color: '#3B82F6' },
  { id: 'cooking', label: 'Cooking', name: 'Cooking', icon: 'restaurant', color: '#F97316' },
  { id: 'shopping', label: 'Shopping', name: 'Shopping', icon: 'cart', color: '#10B981' },
  { id: 'general', label: 'General', name: 'General', icon: 'list', color: '#6B7280' },
];

const templates: ChoreTemplate[] = [];
const rotationConfigs = new Map<string, RotationConfig>();

const collectParticipantIds = (chore: Partial<Chore>): string[] => {
  const bucket = new Set<string>();
  const push = (value?: string | null) => {
    if (value && typeof value === 'string' && value.trim().length > 0) {
      bucket.add(value);
    }
  };
  const pushMany = (values?: string[]) => {
    if (Array.isArray(values)) {
      values.forEach((value) => push(value));
    }
  };

  push(chore.assignedTo);
  push(chore.createdBy);
  push(chore.claimedBy);
  pushMany(chore.participants);
  pushMany(chore.assignees);
  pushMany(chore.groupMembersNotified);

  return Array.from(bucket);
};

const prepareChorePayload = (chore: Partial<Chore>): Partial<Chore> => {
  const participants = collectParticipantIds(chore);
  if (participants.length === 0) {
    return chore;
  }

  const existingAssignees = Array.isArray(chore.assignees)
    ? chore.assignees.filter((value): value is string => typeof value === 'string')
    : [];

  const mergedAssignees = Array.from(new Set([...existingAssignees, ...participants]));

  return {
    ...chore,
    participants,
    assignees: mergedAssignees,
  };
};

export const choresService = {
  templates: {
    async list() {
      return templates;
    },
  },
  categories: {
    all() {
      return categoryList;
    },
    getById(id: string) {
      return categoryList.find((cat) => cat.id === id) ?? null;
    },
    detect(title: string) {
      const lower = title.toLowerCase();
      let id = 'general';
      if (lower.includes('cook') || lower.includes('meal')) id = 'cooking';
      else if (lower.includes('clean') || lower.includes('laundry')) id = 'cleaning';
      else if (lower.includes('shop') || lower.includes('buy')) id = 'shopping';

      return categoryList.find((cat) => cat.id === id) ?? categoryList.find((cat) => cat.id === 'general') ?? null;
    },
  },
  rewards: {
    async processReward(_payload: any) {
      return { success: true, status: 'completed' as const, reason: undefined };
    },
  },
  rotation: {
    getDefaultConfig(): RotationConfig {
      return {
        frequency: 'weekly',
        startDate: new Date(),
      };
    },
    getGroupConfig(groupId: string) {
      return rotationConfigs.get(groupId) ?? this.getDefaultConfig();
    },
    async updateGroupConfig(groupId: string, config: RotationConfig) {
      rotationConfigs.set(groupId, config);
    },
    async autoRotateGroupChores(_groupId: string, _config: RotationConfig) {
      return;
    },
  },
  chores: {
    async create(chore: Partial<Chore>) {
      const docRef = await addDoc(choresCollection, {
        ...prepareChorePayload(chore),
        createdAt: chore.createdAt ?? serverTimestamp(),
        ...writeTimestamps(),
      });
      return docRef.id;
    },
    async update(choreId: string, updates: Partial<Chore>) {
      await updateDoc(getChoreDoc(choreId), {
        ...prepareChorePayload(updates),
        ...writeTimestamps(),
      });
    },
    async delete(choreId: string) {
      await deleteDoc(getChoreDoc(choreId));
    },
    async ensure(chore: Partial<Chore>) {
      if (chore.id) {
        await setDoc(
          getChoreDoc(chore.id),
          {
            ...prepareChorePayload(chore),
            ...writeTimestamps(),
          },
          { merge: true },
        );
        return chore.id;
      }
      return this.create(chore);
    },
    async listByGroup(
      groupId: string,
      options?: { pageSize?: number; lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null }
    ) {
      if (options?.pageSize || options?.lastDocSnapshot !== undefined) {
        return fetchPaginatedChores({
          constraints: [where('groupId', '==', groupId), orderBy('createdAt', 'desc')],
          pageSize: options.pageSize,
          lastDocSnapshot: options.lastDocSnapshot,
        });
      }
      return fetchChores([where('groupId', '==', groupId), orderBy('createdAt', 'desc')]);
    },
    async listByUser(
      userId: string,
      options?: { pageSize?: number; lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null }
    ) {
      if (options?.pageSize || options?.lastDocSnapshot !== undefined) {
        // For pagination, we'll use a single query with OR conditions (simplified)
        // Note: Firestore doesn't support OR directly, so we'll use the most common query
        return fetchPaginatedChores({
          constraints: [where('createdBy', '==', userId), orderBy('createdAt', 'desc')],
          pageSize: options.pageSize,
          lastDocSnapshot: options.lastDocSnapshot,
        });
      }
      const [assigned, created, participant] = await Promise.all([
        fetchChores([where('assignedTo', '==', userId)]),
        fetchChores([where('createdBy', '==', userId)]),
        fetchChores([where('participants', 'array-contains', userId)]),
      ]);
      return mergeChores(assigned, created, participant);
    },
    async listCreatedByUser(userId: string) {
      return fetchChores([where('createdBy', '==', userId), orderBy('createdAt', 'desc')]);
    },
    async onUserChange(userId: string, callback: (chores: Chore[]) => void) {
      return subscribeAndMerge(
        [
          { key: 'assigned', constraints: [where('assignedTo', '==', userId)] },
          { key: 'created', constraints: [where('createdBy', '==', userId)] },
          { key: 'participant', constraints: [where('participants', 'array-contains', userId)] },
        ],
        callback,
      );
    },
    async onUserCreatedChange(userId: string, callback: (chores: Chore[]) => void) {
      return onSnapshot(
        query(choresCollection, where('createdBy', '==', userId)),
        (snapshot) => callback(snapshot.docs.map(mapChore)),
      );
    },
    async onGroupChange(groupId: string, callback: (chores: Chore[]) => void) {
      return onSnapshot(
        query(choresCollection, where('groupId', '==', groupId)),
        (snapshot) => callback(snapshot.docs.map(mapChore)),
      );
    },
    async get(choreId: string) {
      const snapshot = await getDoc(getChoreDoc(choreId));
      return snapshot.exists() ? mapChore(snapshot as DocumentData) : null;
    },
  },
};

export type ChoresService = typeof choresService;

export default choresService;

