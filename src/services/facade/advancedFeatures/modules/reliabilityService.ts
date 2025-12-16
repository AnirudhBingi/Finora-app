/**
 * Reliability Service Module
 * Handles reliability scores and trust calculations for community features
 * 
 * Scoring Breakdown:
 * - Account Verification: 40% (most important for strangers)
 * - Billchop/Split Bill: 15%
 * - Chores: 15%
 * - Community Contributions: 15%
 * 
 * Total: 85% (remaining 15% can be used for future metrics)
 */

import type { ReliabilityScore } from '../../../../types/community';
import { getAuth } from '../../../../lib/firebase';
import { getFirestore } from '../../../../lib/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';

const db = getFirestore();

interface CalculationData {
  userId: string;
  expenses?: any[];
  chores?: any[];
  transactions?: any[];
  friends?: any[];
  groups?: any[];
}

/**
 * Calculate verification score (0-100)
 * Based on: email verification, phone verification, 2FA
 */
async function calculateVerificationScore(userId: string): Promise<number> {
  try {
    const auth = getAuth();
    const firebaseUser = auth.currentUser;
    
    // Get user document from Firestore
    const userDoc = await getDoc(doc(db, 'users', userId));
    const userData = userDoc.exists() ? userDoc.data() : null;
    
    let score = 0;
    
    // Email verification (33.33 points)
    if (firebaseUser?.emailVerified || userData?.emailVerified) {
      score += 33.33;
    }
    
    // Phone verification (33.33 points)
    if (userData?.phone || userData?.phoneNumber || firebaseUser?.phoneNumber) {
      score += 33.33;
    }
    
    // 2FA enabled (33.34 points) - check if 2FA is enabled
    // This would need to be stored in user document or auth settings
    if (userData?.twoFactorEnabled || userData?.securitySettings?.twoFactorEnabled) {
      score += 33.34;
    }
    
    return Math.min(100, Math.round(score));
  } catch (error) {
    console.error('❌ Error calculating verification score:', error);
    return 0;
  }
}

/**
 * Calculate billchop/split bill score (0-100)
 * Based on: settlement timeliness, payment consistency, dispute resolution
 */
async function calculateBillchopScore(userId: string, expenses: any[] = []): Promise<{ score: number; metrics: any }> {
  try {
    // Filter expenses where user is involved (paid by or split between)
    const userExpenses = expenses.filter(exp => 
      exp.paidBy === userId || 
      (exp.splitBetween && exp.splitBetween.includes(userId)) ||
      exp.createdBy === userId
    );
    
    if (userExpenses.length === 0) {
      return {
        score: 0,
        metrics: {
          settlementTimeliness: 0,
          paymentConsistency: 0,
          disputeResolutionRate: 100,
          groupParticipationLevel: 'low' as const,
          currencyDiversity: 0,
          averageSettlementDays: 0,
          totalSplitExpenses: 0,
          onTimeSettlements: 0
        }
      };
    }
    
    // Calculate settlement timeliness (settlements within 7 days)
    const settledExpenses = userExpenses.filter(exp => exp.settledAt || exp.status === 'settled');
    const onTimeSettlements = settledExpenses.filter(exp => {
      if (!exp.settledAt || !exp.createdAt) return false;
      const createdAt = exp.createdAt?.toDate?.() || 
                       (exp.createdAt instanceof Date ? exp.createdAt : new Date(exp.createdAt));
      const settledAt = exp.settledAt?.toDate?.() || 
                       (exp.settledAt instanceof Date ? exp.settledAt : new Date(exp.settledAt));
      const daysToSettle = (settledAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
      return daysToSettle <= 7;
    });
    
    const settlementTimeliness = settledExpenses.length > 0 
      ? (onTimeSettlements.length / settledExpenses.length) * 100 
      : 0;
    
    // Payment consistency (percentage of expenses settled)
    const paymentConsistency = (settledExpenses.length / userExpenses.length) * 100;
    
    // Group participation
    const groupExpenses = userExpenses.filter(exp => exp.groupId);
    const participationLevel = groupExpenses.length >= userExpenses.length * 0.5 ? 'high' :
                               groupExpenses.length >= userExpenses.length * 0.25 ? 'medium' : 'low';
    
    // Currency diversity
    const currencies = new Set(userExpenses.map(exp => exp.currency || 'USD'));
    const currencyDiversity = currencies.size;
    
    // Average settlement days
    const settlementDays = settledExpenses.map(exp => {
      if (!exp.settledAt || !exp.createdAt) return 0;
      const createdAt = exp.createdAt?.toDate?.() || 
                       (exp.createdAt instanceof Date ? exp.createdAt : new Date(exp.createdAt));
      const settledAt = exp.settledAt?.toDate?.() || 
                       (exp.settledAt instanceof Date ? exp.settledAt : new Date(exp.settledAt));
      return (settledAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
    });
    const averageSettlementDays = settlementDays.length > 0
      ? settlementDays.reduce((a, b) => a + b, 0) / settlementDays.length
      : 0;
    
    // Calculate overall score (weighted average: 50% timeliness, 50% consistency)
    const score = (
      settlementTimeliness * 0.5 +
      paymentConsistency * 0.5
    );
    
    return {
      score: Math.min(100, Math.round(score)),
      metrics: {
        settlementTimeliness: Math.round(settlementTimeliness),
        paymentConsistency: Math.round(paymentConsistency),
        disputeResolutionRate: Math.round(disputeResolutionRate),
        groupParticipationLevel: participationLevel,
        currencyDiversity,
        averageSettlementDays: Math.round(averageSettlementDays * 10) / 10,
        totalSplitExpenses: userExpenses.length,
        onTimeSettlements: onTimeSettlements.length
      }
    };
  } catch (error) {
    console.error('❌ Error calculating billchop score:', error);
    return {
      score: 0,
      metrics: {
        settlementTimeliness: 0,
        paymentConsistency: 0,
        disputeResolutionRate: 100, // Keep for compatibility but not used in calculation
        groupParticipationLevel: 'low' as const,
        currencyDiversity: 0,
        averageSettlementDays: 0,
        totalSplitExpenses: 0,
        onTimeSettlements: 0
      }
    };
  }
}

/**
 * Calculate chore score (0-100)
 * Based on: completion rate, punctuality, quality
 */
async function calculateChoreScore(userId: string, chores: any[] = []): Promise<{ score: number; metrics: any }> {
  try {
    // Filter chores assigned to user
    const userChores = chores.filter(chore => chore.assignedTo === userId);
    
    if (userChores.length === 0) {
      return {
        score: 0,
        metrics: {
          completionRate: 0,
          punctualityScore: 0,
          qualityScore: 0,
          initiativeRate: 0,
          categoryExpertise: [],
          grabTaskParticipation: 0,
          totalGroupChores: 0,
          completedGroupChores: 0
        }
      };
    }
    
    // Completion rate
    const completedChores = userChores.filter(chore => 
      chore.status === 'completed' || chore.completedAt
    );
    const completionRate = (completedChores.length / userChores.length) * 100;
    
    // Punctuality (completed on time)
    const onTimeChores = completedChores.filter(chore => {
      if (!chore.dueDate || !chore.completedAt) return false;
      const dueDate = chore.dueDate?.toDate?.() || 
                     (chore.dueDate instanceof Date ? chore.dueDate : new Date(chore.dueDate));
      const completedAt = chore.completedAt?.toDate?.() || 
                         (chore.completedAt instanceof Date ? chore.completedAt : new Date(chore.completedAt));
      return completedAt <= dueDate;
    });
    const punctualityScore = completedChores.length > 0
      ? (onTimeChores.length / completedChores.length) * 100
      : 0;
    
    // Quality score (based on verification/approval)
    const verifiedChores = completedChores.filter(chore => 
      chore.verified || chore.approved || chore.qualityScore
    );
    const qualityScore = completedChores.length > 0
      ? (verifiedChores.length / completedChores.length) * 100
      : 0;
    
    // Initiative rate (self-assigned vs assigned)
    const selfAssigned = userChores.filter(chore => 
      chore.assignedBy === userId || !chore.assignedBy
    );
    const initiativeRate = (selfAssigned.length / userChores.length) * 100;
    
    // Category expertise (most common categories)
    const categoryCounts: Record<string, number> = {};
    completedChores.forEach(chore => {
      const category = chore.category || 'other';
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });
    const categoryExpertise = Object.entries(categoryCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([category]) => category);
    
    // Grab task participation (chores without assignedTo initially)
    const grabTasks = chores.filter(chore => !chore.assignedTo && chore.status === 'open');
    const grabTaskParticipation = grabTasks.length > 0 ? 0 : 0; // TODO: Track grab task participation
    
    // Calculate overall score
    const score = (
      completionRate * 0.4 +
      punctualityScore * 0.35 +
      qualityScore * 0.25
    );
    
    return {
      score: Math.min(100, Math.round(score)),
      metrics: {
        completionRate: Math.round(completionRate),
        punctualityScore: Math.round(punctualityScore),
        qualityScore: Math.round(qualityScore),
        initiativeRate: Math.round(initiativeRate),
        categoryExpertise,
        grabTaskParticipation: Math.round(grabTaskParticipation),
        totalGroupChores: userChores.length,
        completedGroupChores: completedChores.length
      }
    };
  } catch (error) {
    console.error('❌ Error calculating chore score:', error);
    return {
      score: 0,
      metrics: {
        completionRate: 0,
        punctualityScore: 0,
        qualityScore: 0,
        initiativeRate: 0,
        categoryExpertise: [],
        grabTaskParticipation: 0,
        totalGroupChores: 0,
        completedGroupChores: 0
      }
    };
  }
}

/**
 * Calculate community contribution score (0-100)
 * Based on: posts, marketplace items, rooms, events, roommate searches created
 * Does NOT consider: likes, comments, shares, engagement, recent activity
 */
async function calculateCommunityScore(
  userId: string, 
  communityData?: { posts?: any[]; marketplace?: any[]; rooms?: any[]; events?: any[]; roommateSearches?: any[] }
): Promise<{ score: number; metrics: any }> {
  try {
    let totalPosts = 0;
    let totalMarketplace = 0;
    let totalRooms = 0;
    let totalEvents = 0;
    let totalRoommateSearches = 0;
    let postsDocs: any[] = [];
    let marketplaceDocs: any[] = [];
    let roomsDocs: any[] = [];
    let eventsDocs: any[] = [];
    let roommateDocs: any[] = [];
    
    // Use passed data if available, otherwise fetch from Firestore
    if (communityData?.posts || communityData?.marketplace || communityData?.rooms || communityData?.events || communityData?.roommateSearches) {
      totalPosts = communityData.posts?.length || 0;
      totalMarketplace = communityData.marketplace?.length || 0;
      totalRooms = communityData.rooms?.length || 0;
      totalEvents = communityData.events?.length || 0;
      totalRoommateSearches = communityData.roommateSearches?.length || 0;
      postsDocs = communityData.posts || [];
      marketplaceDocs = communityData.marketplace || [];
      roomsDocs = communityData.rooms || [];
      eventsDocs = communityData.events || [];
      roommateDocs = communityData.roommateSearches || [];
    } else {
      // Fetch from Firestore
      const [postsSnapshot, marketplaceSnapshot, roomsSnapshot, eventsSnapshot] = await Promise.all([
        getDocs(query(collection(db, 'community_posts'), where('userId', '==', userId))),
        getDocs(query(collection(db, 'marketplace_items'), where('userId', '==', userId))),
        getDocs(query(collection(db, 'room_listings'), where('userId', '==', userId))),
        getDocs(query(collection(db, 'community_events'), where('userId', '==', userId)))
      ]);
      
      totalPosts = postsSnapshot.size;
      totalMarketplace = marketplaceSnapshot.size;
      totalRooms = roomsSnapshot.size;
      totalEvents = eventsSnapshot.size;
      postsDocs = postsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      marketplaceDocs = marketplaceSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      roomsDocs = roomsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      eventsDocs = eventsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
    
    // Count roommate searches if not already loaded
    if (!communityData?.roommateSearches) {
      try {
        const roommateSnapshot = await getDocs(query(collection(db, 'roommate_searches'), where('userId', '==', userId)));
        totalRoommateSearches = roommateSnapshot.size;
        roommateDocs = roommateSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      } catch (error) {
        // Collection might not exist, ignore
        totalRoommateSearches = 0;
        roommateDocs = [];
      }
    }
    
    const totalContributions = totalPosts + totalMarketplace + totalRooms + totalEvents + totalRoommateSearches;
    
    // Calculate score based on contributions only (no engagement, no recent activity boost)
    // Scale: 0-10 contributions = 0-50 points, 10-50 = 50-80, 50+ = 80-100
    let score = 0;
    if (totalContributions === 0) {
      score = 0;
    } else if (totalContributions <= 10) {
      score = (totalContributions / 10) * 50;
    } else if (totalContributions <= 50) {
      score = 50 + ((totalContributions - 10) / 40) * 30;
    } else {
      score = 80 + Math.min(20, (totalContributions - 50) / 10);
    }
    
    // Count recent contributions for metrics only (not used in score)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    let recentContributions = 0;
    
    [...postsDocs, ...marketplaceDocs, ...roomsDocs, ...eventsDocs, ...roommateDocs].forEach(doc => {
      const data = typeof doc === 'object' && 'data' in doc ? doc.data() : doc;
      const createdAt = data.createdAt?.toDate?.() || 
                       (data.createdAt instanceof Date ? data.createdAt : new Date(data.createdAt || Date.now()));
      if (createdAt >= thirtyDaysAgo) {
        recentContributions++;
      }
    });
    
    // Average engagement is 0 (not used in calculation, kept for compatibility)
    const averageEngagement = 0;
    
    // Find last contribution date
    let lastContributionAt: Date | null = null;
    [...postsDocs, ...marketplaceDocs, ...roomsDocs, ...eventsDocs, ...roommateDocs].forEach(doc => {
      const data = typeof doc === 'object' && 'data' in doc ? doc.data() : doc;
      const createdAt = data.createdAt?.toDate?.() || 
                       (data.createdAt instanceof Date ? data.createdAt : new Date(data.createdAt || Date.now()));
      if (!lastContributionAt || createdAt > lastContributionAt) {
        lastContributionAt = createdAt;
      }
    });
    
    // Calculate diversity (different types of contributions)
    const diversityCount = [
      totalPosts > 0 ? 1 : 0,
      totalMarketplace > 0 ? 1 : 0,
      totalRooms > 0 ? 1 : 0,
      totalEvents > 0 ? 1 : 0,
      totalRoommateSearches > 0 ? 1 : 0
    ].reduce((a, b) => a + b, 0);
    
    return {
      score: Math.round(score),
      metrics: {
        totalContributions,
        recentContributions,
        averageEngagement: Math.round(averageEngagement * 10) / 10,
        diversityCount,
        lastContributionAt
      }
    };
  } catch (error) {
    console.error('❌ Error calculating community score:', error);
    return {
      score: 0,
      metrics: {
        totalContributions: 0,
        recentContributions: 0,
        averageEngagement: 0, // Not used in calculation, kept for compatibility
        diversityCount: 0,
        lastContributionAt: null
      }
    };
  }
}

/**
 * Create a reliability score object with calculated values
 */
async function createReliabilityScore(
  userId: string, 
  userName: string = 'Community Member',
  data?: CalculationData
): Promise<ReliabilityScore> {
  try {
    // Get user name if not provided
    if (!userName || userName === 'Community Member') {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        userName = userDoc.data().name || userName;
      }
    }
    
    // Get community data from stores if not provided
    let communityData: { posts?: any[]; marketplace?: any[]; rooms?: any[]; events?: any[]; roommateSearches?: any[] } | undefined;
    if (!data) {
      try {
        const { useCommunityPostsStore } = await import('../../../../state/stores/useCommunityPostsStore');
        const { useCommunityMarketplaceStore } = await import('../../../../state/stores/useCommunityMarketplaceStore');
        const { useCommunityRoomsStore } = await import('../../../../state/stores/useCommunityRoomsStore');
        const { useCommunityMetaStore } = await import('../../../../state/stores/useCommunityMetaStore');
        
        const posts = useCommunityPostsStore.getState().posts.filter(p => p.userId === userId);
        const marketplace = useCommunityMarketplaceStore.getState().items.filter(i => i.userId === userId);
        const rooms = useCommunityRoomsStore.getState().roomListings.filter(r => r.userId === userId);
        const roommateSearches = useCommunityRoomsStore.getState().roommateSearches.filter(r => r.userId === userId);
        const events = useCommunityMetaStore.getState().events.filter(e => e.userId === userId);
        
        communityData = { posts, marketplace, rooms, events, roommateSearches };
      } catch (error) {
        console.warn('⚠️ Could not load community data from stores:', error);
      }
    }
    
    // Calculate all component scores
    const [verificationScore, billchopResult, choreResult, communityResult] = await Promise.all([
      calculateVerificationScore(userId),
      calculateBillchopScore(userId, data?.expenses || []),
      calculateChoreScore(userId, data?.chores || []),
      calculateCommunityScore(userId, communityData)
    ]);
    
    // Calculate overall score with proper weights
    // Verification: 40%, Billchop: 15%, Chores: 15%, Community: 15%
    const overallScore = (
      verificationScore * 0.40 +
      billchopResult.score * 0.15 +
      choreResult.score * 0.15 +
      communityResult.score * 0.15
    );
    
    // Get account age for display only (not used in scoring)
    const userDoc = await getDoc(doc(db, 'users', userId));
    const userData = userDoc.exists() ? userDoc.data() : null;
    const createdAt = userData?.createdAt?.toDate?.() || 
                     (userData?.createdAt instanceof Date ? userData.createdAt : new Date(userData?.createdAt || Date.now()));
    const accountAgeDays = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
    const accountAge = accountAgeDays >= 365 ? '1y+' :
                      accountAgeDays >= 180 ? '6m+' :
                      accountAgeDays >= 90 ? '3m+' :
                      accountAgeDays >= 30 ? '1m+' : '<1m';
    
    // Determine verification level (based on verification score only, not account age)
    let verificationLevel: 'basic' | 'verified' | 'premium' = 'basic';
    if (verificationScore >= 75) {
      verificationLevel = 'verified';
    }
    if (verificationScore >= 90) {
      verificationLevel = 'premium';
    }
    
    // Security badges
    const securityBadges: string[] = [];
    if (userData?.twoFactorEnabled) {
      securityBadges.push('2FA');
    }
    if (userData?.emailVerified || getAuth().currentUser?.emailVerified) {
      securityBadges.push('Email');
    }
    if (userData?.phone || userData?.phoneNumber) {
      securityBadges.push('Phone');
    }
    
    return {
      id: `reliability_${userId}`,
      userId,
      userName,
      score: Math.round(overallScore),
      splitBillScore: billchopResult.score,
      choreScore: choreResult.score,
      verificationScore,
      communityScore: communityResult.score,
      splitBillMetrics: billchopResult.metrics,
      choreMetrics: choreResult.metrics,
      communityMetrics: communityResult.metrics,
      verificationStatus: {
        accountAge,
        verificationLevel,
        securityBadges,
        platformTrust: 'clean' as const,
        lastActivity: 'active' // TODO: Calculate based on last activity
      },
      history: [], // Can be populated with historical data
      lastUpdated: new Date(),
      nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };
  } catch (error) {
    console.error('❌ Error creating reliability score:', error);
    // Return default score on error
    return {
      id: `reliability_${userId}`,
      userId,
      userName,
      score: 0,
      splitBillScore: 0,
      choreScore: 0,
      verificationScore: 0,
      communityScore: 0,
      splitBillMetrics: {
        settlementTimeliness: 0,
        paymentConsistency: 0,
        disputeResolutionRate: 100,
        groupParticipationLevel: 'low' as const,
        currencyDiversity: 0,
        averageSettlementDays: 0,
        totalSplitExpenses: 0,
        onTimeSettlements: 0
      },
      choreMetrics: {
        completionRate: 0,
        punctualityScore: 0,
        qualityScore: 0,
        initiativeRate: 0,
        categoryExpertise: [],
        grabTaskParticipation: 0,
        totalGroupChores: 0,
        completedGroupChores: 0
      },
      verificationStatus: {
        accountAge: '<1m',
        verificationLevel: 'basic',
        securityBadges: [],
        platformTrust: 'clean' as const,
        lastActivity: 'inactive'
      },
      history: [],
      lastUpdated: new Date(),
      nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };
  }
}

export const reliabilityService = {
  scores: {
    async getAll(): Promise<ReliabilityScore[]> {
      // For now, return empty array - can be enhanced to fetch all scores
      return [];
    },
    
    async get(userId: string): Promise<ReliabilityScore> {
      return createReliabilityScore(userId);
    },
    
    async getTopForDiscovery(_userId: string, limit = 10): Promise<ReliabilityScore[]> {
      // TODO: Implement top scores for discovery
      return [];
    }
  },
  
  trust: {
    async recalculateUserScore(userId: string): Promise<ReliabilityScore> {
      return createReliabilityScore(userId);
    },
    
    async calculate(payload: CalculationData & Record<string, unknown>): Promise<ReliabilityScore> {
      const userId = payload.userId ?? `calc_${Date.now()}`;
      const userName = (payload as any).userName || 'Community Member';
      return createReliabilityScore(userId, userName, payload);
    }
  }
};
