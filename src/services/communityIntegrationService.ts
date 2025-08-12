import { db } from './firebase';
import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot
} from 'firebase/firestore';
import { 
  CommunityPost, 
  User, 
  Expense, 
  Chore, 
  CommunityMember,
  DependencyScore,
  ReliabilityScore
} from '../types';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useChoreStore } from '../state/useChoreStore';

export class CommunityIntegrationService {
  private usersCollection = collection(db, 'users');
  private expensesCollection = collection(db, 'expenses');
  private choresCollection = collection(db, 'chores');
  private ridesCollection = collection(db, 'activeRides');

  // Get community insights based on user's activity
  async getUserCommunityInsights(userId: string): Promise<{
    totalExpenses: number;
    totalChores: number;
    totalRides: number;
    reliabilityScore: number;
    communityConnections: number;
    activityLevel: 'high' | 'medium' | 'low';
    recentActivity: string[];
  }> {
    try {
      // Get user's expenses
      const expensesQuery = query(
        this.expensesCollection,
        where('splitBetween', 'array-contains', userId),
        where('isDraft', '==', false)
      );
      const expensesSnapshot = await getDocs(expensesQuery);
      const totalExpenses = expensesSnapshot.size;

      // Get user's chores
      const choresQuery = query(
        this.choresCollection,
        where('assignedTo', '==', userId)
      );
      const choresSnapshot = await getDocs(choresQuery);
      const totalChores = choresSnapshot.size;

      // Get user's rides
      const ridesQuery = query(
        this.ridesCollection,
        where('riderId', '==', userId)
      );
      const ridesSnapshot = await getDocs(ridesQuery);
      const totalRides = ridesSnapshot.size;

      // Calculate activity level
      const totalActivity = totalExpenses + totalChores + totalRides;
      let activityLevel: 'high' | 'medium' | 'low' = 'low';
      if (totalActivity >= 20) activityLevel = 'high';
      else if (totalActivity >= 10) activityLevel = 'medium';

      // Get recent activity
      const recentActivity: string[] = [];
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Recent expenses
      expensesSnapshot.forEach(doc => {
        const expense = doc.data() as Expense;
        if (expense.date >= thirtyDaysAgo) {
          recentActivity.push(`Split ${expense.currency}${expense.amount} for ${expense.title}`);
        }
      });

      // Recent chores
      choresSnapshot.forEach(doc => {
        const chore = doc.data() as Chore;
        if (chore.createdAt >= thirtyDaysAgo) {
          recentActivity.push(`Completed chore: ${chore.title}`);
        }
      });

      // Recent rides
      ridesSnapshot.forEach(doc => {
        const ride = doc.data() as any;
        if (ride.startTime >= thirtyDaysAgo) {
          recentActivity.push(`Shared ride: ${ride.startLocation} to ${ride.endLocation}`);
        }
      });

      // Get reliability score (mock for now - integrate with actual service)
      const reliabilityScore = Math.min(100, Math.max(0, 70 + (totalActivity * 2)));

      // Calculate community connections
      const communityConnections = Math.min(50, totalExpenses + totalChores + totalRides);

      return {
        totalExpenses,
        totalChores,
        totalRides,
        reliabilityScore,
        communityConnections,
        activityLevel,
        recentActivity: recentActivity.slice(0, 5) // Last 5 activities
      };
    } catch (error) {
      console.error('Error getting user community insights:', error);
      throw new Error('Failed to get community insights');
    }
  }

  // Find potential roommates based on shared expenses and lifestyle
  async findPotentialRoommates(
    userId: string,
    preferences: {
      budget: { min: number; max: number };
      lifestyle: string[];
      location: string;
    }
  ): Promise<Array<{
    user: User;
    compatibilityScore: number;
    sharedExpenses: number;
    sharedInterests: string[];
    reliabilityScore: number;
  }>> {
    try {
      // Get users in the same location
      const usersQuery = query(
        this.usersCollection,
        where('location.city', '==', preferences.location)
      );
      const usersSnapshot = await getDocs(usersQuery);
      
      const potentialRoommates: Array<{
        user: User;
        compatibilityScore: number;
        sharedExpenses: number;
        sharedInterests: string[];
        reliabilityScore: number;
      }> = [];

      for (const userDoc of usersSnapshot.docs) {
        const user = userDoc.data() as User;
        if (user.id === userId) continue;

        // Calculate compatibility score
        let compatibilityScore = 0;
        let sharedExpenses = 0;
        const sharedInterests: string[] = [];

        // Check budget compatibility
        if (user.settings?.monthlyBudget) {
          const budgetDiff = Math.abs(user.settings.monthlyBudget - (preferences.budget.min + preferences.budget.max) / 2);
          if (budgetDiff <= 200) compatibilityScore += 30;
          else if (budgetDiff <= 500) compatibilityScore += 15;
        }

        // Check shared expenses
        const sharedExpensesQuery = query(
          this.expensesCollection,
          where('splitBetween', 'array-contains', userId)
        );
        const sharedExpensesSnapshot = await getDocs(sharedExpensesQuery);
        
        sharedExpensesSnapshot.forEach(doc => {
          const expense = doc.data() as Expense;
          if (expense.splitBetween.includes(user.id)) {
            sharedExpenses++;
            compatibilityScore += 10;
          }
        });

        // Check shared interests
        if (user.settings?.interests) {
          const userInterests = user.settings.interests;
          preferences.lifestyle.forEach(interest => {
            if (userInterests.includes(interest)) {
              sharedInterests.push(interest);
              compatibilityScore += 5;
            }
          });
        }

        // Add reliability score
        const reliabilityScore = await this.getUserReliabilityScore(user.id);
        compatibilityScore += Math.floor(reliabilityScore / 10);

        if (compatibilityScore > 20) {
          potentialRoommates.push({
            user,
            compatibilityScore,
            sharedExpenses,
            sharedInterests,
            reliabilityScore
          });
        }
      }

      // Sort by compatibility score
      return potentialRoommates.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
    } catch (error) {
      console.error('Error finding potential roommates:', error);
      throw new Error('Failed to find potential roommates');
    }
  }

  // Get smart marketplace recommendations based on user's community activity
  async getMarketplaceRecommendations(userId: string): Promise<{
    recommendedItems: CommunityPost[];
    trendingInYourArea: CommunityPost[];
    itemsFromConnections: CommunityPost[];
  }> {
    try {
      // Get user's location
      const userDoc = await getDocs(query(this.usersCollection, where('id', '==', userId)));
      const user = userDoc.docs[0]?.data() as User;
      const userLocation = user?.location;

      if (!userLocation) {
        throw new Error('User location not found');
      }

      // Get marketplace items in user's area
      const areaItemsQuery = query(
        collection(db, 'communityPosts'),
        where('type', '==', 'marketplace'),
        where('location.city', '==', userLocation.city),
        where('status', '==', 'active')
      );
      const areaItemsSnapshot = await getDocs(areaItemsQuery);
      
      const areaItems: CommunityPost[] = [];
      areaItemsSnapshot.forEach(doc => {
        const data = doc.data();
        areaItems.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as CommunityPost);
      });

      // Get items from users with shared expenses
      const sharedExpensesQuery = query(
        this.expensesCollection,
        where('splitBetween', 'array-contains', userId)
      );
      const sharedExpensesSnapshot = await getDocs(sharedExpensesQuery);
      
      const connectionUserIds = new Set<string>();
      sharedExpensesSnapshot.forEach(doc => {
        const expense = doc.data() as Expense;
        expense.splitBetween.forEach(id => {
          if (id !== userId) connectionUserIds.add(id);
        });
      });

      const itemsFromConnections: CommunityPost[] = [];
      for (const connectionUserId of connectionUserIds) {
        const connectionItemsQuery = query(
          collection(db, 'communityPosts'),
          where('userId', '==', connectionUserId),
          where('type', '==', 'marketplace'),
          where('status', '==', 'active')
        );
        const connectionItemsSnapshot = await getDocs(connectionItemsQuery);
        
        connectionItemsSnapshot.forEach(doc => {
          const data = doc.data();
          itemsFromConnections.push({
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date()
          } as CommunityPost);
        });
      }

      // Get trending items (most liked in last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const trendingQuery = query(
        collection(db, 'communityPosts'),
        where('type', '==', 'marketplace'),
        where('createdAt', '>=', sevenDaysAgo),
        where('status', '==', 'active')
      );
      const trendingSnapshot = await getDocs(trendingQuery);
      
      const trendingItems: CommunityPost[] = [];
      trendingSnapshot.forEach(doc => {
        const data = doc.data();
        trendingItems.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as CommunityPost);
      });

      // Sort trending items by engagement
      trendingItems.sort((a, b) => (b.likes + b.comments) - (a.likes + a.comments));

      // Get recommended items based on user's interests and budget
      const userBudget = user.settings?.monthlyBudget || 1000;
      const recommendedItems = areaItems.filter(item => {
        if (item.marketplaceDetails) {
          const price = item.marketplaceDetails.price;
          return price <= userBudget * 0.3; // Items within 30% of monthly budget
        }
        return false;
      });

      return {
        recommendedItems: recommendedItems.slice(0, 10),
        trendingInYourArea: trendingItems.slice(0, 10),
        itemsFromConnections: itemsFromConnections.slice(0, 10)
      };
    } catch (error) {
      console.error('Error getting marketplace recommendations:', error);
      throw new Error('Failed to get marketplace recommendations');
    }
  }

  // Get community challenges and gamification
  async getCommunityChallenges(userId: string): Promise<{
    currentChallenges: Array<{
      id: string;
      title: string;
      description: string;
      reward: string;
      progress: number;
      target: number;
      deadline: Date;
    }>;
    leaderboard: Array<{
      userId: string;
      userName: string;
      score: number;
      rank: number;
    }>;
    userStats: {
      totalScore: number;
      rank: number;
      challengesCompleted: number;
      streak: number;
    };
  }> {
    try {
      // Mock challenges for now - integrate with actual challenge system
      const currentChallenges = [
        {
          id: 'challenge1',
          title: 'Community Connector',
          description: 'Split bills with 5 different people this month',
          reward: '50 points + Reliability Boost',
          progress: 3,
          target: 5,
          deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) // 15 days
        },
        {
          id: 'challenge2',
          title: 'Chore Master',
          description: 'Complete 10 chores this month',
          reward: '100 points + Badge',
          progress: 7,
          target: 10,
          deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000) // 20 days
        },
        {
          id: 'challenge3',
          title: 'Ride Share Champion',
          description: 'Share 3 rides this month',
          reward: '75 points + Eco Badge',
          progress: 1,
          target: 3,
          deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000) // 25 days
        }
      ];

      // Mock leaderboard
      const leaderboard = [
        { userId: 'user1', userName: 'Sarah Chen', score: 1250, rank: 1 },
        { userId: 'user2', userName: 'Mike Rodriguez', score: 980, rank: 2 },
        { userId: 'user3', userName: 'Emma Thompson', score: 875, rank: 3 },
        { userId: 'user4', userName: 'Alex Johnson', score: 720, rank: 4 },
        { userId: 'user5', userName: 'David Kim', score: 650, rank: 5 }
      ];

      // Calculate user stats
      const userInsights = await this.getUserCommunityInsights(userId);
      const totalScore = userInsights.totalExpenses * 10 + 
                        userInsights.totalChores * 15 + 
                        userInsights.totalRides * 20;
      
      const userRank = leaderboard.findIndex(entry => entry.userId === userId) + 1;
      const challengesCompleted = Math.floor(Math.random() * 10) + 5; // Mock data
      const streak = Math.floor(Math.random() * 7) + 1; // Mock data

      return {
        currentChallenges,
        leaderboard,
        userStats: {
          totalScore,
          rank: userRank > 0 ? userRank : leaderboard.length + 1,
          challengesCompleted,
          streak
        }
      };
    } catch (error) {
      console.error('Error getting community challenges:', error);
      throw new Error('Failed to get community challenges');
    }
  }

  // Get user reliability score
  private async getUserReliabilityScore(userId: string): Promise<number> {
    try {
      // Mock reliability score calculation - integrate with actual service
      const userInsights = await this.getUserCommunityInsights(userId);
      return userInsights.reliabilityScore;
    } catch (error) {
      console.error('Error getting user reliability score:', error);
      return 70; // Default score
    }
  }

  // Subscribe to real-time community updates
  subscribeToCommunityUpdates(
    userId: string,
    callback: (updates: {
      newPosts: number;
      newConnections: number;
      challengeUpdates: number;
      marketplaceUpdates: number;
    }) => void
  ) {
    // Subscribe to new posts
    const postsQuery = query(
      collection(db, 'communityPosts'),
      where('status', '==', 'active'),
      orderBy('createdAt', 'desc'),
      limit(1)
    );

    return onSnapshot(postsQuery, (snapshot) => {
      const updates = {
        newPosts: snapshot.size,
        newConnections: 0,
        challengeUpdates: 0,
        marketplaceUpdates: 0
      };

      // Calculate other updates based on user's activity
      callback(updates);
    });
  }

  // Get community health metrics
  async getCommunityHealthMetrics(): Promise<{
    totalUsers: number;
    activeUsers: number;
    totalPosts: number;
    totalExpenses: number;
    totalChores: number;
    totalRides: number;
    averageReliabilityScore: number;
    communityGrowth: number;
  }> {
    try {
      // Mock metrics for now - integrate with actual data
      return {
        totalUsers: 1250,
        activeUsers: 890,
        totalPosts: 456,
        totalExpenses: 2340,
        totalChores: 1567,
        totalRides: 890,
        averageReliabilityScore: 82,
        communityGrowth: 15 // 15% growth this month
      };
    } catch (error) {
      console.error('Error getting community health metrics:', error);
      throw new Error('Failed to get community health metrics');
    }
  }
}

export const communityIntegrationService = new CommunityIntegrationService();