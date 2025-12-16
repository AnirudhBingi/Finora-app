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
import { 
  callOpenAI, 
  formatConversationHistory, 
  isOpenAIConfigured,
  type OpenAIMessage 
} from '../../../../utils/openaiClient';

const confirmationListeners = new Set<(request: AIConfirmationRequest | null) => void>();

/**
 * Parse LLM response into categorized insights
 * Extracts advice for: Local Expenses, Home Expenses, Billchop, Budgets, Goals, Overall
 */
function parseLLMResponseIntoCategorizedInsights(response: string): Array<{
  id: string;
  type: 'warning' | 'tip' | 'achievement' | 'opportunity';
  title: string;
  message: string;
  category: 'local' | 'home' | 'billchop' | 'budgets' | 'goals' | 'overall';
  priority: number;
}> {
  const insights: Array<{
    id: string;
    type: 'warning' | 'tip' | 'achievement' | 'opportunity';
    title: string;
    message: string;
    category: 'local' | 'home' | 'billchop' | 'budgets' | 'goals' | 'overall';
    priority: number;
  }> = [];

  // Split response by section headers - improved regex to catch all variations
  const sections = response.split(/(?=\d+\.\s*(?:Local|Home|Billchop|Budgets?|Goals?|Savings?|Overall|Financial\s+Health))/i);
  
  sections.forEach((section, index) => {
    const trimmed = section.trim();
    if (!trimmed) return;

    // Detect category - ALWAYS check for "overall" FIRST to prevent it from being grouped
    let category: 'local' | 'home' | 'billchop' | 'budgets' | 'goals' | 'overall' = 'overall';
    const lowerSection = trimmed.toLowerCase();
    
    // Priority 1: Check for "overall" or "financial health" FIRST (most specific)
    // If a section mentions "overall" or "financial health", it's ALWAYS overall, even if it also mentions goals
    if (lowerSection.match(/overall|financial\s+health|general\s+advice|summary|conclusion/i)) {
      category = 'overall';
    }
    // Priority 2: Check other categories (only if not overall)
    else if (lowerSection.match(/local\s+expenses?/i)) {
      category = 'local';
    }
    else if (lowerSection.match(/home\s+expenses?/i)) {
      category = 'home';
    }
    else if (lowerSection.match(/billchop|shared\s+expenses?/i)) {
      category = 'billchop';
    }
    else if (lowerSection.match(/budgets?|spending\s+limits?/i)) {
      category = 'budgets';
    }
    else if (lowerSection.match(/goals?|savings?/i)) {
      category = 'goals';
    }

    // Extract title (first line or first sentence)
    const lines = trimmed.split('\n').filter(l => l.trim());
    const firstLine = lines[0]?.replace(/^\d+\.\s*/, '').trim() || '';
    const title = firstLine.length > 60 ? firstLine.substring(0, 60) + '...' : firstLine || `${category.charAt(0).toUpperCase() + category.slice(1)} Advice`;

    // Extract message (rest of the section)
    const message = lines.slice(1).join('\n').trim() || trimmed.replace(/^\d+\.\s*[^\n]+\n?/, '').trim();

    // Determine type based on content
    let type: 'warning' | 'tip' | 'achievement' | 'opportunity' = 'tip';
    const lowerContent = (title + ' ' + message).toLowerCase();
    if (lowerContent.includes('warning') || lowerContent.includes('concern') || lowerContent.includes('issue')) {
      type = 'warning';
    } else if (lowerContent.includes('achievement') || lowerContent.includes('great') || lowerContent.includes('excellent')) {
      type = 'achievement';
    } else if (lowerContent.includes('opportunity') || lowerContent.includes('improve') || lowerContent.includes('consider')) {
      type = 'opportunity';
    }

    // Priority: overall > local/home > billchop > budgets > goals
    const priorityMap: Record<string, number> = {
      overall: 9,
      local: 8,
      home: 8,
      billchop: 7,
      budgets: 6,
      goals: 5,
    };

    if (message) {
      insights.push({
        id: `coaching_${category}_${index}`,
        type,
        title,
        message,
        category,
        priority: priorityMap[category] || 5,
      });
    }
  });

  // If no sections found, create a single overall insight
  if (insights.length === 0) {
    insights.push({
      id: 'coaching_overall_0',
      type: 'tip',
      title: 'Personalized Financial Advice',
      message: response,
      category: 'overall',
      priority: 9,
    });
  }

  return insights;
}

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
   * Financial coaching insights - Can use LLM for personalized advice
   * Falls back to rule-based insights if LLM not available
   * 
   * Enhanced version that generates category-specific advice:
   * - Local Expenses
   * - Home Expenses
   * - Billchop & Shared Expenses
   * - Budgets & Spending Limits
   * - Goals & Savings
   * - Overall Financial Health
   */
  async generateCoachingInsights(
    expenses: Array<{ amount?: number; category?: string; type?: string; isHomeCountry?: boolean }> = [],
    budgets: Array<{ limit?: number; amount?: number; category?: string; categories?: string[]; isHomeCountry?: boolean }> = [],
    goals: Array<{ targetAmount?: number; currentAmount?: number; title?: string; createdAt?: Date; targetDate?: Date }> = [],
    balanceSummary?: { net?: number; totalOwed?: number; totalOwing?: number; settlementRate?: number; avgDaysToSettle?: number; paymentReliability?: number },
    currentUser?: { id?: string; name?: string },
    useLLM: boolean = false,
    healthScore?: { score: number; factors: { strengths: string[]; risks: string[]; opportunities: string[] } },
    spendingTrends?: { local: string; home: string },
    unusualSpendingAlerts?: Array<{ explanation: string }>,
    spendingHabits?: Array<{ insight: string }>,
    forecasts?: Array<{ predicted: number; period: string }>,
  ) {
    // If LLM is requested and available, use it for personalized coaching
    if (useLLM && isOpenAIConfigured()) {
      try {
        const userId = currentUser?.id; // Get userId for OpenAI API call

        // Aggregate detailed financial context
        const localExpenses = expenses.filter(e => !e.isHomeCountry);
        const homeExpenses = expenses.filter(e => e.isHomeCountry);
        const localBudgets = budgets.filter(b => !b.isHomeCountry);
        const homeBudgets = budgets.filter(b => b.isHomeCountry);

        const totalLocalIncome = localExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + Number(e.amount ?? 0), 0);
        const totalLocalExpenses = localExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + Number(e.amount ?? 0), 0);
        const localSavingsRate = totalLocalIncome > 0 ? ((totalLocalIncome - totalLocalExpenses) / totalLocalIncome * 100) : 0;
        const topLocalCategories = localExpenses.filter(e => e.type === 'expense').sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0)).slice(0, 3).map(e => `${e.category || 'Other'}: $${Math.round(e.amount ?? 0)}`).join(', ');

        const totalHomeIncome = homeExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + Number(e.amount ?? 0), 0);
        const totalHomeExpenses = homeExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + Number(e.amount ?? 0), 0);
        const homeSavingsRate = totalHomeIncome > 0 ? ((totalHomeIncome - totalHomeExpenses) / totalHomeIncome * 100) : 0;
        const topHomeCategories = homeExpenses.filter(e => e.type === 'expense').sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0)).slice(0, 3).map(e => `${e.category || 'Other'}: $${Math.round(e.amount ?? 0)}`).join(', ');

        const totalBudgetLimit = budgets.reduce((sum, b) => sum + Number(b.limit ?? 0), 0);
        const totalBudgetSpent = budgets.reduce((sum, b) => sum + Number(b.amount ?? 0), 0); // Assuming 'amount' is spent
        const budgetCompliance = totalBudgetLimit > 0 ? ((totalBudgetLimit - totalBudgetSpent) / totalBudgetLimit * 100) : 100;
        const overBudgetCategories = budgets.filter(b => (b.amount ?? 0) > (b.limit ?? 0)).map(b => b.category || b.categories?.join(', ') || 'N/A').join(', ');

        const goalsOnTrack = goals.filter(g => {
          const progress = (g.currentAmount ?? 0) / (g.targetAmount || 1);
          const timeElapsed = g.createdAt && g.targetDate ? (new Date().getTime() - new Date(g.createdAt).getTime()) / (new Date(g.targetDate).getTime() - new Date(g.createdAt).getTime()) : 0;
          return progress >= timeElapsed * 0.9; // Within 10% of expected progress
        }).length;
        const goalsBehindSchedule = goals.length - goalsOnTrack;
        const totalGoalProgress = goals.reduce((sum, g) => sum + ((g.currentAmount ?? 0) / (g.targetAmount || 1)), 0) / goals.length * 100;

        const context = `User: ${currentUser?.name || 'User'} (ID: ${userId ? `user_${userId.substring(0, 8)}` : 'N/A'})
        
---
FINANCIAL OVERVIEW:
- Overall Health Score: ${healthScore?.score ?? 'N/A'}/100 (Strengths: ${healthScore?.factors.strengths.join(', ') || 'None'}, Risks: ${healthScore?.factors.risks.join(', ') || 'None'})
- Net Balance: $${Math.round(balanceSummary?.net ?? 0)}
- Total Income: $${Math.round(totalLocalIncome + totalHomeIncome)}
- Total Expenses: $${Math.round(totalLocalExpenses + totalHomeExpenses)}
- Total Savings: $${Math.round((totalLocalIncome + totalHomeIncome) - (totalLocalExpenses + totalHomeExpenses))}
---

LOCAL EXPENSES:
- Total Income: $${Math.round(totalLocalIncome)}
- Total Expenses: $${Math.round(totalLocalExpenses)}
- Savings Rate: ${localSavingsRate.toFixed(1)}%
- Top Categories: ${topLocalCategories || 'None'}
- Spending Trend: ${spendingTrends?.local || 'N/A'}
- Unusual Spending Alerts: ${unusualSpendingAlerts?.filter(a => a.explanation.toLowerCase().includes('local')).map(a => a.explanation).join('; ') || 'None'}

HOME EXPENSES:
- Total Income: $${Math.round(totalHomeIncome)}
- Total Expenses: $${Math.round(totalHomeExpenses)}
- Savings Rate: ${homeSavingsRate.toFixed(1)}%
- Top Categories: ${topHomeCategories || 'None'}
- Spending Trend: ${spendingTrends?.home || 'N/A'}
- Unusual Spending Alerts: ${unusualSpendingAlerts?.filter(a => a.explanation.toLowerCase().includes('home')).map(a => a.explanation).join('; ') || 'None'}

BILLCHOP & SHARED EXPENSES:
- Net Balance (Owed/Owing): $${Math.round(balanceSummary?.net ?? 0)}
- Total Owed To You: $${Math.round(balanceSummary?.totalOwed ?? 0)}
- Total You Owe: $${Math.round(balanceSummary?.totalOwing ?? 0)}
- Settlement Rate: ${balanceSummary?.settlementRate?.toFixed(1) ?? 'N/A'}%
- Average Days to Settle: ${balanceSummary?.avgDaysToSettle?.toFixed(1) ?? 'N/A'}
- Payment Reliability: ${balanceSummary?.paymentReliability?.toFixed(1) ?? 'N/A'}%

BUDGETS:
- Active Budgets: ${budgets.length}
- Overall Compliance: ${budgetCompliance.toFixed(1)}%
- Over-budget Categories: ${overBudgetCategories || 'None'}

GOALS & SAVINGS:
- Active Goals: ${goals.length}
- Goals On Track: ${goalsOnTrack}
- Goals Behind Schedule: ${goalsBehindSchedule}
- Total Goal Progress: ${totalGoalProgress.toFixed(1)}%

SPENDING HABITS:
${spendingHabits?.map(h => `- ${h.insight}`).join('\n') || 'None'}

FORECASTS:
${forecasts?.map(f => `- ${f.period}: $${Math.round(f.predicted)}`).join('\n') || 'None'}

---

Provide personalized, actionable financial coaching advice based on this data. Structure your advice into DISTINCT, SEPARATE sections:

1. Local Expenses - Advice for local currency expenses only
2. Home Expenses - Advice for home country expenses only
3. Billchop & Shared Expenses - Advice about shared expenses and settlements
4. Budgets & Spending Limits - Advice about budget compliance and spending limits
5. Goals & Savings - Advice about financial goals and savings progress
6. Overall Financial Health - General financial wellness advice and summary (MUST be a separate section, do NOT combine with Goals & Savings)

IMPORTANT: 
- Each section must be clearly separated with a numbered header (1., 2., 3., etc.)
- "Overall Financial Health" (section 6) must be completely separate from "Goals & Savings" (section 5)
- Do NOT combine Overall Financial Health with any other section
- For each section, provide specific insights and actionable steps
- Use clear, encouraging language
- Do NOT include quick action buttons in the "Overall Financial Health" section
- For other sections, suggest relevant actions that a user can take within the app
`;

        const systemPrompt = `You are a financial coach helping users manage their money better. Provide personalized, actionable advice based on their financial data. Be encouraging, specific, and practical. Reference financial principles when relevant.`;

        const response = await callOpenAI(
          [{ role: 'user', content: context }],
          { systemPrompt, temperature: 0.7, maxTokens: 1500, userId } // Pass userId
        );

        // Parse LLM response into categorized insights format
        const categorizedInsights = parseLLMResponseIntoCategorizedInsights(response.message);
        return categorizedInsights;

      } catch (error) {
        console.warn('LLM coaching failed, falling back to rule-based:', error);
        // Fall through to rule-based
      }
    }

    // Rule-based insights (original implementation) - synchronous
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
      category: 'local' | 'home' | 'billchop' | 'budgets' | 'goals' | 'overall';
      action?: {
        label: string;
        type: 'navigate' | 'modal' | 'function';
        destination?: string;
        execute?: () => void;
      };
      priority: number;
      bookReference?: string;
    }> = [];

    // Separate local and home expenses
    const localExpenses = expenses.filter(e => !e.isHomeCountry);
    const homeExpenses = expenses.filter(e => e.isHomeCountry);
    const localTotalExpenses = localExpenses.reduce((sum, e) => sum + Number(e.amount ?? 0), 0);
    const homeTotalExpenses = homeExpenses.reduce((sum, e) => sum + Number(e.amount ?? 0), 0);
    const localTotalIncome = localExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + Number(e.amount ?? 0), 0);
    const homeTotalIncome = homeExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + Number(e.amount ?? 0), 0);

    // Local Expenses insights
    if (localTotalIncome > 0 && localTotalExpenses > localTotalIncome) {
      insights.push({
        id: 'local_overspending_warning',
        type: 'warning',
        title: 'Local Expenses: Spending exceeds income',
        message: 'Your local expenses are higher than your local income. Review your spending patterns and consider adjusting your budget.',
        category: 'local',
        action: {
          label: 'Review Local Expenses',
          type: 'navigate',
          destination: 'ExpenseHistory',
        },
        priority: 8,
      });
    }

    // Home Expenses insights
    if (homeTotalIncome > 0 && homeTotalExpenses > homeTotalIncome) {
      insights.push({
        id: 'home_overspending_warning',
        type: 'warning',
        title: 'Home Expenses: Spending exceeds income',
        message: 'Your home country expenses are higher than your home income. Review your spending patterns and consider adjusting your budget.',
        category: 'home',
        action: {
          label: 'Review Home Expenses',
          type: 'navigate',
          destination: 'ExpenseHistory',
        },
        priority: 8,
      });
    }

    // Budget insights
    const totalBudgetLimit = budgets.reduce((sum, b) => sum + Number(b.limit ?? 0), 0);
    const totalBudgetSpent = budgets.reduce((sum, b) => sum + Number(b.amount ?? 0), 0);
    if (totalBudgetLimit > 0 && totalBudgetSpent > totalBudgetLimit) {
      insights.push({
        id: 'budget_overrun',
        type: 'warning',
        title: 'Budget Overrun Detected',
        message: 'You have exceeded your budget limits. Review your spending and adjust your budgets accordingly.',
        category: 'budgets',
        action: {
          label: 'Manage Budgets',
          type: 'navigate',
          destination: 'PersonalFinance',
        },
        priority: 7,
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
        }". Keep up the great work!`,
        category: 'goals',
        action: {
          label: 'View Goals',
          type: 'navigate',
          destination: 'PersonalFinance',
        },
        priority: 6,
      });
    }

    // Savings opportunity if net positive
    const netBalance = balanceSummary?.net ?? (totalIncome - totalExpenses);
    if (netBalance > 0) {
      insights.push({
        id: 'savings_opportunity',
        type: 'opportunity',
        title: 'You have room to save more',
        message: 'Your cash flow is positive. Consider routing a small fixed amount into a savings goal this week.',
        category: 'goals',
        action: {
          label: 'Create Savings Goal',
          type: 'navigate',
          destination: 'PersonalFinance',
        },
        priority: 5,
      });
    }

    // Billchop insights
    if (balanceSummary && (balanceSummary.totalOwing ?? 0) > 0) {
      insights.push({
        id: 'billchop_settle_up',
        type: 'tip',
        title: 'Settle Up with Friends',
        message: `You owe $${Math.round(balanceSummary.totalOwing ?? 0)} to others. Consider settling up to maintain good relationships.`,
        category: 'billchop',
        action: {
          label: 'Settle Up',
          type: 'navigate',
          destination: 'SettleUp',
        },
        priority: 6,
      });
    }

    if (insights.length === 0) {
      insights.push({
        id: 'keep_tracking',
        type: 'tip',
        title: `Keep tracking your money${
          currentUser?.name ? `, ${currentUser.name}` : ''
        }`,
        message: 'Consistent tracking is the biggest predictor of better financial outcomes over time.',
        category: 'overall',
        priority: 4,
      });
    }

    return Promise.resolve(insights);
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
    context?: string,
    options?: { history?: ConversationMessage[]; allowLLM?: boolean },
  ): Promise<EnhancedAIResponse> {
    const trimmed = message.trim();
    if (!trimmed) {
      return {
        message: "I'm here to help with your finances. Ask me about budgets, expenses, or shared costs.",
        visualType: 'insight',
      };
    }

    const allowLLM = options?.allowLLM !== false;
    const useLLM = allowLLM && isOpenAIConfigured();

    // If LLM is available and allowed, use it
    if (useLLM) {
      try {
        // Build system prompt with app capabilities
        const systemPrompt = `You are a helpful AI assistant for Finora, a personal finance and expense tracking app. 

Your capabilities:
- Answer questions about user's finances (expenses, budgets, goals, spending patterns)
- Answer questions about billchop/shared expenses and who owes money
- Provide financial coaching and advice
- Help with app navigation and features
- Suggest actions users can take in the app

IMPORTANT - Understanding Financial Context:
- "billchopExpenses" = shared expenses split between friends/groups
- "userBalance.owedBy" = array of people who owe the user money (each has: name, amount)
- "userBalance.owes" = array of people the user owes money to (each has: name, amount)
- "userBalance.totalOwed" = total amount others owe the user
- "userBalance.totalOwing" = total amount user owes others
- "userBalance.netBalance" = totalOwed - totalOwing (positive = user is owed money, negative = user owes money)

When answering questions about balances:
- "Who owes me money?" → List people from userBalance.owedBy with their amounts
- "Who do I owe money to?" → List people from userBalance.owes with their amounts
- "How much do I owe?" → Use userBalance.totalOwing
- "How much am I owed?" → Use userBalance.totalOwed
- "What's my net balance?" → Use userBalance.netBalance

When answering questions about billchop:
- "How am I doing with billchop expenses?" → Analyze billchopExpenses, mention recent expenses, totals
- "Show my billchop expenses" → Summarize recent billchopExpenses
- Use billchopExpenses array which contains: title, amount, paidBy, paidByName, splitBetweenNames, date, groupName

App features you can help with:
- Financial Coach: "Open financial coach" or "Show financial coaching" → Screen: "FinancialCoach" (comprehensive financial analysis and AI coaching)
- View expenses: "Show my expenses" or "Navigate to expenses" → Screen: "ExpenseHistory"
- View billchop: "Show billchop" or "Navigate to billchop" → Screen: "Billchop"
- View budgets: "Show my budgets" or "Navigate to budgets" → Screen: "PersonalFinance"
- View goals: "Show my goals" or "Navigate to goals" → Screen: "PersonalFinance"
- View settle up: "Show who owes me" or "Settle up" → Screen: "SettleUp"
- View analytics: "Show analytics" or "View insights" → Screen: "Analytics"
- View financial health: "Show financial health" or "Show insights" → Screen: "FinancialHealth"
- Create expense: "Create an expense" or "Add expense"
- Split bill: "Split a bill" or "Create billchop" → Screen: "BillchopCreate"
- Scan receipt: "Scan receipt" or "Take receipt photo" → Screen: "UniversalReceiptScan"
- View reminders: "Show reminders" or "Navigate to reminders" → Screen: "Reminders"
- View friends: "Show friends" or "Navigate to friends" → Screen: "Friends"
- View community: "Show community" or "Navigate to community" → Screen: "Community"
- View chores: "Show chores" or "Navigate to chores" → Screen: "Chores"

When user asks to navigate or open a feature, respond with action data in this format:
{
  "action": "navigate",
  "screen": "ScreenName",
  "message": "Opening [feature] for you..."
}

Be conversational, helpful, and specific. Use the user's financial context when available. Always provide actual numbers and names from the context data.`;

        // Format conversation history
        const history = options?.history || [];
        const conversationHistory = formatConversationHistory(history);

        // Add current message
        const messages: OpenAIMessage[] = [
          ...conversationHistory,
          { role: 'user', content: trimmed }
        ];

        // Add context if available - with anonymization
        let contextMessage = '';
        let contextData: any = null;
        if (context) {
          try {
            contextData = JSON.parse(context);
            // Anonymize context: Remove names, round amounts
            const anonymizedContext = JSON.stringify(contextData, null, 2)
              .replace(/"[A-Za-z\s]+":/g, (match) => match.replace(/[A-Za-z\s]+/g, '[Name]')) // Anonymize names
              .replace(/\$\d+\.\d{2}/g, (match) => {
                const amount = parseFloat(match.replace('$', ''));
                return `$${Math.round(amount / 10) * 10}`; // Round to nearest $10
              });
            contextMessage = `\n\nUser's Financial Context:\n${anonymizedContext.substring(0, 1000)}`;
          } catch {
            // If not JSON, anonymize text
            let anonymized = context.substring(0, 500);
            anonymized = anonymized.replace(/[A-Za-z\s]{3,}/g, (match) => {
              // Replace names with [Name]
              return match.length > 5 ? '[Name]' : match;
            });
            contextMessage = `\n\nUser's Financial Context: ${anonymized}`;
          }
        }

        if (contextMessage) {
          messages[messages.length - 1].content += contextMessage;
        }

        // Call OpenAI with anonymized data and user ID for GDPR compliance
        const response = await callOpenAI(messages, {
          systemPrompt,
          temperature: 0.7,
          maxTokens: 800,
          userId: contextData?.currentUser?.id, // For GDPR data deletion requests
        });

        // Parse response for actions/navigation
        let parsedResponse: EnhancedAIResponse = {
          message: response.message,
          visualType: 'insight',
        };

        // Try to parse JSON actions from response (if AI includes them)
        try {
          const jsonMatch = response.message.match(/\{[\s\S]*"action"[\s\S]*\}/);
          if (jsonMatch) {
            const actionData = JSON.parse(jsonMatch[0]);
            if (actionData.action === 'navigate' && actionData.screen) {
              parsedResponse = {
                message: actionData.message || response.message.replace(jsonMatch[0], '').trim(),
                visualType: 'action',
                actions: [{
                  id: 'navigate',
                  label: `Open ${actionData.screen}`,
                  action: 'navigate',
                  screen: actionData.screen,
                }],
              };
            }
          }
        } catch {
          // Not JSON, continue with text response
        }

        // Detect navigation requests in natural language
        const lowerMessage = trimmed.toLowerCase();
        const navigationMap: Record<string, string> = {
          'financial coach': 'FinancialCoach',
          'coach': 'FinancialCoach',
          'coaching': 'FinancialCoach',
          'financial coaching': 'FinancialCoach',
          'expense': 'ExpenseHistory',
          'expenses': 'ExpenseHistory',
          'spending': 'ExpenseHistory',
          'budget': 'PersonalFinance',
          'budgets': 'PersonalFinance',
          'goal': 'PersonalFinance',
          'goals': 'PersonalFinance',
          'reminder': 'Reminders',
          'reminders': 'Reminders',
          'friend': 'Friends',
          'friends': 'Friends',
          'community': 'Community',
          'chore': 'Chores',
          'chores': 'Chores',
          'billchop': 'Billchop',
          'split': 'Billchop',
          'receipt': 'UniversalReceiptScan',
          'scan': 'UniversalReceiptScan',
          'settle': 'SettleUp',
          'settle up': 'SettleUp',
          'who owes': 'SettleUp',
          'balance': 'SettleUp',
          'balances': 'SettleUp',
          'analytics': 'Analytics',
          'insights': 'FinancialHealth',
          'smart insights': 'FinancialHealth',
          'financial health': 'FinancialHealth',
        };

        for (const [keyword, screen] of Object.entries(navigationMap)) {
          if (lowerMessage.includes(keyword) && (lowerMessage.includes('show') || lowerMessage.includes('open') || lowerMessage.includes('navigate') || lowerMessage.includes('go to'))) {
            parsedResponse.actions = [{
              id: 'navigate',
              label: `Open ${screen}`,
              action: 'navigate',
              screen,
            }];
            parsedResponse.visualType = 'action';
            break;
          }
        }

        return parsedResponse;
      } catch (error: any) {
        console.error('OpenAI chat error:', error);
        // Fall back to helpful message
        return {
          message: `I encountered an issue connecting to the AI service. ${error.message || 'Please check your internet connection and try again.'}\n\nI can still help you with:\n• Viewing your expenses\n• Checking budgets\n• Tracking goals\n• Navigating the app`,
          visualType: 'insight',
        };
      }
    }

    // Fallback: Rule-based responses when LLM not available
    const lower = trimmed.toLowerCase();
    
    // Try to parse context for financial queries
    let contextData: any = null;
    if (context) {
      try {
        contextData = JSON.parse(context);
      } catch {
        // Context not JSON, skip
      }
    }

    // Handle "who owes me" queries
    if ((lower.includes('who') && lower.includes('owe')) || lower.includes('who owes me') || lower.includes('who do i owe')) {
      if (contextData?.userBalance) {
        const balance = contextData.userBalance;
        if (lower.includes('who owes me') || (lower.includes('who') && lower.includes('owe') && !lower.includes('i owe'))) {
          // Who owes the user
          if (balance.owedBy && balance.owedBy.length > 0) {
            const owedList = balance.owedBy.map((p: any) => `• ${p.name}: $${p.amount.toFixed(2)}`).join('\n');
            return {
              message: `💰 People who owe you money:\n\n${owedList}\n\nTotal owed to you: $${balance.totalOwed.toFixed(2)}\n\nWould you like to settle up?`,
              visualType: 'action',
              actions: [{
                id: 'navigate',
                label: 'Open Settle Up',
                action: 'navigate',
                screen: 'SettleUp',
              }],
            };
          } else {
            return {
              message: "No one currently owes you money. You're all settled up! 🎉",
              visualType: 'insight',
            };
          }
        } else {
          // Who the user owes
          if (balance.owes && balance.owes.length > 0) {
            const owesList = balance.owes.map((p: any) => `• ${p.name}: $${p.amount.toFixed(2)}`).join('\n');
            return {
              message: `💸 People you owe money to:\n\n${owesList}\n\nTotal you owe: $${balance.totalOwing.toFixed(2)}\n\nWould you like to settle up?`,
              visualType: 'action',
              actions: [{
                id: 'navigate',
                label: 'Open Settle Up',
                action: 'navigate',
                screen: 'SettleUp',
              }],
            };
          } else {
            return {
              message: "You don't owe anyone money. You're all settled up! 🎉",
              visualType: 'insight',
            };
          }
        }
      }
    }

    // Handle billchop expense queries
    if (lower.includes('billchop') || (lower.includes('how') && lower.includes('doing') && (lower.includes('expense') || lower.includes('bill')))) {
      if (contextData?.billchopExpenses) {
        const expenses = contextData.billchopExpenses;
        const total = expenses.reduce((sum: number, e: any) => sum + (e.amount || 0), 0);
        const recent = expenses.slice(-5);
        const recentList = recent.map((e: any) => `• ${e.title}: $${e.amount.toFixed(2)} (${e.paidByName})`).join('\n');
        return {
          message: `📊 Your Billchop Summary:\n\nTotal expenses: ${expenses.length}\nTotal amount: $${total.toFixed(2)}\n\nRecent expenses:\n${recentList}\n\nWould you like to see all billchop expenses?`,
          visualType: 'action',
          actions: [{
            id: 'navigate',
            label: 'Open Billchop',
            action: 'navigate',
            screen: 'Billchop',
          }],
        };
      }
    }

    // Navigation detection
    const navigationMap: Record<string, string> = {
      'financial coach': 'FinancialCoach',
      'coach': 'FinancialCoach',
      'coaching': 'FinancialCoach',
      'financial coaching': 'FinancialCoach',
      'expense': 'ExpenseHistory',
      'expenses': 'ExpenseHistory',
      'spending': 'ExpenseHistory',
      'budget': 'PersonalFinance',
      'budgets': 'PersonalFinance',
      'goal': 'PersonalFinance',
      'goals': 'PersonalFinance',
      'reminder': 'Reminders',
      'reminders': 'Reminders',
      'friend': 'Friends',
      'friends': 'Friends',
      'community': 'Community',
      'chore': 'Chores',
      'chores': 'Chores',
      'billchop': 'Billchop',
      'split': 'Billchop',
      'receipt': 'UniversalReceiptScan',
      'scan': 'UniversalReceiptScan',
      'settle': 'SettleUp',
      'settle up': 'SettleUp',
      'who owes': 'SettleUp',
      'balance': 'SettleUp',
      'balances': 'SettleUp',
      'analytics': 'Analytics',
      'insights': 'FinancialHealth',
      'smart insights': 'FinancialHealth',
      'financial health': 'FinancialHealth',
    };

    for (const [keyword, screen] of Object.entries(navigationMap)) {
      if (lower.includes(keyword) && (lower.includes('show') || lower.includes('open') || lower.includes('navigate') || lower.includes('go to'))) {
        return {
          message: `I can help you open ${screen}. Would you like me to navigate there?`,
          visualType: 'action',
          actions: [{
            id: 'navigate',
            label: `Open ${screen}`,
            action: 'navigate',
            screen,
          }],
        };
      }
    }

    // Helpful fallback message
    return {
      message: `I'm here to help with your finances! I can:\n\n• Answer questions about your expenses, budgets, and goals\n• Tell you who owes you money or who you owe\n• Help you navigate the app\n• Provide financial coaching\n• Assist with bill splitting and receipt scanning\n\nTry asking:\n• "Who owes me money?"\n• "Show my expenses"\n• "How am I doing with billchop expenses?"\n• "Open reminders"`,
      visualType: 'insight',
    };
  },
};

