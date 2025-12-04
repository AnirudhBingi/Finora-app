import { db } from './firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';

export interface ModerationRule {
  id: string;
  name: string;
  description: string;
  type: 'content' | 'behavior' | 'spam' | 'harassment' | 'inappropriate' | 'fraud' | 'scam';
  severity: 'low' | 'medium' | 'high' | 'critical';
  conditions: ModerationCondition[];
  actions: ModerationAction[];
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ModerationCondition {
  field: string;
  operator: 'equals' | 'contains' | 'regex' | 'greater_than' | 'less_than' | 'exists' | 'not_exists';
  value: any;
  weight: number;
}

export interface ModerationAction {
  type: 'warn' | 'hide' | 'delete' | 'ban' | 'suspend' | 'flag' | 'notify' | 'auto_approve' | 'auto_reject';
  parameters: any;
  duration?: number; // in hours
  message?: string;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reportedContentId?: string;
  contentType: 'post' | 'comment' | 'message' | 'profile' | 'marketplace_item' | 'user';
  reason: string;
  description: string;
  evidence: string[];
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed' | 'escalated';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedModeratorId?: string;
  createdAt: Date;
  updatedAt: Date;
  resolution?: ModerationResolution;
}

export interface ModerationResolution {
  moderatorId: string;
  action: ModerationAction;
  reason: string;
  evidence: string[];
  timestamp: Date;
  appealable: boolean;
}

export interface ModerationLog {
  id: string;
  userId: string;
  moderatorId?: string;
  action: string;
  targetType: 'user' | 'content' | 'report';
  targetId: string;
  reason: string;
  details: any;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface ModerationStats {
  totalReports: number;
  resolvedReports: number;
  pendingReports: number;
  escalatedReports: number;
  averageResolutionTime: number; // in hours
  topReportReasons: { reason: string; count: number }[];
  moderationActions: { action: string; count: number }[];
  userViolations: { userId: string; count: number }[];
  contentViolations: { contentType: string; count: number }[];
}

export interface ModerationSettings {
  autoModerationEnabled: boolean;
  aiModerationEnabled: boolean;
  humanModerationRequired: boolean;
  escalationThreshold: number;
  appealProcessEnabled: boolean;
  notificationSettings: {
    email: boolean;
    push: boolean;
    inApp: boolean;
  };
  workingHours: {
    start: string;
    end: string;
    timezone: string;
  };
  moderators: string[];
  superModerators: string[];
}

export interface ModerationAppeal {
  id: string;
  userId: string;
  originalActionId: string;
  reason: string;
  evidence: string[];
  status: 'pending' | 'under_review' | 'approved' | 'rejected';
  submittedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  reviewNotes?: string;
}

class CommunityModerationService {
  private moderationRules: ModerationRule[] = [];
  private moderationSettings: ModerationSettings | null = null;
  private moderationCache: Map<string, any> = new Map();

  constructor() {
    this.initializeDefaultRules();
  }

  // Main method to moderate content
  async moderateContent(
    content: any,
    contentType: string,
    userId: string
  ): Promise<{
    approved: boolean;
    actions: ModerationAction[];
    violations: string[];
    confidence: number;
    requiresHumanReview: boolean;
  }> {
    try {
      if (!content || !contentType || !userId) {
        return {
          approved: false,
          actions: [],
          violations: [],
          confidence: 0,
          requiresHumanReview: true,
        };
      }

      // Run content through moderation rules
      const moderationResult = await this.runModerationRules(content, contentType, userId);

      // Check if human review is required
      const requiresHumanReview = this.requiresHumanReview(moderationResult);

      // Log moderation action
      await this.logModerationAction(userId, 'content_moderation', 'content', content.id || 'unknown', {
        contentType,
        result: moderationResult,
      });

      return {
        approved: moderationResult.approved,
        actions: moderationResult.actions,
        violations: moderationResult.violations,
        confidence: moderationResult.confidence,
        requiresHumanReview,
      };
    } catch (error: any) {
      console.error('❌ Content moderation failed:', error);
      return {
        approved: false,
        actions: [],
        violations: ['moderation_error'],
        confidence: 0,
        requiresHumanReview: true,
      };
    }
  }

  // Report content or user
  async reportContent(
    reporterId: string,
    reportedUserId: string,
    reportData: {
      contentType: string;
      contentId?: string;
      reason: string;
      description: string;
      evidence?: string[];
    }
  ): Promise<{
    success: boolean;
    reportId?: string;
    error?: string;
  }> {
    try {
      if (!reporterId || !reportedUserId || !reportData) {
        return {
          success: false,
          error: 'Reporter ID, reported user ID, and report data are required',
        };
      }

      const report: ModerationReport = {
        id: `report-${Date.now()}`,
        reporterId,
        reportedUserId,
        reportedContentId: reportData.contentId,
        contentType: reportData.contentType as any,
        reason: reportData.reason,
        description: reportData.description,
        evidence: reportData.evidence || [],
        status: 'pending',
        priority: this.calculateReportPriority(reportData.reason),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Save report to database
      await this.saveModerationReport(report);

      // Check if auto-moderation can handle this
      const autoModerationResult = await this.runAutoModeration(report);
      if (autoModerationResult.canAutoResolve) {
        await this.resolveReport(report.id, autoModerationResult.resolution);
      }

      // Notify moderators if needed
      await this.notifyModerators(report);

      return {
        success: true,
        reportId: report.id,
      };
    } catch (error: any) {
      console.error('❌ Failed to report content:', error);
      return {
        success: false,
        error: error.message || 'Failed to report content',
      };
    }
  }

  // Get moderation reports
  async getModerationReports(
    options: {
      status?: string;
      priority?: string;
      assignedModerator?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<ModerationReport[]> {
    try {
      // Mock implementation - would fetch from Firestore
      const reports: ModerationReport[] = [
        {
          id: 'report-1',
          reporterId: 'user1',
          reportedUserId: 'user2',
          contentType: 'post',
          reason: 'spam',
          description: 'This post contains spam content',
          evidence: [],
          status: 'pending',
          priority: 'medium',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      // Filter reports based on options
      let filteredReports = reports;

      if (options.status) {
        filteredReports = filteredReports.filter(r => r.status === options.status);
      }

      if (options.priority) {
        filteredReports = filteredReports.filter(r => r.priority === options.priority);
      }

      if (options.assignedModerator) {
        filteredReports = filteredReports.filter(r => r.assignedModeratorId === options.assignedModerator);
      }

      // Apply pagination
      if (options.offset) {
        filteredReports = filteredReports.slice(options.offset);
      }

      if (options.limit) {
        filteredReports = filteredReports.slice(0, options.limit);
      }

      return filteredReports;
    } catch (error: any) {
      console.error('❌ Failed to get moderation reports:', error);
      return [];
    }
  }

  // Resolve moderation report
  async resolveReport(
    reportId: string,
    resolution: ModerationResolution,
    moderatorId: string
  ): Promise<boolean> {
    try {
      if (!reportId || !resolution || !moderatorId) {
        return false;
      }

      // Update report status
      await this.updateReportStatus(reportId, 'resolved', resolution);

      // Execute moderation action
      await this.executeModerationAction(resolution.action, reportId);

      // Log resolution
      await this.logModerationAction(moderatorId, 'report_resolved', 'report', reportId, {
        resolution,
      });

      return true;
    } catch (error: any) {
      console.error('❌ Failed to resolve report:', error);
      return false;
    }
  }

  // Get moderation statistics
  async getModerationStats(timeRange?: string): Promise<ModerationStats | null> {
    try {
      // Mock implementation - would calculate from Firestore data
      const stats: ModerationStats = {
        totalReports: 150,
        resolvedReports: 120,
        pendingReports: 20,
        escalatedReports: 10,
        averageResolutionTime: 24,
        topReportReasons: [
          { reason: 'spam', count: 45 },
          { reason: 'harassment', count: 30 },
          { reason: 'inappropriate_content', count: 25 },
          { reason: 'fraud', count: 20 },
          { reason: 'scam', count: 15 },
        ],
        moderationActions: [
          { action: 'warn', count: 50 },
          { action: 'hide', count: 30 },
          { action: 'delete', count: 20 },
          { action: 'ban', count: 10 },
          { action: 'suspend', count: 5 },
        ],
        userViolations: [
          { userId: 'user1', count: 5 },
          { userId: 'user2', count: 3 },
          { userId: 'user3', count: 2 },
        ],
        contentViolations: [
          { contentType: 'post', count: 60 },
          { contentType: 'comment', count: 40 },
          { contentType: 'message', count: 30 },
          { contentType: 'marketplace_item', count: 20 },
        ],
      };

      return stats;
    } catch (error: any) {
      console.error('❌ Failed to get moderation stats:', error);
      return null;
    }
  }

  // Get moderation logs
  async getModerationLogs(
    options: {
      userId?: string;
      moderatorId?: string;
      action?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<ModerationLog[]> {
    try {
      // Mock implementation - would fetch from Firestore
      const logs: ModerationLog[] = [
        {
          id: 'log-1',
          userId: 'user1',
          moderatorId: 'mod1',
          action: 'content_moderation',
          targetType: 'content',
          targetId: 'content-1',
          reason: 'spam_detection',
          details: { confidence: 0.95 },
          timestamp: new Date(),
        },
      ];

      // Filter logs based on options
      let filteredLogs = logs;

      if (options.userId) {
        filteredLogs = filteredLogs.filter(l => l.userId === options.userId);
      }

      if (options.moderatorId) {
        filteredLogs = filteredLogs.filter(l => l.moderatorId === options.moderatorId);
      }

      if (options.action) {
        filteredLogs = filteredLogs.filter(l => l.action === options.action);
      }

      // Apply pagination
      if (options.offset) {
        filteredLogs = filteredLogs.slice(options.offset);
      }

      if (options.limit) {
        filteredLogs = filteredLogs.slice(0, options.limit);
      }

      return filteredLogs;
    } catch (error: any) {
      console.error('❌ Failed to get moderation logs:', error);
      return [];
    }
  }

  // Appeal moderation action
  async appealModerationAction(
    userId: string,
    originalActionId: string,
    appealData: {
      reason: string;
      evidence: string[];
    }
  ): Promise<{
    success: boolean;
    appealId?: string;
    error?: string;
    appealable: boolean;
  }> {
    try {
      if (!userId || !originalActionId || !appealData) {
        return {
          success: false,
          error: 'User ID, original action ID, and appeal data are required',
          appealable: false,
        };
      }

      // Check if action is appealable
      const originalAction = await this.getModerationAction(originalActionId);
      if (!originalAction || !originalAction.appealable) {
        return {
          success: false,
          error: 'This action is not appealable',
          appealable: false,
        };
      }

      const appeal: ModerationAppeal = {
        id: `appeal-${Date.now()}`,
        userId,
        originalActionId,
        reason: appealData.reason,
        evidence: appealData.evidence,
        status: 'pending',
        submittedAt: new Date(),
      };

      // Save appeal
      await this.saveModerationAppeal(appeal);

      // Notify moderators
      await this.notifyModeratorsOfAppeal(appeal);

      return {
        success: true,
        appealId: appeal.id,
        appealable: true,
      };
    } catch (error: any) {
      console.error('❌ Failed to appeal moderation action:', error);
      return {
        success: false,
        error: error.message || 'Failed to appeal moderation action',
        appealable: false,
      };
    }
  }

  // Get moderation settings
  async getModerationSettings(): Promise<ModerationSettings | null> {
    try {
      if (this.moderationSettings) {
        return this.moderationSettings;
      }

      // Return default settings
      const defaultSettings: ModerationSettings = {
        autoModerationEnabled: true,
        aiModerationEnabled: true,
        humanModerationRequired: false,
        escalationThreshold: 0.8,
        appealProcessEnabled: true,
        notificationSettings: {
          email: true,
          push: true,
          inApp: true,
        },
        workingHours: {
          start: '09:00',
          end: '17:00',
          timezone: 'UTC',
        },
        moderators: [],
        superModerators: [],
      };

      this.moderationSettings = defaultSettings;
      return defaultSettings;
    } catch (error: any) {
      console.error('❌ Failed to get moderation settings:', error);
      return null;
    }
  }

  // Update moderation settings
  async updateModerationSettings(settings: Partial<ModerationSettings>): Promise<boolean> {
    try {
      if (!settings) {
        return false;
      }

      const currentSettings = await this.getModerationSettings();
      if (!currentSettings) {
        return false;
      }

      const updatedSettings = { ...currentSettings, ...settings };
      this.moderationSettings = updatedSettings;

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update moderation settings:', error);
      return false;
    }
  }

  // Private helper methods
  private async runModerationRules(content: any, contentType: string, userId: string): Promise<any> {
    try {
      const violations: string[] = [];
      const actions: ModerationAction[] = [];
      let confidence = 0;

      // Run through each moderation rule
      for (const rule of this.moderationRules) {
        if (!rule.enabled) continue;

        const ruleResult = await this.evaluateRule(rule, content, contentType, userId);
        if (ruleResult.violated) {
          violations.push(rule.name);
          actions.push(...rule.actions);
          confidence = Math.max(confidence, ruleResult.confidence);
        }
      }

      return {
        approved: violations.length === 0,
        violations,
        actions,
        confidence,
      };
    } catch (error: any) {
      console.error('❌ Failed to run moderation rules:', error);
      return {
        approved: false,
        violations: ['rule_evaluation_error'],
        actions: [],
        confidence: 0,
      };
    }
  }

  private async evaluateRule(rule: ModerationRule, content: any, contentType: string, userId: string): Promise<any> {
    try {
      let totalWeight = 0;
      let matchedWeight = 0;

      for (const condition of rule.conditions) {
        totalWeight += condition.weight;
        
        if (await this.evaluateCondition(condition, content, contentType, userId)) {
          matchedWeight += condition.weight;
        }
      }

      const confidence = totalWeight > 0 ? matchedWeight / totalWeight : 0;
      const violated = confidence >= 0.5; // Threshold for rule violation

      return {
        violated,
        confidence,
      };
    } catch (error: any) {
      console.error('❌ Failed to evaluate rule:', error);
      return {
        violated: false,
        confidence: 0,
      };
    }
  }

  private async evaluateCondition(condition: ModerationCondition, content: any, contentType: string, userId: string): Promise<boolean> {
    try {
      const fieldValue = this.getFieldValue(condition.field, content, contentType, userId);
      
      switch (condition.operator) {
        case 'equals':
          return fieldValue === condition.value;
        case 'contains':
          return typeof fieldValue === 'string' && fieldValue.includes(condition.value);
        case 'regex':
          return typeof fieldValue === 'string' && new RegExp(condition.value).test(fieldValue);
        case 'greater_than':
          return typeof fieldValue === 'number' && fieldValue > condition.value;
        case 'less_than':
          return typeof fieldValue === 'number' && fieldValue < condition.value;
        case 'exists':
          return fieldValue !== undefined && fieldValue !== null;
        case 'not_exists':
          return fieldValue === undefined || fieldValue === null;
        default:
          return false;
      }
    } catch (error: any) {
      console.error('❌ Failed to evaluate condition:', error);
      return false;
    }
  }

  private getFieldValue(field: string, content: any, contentType: string, userId: string): any {
    try {
      // Mock implementation - would extract field value based on field path
      switch (field) {
        case 'content.text':
          return content.text || content.description || '';
        case 'content.title':
          return content.title || '';
        case 'content.amount':
          return content.amount || 0;
        case 'user.reputation':
          return content.userReputation || 0;
        case 'content.length':
          return (content.text || content.description || '').length;
        default:
          return undefined;
      }
    } catch (error: any) {
      console.error('❌ Failed to get field value:', error);
      return undefined;
    }
  }

  private requiresHumanReview(moderationResult: any): boolean {
    try {
      const settings = this.moderationSettings;
      if (!settings) return true;

      if (settings.humanModerationRequired) return true;
      if (moderationResult.confidence < settings.escalationThreshold) return true;
      if (moderationResult.actions.some((action: any) => action.type === 'ban' || action.type === 'suspend')) return true;

      return false;
    } catch (error: any) {
      console.error('❌ Failed to check human review requirement:', error);
      return true;
    }
  }

  private calculateReportPriority(reason: string): 'low' | 'medium' | 'high' | 'urgent' {
    const highPriorityReasons = ['harassment', 'threats', 'violence', 'child_safety'];
    const urgentReasons = ['terrorism', 'illegal_activity', 'suicide_risk'];

    if (urgentReasons.includes(reason)) return 'urgent';
    if (highPriorityReasons.includes(reason)) return 'high';
    return 'medium';
  }

  private async runAutoModeration(report: ModerationReport): Promise<any> {
    try {
      // Mock implementation - would run auto-moderation logic
      return {
        canAutoResolve: false,
        resolution: null,
      };
    } catch (error: any) {
      console.error('❌ Failed to run auto-moderation:', error);
      return {
        canAutoResolve: false,
        resolution: null,
      };
    }
  }

  private async notifyModerators(report: ModerationReport): Promise<void> {
    try {
      // Mock implementation - would notify moderators
      console.log(`Notifying moderators about report ${report.id}`);
    } catch (error: any) {
      console.error('❌ Failed to notify moderators:', error);
    }
  }

  private async notifyModeratorsOfAppeal(appeal: ModerationAppeal): Promise<void> {
    try {
      // Mock implementation - would notify moderators of appeal
      console.log(`Notifying moderators about appeal ${appeal.id}`);
    } catch (error: any) {
      console.error('❌ Failed to notify moderators of appeal:', error);
    }
  }

  private async logModerationAction(userId: string, action: string, targetType: string, targetId: string, details: any): Promise<void> {
    try {
      // Mock implementation - would log to Firestore
      console.log(`Logged moderation action: ${action} by ${userId} on ${targetType} ${targetId}`);
    } catch (error: any) {
      console.error('❌ Failed to log moderation action:', error);
    }
  }

  private async saveModerationReport(report: ModerationReport): Promise<void> {
    try {
      // Mock implementation - would save to Firestore
      console.log(`Saved moderation report: ${report.id}`);
    } catch (error: any) {
      console.error('❌ Failed to save moderation report:', error);
    }
  }

  private async saveModerationAppeal(appeal: ModerationAppeal): Promise<void> {
    try {
      // Mock implementation - would save to Firestore
      console.log(`Saved moderation appeal: ${appeal.id}`);
    } catch (error: any) {
      console.error('❌ Failed to save moderation appeal:', error);
    }
  }

  private async updateReportStatus(reportId: string, status: string, resolution?: ModerationResolution): Promise<void> {
    try {
      // Mock implementation - would update in Firestore
      console.log(`Updated report ${reportId} status to ${status}`);
    } catch (error: any) {
      console.error('❌ Failed to update report status:', error);
    }
  }

  private async executeModerationAction(action: ModerationAction, reportId: string): Promise<void> {
    try {
      // Mock implementation - would execute the action
      console.log(`Executing moderation action: ${action.type} for report ${reportId}`);
    } catch (error: any) {
      console.error('❌ Failed to execute moderation action:', error);
    }
  }

  private async getModerationAction(actionId: string): Promise<any> {
    try {
      // Mock implementation - would fetch from Firestore
      return {
        id: actionId,
        appealable: true,
      };
    } catch (error: any) {
      console.error('❌ Failed to get moderation action:', error);
      return null;
    }
  }

  private initializeDefaultRules(): void {
    this.moderationRules = [
      {
        id: 'spam-detection',
        name: 'Spam Detection',
        description: 'Detects spam content',
        type: 'spam',
        severity: 'medium',
        conditions: [
          {
            field: 'content.text',
            operator: 'contains',
            value: 'spam',
            weight: 1,
          },
        ],
        actions: [
          {
            type: 'hide',
            parameters: {},
            message: 'Content hidden due to spam detection',
          },
        ],
        enabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'harassment-detection',
        name: 'Harassment Detection',
        description: 'Detects harassment content',
        type: 'harassment',
        severity: 'high',
        conditions: [
          {
            field: 'content.text',
            operator: 'regex',
            value: '\\b(harass|threat|abuse)\\b',
            weight: 1,
          },
        ],
        actions: [
          {
            type: 'warn',
            parameters: {},
            message: 'Content flagged for harassment',
          },
        ],
        enabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  }
}

export const communityModerationService = new CommunityModerationService();
