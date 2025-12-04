import { Chore, User } from '../types';
import { useChoreStore } from '../state/useChoreStore';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import dataSyncService from './dataSyncService';
import { NotificationService } from './notificationService';

export interface RotationStrategy {
  type: 'fairness' | 'workload' | 'preference' | 'hybrid';
  weight: number;
}

export interface AutoRotationConfig {
  enabled: boolean;
  strategies: RotationStrategy[];
  fairnessThreshold: number; // 0-1, how much to prioritize fairness
  workloadThreshold: number; // 0-1, how much to consider current workload
  preferenceWeight: number; // 0-1, how much to consider user preferences
  rotationInterval: 'daily' | 'weekly' | 'monthly';
  lastRotationDate?: Date;
}

export interface MemberWorkload {
  userId: string;
  activeChores: number;
  completedThisWeek: number;
  completedThisMonth: number;
  averageCompletionTime: number; // in hours
  reliabilityScore: number; // 0-1
  preferenceScore: number; // 0-1, based on category preferences
}

export interface RotationDecision {
  selectedUserId: string;
  reason: string;
  confidence: number; // 0-1
  alternatives: Array<{
    userId: string;
    score: number;
    reason: string;
  }>;
}

class ChoreAutoRotationService {
  private static instance: ChoreAutoRotationService;
  private rotationStates: Map<string, any> = new Map();

  static getInstance(): ChoreAutoRotationService {
    if (!ChoreAutoRotationService.instance) {
      ChoreAutoRotationService.instance = new ChoreAutoRotationService();
    }
    return ChoreAutoRotationService.instance;
  }

  /**
   * Analyze member workload for a group
   */
  async analyzeMemberWorkload(groupId: string, groupMembers: string[]): Promise<MemberWorkload[]> {
    const choreStore = useChoreStore.getState();
    const userStore = useUserStore.getState();
    const expenseStore = useExpenseStore.getState();

    const workloads: MemberWorkload[] = [];

    for (const userId of groupMembers) {
      const user = userStore.friends.find(f => f.id === userId) || userStore.currentUser;
      if (!user) continue;

      // Get user's chores
      const userChores = choreStore.getUserChores(userId);
      const activeChores = userChores.filter(c => c.status === 'pending' && c.groupId === groupId);
      
      // Calculate completion stats
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const completedThisWeek = userChores.filter(c => 
        c.status === 'completed' && 
        c.completedAt && 
        new Date(c.completedAt) >= weekAgo &&
        c.groupId === groupId
      ).length;

      const completedThisMonth = userChores.filter(c => 
        c.status === 'completed' && 
        c.completedAt && 
        new Date(c.completedAt) >= monthAgo &&
        c.groupId === groupId
      ).length;

      // Calculate average completion time
      const completedChores = userChores.filter(c => 
        c.status === 'completed' && 
        c.assignedTo === userId && 
        c.completedAt && 
        c.createdAt &&
        c.groupId === groupId
      );

      let averageCompletionTime = 24; // default 24 hours
      if (completedChores.length > 0) {
        const totalTime = completedChores.reduce((sum, chore) => {
          const created = new Date(chore.createdAt);
          const completed = new Date(chore.completedAt!);
          return sum + (completed.getTime() - created.getTime());
        }, 0);
        averageCompletionTime = totalTime / completedChores.length / (1000 * 60 * 60); // convert to hours
      }

      // Get reliability score from trust metrics
      const reliabilityScore = user.reliabilityScore || 0.5;

      // Calculate preference score based on category preferences
      const preferenceScore = this.calculatePreferenceScore(userId, activeChores);

      workloads.push({
        userId,
        activeChores: activeChores.length,
        completedThisWeek,
        completedThisMonth,
        averageCompletionTime,
        reliabilityScore,
        preferenceScore,
      });
    }

    return workloads;
  }

  /**
   * Calculate preference score based on user's category preferences
   */
  private calculatePreferenceScore(userId: string, chores: Chore[]): number {
    // This would ideally come from user preferences, but for now we'll use a simple heuristic
    // In a real implementation, this would consider user's historical preferences and ratings
    
    if (chores.length === 0) return 0.5;

    // Simple heuristic: prefer users who have completed similar chores recently
    const choreStore = useChoreStore.getState();
    const userChores = choreStore.getUserChores(userId);
    const recentCompletions = userChores.filter(c => 
      c.status === 'completed' && 
      c.completedAt && 
      new Date(c.completedAt) >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    );

    const categoryMatches = chores.filter(chore => 
      recentCompletions.some(completed => completed.category === chore.category)
    ).length;

    return Math.min(0.9, 0.3 + (categoryMatches / chores.length) * 0.6);
  }

  /**
   * Make intelligent rotation decision
   */
  async makeRotationDecision(
    groupId: string,
    groupMembers: string[],
    chore: Chore,
    config: AutoRotationConfig
  ): Promise<RotationDecision> {
    const workloads = await this.analyzeMemberWorkload(groupId, groupMembers);
    
    if (workloads.length === 0) {
      return {
        selectedUserId: groupMembers[0] || '',
        reason: 'No workload data available',
        confidence: 0.1,
        alternatives: [],
      };
    }

    // Calculate scores for each member
    const memberScores = workloads.map(workload => {
      let score = 0;
      let reasons: string[] = [];

      // Fairness score (inverse of recent completions)
      const fairnessScore = 1 - (workload.completedThisWeek / Math.max(1, workloads.reduce((sum, w) => sum + w.completedThisWeek, 0) / workloads.length));
      score += fairnessScore * config.fairnessThreshold;
      if (fairnessScore > 0.7) reasons.push('Fair rotation');

      // Workload score (inverse of current active chores)
      const maxActiveChores = Math.max(...workloads.map(w => w.activeChores));
      const workloadScore = maxActiveChores > 0 ? 1 - (workload.activeChores / maxActiveChores) : 0.5;
      score += workloadScore * config.workloadThreshold;
      if (workloadScore > 0.7) reasons.push('Low current workload');

      // Reliability score
      score += workload.reliabilityScore * 0.2;
      if (workload.reliabilityScore > 0.8) reasons.push('High reliability');

      // Preference score
      score += workload.preferenceScore * config.preferenceWeight;
      if (workload.preferenceScore > 0.7) reasons.push('Good category match');

      return {
        userId: workload.userId,
        score,
        reasons,
      };
    });

    // Sort by score (highest first)
    memberScores.sort((a, b) => b.score - a.score);

    const selected = memberScores[0];
    const alternatives = memberScores.slice(1, 4).map(m => ({
      userId: m.userId,
      score: m.score,
      reason: m.reasons.join(', '),
    }));

    return {
      selectedUserId: selected.userId,
      reason: selected.reasons.join(', '),
      confidence: Math.min(0.95, selected.score),
      alternatives,
    };
  }

  /**
   * Auto-rotate chores for a group
   */
  async autoRotateGroupChores(groupId: string, config: AutoRotationConfig): Promise<void> {
    if (!config.enabled) return;

    const choreStore = useChoreStore.getState();
    const groupChores = choreStore.getGroupChores(groupId);
    
    // Get group members (this would ideally come from a group service)
    const userStore = useUserStore.getState();
    const groupMembers = userStore.friends.map(f => f.id); // Simplified for now

    if (groupMembers.length === 0) return;

    const rotationPromises = groupChores.map(async (chore) => {
      // Check if chore should be rotated
      if (!this.shouldRotateChore(chore, config)) return;

      try {
        // Make rotation decision
        const decision = await this.makeRotationDecision(groupId, groupMembers, chore, config);
        
        if (decision.selectedUserId && decision.confidence > 0.3) {
          // Update chore assignment
          await choreStore.updateChore(chore.id, {
            assignedTo: decision.selectedUserId,
            lastRotatedAt: new Date(),
            rotationReason: decision.reason,
          });

          // Send notification to new assignee
          await NotificationService.sendChoreAssignmentNotification(
            decision.selectedUserId,
            chore.title,
            chore.category,
            decision.reason
          );

          console.log(`🔄 Auto-rotated chore "${chore.title}" to ${decision.selectedUserId}: ${decision.reason}`);
        }
      } catch (error) {
        console.error(`❌ Failed to auto-rotate chore ${chore.id}:`, error);
      }
    });

    await Promise.all(rotationPromises);
  }

  /**
   * Check if a chore should be rotated based on config
   */
  private shouldRotateChore(chore: Chore, config: AutoRotationConfig): boolean {
    if (!chore.isRecurring || !chore.lastRotatedAt) return false;

    const now = new Date();
    const timeSinceLastRotation = now.getTime() - new Date(chore.lastRotatedAt).getTime();
    
    const intervalMs = config.rotationInterval === 'daily' ? 24 * 60 * 60 * 1000 :
                     config.rotationInterval === 'weekly' ? 7 * 24 * 60 * 60 * 1000 :
                     30 * 24 * 60 * 60 * 1000; // monthly

    return timeSinceLastRotation >= intervalMs;
  }

  /**
   * Get default rotation config for a group
   */
  getDefaultConfig(): AutoRotationConfig {
    return {
      enabled: true,
      strategies: [
        { type: 'fairness', weight: 0.4 },
        { type: 'workload', weight: 0.3 },
        { type: 'preference', weight: 0.2 },
        { type: 'hybrid', weight: 0.1 },
      ],
      fairnessThreshold: 0.4,
      workloadThreshold: 0.3,
      preferenceWeight: 0.2,
      rotationInterval: 'weekly',
    };
  }

  /**
   * Update rotation config for a group
   */
  async updateGroupRotationConfig(groupId: string, config: Partial<AutoRotationConfig>): Promise<void> {
    // This would typically save to Firebase
    // For now, we'll store in memory
    this.rotationStates.set(groupId, {
      ...this.getDefaultConfig(),
      ...config,
      lastRotationDate: new Date(),
    });
  }

  /**
   * Get rotation config for a group
   */
  getGroupRotationConfig(groupId: string): AutoRotationConfig {
    return this.rotationStates.get(groupId) || this.getDefaultConfig();
  }

  /**
   * Run auto-rotation for all groups
   */
  async runAutoRotationForAllGroups(): Promise<void> {
    const userStore = useUserStore.getState();
    const groups = userStore.friends; // Simplified - would get from group service

    const rotationPromises = groups.map(async (group) => {
      const config = this.getGroupRotationConfig(group.id);
      if (config.enabled) {
        await this.autoRotateGroupChores(group.id, config);
      }
    });

    await Promise.all(rotationPromises);
  }
}

export default ChoreAutoRotationService.getInstance();
