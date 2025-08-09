import { Expense, User, Group } from '../types/index';

// Interfaces for balance calculations
export interface BalanceCalculation {
  totalOwed: number;
  totalOwing: number;
  netBalance: number;
  detailedBalances: { [userId: string]: number };
}

export interface GroupBalance extends BalanceCalculation {
  groupId: string;
  groupName: string;
  members: string[];
}

export interface FriendBalance {
  friendId: string;
  friendName: string;
  balance: number;
  lastTransaction: Date;
}

// Utility to get user name safely
export function getUserName(userId: string, users: User[]): string {
  const user = users.find(u => u.id === userId);
  return user ? user.name : 'Unknown User';
}

// Calculate balances for a specific group
export function calculateGroupBalances(
  group: Group,
  expenses: Expense[],
  users: User[],
  currentUserId: string
): GroupBalance {
  let totalOwed = 0;
  let totalOwing = 0;
  const detailedBalances: { [userId: string]: number } = {};

  expenses
    .filter(exp => exp.groupId === group.id && !exp.isDraft)
    .forEach(exp => {
      const splitCount = exp.splitBetween.length;
      const share = exp.amount / splitCount;

      if (exp.paidBy === currentUserId) {
        exp.splitBetween.forEach(userId => {
          if (userId !== currentUserId) {
            detailedBalances[userId] = (detailedBalances[userId] || 0) + share;
            totalOwed += share;
          }
        });
      } else if (exp.splitBetween.includes(currentUserId)) {
        detailedBalances[exp.paidBy] = (detailedBalances[exp.paidBy] || 0) - share;
        totalOwing += share;
      }
    });

  return {
    groupId: group.id,
    groupName: group.name,
    members: group.members,
    totalOwed,
    totalOwing,
    netBalance: totalOwed - totalOwing,
    detailedBalances
  };
}

// Calculate balances for friends (all contexts: direct, group, rideshare)
export function calculateFriendBalances(
  expenses: Expense[],
  friends: User[],
  groups: Group[],
  currentUserId: string
): FriendBalance[] {
  const friendBalances: { [friendId: string]: { balance: number; lastDate: Date | null } } = {};

  // For each friend, aggregate all balances (direct, group, rideshare)
  friends.forEach(friend => {
    let balance = 0;
    let lastDate: Date | null = null;

    // 1. Direct (non-group) expenses
    expenses
      .filter(exp => !exp.groupId && !exp.isDraft && exp.splitBetween.includes(friend.id) && (exp.splitBetween.includes(currentUserId) || exp.paidBy === currentUserId || exp.paidBy === friend.id))
      .forEach(exp => {
        const splitCount = exp.splitBetween.length;
        const share = exp.amount / splitCount;
        const expDate = new Date(exp.date);
        if (exp.paidBy === currentUserId) {
          balance += share;
        } else if (exp.paidBy === friend.id) {
          balance -= share;
        }
        if (!lastDate || expDate > lastDate) lastDate = expDate;
      });

    // 2. Group and rideshare expenses (treat rideshare as group or tag)
    groups.forEach(group => {
      // Only consider groups where both user and friend are members
      if (group.members.includes(currentUserId) && group.members.includes(friend.id)) {
        expenses
          .filter(exp => exp.groupId === group.id && !exp.isDraft && (exp.splitBetween.includes(currentUserId) || exp.paidBy === currentUserId) && (exp.splitBetween.includes(friend.id) || exp.paidBy === friend.id))
          .forEach(exp => {
            const splitCount = exp.splitBetween.length;
            const share = exp.amount / splitCount;
            const expDate = new Date(exp.date);
            // If currentUser paid, friend is in split
            if (exp.paidBy === currentUserId && exp.splitBetween.includes(friend.id)) {
              balance += share;
            }
            // If friend paid, currentUser is in split
            if (exp.paidBy === friend.id && exp.splitBetween.includes(currentUserId)) {
              balance -= share;
            }
            if (!lastDate || expDate > lastDate) lastDate = expDate;
          });
      }
    });

    if (balance !== 0 || lastDate) {
      friendBalances[friend.id] = { balance, lastDate };
    }
  });

  return Object.entries(friendBalances).map(([friendId, data]) => ({
    friendId,
    friendName: getUserName(friendId, friends),
    balance: data.balance,
    lastTransaction: data.lastDate || new Date()
  }));
}

// Calculate total balances across all
export function calculateTotalBalances(
  groupBalances: GroupBalance[],
  friendBalances: FriendBalance[]
): BalanceCalculation {
  let totalOwed = 0;
  let totalOwing = 0;

  groupBalances.forEach(gb => {
    totalOwed += gb.totalOwed;
    totalOwing += gb.totalOwing;
  });

  friendBalances.forEach(fb => {
    if (fb.balance > 0) totalOwed += fb.balance;
    else totalOwing += Math.abs(fb.balance);
  });

  return {
    totalOwed,
    totalOwing,
    netBalance: totalOwed - totalOwing,
    detailedBalances: {} // Combine if needed
  };
}

// Validation utility
export function validateExpenseData(expense: Expense): boolean {
  return !!(
    expense.id &&
    expense.title &&
    expense.amount > 0 &&
    expense.currency &&
    expense.paidBy &&
    expense.splitBetween.length > 0 &&
    expense.date
  );
}

// Get all unique users from expenses
export function getAllUsersInExpenses(expenses: Expense[]): string[] {
  const users = new Set<string>();
  expenses.forEach(exp => {
    users.add(exp.paidBy);
    exp.splitBetween.forEach(id => users.add(id));
  });
  return Array.from(users);
} 