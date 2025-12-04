/**
 * Recurring Transaction Service
 * 
 * Handles automatic creation of recurring personal finance transactions
 * (income and expenses) based on their recurring patterns.
 * 
 * Features:
 * - Processes due recurring transactions
 * - Creates new instances based on frequency
 * - Updates nextDueDate automatically
 * - Handles end dates and interval skipping
 * - Notifications for created transactions
 */

import { PersonalExpense } from '../types';
import { useExpenseStore } from '../state/useExpenseStore';
import { NotificationService } from './notificationService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDays, addWeeks, addMonths, addYears, isAfter, isBefore, format } from 'date-fns';

const STORAGE_KEY = 'recurring_transaction_last_check';
const CHECK_INTERVAL_HOURS = 6; // Check every 6 hours

export interface RecurringTransactionStats {
  totalRecurring: number;
  activeRecurring: number;
  nextDueCount: number;
  processedToday: number;
}

class RecurringTransactionService {
  private static instance: RecurringTransactionService;
  private isProcessing = false;
  private lastCheck: Date | null = null;

  private constructor() {
    this.loadLastCheckTime();
  }

  public static getInstance(): RecurringTransactionService {
    if (!RecurringTransactionService.instance) {
      RecurringTransactionService.instance = new RecurringTransactionService();
    }
    return RecurringTransactionService.instance;
  }

  /**
   * Load last check time from storage
   */
  private async loadLastCheckTime(): Promise<void> {
    try {
      const lastCheckStr = await AsyncStorage.getItem(STORAGE_KEY);
      if (lastCheckStr) {
        this.lastCheck = new Date(lastCheckStr);
      }
    } catch (error) {
      console.warn('[RecurringTransaction] Failed to load last check time:', error);
    }
  }

  /**
   * Save last check time to storage
   */
  private async saveLastCheckTime(): Promise<void> {
    try {
      this.lastCheck = new Date();
      await AsyncStorage.setItem(STORAGE_KEY, this.lastCheck.toISOString());
    } catch (error) {
      console.warn('[RecurringTransaction] Failed to save last check time:', error);
    }
  }

  /**
   * Check if it's time to process recurring transactions
   */
  private shouldProcessNow(): boolean {
    if (!this.lastCheck) return true;
    
    const now = new Date();
    const hoursSinceLastCheck = (now.getTime() - this.lastCheck.getTime()) / (1000 * 60 * 60);
    
    return hoursSinceLastCheck >= CHECK_INTERVAL_HOURS;
  }

  /**
   * Calculate next due date based on recurring pattern
   */
  private calculateNextDueDate(
    currentDate: Date,
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly',
    interval: number
  ): Date {
    switch (frequency) {
      case 'daily':
        return addDays(currentDate, interval);
      case 'weekly':
        return addWeeks(currentDate, interval);
      case 'monthly':
        return addMonths(currentDate, interval);
      case 'yearly':
        return addYears(currentDate, interval);
      default:
        return addMonths(currentDate, 1); // Default to monthly
    }
  }

  /**
   * Check if recurring transaction is due
   */
  private isTransactionDue(expense: PersonalExpense): boolean {
    if (!expense.isRecurring || !expense.recurringPattern) return false;
    if (!expense.recurringPattern.nextDueDate) return false;

    const now = new Date();
    const nextDue = new Date(expense.recurringPattern.nextDueDate);

    // Check if next due date has passed
    if (isAfter(now, nextDue) || now.toDateString() === nextDue.toDateString()) {
      // Check end date if specified
      if (expense.recurringPattern.endDate) {
        const endDate = new Date(expense.recurringPattern.endDate);
        if (isAfter(now, endDate)) {
          return false; // Recurring pattern has ended
        }
      }
      return true;
    }

    return false;
  }

  /**
   * Create a new instance from recurring transaction
   */
  private async createRecurringInstance(
    originalExpense: PersonalExpense,
    userId: string
  ): Promise<PersonalExpense | null> {
    if (!originalExpense.recurringPattern) return null;

    try {
      const now = new Date();
      
      // Create new transaction instance
      const newExpense: PersonalExpense = {
        ...originalExpense,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Unique ID
        date: now,
        createdAt: now,
        // Keep recurring pattern reference
        isRecurring: true,
        recurringPattern: {
          ...originalExpense.recurringPattern,
          // Don't update nextDueDate in the instance, only in the template
        },
      };

      // Add to store
      await useExpenseStore.getState().addPersonalExpense(newExpense);

      // Send notification
      await this.sendRecurringTransactionNotification(newExpense, userId);

      console.log(`✅ [RecurringTransaction] Created instance: ${newExpense.title} (${newExpense.type})`);

      return newExpense;
    } catch (error) {
      console.error('[RecurringTransaction] Failed to create instance:', error);
      return null;
    }
  }

  /**
   * Update recurring transaction with new next due date
   */
  private async updateRecurringTemplate(expense: PersonalExpense): Promise<void> {
    if (!expense.recurringPattern) return;

    try {
      const { frequency, interval, nextDueDate } = expense.recurringPattern;
      
      if (!nextDueDate) return;

      // Calculate new next due date
      const newNextDueDate = this.calculateNextDueDate(
        new Date(nextDueDate),
        frequency,
        interval
      );

      // Check if we should stop (end date reached)
      if (expense.recurringPattern.endDate) {
        const endDate = new Date(expense.recurringPattern.endDate);
        if (isAfter(newNextDueDate, endDate)) {
          // Disable recurring for this transaction
          await useExpenseStore.getState().updatePersonalExpense(expense.id, {
            isRecurring: false,
            recurringPattern: undefined,
          });
          console.log(`🛑 [RecurringTransaction] Ended: ${expense.title} (reached end date)`);
          return;
        }
      }

      // Update next due date
      await useExpenseStore.getState().updatePersonalExpense(expense.id, {
        recurringPattern: {
          ...expense.recurringPattern,
          nextDueDate: newNextDueDate,
        },
      });

      console.log(`🔄 [RecurringTransaction] Updated next due: ${expense.title} -> ${format(newNextDueDate, 'MMM d, yyyy')}`);
    } catch (error) {
      console.error('[RecurringTransaction] Failed to update template:', error);
    }
  }

  /**
   * Send notification for created recurring transaction
   */
  private async sendRecurringTransactionNotification(
    expense: PersonalExpense,
    userId: string
  ): Promise<void> {
    try {
      const type = expense.type === 'income' ? 'Income' : 'Expense';
      const icon = expense.type === 'income' ? '💰' : '💸';
      
      await NotificationService.sendNotification(
        userId,
        'system',
        `${icon} Recurring ${type} Created`,
        `${expense.title}: $${expense.amount.toFixed(2)}`,
        {
          type: 'recurring_transaction',
          transactionId: expense.id,
          transactionType: expense.type,
          amount: expense.amount,
        }
      );
    } catch (error) {
      console.warn('[RecurringTransaction] Failed to send notification:', error);
    }
  }

  /**
   * Process all due recurring transactions for a user
   */
  public async processRecurringTransactions(userId: string): Promise<number> {
    if (!userId) {
      console.warn('[RecurringTransaction] No user ID provided');
      return 0;
    }

    if (this.isProcessing) {
      console.log('[RecurringTransaction] Already processing, skipping...');
      return 0;
    }

    // Check if we should process now
    if (!this.shouldProcessNow()) {
      console.log(`[RecurringTransaction] Not time to process yet (last check: ${this.lastCheck})`);
      return 0;
    }

    this.isProcessing = true;
    let processedCount = 0;

    try {
      console.log('[RecurringTransaction] Starting processing for user:', userId);

      // Get all personal expenses
      const { personalExpenses } = useExpenseStore.getState();

      // Filter for user's recurring transactions
      const userRecurringExpenses = personalExpenses.filter(
        expense => expense.userId === userId && expense.isRecurring && expense.recurringPattern
      );

      console.log(`[RecurringTransaction] Found ${userRecurringExpenses.length} recurring transactions`);

      // Process each due transaction
      for (const expense of userRecurringExpenses) {
        if (this.isTransactionDue(expense)) {
          console.log(`[RecurringTransaction] Processing due: ${expense.title}`);
          
          // Create new instance
          const newInstance = await this.createRecurringInstance(expense, userId);
          
          if (newInstance) {
            // Update template with new next due date
            await this.updateRecurringTemplate(expense);
            processedCount++;
          }
        }
      }

      // Save last check time
      await this.saveLastCheckTime();

      console.log(`✅ [RecurringTransaction] Processed ${processedCount} transactions`);
    } catch (error) {
      console.error('[RecurringTransaction] Error processing transactions:', error);
    } finally {
      this.isProcessing = false;
    }

    return processedCount;
  }

  /**
   * Get stats about recurring transactions
   */
  public getRecurringStats(userId: string): RecurringTransactionStats {
    const { personalExpenses } = useExpenseStore.getState();

    const userRecurring = personalExpenses.filter(
      expense => expense.userId === userId && expense.isRecurring && expense.recurringPattern
    );

    const now = new Date();
    const nextDueCount = userRecurring.filter(expense => {
      if (!expense.recurringPattern?.nextDueDate) return false;
      const nextDue = new Date(expense.recurringPattern.nextDueDate);
      // Count transactions due in next 7 days
      const sevenDaysFromNow = addDays(now, 7);
      return isAfter(nextDue, now) && isBefore(nextDue, sevenDaysFromNow);
    }).length;

    const today = now.toDateString();
    const processedToday = personalExpenses.filter(expense => {
      if (expense.userId !== userId) return false;
      if (!expense.isRecurring) return false;
      const createdDate = new Date(expense.createdAt).toDateString();
      return createdDate === today;
    }).length;

    return {
      totalRecurring: userRecurring.length,
      activeRecurring: userRecurring.filter(e => {
        if (!e.recurringPattern?.endDate) return true;
        return isBefore(now, new Date(e.recurringPattern.endDate));
      }).length,
      nextDueCount,
      processedToday,
    };
  }

  /**
   * Initialize recurring transaction for a new personal expense
   * Sets the initial nextDueDate based on the date and frequency
   */
  public initializeRecurringTransaction(expense: PersonalExpense): PersonalExpense {
    if (!expense.isRecurring || !expense.recurringPattern) {
      return expense;
    }

    // Set initial nextDueDate if not set
    if (!expense.recurringPattern.nextDueDate) {
      const nextDue = this.calculateNextDueDate(
        new Date(expense.date),
        expense.recurringPattern.frequency,
        expense.recurringPattern.interval
      );

      return {
        ...expense,
        recurringPattern: {
          ...expense.recurringPattern,
          nextDueDate: nextDue,
        },
      };
    }

    return expense;
  }

  /**
   * Cancel a recurring pattern for an expense
   */
  public async cancelRecurringPattern(expenseId: string): Promise<void> {
    try {
      await useExpenseStore.getState().updatePersonalExpense(expenseId, {
        isRecurring: false,
        recurringPattern: undefined,
      });
      console.log(`🛑 [RecurringTransaction] Cancelled recurring pattern: ${expenseId}`);
    } catch (error) {
      console.error('[RecurringTransaction] Failed to cancel recurring pattern:', error);
      throw error;
    }
  }

  /**
   * Get all recurring transactions for a user
   */
  public getUserRecurringTransactions(userId: string): PersonalExpense[] {
    const { personalExpenses } = useExpenseStore.getState();
    
    return personalExpenses.filter(
      expense => expense.userId === userId && expense.isRecurring && expense.recurringPattern
    );
  }

  /**
   * Force process all due recurring transactions (for manual trigger)
   */
  public async forceProcessAll(userId: string): Promise<number> {
    this.lastCheck = null; // Reset last check to force processing
    return this.processRecurringTransactions(userId);
  }
}

export const recurringTransactionService = RecurringTransactionService.getInstance();
export default recurringTransactionService;

