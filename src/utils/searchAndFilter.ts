/**
 * Search and Filter Utilities
 * 
 * Provides reusable search and filtering functions for various data types.
 * Includes debouncing, sorting, and filter presets.
 */

export interface FilterOption {
  id: string;
  label: string;
  value: any;
  icon?: string;
}

export interface SortOption {
  id: string;
  label: string;
  field: string;
  direction: 'asc' | 'desc';
}

export interface DateRange {
  start: Date;
  end: Date;
}

export interface AmountRange {
  min: number;
  max: number;
}

export interface SearchFilters {
  query?: string;
  categories?: string[];
  status?: string[];
  dateRange?: DateRange;
  amountRange?: AmountRange;
  groupId?: string;
  userId?: string;
  assignees?: string[]; // Multi-select assignee filter
  [key: string]: any;
}

/**
 * Debounce function for search input
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

/**
 * Search text in multiple fields
 */
export function searchInFields<T>(
  items: T[],
  query: string,
  fields: (keyof T)[]
): T[] {
  if (!query.trim()) return items;

  const lowerQuery = query.toLowerCase();
  return items.filter((item) =>
    fields.some((field) => {
      const value = item[field];
      if (value === null || value === undefined) return false;
      return String(value).toLowerCase().includes(lowerQuery);
    })
  );
}

/**
 * Filter by categories
 */
export function filterByCategories<T>(
  items: T[],
  categories: string[],
  categoryField: keyof T = 'category' as keyof T
): T[] {
  if (categories.length === 0) return items;
  return items.filter((item) => {
    const itemCategory = item[categoryField];
    return categories.includes(String(itemCategory));
  });
}

/**
 * Filter by status
 */
export function filterByStatus<T>(
  items: T[],
  statuses: string[],
  statusField: keyof T = 'status' as keyof T
): T[] {
  if (statuses.length === 0) return items;
  return items.filter((item) => {
    const itemStatus = item[statusField];
    return statuses.includes(String(itemStatus));
  });
}

/**
 * Filter by date range
 */
export function filterByDateRange<T>(
  items: T[],
  dateRange: DateRange,
  dateField: keyof T = 'date' as keyof T
): T[] {
  return items.filter((item) => {
    const itemDate = item[dateField];
    if (!itemDate) return false;

    const date = itemDate instanceof Date 
      ? itemDate 
      : new Date(itemDate as any);
    
    return date >= dateRange.start && date <= dateRange.end;
  });
}

/**
 * Filter by amount range
 */
export function filterByAmountRange<T>(
  items: T[],
  amountRange: AmountRange,
  amountField: keyof T = 'amount' as keyof T
): T[] {
  return items.filter((item) => {
    const amount = Number(item[amountField]) || 0;
    return amount >= amountRange.min && amount <= amountRange.max;
  });
}

/**
 * Filter by group ID
 */
export function filterByGroup<T>(
  items: T[],
  groupId: string,
  groupField: keyof T = 'groupId' as keyof T
): T[] {
  if (!groupId) return items;
  return items.filter((item) => String(item[groupField]) === groupId);
}

/**
 * Sort items by field
 */
export function sortItems<T>(
  items: T[],
  field: keyof T,
  direction: 'asc' | 'desc' = 'asc'
): T[] {
  return [...items].sort((a, b) => {
    const aValue = a[field];
    const bValue = b[field];

    // Handle null/undefined
    if (aValue === null || aValue === undefined) return 1;
    if (bValue === null || bValue === undefined) return -1;

    // Handle dates
    if (aValue instanceof Date && bValue instanceof Date) {
      return direction === 'asc'
        ? aValue.getTime() - bValue.getTime()
        : bValue.getTime() - aValue.getTime();
    }

    // Handle numbers
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return direction === 'asc' ? aValue - bValue : bValue - aValue;
    }

    // Handle strings
    const aStr = String(aValue).toLowerCase();
    const bStr = String(bValue).toLowerCase();
    
    if (direction === 'asc') {
      return aStr.localeCompare(bStr);
    } else {
      return bStr.localeCompare(aStr);
    }
  });
}

/**
 * Apply multiple filters
 */
export function applyFilters<T>(
  items: T[],
  filters: SearchFilters,
  config: {
    searchFields?: (keyof T)[];
    categoryField?: keyof T;
    statusField?: keyof T;
    dateField?: keyof T;
    amountField?: keyof T;
    groupField?: keyof T;
  } = {}
): T[] {
  let filtered = [...items];

  // Search query
  if (filters.query && config.searchFields) {
    filtered = searchInFields(filtered, filters.query, config.searchFields);
  }

  // Categories
  if (filters.categories && filters.categories.length > 0) {
    filtered = filterByCategories(
      filtered,
      filters.categories,
      config.categoryField
    );
  }

  // Status
  if (filters.status && filters.status.length > 0) {
    filtered = filterByStatus(filtered, filters.status, config.statusField);
  }

  // Date range
  if (filters.dateRange) {
    filtered = filterByDateRange(filtered, filters.dateRange, config.dateField);
  }

  // Amount range
  if (filters.amountRange) {
    filtered = filterByAmountRange(
      filtered,
      filters.amountRange,
      config.amountField
    );
  }

  // Group ID
  if (filters.groupId) {
    filtered = filterByGroup(filtered, filters.groupId, config.groupField);
  }

  return filtered;
}

/**
 * Get common sort options for expenses
 */
export function getExpenseSortOptions(): SortOption[] {
  return [
    { id: 'date_desc', label: 'Newest First', field: 'date', direction: 'desc' },
    { id: 'date_asc', label: 'Oldest First', field: 'date', direction: 'asc' },
    { id: 'amount_desc', label: 'Highest Amount', field: 'amount', direction: 'desc' },
    { id: 'amount_asc', label: 'Lowest Amount', field: 'amount', direction: 'asc' },
    { id: 'title_asc', label: 'Title A-Z', field: 'title', direction: 'asc' },
    { id: 'title_desc', label: 'Title Z-A', field: 'title', direction: 'desc' },
  ];
}

/**
 * Get common sort options for chores
 */
export function getChoreSortOptions(): SortOption[] {
  return [
    { id: 'dueDate_asc', label: 'Due Date (Earliest)', field: 'dueDate', direction: 'asc' },
    { id: 'dueDate_desc', label: 'Due Date (Latest)', field: 'dueDate', direction: 'desc' },
    { id: 'createdAt_desc', label: 'Newest First', field: 'createdAt', direction: 'desc' },
    { id: 'points_desc', label: 'Highest Points', field: 'points', direction: 'desc' },
    { id: 'title_asc', label: 'Title A-Z', field: 'title', direction: 'asc' },
  ];
}

/**
 * Get date range presets
 */
export function getDateRangePresets(): { id: string; label: string; getRange: () => DateRange }[] {
  return [
    {
      id: 'today',
      label: 'Today',
      getRange: () => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        return { start: today, end };
      },
    },
    {
      id: 'this_week',
      label: 'This Week',
      getRange: () => {
        const today = new Date();
        const start = new Date(today);
        start.setDate(today.getDate() - today.getDay());
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        return { start, end };
      },
    },
    {
      id: 'this_month',
      label: 'This Month',
      getRange: () => {
        const today = new Date();
        const start = new Date(today.getFullYear(), today.getMonth(), 1);
        start.setHours(0, 0, 0, 0);
        const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        end.setHours(23, 59, 59, 999);
        return { start, end };
      },
    },
    {
      id: 'last_30_days',
      label: 'Last 30 Days',
      getRange: () => {
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        const start = new Date(end);
        start.setDate(start.getDate() - 30);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      },
    },
    {
      id: 'last_3_months',
      label: 'Last 3 Months',
      getRange: () => {
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        const start = new Date(end);
        start.setMonth(start.getMonth() - 3);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      },
    },
    {
      id: 'last_year',
      label: 'Last Year',
      getRange: () => {
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        const start = new Date(end);
        start.setFullYear(start.getFullYear() - 1);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      },
    },
  ];
}

