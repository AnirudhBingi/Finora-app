import { Expense, User, Group } from '../types';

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
  expenseCount: number;
}

/**
 * Safely retrieves a user's display name from a list of users
 * @param userId - The ID of the user to look up
 * @param users - Array of user objects to search through
 * @returns The user's name, or 'Unknown User' if not found
 */
export function getUserName(userId: string, users: User[]): string {
  const user = users.find(u => u.id === userId);
  return user ? user.name : 'Unknown User';
}

/**
 * Calculates individual amounts owed by each participant in an expense based on the split method
 * 
 * Supports three split methods:
 * - Equal: Divides amount equally among all participants
 * - Percentage: Each participant pays based on their assigned percentage
 * - Custom: Each participant pays a specific custom amount
 * 
 * @param expense - The expense object containing amount, split method, and participants
 * @returns Object mapping userId to the amount they owe
 * 
 * @example
 * // Equal split: $100 among 4 people = $25 each
 * calculateIndividualAmounts({ amount: 100, splitBetween: ['A', 'B', 'C', 'D'], splitMethod: 'equal' })
 * // Returns: { 'A': 25, 'B': 25, 'C': 25, 'D': 25 }
 * 
 * @example
 * // Percentage split: $100 with custom percentages
 * calculateIndividualAmounts({ 
 *   amount: 100, 
 *   splitBetween: ['A', 'B'], 
 *   splitMethod: 'percentage',
 *   splitPercentages: { 'A': 60, 'B': 40 }
 * })
 * // Returns: { 'A': 60, 'B': 40 }
 */
export function calculateIndividualAmounts(expense: Expense): { [userId: string]: number } {
  const individualAmounts: { [userId: string]: number } = {};

  // Safety check: ensure splitBetween exists and is an array
  if (!expense.splitBetween || !Array.isArray(expense.splitBetween) || expense.splitBetween.length === 0) {
    console.warn('⚠️ Expense missing valid splitBetween array:', expense.id);
    return individualAmounts;
  }

  // ✅ FIXED: For rideshare expenses, handle different ride types
  // - give_ride & community_post: Each passenger owes the FULL ride amount
  // - split_ride: Split equally among all participants (driver + passengers)
  const isRideShare = expense.isRideShare === true;
  const rideType = expense.rideDetails?.rideType;
  
  // CRITICAL: Check isRideShare FIRST before checking splitMethod
  // This ensures rideshare expenses always use rideshare logic, not default equal split
  if (isRideShare) {
    if (rideType === 'split_ride') {
      // Split ride: Equal split among all participants
      // ✅ FIXED: If driver is in splitBetween, they're included in the count
      // If driver is NOT in splitBetween, they don't pay (only passengers split)
      const driverId = expense.paidBy;
      const driverInSplit = expense.splitBetween.includes(driverId);
      const totalParticipants = driverInSplit 
        ? expense.splitBetween.length  // Driver is in splitBetween, so count them
        : expense.splitBetween.length + 1; // Driver not in splitBetween, but they paid, so add +1
      
      const splitAmount = expense.amount / totalParticipants;
      expense.splitBetween.forEach((userId) => {
        individualAmounts[userId] = splitAmount;
      });
      // If driver is not in splitBetween, they don't owe anything (they're the payer)
      // If driver is in splitBetween, they owe their share (but they're the payer, so net is 0)
    } else {
      // give_ride & community_post: Each person in splitBetween owes the FULL amount
      // This is the key difference - NOT split equally, but full amount per passenger
      expense.splitBetween.forEach((userId) => {
        individualAmounts[userId] = expense.amount; // Full amount for each passenger
      });
    }
    // Return early - don't fall through to default split logic
    return individualAmounts;
  }
  
  // Non-rideshare expenses use standard split methods
  if (expense.splitMethod === "percentage" && expense.splitPercentages) {
    expense.splitBetween.forEach((userId) => {
      const percentage = expense.splitPercentages![userId] || 0;
      individualAmounts[userId] = (expense.amount * percentage) / 100;
    });
  } else if (expense.splitMethod === "custom" && expense.splitAmounts) {
    expense.splitBetween.forEach((userId) => {
      individualAmounts[userId] = expense.splitAmounts![userId] || 0;
    });
  } else {
    // Default to equal split for regular expenses
    const splitAmount = expense.amount / expense.splitBetween.length;
    expense.splitBetween.forEach((userId) => {
      individualAmounts[userId] = splitAmount;
    });
  }

  return individualAmounts;
}

/**
 * Calculates all balances within a specific group for the current user
 * 
 * This function:
 * 1. Filters expenses to only those in the specified group
 * 2. Calculates what others owe the current user (totalOwed)
 * 3. Calculates what the current user owes to others (totalOwing)
 * 4. Provides detailed per-person balances
 * 5. Computes net balance (owed - owing)
 * 
 * @param group - The group to calculate balances for
 * @param expenses - All expenses in the system (will be filtered to this group)
 * @param users - Array of all users (for name lookup)
 * @param currentUserId - The ID of the user viewing balances
 * @returns GroupBalance object containing all balance details
 * 
 * @example
 * // In a group with 3 people, if current user paid $90 split 3 ways:
 * // Others owe them $30 each = $60 total owed
 * calculateGroupBalances(group, expenses, users, 'user123')
 * // Returns: { totalOwed: 60, totalOwing: 0, netBalance: 60, ... }
 */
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
    .filter(exp => exp.groupId === group.id && !exp.isDraft && exp.splitBetween && Array.isArray(exp.splitBetween))
    .forEach(exp => {
      // Calculate individual share based on split method
      const individualAmounts = calculateIndividualAmounts(exp);

      if (exp.paidBy === currentUserId) {
        exp.splitBetween.forEach(userId => {
          if (userId !== currentUserId) {
            const share = individualAmounts[userId] || 0;
            detailedBalances[userId] = (detailedBalances[userId] || 0) + share;
            totalOwed += share;
          }
        });
      } else if (exp.splitBetween.includes(currentUserId)) {
        const share = individualAmounts[currentUserId] || 0;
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

/**
 * Calculates comprehensive friend balances across all contexts
 * 
 * Aggregates balances from three sources:
 * 1. **Direct expenses** - One-on-one expenses not in any group
 * 2. **Group expenses** - Expenses in shared groups
 * 3. **Rideshare expenses** - Transportation/ride-related expenses
 * 
 * For each friend, computes:
 * - Net balance (positive = friend owes you, negative = you owe friend)
 * - Last transaction date
 * - Total expense count
 * 
 * @param expenses - All expenses in the system
 * @param friends - Array of friend users to calculate balances for
 * @param groups - All groups (to check shared memberships)
 * @param currentUserId - The ID of the user viewing balances
 * @returns Array of FriendBalance objects, one per friend with non-zero balance
 * 
 * @example
 * // If friend owes you $30 from dinner and you owe them $20 from ride:
 * // Net balance = +$10 (they owe you $10)
 * calculateFriendBalances(expenses, friends, groups, 'user123')
 * // Returns: [{ friendId: 'friend1', balance: 10, lastTransaction: Date, expenseCount: 2 }]
 */
export function calculateFriendBalances(
  expenses: Expense[],
  friends: User[],
  groups: Group[],
  currentUserId: string
): FriendBalance[] {
  const friendBalances: { [friendId: string]: { balance: number; lastDate: Date | null; expenseCount: number } } = {};

  // For each friend, aggregate all balances (direct, group, rideshare)
  friends.forEach(friend => {
    let balance = 0;
    let lastDate: Date | null = null;
    let expenseCount = 0;

    // Track expense IDs to prevent double-counting
    const processedExpenseIds = new Set<string>();
    
    // 1. Direct (non-group) expenses (includes rideshare expenses without groups)
    expenses
      .filter(exp => 
        !exp.groupId && 
        !exp.isDraft && 
        exp.splitBetween && 
        Array.isArray(exp.splitBetween) && 
        exp.splitBetween.includes(friend.id) && 
        (exp.splitBetween.includes(currentUserId) || exp.paidBy === currentUserId || exp.paidBy === friend.id)
      )
      .forEach(exp => {
        const individualAmounts = calculateIndividualAmounts(exp);
        const share = individualAmounts[currentUserId] || 0;
        const expDate = new Date(exp.date);
        expenseCount++;
        processedExpenseIds.add(exp.id); // Mark as processed
        
        if (exp.paidBy === currentUserId) {
          balance += individualAmounts[friend.id] || 0;
        } else if (exp.paidBy === friend.id) {
          balance -= share;
        }
        if (!lastDate || expDate > lastDate) lastDate = expDate;
      });

    // 2. Group expenses
    groups.forEach(group => {
      // Only consider groups where both user and friend are members
      if (group.members.includes(currentUserId) && group.members.includes(friend.id)) {
        expenses
          .filter(exp => 
            exp.groupId === group.id && 
            !exp.isDraft && 
            exp.splitBetween && 
            Array.isArray(exp.splitBetween) && 
            (exp.splitBetween.includes(currentUserId) || exp.paidBy === currentUserId) && 
            (exp.splitBetween.includes(friend.id) || exp.paidBy === friend.id)
          )
          .forEach(exp => {
            const individualAmounts = calculateIndividualAmounts(exp);
            const expDate = new Date(exp.date);
            expenseCount++;
            processedExpenseIds.add(exp.id); // Mark as processed
            
            // If currentUser paid, friend is in split
            if (exp.paidBy === currentUserId && exp.splitBetween.includes(friend.id)) {
              balance += individualAmounts[friend.id] || 0;
            }
            // If friend paid, currentUser is in split
            if (exp.paidBy === friend.id && exp.splitBetween.includes(currentUserId)) {
              balance -= individualAmounts[currentUserId] || 0;
            }
            if (!lastDate || expDate > lastDate) lastDate = expDate;
          });
      }
    });

    // 3. Rideshare expenses - Only count rideshare expenses that weren't already counted in sections 1 & 2
    // This prevents double-counting rideshare expenses that are in groups or direct expenses
    const alreadyCountedExpenseIds = new Set<string>();
    expenses
      .filter(exp => 
        (exp.isRideShare || 
         exp.category === 'transportation' || 
         exp.title?.toLowerCase().includes('ride') ||
         exp.title?.toLowerCase().includes('uber') ||
         exp.title?.toLowerCase().includes('lyft') ||
         exp.title?.toLowerCase().includes('taxi')) &&
        !exp.isDraft && 
        exp.splitBetween && 
        Array.isArray(exp.splitBetween) && 
        exp.splitBetween.includes(friend.id) && 
        (exp.splitBetween.includes(currentUserId) || exp.paidBy === currentUserId || exp.paidBy === friend.id) &&
        !processedExpenseIds.has(exp.id) // ✅ FIXED: Don't double-count expenses already processed in sections 1 & 2
      )
      .forEach(exp => {
        const individualAmounts = calculateIndividualAmounts(exp);
        const share = individualAmounts[currentUserId] || 0;
        const expDate = new Date(exp.date);
        expenseCount++;
        
        if (exp.paidBy === currentUserId) {
          balance += individualAmounts[friend.id] || 0;
        } else if (exp.paidBy === friend.id) {
          balance -= share;
        }
        if (!lastDate || expDate > lastDate) lastDate = expDate;
      });

    if (balance !== 0 || lastDate || expenseCount > 0) {
      friendBalances[friend.id] = { balance, lastDate, expenseCount };
    }
  });

  return Object.entries(friendBalances).map(([friendId, data]) => ({
    friendId,
    friendName: getUserName(friendId, friends),
    balance: data.balance,
    lastTransaction: data.lastDate || new Date(),
    expenseCount: data.expenseCount
  }));
}

/**
 * Aggregates total balances from all groups and friends into a single summary
 * 
 * @param groupBalances - Array of balance calculations for each group
 * @param friendBalances - Array of balance calculations for each friend
 * @returns Combined BalanceCalculation with grand totals
 */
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

/**
 * Validates that an expense has all required fields populated correctly
 * 
 * Checks for:
 * - Valid ID
 * - Non-empty title
 * - Positive amount
 * - Currency specified
 * - Valid payer ID
 * - At least one participant
 * - Valid date
 * 
 * @param expense - The expense object to validate
 * @returns true if expense is valid, false otherwise
 */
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

/**
 * Extracts all unique user IDs involved in a list of expenses
 * 
 * Includes both payers and participants from all expenses
 * 
 * @param expenses - Array of expenses to analyze
 * @returns Array of unique user IDs
 */
export function getAllUsersInExpenses(expenses: Expense[]): string[] {
  const users = new Set<string>();
  expenses.forEach(exp => {
    users.add(exp.paidBy);
    if (exp.splitBetween && Array.isArray(exp.splitBetween)) {
      exp.splitBetween.forEach(id => users.add(id));
    }
  });
  return Array.from(users);
} 