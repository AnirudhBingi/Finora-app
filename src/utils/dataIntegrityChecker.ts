/**
 * Data Integrity Checker
 * 
 * Verifies data consistency and integrity:
 * - No duplicate expenses
 * - Correct balance calculations
 * - No orphaned data
 * - Data consistency checks
 * 
 * @module utils/dataIntegrityChecker
 */

import { devConsole } from './consoleCleanup';
import type { Expense, Balance, Group, User } from '../types';

export interface IntegrityCheckResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  details?: Record<string, any>;
}

export interface IntegrityCheckOptions {
  checkDuplicates?: boolean;
  checkBalances?: boolean;
  checkOrphaned?: boolean;
  checkConsistency?: boolean;
}

/**
 * Check for duplicate expenses
 */
export function checkDuplicateExpenses(expenses: Expense[]): IntegrityCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seen = new Map<string, Expense>();

  for (const expense of expenses) {
    if (!expense.id) {
      errors.push(`Expense missing ID: ${JSON.stringify(expense)}`);
      continue;
    }

    if (seen.has(expense.id)) {
      const existing = seen.get(expense.id)!;
      errors.push(
        `Duplicate expense ID: ${expense.id}. ` +
        `First: ${existing.title || 'Untitled'}, Second: ${expense.title || 'Untitled'}`
      );
    } else {
      seen.set(expense.id, expense);
    }

    // Check for duplicate signatures (same expense data)
    const signature = computeExpenseSignature(expense);
    const duplicateBySignature = Array.from(seen.values()).find(
      (e) => e.id !== expense.id && computeExpenseSignature(e) === signature
    );

    if (duplicateBySignature) {
      warnings.push(
        `Potential duplicate expense: "${expense.title}" (ID: ${expense.id}) ` +
        `matches "${duplicateBySignature.title}" (ID: ${duplicateBySignature.id})`
      );
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    details: {
      totalExpenses: expenses.length,
      uniqueIds: seen.size,
      duplicatesFound: expenses.length - seen.size,
    },
  };
}

/**
 * Check balance calculations
 */
export function checkBalanceCalculations(
  expenses: Expense[],
  balances: Balance[]
): IntegrityCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Calculate expected balances from expenses
  const expectedBalances = calculateBalancesFromExpenses(expenses);

  // Compare with actual balances
  for (const balance of balances) {
    const expected = expectedBalances[balance.userId];
    if (!expected) {
      warnings.push(`Balance exists for user ${balance.userId} but no expenses found`);
      continue;
    }

    // Check owes amounts
    for (const [userId, amount] of Object.entries(balance.owes)) {
      const expectedAmount = expected.owes[userId] || 0;
      const diff = Math.abs(amount - expectedAmount);
      
      if (diff > 0.01) { // Allow 1 cent tolerance for floating point
        errors.push(
          `Balance mismatch for user ${balance.userId} owes ${userId}: ` +
          `Expected ${expectedAmount.toFixed(2)}, got ${amount.toFixed(2)} (diff: ${diff.toFixed(2)})`
        );
      }
    }

    // Check owedBy amounts
    for (const [userId, amount] of Object.entries(balance.owedBy)) {
      const expectedAmount = expected.owedBy[userId] || 0;
      const diff = Math.abs(amount - expectedAmount);
      
      if (diff > 0.01) {
        errors.push(
          `Balance mismatch for user ${balance.userId} owed by ${userId}: ` +
          `Expected ${expectedAmount.toFixed(2)}, got ${amount.toFixed(2)} (diff: ${diff.toFixed(2)})`
        );
      }
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    details: {
      totalBalances: balances.length,
      checkedUsers: balances.length,
    },
  };
}

/**
 * Check for orphaned data
 */
export function checkOrphanedData(
  expenses: Expense[],
  groups: Group[],
  users: User[]
): IntegrityCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const groupIds = new Set(groups.map(g => g.id));
  const userIds = new Set(users.map(u => u.id));

  // Check expenses with invalid group IDs
  for (const expense of expenses) {
    if (expense.groupId && !groupIds.has(expense.groupId)) {
      errors.push(
        `Expense "${expense.title}" (ID: ${expense.id}) references non-existent group: ${expense.groupId}`
      );
    }

    // Check paidBy user exists
    if (expense.paidBy && !userIds.has(expense.paidBy)) {
      errors.push(
        `Expense "${expense.title}" (ID: ${expense.id}) has invalid paidBy user: ${expense.paidBy}`
      );
    }

    // Check splitBetween users exist
    if (expense.splitBetween) {
      for (const userId of expense.splitBetween) {
        if (!userIds.has(userId)) {
          warnings.push(
            `Expense "${expense.title}" (ID: ${expense.id}) includes non-existent user in splitBetween: ${userId}`
          );
        }
      }
    }
  }

  // Check groups with invalid members
  for (const group of groups) {
    if (group.members) {
      for (const memberId of group.members) {
        if (!userIds.has(memberId)) {
          warnings.push(
            `Group "${group.name}" (ID: ${group.id}) includes non-existent member: ${memberId}`
          );
        }
      }
    }

    if (group.createdBy && !userIds.has(group.createdBy)) {
      errors.push(
        `Group "${group.name}" (ID: ${group.id}) has invalid createdBy user: ${group.createdBy}`
      );
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    details: {
      expensesChecked: expenses.length,
      groupsChecked: groups.length,
      orphanedExpenses: errors.filter(e => e.includes('Expense')).length,
      orphanedGroups: errors.filter(e => e.includes('Group')).length,
    },
  };
}

/**
 * Check data consistency
 */
export function checkDataConsistency(
  expenses: Expense[],
  balances: Balance[],
  groups: Group[]
): IntegrityCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check expense amounts are positive
  for (const expense of expenses) {
    if (expense.amount && expense.amount <= 0) {
      errors.push(
        `Expense "${expense.title}" (ID: ${expense.id}) has invalid amount: ${expense.amount}`
      );
    }

    // Check split percentages sum to 100
    if (expense.splitMethod === 'percentage' && expense.splitPercentages) {
      const total = Object.values(expense.splitPercentages).reduce((sum, p) => sum + p, 0);
      if (Math.abs(total - 100) > 0.01) {
        errors.push(
          `Expense "${expense.title}" (ID: ${expense.id}) split percentages sum to ${total}% instead of 100%`
        );
      }
    }

    // Check split amounts sum to expense amount
    if (expense.splitMethod === 'custom' && expense.splitAmounts) {
      const total = Object.values(expense.splitAmounts).reduce((sum, a) => sum + a, 0);
      const diff = Math.abs(total - (expense.amount || 0));
      if (diff > 0.01) {
        errors.push(
          `Expense "${expense.title}" (ID: ${expense.id}) split amounts sum to ${total.toFixed(2)} ` +
          `but expense amount is ${expense.amount?.toFixed(2)} (diff: ${diff.toFixed(2)})`
        );
      }
    }
  }

  // Check balance symmetry (if A owes B $X, B should be owed $X by A)
  const balanceMap = new Map<string, Balance>();
  balances.forEach(b => balanceMap.set(b.userId, b));

  for (const balance of balances) {
    for (const [userId, amount] of Object.entries(balance.owes)) {
      const otherBalance = balanceMap.get(userId);
      if (otherBalance) {
        const otherOwes = otherBalance.owedBy[balance.userId] || 0;
        const diff = Math.abs(amount - otherOwes);
        if (diff > 0.01) {
          warnings.push(
            `Balance asymmetry: User ${balance.userId} owes ${userId} ${amount.toFixed(2)}, ` +
            `but ${userId} shows owed ${otherOwes.toFixed(2)} by ${balance.userId} (diff: ${diff.toFixed(2)})`
          );
        }
      }
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    details: {
      expensesChecked: expenses.length,
      balancesChecked: balances.length,
      groupsChecked: groups.length,
    },
  };
}

/**
 * Run comprehensive integrity check
 */
export async function runIntegrityCheck(
  data: {
    expenses: Expense[];
    balances: Balance[];
    groups: Group[];
    users: User[];
  },
  options: IntegrityCheckOptions = {}
): Promise<IntegrityCheckResult> {
  const {
    checkDuplicates = true,
    checkBalances = true,
    checkOrphaned = true,
    checkConsistency = true,
  } = options;

  const allErrors: string[] = [];
  const allWarnings: string[] = [];
  const details: Record<string, any> = {};

  devConsole.log('🔍 Starting data integrity check...');

  // Check duplicates
  if (checkDuplicates) {
    const result = checkDuplicateExpenses(data.expenses);
    allErrors.push(...result.errors);
    allWarnings.push(...result.warnings);
    details.duplicates = result.details;
  }

  // Check balances
  if (checkBalances) {
    const result = checkBalanceCalculations(data.expenses, data.balances);
    allErrors.push(...result.errors);
    allWarnings.push(...result.warnings);
    details.balances = result.details;
  }

  // Check orphaned data
  if (checkOrphaned) {
    const result = checkOrphanedData(data.expenses, data.groups, data.users);
    allErrors.push(...result.errors);
    allWarnings.push(...result.warnings);
    details.orphaned = result.details;
  }

  // Check consistency
  if (checkConsistency) {
    const result = checkDataConsistency(data.expenses, data.balances, data.groups);
    allErrors.push(...result.errors);
    allWarnings.push(...result.warnings);
    details.consistency = result.details;
  }

  const passed = allErrors.length === 0;

  if (passed) {
    devConsole.log('✅ Data integrity check passed');
  } else {
    devConsole.error(`❌ Data integrity check failed with ${allErrors.length} errors`);
  }

  if (allWarnings.length > 0) {
    devConsole.warn(`⚠️ Data integrity check found ${allWarnings.length} warnings`);
  }

  return {
    passed,
    errors: allErrors,
    warnings: allWarnings,
    details,
  };
}

/**
 * Helper: Compute expense signature for duplicate detection
 */
function computeExpenseSignature(expense: Expense): string {
  const splitBetween = [...(expense.splitBetween || [])].sort();
  return JSON.stringify({
    amount: expense.amount,
    paidBy: expense.paidBy,
    splitBetween,
    splitMethod: expense.splitMethod,
    date: expense.date?.toISOString(),
    title: expense.title,
  });
}

/**
 * Helper: Calculate balances from expenses
 */
function calculateBalancesFromExpenses(expenses: Expense[]): Record<string, Balance> {
  const balances: Record<string, Balance> = {};

  for (const expense of expenses) {
    if (expense.isDraft || !expense.paidBy || !expense.splitBetween) {
      continue;
    }

    const paidBy = expense.paidBy;
    const amount = expense.amount || 0;

    // Calculate individual amounts
    const participantCount = expense.splitBetween.length;
    const individualAmount = amount / participantCount;

    for (const userId of expense.splitBetween) {
      if (userId === paidBy) {
        continue; // Person who paid doesn't owe themselves
      }

      if (!balances[userId]) {
        balances[userId] = {
          userId,
          owes: {},
          owedBy: {},
        };
      }

      if (!balances[paidBy]) {
        balances[paidBy] = {
          userId: paidBy,
          owes: {},
          owedBy: {},
        };
      }

      // User owes the person who paid
      balances[userId].owes[paidBy] = (balances[userId].owes[paidBy] || 0) + individualAmount;
      
      // Person who paid is owed by the user
      balances[paidBy].owedBy[userId] = (balances[paidBy].owedBy[userId] || 0) + individualAmount;
    }
  }

  return balances;
}

