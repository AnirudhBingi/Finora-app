import { useState, useMemo, useCallback } from 'react';
import { PersonalExpense } from '../../types';
import { usePersonalFinanceStore } from '../../state/stores/usePersonalFinanceStore';
import { useUIStore } from '../../state/useUIStore';
import { ExpenseFilters } from '../ExpenseSearchFilter';

interface UseTransactionManagerProps {
  userId: string;
  isHomeCountry: boolean;
  personalExpenses: PersonalExpense[];
}

export const useTransactionManager = ({ userId, isHomeCountry, personalExpenses }: UseTransactionManagerProps) => {
  const { deletePersonalExpense } = usePersonalFinanceStore();
  const { showConfirm } = useUIStore();
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFilters, setSearchFilters] = useState<ExpenseFilters>({
    categories: [],
    dateRange: "all",
    amountRange: "all",
    type: "all"
  });

  // Filtered expenses with uniqueness
  const userExpenses = useMemo(() => {
    // First filter by user
    let filtered = personalExpenses.filter((e) => e && e.userId === userId);
    
    // Then filter by currency mode if available
    // If isHomeCountry is true, show home country expenses
    // If isHomeCountry is false, show local expenses
    // If no isHomeCountry field exists, show all expenses (fallback for existing data)
    filtered = filtered.filter((e) => {
      // If the expense doesn't have isHomeCountry field, include it (fallback for existing data)
      if (e.isHomeCountry === undefined || e.isHomeCountry === null) {
        console.log('🔍 Expense without isHomeCountry field:', e.title, 'including as fallback');
        return true;
      }
      // Otherwise, filter by the currency mode
      return e.isHomeCountry === isHomeCountry;
    });
    
    // Ensure uniqueness by id to prevent duplicate keys
    return filtered.filter((expense, index, self) => 
      index === self.findIndex(e => e.id === expense.id)
    );
  }, [personalExpenses, userId, isHomeCountry]);

  // Apply search and filters
  const filteredExpenses = useMemo(() => {
    let filtered = userExpenses;

    // Apply search query
    if (searchQuery) {
      filtered = filtered.filter(expense =>
        expense.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply filters
    if (searchFilters.categories.length > 0) {
      filtered = filtered.filter(expense => 
        searchFilters.categories.includes(expense.category)
      );
    }

    if (searchFilters.type !== "all") {
      filtered = filtered.filter(expense => expense.type === searchFilters.type);
    }

    if (searchFilters.dateRange !== "all") {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      filtered = filtered.filter(expense => {
        const expenseDate = new Date(expense.date);
        switch (searchFilters.dateRange) {
          case "today":
            return expenseDate.toDateString() === now.toDateString();
          case "week":
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return expenseDate >= weekAgo;
          case "month":
            return expenseDate >= startOfMonth && expenseDate <= endOfMonth;
          default:
            return true;
        }
      });
    }

    if (searchFilters.amountRange !== "all") {
      filtered = filtered.filter(expense => {
        const amount = expense.amount;
        switch (searchFilters.amountRange) {
          case "low":
            return amount < 50;
          case "medium":
            return amount >= 50 && amount < 200;
          case "high":
            return amount >= 200;
          case "custom": {
            const min = searchFilters.customMinAmount ?? 0;
            const max = searchFilters.customMaxAmount ?? Number.MAX_SAFE_INTEGER;
            return amount >= min && amount <= max;
          }
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [userExpenses, searchQuery, searchFilters]);

  // Transaction handlers
  const handleDeleteTransaction = useCallback((expense: PersonalExpense) => {
    showConfirm({
      title: "Delete Transaction",
      message: `Are you sure you want to delete "${expense.title}"?`,
      variant: "destructive",
      confirmText: "Delete",
      cancelText: "Cancel",
      onConfirm: () => deletePersonalExpense(expense.id),
    });
  }, [showConfirm, deletePersonalExpense]);

  // Clear search and filters
  const clearSearchAndFilters = useCallback(() => {
    setSearchQuery("");
    setSearchFilters({
      categories: [],
      dateRange: "all",
      amountRange: "all",
      type: "all"
    });
  }, []);

  return {
    // State
    searchQuery,
    searchFilters,
    userExpenses,
    filteredExpenses,
    
    // Actions
    setSearchQuery,
    setSearchFilters,
    handleDeleteTransaction,
    clearSearchAndFilters,
  };
};
