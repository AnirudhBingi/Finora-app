/**
 * Shared utilities for Community services
 */

import { Timestamp } from 'firebase/firestore';
import type { DocumentData } from 'firebase/firestore';
import type {
  MarketplaceItem,
  RoomListing,
  RoommateSearch,
  CommunityEvent,
  CommunityPost,
  FeedComment,
  CommunityBadge,
  VibeTag,
  CommunityLeaderboard,
} from '../../../types/community';
import type { QueryDocumentSnapshot, QueryConstraint } from 'firebase/firestore';
import { collection, query, orderBy, startAfter, limit, getDocs } from 'firebase/firestore';

export const toDate = (value: unknown): Date => {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  const parsed = new Date(value as string);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

export const ensureArray = <T>(value: unknown, defaultValue: T[] = []): T[] => 
  (Array.isArray(value) ? value : defaultValue);

export const mapCommunityPost = (docSnap: DocumentData): CommunityPost => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    userId: data.userId ?? '',
    userName: data.userName ?? 'Community Member',
    userProfilePicture: data.userProfilePicture ?? undefined,
    userReliabilityScore: Number(data.userReliabilityScore ?? 0),
    type: data.type ?? 'general',
    title: data.title ?? '',
    content: data.content ?? '',
    images: ensureArray<string>(data.images),
    location: data.location ?? undefined,
    groupId: data.groupId ?? undefined,
    groupName: data.groupName ?? undefined,
    sharedWithFriends: ensureArray<string>(data.sharedWithFriends),
    isPublic: data.isPublic ?? true,
    accommodationDetails: data.accommodationDetails ?? undefined,
    marketplaceDetails: data.marketplaceDetails ?? undefined,
    roommateSearchDetails: data.roommateSearchDetails ?? undefined,
    likes: Number(data.likes ?? 0),
    comments: Number(data.comments ?? 0),
    shares: Number(data.shares ?? 0),
    views: Number(data.views ?? 0),
    userLiked: Boolean(data.userLiked),
    userCommented: Boolean(data.userCommented),
    userShared: Boolean(data.userShared),
    tags: ensureArray<string>(data.tags),
    isActive: data.isActive ?? true,
    isVerified: data.isVerified ?? false,
    isStory: data.isStory ?? false,
    storyExpiresAt: data.storyExpiresAt ? toDate(data.storyExpiresAt) : undefined,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt ?? data.createdAt),
    expiresAt: data.expiresAt ? toDate(data.expiresAt) : undefined,
    status: data.status ?? 'active',
    flaggedBy: ensureArray<string>(data.flaggedBy),
    moderationNotes: data.moderationNotes ?? undefined,
  };
};

export const mapMarketplaceItem = (docSnap: DocumentData): MarketplaceItem => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    userId: data.userId ?? '',
    userName: data.userName ?? 'Community Member',
    userReliabilityScore: Number(data.userReliabilityScore ?? 0),
    title: data.title ?? '',
    description: data.description ?? '',
    category: data.category ?? 'other',
    condition: data.condition ?? 'good',
    price: Number(data.price ?? 0),
    currency: data.currency ?? 'USD',
    isNegotiable: data.isNegotiable ?? false,
    photos: ensureArray<string>(data.photos),
    highlightInStories: data.highlightInStories ?? false,
    storyExpiresAt: data.storyExpiresAt ? toDate(data.storyExpiresAt) : undefined,
    pickupLocation: data.pickupLocation ?? '',
    city: data.city ?? '',
    coordinates: data.coordinates ?? undefined,
    availableFrom: toDate(data.availableFrom ?? data.createdAt),
    availableUntil: data.availableUntil ? toDate(data.availableUntil) : toDate(data.availableFrom ?? data.createdAt),
    isBundle: data.isBundle ?? false,
    bundleItems: ensureArray<string>(data.bundleItems),
    bundleDiscount: typeof data.bundleDiscount === 'number' ? data.bundleDiscount : undefined,
    status: data.status ?? 'available',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt ?? data.createdAt),
    pickupScheduling: data.pickupScheduling ?? false,
    availablePickupTimes: ensureArray<string>(data.availablePickupTimes),
  };
};

export const mapRoomListing = (docSnap: DocumentData): RoomListing => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    userId: data.userId ?? '',
    userName: data.userName ?? 'Community Member',
    userReliabilityScore: Number(data.userReliabilityScore ?? 0),
    title: data.title ?? '',
    description: data.description ?? '',
    rent: Number(data.rent ?? 0),
    currency: data.currency ?? 'USD',
    deposit: Number(data.deposit ?? 0),
    utilities: Number(data.utilities ?? 0),
    address: data.address ?? '',
    city: data.city ?? '',
    state: data.state ?? '',
    zipCode: data.zipCode ?? '',
    coordinates: data.coordinates ?? undefined,
    roomType: data.roomType ?? 'private',
    furnished: data.furnished ?? false,
    availableFrom: toDate(data.availableFrom ?? data.createdAt),
    leaseTerm: data.leaseTerm ?? 'monthly',
    photos: ensureArray<string>(data.photos),
    highlightInStories: data.highlightInStories ?? false,
    storyExpiresAt: data.storyExpiresAt ? toDate(data.storyExpiresAt) : undefined,
    lifestyleTags: ensureArray<string>(data.lifestyleTags),
    petFriendly: data.petFriendly ?? false,
    smokingAllowed: data.smokingAllowed ?? false,
    contactPhone: data.contactPhone ?? undefined,
    contactEmail: data.contactEmail ?? undefined,
    availableForViewing: data.availableForViewing ?? false,
    viewingTimes: ensureArray<string>(data.viewingTimes),
    status: data.status ?? 'active',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt ?? data.createdAt),
    escrowEnabled: data.escrowEnabled ?? false,
    escrowAmount: typeof data.escrowAmount === 'number' ? data.escrowAmount : undefined,
    escrowStatus: data.escrowStatus ?? undefined,
  };
};

export const mapRoommateSearch = (docSnap: DocumentData): RoommateSearch => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    userId: data.userId ?? '',
    userName: data.userName ?? 'Community Member',
    userReliabilityScore: Number(data.userReliabilityScore ?? 0),
    title: data.title ?? '',
    description: data.description ?? '',
    budget: data.budget ?? { min: 0, max: 0, currency: 'USD' },
    preferredCities: ensureArray<string>(data.preferredCities),
    maxDistance: Number(data.maxDistance ?? 0),
    lifestyleTags: ensureArray<string>(data.lifestyleTags),
    petFriendly: data.petFriendly ?? false,
    smokingAllowed: data.smokingAllowed ?? false,
    highlightInStories: data.highlightInStories ?? false,
    storyExpiresAt: data.storyExpiresAt ? toDate(data.storyExpiresAt) : undefined,
    roommateCount: Number(data.roommateCount ?? 1),
    genderPreference: data.genderPreference ?? 'any',
    ageRange: data.ageRange ?? undefined,
    moveInDate: toDate(data.moveInDate ?? data.createdAt),
    leaseTerm: data.leaseTerm ?? 'monthly',
    contactPhone: data.contactPhone ?? undefined,
    contactEmail: data.contactEmail ?? undefined,
    status: data.status ?? 'active',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt ?? data.createdAt),
  };
};

export const mapCommunityEvent = (docSnap: DocumentData): CommunityEvent => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title ?? '',
    description: data.description ?? '',
    organizerId: data.organizerId ?? '',
    organizerName: data.organizerName ?? 'Community Member',
    eventType: data.eventType ?? 'other',
    startDate: toDate(data.startDate ?? data.createdAt),
    endDate: toDate(data.endDate ?? data.startDate ?? data.createdAt),
    location: data.location ?? { address: '', city: '' },
    maxAttendees: typeof data.maxAttendees === 'number' ? data.maxAttendees : undefined,
    currentAttendees: Number(data.currentAttendees ?? 0),
    attendees: ensureArray<string>(data.attendees),
    isPublic: data.isPublic ?? true,
    images: ensureArray<string>(data.images),
    coverImage: data.coverImage ?? undefined,
    highlightInStories: data.highlightInStories ?? false,
    storyExpiresAt: data.storyExpiresAt ? toDate(data.storyExpiresAt) : undefined,
    status: data.status ?? 'upcoming',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt ?? data.createdAt),
  };
};

export const mapFeedComment = (docSnap: DocumentData): FeedComment => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    postId: data.postId ?? data.contentId ?? '',
    userId: data.userId ?? '',
    userName: data.userName ?? 'Community Member',
    userProfilePicture: data.userProfilePicture ?? undefined,
    content: data.content ?? '',
    likes: Number(data.likes ?? 0),
    userLiked: Boolean(data.userLiked),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt ?? data.createdAt),
    parentCommentId: data.parentCommentId ?? undefined,
  };
};

export const mapCommunityBadgeDoc = (docSnap: DocumentData): CommunityBadge => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    userId: data.userId ?? '',
    type: data.type ?? 'achievement',
    name: data.name ?? 'Badge',
    description: data.description ?? '',
    icon: data.icon ?? 'star',
    earnedAt: toDate(data.earnedAt ?? data.createdAt ?? new Date()),
    expiresAt: data.expiresAt ? toDate(data.expiresAt) : undefined,
    isActive: data.isActive ?? true,
    category: data.category ?? 'achievement',
    color: data.color ?? undefined,
  };
};

export const mapVibeTagDoc = (docSnap: DocumentData): VibeTag => {
  const data = docSnap.data();
  const tagValue = data.tag ?? 'organized';
  return {
    id: docSnap.id,
    userId: data.userId ?? '',
    tag: tagValue,
    addedBy: data.addedBy ?? data.userId ?? '',
    addedAt: toDate(data.addedAt ?? data.createdAt ?? new Date()),
    isVerified: data.isVerified ?? false,
    verificationCount: Number(data.verificationCount ?? 0),
  };
};

export const mapLeaderboardDoc = (docSnap: DocumentData): CommunityLeaderboard => {
  const data = docSnap.data();
  const rawEntries = Array.isArray(data.entries) ? data.entries : [];
  const entries = rawEntries.map((entry: any, index: number) => ({
    userId: entry?.userId ?? '',
    userName: entry?.userName ?? 'Member',
    reliabilityScore: Number(entry?.reliabilityScore ?? 0),
    rank: Number(entry?.rank ?? index + 1),
    totalExpenses: Number(entry?.totalExpenses ?? 0),
    totalChores: Number(entry?.totalChores ?? 0),
    totalPoints: Number(entry?.totalPoints ?? 0),
    lastActiveAt: toDate(entry?.lastActiveAt ?? new Date()),
  }));

  return {
    id: docSnap.id,
    type: data.type ?? 'global',
    scope: data.scope ?? 'global',
    period: data.period ?? 'all_time',
    entries,
    lastUpdated: toDate(data.lastUpdated ?? data.updatedAt ?? new Date()),
    nextUpdate: toDate(data.nextUpdate ?? new Date()),
    totalParticipants: Number(data.totalParticipants ?? entries.length),
  };
};

export const getPaginatedDocs = async <T>({
  collectionRef,
  mapper,
  pageSize = 10,
  lastDocSnapshot,
  constraints = [],
}: {
  collectionRef: ReturnType<typeof collection>;
  mapper: (doc: DocumentData) => T;
  pageSize?: number;
  lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null;
  constraints?: QueryConstraint[];
}) => {
  const baseQuery = [
    orderBy('createdAt', 'desc'),
    ...(lastDocSnapshot ? [startAfter(lastDocSnapshot)] : []),
    limit(pageSize),
  ];
  const snapshot = await getDocs(query(collectionRef, ...(constraints ?? []), ...baseQuery));
  const docs = snapshot.docs.map(mapper);
  return {
    items: docs,
    hasMore: snapshot.docs.length === pageSize,
    lastDoc: snapshot.docs.at(-1) ?? null,
  };
};

