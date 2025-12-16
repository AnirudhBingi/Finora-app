/**
 * @fileoverview Personal Finance Feature Operations Module
 * 
 * ✅ METRO HEAP FIX: Feature-specific operations module (< 300 lines)
 * Handles all Firebase IO for Personal Finance (expenses, budgets, goals)
 * 
 * This module replaces methods from dataSyncService.ts to reduce Metro bundle size.
 * 
 * @module features/finance/operations
 * @version 1.0.0
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";
import { getFirestore } from "../../lib/firebase";
import { sanitizeForFirestore } from "../../utils/firestoreSanitizer";
import {
  getSafeCreatedAt,
  getSafeUpdatedAt,
} from "../../utils/timestampUtils";
import type { PersonalExpense, Budget, FinancialGoal } from "../../types";

const db = getFirestore();
const HARD_FETCH_LIMIT = 200;

/**
 * Normalize Firestore timestamps to Date objects
 */
const normalizeTimestamps = (record: Record<string, any>, keys: string[]): Record<string, any> => {
  const normalized = { ...record };
  keys.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(normalized, key)) {
      const value = normalized[key];
      if (value && typeof value === 'object' && typeof value.toDate === 'function') {
        normalized[key] = value.toDate();
      }
    }
    // Handle nested keys (e.g., "recurringPattern.endDate")
    const keyParts = key.split('.');
    if (keyParts.length > 1) {
      let nested = normalized;
      for (let i = 0; i < keyParts.length - 1; i++) {
        if (nested[keyParts[i]] && typeof nested[keyParts[i]] === 'object') {
          nested = nested[keyParts[i]];
        } else {
          return;
        }
      }
      const lastKey = keyParts[keyParts.length - 1];
      if (Object.prototype.hasOwnProperty.call(nested, lastKey)) {
        const value = nested[lastKey];
        if (value && typeof value === 'object' && typeof value.toDate === 'function') {
          nested[lastKey] = value.toDate();
        }
      }
    }
  });
  return normalized;
};

/**
 * Personal Finance Operations - All Firebase IO for personal expenses, budgets, and goals
 */
export const financeOperations = {
  // ===== PERSONAL EXPENSE OPERATIONS =====

  /**
   * Create a personal expense
   */
  async createPersonalExpense(
    expense: Partial<PersonalExpense> & {
      title: string;
      amount: number;
      currency: string;
      userId: string;
      type: "expense" | "income";
    }
  ): Promise<string> {
    try {
      // ✅ SECURITY: Validate user authentication and ownership
      const authUtils = await import("../../utils/authUtils");
      const currentUserId = authUtils.getCurrentUserId();

      if (!currentUserId) {
        throw new Error(
          "Authentication required - cannot create personal expense without authenticated user"
        );
      }

      // ✅ SECURITY: Ensure expense.userId matches authenticated user
      if (expense.userId && expense.userId !== currentUserId) {
        console.error(
          "❌ SECURITY: Attempted to create expense for different user!",
          {
            expenseUserId: expense.userId,
            authenticatedUserId: currentUserId,
          }
        );
        throw new Error(
          "Security violation: Cannot create expense for another user"
        );
      }

      console.log("🔄 [finance] Creating personal expense:", expense);

      const expensesRef = collection(db, "personalExpenses");

      // ✅ SECURITY: Always use authenticated user ID
      const sanitizedData = sanitizeForFirestore({
        ...expense,
        userId: currentUserId, // Override with authenticated user ID
        createdAt: serverTimestamp(),
      });

      const docRef = await addDoc(expensesRef, sanitizedData);
      console.log(
        "✅ [finance] Personal expense created successfully:",
        docRef.id
      );

      // Verify the document was actually written
      const verifyDoc = await getDoc(docRef);
      if (!verifyDoc.exists()) {
        throw new Error("Document verification failed");
      }

      return docRef.id;
    } catch (error: unknown) {
      console.error("❌ [finance] Failed to create personal expense:", error);
      throw error;
    }
  },

  /**
   * Update a personal expense
   */
  async updatePersonalExpense(
    expenseId: string,
    updates: Partial<PersonalExpense>
  ): Promise<void> {
    try {
      // ✅ SECURITY: Validate user authentication
      const authUtils = await import("../../utils/authUtils");
      const currentUserId = authUtils.getCurrentUserId();

      if (!currentUserId) {
        throw new Error(
          "Authentication required - cannot update personal expense without authenticated user"
        );
      }

      // ✅ SECURITY: Verify expense belongs to authenticated user
      const expenseRef = doc(db, "personalExpenses", expenseId);
      const expenseDoc = await getDoc(expenseRef);

      if (!expenseDoc.exists()) {
        throw new Error("Expense not found");
      }

      const expenseData = expenseDoc.data();
      if (expenseData.userId !== currentUserId) {
        console.error(
          "❌ SECURITY: Attempted to update expense for different user!",
          {
            expenseUserId: expenseData.userId,
            authenticatedUserId: currentUserId,
          }
        );
        throw new Error(
          "Security violation: Cannot update expense for another user"
        );
      }

      console.log("🔄 [finance] Updating personal expense:", expenseId, updates);
      await updateDoc(expenseRef, {
        ...updates,
        updatedAt: getSafeUpdatedAt(),
      });
      console.log("✅ [finance] Personal expense updated");
    } catch (error) {
      console.error("❌ [finance] Failed to update personal expense:", error);
      throw error;
    }
  },

  /**
   * Delete a personal expense
   */
  async deletePersonalExpense(expenseId: string): Promise<void> {
    try {
      // ✅ SECURITY: Validate user authentication
      const authUtils = await import("../../utils/authUtils");
      const currentUserId = authUtils.getCurrentUserId();

      if (!currentUserId) {
        throw new Error(
          "Authentication required - cannot delete personal expense without authenticated user"
        );
      }

      // ✅ SECURITY: Verify expense belongs to authenticated user
      const expenseRef = doc(db, "personalExpenses", expenseId);
      const expenseDoc = await getDoc(expenseRef);

      if (!expenseDoc.exists()) {
        throw new Error("Expense not found");
      }

      const expenseData = expenseDoc.data();
      if (expenseData.userId !== currentUserId) {
        throw new Error(
          "Security violation: Cannot delete expense for another user"
        );
      }

      console.log("🔄 [finance] Deleting personal expense:", expenseId);
      await deleteDoc(expenseRef);
      console.log("✅ [finance] Personal expense deleted");
    } catch (error) {
      console.error("❌ [finance] Failed to delete personal expense:", error);
      throw error;
    }
  },

  /**
   * Get personal expenses for a user
   */
  async getPersonalExpenses(userId: string): Promise<PersonalExpense[]> {
    try {
      console.log("🔄 [finance] Getting personal expenses for user:", userId);
      const expensesRef = collection(db, "personalExpenses");
      const q = query(
        expensesRef,
        where("userId", "==", userId),
        orderBy("date", "desc"),
        limit(HARD_FETCH_LIMIT)
      );

      const querySnapshot = await getDocs(q);
      const expenses: PersonalExpense[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        expenses.push({
          id: doc.id,
          ...data,
        } as PersonalExpense);
      });

      console.log("✅ [finance] Personal expenses retrieved:", expenses.length);
      return expenses;
    } catch (error) {
      console.error("❌ [finance] Failed to get personal expenses:", error);
      return [];
    }
  },

  // ===== BUDGET OPERATIONS =====

  /**
   * Create a budget
   */
  async createBudget(
    budget: Partial<Budget> & {
      category: string;
      limit: number;
      currency: string;
      userId: string;
    }
  ): Promise<string> {
    try {
      console.log("🔄 [finance] Creating budget:", budget);
      const budgetsRef = collection(db, "budgets");
      const docRef = await addDoc(
        budgetsRef,
        sanitizeForFirestore({
          ...budget,
          createdAt: getSafeCreatedAt(),
        })
      );
      console.log("✅ [finance] Budget created:", docRef.id);
      return docRef.id;
    } catch (error) {
      console.error("❌ [finance] Failed to create budget:", error);
      throw error;
    }
  },

  /**
   * Update a budget
   */
  async updateBudget(budgetId: string, updates: Partial<Budget>): Promise<void> {
    try {
      console.log("🔄 [finance] Updating budget:", budgetId, updates);
      const budgetRef = doc(db, "budgets", budgetId);
      await updateDoc(budgetRef, {
        ...updates,
        updatedAt: getSafeUpdatedAt(),
      });
      console.log("✅ [finance] Budget updated");
    } catch (error) {
      console.error("❌ [finance] Failed to update budget:", error);
      throw error;
    }
  },

  /**
   * Delete a budget
   */
  async deleteBudget(budgetId: string): Promise<void> {
    try {
      console.log("🔄 [finance] Deleting budget:", budgetId);
      const budgetRef = doc(db, "budgets", budgetId);
      await deleteDoc(budgetRef);
      console.log("✅ [finance] Budget deleted");
    } catch (error) {
      console.error("❌ [finance] Failed to delete budget:", error);
      throw error;
    }
  },

  /**
   * Get budgets for a user
   */
  async getBudgets(userId: string): Promise<Budget[]> {
    try {
      console.log("🔄 [finance] Getting budgets for user:", userId);
      const budgetsRef = collection(db, "budgets");
      const q = query(
        budgetsRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc"),
        limit(HARD_FETCH_LIMIT)
      );

      const querySnapshot = await getDocs(q);
      const budgets: Budget[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        budgets.push({
          id: doc.id,
          ...data,
        } as Budget);
      });

      console.log("✅ [finance] Budgets retrieved:", budgets.length);
      return budgets;
    } catch (error) {
      console.error("❌ [finance] Failed to get budgets:", error);
      return [];
    }
  },

  // ===== FINANCIAL GOAL OPERATIONS =====

  /**
   * Create a financial goal
   */
  async createFinancialGoal(
    goal: Partial<FinancialGoal> & {
      title: string;
      targetAmount: number;
      currency: string;
      userId: string;
    }
  ): Promise<string> {
    try {
      console.log("🔄 [finance] Creating financial goal:", goal);
      const goalsRef = collection(db, "financialGoals");
      const docRef = await addDoc(
        goalsRef,
        sanitizeForFirestore({
          ...goal,
          createdAt: getSafeCreatedAt(),
        })
      );
      console.log("✅ [finance] Financial goal created:", docRef.id);
      return docRef.id;
    } catch (error) {
      console.error("❌ [finance] Failed to create financial goal:", error);
      throw error;
    }
  },

  /**
   * Update a financial goal
   */
  async updateFinancialGoal(
    goalId: string,
    updates: Partial<FinancialGoal>
  ): Promise<void> {
    try {
      console.log("🔄 [finance] Updating financial goal:", goalId, updates);
      const goalRef = doc(db, "financialGoals", goalId);
      await updateDoc(goalRef, {
        ...updates,
        updatedAt: getSafeUpdatedAt(),
      });
      console.log("✅ [finance] Financial goal updated");
    } catch (error) {
      console.error("❌ [finance] Failed to update financial goal:", error);
      throw error;
    }
  },

  /**
   * Delete a financial goal
   */
  async deleteFinancialGoal(goalId: string): Promise<void> {
    try {
      console.log("🔄 [finance] Deleting financial goal:", goalId);
      const goalRef = doc(db, "financialGoals", goalId);
      await deleteDoc(goalRef);
      console.log("✅ [finance] Financial goal deleted");
    } catch (error) {
      console.error("❌ [finance] Failed to delete financial goal:", error);
      throw error;
    }
  },

  /**
   * Get financial goals for a user
   */
  async getFinancialGoals(userId: string): Promise<FinancialGoal[]> {
    try {
      console.log("🔄 [finance] Getting financial goals for user:", userId);
      const goalsRef = collection(db, "financialGoals");
      const q = query(
        goalsRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc"),
        limit(HARD_FETCH_LIMIT)
      );

      const querySnapshot = await getDocs(q);
      const goals: FinancialGoal[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        goals.push({
          id: doc.id,
          ...data,
        } as FinancialGoal);
      });

      console.log("✅ [finance] Financial goals retrieved:", goals.length);
      return goals;
    } catch (error) {
      console.error("❌ [finance] Failed to get financial goals:", error);
      return [];
    }
  },

  /**
   * Subscribe to personal expenses for a user
   */
  onPersonalExpensesChange(
    userId: string,
    callback: (expenses: PersonalExpense[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    if (!userId) {
      console.warn("⚠️ [finance] onPersonalExpensesChange called without userId");
      return () => {};
    }

    const expensesRef = collection(db, "personalExpenses");
    const q = query(expensesRef, where("userId", "==", userId), orderBy("createdAt", "desc"));

    return onSnapshot(
      q,
      (snapshot) => {
        const expenses: PersonalExpense[] = snapshot.docs.map((docSnapshot) => {
          const data = docSnapshot.data();
          const expense = normalizeTimestamps({ id: docSnapshot.id, ...data }, [
            "date",
            "createdAt",
            "recurringPattern.endDate",
            "recurringPattern.nextDueDate",
          ]) as PersonalExpense;
          return expense;
        });
        callback(expenses);
      },
      (error) => {
        console.error("❌ [finance] Personal expenses listener error:", error);
        onError?.(error);
      }
    );
  },

  /**
   * Subscribe to budgets for a user
   */
  onBudgetsChange(
    userId: string,
    callback: (budgets: Budget[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    if (!userId) {
      console.warn("⚠️ [finance] onBudgetsChange called without userId");
      return () => {};
    }

    const budgetsRef = collection(db, "budgets");
    const q = query(budgetsRef, where("userId", "==", userId), orderBy("createdAt", "desc"));

    return onSnapshot(
      q,
      (snapshot) => {
        const budgets: Budget[] = snapshot.docs.map((docSnapshot) => {
          const data = docSnapshot.data();
          const budget = normalizeTimestamps({ id: docSnapshot.id, ...data }, [
            "createdAt",
            "updatedAt",
          ]) as Budget;
          return budget;
        });
        callback(budgets);
      },
      (error) => {
        console.error("❌ [finance] Budgets listener error:", error);
        onError?.(error);
      }
    );
  },

  /**
   * Subscribe to financial goals for a user
   */
  onFinancialGoalsChange(
    userId: string,
    callback: (goals: FinancialGoal[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    if (!userId) {
      console.warn("⚠️ [finance] onFinancialGoalsChange called without userId");
      return () => {};
    }

    const goalsRef = collection(db, "financialGoals");
    const q = query(goalsRef, where("userId", "==", userId), orderBy("createdAt", "desc"));

    return onSnapshot(
      q,
      (snapshot) => {
        const goals: FinancialGoal[] = snapshot.docs.map((docSnapshot) => {
          const data = docSnapshot.data();
          const goal = normalizeTimestamps({ id: docSnapshot.id, ...data }, [
            "createdAt",
            "updatedAt",
            "targetDate",
          ]) as FinancialGoal;
          return goal;
        });
        callback(goals);
      },
      (error) => {
        console.error("❌ [finance] Financial goals listener error:", error);
        onError?.(error);
      }
    );
  },
};

