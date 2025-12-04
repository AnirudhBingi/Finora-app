/**
 * Transaction-related type definitions
 * 
 * @module types/transaction
 */

export interface Transaction {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  currency: string;
  description: string;
  date: Date;
  type: 'settlement' | 'expense' | 'ride' | 'chore_reward';
}

