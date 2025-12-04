import { socialSharingService } from '../socialSharingService';

describe('Social Sharing Service', () => {
  const mockUserId = 'test-user-123';
  const mockContent = {
    id: 'content-123',
    type: 'achievement' as const,
    title: 'Test Achievement',
    description: 'A test achievement description',
    imageUrl: 'https://example.com/image.png',
    data: { achievement: 'test' },
    userId: mockUserId,
    createdAt: new Date(),
    privacy: 'public' as const,
    tags: ['test', 'achievement'],
    likes: 0,
    shares: 0,
    comments: 0,
  };

  const mockPlatforms = ['native', 'twitter', 'facebook'];

  beforeEach(() => {
    // Clear any existing data
    jest.clearAllMocks();
  });

  describe('shareContent', () => {
    it('should share content to multiple platforms', async () => {
      const result = await socialSharingService.shareContent(mockContent, mockPlatforms);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
      expect(Array.isArray(result.failedPlatforms)).toBe(true);
    });

    it('should share content with custom options', async () => {
      const options = {
        customMessage: 'Check out my achievement!',
        includeImage: true,
        watermark: true,
      };

      const result = await socialSharingService.shareContent(mockContent, mockPlatforms, options);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
      expect(Array.isArray(result.failedPlatforms)).toBe(true);
    });

    it('should handle invalid content', async () => {
      const result = await socialSharingService.shareContent(null, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Content and platforms are required');
    });

    it('should handle empty platforms', async () => {
      const result = await socialSharingService.shareContent(mockContent, []);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Content and platforms are required');
    });

    it('should handle invalid platforms', async () => {
      const result = await socialSharingService.shareContent(mockContent, ['invalid-platform']);

      expect(result.success).toBe(false);
      expect(result.failedPlatforms).toContain('invalid-platform');
    });
  });

  describe('shareAchievement', () => {
    it('should share achievement', async () => {
      const achievement = {
        id: 'achievement-123',
        name: 'Test Achievement',
        description: 'A test achievement',
        icon: '🏆',
        points: 100,
        earnedAt: new Date(),
        category: 'test',
        rarity: 'common' as const,
      };

      const result = await socialSharingService.shareAchievement(mockUserId, achievement, mockPlatforms);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
      expect(Array.isArray(result.failedPlatforms)).toBe(true);
    });

    it('should share achievement with options', async () => {
      const achievement = {
        id: 'achievement-123',
        name: 'Test Achievement',
        description: 'A test achievement',
        icon: '🏆',
        points: 100,
        earnedAt: new Date(),
        category: 'test',
        rarity: 'common' as const,
      };

      const options = {
        customMessage: 'I earned this achievement!',
      };

      const result = await socialSharingService.shareAchievement(mockUserId, achievement, mockPlatforms, options);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const achievement = {
        id: 'achievement-123',
        name: 'Test Achievement',
        description: 'A test achievement',
        icon: '🏆',
        points: 100,
        earnedAt: new Date(),
        category: 'test',
        rarity: 'common' as const,
      };

      const result = await socialSharingService.shareAchievement('', achievement, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, achievement, and platforms are required');
    });

    it('should handle invalid achievement', async () => {
      const result = await socialSharingService.shareAchievement(mockUserId, null, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, achievement, and platforms are required');
    });
  });

  describe('shareFinancialInsight', () => {
    it('should share financial insight', async () => {
      const insight = {
        id: 'insight-123',
        title: 'Spending Analysis',
        description: 'Your spending patterns show...',
        chartUrl: 'https://example.com/chart.png',
        data: { spending: 1000 },
      };

      const result = await socialSharingService.shareFinancialInsight(mockUserId, insight, mockPlatforms);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
      expect(Array.isArray(result.failedPlatforms)).toBe(true);
    });

    it('should share financial insight with options', async () => {
      const insight = {
        id: 'insight-123',
        title: 'Spending Analysis',
        description: 'Your spending patterns show...',
        chartUrl: 'https://example.com/chart.png',
        data: { spending: 1000 },
      };

      const options = {
        customMessage: 'Check out my financial insights!',
      };

      const result = await socialSharingService.shareFinancialInsight(mockUserId, insight, mockPlatforms, options);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const insight = {
        id: 'insight-123',
        title: 'Spending Analysis',
        description: 'Your spending patterns show...',
        chartUrl: 'https://example.com/chart.png',
        data: { spending: 1000 },
      };

      const result = await socialSharingService.shareFinancialInsight('', insight, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, insight, and platforms are required');
    });

    it('should handle invalid insight', async () => {
      const result = await socialSharingService.shareFinancialInsight(mockUserId, null, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, insight, and platforms are required');
    });
  });

  describe('shareMilestone', () => {
    it('should share milestone', async () => {
      const milestone = {
        id: 'milestone-123',
        title: 'Savings Goal Reached',
        description: 'I reached my savings goal!',
        imageUrl: 'https://example.com/milestone.png',
        data: { goal: 5000, achieved: 5000 },
      };

      const result = await socialSharingService.shareMilestone(mockUserId, milestone, mockPlatforms);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
      expect(Array.isArray(result.failedPlatforms)).toBe(true);
    });

    it('should share milestone with options', async () => {
      const milestone = {
        id: 'milestone-123',
        title: 'Savings Goal Reached',
        description: 'I reached my savings goal!',
        imageUrl: 'https://example.com/milestone.png',
        data: { goal: 5000, achieved: 5000 },
      };

      const options = {
        customMessage: 'I reached a milestone!',
      };

      const result = await socialSharingService.shareMilestone(mockUserId, milestone, mockPlatforms, options);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const milestone = {
        id: 'milestone-123',
        title: 'Savings Goal Reached',
        description: 'I reached my savings goal!',
        imageUrl: 'https://example.com/milestone.png',
        data: { goal: 5000, achieved: 5000 },
      };

      const result = await socialSharingService.shareMilestone('', milestone, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, milestone, and platforms are required');
    });

    it('should handle invalid milestone', async () => {
      const result = await socialSharingService.shareMilestone(mockUserId, null, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, milestone, and platforms are required');
    });
  });

  describe('shareReputationScore', () => {
    it('should share reputation score', async () => {
      const reputationScore = {
        userId: mockUserId,
        overallScore: 85,
        reliabilityScore: 90,
        trustworthinessScore: 80,
        activityScore: 85,
        communityScore: 75,
        financialScore: 90,
        socialScore: 80,
        badges: [
          {
            id: 'badge-1',
            name: 'Reliable Payer',
            description: 'Made 10+ on-time payments',
            icon: '💰',
            level: 'bronze' as const,
            earnedAt: new Date(),
            category: 'reliability',
          },
        ],
        achievements: [
          {
            id: 'achievement-1',
            name: 'Monthly Active',
            description: 'Active for 30+ days',
            icon: '📅',
            points: 100,
            earnedAt: new Date(),
            category: 'activity',
            rarity: 'common' as const,
          },
        ],
      };

      const result = await socialSharingService.shareReputationScore(mockUserId, reputationScore, mockPlatforms);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
      expect(Array.isArray(result.failedPlatforms)).toBe(true);
    });

    it('should share reputation score with options', async () => {
      const reputationScore = {
        userId: mockUserId,
        overallScore: 85,
        badges: [],
        achievements: [],
      };

      const options = {
        customMessage: 'Check out my reputation score!',
      };

      const result = await socialSharingService.shareReputationScore(mockUserId, reputationScore, mockPlatforms, options);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.sharedPlatforms)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const reputationScore = {
        userId: mockUserId,
        overallScore: 85,
        badges: [],
        achievements: [],
      };

      const result = await socialSharingService.shareReputationScore('', reputationScore, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, reputation score, and platforms are required');
    });

    it('should handle invalid reputation score', async () => {
      const result = await socialSharingService.shareReputationScore(mockUserId, null, mockPlatforms);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, reputation score, and platforms are required');
    });
  });

  describe('getShareTemplates', () => {
    it('should get all share templates', async () => {
      const templates = await socialSharingService.getShareTemplates();

      expect(Array.isArray(templates)).toBe(true);
      expect(templates.length).toBeGreaterThan(0);
    });

    it('should get templates by category', async () => {
      const templates = await socialSharingService.getShareTemplates('achievement');

      expect(Array.isArray(templates)).toBe(true);
      templates.forEach(template => {
        expect(template.category).toBe('achievement');
      });
    });

    it('should get templates with correct structure', async () => {
      const templates = await socialSharingService.getShareTemplates();

      templates.forEach(template => {
        expect(template.id).toBeDefined();
        expect(template.name).toBeDefined();
        expect(template.description).toBeDefined();
        expect(template.template).toBeDefined();
        expect(template.category).toBeDefined();
        expect(Array.isArray(template.variables)).toBe(true);
        expect(typeof template.isDefault).toBe('boolean');
      });
    });
  });

  describe('getAvailablePlatforms', () => {
    it('should get available platforms', async () => {
      const platforms = await socialSharingService.getAvailablePlatforms();

      expect(Array.isArray(platforms)).toBe(true);
      expect(platforms.length).toBeGreaterThan(0);
    });

    it('should get platforms with correct structure', async () => {
      const platforms = await socialSharingService.getAvailablePlatforms();

      platforms.forEach(platform => {
        expect(platform.id).toBeDefined();
        expect(platform.name).toBeDefined();
        expect(platform.icon).toBeDefined();
        expect(platform.url).toBeDefined();
        expect(typeof platform.enabled).toBe('boolean');
        expect(typeof platform.requiresAuth).toBe('boolean');
        expect(platform.enabled).toBe(true);
      });
    });
  });

  describe('getShareSettings', () => {
    it('should get share settings for user', async () => {
      const settings = await socialSharingService.getShareSettings(mockUserId);

      expect(settings).toBeDefined();
      expect(settings.userId).toBe(mockUserId);
      expect(['public', 'friends', 'private']).toContain(settings.defaultPrivacy);
      expect(Array.isArray(settings.enabledPlatforms)).toBe(true);
      expect(typeof settings.autoShareAchievements).toBe('boolean');
      expect(typeof settings.autoShareMilestones).toBe('boolean');
      expect(typeof settings.includePersonalInfo).toBe('boolean');
      expect(typeof settings.watermarkEnabled).toBe('boolean');
      expect(typeof settings.customMessage).toBe('string');
    });

    it('should handle invalid user ID', async () => {
      const settings = await socialSharingService.getShareSettings('');

      expect(settings).toBeNull();
    });

    it('should return default settings for new user', async () => {
      const newUserId = 'new-user-123';
      const settings = await socialSharingService.getShareSettings(newUserId);

      expect(settings).toBeDefined();
      expect(settings.userId).toBe(newUserId);
      expect(settings.defaultPrivacy).toBe('public');
      expect(settings.enabledPlatforms).toContain('native');
      expect(settings.autoShareAchievements).toBe(false);
      expect(settings.autoShareMilestones).toBe(false);
      expect(settings.includePersonalInfo).toBe(false);
      expect(settings.watermarkEnabled).toBe(true);
      expect(settings.customMessage).toBe('');
    });
  });

  describe('updateShareSettings', () => {
    it('should update share settings', async () => {
      const newSettings = {
        defaultPrivacy: 'friends' as const,
        autoShareAchievements: true,
        watermarkEnabled: false,
        customMessage: 'Check out my progress!',
      };

      const result = await socialSharingService.updateShareSettings(mockUserId, newSettings);

      expect(result).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const result = await socialSharingService.updateShareSettings('', {});

      expect(result).toBe(false);
    });

    it('should handle invalid settings', async () => {
      const result = await socialSharingService.updateShareSettings(mockUserId, null);

      expect(result).toBe(false);
    });

    it('should update partial settings', async () => {
      const partialSettings = {
        autoShareAchievements: true,
      };

      const result = await socialSharingService.updateShareSettings(mockUserId, partialSettings);

      expect(result).toBe(true);
    });
  });

  describe('getShareAnalytics', () => {
    it('should get share analytics', async () => {
      const analytics = await socialSharingService.getShareAnalytics(mockUserId);

      expect(analytics).toBeDefined();
      expect(typeof analytics.totalShares).toBe('number');
      expect(typeof analytics.platformBreakdown).toBe('object');
      expect(typeof analytics.contentBreakdown).toBe('object');
      expect(typeof analytics.engagementRate).toBe('number');
      expect(Array.isArray(analytics.topSharedContent)).toBe(true);
      expect(Array.isArray(analytics.sharingTrends)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const analytics = await socialSharingService.getShareAnalytics('');

      expect(analytics).toBeNull();
    });

    it('should return analytics with correct structure', async () => {
      const analytics = await socialSharingService.getShareAnalytics(mockUserId);

      expect(analytics.totalShares).toBeGreaterThanOrEqual(0);
      expect(analytics.engagementRate).toBeGreaterThanOrEqual(0);
      expect(analytics.engagementRate).toBeLessThanOrEqual(1);
      
      analytics.sharingTrends.forEach(trend => {
        expect(trend.period).toBeDefined();
        expect(typeof trend.shares).toBe('number');
      });
    });
  });

  describe('generateShareImage', () => {
    it('should generate share image', async () => {
      const imageUrl = await socialSharingService.generateShareImage(mockContent);

      expect(imageUrl).toBeDefined();
      expect(typeof imageUrl).toBe('string');
    });

    it('should generate share image with template', async () => {
      const imageUrl = await socialSharingService.generateShareImage(mockContent, 'achievement-default');

      expect(imageUrl).toBeDefined();
      expect(typeof imageUrl).toBe('string');
    });

    it('should handle invalid content', async () => {
      const imageUrl = await socialSharingService.generateShareImage(null);

      expect(imageUrl).toBeNull();
    });

    it('should generate image with correct format', async () => {
      const imageUrl = await socialSharingService.generateShareImage(mockContent);

      expect(imageUrl).toMatch(/^data:image\/png;base64,/);
    });
  });

  describe('platform sharing', () => {
    it('should share to native platform', async () => {
      const result = await socialSharingService.shareContent(mockContent, ['native']);

      expect(result.success).toBe(true);
      expect(result.sharedPlatforms).toContain('native');
    });

    it('should share to social media platforms', async () => {
      const socialPlatforms = ['twitter', 'facebook', 'instagram', 'linkedin', 'whatsapp'];
      
      for (const platform of socialPlatforms) {
        const result = await socialSharingService.shareContent(mockContent, [platform]);
        expect(result.success).toBe(true);
        expect(result.sharedPlatforms).toContain(platform);
      }
    });

    it('should handle platform failures gracefully', async () => {
      const result = await socialSharingService.shareContent(mockContent, ['invalid-platform']);

      expect(result.success).toBe(false);
      expect(result.failedPlatforms).toContain('invalid-platform');
    });
  });

  describe('content types', () => {
    it('should handle all content types', async () => {
      const contentTypes = [
        'achievement',
        'insight',
        'milestone',
        'expense',
        'budget',
        'goal',
        'reputation',
        'community_post',
        'marketplace_item',
      ];

      for (const type of contentTypes) {
        const content = {
          ...mockContent,
          type: type as any,
        };

        const result = await socialSharingService.shareContent(content, ['native']);
        expect(result.success).toBe(true);
      }
    });
  });

  describe('privacy settings', () => {
    it('should handle all privacy levels', async () => {
      const privacyLevels = ['public', 'friends', 'private'];

      for (const privacy of privacyLevels) {
        const content = {
          ...mockContent,
          privacy: privacy as any,
        };

        const result = await socialSharingService.shareContent(content, ['native']);
        expect(result.success).toBe(true);
      }
    });
  });

  describe('template variables', () => {
    it('should replace template variables correctly', async () => {
      const content = {
        ...mockContent,
        title: 'Test Title',
        description: 'Test Description',
      };

      const result = await socialSharingService.shareContent(content, ['native']);

      expect(result.success).toBe(true);
    });
  });
});
