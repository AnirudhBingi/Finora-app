/**
 * Common type definitions
 * 
 * @module types/common
 */

export interface Currency {
  code: string;
  symbol: string;
  name: string;
  exchangeRate: number; // Relative to USD
}

export interface AppSettings {
  primaryCurrency: string;
  homeCurrency: string;
  theme: 'light' | 'dark' | 'system';
  notifications: {
    expenses: boolean;
    chores: boolean;
    settlements: boolean;
  };
  language: string;
}

export interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  metadata?: {
    expenseId?: string;
    choreId?: string;
    actionPerformed?: string;
  };
}

