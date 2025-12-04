import { Expense, Chore, Transaction, User } from '../types';
import { db } from './firebase';
import { collection, doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

export interface ReliabilityScoreBreakdown {
  // Split Expense Scores (60% weight)
  settlementTimeliness: number;      // 0-25 points
  paymentConsistency: number;        // 0-20 points  
  financialResponsibility: number;   // 0-15 points
  
  // Chore Scores (40% weight)
  taskCompletion: number;            // 0-20 points
  taskInitiative: number;            // 0-15 points
  taskReliability: number;           // 0-5 points
  
  // Final Scores
  splitExpenseScore: number;         // 0-100
  choreScore: number;                // 0-100
  overallScore: number;              // 0-100
}

export interface ReliabilityMetrics {
  // Split Expense Metrics
  totalSplits: number;
  onTimeSettlements: number;
  lateSettlements: number;
  neverSettled: number;
  earlySettlements: number;
  averageSettlementDays: number;
  settlementRate: number;
  disputeCount: number;
  
  // Chore Metrics
  totalTasks: number;
  completedTasks: number;
  onTimeCompletions: number;
  grabTaskClaims: number;
  tasksCreated: number;
  noShowCount: number;
  completionRate: number;
  
  // Timestamps
  lastActivity: Date;
  scoreCalculatedAt: Date;
}

export interface RoommateReliabilityScore {
  id: string;
  userId: string;
  userName: string;
  breakdown: ReliabilityScoreBreakdown;
  metrics: ReliabilityMetrics;
  interpretation: {
    level: 'excellent' | 'good' | 'fair' | 'poor' | 'very_poor';
    description: string;
    color: string;
  };
  lastUpdated: Date;
}

export class RoommateReliabilityScoringService {
  private static instance: RoommateReliabilityScoringService;
  
  public static getInstance(): RoommateReliabilityScoringService {
    if (!RoommateReliabilityScoringService.instance) {
      RoommateReliabilityScoringService.instance = new RoommateReliabilityScoringService();
    }
    return RoommateReliabilityScoringService.instance;
  }

  /**
   * Calculate comprehensive roommate reliability score
   */
  async calculateReliabilityScore(
    userId: string,
    expenses: Expense[],
    chores: Chore[],
    transactions: Transaction[],
    friends: User[]
  ): Promise<RoommateReliabilityScore> {
    try {
      // Get user data
      const user = friends.find(f => f.id === userId);
      const userName = user?.name || 'Unknown User';
      
      // Filter user-specific data
      const userExpenses = expenses.filter(e => 
        e.paidBy === userId || e.splitBetween.includes(userId)
      );
      const userChores = chores.filter(c => 
        c.assignedTo === userId || c.completedBy === userId || c.createdBy === userId
      );
      const userTransactions = transactions.filter(t => 
        t.fromUserId === userId || t.toUserId === userId
      );

      // Calculate split expense score components
      const settlementTimeliness = this.calculateSettlementTimeliness(userExpenses, transactions);
      const paymentConsistency = this.calculatePaymentConsistency(userExpenses, transactions);
      const financialResponsibility = this.calculateFinancialResponsibility(userExpenses, transactions);
      
      // Calculate chore score components
      const taskCompletion = this.calculateTaskCompletion(userChores);
      const taskInitiative = this.calculateTaskInitiative(userChores);
      const taskReliability = this.calculateTaskReliability(userChores);

      // Calculate final scores
      const splitExpenseScore = Math.round(
        settlementTimeliness + paymentConsistency + financialResponsibility
      );
      const choreScore = Math.round(
        taskCompletion + taskInitiative + taskReliability
      );
      const overallScore = Math.round(
        (splitExpenseScore * 0.6) + (choreScore * 0.4)
      );

      // Create breakdown
      const breakdown: ReliabilityScoreBreakdown = {
        settlementTimeliness,
        paymentConsistency,
        financialResponsibility,
        taskCompletion,
        taskInitiative,
        taskReliability,
        splitExpenseScore,
        choreScore,
        overallScore
      };

      // Gather metrics
      const metrics = this.gatherMetrics(userExpenses, userChores, userTransactions);

      // Generate interpretation
      const interpretation = this.generateInterpretation(overallScore);

      // Create score object
      const score: RoommateReliabilityScore = {
        id: `reliability_${userId}`,
        userId,
        userName,
        breakdown,
        metrics,
        interpretation,
        lastUpdated: new Date()
      };

      // Save to Firebase
      await this.saveScore(score);

      return score;
    } catch (error) {
      console.error('Error calculating reliability score:', error);
      throw error;
    }
  }

  /**
   * Get cached reliability score
   */
  async getReliabilityScore(userId: string): Promise<RoommateReliabilityScore | null> {
    try {
      const docRef = doc(db, 'roommate_reliability_scores', userId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          ...data,
          lastUpdated: data.lastUpdated.toDate(),
          metrics: {
            ...data.metrics,
            lastActivity: data.metrics.lastActivity.toDate(),
            scoreCalculatedAt: data.metrics.scoreCalculatedAt.toDate()
          }
        } as RoommateReliabilityScore;
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching reliability score:', error);
      return null;
    }
  }

  /**
   * Calculate settlement timeliness score (0-25 points)
   */
  private calculateSettlementTimeliness(expenses: Expense[], transactions: Transaction[]): number {
    if (expenses.length === 0) return 0;

    let totalPoints = 0;
    let validExpenses = 0;

    for (const expense of expenses) {
      if (expense.paidBy !== expense.splitBetween[0]) continue; // Skip if user didn't pay
      
      const settlement = this.findSettlement(expense.id, transactions);
      if (!settlement) continue;

      validExpenses++;
      const daysToSettle = this.calculateDaysToSettle(expense, settlement);
      
      if (daysToSettle <= 2) {
        totalPoints += 30; // Early settlement bonus
      } else if (daysToSettle <= 7) {
        totalPoints += 25; // On time
      } else if (daysToSettle <= 14) {
        totalPoints += 15; // Late
      } else if (daysToSettle <= 30) {
        totalPoints += 5; // Very late
      } else {
        totalPoints -= 20; // Never settled penalty
      }
    }

    if (validExpenses === 0) return 0;
    
    // Normalize to 0-25 range
    const averagePoints = totalPoints / validExpenses;
    return Math.max(0, Math.min(25, averagePoints));
  }

  /**
   * Calculate payment consistency score (0-20 points)
   */
  private calculatePaymentConsistency(expenses: Expense[], transactions: Transaction[]): number {
    if (expenses.length === 0) return 0;

    let totalPoints = 0;
    let validExpenses = 0;

    for (const expense of expenses) {
      if (expense.paidBy !== expense.splitBetween[0]) continue;
      
      const settlement = this.findSettlement(expense.id, transactions);
      if (!settlement) continue;

      validExpenses++;
      let points = 20; // Base points for settling

      // Accuracy bonus
      const expectedAmount = expense.amount - (expense.amount / expense.splitBetween.length);
      const actualAmount = settlement.amount;
      if (Math.abs(expectedAmount - actualAmount) < 0.01) {
        points += 2; // Perfect payment bonus
      }

      // Currency handling bonus
      if (expense.currency !== settlement.currency) {
        points += 3; // Multi-currency success
      }
    }

    if (validExpenses === 0) return 0;
    
    const averagePoints = totalPoints / validExpenses;
    return Math.max(0, Math.min(20, averagePoints));
  }

  /**
   * Calculate financial responsibility score (0-15 points)
   */
  private calculateFinancialResponsibility(expenses: Expense[], transactions: Transaction[]): number {
    if (expenses.length === 0) return 0;

    const settlements = expenses.filter(e => 
      e.paidBy === e.splitBetween[0] && this.findSettlement(e.id, transactions)
    );

    const settlementRate = settlements.length / expenses.length;
    const averageSettlementDays = this.calculateAverageSettlementDays(expenses, transactions);
    
    let points = settlementRate * 15; // Base points from settlement rate
    
    // Average settlement time bonus/penalty
    if (averageSettlementDays <= 3) {
      points += 5; // Fast settlement bonus
    } else if (averageSettlementDays <= 7) {
      points += 2; // Good settlement time
    } else if (averageSettlementDays > 14) {
      points -= 3; // Slow settlement penalty
    }

    return Math.max(0, Math.min(15, points));
  }

  /**
   * Calculate task completion score (0-20 points)
   */
  private calculateTaskCompletion(chores: Chore[]): number {
    if (chores.length === 0) return 0;

    const completedChores = chores.filter(c => c.status === 'completed');
    const onTimeCompletions = completedChores.filter(c => {
      if (!c.dueDate || !c.completedAt) return false;
      return c.completedAt <= c.dueDate;
    });

    const completionRate = completedChores.length / chores.length;
    const onTimeRate = onTimeCompletions.length / Math.max(1, completedChores.length);
    
    let points = completionRate * 20; // Base completion points
    
    // On-time bonus
    if (onTimeRate >= 0.9) {
      points += 5; // Excellent on-time performance
    } else if (onTimeRate >= 0.7) {
      points += 2; // Good on-time performance
    }

    // Quality bonus (verification success)
    const verifiedCompletions = completedChores.filter(c => 
      c.verificationStatus === 'approved'
    );
    const verificationRate = verifiedCompletions.length / Math.max(1, completedChores.length);
    
    if (verificationRate >= 0.9) {
      points += 3; // High quality completion
    }

    return Math.max(0, Math.min(20, points));
  }

  /**
   * Calculate task initiative score (0-15 points)
   */
  private calculateTaskInitiative(chores: Chore[]): number {
    if (chores.length === 0) return 0;

    const grabTasks = chores.filter(c => c.grabStatus && c.grabStatus !== 'available');
    const createdTasks = chores.filter(c => c.createdBy === chores[0]?.assignedTo);
    
    const grabParticipation = grabTasks.length / Math.max(1, chores.length);
    const creationRate = createdTasks.length / Math.max(1, chores.length);
    
    let points = grabParticipation * 15; // Base grab task participation
    
    // Task creation bonus
    points += Math.min(5, creationRate * 10);
    
    // Variety bonus
    const categories = new Set(chores.map(c => c.category));
    if (categories.size >= 3) {
      points += 3; // Diverse task types
    }

    return Math.max(0, Math.min(15, points));
  }

  /**
   * Calculate task reliability score (0-5 points)
   */
  private calculateTaskReliability(chores: Chore[]): number {
    if (chores.length === 0) return 0;

    const claimedTasks = chores.filter(c => c.grabStatus === 'claimed' || c.grabStatus === 'accepted');
    const completedClaimedTasks = claimedTasks.filter(c => c.status === 'completed');
    const noShowTasks = claimedTasks.filter(c => c.status === 'overdue' && c.grabStatus === 'claimed');
    
    let points = 5; // Base points
    
    // No-show penalty
    const noShowRate = noShowTasks.length / Math.max(1, claimedTasks.length);
    points -= noShowRate * 10; // Penalty for no-shows
    
    // Completion bonus for claimed tasks
    const completionRate = completedClaimedTasks.length / Math.max(1, claimedTasks.length);
    if (completionRate >= 0.9) {
      points += 2; // Excellent completion of claimed tasks
    }

    return Math.max(0, Math.min(5, points));
  }

  /**
   * Gather comprehensive metrics
   */
  private gatherMetrics(expenses: Expense[], chores: Chore[], transactions: Transaction[]): ReliabilityMetrics {
    const settlements = expenses.filter(e => this.findSettlement(e.id, transactions));
    const completedChores = chores.filter(c => c.status === 'completed');
    const grabTasks = chores.filter(c => c.grabStatus && c.grabStatus !== 'available');
    
    return {
      // Split Expense Metrics
      totalSplits: expenses.length,
      onTimeSettlements: settlements.filter(e => {
        const settlement = this.findSettlement(e.id, transactions);
        return settlement && this.calculateDaysToSettle(e, settlement) <= 7;
      }).length,
      lateSettlements: settlements.filter(e => {
        const settlement = this.findSettlement(e.id, transactions);
        return settlement && this.calculateDaysToSettle(e, settlement) > 7;
      }).length,
      neverSettled: expenses.length - settlements.length,
      earlySettlements: settlements.filter(e => {
        const settlement = this.findSettlement(e.id, transactions);
        return settlement && this.calculateDaysToSettle(e, settlement) <= 2;
      }).length,
      averageSettlementDays: this.calculateAverageSettlementDays(expenses, transactions),
      settlementRate: settlements.length / Math.max(1, expenses.length),
      disputeCount: 0, // TODO: Implement dispute tracking
      
      // Chore Metrics
      totalTasks: chores.length,
      completedTasks: completedChores.length,
      onTimeCompletions: completedChores.filter(c => {
        if (!c.dueDate || !c.completedAt) return false;
        return c.completedAt <= c.dueDate;
      }).length,
      grabTaskClaims: grabTasks.length,
      tasksCreated: chores.filter(c => c.createdBy === chores[0]?.assignedTo).length,
      noShowCount: chores.filter(c => c.status === 'overdue' && c.grabStatus === 'claimed').length,
      completionRate: completedChores.length / Math.max(1, chores.length),
      
      // Timestamps
      lastActivity: this.getLastActivity(expenses, chores),
      scoreCalculatedAt: new Date()
    };
  }

  /**
   * Generate score interpretation
   */
  private generateInterpretation(score: number): { level: string; description: string; color: string } {
    if (score >= 90) {
      return {
        level: 'excellent',
        description: 'Highly reliable roommate - excellent track record',
        color: '#10B981'
      };
    } else if (score >= 80) {
      return {
        level: 'good',
        description: 'Good roommate - mostly reliable',
        color: '#3B82F6'
      };
    } else if (score >= 70) {
      return {
        level: 'fair',
        description: 'Fair roommate - somewhat reliable',
        color: '#F59E0B'
      };
    } else if (score >= 60) {
      return {
        level: 'poor',
        description: 'Poor roommate - unreliable',
        color: '#EF4444'
      };
    } else {
      return {
        level: 'very_poor',
        description: 'Very poor roommate - avoid',
        color: '#DC2626'
      };
    }
  }

  /**
   * Save score to Firebase
   */
  private async saveScore(score: RoommateReliabilityScore): Promise<void> {
    try {
      const docRef = doc(db, 'roommate_reliability_scores', score.userId);
      await setDoc(docRef, {
        ...score,
        lastUpdated: serverTimestamp(),
        metrics: {
          ...score.metrics,
          lastActivity: serverTimestamp(),
          scoreCalculatedAt: serverTimestamp()
        }
      });
    } catch (error) {
      console.error('Error saving reliability score:', error);
      throw error;
    }
  }

  // Helper methods
  private findSettlement(expenseId: string, transactions: Transaction[]): Transaction | null {
    return transactions.find(t => 
      t.type === 'settlement' && t.description.includes(expenseId)
    ) || null;
  }

  private calculateDaysToSettle(expense: Expense, settlement: Transaction): number {
    const expenseDate = new Date(expense.date);
    const settlementDate = new Date(settlement.date);
    return Math.ceil((settlementDate.getTime() - expenseDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  private calculateAverageSettlementDays(expenses: Expense[], transactions: Transaction[]): number {
    const settlements = expenses
      .map(e => this.findSettlement(e.id, transactions))
      .filter(Boolean) as Transaction[];
    
    if (settlements.length === 0) return 0;
    
    const totalDays = settlements.reduce((sum, settlement) => {
      const expense = expenses.find(e => this.findSettlement(e.id, transactions) === settlement);
      if (!expense) return sum;
      return sum + this.calculateDaysToSettle(expense, settlement);
    }, 0);
    
    return totalDays / settlements.length;
  }

  private getLastActivity(expenses: Expense[], chores: Chore[]): Date {
    const expenseDates = expenses.map(e => new Date(e.date));
    const choreDates = chores.map(c => c.completedAt || c.createdAt).filter(Boolean) as Date[];
    
    const allDates = [...expenseDates, ...choreDates];
    if (allDates.length === 0) return new Date();
    
    return new Date(Math.max(...allDates.map(d => d.getTime())));
  }
}
