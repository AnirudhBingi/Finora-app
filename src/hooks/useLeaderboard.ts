import { useState, useEffect } from 'react';
import { ReliabilityScore } from '../types';
import { UnifiedCommunityService } from '../services/UnifiedCommunityService';

export interface LeaderboardEntry extends ReliabilityScore {
  rank: number;
  rankChange?: number; // Change from last week/month
  isCurrentUser?: boolean;
}

export interface LeaderboardData {
  entries: LeaderboardEntry[];
  userRank: number | null;
  totalUsers: number;
  userEntry: LeaderboardEntry | null;
}

type LeaderboardCategory = 'overall' | 'splitBill' | 'chore' | 'verification';
type LeaderboardTimeframe = 'week' | 'month' | 'all';

export function useLeaderboard(
  userId: string | undefined,
  category: LeaderboardCategory = 'overall',
  timeframe: LeaderboardTimeframe = 'week',
  limit: number = 50
) {
  const [data, setData] = useState<LeaderboardData>({
    entries: [],
    userRank: null,
    totalUsers: 0,
    userEntry: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    loadLeaderboard();
  }, [userId, category, timeframe, limit]);

  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      setError(null);

      const communityService = UnifiedCommunityService.getInstance();
      const allScores = await communityService.getAllReliabilityScores();

      // Sort by selected category
      let sorted = sortByCategory(allScores, category);

      // Apply timeframe filter (would need historical data for week/month)
      // For now, treating all timeframes the same
      // TODO: Implement time-based filtering when historical data available

      // Create leaderboard entries with ranks
      const entries: LeaderboardEntry[] = sorted.slice(0, limit).map((score, index) => ({
        ...score,
        rank: index + 1,
        isCurrentUser: userId ? score.userId === userId : false,
        rankChange: 0, // TODO: Calculate from historical data
      }));

      // Find user's entry and rank
      let userRank: number | null = null;
      let userEntry: LeaderboardEntry | null = null;

      if (userId) {
        const userIndex = sorted.findIndex(s => s.userId === userId);
        if (userIndex >= 0) {
          userRank = userIndex + 1;
          userEntry = {
            ...sorted[userIndex],
            rank: userRank,
            isCurrentUser: true,
            rankChange: 0,
          };
        }
      }

      setData({
        entries,
        userRank,
        totalUsers: allScores.length,
        userEntry,
      });
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load leaderboard'));
    } finally {
      setLoading(false);
    }
  };

  const refresh = () => {
    loadLeaderboard();
  };

  return {
    data,
    loading,
    error,
    refresh,
  };
}

// Helper function to sort scores by category
function sortByCategory(
  scores: ReliabilityScore[],
  category: LeaderboardCategory
): ReliabilityScore[] {
  const sorted = [...scores];

  switch (category) {
    case 'splitBill':
      return sorted.sort((a, b) => b.splitBillScore - a.splitBillScore);
    case 'chore':
      return sorted.sort((a, b) => b.choreScore - a.choreScore);
    case 'verification':
      return sorted.sort((a, b) => b.verificationScore - a.verificationScore);
    default: // overall
      return sorted.sort((a, b) => b.score - a.score);
  }
}

// Hook for getting user's rank across all categories
export function useUserRankings(userId: string | undefined) {
  const [rankings, setRankings] = useState({
    overall: null as number | null,
    splitBill: null as number | null,
    chore: null as number | null,
    verification: null as number | null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    loadRankings();
  }, [userId]);

  const loadRankings = async () => {
    if (!userId) return;

    try {
      setLoading(true);
      const communityService = UnifiedCommunityService.getInstance();
      const allScores = await communityService.getAllReliabilityScores();

      // Calculate rank for each category
      const overallSorted = sortByCategory(allScores, 'overall');
      const splitBillSorted = sortByCategory(allScores, 'splitBill');
      const choreSorted = sortByCategory(allScores, 'chore');
      const verificationSorted = sortByCategory(allScores, 'verification');

      setRankings({
        overall: overallSorted.findIndex(s => s.userId === userId) + 1 || null,
        splitBill: splitBillSorted.findIndex(s => s.userId === userId) + 1 || null,
        chore: choreSorted.findIndex(s => s.userId === userId) + 1 || null,
        verification: verificationSorted.findIndex(s => s.userId === userId) + 1 || null,
      });
    } catch (error) {
      console.error('Error loading user rankings:', error);
    } finally {
      setLoading(false);
    }
  };

  return { rankings, loading, refresh: loadRankings };
}

// Hook for nearby leaderboard (location-based)
export function useNearbyLeaderboard(
  userId: string | undefined,
  location: string | undefined,
  radius: number = 10
) {
  const [data, setData] = useState<LeaderboardData>({
    entries: [],
    userRank: null,
    totalUsers: 0,
    userEntry: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!location) {
      setLoading(false);
      return;
    }

    loadNearbyLeaderboard();
  }, [userId, location, radius]);

  const loadNearbyLeaderboard = async () => {
    try {
      setLoading(true);
      const communityService = UnifiedCommunityService.getInstance();
      const allScores = await communityService.getAllReliabilityScores();

      // Filter by location (would need location data on reliability scores)
      // TODO: Implement location-based filtering when location data available
      // For now, return top 20 as "nearby"
      const sorted = sortByCategory(allScores, 'overall');
      const nearbyScores = sorted.slice(0, 20);

      const entries: LeaderboardEntry[] = nearbyScores.map((score, index) => ({
        ...score,
        rank: index + 1,
        isCurrentUser: userId ? score.userId === userId : false,
      }));

      let userRank: number | null = null;
      let userEntry: LeaderboardEntry | null = null;

      if (userId) {
        const userIndex = entries.findIndex(e => e.userId === userId);
        if (userIndex >= 0) {
          userRank = userIndex + 1;
          userEntry = entries[userIndex];
        }
      }

      setData({
        entries,
        userRank,
        totalUsers: nearbyScores.length,
        userEntry,
      });
    } catch (error) {
      console.error('Error loading nearby leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, refresh: loadNearbyLeaderboard };
}

