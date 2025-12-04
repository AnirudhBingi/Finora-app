/**
 * @fileoverview Community Feature Operations Module
 *
 * ✅ METRO HEAP FIX: Feature-specific operations module (< 300 lines)
 * Handles data access for community members, insights, and matches.
 *
 * @module features/community/operations
 * @version 1.0.0
 */

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
  limit,
} from 'firebase/firestore';
import { getFirestore } from '../../lib/firebase';
import { sanitizeForFirestore } from '../../utils/firestoreSanitizer';
import { getSafeCreatedAt, getSafeUpdatedAt } from '../../utils/timestampUtils';
import type { CommunityInsight, CommunityMember, User } from '../../types';

export interface UserMatch extends User {
  matchScore: number;
}

const db = getFirestore();
const HARD_FETCH_LIMIT = 200;

const normalizeTimestamps = (record: Record<string, any>, keys: string[]): Record<string, any> => {
  const normalized = { ...record };
  keys.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(normalized, key)) {
      const value = normalized[key];
      if (value && typeof value === 'object' && typeof value.toDate === 'function') {
        normalized[key] = value.toDate();
      }
    }
  });
  return normalized;
};

const calculateMatchScore = (
  userData: Record<string, any>,
  location: string,
  useCase: string
): number => {
  let score = 0;

  if (userData.location === location) {
    score += 50;
  }

  if (userData.useCase === useCase) {
    score += 30;
  }

  if (userData.preferences?.currency === 'USD') {
    score += 10;
  }

  if (userData.communityStats?.activityLevel === 'high') {
    score += 10;
  }

  if (userData.communityStats?.completionRate && userData.communityStats.completionRate > 0.8) {
    score += 20;
  }

  if (userData.communityStats?.responseTime && userData.communityStats.responseTime < 24) {
    score += 10;
  }

  return score;
};

export const communityOperations = {
  /** Get community matches for a user */
  async getCommunityMatches(
    userId: string,
    location: string,
    useCase: string
  ): Promise<UserMatch[]> {
    if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
      console.warn('⚠️ [communityOperations] getCommunityMatches called with invalid userId');
      return [];
    }

    try {
      console.log('🔄 [communityOperations] Fetching matches:', { userId, location, useCase });
      const usersRef = collection(db, 'users');
      let q = query(usersRef, where('isActive', '==', true), limit(HARD_FETCH_LIMIT));

      if (location) {
        q = query(q, where('location', '==', location));
      }

      const snapshot = await getDocs(q);
      const users: UserMatch[] = [];

      snapshot.forEach((docSnap) => {
        if (docSnap.id !== userId) {
          const userData = docSnap.data();
          const normalized = normalizeTimestamps(
            { id: docSnap.id, ...userData },
            ['createdAt', 'joinedAt', 'lastActiveAt']
          ) as User;

          users.push({
            ...normalized,
            matchScore: calculateMatchScore(userData, location, useCase),
          });
        }
      });

      const topMatches = users.sort((a, b) => b.matchScore - a.matchScore).slice(0, 10);
      console.log('✅ [communityOperations] Matches retrieved:', topMatches.length);
      return topMatches;
    } catch (error) {
      console.error('❌ [communityOperations] Failed to get community matches:', error);
      return [];
    }
  },

  /** List community members */
  async getCommunityMembers(limitCount: number = 50): Promise<CommunityMember[]> {
    if (!Number.isFinite(limitCount) || limitCount <= 0) {
      console.warn(
        '⚠️ [communityOperations] getCommunityMembers called with invalid limitCount, using default 50'
      );
      limitCount = 50;
    }

    try {
      console.log('🔄 [communityOperations] Fetching community members:', limitCount);
      const membersRef = collection(db, 'communityMembers');
      const q = query(membersRef, orderBy('engagementScore', 'desc'), limit(limitCount));
      const snapshot = await getDocs(q);
      const members: CommunityMember[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const member = normalizeTimestamps({ id: docSnap.id, ...data }, [
          'joinedAt',
          'lastActiveAt',
          'createdAt',
          'updatedAt',
        ]) as CommunityMember;
        members.push(member);
      });

      console.log('✅ [communityOperations] Members retrieved:', members.length);
      return members;
    } catch (error) {
      console.error('❌ [communityOperations] Failed to get community members:', error);
      return [];
    }
  },

  /** Create a community member */
  async createCommunityMember(
    member: Partial<CommunityMember> & { userId: string; userName: string; userEmail: string }
  ): Promise<string> {
    try {
      console.log('🔄 [communityOperations] Creating community member:', member);
      const membersRef = collection(db, 'communityMembers');
      const docRef = await addDoc(
        membersRef,
        sanitizeForFirestore({
          ...member,
          createdAt: getSafeCreatedAt(),
          updatedAt: getSafeUpdatedAt(),
        })
      );
      console.log('✅ [communityOperations] Community member created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ [communityOperations] Failed to create community member:', error);
      throw error;
    }
  },

  /** Update a community member via userId */
  async updateCommunityMemberByUserId(
    userId: string,
    updates: Partial<CommunityMember>
  ): Promise<void> {
    if (!userId) {
      console.warn('⚠️ [communityOperations] updateCommunityMemberByUserId called without userId');
      return;
    }

    try {
      console.log('🔄 [communityOperations] Updating community member:', userId, updates);
      const membersRef = collection(db, 'communityMembers');
      const memberQuery = query(membersRef, where('userId', '==', userId), limit(1));
      const snapshot = await getDocs(memberQuery);

      if (snapshot.empty) {
        console.warn('⚠️ [communityOperations] No community member found for user:', userId);
        return;
      }

      const targetDoc = snapshot.docs[0];
      const docRef = doc(db, 'communityMembers', targetDoc.id);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: getSafeUpdatedAt(),
      });
      console.log('✅ [communityOperations] Community member updated');
    } catch (error) {
      console.error('❌ [communityOperations] Failed to update community member:', error);
      throw error;
    }
  },

  /** Retrieve community insights */
  async getCommunityInsights(limitCount: number = 10): Promise<CommunityInsight[]> {
    if (!Number.isFinite(limitCount) || limitCount <= 0) {
      console.warn(
        '⚠️ [communityOperations] getCommunityInsights called with invalid limitCount, using default 10'
      );
      limitCount = 10;
    }

    try {
      console.log('🔄 [communityOperations] Fetching insights:', limitCount);
      const insightsRef = collection(db, 'communityInsights');
      const q = query(insightsRef, orderBy('capturedAt', 'desc'), limit(limitCount));
      const snapshot = await getDocs(q);
      const insights: CommunityInsight[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const insight = normalizeTimestamps({ id: docSnap.id, ...data }, [
          'capturedAt',
          'createdAt',
          'updatedAt',
        ]) as CommunityInsight;
        insights.push(insight);
      });

      console.log('✅ [communityOperations] Insights retrieved:', insights.length);
      return insights;
    } catch (error) {
      console.error('❌ [communityOperations] Failed to get community insights:', error);
      return [];
    }
  },
};


