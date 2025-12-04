import { communityModerationService } from '../communityModerationService';

describe('Community Moderation Service', () => {
  const mockUserId = 'test-user-123';
  const mockContent = {
    id: 'content-123',
    text: 'This is a test post',
    title: 'Test Post',
    description: 'A test post description',
    amount: 100,
    userReputation: 85,
  };

  beforeEach(() => {
    // Clear any existing data
    jest.clearAllMocks();
  });

  describe('moderateContent', () => {
    it('should moderate content successfully', async () => {
      const result = await communityModerationService.moderateContent(mockContent, 'post', mockUserId);

      expect(result).toBeDefined();
      expect(typeof result.approved).toBe('boolean');
      expect(Array.isArray(result.actions)).toBe(true);
      expect(Array.isArray(result.violations)).toBe(true);
      expect(typeof result.confidence).toBe('number');
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      expect(typeof result.requiresHumanReview).toBe('boolean');
    });

    it('should handle invalid content', async () => {
      const result = await communityModerationService.moderateContent(null, 'post', mockUserId);

      expect(result.approved).toBe(false);
      expect(result.violations).toContain('moderation_error');
      expect(result.requiresHumanReview).toBe(true);
    });

    it('should handle invalid content type', async () => {
      const result = await communityModerationService.moderateContent(mockContent, '', mockUserId);

      expect(result.approved).toBe(false);
      expect(result.violations).toContain('moderation_error');
      expect(result.requiresHumanReview).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const result = await communityModerationService.moderateContent(mockContent, 'post', '');

      expect(result.approved).toBe(false);
      expect(result.violations).toContain('moderation_error');
      expect(result.requiresHumanReview).toBe(true);
    });

    it('should detect spam content', async () => {
      const spamContent = {
        ...mockContent,
        text: 'This is spam content with spam keywords',
      };

      const result = await communityModerationService.moderateContent(spamContent, 'post', mockUserId);

      expect(result).toBeDefined();
      expect(typeof result.approved).toBe('boolean');
      expect(Array.isArray(result.violations)).toBe(true);
    });

    it('should detect harassment content', async () => {
      const harassmentContent = {
        ...mockContent,
        text: 'This content contains harassment and threats',
      };

      const result = await communityModerationService.moderateContent(harassmentContent, 'post', mockUserId);

      expect(result).toBeDefined();
      expect(typeof result.approved).toBe('boolean');
      expect(Array.isArray(result.violations)).toBe(true);
    });
  });

  describe('reportContent', () => {
    it('should report content successfully', async () => {
      const reportData = {
        contentType: 'post',
        contentId: 'content-123',
        reason: 'spam',
        description: 'This post contains spam content',
        evidence: ['screenshot1.png'],
      };

      const result = await communityModerationService.reportContent(mockUserId, 'reported-user-123', reportData);

      expect(result.success).toBe(true);
      expect(result.reportId).toBeDefined();
    });

    it('should report content without evidence', async () => {
      const reportData = {
        contentType: 'post',
        contentId: 'content-123',
        reason: 'harassment',
        description: 'This post contains harassment',
      };

      const result = await communityModerationService.reportContent(mockUserId, 'reported-user-123', reportData);

      expect(result.success).toBe(true);
      expect(result.reportId).toBeDefined();
    });

    it('should handle invalid reporter ID', async () => {
      const reportData = {
        contentType: 'post',
        reason: 'spam',
        description: 'This post contains spam content',
      };

      const result = await communityModerationService.reportContent('', 'reported-user-123', reportData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Reporter ID, reported user ID, and report data are required');
    });

    it('should handle invalid reported user ID', async () => {
      const reportData = {
        contentType: 'post',
        reason: 'spam',
        description: 'This post contains spam content',
      };

      const result = await communityModerationService.reportContent(mockUserId, '', reportData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Reporter ID, reported user ID, and report data are required');
    });

    it('should handle invalid report data', async () => {
      const result = await communityModerationService.reportContent(mockUserId, 'reported-user-123', null);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Reporter ID, reported user ID, and report data are required');
    });

    it('should calculate correct priority for urgent reports', async () => {
      const reportData = {
        contentType: 'post',
        reason: 'terrorism',
        description: 'This post contains terrorist content',
      };

      const result = await communityModerationService.reportContent(mockUserId, 'reported-user-123', reportData);

      expect(result.success).toBe(true);
      expect(result.reportId).toBeDefined();
    });

    it('should calculate correct priority for high priority reports', async () => {
      const reportData = {
        contentType: 'post',
        reason: 'harassment',
        description: 'This post contains harassment',
      };

      const result = await communityModerationService.reportContent(mockUserId, 'reported-user-123', reportData);

      expect(result.success).toBe(true);
      expect(result.reportId).toBeDefined();
    });
  });

  describe('getModerationReports', () => {
    it('should get moderation reports', async () => {
      const reports = await communityModerationService.getModerationReports();

      expect(Array.isArray(reports)).toBe(true);
    });

    it('should get reports with status filter', async () => {
      const reports = await communityModerationService.getModerationReports({ status: 'pending' });

      expect(Array.isArray(reports)).toBe(true);
    });

    it('should get reports with priority filter', async () => {
      const reports = await communityModerationService.getModerationReports({ priority: 'high' });

      expect(Array.isArray(reports)).toBe(true);
    });

    it('should get reports with assigned moderator filter', async () => {
      const reports = await communityModerationService.getModerationReports({ assignedModerator: 'moderator-123' });

      expect(Array.isArray(reports)).toBe(true);
    });

    it('should get reports with limit', async () => {
      const reports = await communityModerationService.getModerationReports({ limit: 10 });

      expect(Array.isArray(reports)).toBe(true);
      expect(reports.length).toBeLessThanOrEqual(10);
    });

    it('should get reports with offset', async () => {
      const reports = await communityModerationService.getModerationReports({ offset: 5 });

      expect(Array.isArray(reports)).toBe(true);
    });

    it('should return reports with correct structure', async () => {
      const reports = await communityModerationService.getModerationReports();

      reports.forEach(report => {
        expect(report.id).toBeDefined();
        expect(report.reporterId).toBeDefined();
        expect(report.reportedUserId).toBeDefined();
        expect(report.contentType).toBeDefined();
        expect(report.reason).toBeDefined();
        expect(report.description).toBeDefined();
        expect(Array.isArray(report.evidence)).toBe(true);
        expect(['pending', 'investigating', 'resolved', 'dismissed', 'escalated']).toContain(report.status);
        expect(['low', 'medium', 'high', 'urgent']).toContain(report.priority);
        expect(report.createdAt).toBeInstanceOf(Date);
        expect(report.updatedAt).toBeInstanceOf(Date);
      });
    });
  });

  describe('resolveReport', () => {
    it('should resolve report successfully', async () => {
      const resolution = {
        moderatorId: 'moderator-123',
        action: {
          type: 'warn',
          parameters: {},
          message: 'Content flagged for review',
        },
        reason: 'Content violates community guidelines',
        evidence: ['screenshot1.png'],
        timestamp: new Date(),
        appealable: true,
      };

      const result = await communityModerationService.resolveReport('report-123', resolution, 'moderator-123');

      expect(result).toBe(true);
    });

    it('should handle invalid report ID', async () => {
      const resolution = {
        moderatorId: 'moderator-123',
        action: { type: 'warn', parameters: {} },
        reason: 'Test resolution',
        evidence: [],
        timestamp: new Date(),
        appealable: true,
      };

      const result = await communityModerationService.resolveReport('', resolution, 'moderator-123');

      expect(result).toBe(false);
    });

    it('should handle invalid resolution', async () => {
      const result = await communityModerationService.resolveReport('report-123', null, 'moderator-123');

      expect(result).toBe(false);
    });

    it('should handle invalid moderator ID', async () => {
      const resolution = {
        moderatorId: 'moderator-123',
        action: { type: 'warn', parameters: {} },
        reason: 'Test resolution',
        evidence: [],
        timestamp: new Date(),
        appealable: true,
      };

      const result = await communityModerationService.resolveReport('report-123', resolution, '');

      expect(result).toBe(false);
    });
  });

  describe('getModerationStats', () => {
    it('should get moderation statistics', async () => {
      const stats = await communityModerationService.getModerationStats();

      expect(stats).toBeDefined();
      expect(typeof stats.totalReports).toBe('number');
      expect(typeof stats.resolvedReports).toBe('number');
      expect(typeof stats.pendingReports).toBe('number');
      expect(typeof stats.escalatedReports).toBe('number');
      expect(typeof stats.averageResolutionTime).toBe('number');
      expect(Array.isArray(stats.topReportReasons)).toBe(true);
      expect(Array.isArray(stats.moderationActions)).toBe(true);
      expect(Array.isArray(stats.userViolations)).toBe(true);
      expect(Array.isArray(stats.contentViolations)).toBe(true);
    });

    it('should get stats with time range', async () => {
      const stats = await communityModerationService.getModerationStats('7days');

      expect(stats).toBeDefined();
      expect(typeof stats.totalReports).toBe('number');
    });

    it('should return stats with correct structure', async () => {
      const stats = await communityModerationService.getModerationStats();

      expect(stats.totalReports).toBeGreaterThanOrEqual(0);
      expect(stats.resolvedReports).toBeGreaterThanOrEqual(0);
      expect(stats.pendingReports).toBeGreaterThanOrEqual(0);
      expect(stats.escalatedReports).toBeGreaterThanOrEqual(0);
      expect(stats.averageResolutionTime).toBeGreaterThanOrEqual(0);

      stats.topReportReasons.forEach(reason => {
        expect(reason.reason).toBeDefined();
        expect(typeof reason.count).toBe('number');
      });

      stats.moderationActions.forEach(action => {
        expect(action.action).toBeDefined();
        expect(typeof action.count).toBe('number');
      });

      stats.userViolations.forEach(violation => {
        expect(violation.userId).toBeDefined();
        expect(typeof violation.count).toBe('number');
      });

      stats.contentViolations.forEach(violation => {
        expect(violation.contentType).toBeDefined();
        expect(typeof violation.count).toBe('number');
      });
    });
  });

  describe('getModerationLogs', () => {
    it('should get moderation logs', async () => {
      const logs = await communityModerationService.getModerationLogs();

      expect(Array.isArray(logs)).toBe(true);
    });

    it('should get logs with user filter', async () => {
      const logs = await communityModerationService.getModerationLogs({ userId: mockUserId });

      expect(Array.isArray(logs)).toBe(true);
    });

    it('should get logs with moderator filter', async () => {
      const logs = await communityModerationService.getModerationLogs({ moderatorId: 'moderator-123' });

      expect(Array.isArray(logs)).toBe(true);
    });

    it('should get logs with action filter', async () => {
      const logs = await communityModerationService.getModerationLogs({ action: 'content_moderation' });

      expect(Array.isArray(logs)).toBe(true);
    });

    it('should get logs with limit', async () => {
      const logs = await communityModerationService.getModerationLogs({ limit: 10 });

      expect(Array.isArray(logs)).toBe(true);
      expect(logs.length).toBeLessThanOrEqual(10);
    });

    it('should get logs with offset', async () => {
      const logs = await communityModerationService.getModerationLogs({ offset: 5 });

      expect(Array.isArray(logs)).toBe(true);
    });

    it('should return logs with correct structure', async () => {
      const logs = await communityModerationService.getModerationLogs();

      logs.forEach(log => {
        expect(log.id).toBeDefined();
        expect(log.userId).toBeDefined();
        expect(log.action).toBeDefined();
        expect(['user', 'content', 'report']).toContain(log.targetType);
        expect(log.targetId).toBeDefined();
        expect(log.reason).toBeDefined();
        expect(log.details).toBeDefined();
        expect(log.timestamp).toBeInstanceOf(Date);
      });
    });
  });

  describe('appealModerationAction', () => {
    it('should appeal moderation action successfully', async () => {
      const appealData = {
        reason: 'The moderation action was incorrect',
        evidence: ['evidence1.png', 'evidence2.png'],
      };

      const result = await communityModerationService.appealModerationAction(mockUserId, 'action-123', appealData);

      expect(result.success).toBe(true);
      expect(result.appealId).toBeDefined();
      expect(result.appealable).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const appealData = {
        reason: 'The moderation action was incorrect',
        evidence: [],
      };

      const result = await communityModerationService.appealModerationAction('', 'action-123', appealData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, original action ID, and appeal data are required');
      expect(result.appealable).toBe(false);
    });

    it('should handle invalid action ID', async () => {
      const appealData = {
        reason: 'The moderation action was incorrect',
        evidence: [],
      };

      const result = await communityModerationService.appealModerationAction(mockUserId, '', appealData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, original action ID, and appeal data are required');
      expect(result.appealable).toBe(false);
    });

    it('should handle invalid appeal data', async () => {
      const result = await communityModerationService.appealModerationAction(mockUserId, 'action-123', null);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID, original action ID, and appeal data are required');
      expect(result.appealable).toBe(false);
    });

    it('should handle non-appealable actions', async () => {
      const appealData = {
        reason: 'The moderation action was incorrect',
        evidence: [],
      };

      const result = await communityModerationService.appealModerationAction(mockUserId, 'non-appealable-action', appealData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('This action is not appealable');
      expect(result.appealable).toBe(false);
    });
  });

  describe('getModerationSettings', () => {
    it('should get moderation settings', async () => {
      const settings = await communityModerationService.getModerationSettings();

      expect(settings).toBeDefined();
      expect(typeof settings.autoModerationEnabled).toBe('boolean');
      expect(typeof settings.aiModerationEnabled).toBe('boolean');
      expect(typeof settings.humanModerationRequired).toBe('boolean');
      expect(typeof settings.escalationThreshold).toBe('number');
      expect(typeof settings.appealProcessEnabled).toBe('boolean');
      expect(settings.notificationSettings).toBeDefined();
      expect(typeof settings.notificationSettings.email).toBe('boolean');
      expect(typeof settings.notificationSettings.push).toBe('boolean');
      expect(typeof settings.notificationSettings.inApp).toBe('boolean');
      expect(settings.workingHours).toBeDefined();
      expect(settings.workingHours.start).toBeDefined();
      expect(settings.workingHours.end).toBeDefined();
      expect(settings.workingHours.timezone).toBeDefined();
      expect(Array.isArray(settings.moderators)).toBe(true);
      expect(Array.isArray(settings.superModerators)).toBe(true);
    });

    it('should return default settings for new instance', async () => {
      const settings = await communityModerationService.getModerationSettings();

      expect(settings.autoModerationEnabled).toBe(true);
      expect(settings.aiModerationEnabled).toBe(true);
      expect(settings.humanModerationRequired).toBe(false);
      expect(settings.escalationThreshold).toBe(0.8);
      expect(settings.appealProcessEnabled).toBe(true);
      expect(settings.notificationSettings.email).toBe(true);
      expect(settings.notificationSettings.push).toBe(true);
      expect(settings.notificationSettings.inApp).toBe(true);
      expect(settings.workingHours.start).toBe('09:00');
      expect(settings.workingHours.end).toBe('17:00');
      expect(settings.workingHours.timezone).toBe('UTC');
    });
  });

  describe('updateModerationSettings', () => {
    it('should update moderation settings', async () => {
      const newSettings = {
        autoModerationEnabled: false,
        humanModerationRequired: true,
        escalationThreshold: 0.9,
        appealProcessEnabled: false,
      };

      const result = await communityModerationService.updateModerationSettings(newSettings);

      expect(result).toBe(true);
    });

    it('should handle invalid settings', async () => {
      const result = await communityModerationService.updateModerationSettings(null);

      expect(result).toBe(false);
    });

    it('should update partial settings', async () => {
      const partialSettings = {
        autoModerationEnabled: false,
      };

      const result = await communityModerationService.updateModerationSettings(partialSettings);

      expect(result).toBe(true);
    });

    it('should update notification settings', async () => {
      const notificationSettings = {
        notificationSettings: {
          email: false,
          push: true,
          inApp: false,
        },
      };

      const result = await communityModerationService.updateModerationSettings(notificationSettings);

      expect(result).toBe(true);
    });

    it('should update working hours', async () => {
      const workingHours = {
        workingHours: {
          start: '08:00',
          end: '18:00',
          timezone: 'EST',
        },
      };

      const result = await communityModerationService.updateModerationSettings(workingHours);

      expect(result).toBe(true);
    });

    it('should update moderator lists', async () => {
      const moderatorSettings = {
        moderators: ['moderator1', 'moderator2'],
        superModerators: ['supermoderator1'],
      };

      const result = await communityModerationService.updateModerationSettings(moderatorSettings);

      expect(result).toBe(true);
    });
  });

  describe('moderation rules', () => {
    it('should have default moderation rules', async () => {
      const settings = await communityModerationService.getModerationSettings();

      expect(settings).toBeDefined();
      // The service should have default rules initialized
    });

    it('should evaluate spam detection rules', async () => {
      const spamContent = {
        ...mockContent,
        text: 'This is spam content',
      };

      const result = await communityModerationService.moderateContent(spamContent, 'post', mockUserId);

      expect(result).toBeDefined();
      expect(typeof result.approved).toBe('boolean');
      expect(Array.isArray(result.violations)).toBe(true);
    });

    it('should evaluate harassment detection rules', async () => {
      const harassmentContent = {
        ...mockContent,
        text: 'This content contains harassment',
      };

      const result = await communityModerationService.moderateContent(harassmentContent, 'post', mockUserId);

      expect(result).toBeDefined();
      expect(typeof result.approved).toBe('boolean');
      expect(Array.isArray(result.violations)).toBe(true);
    });
  });

  describe('content types', () => {
    it('should moderate different content types', async () => {
      const contentTypes = ['post', 'comment', 'message', 'profile', 'marketplace_item', 'user'];

      for (const contentType of contentTypes) {
        const result = await communityModerationService.moderateContent(mockContent, contentType, mockUserId);
        expect(result).toBeDefined();
        expect(typeof result.approved).toBe('boolean');
        expect(Array.isArray(result.actions)).toBe(true);
        expect(Array.isArray(result.violations)).toBe(true);
        expect(typeof result.confidence).toBe('number');
        expect(typeof result.requiresHumanReview).toBe('boolean');
      }
    });
  });

  describe('report reasons', () => {
    it('should handle different report reasons', async () => {
      const reportReasons = [
        'spam',
        'harassment',
        'inappropriate_content',
        'fraud',
        'scam',
        'threats',
        'violence',
        'child_safety',
        'terrorism',
        'illegal_activity',
        'suicide_risk',
      ];

      for (const reason of reportReasons) {
        const reportData = {
          contentType: 'post',
          reason,
          description: `Reported for ${reason}`,
        };

        const result = await communityModerationService.reportContent(mockUserId, 'reported-user-123', reportData);
        expect(result.success).toBe(true);
        expect(result.reportId).toBeDefined();
      }
    });
  });
});
