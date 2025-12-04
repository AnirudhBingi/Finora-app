import { db } from './firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc, addDoc, updateDoc } from 'firebase/firestore';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

export interface ShareableContent {
  id: string;
  type: 'achievement' | 'insight' | 'milestone' | 'expense' | 'budget' | 'goal' | 'reputation' | 'community_post' | 'marketplace_item';
  title: string;
  description: string;
  imageUrl?: string;
  data: any;
  userId: string;
  createdAt: Date;
  privacy: 'public' | 'friends' | 'private';
  tags: string[];
  likes: number;
  shares: number;
  comments: number;
}

export interface ShareTemplate {
  id: string;
  name: string;
  description: string;
  template: string;
  category: string;
  variables: string[];
  isDefault: boolean;
}

export interface SharePlatform {
  id: string;
  name: string;
  icon: string;
  url: string;
  enabled: boolean;
  requiresAuth: boolean;
}

export interface ShareAnalytics {
  totalShares: number;
  platformBreakdown: { [platform: string]: number };
  contentBreakdown: { [type: string]: number };
  engagementRate: number;
  topSharedContent: ShareableContent[];
  sharingTrends: {
    period: string;
    shares: number;
  }[];
}

export interface ShareSettings {
  userId: string;
  defaultPrivacy: 'public' | 'friends' | 'private';
  enabledPlatforms: string[];
  autoShareAchievements: boolean;
  autoShareMilestones: boolean;
  includePersonalInfo: boolean;
  watermarkEnabled: boolean;
  customMessage: string;
}

class SocialSharingService {
  private shareTemplates: ShareTemplate[] = [];
  private sharePlatforms: SharePlatform[] = [];
  private shareSettings: Map<string, ShareSettings> = new Map();

  constructor() {
    this.initializeShareTemplates();
    this.initializeSharePlatforms();
  }

  // Main method to share content
  async shareContent(
    content: ShareableContent,
    platforms: string[],
    options: {
      customMessage?: string;
      includeImage?: boolean;
      watermark?: boolean;
    } = {}
  ): Promise<{
    success: boolean;
    sharedPlatforms: string[];
    failedPlatforms: string[];
    error?: string;
  }> {
    try {
      if (!content || !platforms || platforms.length === 0) {
        return {
          success: false,
          sharedPlatforms: [],
          failedPlatforms: [],
          error: 'Content and platforms are required',
        };
      }

      const sharedPlatforms: string[] = [];
      const failedPlatforms: string[] = [];

      // Generate share content
      const shareContent = await this.generateShareContent(content, options);

      // Share to each platform
      for (const platform of platforms) {
        try {
          const success = await this.shareToPlatform(platform, shareContent, options);
          if (success) {
            sharedPlatforms.push(platform);
          } else {
            failedPlatforms.push(platform);
          }
        } catch (error: any) {
          console.error(`❌ Failed to share to ${platform}:`, error);
          failedPlatforms.push(platform);
        }
      }

      // Update analytics
      await this.updateShareAnalytics(content.userId, content.type, sharedPlatforms);

      return {
        success: sharedPlatforms.length > 0,
        sharedPlatforms,
        failedPlatforms,
      };
    } catch (error: any) {
      console.error('❌ Social sharing failed:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms,
        error: error.message || 'Social sharing failed',
      };
    }
  }

  // Share achievement
  async shareAchievement(
    userId: string,
    achievement: any,
    platforms: string[],
    options: any = {}
  ): Promise<any> {
    try {
      const content: ShareableContent = {
        id: `achievement-${Date.now()}`,
        type: 'achievement',
        title: `🏆 Achievement Unlocked: ${achievement.name}`,
        description: achievement.description,
        imageUrl: achievement.icon,
        data: achievement,
        userId,
        createdAt: new Date(),
        privacy: 'public',
        tags: ['achievement', 'milestone'],
        likes: 0,
        shares: 0,
        comments: 0,
      };

      return await this.shareContent(content, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share achievement:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms,
        error: error.message || 'Failed to share achievement',
      };
    }
  }

  // Share financial insight
  async shareFinancialInsight(
    userId: string,
    insight: any,
    platforms: string[],
    options: any = {}
  ): Promise<any> {
    try {
      const content: ShareableContent = {
        id: `insight-${Date.now()}`,
        type: 'insight',
        title: `📊 Financial Insight: ${insight.title}`,
        description: insight.description,
        imageUrl: insight.chartUrl,
        data: insight,
        userId,
        createdAt: new Date(),
        privacy: 'public',
        tags: ['insight', 'finance', 'analytics'],
        likes: 0,
        shares: 0,
        comments: 0,
      };

      return await this.shareContent(content, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share financial insight:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms,
        error: error.message || 'Failed to share financial insight',
      };
    }
  }

  // Share milestone
  async shareMilestone(
    userId: string,
    milestone: any,
    platforms: string[],
    options: any = {}
  ): Promise<any> {
    try {
      const content: ShareableContent = {
        id: `milestone-${Date.now()}`,
        type: 'milestone',
        title: `🎯 Milestone Reached: ${milestone.title}`,
        description: milestone.description,
        imageUrl: milestone.imageUrl,
        data: milestone,
        userId,
        createdAt: new Date(),
        privacy: 'public',
        tags: ['milestone', 'progress', 'goal'],
        likes: 0,
        shares: 0,
        comments: 0,
      };

      return await this.shareContent(content, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share milestone:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms,
        error: error.message || 'Failed to share milestone',
      };
    }
  }

  // Share reputation score
  async shareReputationScore(
    userId: string,
    reputationScore: any,
    platforms: string[],
    options: any = {}
  ): Promise<any> {
    try {
      const content: ShareableContent = {
        id: `reputation-${Date.now()}`,
        type: 'reputation',
        title: `⭐ Reputation Score: ${reputationScore.overallScore}/100`,
        description: `I've achieved a reputation score of ${reputationScore.overallScore}/100 with ${reputationScore.badges.length} badges and ${reputationScore.achievements.length} achievements!`,
        imageUrl: reputationScore.badgeImageUrl,
        data: reputationScore,
        userId,
        createdAt: new Date(),
        privacy: 'public',
        tags: ['reputation', 'achievement', 'score'],
        likes: 0,
        shares: 0,
        comments: 0,
      };

      return await this.shareContent(content, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share reputation score:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms,
        error: error.message || 'Failed to share reputation score',
      };
    }
  }

  // Get share templates
  async getShareTemplates(category?: string): Promise<ShareTemplate[]> {
    try {
      let templates = this.shareTemplates;

      if (category) {
        templates = templates.filter(template => template.category === category);
      }

      return templates;
    } catch (error: any) {
      console.error('❌ Failed to get share templates:', error);
      return [];
    }
  }

  // Get available platforms
  async getAvailablePlatforms(): Promise<SharePlatform[]> {
    try {
      return this.sharePlatforms.filter(platform => platform.enabled);
    } catch (error: any) {
      console.error('❌ Failed to get available platforms:', error);
      return [];
    }
  }

  // Get share settings
  async getShareSettings(userId: string): Promise<ShareSettings | null> {
    try {
      if (!userId) {
        return null;
      }

      if (this.shareSettings.has(userId)) {
        return this.shareSettings.get(userId)!;
      }

      // Return default settings
      const defaultSettings: ShareSettings = {
        userId,
        defaultPrivacy: 'public',
        enabledPlatforms: ['native'],
        autoShareAchievements: false,
        autoShareMilestones: false,
        includePersonalInfo: false,
        watermarkEnabled: true,
        customMessage: '',
      };

      this.shareSettings.set(userId, defaultSettings);
      return defaultSettings;
    } catch (error: any) {
      console.error('❌ Failed to get share settings:', error);
      return null;
    }
  }

  // Update share settings
  async updateShareSettings(userId: string, settings: Partial<ShareSettings>): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      const currentSettings = await this.getShareSettings(userId);
      if (!currentSettings) {
        return false;
      }

      const updatedSettings = { ...currentSettings, ...settings };
      this.shareSettings.set(userId, updatedSettings);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update share settings:', error);
      return false;
    }
  }

  // Get share analytics
  async getShareAnalytics(userId: string): Promise<ShareAnalytics | null> {
    try {
      if (!userId) {
        return null;
      }

      // Mock implementation - would fetch from Firestore
      const analytics: ShareAnalytics = {
        totalShares: 25,
        platformBreakdown: {
          native: 10,
          twitter: 8,
          facebook: 5,
          instagram: 2,
        },
        contentBreakdown: {
          achievement: 10,
          insight: 8,
          milestone: 5,
          reputation: 2,
        },
        engagementRate: 0.75,
        topSharedContent: [],
        sharingTrends: [
          { period: '1 week ago', shares: 5 },
          { period: '2 weeks ago', shares: 8 },
          { period: '1 month ago', shares: 12 },
        ],
      };

      return analytics;
    } catch (error: any) {
      console.error('❌ Failed to get share analytics:', error);
      return null;
    }
  }

  // Generate share image
  async generateShareImage(content: ShareableContent, template?: string): Promise<string | null> {
    try {
      // Mock implementation - would generate image using canvas or image library
      const imageData = {
        title: content.title,
        description: content.description,
        imageUrl: content.imageUrl,
        template: template || 'default',
      };

      // In a real implementation, this would generate an actual image
      return `data:image/png;base64,${Buffer.from(JSON.stringify(imageData)).toString('base64')}`;
    } catch (error: any) {
      console.error('❌ Failed to generate share image:', error);
      return null;
    }
  }

  // Private helper methods
  private async generateShareContent(content: ShareableContent, options: any): Promise<string> {
    try {
      const template = await this.getTemplateForContent(content.type);
      const settings = await this.getShareSettings(content.userId);

      let shareText = template.template
        .replace('{title}', content.title)
        .replace('{description}', content.description)
        .replace('{appName}', 'Bold Finance');

      if (options.customMessage) {
        shareText = `${options.customMessage}\n\n${shareText}`;
      }

      if (settings?.customMessage) {
        shareText = `${shareText}\n\n${settings.customMessage}`;
      }

      return shareText;
    } catch (error: any) {
      console.error('❌ Failed to generate share content:', error);
      return content.title;
    }
  }

  private async shareToPlatform(platform: string, content: string, options: any): Promise<boolean> {
    try {
      switch (platform) {
        case 'native':
          return await this.shareNative(content, options);
        case 'twitter':
          return await this.shareTwitter(content, options);
        case 'facebook':
          return await this.shareFacebook(content, options);
        case 'instagram':
          return await this.shareInstagram(content, options);
        case 'linkedin':
          return await this.shareLinkedIn(content, options);
        case 'whatsapp':
          return await this.shareWhatsApp(content, options);
        default:
          return false;
      }
    } catch (error: any) {
      console.error(`❌ Failed to share to ${platform}:`, error);
      return false;
    }
  }

  private async shareNative(content: string, options: any): Promise<boolean> {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(content);
        return true;
      }
      return false;
    } catch (error: any) {
      console.error('❌ Native sharing failed:', error);
      return false;
    }
  }

  private async shareTwitter(content: string, options: any): Promise<boolean> {
    try {
      // Mock implementation - would use Twitter API or deep linking
      const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(content)}`;
      console.log('Twitter share URL:', twitterUrl);
      return true;
    } catch (error: any) {
      console.error('❌ Twitter sharing failed:', error);
      return false;
    }
  }

  private async shareFacebook(content: string, options: any): Promise<boolean> {
    try {
      // Mock implementation - would use Facebook API or deep linking
      const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(content)}`;
      console.log('Facebook share URL:', facebookUrl);
      return true;
    } catch (error: any) {
      console.error('❌ Facebook sharing failed:', error);
      return false;
    }
  }

  private async shareInstagram(content: string, options: any): Promise<boolean> {
    try {
      // Mock implementation - would use Instagram API or deep linking
      console.log('Instagram share:', content);
      return true;
    } catch (error: any) {
      console.error('❌ Instagram sharing failed:', error);
      return false;
    }
  }

  private async shareLinkedIn(content: string, options: any): Promise<boolean> {
    try {
      // Mock implementation - would use LinkedIn API or deep linking
      const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(content)}`;
      console.log('LinkedIn share URL:', linkedinUrl);
      return true;
    } catch (error: any) {
      console.error('❌ LinkedIn sharing failed:', error);
      return false;
    }
  }

  private async shareWhatsApp(content: string, options: any): Promise<boolean> {
    try {
      // Mock implementation - would use WhatsApp API or deep linking
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(content)}`;
      console.log('WhatsApp share URL:', whatsappUrl);
      return true;
    } catch (error: any) {
      console.error('❌ WhatsApp sharing failed:', error);
      return false;
    }
  }

  private async getTemplateForContent(type: string): Promise<ShareTemplate> {
    const template = this.shareTemplates.find(t => t.category === type);
    return template || this.shareTemplates.find(t => t.isDefault)!;
  }

  private async updateShareAnalytics(userId: string, contentType: string, platforms: string[]): Promise<void> {
    try {
      // Mock implementation - would update analytics in Firestore
      console.log(`Updated share analytics for ${userId}: ${contentType} shared to ${platforms.join(', ')}`);
    } catch (error: any) {
      console.error('❌ Failed to update share analytics:', error);
    }
  }

  private initializeShareTemplates(): void {
    this.shareTemplates = [
      {
        id: 'achievement-default',
        name: 'Achievement Default',
        description: 'Default template for sharing achievements',
        template: '🏆 {title}\n\n{description}\n\nShared via {appName}',
        category: 'achievement',
        variables: ['title', 'description', 'appName'],
        isDefault: false,
      },
      {
        id: 'insight-default',
        name: 'Insight Default',
        description: 'Default template for sharing financial insights',
        template: '📊 {title}\n\n{description}\n\nShared via {appName}',
        category: 'insight',
        variables: ['title', 'description', 'appName'],
        isDefault: false,
      },
      {
        id: 'milestone-default',
        name: 'Milestone Default',
        description: 'Default template for sharing milestones',
        template: '🎯 {title}\n\n{description}\n\nShared via {appName}',
        category: 'milestone',
        variables: ['title', 'description', 'appName'],
        isDefault: false,
      },
      {
        id: 'reputation-default',
        name: 'Reputation Default',
        description: 'Default template for sharing reputation scores',
        template: '⭐ {title}\n\n{description}\n\nShared via {appName}',
        category: 'reputation',
        variables: ['title', 'description', 'appName'],
        isDefault: false,
      },
      {
        id: 'default',
        name: 'Default Template',
        description: 'Default template for all content',
        template: '{title}\n\n{description}\n\nShared via {appName}',
        category: 'general',
        variables: ['title', 'description', 'appName'],
        isDefault: true,
      },
    ];
  }

  private initializeSharePlatforms(): void {
    this.sharePlatforms = [
      {
        id: 'native',
        name: 'Native Share',
        icon: '📱',
        url: '',
        enabled: true,
        requiresAuth: false,
      },
      {
        id: 'twitter',
        name: 'Twitter',
        icon: '🐦',
        url: 'https://twitter.com',
        enabled: true,
        requiresAuth: true,
      },
      {
        id: 'facebook',
        name: 'Facebook',
        icon: '📘',
        url: 'https://facebook.com',
        enabled: true,
        requiresAuth: true,
      },
      {
        id: 'instagram',
        name: 'Instagram',
        icon: '📷',
        url: 'https://instagram.com',
        enabled: true,
        requiresAuth: true,
      },
      {
        id: 'linkedin',
        name: 'LinkedIn',
        icon: '💼',
        url: 'https://linkedin.com',
        enabled: true,
        requiresAuth: true,
      },
      {
        id: 'whatsapp',
        name: 'WhatsApp',
        icon: '💬',
        url: 'https://whatsapp.com',
        enabled: true,
        requiresAuth: false,
      },
    ];
  }
}

export const socialSharingService = new SocialSharingService();
