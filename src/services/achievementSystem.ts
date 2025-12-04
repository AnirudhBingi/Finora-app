import { ReliabilityScore } from '../types';
import { BadgeType } from '../components/TrustBadge';
import { NotificationService } from './notificationService';
import { UnifiedCommunityService } from './UnifiedCommunityService';

export interface Achievement {
  id: string;
  badgeType: BadgeType;
  title: string;
  description: string;
  unlockedAt: Date;
  userId: string;
}

export interface AchievementRequirement {
  badgeType: BadgeType;
  check: (score: ReliabilityScore, userData: any) => boolean;
  title: string;
  description: string;
  celebrationMessage: string;
}

export class AchievementSystem {
  private static instance: AchievementSystem;

  private constructor() {}

  static getInstance(): AchievementSystem {
    if (!AchievementSystem.instance) {
      AchievementSystem.instance = new AchievementSystem();
    }
    return AchievementSystem.instance;
  }

  // Define all achievement requirements
  private requirements: AchievementRequirement[] = [
    // Verification Achievements
    {
      badgeType: 'phone-verified',
      check: (score) => score.verificationStatus.phoneVerified || false,
      title: 'Phone Verified',
      description: 'Verified your phone number',
      celebrationMessage: '📱 Phone verified! Your profile is more trustworthy now.',
    },
    {
      badgeType: 'email-verified',
      check: (score) => score.verificationStatus.emailVerified || false,
      title: 'Email Verified',
      description: 'Verified your email address',
      celebrationMessage: '✉️ Email verified! You\'re building trust.',
    },
    {
      badgeType: 'id-verified',
      check: (score) => score.verificationStatus.idVerified || false,
      title: 'ID Verified',
      description: 'Completed ID verification',
      celebrationMessage: '🆔 ID verified! You\'re a fully verified member.',
    },

    // Score-Based Achievements
    {
      badgeType: 'super-reliable',
      check: (score) => score.score >= 90,
      title: 'Super Reliable',
      description: 'Reached 90+ reliability score',
      celebrationMessage: '⭐ Super Reliable! You\'re in the top tier of trusted members.',
    },
    {
      badgeType: 'elite',
      check: (score) => score.score >= 95,
      title: 'Elite Member',
      description: 'Reached 95+ reliability score',
      celebrationMessage: '💫 Elite Member! You\'re among the most trusted in the community.',
    },

    // Activity-Based Achievements
    {
      badgeType: 'payment-pro',
      check: (score) => score.splitBillScore >= 95,
      title: 'Payment Pro',
      description: 'Achieved 95+ split bill score',
      celebrationMessage: '💎 Payment Pro! Your payment reliability is outstanding.',
    },
    {
      badgeType: 'chore-master',
      check: (score) => score.choreScore >= 95,
      title: 'Chore Master',
      description: 'Achieved 95+ chore score',
      celebrationMessage: '🏆 Chore Master! You\'re a reliability champion.',
    },
    {
      badgeType: 'community-hero',
      check: (score) => 
        score.splitBillMetrics.totalSplitExpenses >= 50 && 
        score.choreMetrics.totalGroupChores >= 50,
      title: 'Community Hero',
      description: 'Completed 50+ splits and 50+ chores',
      celebrationMessage: '🌟 Community Hero! Your contributions make a difference.',
    },

    // Special Achievements
    {
      badgeType: 'trusted-seller',
      check: (score, userData) => 
        score.score >= 85 && 
        (userData?.marketplaceSales || 0) >= 10,
      title: 'Trusted Seller',
      description: 'Made 10+ sales with 85+ reliability',
      celebrationMessage: '🛡️ Trusted Seller! Your marketplace reputation is stellar.',
    },

    // Time-Based (would need additional data)
    {
      badgeType: 'veteran',
      check: (score, userData) => {
        if (!userData?.createdAt) return false;
        const accountAge = Date.now() - new Date(userData.createdAt).getTime();
        const yearInMs = 365 * 24 * 60 * 60 * 1000;
        return accountAge >= yearInMs;
      },
      title: 'Veteran',
      description: 'Been a member for 1+ year',
      celebrationMessage: '🎖️ Veteran Member! Thank you for being with us for over a year.',
    },
  ];

  /**
   * Check if user earned any new achievements
   * @returns Array of newly unlocked achievements
   */
  async checkNewAchievements(
    userId: string,
    reliabilityScore: ReliabilityScore,
    userData: any,
    previousAchievements: Achievement[]
  ): Promise<Achievement[]> {
    const newAchievements: Achievement[] = [];
    const now = new Date();

    for (const requirement of this.requirements) {
      // Check if already unlocked
      const alreadyUnlocked = previousAchievements.some(
        a => a.badgeType === requirement.badgeType
      );

      if (!alreadyUnlocked && requirement.check(reliabilityScore, userData)) {
        // New achievement unlocked!
        const achievement: Achievement = {
          id: `${userId}_${requirement.badgeType}_${now.getTime()}`,
          badgeType: requirement.badgeType,
          title: requirement.title,
          description: requirement.description,
          unlockedAt: now,
          userId,
        };

        newAchievements.push(achievement);

        // Save to Firebase
        try {
          await UnifiedCommunityService.getInstance().unlockAchievement({
            userId,
            badgeType: requirement.badgeType,
            title: requirement.title,
            description: requirement.description,
          });
        } catch (error) {
          console.error('Failed to save achievement to Firebase:', error);
        }

        // Send celebration notification
        await this.celebrateAchievement(achievement, requirement.celebrationMessage);
      }
    }

    return newAchievements;
  }

  /**
   * Celebrate achievement unlock
   */
  private async celebrateAchievement(achievement: Achievement, message: string) {
    try {
      // Send local notification
      await NotificationService.scheduleLocalNotification({
        title: `🎉 Achievement Unlocked!`,
        body: message,
        data: {
          type: 'achievement',
          achievementId: achievement.id,
          badgeType: achievement.badgeType,
        },
      });

      // TODO: Could add confetti animation, sound effect, etc.
    } catch (error) {
      console.error('Error celebrating achievement:', error);
    }
  }

  /**
   * Get all available achievements with unlock status
   */
  getAchievementProgress(
    reliabilityScore: ReliabilityScore,
    userData: any,
    unlockedAchievements: Achievement[]
  ): Array<{
    requirement: AchievementRequirement;
    unlocked: boolean;
    unlockedAt?: Date;
    progress: number;
  }> {
    return this.requirements.map(requirement => {
      const unlocked = unlockedAchievements.find(
        a => a.badgeType === requirement.badgeType
      );

      // Calculate progress (0-100)
      let progress = 0;
      if (unlocked) {
        progress = 100;
      } else {
        // Estimate progress based on requirements
        if (requirement.badgeType.includes('verified')) {
          progress = 0; // Binary - either done or not
        } else if (requirement.badgeType === 'super-reliable') {
          progress = Math.min(100, (reliabilityScore.score / 90) * 100);
        } else if (requirement.badgeType === 'elite') {
          progress = Math.min(100, (reliabilityScore.score / 95) * 100);
        } else if (requirement.badgeType === 'payment-pro') {
          progress = Math.min(100, (reliabilityScore.splitBillScore / 95) * 100);
        } else if (requirement.badgeType === 'chore-master') {
          progress = Math.min(100, (reliabilityScore.choreScore / 95) * 100);
        } else if (requirement.badgeType === 'community-hero') {
          const total = reliabilityScore.splitBillMetrics.totalSplitExpenses + 
                       reliabilityScore.choreMetrics.totalGroupChores;
          progress = Math.min(100, (total / 100) * 100);
        }
      }

      return {
        requirement,
        unlocked: !!unlocked,
        unlockedAt: unlocked?.unlockedAt,
        progress: Math.round(progress),
      };
    });
  }

  /**
   * Get next achievement to unlock
   */
  getNextAchievement(
    reliabilityScore: ReliabilityScore,
    userData: any,
    unlockedAchievements: Achievement[]
  ): {
    requirement: AchievementRequirement;
    progress: number;
    pointsNeeded?: number;
  } | null {
    const allProgress = this.getAchievementProgress(reliabilityScore, userData, unlockedAchievements);
    const locked = allProgress.filter(p => !p.unlocked && p.progress > 0);
    
    if (locked.length === 0) {
      // All achievements unlocked or none in progress
      return null;
    }

    // Sort by highest progress
    locked.sort((a, b) => b.progress - a.progress);
    
    const next = locked[0];
    let pointsNeeded;
    
    // Calculate points needed for score-based achievements
    if (next.requirement.badgeType === 'super-reliable') {
      pointsNeeded = 90 - reliabilityScore.score;
    } else if (next.requirement.badgeType === 'elite') {
      pointsNeeded = 95 - reliabilityScore.score;
    } else if (next.requirement.badgeType === 'payment-pro') {
      pointsNeeded = 95 - reliabilityScore.splitBillScore;
    } else if (next.requirement.badgeType === 'chore-master') {
      pointsNeeded = 95 - reliabilityScore.choreScore;
    }

    return {
      requirement: next.requirement,
      progress: next.progress,
      pointsNeeded: pointsNeeded && pointsNeeded > 0 ? pointsNeeded : undefined,
    };
  }
}

export const achievementSystem = AchievementSystem.getInstance();

