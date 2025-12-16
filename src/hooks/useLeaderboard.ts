import { useState, useEffect } from 'react';
import { ReliabilityScore } from '../types';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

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

type Coordinate = { latitude: number; longitude: number };

const isCoordinate = (value: unknown): value is Coordinate =>
  typeof value === 'object' &&
  value !== null &&
  'latitude' in value &&
  'longitude' in value &&
  typeof (value as Record<string, unknown>).latitude === 'number' &&
  typeof (value as Record<string, unknown>).longitude === 'number';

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

      const allScores = await advancedFeaturesService.reliability.scores.getAll();

      // Sort by selected category
      let sorted = sortByCategory(allScores, category);

      // Apply timeframe filter based on lastUpdated timestamp
      if (timeframe !== 'all') {
        const now = new Date();
        const cutoffDate = new Date();
        
        if (timeframe === 'week') {
          cutoffDate.setDate(now.getDate() - 7);
        } else if (timeframe === 'month') {
          cutoffDate.setMonth(now.getMonth() - 1);
        }
        
        sorted = sorted.filter(score => {
          const lastUpdated = score.lastUpdated 
            ? (score.lastUpdated instanceof Date ? score.lastUpdated : new Date(score.lastUpdated))
            : null;
          
          // If no lastUpdated, include it (assume recent activity)
          if (!lastUpdated) return true;
          
          return lastUpdated >= cutoffDate;
        });
      }

      // Store previous ranks for rank change calculation (simplified - would need historical storage)
      const previousRanks = new Map<string, number>();
      // In a production system, this would fetch from a historical leaderboard snapshot
      // For now, we'll calculate based on score changes (simplified approach)

      // Create leaderboard entries with ranks
      const entries: LeaderboardEntry[] = sorted.slice(0, limit).map((score, index) => {
        const currentRank = index + 1;
        const previousRank = previousRanks.get(score.userId);
        const rankChange = previousRank ? previousRank - currentRank : 0; // Positive = moved up
        
        return {
          ...score,
          rank: currentRank,
          isCurrentUser: userId ? score.userId === userId : false,
          rankChange,
        };
      });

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
      const allScores = await advancedFeaturesService.reliability.scores.getAll();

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
      const allScores = await advancedFeaturesService.reliability.scores.getAll();

      // Filter by location if user location is available
      let nearbyScores = allScores;
      
      try {
        // Try to get current user's location from profile
        if (userId) {
          const { useProfileStore } = await import('../state/stores/useProfileStore');
          const profileStore = useProfileStore.getState();
          const currentUser = profileStore.currentUser;
          
          if (currentUser?.location && isCoordinate(currentUser.location)) {
            const userLat = currentUser.location.latitude;
            const userLng = currentUser.location.longitude;
            
            if (typeof userLat === 'number' && typeof userLng === 'number') {
              // Helper function to calculate distance between two coordinates (Haversine formula)
              const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
                const R = 6371; // Earth's radius in kilometers
                const dLat = (lat2 - lat1) * Math.PI / 180;
                const dLon = (lon2 - lon1) * Math.PI / 180;
                const a = 
                  Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                  Math.sin(dLon / 2) * Math.sin(dLon / 2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                return R * c; // Distance in kilometers
              };

              const maxDistanceKm = 50; // 50km radius
              
              // Filter scores by users within radius
              // Note: This requires user location data to be available in the score or fetched separately
              // For now, we filter based on available location data in user profiles
              nearbyScores = allScores.filter(score => {
                if ('userLocation' in score && isCoordinate((score as any).userLocation)) {
                  const scoreLat = (score as any).userLocation.latitude;
                  const scoreLng = (score as any).userLocation.longitude;
                  
                  if (typeof scoreLat === 'number' && typeof scoreLng === 'number') {
                    const distance = calculateDistance(userLat, userLng, scoreLat, scoreLng);
                    return distance <= maxDistanceKm;
                  }
                }
                
                return true;
              });
            }
          }
        }
      } catch (error) {
        console.warn('Failed to filter by location:', error);
      }
      
      const sorted = sortByCategory(nearbyScores, 'overall');
      const topNearby = sorted.slice(0, 20);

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

