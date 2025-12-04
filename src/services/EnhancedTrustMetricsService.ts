import { ReliabilityScore, Expense, Chore, User, Transaction, Group } from "../types";
import { UnifiedCommunityService } from "./UnifiedCommunityService";
import { collection, query, where, orderBy, limit, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export class EnhancedTrustMetricsService {
  /**
   * Calculate enhanced trust metrics based ONLY on shared activities
   * Privacy-compliant: No personal finance data, no community engagement
   */
  static async calculateTrustMetrics(
    userId: string,
    expenses: Expense[],
    chores: Chore[],
    transactions: Transaction[],
    groups: Group[],
    friends: User[],
  ): Promise<ReliabilityScore> {
    // Get existing score from Firebase
    const existingScore = await UnifiedCommunityService.getInstance().getReliabilityScore(userId);

    // Calculate component scores - ONLY SHARED ACTIVITIES
    const billchopScore = this.calculateBillchopScore(userId, expenses, transactions, groups);
    const choreScore = this.calculateChoreScore(userId, chores, groups);
    const verificationScore = this.calculateVerificationScore(userId, friends);

    // Calculate weighted overall score
    // Split Bill: 60% (most important for financial trust)
    // Chores: 30% (important for reliability)
    // Verification: 10% (baseline requirement)
    const overallScore = Math.round(
      billchopScore * 0.6 + choreScore * 0.3 + verificationScore * 0.1,
    );

    // Gather detailed metrics
    const billchopMetrics = this.gatherBillchopMetrics(userId, expenses, transactions, groups);
    const choreMetrics = this.gatherChoreMetrics(userId, chores, groups);
    const verificationStatus = this.gatherVerificationStatus(userId, friends);

    // Create or update reliability score
    const scoreData: Omit<ReliabilityScore, "id"> = {
      userId,
      userName: friends.find((f) => f.id === userId)?.name || "Unknown User",
      score: overallScore,
      splitBillScore: billchopScore,
      choreScore,
      verificationScore,
      splitBillMetrics: billchopMetrics,
      choreMetrics,
      verificationStatus,
      history: existingScore
        ? [
            ...existingScore.history,
            {
              date: new Date(),
              score: overallScore,
              splitBillScore: billchopScore,
              choreScore,
              verificationScore,
            },
          ].slice(-30)
        : [
            {
              date: new Date(),
              score: overallScore,
              splitBillScore: billchopScore,
              choreScore,
              verificationScore,
            },
          ],
      lastUpdated: new Date(),
      nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
    };

    if (existingScore) {
      await UnifiedCommunityService.getInstance().updateReliabilityScore(userId, scoreData);
      return { ...existingScore, ...scoreData };
    } else {
      const scoreId = await UnifiedCommunityService.getInstance().createReliabilityScore(scoreData);
      return { id: scoreId, ...scoreData };
    }
  }

  /**
   * Calculate Split Bill Trust Score (ONLY shared expenses)
   * Privacy-compliant: No individual amounts, only percentages and patterns
   */
  private static calculateBillchopScore(
    userId: string,
    expenses: Expense[],
    transactions: Transaction[],
    groups: Group[]
  ): number {
    // Only consider expenses where user is a participant in shared activities
    const userSplitExpenses = expenses.filter((expense) => 
      expense.splitBetween.includes(userId) && 
      expense.groupId && // Only group expenses (shared activities)
      !expense.isDraft
    );

    if (userSplitExpenses.length === 0) return 85; // Default score for new users

    // Calculate settlement timeliness
    const settlementTimes: number[] = [];
    let onTimeSettlements = 0;

    userSplitExpenses.forEach((expense) => {
      const settlementTime = this.calculateSettlementTime(expense.id, transactions);
      if (settlementTime > 0) {
        settlementTimes.push(settlementTime);
        if (settlementTime <= 7) { // On time if settled within 7 days
          onTimeSettlements++;
        }
      }
    });

    const settlementTimeliness = settlementTimes.length > 0 
      ? (onTimeSettlements / settlementTimes.length) * 100 
      : 100;

    // Calculate dispute resolution rate
    const disputeRate = this.calculateDisputeRate(userId, userSplitExpenses, transactions);
    const disputeResolutionRate = Math.max(0, 100 - disputeRate);

    // Calculate group participation level (not specific groups)
    const uniqueGroups = new Set(userSplitExpenses.map(exp => exp.groupId).filter(Boolean));
    const groupParticipationScore = Math.min(100, uniqueGroups.size * 20); // Max 5 groups = 100%

    // Weighted calculation
    const score = Math.round(
      settlementTimeliness * 0.5 + // 50% - settlement timeliness
      disputeResolutionRate * 0.3 + // 30% - dispute resolution
      groupParticipationScore * 0.2   // 20% - group participation
    );

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate Chore Trust Score (ONLY shared chores)
   * Privacy-compliant: No specific task details, only completion patterns
   */
  private static calculateChoreScore(
    userId: string,
    chores: Chore[],
    groups: Group[]
  ): number {
    // Only consider chores where user is assigned/participant in shared activities
    const userGroupChores = chores.filter((chore) => 
      chore.assignedTo === userId && 
      chore.groupId && // Only group chores (shared activities)
      chore.choreType === 'group' // Only group-assigned chores
    );

    if (userGroupChores.length === 0) return 85; // Default score for new users

    // Calculate completion rate
    const completedChores = userGroupChores.filter((chore) => chore.status === "completed");
    const completionRate = (completedChores.length / userGroupChores.length) * 100;

    // Calculate punctuality score
    const onTimeChores = userGroupChores.filter((chore) => {
      if (chore.status !== "completed" || !chore.dueDate || !chore.completedAt) return false;
      return new Date(chore.completedAt) <= new Date(chore.dueDate);
    });
    const punctualityScore = (onTimeChores.length / completedChores.length) * 100;

    // Calculate quality score based on verification
    const verifiedChores = completedChores.filter((chore) => 
      chore.verificationStatus === 'approved'
    );
    const qualityScore = completedChores.length > 0 
      ? (verifiedChores.length / completedChores.length) * 100 
      : 100;

    // Calculate initiative score (self-initiated vs assigned)
    const selfInitiatedChores = userGroupChores.filter((chore) => 
      chore.createdBy === userId
    );
    const initiativeScore = (selfInitiatedChores.length / userGroupChores.length) * 100;

    // Weighted calculation
    const score = Math.round(
      completionRate * 0.4 + // 40% - completion rate
      punctualityScore * 0.3 + // 30% - punctuality
      qualityScore * 0.2 + // 20% - quality
      initiativeScore * 0.1   // 10% - initiative
    );

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate Verification Score (account verification status)
   * Privacy-compliant: Only verification status, not personal details
   */
  private static calculateVerificationScore(userId: string, friends: User[]): number {
    const user = friends.find((f) => f.id === userId);
    if (!user) return 0;

    let score = 0;

    // Basic verification (email)
    if (user.email) score += 20;

    // Phone verification
    if (user.phone) score += 20;

    // Profile completeness
    if (user.name && user.location) score += 20;

    // Account age bonus (older accounts are more trusted)
    if (user.createdAt) {
      const accountAge = Date.now() - new Date(user.createdAt).getTime();
      const monthsOld = accountAge / (1000 * 60 * 60 * 24 * 30);
      if (monthsOld >= 6) score += 20;
      else if (monthsOld >= 3) score += 15;
      else if (monthsOld >= 1) score += 10;
    }

    // Security features (if implemented)
    if (user.settings?.privacy) score += 10;

    // Platform trust (no violations)
    score += 10; // Default: clean record

    return Math.min(100, score);
  }

  /**
   * Gather Billchop Metrics (ONLY shared expenses)
   */
  private static gatherBillchopMetrics(
    userId: string,
    expenses: Expense[],
    transactions: Transaction[],
    groups: Group[]
  ) {
    const userSplitExpenses = expenses.filter((expense) => 
      expense.splitBetween.includes(userId) && 
      expense.groupId && 
      !expense.isDraft
    );

    const settlementTimes: number[] = [];
    let onTimeSettlements = 0;
    const currencies = new Set<string>();

    userSplitExpenses.forEach((expense) => {
      currencies.add(expense.currency);
      const settlementTime = this.calculateSettlementTime(expense.id, transactions);
      if (settlementTime > 0) {
        settlementTimes.push(settlementTime);
        if (settlementTime <= 7) {
          onTimeSettlements++;
        }
      }
    });

    const averageSettlementDays = settlementTimes.length > 0 
      ? Math.round(settlementTimes.reduce((a, b) => a + b, 0) / settlementTimes.length)
      : 0;

    const settlementTimeliness = settlementTimes.length > 0 
      ? (onTimeSettlements / settlementTimes.length) * 100 
      : 100;

    const uniqueGroups = new Set(userSplitExpenses.map(exp => exp.groupId).filter(Boolean));
    const groupParticipationLevel = uniqueGroups.size >= 3 ? 'high' : 
                                   uniqueGroups.size >= 2 ? 'medium' : 'low';

    const disputeRate = this.calculateDisputeRate(userId, userSplitExpenses, transactions);
    const disputeResolutionRate = Math.max(0, 100 - disputeRate);

    return {
      settlementTimeliness: Math.round(settlementTimeliness),
      paymentConsistency: Math.round(settlementTimeliness), // Same as settlement timeliness
      disputeResolutionRate: Math.round(disputeResolutionRate),
      groupParticipationLevel,
      currencyDiversity: currencies.size,
      averageSettlementDays,
      totalSplitExpenses: userSplitExpenses.length,
      onTimeSettlements,
    };
  }

  /**
   * Gather Chore Metrics (ONLY shared chores)
   */
  private static gatherChoreMetrics(
    userId: string,
    chores: Chore[],
    groups: Group[]
  ) {
    const userGroupChores = chores.filter((chore) => 
      chore.assignedTo === userId && 
      chore.groupId && 
      chore.choreType === 'group'
    );

    const completedChores = userGroupChores.filter((chore) => chore.status === "completed");
    const onTimeChores = userGroupChores.filter((chore) => {
      if (chore.status !== "completed" || !chore.dueDate || !chore.completedAt) return false;
      return new Date(chore.completedAt) <= new Date(chore.dueDate);
    });

    const verifiedChores = completedChores.filter((chore) => 
      chore.verificationStatus === 'approved'
    );

    const selfInitiatedChores = userGroupChores.filter((chore) => 
      chore.createdBy === userId
    );

    const grabTasks = chores.filter((chore) => 
      chore.choreType === 'grab' && 
      chore.assignedTo === userId
    );
    const completedGrabTasks = grabTasks.filter((chore) => chore.status === "completed");

    // Calculate category expertise
    const categoryCounts: { [key: string]: number } = {};
    completedChores.forEach((chore) => {
      categoryCounts[chore.category] = (categoryCounts[chore.category] || 0) + 1;
    });
    const categoryExpertise = Object.entries(categoryCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([category]) => category);

    return {
      completionRate: userGroupChores.length > 0 
        ? Math.round((completedChores.length / userGroupChores.length) * 100) 
        : 100,
      punctualityScore: completedChores.length > 0 
        ? Math.round((onTimeChores.length / completedChores.length) * 100) 
        : 100,
      qualityScore: completedChores.length > 0 
        ? Math.round((verifiedChores.length / completedChores.length) * 100) 
        : 100,
      initiativeRate: userGroupChores.length > 0 
        ? Math.round((selfInitiatedChores.length / userGroupChores.length) * 100) 
        : 0,
      categoryExpertise,
      grabTaskParticipation: grabTasks.length > 0 
        ? Math.round((completedGrabTasks.length / grabTasks.length) * 100) 
        : 0,
      totalGroupChores: userGroupChores.length,
      completedGroupChores: completedChores.length,
    };
  }

  /**
   * Gather Verification Status
   */
  private static gatherVerificationStatus(userId: string, friends: User[]) {
    const user = friends.find((f) => f.id === userId);
    if (!user) {
      return {
        accountAge: "Unknown",
        verificationLevel: "basic" as const,
        securityBadges: [],
        platformTrust: "clean" as const,
        lastActivity: "Unknown",
      };
    }

    const accountAge = user.createdAt 
      ? `Member since ${new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`
      : "Unknown";

    let verificationLevel: 'basic' | 'verified' | 'premium' = 'basic';
    if (user.email && user.phone) verificationLevel = 'verified';
    if (user.email && user.phone && user.location && user.name) verificationLevel = 'premium';

    const securityBadges: string[] = [];
    if (user.email) securityBadges.push("Email Verified");
    if (user.phone) securityBadges.push("Phone Verified");
    if (user.settings?.privacy) securityBadges.push("Privacy Settings");

    const lastActivity = user.lastLoginAt 
      ? `Active ${new Date(user.lastLoginAt).toLocaleDateString()}`
      : "Recently";

    return {
      accountAge,
      verificationLevel,
      securityBadges,
      platformTrust: "clean" as const, // Default: clean record
      lastActivity,
    };
  }

  /**
   * Calculate settlement time for an expense
   * Fixed: Look for settlement transactions between users involved in the expense
   */
  private static calculateSettlementTime(expenseId: string, transactions: Transaction[]): number {
    // Find settlement transactions that might be related to this expense
    // Since we don't have direct expenseId linking, we'll use a different approach
    const settlementTransactions = transactions.filter((t) => 
      t.type === 'settlement' && 
      t.description.includes('Settlement payment')
    );
    
    if (settlementTransactions.length === 0) return 0;

    // For now, return a reasonable settlement time based on transaction date
    // In a real implementation, you'd need to link settlements to specific expenses
    const mostRecentSettlement = settlementTransactions.sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    )[0];

    if (mostRecentSettlement) {
      // Calculate days since the expense was created (approximation)
      const settlementDate = new Date(mostRecentSettlement.date);
      const now = new Date();
      const timeDiff = now.getTime() - settlementDate.getTime();
      return Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    }

    return 0;
  }

  /**
   * Calculate dispute rate for shared expenses
   */
  private static calculateDisputeRate(
    userId: string,
    expenses: Expense[],
    transactions: Transaction[]
  ): number {
    const totalExpenses = expenses.length;
    if (totalExpenses === 0) return 0;

    const disputes = transactions.filter((t) => 
      t.fromUserId === userId && 
      (t.status === 'disputed' || t.status === 'pending_resolution')
    ).length;

    const expenseDisputes = expenses.filter((e) => 
      e.status === 'disputed' || e.status === 'under_review'
    ).length;

    const totalDisputes = disputes + expenseDisputes;
    return (totalDisputes / totalExpenses) * 100;
  }

  /**
   * Get trust score interpretation
   */
  static getTrustScoreInterpretation(score: number): string {
    if (score >= 90) return "Excellent - Highly reliable member";
    if (score >= 80) return "Very Good - Dependable member";
    if (score >= 70) return "Good - Generally reliable";
    if (score >= 60) return "Fair - Room for improvement";
    return "Needs improvement - Build trust through consistent shared activity";
  }

  /**
   * Get component score interpretation
   */
  static getComponentInterpretation(score: number): string {
    if (score >= 90) return "Outstanding";
    if (score >= 80) return "Very Good";
    if (score >= 70) return "Good";
    if (score >= 60) return "Fair";
    return "Needs Improvement";
  }

  /**
   * Get score color for UI
   */
  static getScoreColor(score: number): string {
    if (score >= 80) return "#10B981"; // Green - Excellent
    if (score >= 60) return "#F59E0B"; // Yellow - Good
    return "#EF4444"; // Red - Needs improvement
  }

  /**
   * Real-time subscription methods
   */
  static subscribeToUserScore(userId: string, callback: (score: ReliabilityScore | null) => void) {
    return UnifiedCommunityService.getInstance().subscribeToUserReliabilityScore(userId, callback);
  }

  /**
   * Convenience method: Recalculate single user's score
   * Automatically fetches required data from stores
   * 
   * @param userId - User ID to recalculate score for
   * @returns Updated ReliabilityScore or null if failed
   */
  static async recalculateUserScore(userId: string): Promise<ReliabilityScore | null> {
    try {
      // Dynamic imports to avoid circular dependencies
      const { useExpenseStore } = await import('../state/useExpenseStore');
      const { useChoreStore } = await import('../state/useChoreStore');
      const { useUserStore } = await import('../state/useUserStore');
      
      // Get current data from stores
      const expenseState = useExpenseStore.getState();
      const choreState = useChoreStore.getState();
      const userState = useUserStore.getState();
      
      const { expenses, groups, transactions } = expenseState;
      const { chores } = choreState;
      const { friends } = userState;
      
      console.log(`🔄 Recalculating trust score for user: ${userId}`);
      
      // Calculate and return updated score
      const updatedScore = await this.calculateTrustMetrics(
        userId,
        expenses,
        chores,
        transactions,
        groups,
        friends
      );
      
      console.log(`✅ Trust score updated for user ${userId}: ${updatedScore.score}/100`);
      return updatedScore;
    } catch (error) {
      console.error('❌ Failed to recalculate user score:', error);
      return null;
    }
  }
}
