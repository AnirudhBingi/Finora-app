/**
 * AI Service Module
 * Handles AI chat, confirmations, coaching insights, and bill split calculations
 */

import type { 
  Unsubscribe, 
  AIConfirmationRequest, 
  EnhancedAIResponse, 
  EnhancedAIChatOptions,
  ConversationMessage 
} from '../types';
import { createTelemetry } from '../utils';

const confirmationListeners = new Set<(request: AIConfirmationRequest | null) => void>();

export const aiService = {
  confirmations: {
    subscribe(listener: (request: AIConfirmationRequest | null) => void): Unsubscribe {
      confirmationListeners.add(listener);
      listener(null);
      return () => confirmationListeners.delete(listener);
    },
    getRecentHistory(limit = 5): AIConfirmationRequest[] {
      return Array.from({ length: limit }).map((_, index) => ({
        id: `history_${index}`,
        type: 'noop'
      }));
    }
  },
  telemetry: createTelemetry(),
  /**
   * Lightweight, synchronous financial coaching helper used by dashboard
   * cards and Smart Insights. This intentionally runs entirely on-device.
   */
  generateCoachingInsights(
    expenses: Array<{ amount?: number; category?: string; type?: string }> = [],
    budgets: Array<{ limit?: number; amount?: number; category?: string }> = [],
    goals: Array<{ targetAmount?: number; currentAmount?: number; title?: string }> = [],
    balance?: { net?: number },
    currentUser?: { id?: string; name?: string },
  ) {
    const totalExpenses = expenses.reduce(
      (sum, expense) => sum + Number(expense.amount ?? 0),
      0,
    );
    const totalIncome = budgets.reduce(
      (sum, budget) => sum + Number(budget.limit ?? budget.amount ?? 0),
      0,
    );

    const insights: Array<{
      id: string;
      type: 'warning' | 'tip' | 'achievement' | 'opportunity';
      title: string;
      message: string;
      action?: {
        label: string;
        type: 'navigate' | 'modal' | 'function';
        destination?: string;
        execute?: () => void;
      };
      priority: number;
      bookReference?: string;
    }> = [];

    // Overspending warning
    if (totalIncome > 0 && totalExpenses > totalIncome) {
      insights.push({
        id: 'overspending_warning',
        type: 'warning',
        title: 'You are spending more than you earn',
        message:
          'Your recent expenses are higher than your inflows. Consider pausing discretionary categories for a week.',
        action: {
          label: 'Review budgets',
          type: 'navigate',
          destination: 'PersonalFinance',
        },
        priority: 8,
        bookReference: 'You Need a Budget – Rule 3: Roll With The Punches',
      });
    }

    // Goal progress achievement
    const progressingGoal = goals.find(
      (g) => (g.currentAmount ?? 0) / Math.max(g.targetAmount || 1, 1) >= 0.5,
    );
    if (progressingGoal) {
      insights.push({
        id: `goal_progress_${progressingGoal.title ?? 'goal'}`,
        type: 'achievement',
        title: 'Nice goal momentum',
        message: `You have crossed 50% progress on "${
          progressingGoal.title ?? 'one of your goals'
        }".`,
        action: {
          label: 'View goals',
          type: 'navigate',
          destination: 'PersonalFinance',
        },
        priority: 6,
        bookReference: 'Atomic Habits – Focus on systems, not outcomes',
      });
    }

    // Savings opportunity if net positive
    const netBalance = balance?.net ?? (totalIncome - totalExpenses);
    if (netBalance > 0) {
      insights.push({
        id: 'savings_opportunity',
        type: 'opportunity',
        title: 'You have room to save more',
        message:
          'Your cash flow is positive. Consider routing a small fixed amount into a savings goal this week.',
        action: {
          label: 'Create savings goal',
          type: 'navigate',
          destination: 'PersonalFinance',
        },
        priority: 5,
        bookReference: 'The Psychology of Money – Save for flexibility, not just goals',
      });
    }

    if (insights.length === 0) {
      insights.push({
        id: 'keep_tracking',
        type: 'tip',
        title: `Keep tracking your money${
          currentUser?.name ? `, ${currentUser.name}` : ''
        }`,
        message:
          'Consistent tracking is the biggest predictor of better financial outcomes over time.',
        priority: 4,
      });
    }

    return insights;
  },
  async calculateBillSplit(
    totalAmount: number,
    participantNames: string[] = [],
    method: 'equal' | 'percentage' | 'custom' = 'equal'
  ) {
    const count = Math.max(participantNames.length, 1);
    const amountPerParticipant = method === 'equal' ? Number((totalAmount / count).toFixed(2)) : 0;
    return {
      visualData: {
        participants: participantNames.map((name, index) => ({
          id: `participant_${index}`,
          name,
          amount: amountPerParticipant,
        })),
        method,
        totalAmount,
      },
    };
  },
  async chat(
    message: string,
    _context?: string,
    _options?: { history?: ConversationMessage[]; allowLLM?: boolean },
  ): Promise<EnhancedAIResponse> {
    const trimmed = message.trim();
    if (!trimmed) {
      return {
        message: "I'm here to help with your finances. Ask me about budgets, expenses, or shared costs.",
        visualType: 'insight',
      };
    }

    // Lightweight, on-device friendly stub response
    return {
      message: trimmed.length > 280
        ? "Thanks for the detailed message. Let's break this down into smaller questions so I can help more effectively."
        : `You said: ${trimmed}\n\nI'm currently running in offline helper mode, so I can't call external AI, but I can still help you structure plans and next steps.`,
    };
  },
};

