import { DependencyScore, Expense, Chore, User, Transaction } from '../types';

export class DependencyScoreService {
  
  /**
   * Calculate comprehensive dependency score for a user
   */
  static calculateDependencyScore(
    userId: string,
    expenses: Expense[],
    chores: Chore[],
    transactions: Transaction[],
    friends: User[]
  ): DependencyScore {
    
    // Calculate individual components
    const expenseDependency = this.calculateExpenseDependency(userId, expenses, friends);
    const choreDependency = this.calculateChoreDependency(userId, chores, friends);
    const settlementDependency = this.calculateSettlementDependency(userId, transactions, friends);
    const responseDependency = this.calculateResponseDependency(userId, expenses, chores);
    
    // Weighted average for final dependency score
    const dependencyScore = (
      (expenseDependency * 0.4) +
      (choreDependency * 0.3) +
      (settlementDependency * 0.2) +
      (responseDependency * 0.1)
    );
    
    // Calculate reliability score (inverse of dependency)
    const reliabilityScore = Math.max(0, 1 - dependencyScore);
    
    // Calculate activity score
    const activityScore = this.calculateActivityScore(userId, expenses, chores);
    
    // Calculate response score
    const responseScore = this.calculateResponseScore(userId, expenses, chores);
    
    // Gather metrics
    const metrics = this.gatherMetrics(userId, expenses, chores, transactions, friends);
    
    // Context-specific scores
    const contextScores = this.calculateContextScores(userId, expenses, chores, friends);
    
    return {
      id: `score_${userId}`,
      userId,
      userName: friends.find(f => f.id === userId)?.name || 'Unknown User',
      dependencyScore: Math.min(1, Math.max(0, dependencyScore)),
      reliabilityScore: Math.min(1, Math.max(0, reliabilityScore)),
      activityScore: Math.min(1, Math.max(0, activityScore)),
      responseScore: Math.min(1, Math.max(0, responseScore)),
      metrics,
      contextScores,
      history: [], // Will be populated by tracking service
      lastUpdated: new Date(),
      nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours from now
    };
  }
  
  /**
   * Calculate expense dependency based on who pays vs who owes
   */
  private static calculateExpenseDependency(
    userId: string,
    expenses: Expense[],
    friends: User[]
  ): number {
    const userExpenses = expenses.filter(e => 
      e.paidBy === userId || e.splitBetween.includes(userId)
    );
    
    if (userExpenses.length === 0) return 0.5; // Neutral if no expenses
    
    let totalPaid = 0;
    let totalOwed = 0;
    let totalInvolved = 0;
    
    userExpenses.forEach(expense => {
      if (expense.paidBy === userId) {
        // User paid for this expense
        const userShare = this.calculateUserShare(userId, expense);
        totalPaid += userShare;
        totalInvolved += expense.amount;
      } else if (expense.splitBetween.includes(userId)) {
        // User owes for this expense
        const userShare = this.calculateUserShare(userId, expense);
        totalOwed += userShare;
        totalInvolved += userShare;
      }
    });
    
    if (totalInvolved === 0) return 0.5;
    
    // Higher dependency if user owes more than they pay
    const dependencyRatio = totalOwed / totalInvolved;
    return Math.min(1, Math.max(0, dependencyRatio));
  }
  
  /**
   * Calculate chore dependency based on who does chores vs who gets chores done
   */
  private static calculateChoreDependency(
    userId: string,
    chores: Chore[],
    friends: User[]
  ): number {
    const userChores = chores.filter(c => 
      c.assignedTo === userId || c.completedBy === userId
    );
    
    if (userChores.length === 0) return 0.5; // Neutral if no chores
    
    let totalAssigned = 0;
    let totalCompleted = 0;
    let totalPoints = 0;
    
    userChores.forEach(chore => {
      if (chore.assignedTo === userId) {
        totalAssigned += chore.points;
        if (chore.status === 'completed' && chore.completedBy === userId) {
          totalCompleted += chore.points;
        }
      } else if (chore.completedBy === userId) {
        totalCompleted += chore.points;
      }
    });
    
    if (totalAssigned === 0) return 0.5;
    
    // Higher dependency if user has more assigned chores than completed
    const completionRatio = totalCompleted / totalAssigned;
    return Math.min(1, Math.max(0, 1 - completionRatio));
  }
  
  /**
   * Calculate settlement dependency based on who owes vs who is owed
   */
  private static calculateSettlementDependency(
    userId: string,
    transactions: Transaction[],
    friends: User[]
  ): number {
    const userTransactions = transactions.filter(t => 
      t.fromUserId === userId || t.toUserId === userId
    );
    
    if (userTransactions.length === 0) return 0.5;
    
    let totalOwed = 0;
    let totalOwedTo = 0;
    
    userTransactions.forEach(transaction => {
      if (transaction.fromUserId === userId) {
        // User owes money
        totalOwed += transaction.amount;
      } else if (transaction.toUserId === userId) {
        // User is owed money
        totalOwedTo += transaction.amount;
      }
    });
    
    const totalInvolved = totalOwed + totalOwedTo;
    if (totalInvolved === 0) return 0.5;
    
    // Higher dependency if user owes more than they are owed
    const dependencyRatio = totalOwed / totalInvolved;
    return Math.min(1, Math.max(0, dependencyRatio));
  }
  
  /**
   * Calculate response dependency based on response times
   */
  private static calculateResponseDependency(
    userId: string,
    expenses: Expense[],
    chores: Chore[]
  ): number {
    // This would need to be enhanced with actual response time tracking
    // For now, we'll use a simplified calculation based on activity patterns
    
    const userExpenses = expenses.filter(e => 
      e.paidBy === userId || e.splitBetween.includes(userId)
    );
    
    const userChores = chores.filter(c => 
      c.assignedTo === userId || c.completedBy === userId
    );
    
    const totalActivities = userExpenses.length + userChores.length;
    if (totalActivities === 0) return 0.5;
    
    // Simplified: if user has more expenses than chores, they might be more dependent
    const expenseRatio = userExpenses.length / totalActivities;
    return Math.min(1, Math.max(0, expenseRatio));
  }
  
  /**
   * Calculate activity score based on engagement
   */
  private static calculateActivityScore(
    userId: string,
    expenses: Expense[],
    chores: Chore[]
  ): number {
    const userExpenses = expenses.filter(e => 
      e.paidBy === userId || e.splitBetween.includes(userId)
    );
    
    const userChores = chores.filter(c => 
      c.assignedTo === userId || c.completedBy === userId
    );
    
    const totalActivities = userExpenses.length + userChores.length;
    
    // Normalize to 0-1 scale (assuming 50+ activities is very active)
    return Math.min(1, totalActivities / 50);
  }
  
  /**
   * Calculate response score based on completion rates
   */
  private static calculateResponseScore(
    userId: string,
    expenses: Expense[],
    chores: Chore[]
  ): number {
    const userChores = chores.filter(c => c.assignedTo === userId);
    
    if (userChores.length === 0) return 0.5;
    
    const completedChores = userChores.filter(c => c.status === 'completed');
    const completionRate = completedChores.length / userChores.length;
    
    return Math.min(1, Math.max(0, completionRate));
  }
  
  /**
   * Gather comprehensive metrics for the user
   */
  private static gatherMetrics(
    userId: string,
    expenses: Expense[],
    chores: Chore[],
    transactions: Transaction[],
    friends: User[]
  ) {
    const userExpenses = expenses.filter(e => 
      e.paidBy === userId || e.splitBetween.includes(userId)
    );
    
    const userChores = chores.filter(c => 
      c.assignedTo === userId || c.completedBy === userId
    );
    
    const completedChores = userChores.filter(c => c.status === 'completed');
    const pendingChores = userChores.filter(c => c.status === 'pending' || c.status === 'in_progress');
    
    const userTransactions = transactions.filter(t => 
      t.fromUserId === userId || t.toUserId === userId
    );
    
    // Calculate average response time (simplified)
    const averageResponseTime = this.calculateAverageResponseTime(userId, expenses, chores);
    
    // Calculate completion rate
    const completionRate = userChores.length > 0 ? completedChores.length / userChores.length : 0;
    
    // Calculate settlement rate
    const completedTransactions = userTransactions.filter(t => t.status === 'completed');
    const settlementRate = userTransactions.length > 0 ? completedTransactions.length / userTransactions.length : 0;
    
    // Calculate group participation
    const uniqueGroups = new Set([
      ...userExpenses.map(e => e.groupId).filter(Boolean),
      ...userChores.map(c => c.groupId).filter(Boolean)
    ]);
    const groupParticipation = uniqueGroups.size / Math.max(1, friends.length);
    
    return {
      totalExpenses: userExpenses.length,
      totalChores: userChores.length,
      completedChores: completedChores.length,
      pendingChores: pendingChores.length,
      averageResponseTime,
      completionRate,
      settlementRate,
      groupParticipation,
      friendInteractions: userTransactions.length,
      lastActivityDays: this.calculateLastActivityDays(userId, expenses, chores)
    };
  }
  
  /**
   * Calculate context-specific scores
   */
  private static calculateContextScores(
    userId: string,
    expenses: Expense[],
    chores: Chore[],
    friends: User[]
  ) {
    // This would be enhanced with actual context detection
    // For now, we'll use simplified calculations
    
    const sharedAccommodationScore = this.calculateExpenseDependency(userId, expenses, friends);
    const travelScore = this.calculateChoreDependency(userId, chores, friends);
    const workScore = (sharedAccommodationScore + travelScore) / 2;
    const socialScore = this.calculateActivityScore(userId, expenses, chores);
    
    return {
      shared_accommodation: sharedAccommodationScore,
      travel: travelScore,
      work: workScore,
      social: socialScore
    };
  }
  
  /**
   * Calculate user's share in an expense
   */
  private static calculateUserShare(userId: string, expense: Expense): number {
    if (expense.splitMethod === 'percentage' && expense.splitPercentages) {
      return (expense.amount * (expense.splitPercentages[userId] || 0)) / 100;
    } else if (expense.splitMethod === 'custom' && expense.splitAmounts) {
      return expense.splitAmounts[userId] || 0;
    } else {
      // Equal split
      return expense.amount / expense.splitBetween.length;
    }
  }
  
  /**
   * Calculate average response time (simplified)
   */
  private static calculateAverageResponseTime(
    userId: string,
    expenses: Expense[],
    chores: Chore[]
  ): number {
    // This would need actual response time tracking
    // For now, return a default value
    return 2.5; // hours
  }
  
  /**
   * Calculate days since last activity
   */
  private static calculateLastActivityDays(
    userId: string,
    expenses: Expense[],
    chores: Chore[]
  ): number {
    const userExpenses = expenses.filter(e => 
      e.paidBy === userId || e.splitBetween.includes(userId)
    );
    
    const userChores = chores.filter(c => 
      c.assignedTo === userId || c.completedBy === userId
    );
    
    const allActivities = [
      ...userExpenses.map(e => e.date),
      ...userChores.map(c => c.createdAt)
    ];
    
    if (allActivities.length === 0) return 30; // Default to 30 days if no activity
    
    const lastActivity = new Date(Math.max(...allActivities.map(d => d.getTime())));
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - lastActivity.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  }
  
  /**
   * Get dependency score interpretation
   */
  static getDependencyInterpretation(score: number): string {
    if (score < 0.3) return 'Highly Independent';
    if (score < 0.6) return 'Moderately Independent';
    if (score < 0.8) return 'Somewhat Dependent';
    return 'Highly Dependent';
  }
  
  /**
   * Get reliability score interpretation
   */
  static getReliabilityInterpretation(score: number): string {
    if (score < 0.3) return 'Needs Improvement';
    if (score < 0.6) return 'Moderately Reliable';
    if (score < 0.8) return 'Reliable';
    return 'Highly Reliable';
  }
  
  /**
   * Get activity level interpretation
   */
  static getActivityInterpretation(score: number): string {
    if (score < 0.3) return 'Low Activity';
    if (score < 0.6) return 'Moderate Activity';
    return 'High Activity';
  }
} 