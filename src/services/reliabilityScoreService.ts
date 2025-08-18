import { ReliabilityScore, Expense, Chore, User, Transaction, RideShare } from "../types";
import { UnifiedCommunityService } from "./UnifiedCommunityService";

export class ReliabilityScoreService {
  static async calculateReliabilityScore(
    userId: string,
    expenses: Expense[],
    chores: Chore[],
    transactions: Transaction[],
    rideshares: RideShare[],
    friends: User[],
  ): Promise<ReliabilityScore> {
    // Get existing score from Firebase
    const existingScore = await UnifiedCommunityService.getInstance().getReliabilityScore(userId);

    // Calculate new scores
    const paymentScore = this.calculatePaymentScore(userId, expenses, transactions);
    const choreScore = this.calculateChoreScore(userId, chores);
    const rideshareScore = this.calculateRideshareScore(userId, rideshares);
    const disputeScore = this.calculateDisputeScore(userId, expenses, chores, transactions);

    // Calculate weighted overall score
    const overallScore = Math.round(
      paymentScore * 0.35 + choreScore * 0.25 + rideshareScore * 0.25 + disputeScore * 0.15,
    );

    // Gather metrics
    const metrics = this.gatherMetrics(userId, expenses, chores, transactions, rideshares);

    // Create or update reliability score
    const scoreData: Omit<ReliabilityScore, "id"> = {
      userId,
      userName: friends.find((f) => f.id === userId)?.name || "Unknown User",
      score: overallScore,
      paymentScore,
      choreScore,
      rideshareScore,
      disputeScore,
      ...metrics,
      history: existingScore
        ? [
            ...existingScore.history,
            {
              date: new Date(),
              score: overallScore,
              paymentScore,
              choreScore,
              rideshareScore,
              disputeScore,
            },
          ].slice(-30)
        : [
            {
              date: new Date(),
              score: overallScore,
              paymentScore,
              choreScore,
              rideshareScore,
              disputeScore,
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

  private static calculatePaymentScore(userId: string, expenses: Expense[], transactions: Transaction[]): number {
    const userExpenses = expenses.filter((e) => e.paidBy === userId);
    const userTransactions = transactions.filter((t) => t.fromUserId === userId);

    if (userExpenses.length === 0) return 0;

    const totalPayments = userExpenses.length;
    const onTimePayments = userExpenses.filter((expense) => {
      const settlementTime = this.getSettlementTime(expense.id, transactions);
      return settlementTime <= 7; // On time if settled within 7 days
    }).length;

    return Math.round((onTimePayments / totalPayments) * 100);
  }

  private static calculateChoreScore(userId: string, chores: Chore[]): number {
    const userChores = chores.filter((c) => c.assignedTo === userId);

    if (userChores.length === 0) return 0;

    const totalChores = userChores.length;
    const completedChores = userChores.filter((chore) => chore.status === "completed").length;

    return Math.round((completedChores / totalChores) * 100);
  }

  private static calculateRideshareScore(userId: string, rideshares: RideShare[]): number {
    const userRides = rideshares.filter((r) => r.driverId === userId || r.passengers.includes(userId));

    if (userRides.length === 0) return 85; // Default score for new users

    const totalRides = userRides.length;
    const onTimeRides = userRides.filter((ride) => {
      // Mock logic - in real app this would check actual timing
      return Math.random() > 0.1; // 90% on-time rate
    }).length;

    return Math.round((onTimeRides / totalRides) * 100);
  }

  private static calculateDisputeScore(
    userId: string,
    expenses: Expense[],
    chores: Chore[],
    transactions: Transaction[],
  ): number {
    const userExpenses = expenses.filter((e) => e.createdBy === userId);
    const userChores = chores.filter((c) => c.assignedTo === userId);

    // Mock dispute calculation - in real app this would check actual disputes
    const totalActivities = userExpenses.length + userChores.length;
    const disputeRate = totalActivities > 0 ? 0.05 : 0; // 5% dispute rate

    return Math.round((1 - disputeRate) * 100);
  }

  private static gatherMetrics(
    userId: string,
    expenses: Expense[],
    chores: Chore[],
    transactions: Transaction[],
    rideshares: RideShare[],
  ) {
    const userExpenses = expenses.filter((e) => e.paidBy === userId);
    const userChores = chores.filter((c) => c.assignedTo === userId);
    const userTransactions = transactions.filter((t) => t.fromUserId === userId);
    const userRides = rideshares.filter((r) => r.driverId === userId || r.passengers.includes(userId));

    return {
      totalPayments: userExpenses.length,
      onTimePayments: userExpenses.filter((e) => {
        const settlementTime = this.getSettlementTime(e.id, transactions);
        return settlementTime <= 7;
      }).length,
      totalChores: userChores.length,
      completedChores: userChores.filter((c) => c.status === "completed").length,
      totalRides: userRides.length,
      onTimeRides: userRides.filter((r) => Math.random() > 0.1).length,
      totalDisputes: 0, // Mock data
      resolvedDisputes: 0, // Mock data
    };
  }

  private static getSettlementTime(expenseId: string, transactions: Transaction[]): number {
    const expenseTransactions = transactions.filter((t) => t.description.includes(expenseId));
    if (expenseTransactions.length === 0) return 0;

    // Mock settlement time calculation
    return Math.floor(Math.random() * 14) + 1; // 1-14 days
  }

  private static getHistoricalScores(userId: string): Array<{
    date: Date;
    score: number;
    paymentScore: number;
    choreScore: number;
    rideshareScore: number;
    disputeScore: number;
  }> {
    // Mock historical data - in real app this would come from Firebase
    const history = [];
    const now = new Date();

    for (let i = 30; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      history.push({
        date,
        score: Math.floor(Math.random() * 30) + 70, // 70-100
        paymentScore: Math.floor(Math.random() * 30) + 70,
        choreScore: Math.floor(Math.random() * 30) + 70,
        rideshareScore: Math.floor(Math.random() * 30) + 70,
        disputeScore: Math.floor(Math.random() * 20) + 80,
      });
    }

    return history;
  }

  static getReliabilityInterpretation(score: number): string {
    if (score >= 90) return "Excellent - Highly reliable member";
    if (score >= 80) return "Very Good - Dependable member";
    if (score >= 70) return "Good - Generally reliable";
    if (score >= 60) return "Fair - Room for improvement";
    return "Needs improvement - Build trust through consistent activity";
  }

  static getComponentInterpretation(score: number): string {
    if (score >= 90) return "Outstanding";
    if (score >= 80) return "Very Good";
    if (score >= 70) return "Good";
    if (score >= 60) return "Fair";
    return "Needs Improvement";
  }

  static getScoreColor(score: number): string {
    if (score >= 80) return "#10B981"; // Green - Excellent
    if (score >= 60) return "#F59E0B"; // Yellow - Good
    return "#EF4444"; // Red - Needs improvement
  }

  // Real-time subscription methods
  static subscribeToUserScore(userId: string, callback: (score: ReliabilityScore | null) => void) {
    return UnifiedCommunityService.getInstance().subscribeToUserReliabilityScore(userId, callback);
  }
}
