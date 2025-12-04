import { enhancedReputationService } from '../enhancedReputationService';

describe('Enhanced Reputation Service', () => {
  const mockUserId = 'test-user-123';
  const mockEvent = {
    id: 'event-123',
    userId: mockUserId,
    type: 'expense_created' as const,
    impact: 5,
    description: 'Created an expense',
    metadata: { amount: 25.50, category: 'food' },
    timestamp: new Date(),
  };

  beforeEach(() => {
    // Clear any existing data
    jest.clearAllMocks();
  });

  describe('getReputationScore', () => {
    it('should get reputation score for user', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(reputationScore).toBeDefined();
      expect(reputationScore.userId).toBe(mockUserId);
      expect(typeof reputationScore.overallScore).toBe('number');
      expect(reputationScore.overallScore).toBeGreaterThanOrEqual(0);
      expect(reputationScore.overallScore).toBeLessThanOrEqual(100);
      expect(typeof reputationScore.reliabilityScore).toBe('number');
      expect(typeof reputationScore.trustworthinessScore).toBe('number');
      expect(typeof reputationScore.activityScore).toBe('number');
      expect(typeof reputationScore.communityScore).toBe('number');
      expect(typeof reputationScore.financialScore).toBe('number');
      expect(typeof reputationScore.socialScore).toBe('number');
      expect(reputationScore.lastUpdated).toBeInstanceOf(Date);
      expect(Array.isArray(reputationScore.scoreHistory)).toBe(true);
      expect(Array.isArray(reputationScore.badges)).toBe(true);
      expect(Array.isArray(reputationScore.achievements)).toBe(true);
      expect(reputationScore.metrics).toBeDefined();
    });

    it('should handle invalid user ID', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore('');

      expect(reputationScore).toBeNull();
    });

    it('should cache reputation scores', async () => {
      const score1 = await enhancedReputationService.getReputationScore(mockUserId);
      const score2 = await enhancedReputationService.getReputationScore(mockUserId);

      expect(score1).toEqual(score2);
    });
  });

  describe('updateReputation', () => {
    it('should update reputation based on event', async () => {
      const result = await enhancedReputationService.updateReputation(mockUserId, mockEvent);

      expect(result).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const result = await enhancedReputationService.updateReputation('', mockEvent);

      expect(result).toBe(false);
    });

    it('should handle invalid event', async () => {
      const result = await enhancedReputationService.updateReputation(mockUserId, null);

      expect(result).toBe(false);
    });

    it('should handle different event types', async () => {
      const eventTypes = [
        'expense_created',
        'expense_settled',
        'payment_made',
        'payment_received',
        'community_post',
        'community_like',
        'community_comment',
        'marketplace_transaction',
        'group_joined',
        'group_created',
        'friend_added',
        'achievement_earned',
        'badge_earned',
      ];

      for (const eventType of eventTypes) {
        const event = {
          ...mockEvent,
          type: eventType as any,
        };
        const result = await enhancedReputationService.updateReputation(mockUserId, event);
        expect(result).toBe(true);
      }
    });
  });

  describe('getReputationLeaderboard', () => {
    it('should get reputation leaderboard', async () => {
      const leaderboard = await enhancedReputationService.getReputationLeaderboard();

      expect(Array.isArray(leaderboard)).toBe(true);
    });

    it('should get leaderboard with options', async () => {
      const options = {
        limit: 10,
        category: 'reliability',
        timeRange: 'monthly' as const,
        includeSelf: true,
        userId: mockUserId,
      };

      const leaderboard = await enhancedReputationService.getReputationLeaderboard(options);

      expect(Array.isArray(leaderboard)).toBe(true);
      expect(leaderboard.length).toBeLessThanOrEqual(10);
    });

    it('should filter by category', async () => {
      const leaderboard = await enhancedReputationService.getReputationLeaderboard({
        category: 'community',
      });

      expect(Array.isArray(leaderboard)).toBe(true);
    });

    it('should filter by time range', async () => {
      const timeRanges = ['daily', 'weekly', 'monthly', 'all'] as const;

      for (const timeRange of timeRanges) {
        const leaderboard = await enhancedReputationService.getReputationLeaderboard({
          timeRange,
        });
        expect(Array.isArray(leaderboard)).toBe(true);
      }
    });

    it('should exclude self when requested', async () => {
      const leaderboard = await enhancedReputationService.getReputationLeaderboard({
        includeSelf: false,
        userId: mockUserId,
      });

      expect(Array.isArray(leaderboard)).toBe(true);
      leaderboard.forEach(user => {
        expect(user.userId).not.toBe(mockUserId);
      });
    });
  });

  describe('getReputationAnalysis', () => {
    it('should get reputation analysis', async () => {
      const analysis = await enhancedReputationService.getReputationAnalysis(mockUserId);

      expect(analysis).toBeDefined();
      expect(analysis.userId).toBe(mockUserId);
      expect(Array.isArray(analysis.strengths)).toBe(true);
      expect(Array.isArray(analysis.weaknesses)).toBe(true);
      expect(Array.isArray(analysis.recommendations)).toBe(true);
      expect(Array.isArray(analysis.trends)).toBe(true);
      expect(analysis.comparison).toBeDefined();
      expect(typeof analysis.comparison.percentile).toBe('number');
      expect(typeof analysis.comparison.averageScore).toBe('number');
      expect(typeof analysis.comparison.topScore).toBe('number');
    });

    it('should handle invalid user ID', async () => {
      const analysis = await enhancedReputationService.getReputationAnalysis('');

      expect(analysis).toBeNull();
    });

    it('should analyze strengths correctly', async () => {
      const analysis = await enhancedReputationService.getReputationAnalysis(mockUserId);

      expect(Array.isArray(analysis.strengths)).toBe(true);
      analysis.strengths.forEach(strength => {
        expect(typeof strength).toBe('string');
      });
    });

    it('should analyze weaknesses correctly', async () => {
      const analysis = await enhancedReputationService.getReputationAnalysis(mockUserId);

      expect(Array.isArray(analysis.weaknesses)).toBe(true);
      analysis.weaknesses.forEach(weakness => {
        expect(typeof weakness).toBe('string');
      });
    });

    it('should generate recommendations correctly', async () => {
      const analysis = await enhancedReputationService.getReputationAnalysis(mockUserId);

      expect(Array.isArray(analysis.recommendations)).toBe(true);
      analysis.recommendations.forEach(recommendation => {
        expect(typeof recommendation).toBe('string');
      });
    });
  });

  describe('getReputationBadges', () => {
    it('should get reputation badges', async () => {
      const badges = await enhancedReputationService.getReputationBadges(mockUserId);

      expect(Array.isArray(badges)).toBe(true);
      badges.forEach(badge => {
        expect(badge.id).toBeDefined();
        expect(badge.name).toBeDefined();
        expect(badge.description).toBeDefined();
        expect(badge.icon).toBeDefined();
        expect(['bronze', 'silver', 'gold', 'platinum']).toContain(badge.level);
        expect(badge.earnedAt).toBeInstanceOf(Date);
        expect(badge.category).toBeDefined();
      });
    });

    it('should handle invalid user ID', async () => {
      const badges = await enhancedReputationService.getReputationBadges('');

      expect(Array.isArray(badges)).toBe(true);
      expect(badges.length).toBe(0);
    });
  });

  describe('getReputationAchievements', () => {
    it('should get reputation achievements', async () => {
      const achievements = await enhancedReputationService.getReputationAchievements(mockUserId);

      expect(Array.isArray(achievements)).toBe(true);
      achievements.forEach(achievement => {
        expect(achievement.id).toBeDefined();
        expect(achievement.name).toBeDefined();
        expect(achievement.description).toBeDefined();
        expect(achievement.icon).toBeDefined();
        expect(typeof achievement.points).toBe('number');
        expect(achievement.earnedAt).toBeInstanceOf(Date);
        expect(achievement.category).toBeDefined();
        expect(['common', 'rare', 'epic', 'legendary']).toContain(achievement.rarity);
      });
    });

    it('should handle invalid user ID', async () => {
      const achievements = await enhancedReputationService.getReputationAchievements('');

      expect(Array.isArray(achievements)).toBe(true);
      expect(achievements.length).toBe(0);
    });
  });

  describe('awardBadge', () => {
    it('should award badge', async () => {
      const badge = {
        id: 'test-badge',
        name: 'Test Badge',
        description: 'A test badge',
        icon: '🏆',
        level: 'bronze' as const,
        earnedAt: new Date(),
        category: 'test',
      };

      const result = await enhancedReputationService.awardBadge(mockUserId, badge);

      expect(result).toBe(true);
    });

    it('should not award duplicate badge', async () => {
      const badge = {
        id: 'duplicate-badge',
        name: 'Duplicate Badge',
        description: 'A duplicate badge',
        icon: '🏆',
        level: 'bronze' as const,
        earnedAt: new Date(),
        category: 'test',
      };

      // Award badge first time
      const result1 = await enhancedReputationService.awardBadge(mockUserId, badge);
      expect(result1).toBe(true);

      // Try to award same badge again
      const result2 = await enhancedReputationService.awardBadge(mockUserId, badge);
      expect(result2).toBe(false);
    });

    it('should handle invalid user ID', async () => {
      const badge = {
        id: 'test-badge',
        name: 'Test Badge',
        description: 'A test badge',
        icon: '🏆',
        level: 'bronze' as const,
        earnedAt: new Date(),
        category: 'test',
      };

      const result = await enhancedReputationService.awardBadge('', badge);

      expect(result).toBe(false);
    });

    it('should handle invalid badge', async () => {
      const result = await enhancedReputationService.awardBadge(mockUserId, null);

      expect(result).toBe(false);
    });
  });

  describe('awardAchievement', () => {
    it('should award achievement', async () => {
      const achievement = {
        id: 'test-achievement',
        name: 'Test Achievement',
        description: 'A test achievement',
        icon: '🎯',
        points: 100,
        earnedAt: new Date(),
        category: 'test',
        rarity: 'common' as const,
      };

      const result = await enhancedReputationService.awardAchievement(mockUserId, achievement);

      expect(result).toBe(true);
    });

    it('should not award duplicate achievement', async () => {
      const achievement = {
        id: 'duplicate-achievement',
        name: 'Duplicate Achievement',
        description: 'A duplicate achievement',
        icon: '🎯',
        points: 100,
        earnedAt: new Date(),
        category: 'test',
        rarity: 'common' as const,
      };

      // Award achievement first time
      const result1 = await enhancedReputationService.awardAchievement(mockUserId, achievement);
      expect(result1).toBe(true);

      // Try to award same achievement again
      const result2 = await enhancedReputationService.awardAchievement(mockUserId, achievement);
      expect(result2).toBe(false);
    });

    it('should handle invalid user ID', async () => {
      const achievement = {
        id: 'test-achievement',
        name: 'Test Achievement',
        description: 'A test achievement',
        icon: '🎯',
        points: 100,
        earnedAt: new Date(),
        category: 'test',
        rarity: 'common' as const,
      };

      const result = await enhancedReputationService.awardAchievement('', achievement);

      expect(result).toBe(false);
    });

    it('should handle invalid achievement', async () => {
      const result = await enhancedReputationService.awardAchievement(mockUserId, null);

      expect(result).toBe(false);
    });
  });

  describe('getReputationEvents', () => {
    it('should get reputation events', async () => {
      const events = await enhancedReputationService.getReputationEvents(mockUserId, 10);

      expect(Array.isArray(events)).toBe(true);
      expect(events.length).toBeLessThanOrEqual(10);
    });

    it('should get limited events', async () => {
      const events = await enhancedReputationService.getReputationEvents(mockUserId, 5);

      expect(Array.isArray(events)).toBe(true);
      expect(events.length).toBeLessThanOrEqual(5);
    });

    it('should handle invalid user ID', async () => {
      const events = await enhancedReputationService.getReputationEvents('', 10);

      expect(Array.isArray(events)).toBe(true);
      expect(events.length).toBe(0);
    });

    it('should return events with correct structure', async () => {
      const events = await enhancedReputationService.getReputationEvents(mockUserId, 10);

      events.forEach(event => {
        expect(event.id).toBeDefined();
        expect(event.userId).toBe(mockUserId);
        expect(event.type).toBeDefined();
        expect(typeof event.impact).toBe('number');
        expect(event.description).toBeDefined();
        expect(event.metadata).toBeDefined();
        expect(event.timestamp).toBeInstanceOf(Date);
      });
    });
  });

  describe('clearReputationCache', () => {
    it('should clear reputation cache for specific user', async () => {
      await expect(enhancedReputationService.clearReputationCache(mockUserId)).resolves.not.toThrow();
    });

    it('should clear all reputation cache', async () => {
      await expect(enhancedReputationService.clearReputationCache()).resolves.not.toThrow();
    });
  });

  describe('reputation score calculation', () => {
    it('should calculate reliability score correctly', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(typeof reputationScore.reliabilityScore).toBe('number');
      expect(reputationScore.reliabilityScore).toBeGreaterThanOrEqual(0);
      expect(reputationScore.reliabilityScore).toBeLessThanOrEqual(100);
    });

    it('should calculate trustworthiness score correctly', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(typeof reputationScore.trustworthinessScore).toBe('number');
      expect(reputationScore.trustworthinessScore).toBeGreaterThanOrEqual(0);
      expect(reputationScore.trustworthinessScore).toBeLessThanOrEqual(100);
    });

    it('should calculate activity score correctly', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(typeof reputationScore.activityScore).toBe('number');
      expect(reputationScore.activityScore).toBeGreaterThanOrEqual(0);
      expect(reputationScore.activityScore).toBeLessThanOrEqual(100);
    });

    it('should calculate community score correctly', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(typeof reputationScore.communityScore).toBe('number');
      expect(reputationScore.communityScore).toBeGreaterThanOrEqual(0);
      expect(reputationScore.communityScore).toBeLessThanOrEqual(100);
    });

    it('should calculate financial score correctly', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(typeof reputationScore.financialScore).toBe('number');
      expect(reputationScore.financialScore).toBeGreaterThanOrEqual(0);
      expect(reputationScore.financialScore).toBeLessThanOrEqual(100);
    });

    it('should calculate social score correctly', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(typeof reputationScore.socialScore).toBe('number');
      expect(reputationScore.socialScore).toBeGreaterThanOrEqual(0);
      expect(reputationScore.socialScore).toBeLessThanOrEqual(100);
    });

    it('should calculate overall score correctly', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(typeof reputationScore.overallScore).toBe('number');
      expect(reputationScore.overallScore).toBeGreaterThanOrEqual(0);
      expect(reputationScore.overallScore).toBeLessThanOrEqual(100);
    });
  });

  describe('reputation metrics', () => {
    it('should include all required metrics', async () => {
      const reputationScore = await enhancedReputationService.getReputationScore(mockUserId);

      expect(reputationScore.metrics).toBeDefined();
      expect(typeof reputationScore.metrics.totalExpenses).toBe('number');
      expect(typeof reputationScore.metrics.totalSettlements).toBe('number');
      expect(typeof reputationScore.metrics.onTimePayments).toBe('number');
      expect(typeof reputationScore.metrics.latePayments).toBe('number');
      expect(typeof reputationScore.metrics.communityPosts).toBe('number');
      expect(typeof reputationScore.metrics.communityLikes).toBe('number');
      expect(typeof reputationScore.metrics.communityComments).toBe('number');
      expect(typeof reputationScore.metrics.marketplaceTransactions).toBe('number');
      expect(typeof reputationScore.metrics.marketplaceRating).toBe('number');
      expect(typeof reputationScore.metrics.groupMemberships).toBe('number');
      expect(typeof reputationScore.metrics.groupLeaderships).toBe('number');
      expect(typeof reputationScore.metrics.friendCount).toBe('number');
      expect(typeof reputationScore.metrics.activeDays).toBe('number');
      expect(typeof reputationScore.metrics.streakDays).toBe('number');
      expect(reputationScore.metrics.lastActiveDate).toBeInstanceOf(Date);
    });
  });

  describe('badge levels', () => {
    it('should support all badge levels', async () => {
      const levels = ['bronze', 'silver', 'gold', 'platinum'] as const;

      for (const level of levels) {
        const badge = {
          id: `test-badge-${level}`,
          name: `Test Badge ${level}`,
          description: `A test badge ${level}`,
          icon: '🏆',
          level,
          earnedAt: new Date(),
          category: 'test',
        };

        const result = await enhancedReputationService.awardBadge(mockUserId, badge);
        expect(result).toBe(true);
      }
    });
  });

  describe('achievement rarities', () => {
    it('should support all achievement rarities', async () => {
      const rarities = ['common', 'rare', 'epic', 'legendary'] as const;

      for (const rarity of rarities) {
        const achievement = {
          id: `test-achievement-${rarity}`,
          name: `Test Achievement ${rarity}`,
          description: `A test achievement ${rarity}`,
          icon: '🎯',
          points: 100,
          earnedAt: new Date(),
          category: 'test',
          rarity,
        };

        const result = await enhancedReputationService.awardAchievement(mockUserId, achievement);
        expect(result).toBe(true);
      }
    });
  });
});
