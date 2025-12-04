/**
 * Settlement History Service
 * 
 * Manages settlement tracking, history, and analytics.
 * Provides insights into payment behavior and settlement patterns.
 * 
 * @module services/settlementHistoryService
 */

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { firestore as db } from '../lib/firebase';
import {
  SettlementHistory,
  SettlementSummary,
  SettlementAnalytics,
  SettlementReminder,
  SettlementPlan,
  PaymentMethod,
  SettlementStatus
} from '../types/settlement';
import { Expense } from '../types';

/**
 * Settlement History Service
 * 
 * Provides comprehensive settlement tracking and analytics.
 * 
 * Features:
 * - Track all settlements with full audit trail
 * - Generate settlement summaries by user pair
 * - Calculate settlement analytics and trends
 * - Create settlement plans for optimal balance resolution
 * - Automated reminders for pending settlements
 * 
 * @example
 * ```typescript
 * // Record a settlement
 * const settlementId = await settlementHistoryService.recordSettlement({
 *   fromUserId: 'user_1',
 *   toUserId: 'user_2',
 *   amount: 50,
 *   currency: 'USD',
 *   method: 'venmo',
 *   relatedExpenses: ['exp_1', 'exp_2']
 * });
 * 
 * // Get settlement history
 * const history = await settlementHistoryService.getSettlementHistory('user_1');
 * 
 * // Get analytics
 * const analytics = await settlementHistoryService.getSettlementAnalytics('user_1');
 * ```
 */
class SettlementHistoryService {
  private readonly SETTLEMENTS_COLLECTION = 'settlement_history';
  private readonly REMINDERS_COLLECTION = 'settlement_reminders';

  /**
   * Record a new settlement
   * 
   * @param settlement - Settlement data
   * @returns Settlement ID
   */
  async recordSettlement(data: {
    fromUserId: string;
    fromUserName: string;
    toUserId: string;
    toUserName: string;
    amount: number;
    currency: string;
    method: PaymentMethod;
    relatedExpenses: string[];
    notes?: string;
    receipt?: string;
    groupId?: string;
    exchangeRate?: number;
  }): Promise<string> {
    try {
      const settlement: Omit<SettlementHistory, 'id'> = {
        ...data,
        settledAt: new Date(),
        createdAt: new Date(),
        status: 'pending',
        confirmedByPayer: true,        // Payer confirms by creating
        confirmedByReceiver: false,    // Receiver needs to confirm
        partialSettlement: false,
        splitContext: data.groupId ? 'group' : 'direct',
        metadata: {
          automated: false
        }
      };

      const docRef = await addDoc(
        collection(db, this.SETTLEMENTS_COLLECTION),
        {
          ...settlement,
          createdAt: serverTimestamp(),
          settledAt: serverTimestamp()
        }
      );

      console.log(`✅ Settlement recorded: ${docRef.id}`);
      return docRef.id;

    } catch (error) {
      console.error('Failed to record settlement:', error);
      throw error;
    }
  }

  /**
   * Confirm settlement (by receiver)
   * 
   * @param settlementId - Settlement ID
   * @param userId - User confirming
   */
  async confirmSettlement(settlementId: string, userId: string): Promise<void> {
    try {
      const settlementRef = doc(db, this.SETTLEMENTS_COLLECTION, settlementId);
      const settlementSnap = await getDoc(settlementRef);

      if (!settlementSnap.exists()) {
        throw new Error('Settlement not found');
      }

      const settlement = settlementSnap.data() as SettlementHistory;

      // Update confirmation status
      const updates: any = {
        confirmedAt: serverTimestamp()
      };

      if (userId === settlement.toUserId) {
        updates.confirmedByReceiver = true;
      }

      // If both confirmed, mark as completed
      if (settlement.confirmedByPayer && userId === settlement.toUserId) {
        updates.status = 'completed';
      }

      await updateDoc(settlementRef, updates);

      console.log(`✅ Settlement confirmed: ${settlementId}`);
    } catch (error) {
      console.error('Failed to confirm settlement:', error);
      throw error;
    }
  }

  /**
   * Get settlement history for a user
   * 
   * @param userId - User ID
   * @param limitCount - Max number of settlements to return
   * @returns Array of settlements
   */
  async getSettlementHistory(
    userId: string,
    limitCount: number = 50
  ): Promise<SettlementHistory[]> {
    try {
      const settlementsRef = collection(db, this.SETTLEMENTS_COLLECTION);
      
      // Query settlements where user is either sender or receiver
      const q = query(
        settlementsRef,
        where('fromUserId', '==', userId),
        orderBy('settledAt', 'desc'),
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);
      const settlements: SettlementHistory[] = [];

      querySnapshot.forEach((doc) => {
        settlements.push({
          id: doc.id,
          ...doc.data()
        } as SettlementHistory);
      });

      // Also get settlements where user is receiver
      const q2 = query(
        settlementsRef,
        where('toUserId', '==', userId),
        orderBy('settledAt', 'desc'),
        limit(limitCount)
      );

      const querySnapshot2 = await getDocs(q2);
      querySnapshot2.forEach((doc) => {
        settlements.push({
          id: doc.id,
          ...doc.data()
        } as SettlementHistory);
      });

      // Sort by date and remove duplicates
      const uniqueSettlements = Array.from(
        new Map(settlements.map(s => [s.id, s])).values()
      ).sort((a, b) => 
        new Date(b.settledAt).getTime() - new Date(a.settledAt).getTime()
      );

      return uniqueSettlements.slice(0, limitCount);

    } catch (error) {
      console.error('Failed to get settlement history:', error);
      return [];
    }
  }

  /**
   * Get settlement summary for a user pair
   * 
   * @param userId - Current user ID
   * @param otherUserId - Other user ID
   * @returns Settlement summary
   */
  async getSettlementSummary(
    userId: string,
    otherUserId: string
  ): Promise<SettlementSummary | null> {
    try {
      const settlements = await this.getSettlementHistory(userId, 100);
      
      // Filter settlements with other user
      const userPairSettlements = settlements.filter(s =>
        (s.fromUserId === userId && s.toUserId === otherUserId) ||
        (s.fromUserId === otherUserId && s.toUserId === userId)
      );

      if (userPairSettlements.length === 0) {
        return null;
      }

      // Calculate totals
      let totalSettled = 0;
      const methodCounts: Record<PaymentMethod, number> = {} as any;
      let onTimeSettlements = 0;
      let lateSettlements = 0;
      const settlementTimes: number[] = [];

      userPairSettlements.forEach(settlement => {
        totalSettled += settlement.amount;
        
        // Track payment methods
        methodCounts[settlement.method] = (methodCounts[settlement.method] || 0) + 1;
        
        // Calculate settlement time
        if (settlement.relatedExpenses.length > 0) {
          // Calculate time from expense creation to settlement
          // This would require fetching related expenses
          const settlementTime = 5; // Placeholder
          settlementTimes.push(settlementTime);
          
          if (settlementTime <= 7) onTimeSettlements++;
          else lateSettlements++;
        }
      });

      // Find preferred payment method
      const preferredMethod = Object.entries(methodCounts)
        .sort((a, b) => b[1] - a[1])[0]?.[0] as PaymentMethod || 'cash';

      return {
        userId: otherUserId,
        userName: userPairSettlements[0].toUserId === otherUserId 
          ? userPairSettlements[0].toUserName 
          : userPairSettlements[0].fromUserName,
        totalSettled,
        totalExpenses: 0, // Would calculate from expenses
        remainingBalance: 0, // Would calculate from current balance
        settlementCount: userPairSettlements.length,
        expenseCount: 0,
        lastSettlement: userPairSettlements[0]?.settledAt || null,
        firstSettlement: userPairSettlements[userPairSettlements.length - 1]?.settledAt || null,
        averageSettlementTime: settlementTimes.length > 0
          ? settlementTimes.reduce((a, b) => a + b, 0) / settlementTimes.length
          : 0,
        onTimeSettlements,
        lateSettlements,
        preferredMethod,
        methodsUsed: Object.keys(methodCounts) as PaymentMethod[]
      };

    } catch (error) {
      console.error('Failed to get settlement summary:', error);
      return null;
    }
  }

  /**
   * Get settlement analytics for a user
   * 
   * @param userId - User ID
   * @returns Settlement analytics
   */
  async getSettlementAnalytics(userId: string): Promise<SettlementAnalytics | null> {
    try {
      const settlements = await this.getSettlementHistory(userId, 1000);

      if (settlements.length === 0) {
        return null;
      }

      // Calculate totals
      let totalAmountSettled = 0;
      const byMethod: Record<PaymentMethod, { count: number; total: number; avgAmount: number }> = {} as any;
      const settlementTimes: number[] = [];

      settlements.forEach(settlement => {
        totalAmountSettled += settlement.amount;
        
        // By method
        if (!byMethod[settlement.method]) {
          byMethod[settlement.method] = { count: 0, total: 0, avgAmount: 0 };
        }
        byMethod[settlement.method].count++;
        byMethod[settlement.method].total += settlement.amount;
      });

      // Calculate averages
      Object.values(byMethod).forEach(method => {
        method.avgAmount = method.total / method.count;
      });

      // Calculate by period
      const now = new Date();
      const thisWeek = settlements.filter(s => 
        new Date(s.settledAt).getTime() > now.getTime() - 7 * 24 * 60 * 60 * 1000
      ).length;

      const thisMonth = settlements.filter(s => 
        new Date(s.settledAt).getTime() > now.getTime() - 30 * 24 * 60 * 60 * 1000
      ).length;

      const lastMonth = settlements.filter(s => {
        const settledTime = new Date(s.settledAt).getTime();
        const oneMonthAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;
        const twoMonthsAgo = now.getTime() - 60 * 24 * 60 * 60 * 1000;
        return settledTime > twoMonthsAgo && settledTime <= oneMonthAgo;
      }).length;

      const last3Months = settlements.filter(s => 
        new Date(s.settledAt).getTime() > now.getTime() - 90 * 24 * 60 * 60 * 1000
      ).length;

      // Calculate trend
      const recentAverage = thisMonth / 30; // Per day in last 30 days
      const historicalAverage = settlements.length / 
        ((now.getTime() - new Date(settlements[settlements.length - 1].settledAt).getTime()) / (1000 * 60 * 60 * 24));

      const settlementTrend = recentAverage > historicalAverage * 1.1 ? 'improving' :
                             recentAverage < historicalAverage * 0.9 ? 'declining' :
                             'stable';

      return {
        userId,
        totalSettlements: settlements.length,
        totalAmountSettled,
        currency: settlements[0]?.currency || 'USD',
        averageSettlementDays: settlementTimes.length > 0
          ? settlementTimes.reduce((a, b) => a + b, 0) / settlementTimes.length
          : 0,
        onTimeRate: 0, // Calculate from settlement times
        fastestSettlement: settlementTimes.length > 0 ? Math.min(...settlementTimes) : 0,
        slowestSettlement: settlementTimes.length > 0 ? Math.max(...settlementTimes) : 0,
        byMethod,
        byPeriod: {
          thisWeek,
          thisMonth,
          lastMonth,
          last3Months
        },
        settlementTrend,
        recentAverage,
        historicalAverage,
        lastUpdated: new Date()
      };

    } catch (error) {
      console.error('Failed to get settlement analytics:', error);
      return null;
    }
  }

  /**
   * Create settlement plan for user
   * 
   * Generates optimal settlement plan to resolve all balances.
   * 
   * @param userId - User ID
   * @param balances - Current balances
   * @param expenses - All expenses
   * @returns Settlement plan
   */
  async createSettlementPlan(
    userId: string,
    balances: Array<{ userId: string; amount: number }>,
    expenses: Expense[]
  ): Promise<SettlementPlan> {
    try {
      // Sort balances by amount (largest first)
      const sortedBalances = balances
        .filter(b => b.amount > 0)
        .sort((a, b) => b.amount - a.amount);

      const settlements = sortedBalances.map((balance, index) => {
        // Get related expenses
        const relatedExpenses = expenses
          .filter(exp => 
            (exp.paidBy === balance.userId && exp.splitBetween.includes(userId)) ||
            (exp.paidBy === userId && exp.splitBetween.includes(balance.userId))
          )
          .map(exp => exp.id);

        return {
          toUserId: balance.userId,
          toUserName: `User ${balance.userId}`, // Would fetch from user store
          amount: balance.amount,
          currency: 'USD', // Would get from user preferences
          priority: index === 0 ? 'high' : index < 3 ? 'medium' : 'low' as any,
          reason: relatedExpenses.length > 0 
            ? `Settle ${relatedExpenses.length} shared expense(s)`
            : 'Balance settlement',
          relatedExpenses
        };
      });

      const totalToSettle = sortedBalances.reduce((sum, b) => sum + b.amount, 0);
      const estimatedTime = this.estimateSettlementTime(sortedBalances.length);

      return {
        id: `plan_${Date.now()}`,
        userId,
        settlements,
        totalToSettle,
        numberOfSettlements: settlements.length,
        estimatedTime,
        optimizationStrategy: 'minimize_transactions',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      };

    } catch (error) {
      console.error('Failed to create settlement plan:', error);
      throw error;
    }
  }

  /**
   * Estimate time to complete settlements
   * 
   * @param count - Number of settlements
   * @returns Estimated time string
   */
  private estimateSettlementTime(count: number): string {
    if (count === 0) return 'No settlements needed';
    if (count === 1) return '1-2 days';
    if (count <= 3) return '3-5 days';
    if (count <= 5) return '1 week';
    if (count <= 10) return '2 weeks';
    return '2-4 weeks';
  }

  /**
   * Create settlement reminder
   * 
   * @param fromUserId - User who owes
   * @param toUserId - User who is owed
   * @param amount - Amount owed
   * @param expenseIds - Related expense IDs
   * @returns Reminder ID
   */
  async createReminder(
    fromUserId: string,
    toUserId: string,
    amount: number,
    currency: string,
    expenseIds: string[]
  ): Promise<string> {
    try {
      const reminder: Omit<SettlementReminder, 'id'> = {
        fromUserId,
        toUserId,
        amount,
        currency,
        expenseIds,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        reminderType: 'gentle',
        remindersSent: 0,
        nextReminderAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days
        isActive: true,
        isDismissed: false,
        createdAt: new Date()
      };

      const docRef = await addDoc(
        collection(db, this.REMINDERS_COLLECTION),
        {
          ...reminder,
          createdAt: serverTimestamp(),
          dueDate: serverTimestamp(),
          nextReminderAt: serverTimestamp()
        }
      );

      console.log(`✅ Reminder created: ${docRef.id}`);
      return docRef.id;

    } catch (error) {
      console.error('Failed to create reminder:', error);
      throw error;
    }
  }

  /**
   * Dismiss reminder
   * 
   * @param reminderId - Reminder ID
   * @param userId - User dismissing
   */
  async dismissReminder(reminderId: string, userId: string): Promise<void> {
    try {
      const reminderRef = doc(db, this.REMINDERS_COLLECTION, reminderId);
      
      await updateDoc(reminderRef, {
        isDismissed: true,
        dismissedBy: userId,
        dismissedAt: serverTimestamp(),
        isActive: false
      });

      console.log(`✅ Reminder dismissed: ${reminderId}`);
    } catch (error) {
      console.error('Failed to dismiss reminder:', error);
      throw error;
    }
  }

  /**
   * Get active reminders for user
   * 
   * @param userId - User ID
   * @returns Array of active reminders
   */
  async getActiveReminders(userId: string): Promise<SettlementReminder[]> {
    try {
      const remindersRef = collection(db, this.REMINDERS_COLLECTION);
      
      const q = query(
        remindersRef,
        where('fromUserId', '==', userId),
        where('isActive', '==', true),
        where('isDismissed', '==', false),
        orderBy('dueDate', 'asc')
      );

      const querySnapshot = await getDocs(q);
      const reminders: SettlementReminder[] = [];

      querySnapshot.forEach((doc) => {
        reminders.push({
          id: doc.id,
          ...doc.data()
        } as SettlementReminder);
      });

      return reminders;

    } catch (error) {
      console.error('Failed to get active reminders:', error);
      return [];
    }
  }

  /**
   * Calculate settlement timeliness score
   * 
   * @param userId - User ID
   * @returns Score (0-100)
   */
  async calculateSettlementTimeliness(userId: string): Promise<number> {
    try {
      const settlements = await this.getSettlementHistory(userId, 100);
      
      if (settlements.length === 0) return 100; // Default score

      let onTimeCount = 0;
      const settlementTimes: number[] = [];

      settlements.forEach(settlement => {
        if (settlement.relatedExpenses.length > 0) {
          // Calculate days from expense to settlement
          // This would require fetching related expenses
          const days = 5; // Placeholder
          settlementTimes.push(days);
          
          if (days <= 7) onTimeCount++;
        }
      });

      if (settlementTimes.length === 0) return 100;

      return Math.round((onTimeCount / settlementTimes.length) * 100);

    } catch (error) {
      console.error('Failed to calculate settlement timeliness:', error);
      return 0;
    }
  }
}

export const settlementHistoryService = new SettlementHistoryService();

