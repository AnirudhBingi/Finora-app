/**
 * Meta Service Module
 * Handles badges, vibe tags, and leaderboards
 */

import {
  addDoc,
  collection,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import type { CommunityBadge, VibeTag, CommunityLeaderboard } from '../../../../types/community';
import { mapCommunityBadgeDoc, mapVibeTagDoc, mapLeaderboardDoc } from '../utils';

const db = getFirestore();

export const metaService = {
  async getAllBadges() {
    const badgeCollection = collection(db, 'community_badges');
    const snapshot = await getDocs(query(badgeCollection, limit(50)));
    return snapshot.docs.map(mapCommunityBadgeDoc);
  },
  async getAllVibeTags() {
    const tagsCollection = collection(db, 'vibe_tags');
    const snapshot = await getDocs(query(tagsCollection, limit(50)));
    return snapshot.docs.map(mapVibeTagDoc);
  },
  async getCommunityLeaderboards(_options: { type?: string; scope?: string; period?: string } = {}) {
    const leaderboardCollection = collection(db, 'community_leaderboards');
    const snapshot = await getDocs(query(leaderboardCollection, limit(20)));
    return snapshot.docs.map(mapLeaderboardDoc);
  },
  async addVibeTag(tag: { userId: string; tag: string; addedBy: string }) {
    const docRef = await addDoc(collection(db, 'vibe_tags'), {
      ...tag,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  },
};

