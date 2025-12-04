/**
 * @fileoverview Transaction Store
 * 
 * Manages transaction history and settlements.
 * Extracted from useExpenseStore.ts for modularity.
 * 
 * @module useTransactionStore
 * @version 2.0.0
 */

import { create } from "zustand";
import { Transaction } from "../../types";
import { listenerManager } from "../managers/ListenerManager";

interface TransactionState {
  transactions: Transaction[];
  loading: boolean;

  getTransactionHistory: (userId: string) => Transaction[];
  getTransactionsByType: (type: string) => Transaction[];
  getTransactionsByDateRange: (start: Date, end: Date) => Transaction[];
  subscribeToTransactions: (userId: string) => () => void;
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  loading: false,

  getTransactionHistory: (userId) => {
    const { transactions } = get();
    return transactions.filter(
      (t) => t.fromUserId === userId || t.toUserId === userId
    );
  },

  getTransactionsByType: (type) => {
    const { transactions } = get();
    return transactions.filter((t) => t.type === type);
  },

  getTransactionsByDateRange: (start, end) => {
    const { transactions } = get();
    return transactions.filter((t) => {
      const tDate = new Date(t.date);
      return tDate >= start && tDate <= end;
    });
  },

  subscribeToTransactions: (userId: string) => {
    return listenerManager.subscribe('transactions', (transactions: Transaction[]) => {
      set({ transactions });
    }, {
      debounce: true,
      debounceDelay: 300,
      priority: 'optional',
      autoCleanupAfter: 90000
    });
  },
}));

export default useTransactionStore;

