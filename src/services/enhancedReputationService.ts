import { db } from './firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc, addDoc, updateDoc, increment } from 'firebase/firestore';

export interface ReputationScore {
  userId: string;
  overallScore: number;
  reliabilityScore: number;
  trustworthinessScore: number;
  activityScore: number;
  communityScore: number;
  financialScore: number;
  socialScore: number;
  lastUpdated: Date;
  scoreHistory: ReputationHistory[];
  badges: ReputationBadge[];
  achievements: ReputationAchievement[];
  metrics: ReputationMetrics;
}

export interface ReputationHistory {
  date: Date;
  score: number;
  change: number;
  reason: string;
  category: 'expense' | 'settlement' | 'community' | 'activity' | 'social';
}

export interface ReputationBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  level: 'bronze' | 'silver' | 'gold' | 'platinum';
  earnedAt: Date;
  category: string;
}

export interface ReputationAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  points: number;
  earnedAt: Date;
  category: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface ReputationMetrics {
  totalExpenses: number;
  totalSettlements: number;
  onTimePayments: number;
  latePayments: number;
  communityPosts: number;
  communityLikes: number;
  communityComments: number;
  marketplaceTransactions: number;
  marketplaceRating: number;
  groupMemberships: number;
  groupLeaderships: number;
  friendCount: number;
  activeDays: number;
  streakDays: number;
  lastActiveDate: Date;
}

export interface ReputationEvent {
  id: string;
  userId: string;
  type: 'expense_created' | 'expense_settled' | 'payment_made' | 'payment_received' | 'community_post' | 'community_like' | 'community_comment' | 'marketplace_transaction' | 'group_joined' | 'group_created' | 'friend_added' | 'achievement_earned' | 'badge_earned';
  impact: number;
  description: string;
  metadata: any;
  timestamp: Date;
}

export interface ReputationLeaderboard {
  userId: string;
  username: string;
  avatar?: string;
  score: number;
  rank: number;
  badges: ReputationBadge[];
  achievements: ReputationAchievement[];
}

export interface ReputationAnalysis {
  userId: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  trends: {
    period: string;
    score: number;
    change: number;
  }[];
  comparison: {
    percentile: number;
    averageScore: number;
    topScore: number;
  };
}

class EnhancedReputationService {
  private reputationCache: Map<string, ReputationScore> = new Map();
  private eventQueue: ReputationEvent[] = [];
  private leaderboardCache: ReputationLeaderboard[] = [];

  // Main method to get reputation score
  async getReputationScore(userId: string): Promise<ReputationScore | null> {
    try {
      if (!userId) {
        return null;
      }

      // Check cache first
      if (this.reputationCache.has(userId)) {
        return this.reputationCache.get(userId)!;
      }

      // Calculate reputation score
      const reputationScore = await this.calculateReputationScore(userId);
      
      // Cache the result
      this.reputationCache.set(userId, reputationScore);

      return reputationScore;
    } catch (error: any) {
      console.error('❌ Failed to get reputation score:', error);
      return null;
    }
  }

  // Update reputation based on events
  async updateReputation(userId: string, event: ReputationEvent): Promise<boolean> {
    try {
      if (!userId || !event) {
        return false;
      }

      // Add event to queue
      this.eventQueue.push(event);

      // Process reputation update
      await this.processReputationUpdate(userId, event);

      // Clear cache for this user
      this.reputationCache.delete(userId);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update reputation:', error);
      return false;
    }
  }

  // Get reputation leaderboard
  async getReputationLeaderboard(
    options: {
      limit?: number;
      category?: string;
      timeRange?: 'daily' | 'weekly' | 'monthly' | 'all';
      includeSelf?: boolean;
      userId?: string;
    } = {}
  ): Promise<ReputationLeaderboard[]> {
    try {
      const { limit = 50, category, timeRange = 'all', includeSelf = false, userId } = options;

      // Check cache first
      if (this.leaderboardCache.length > 0 && !category && timeRange === 'all') {
        let leaderboard = [...this.leaderboardCache];

        // Filter by category if specified
        if (category) {
          leaderboard = leaderboard.filter(user => 
            user.badges.some(badge => badge.category === category)
          );
        }

        // Include/exclude self
        if (!includeSelf && userId) {
          leaderboard = leaderboard.filter(user => user.userId !== userId);
        }

        return leaderboard.slice(0, limit);
      }

      // Calculate leaderboard
      const leaderboard = await this.calculateLeaderboard(options);

      // Cache the result
      if (!category && timeRange === 'all') {
        this.leaderboardCache = leaderboard;
      }

      return leaderboard;
    } catch (error: any) {
      console.error('❌ Failed to get reputation leaderboard:', error);
      return [];
    }
  }

  // Get reputation analysis
  async getReputationAnalysis(userId: string): Promise<ReputationAnalysis | null> {
    try {
      if (!userId) {
        return null;
      }

      const reputationScore = await this.getReputationScore(userId);
      if (!reputationScore) {
        return null;
      }

      // Analyze strengths and weaknesses
      const strengths = this.analyzeStrengths(reputationScore);
      const weaknesses = this.analyzeWeaknesses(reputationScore);
      const recommendations = this.generateRecommendations(reputationScore);

      // Get trends
      const trends = await this.getReputationTrends(userId);

      // Get comparison data
      const comparison = await this.getReputationComparison(userId);

      return {
        userId,
        strengths,
        weaknesses,
        recommendations,
        trends,
        comparison,
      };
    } catch (error: any) {
      console.error('❌ Failed to get reputation analysis:', error);
      return null;
    }
  }

  // Get reputation badges
  async getReputationBadges(userId: string): Promise<ReputationBadge[]> {
    try {
      if (!userId) {
        return [];
      }

      const reputationScore = await this.getReputationScore(userId);
      if (!reputationScore) {
        return [];
      }

      return reputationScore.badges;
    } catch (error: any) {
      console.error('❌ Failed to get reputation badges:', error);
      return [];
    }
  }

  // Get reputation achievements
  async getReputationAchievements(userId: string): Promise<ReputationAchievement[]> {
    try {
      if (!userId) {
        return [];
      }

      const reputationScore = await this.getReputationScore(userId);
      if (!reputationScore) {
        return [];
      }

      return reputationScore.achievements;
    } catch (error: any) {
      console.error('❌ Failed to get reputation achievements:', error);
      return [];
    }
  }

  // Award badge
  async awardBadge(userId: string, badge: ReputationBadge): Promise<boolean> {
    try {
      if (!userId || !badge) {
        return false;
      }

      // Check if badge already exists
      const existingBadges = await this.getReputationBadges(userId);
      if (existingBadges.some(b => b.id === badge.id)) {
        return false;
      }

      // Award the badge
      await this.updateReputation(userId, {
        id: `badge-${Date.now()}`,
        userId,
        type: 'badge_earned',
        impact: this.getBadgeImpact(badge.level),
        description: `Earned badge: ${badge.name}`,
        metadata: { badge },
        timestamp: new Date(),
      });

      return true;
    } catch (error: any) {
      console.error('❌ Failed to award badge:', error);
      return false;
    }
  }

  // Award achievement
  async awardAchievement(userId: string, achievement: ReputationAchievement): Promise<boolean> {
    try {
      if (!userId || !achievement) {
        return false;
      }

      // Check if achievement already exists
      const existingAchievements = await this.getReputationAchievements(userId);
      if (existingAchievements.some(a => a.id === achievement.id)) {
        return false;
      }

      // Award the achievement
      await this.updateReputation(userId, {
        id: `achievement-${Date.now()}`,
        userId,
        type: 'achievement_earned',
        impact: achievement.points,
        description: `Earned achievement: ${achievement.name}`,
        metadata: { achievement },
        timestamp: new Date(),
      });

      return true;
    } catch (error: any) {
      console.error('❌ Failed to award achievement:', error);
      return false;
    }
  }

  // Get reputation events
  async getReputationEvents(userId: string, limit: number = 20): Promise<ReputationEvent[]> {
    try {
      if (!userId) {
        return [];
      }

      // Mock implementation - would fetch from Firestore
      return this.eventQueue
        .filter(event => event.userId === userId)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, limit);
    } catch (error: any) {
      console.error('❌ Failed to get reputation events:', error);
      return [];
    }
  }

  // Clear reputation cache
  async clearReputationCache(userId?: string): Promise<void> {
    try {
      if (userId) {
        this.reputationCache.delete(userId);
      } else {
        this.reputationCache.clear();
        this.leaderboardCache = [];
      }
    } catch (error: any) {
      console.error('❌ Failed to clear reputation cache:', error);
    }
  }

  // Private helper methods
  private async calculateReputationScore(userId: string): Promise<ReputationScore> {
    try {
      // Get user metrics
      const metrics = await this.getUserMetrics(userId);
      
      // Calculate individual scores
      const reliabilityScore = this.calculateReliabilityScore(metrics);
      const trustworthinessScore = this.calculateTrustworthinessScore(metrics);
      const activityScore = this.calculateActivityScore(metrics);
      const communityScore = this.calculateCommunityScore(metrics);
      const financialScore = this.calculateFinancialScore(metrics);
      const socialScore = this.calculateSocialScore(metrics);

      // Calculate overall score
      const overallScore = this.calculateOverallScore({
        reliabilityScore,
        trustworthinessScore,
        activityScore,
        communityScore,
        financialScore,
        socialScore,
      });

      // Get badges and achievements
      const badges = await this.getUserBadges(userId, metrics);
      const achievements = await this.getUserAchievements(userId, metrics);

      // Get score history
      const scoreHistory = await this.getScoreHistory(userId);

      return {
        userId,
        overallScore,
        reliabilityScore,
        trustworthinessScore,
        activityScore,
        communityScore,
        financialScore,
        socialScore,
        lastUpdated: new Date(),
        scoreHistory,
        badges,
        achievements,
        metrics,
      };
    } catch (error: any) {
      console.error('❌ Failed to calculate reputation score:', error);
      throw error;
    }
  }

  private async processReputationUpdate(userId: string, event: ReputationEvent): Promise<void> {
    try {
      // Update metrics based on event
      await this.updateMetrics(userId, event);

      // Check for new badges/achievements
      await this.checkForNewBadges(userId);
      await this.checkForNewAchievements(userId);

      // Update score history
      await this.updateScoreHistory(userId, event);
    } catch (error: any) {
      console.error('❌ Failed to process reputation update:', error);
    }
  }

  private async calculateLeaderboard(options: any): Promise<ReputationLeaderboard[]> {
    try {
      // Mock implementation - would calculate from Firestore
      const leaderboard: ReputationLeaderboard[] = [
        {
          userId: 'user1',
          username: 'TopUser',
          score: 95,
          rank: 1,
          badges: [],
          achievements: [],
        },
        {
          userId: 'user2',
          username: 'SecondUser',
          score: 90,
          rank: 2,
          badges: [],
          achievements: [],
        },
      ];

      return leaderboard;
    } catch (error: any) {
      console.error('❌ Failed to calculate leaderboard:', error);
      return [];
    }
  }

  private analyzeStrengths(reputationScore: ReputationScore): string[] {
    const strengths: string[] = [];

    if (reputationScore.reliabilityScore > 80) {
      strengths.push('Highly reliable with payments');
    }
    if (reputationScore.communityScore > 80) {
      strengths.push('Active community contributor');
    }
    if (reputationScore.activityScore > 80) {
      strengths.push('Consistently active user');
    }
    if (reputationScore.financialScore > 80) {
      strengths.push('Strong financial management');
    }

    return strengths;
  }

  private analyzeWeaknesses(reputationScore: ReputationScore): string[] {
    const weaknesses: string[] = [];

    if (reputationScore.reliabilityScore < 60) {
      weaknesses.push('Payment reliability needs improvement');
    }
    if (reputationScore.communityScore < 60) {
      weaknesses.push('Limited community participation');
    }
    if (reputationScore.activityScore < 60) {
      weaknesses.push('Low activity level');
    }
    if (reputationScore.financialScore < 60) {
      weaknesses.push('Financial management could be better');
    }

    return weaknesses;
  }

  private generateRecommendations(reputationScore: ReputationScore): string[] {
    const recommendations: string[] = [];

    if (reputationScore.reliabilityScore < 70) {
      recommendations.push('Make payments on time to improve reliability');
    }
    if (reputationScore.communityScore < 70) {
      recommendations.push('Engage more with the community');
    }
    if (reputationScore.activityScore < 70) {
      recommendations.push('Use the app more regularly');
    }
    if (reputationScore.financialScore < 70) {
      recommendations.push('Track expenses more consistently');
    }

    return recommendations;
  }

  private async getReputationTrends(userId: string): Promise<any[]> {
    try {
      // Mock implementation - would analyze historical data
      return [
        { period: '1 week ago', score: 85, change: 5 },
        { period: '2 weeks ago', score: 80, change: 2 },
        { period: '1 month ago', score: 78, change: -3 },
      ];
    } catch (error: any) {
      console.error('❌ Failed to get reputation trends:', error);
      return [];
    }
  }

  private async getReputationComparison(userId: string): Promise<any> {
    try {
      // Mock implementation - would compare with other users
      return {
        percentile: 85,
        averageScore: 75,
        topScore: 95,
      };
    } catch (error: any) {
      console.error('❌ Failed to get reputation comparison:', error);
      return { percentile: 0, averageScore: 0, topScore: 0 };
    }
  }

  private async getUserMetrics(userId: string): Promise<ReputationMetrics> {
    try {
      // Mock implementation - would fetch from Firestore
      return {
        totalExpenses: 50,
        totalSettlements: 30,
        onTimePayments: 25,
        latePayments: 5,
        communityPosts: 10,
        communityLikes: 25,
        communityComments: 15,
        marketplaceTransactions: 5,
        marketplaceRating: 4.5,
        groupMemberships: 3,
        groupLeaderships: 1,
        friendCount: 20,
        activeDays: 30,
        streakDays: 7,
        lastActiveDate: new Date(),
      };
    } catch (error: any) {
      console.error('❌ Failed to get user metrics:', error);
      return {
        totalExpenses: 0,
        totalSettlements: 0,
        onTimePayments: 0,
        latePayments: 0,
        communityPosts: 0,
        communityLikes: 0,
        communityComments: 0,
        marketplaceTransactions: 0,
        marketplaceRating: 0,
        groupMemberships: 0,
        groupLeaderships: 0,
        friendCount: 0,
        activeDays: 0,
        streakDays: 0,
        lastActiveDate: new Date(),
      };
    }
  }

  private calculateReliabilityScore(metrics: ReputationMetrics): number {
    if (metrics.totalSettlements === 0) return 50;
    const onTimeRate = metrics.onTimePayments / metrics.totalSettlements;
    return Math.min(100, onTimeRate * 100);
  }

  private calculateTrustworthinessScore(metrics: ReputationMetrics): number {
    const factors = [
      metrics.marketplaceRating * 20, // 0-100
      (metrics.onTimePayments / Math.max(1, metrics.totalSettlements)) * 30, // 0-30
      Math.min(30, metrics.friendCount * 1.5), // 0-30
      Math.min(20, metrics.groupMemberships * 5), // 0-20
    ];
    return Math.min(100, factors.reduce((sum, factor) => sum + factor, 0));
  }

  private calculateActivityScore(metrics: ReputationMetrics): number {
    const factors = [
      Math.min(40, metrics.activeDays * 1.5), // 0-40
      Math.min(30, metrics.streakDays * 2), // 0-30
      Math.min(20, metrics.totalExpenses * 0.5), // 0-20
      Math.min(10, metrics.communityPosts * 2), // 0-10
    ];
    return Math.min(100, factors.reduce((sum, factor) => sum + factor, 0));
  }

  private calculateCommunityScore(metrics: ReputationMetrics): number {
    const factors = [
      Math.min(40, metrics.communityPosts * 4), // 0-40
      Math.min(30, metrics.communityLikes * 0.3), // 0-30
      Math.min(20, metrics.communityComments * 2), // 0-20
      Math.min(10, metrics.groupLeaderships * 10), // 0-10
    ];
    return Math.min(100, factors.reduce((sum, factor) => sum + factor, 0));
  }

  private calculateFinancialScore(metrics: ReputationMetrics): number {
    const factors = [
      Math.min(50, metrics.totalExpenses * 1), // 0-50
      Math.min(30, metrics.totalSettlements * 1.5), // 0-30
      Math.min(20, metrics.marketplaceTransactions * 4), // 0-20
    ];
    return Math.min(100, factors.reduce((sum, factor) => sum + factor, 0));
  }

  private calculateSocialScore(metrics: ReputationMetrics): number {
    const factors = [
      Math.min(40, metrics.friendCount * 2), // 0-40
      Math.min(30, metrics.groupMemberships * 10), // 0-30
      Math.min(20, metrics.communityLikes * 0.2), // 0-20
      Math.min(10, metrics.communityComments * 1), // 0-10
    ];
    return Math.min(100, factors.reduce((sum, factor) => sum + factor, 0));
  }

  private calculateOverallScore(scores: any): number {
    const weights = {
      reliabilityScore: 0.25,
      trustworthinessScore: 0.20,
      activityScore: 0.15,
      communityScore: 0.15,
      financialScore: 0.15,
      socialScore: 0.10,
    };

    return Object.entries(scores).reduce((total, [key, score]) => {
      return total + (score as number) * weights[key as keyof typeof weights];
    }, 0);
  }

  private async getUserBadges(userId: string, metrics: ReputationMetrics): Promise<ReputationBadge[]> {
    const badges: ReputationBadge[] = [];

    // Reliability badges
    if (metrics.onTimePayments >= 10) {
      badges.push({
        id: 'reliable-payer',
        name: 'Reliable Payer',
        description: 'Made 10+ on-time payments',
        icon: '💰',
        level: 'bronze',
        earnedAt: new Date(),
        category: 'reliability',
      });
    }

    // Community badges
    if (metrics.communityPosts >= 5) {
      badges.push({
        id: 'community-contributor',
        name: 'Community Contributor',
        description: 'Posted 5+ community posts',
        icon: '📝',
        level: 'bronze',
        earnedAt: new Date(),
        category: 'community',
      });
    }

    return badges;
  }

  private async getUserAchievements(userId: string, metrics: ReputationMetrics): Promise<ReputationAchievement[]> {
    const achievements: ReputationAchievement[] = [];

    // Activity achievements
    if (metrics.activeDays >= 30) {
      achievements.push({
        id: 'monthly-active',
        name: 'Monthly Active',
        description: 'Active for 30+ days',
        icon: '📅',
        points: 100,
        earnedAt: new Date(),
        category: 'activity',
        rarity: 'common',
      });
    }

    return achievements;
  }

  private async getScoreHistory(userId: string): Promise<ReputationHistory[]> {
    // Mock implementation - would fetch from Firestore
    return [
      {
        date: new Date(),
        score: 85,
        change: 5,
        reason: 'On-time payment',
        category: 'settlement',
      },
    ];
  }

  private async updateMetrics(userId: string, event: ReputationEvent): Promise<void> {
    // Mock implementation - would update Firestore
    console.log(`Updating metrics for ${userId} based on event: ${event.type}`);
  }

  private async checkForNewBadges(userId: string): Promise<void> {
    // Mock implementation - would check for new badges
    console.log(`Checking for new badges for ${userId}`);
  }

  private async checkForNewAchievements(userId: string): Promise<void> {
    // Mock implementation - would check for new achievements
    console.log(`Checking for new achievements for ${userId}`);
  }

  private async updateScoreHistory(userId: string, event: ReputationEvent): Promise<void> {
    // Mock implementation - would update score history
    console.log(`Updating score history for ${userId}`);
  }

  private getBadgeImpact(level: string): number {
    const impacts = {
      bronze: 5,
      silver: 10,
      gold: 20,
      platinum: 50,
    };
    return impacts[level as keyof typeof impacts] || 5;
  }
}

export const enhancedReputationService = new EnhancedReputationService();
