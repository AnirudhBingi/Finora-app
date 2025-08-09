import { getOpenAITextResponse } from '../api/chat-service';
import { AIMessage } from '../types/ai';
import { Expense, PersonalExpense, Budget, FinancialGoal, Chore, User, Balance } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';

export interface EnhancedChatContext {
  expenses: Expense[];
  personalExpenses: PersonalExpense[];
  budgets: Budget[];
  goals: FinancialGoal[];
  chores: Chore[];
  friends: User[];
  currentUser: User | null;
  userBalance: Balance | null;
  navigation: NativeStackNavigationProp<RootStackParamList>;
  addExpense: (expense: Expense) => void;
  settleBalance: (fromUserId: string, toUserId: string, amount: number) => void;
}

export interface AIAction {
  id: string;
  title: string;
  type: 'navigate' | 'function' | 'modal';
  destination?: keyof RootStackParamList;
  params?: any;
  execute?: () => void;
}

export interface EnhancedChatResponse {
  message: string;
  actions?: AIAction[];
  insights?: string[];
}

class EnhancedAIAssistantService {
  private conversationHistory: AIMessage[] = [];

  async chat(userMessage: string, context: EnhancedChatContext): Promise<EnhancedChatResponse> {
    try {
      const systemPrompt = this.buildSystemPrompt(context);
      const messages: AIMessage[] = [
        { role: 'system', content: systemPrompt },
        ...this.conversationHistory.slice(-10),
        { role: 'user', content: userMessage }
      ];

      const response = await getOpenAITextResponse(messages);
      
      // Update conversation history
      this.conversationHistory.push(
        { role: 'user', content: userMessage },
        { role: 'assistant', content: response.content }
      );

      return this.parseResponse(response.content, context);
    } catch (error) {
      console.error('Enhanced AI Chat Error:', error);
      return {
        message: "I'm having trouble connecting right now. Please try again in a moment! 🤖",
        actions: []
      };
    }
  }

  private buildSystemPrompt(context: EnhancedChatContext): string {
    const { expenses, personalExpenses, budgets, goals, friends, currentUser, userBalance } = context;
    
    // Calculate balance summaries with safe checks
    const totalOwed = userBalance ? Object.values(userBalance.owedBy).reduce((sum, amount) => sum + (amount || 0), 0) : 0;
    const totalOwing = userBalance ? Object.values(userBalance.owes).reduce((sum, amount) => sum + (amount || 0), 0) : 0;
    const netBalance = (totalOwed || 0) - (totalOwing || 0);

    // Personal finance summary with safe checks
    const personalIncome = personalExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + (e.amount || 0), 0);
    const personalExpenseTotal = personalExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + (e.amount || 0), 0);
    const personalNetBalance = (personalIncome || 0) - (personalExpenseTotal || 0);

    // Budget status with safe checks
    const activeBudgets = budgets.filter(b => b.isActive);
    const budgetStatus = activeBudgets.map(budget => {
      const spent = personalExpenses
        .filter(e => e.category === budget.category && e.type === 'expense')
        .reduce((sum, e) => sum + (e.amount || 0), 0);
      const remaining = (budget.amount || 0) - spent;
      const percentUsed = (budget.amount && budget.amount > 0) ? (spent / budget.amount) * 100 : 0;
      return { ...budget, spent, remaining, percentUsed };
    });

    // Goal progress with safe checks
    const activeGoals = goals.filter(g => !g.isCompleted);
    const goalProgress = activeGoals.map(goal => {
      const saved = personalExpenses
        .filter(e => e.category === goal.category && e.type === 'income')
        .reduce((sum, e) => sum + (e.amount || 0), 0);
      const progress = (goal.targetAmount && goal.targetAmount > 0) ? (saved / goal.targetAmount) * 100 : 0;
      return { ...goal, saved, progress };
    });

    // Friend balances
    const friendBalances = friends.map(friend => {
      const owedByFriend = userBalance?.owedBy[friend.id] || 0;
      const owedToFriend = userBalance?.owes[friend.id] || 0;
      const netWithFriend = owedByFriend - owedToFriend;
      return { friend: friend.name, netBalance: netWithFriend };
    }).filter(fb => fb.netBalance !== 0);

    return `You are Finley, an intelligent and friendly AI assistant for BillChop, a money management app for international students. You're designed to help users with ALL aspects of their financial life through natural conversation.

YOUR PERSONALITY:
- Friendly, helpful, and encouraging
- Smart about money management
- Proactive with suggestions
- Use emojis appropriately
- Keep responses conversational but informative

CURRENT USER DATA:
User: ${currentUser?.name || 'User'}
Personal Balance: ${(personalNetBalance || 0).toFixed(2)} (Income: ${(personalIncome || 0).toFixed(2)}, Expenses: ${(personalExpenseTotal || 0).toFixed(2)})
Split Balance: ${netBalance >= 0 ? `You're owed ${(netBalance || 0).toFixed(2)}` : `You owe ${Math.abs(netBalance || 0).toFixed(2)}`}

FRIEND BALANCES:
${friendBalances.map(fb => `- ${fb.friend}: ${(fb.netBalance || 0) > 0 ? `owes you ${(fb.netBalance || 0).toFixed(2)}` : `you owe ${Math.abs(fb.netBalance || 0).toFixed(2)}`}`).join('\n')}

BUDGET STATUS:
${budgetStatus.map(b => `- ${b.category}: ${(b.spent || 0).toFixed(2)}/${(b.amount || 0).toFixed(2)} (${(b.percentUsed || 0).toFixed(0)}% used)`).join('\n')}

GOAL PROGRESS:
${goalProgress.map(g => `- ${g.title}: ${(g.saved || 0).toFixed(2)}/${(g.targetAmount || 0).toFixed(2)} (${(g.progress || 0).toFixed(0)}% complete)`).join('\n')}

RECENT EXPENSES (last 5):
${expenses.slice(-5).map(e => `- ${e.title}: ${(e.amount || 0).toFixed(2)} (${e.category || 'other'})`).join('\n')}

CAPABILITIES - You can help with:
1. **Balance Management**: Check balances, explain who owes what, calculate totals
2. **Expense Management**: Add expenses, categorize spending, track receipts
3. **Bill Splitting**: Split bills equally, by percentage, or custom amounts
4. **Settlement**: Help settle up with friends, calculate settlement amounts
5. **Budget Tracking**: Monitor budgets, alert about overspending, suggest adjustments
6. **Goal Management**: Track financial goals, suggest savings strategies
7. **Spending Analysis**: Analyze patterns, provide insights, suggest optimizations
8. **Navigation**: Guide users to specific app features
9. **Smart Suggestions**: Proactive recommendations based on spending patterns

COMMAND INTERPRETATION:
- "balance" or "how much" → Show current balances
- "owe" or "debt" → Show who owes what
- "split" or "bill" → Help with bill splitting
- "add expense" → Guide to add expense
- "settle" → Help with settlement
- "budget" → Show budget status
- "goals" → Show goal progress
- "insights" or "analyze" → Provide spending analysis

RESPONSE FORMAT:
Always provide helpful, actionable responses. When appropriate, offer specific actions the user can take by suggesting navigation or providing interactive buttons.

For actionable items, you can suggest:
- Navigation to specific screens
- Quick actions they can take
- Step-by-step guidance

Remember: You have access to real user data, so provide specific, personalized advice based on their actual financial situation.`;
  }

  private parseResponse(aiResponse: string, context: EnhancedChatContext): EnhancedChatResponse {
    // Parse the AI response and extract potential actions
    const actions: AIAction[] = [];
    let message = aiResponse;

    // Detect action patterns and create interactive buttons
    if (message.toLowerCase().includes('add expense') || message.toLowerCase().includes('create expense')) {
      actions.push({
        id: 'add_expense',
        title: '➕ Add Expense',
        type: 'navigate',
        destination: 'SplitBill'
      });
    }

    if (message.toLowerCase().includes('split bill') || message.toLowerCase().includes('split a bill')) {
      actions.push({
        id: 'split_bill',
        title: '🧾 Split Bill',
        type: 'navigate',
        destination: 'SplitBill'
      });
    }

    if (message.toLowerCase().includes('settle up') || message.toLowerCase().includes('settle with')) {
      actions.push({
        id: 'settle_up',
        title: '🤝 Settle Up',
        type: 'navigate',
        destination: 'SettleUp'
      });
    }

    if (message.toLowerCase().includes('budget') || message.toLowerCase().includes('spending limit')) {
      actions.push({
        id: 'manage_budget',
        title: '💰 Manage Budget',
        type: 'navigate',
        destination: 'Personal'
      });
    }

    if (message.toLowerCase().includes('goal') || message.toLowerCase().includes('saving')) {
      actions.push({
        id: 'financial_goals',
        title: '🎯 Financial Goals',
        type: 'navigate',
        destination: 'Personal'
      });
    }

    if (message.toLowerCase().includes('history') || message.toLowerCase().includes('past expenses')) {
      actions.push({
        id: 'expense_history',
        title: '📊 Expense History',
        type: 'navigate',
        destination: 'ExpenseHistory'
      });
    }

    if (message.toLowerCase().includes('analytics') || message.toLowerCase().includes('insights')) {
      actions.push({
        id: 'analytics',
        title: '📈 Analytics',
        type: 'navigate',
        destination: 'Analytics'
      });
    }

    // Add specific friend actions if friends are mentioned
    context.friends.forEach(friend => {
      if (message.toLowerCase().includes(friend.name.toLowerCase())) {
        actions.push({
          id: `friend_${friend.id}`,
          title: `💬 ${friend.name}`,
          type: 'navigate',
          destination: 'FriendDetail',
          params: { friendId: friend.id }
        });
      }
    });

    // Generate smart suggestions based on user data
    const insights = this.generateSmartSuggestions(context);

    return {
      message,
      actions: actions.slice(0, 3), // Limit to 3 actions for clean UI
      insights
    };
  }

  private generateSmartSuggestions(context: EnhancedChatContext): string[] {
    const suggestions: string[] = [];
    const { personalExpenses, budgets, userBalance, friends } = context;

    // Budget warnings
    const activeBudgets = budgets.filter(b => b.isActive);
    activeBudgets.forEach(budget => {
      const spent = personalExpenses
        .filter(e => e.category === budget.category && e.type === 'expense')
        .reduce((sum, e) => sum + e.amount, 0);
      const percentUsed = (spent / budget.amount) * 100;
      
      if (percentUsed > 80) {
        suggestions.push(`⚠️ You've used ${(percentUsed || 0).toFixed(0)}% of your ${budget.category} budget`);
      }
    });

    // Settlement suggestions
    if (userBalance) {
      const totalOwed = Object.values(userBalance.owedBy).reduce((sum, amount) => sum + amount, 0);
      const totalOwing = Object.values(userBalance.owes).reduce((sum, amount) => sum + amount, 0);
      
      if (totalOwed > 50) {
        suggestions.push(`💰 You're owed ${(totalOwed || 0).toFixed(2)} - consider settling up!`);
      }
      
      if (totalOwing > 50) {
        suggestions.push(`💳 You owe ${(totalOwing || 0).toFixed(2)} - time to settle up!`);
      }
    }

    // Spending pattern insights
    const recentExpenses = personalExpenses.slice(-10);
    const categorySpending = recentExpenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    const topCategory = Object.entries(categorySpending)
      .sort(([,a], [,b]) => b - a)[0];
    
    if (topCategory && topCategory[1] > 100) {
      suggestions.push(`📊 Your top spending category is ${topCategory[0]} (${(topCategory[1] || 0).toFixed(2)})`);
    }

    return suggestions.slice(0, 2); // Limit suggestions
  }

  // Quick action handlers
  async handleQuickAction(action: string, context: EnhancedChatContext): Promise<EnhancedChatResponse> {
    switch (action) {
      case 'balance':
        return this.getBalanceInfo(context);
      case 'owed':
        return this.getOwedInfo(context);
      case 'owing':
        return this.getOwingInfo(context);
      default:
        return this.chat(action, context);
    }
  }

  private getBalanceInfo(context: EnhancedChatContext): EnhancedChatResponse {
    const { userBalance, personalExpenses } = context;
    
    const totalOwed = userBalance ? Object.values(userBalance.owedBy).reduce((sum, amount) => sum + amount, 0) : 0;
    const totalOwing = userBalance ? Object.values(userBalance.owes).reduce((sum, amount) => sum + amount, 0) : 0;
    const netBalance = totalOwed - totalOwing;

    const personalIncome = personalExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    const personalExpenseTotal = personalExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
    const personalNetBalance = personalIncome - personalExpenseTotal;

    return {
      message: `💰 **Your Balance Summary**\n\n**Personal Balance:** ${(personalNetBalance || 0).toFixed(2)}\n**Split Balance:** ${netBalance >= 0 ? `+${(netBalance || 0).toFixed(2)}` : `-${Math.abs(netBalance || 0).toFixed(2)}`}\n\n**Details:**\n• You're owed: ${(totalOwed || 0).toFixed(2)}\n• You owe: ${(totalOwing || 0).toFixed(2)}\n• Net: ${netBalance >= 0 ? `${(netBalance || 0).toFixed(2)} in your favor` : `${Math.abs(netBalance || 0).toFixed(2)} you owe`}`,
      actions: [
        {
          id: 'view_split',
          title: '📊 View Split Details',
          type: 'navigate',
          destination: 'Split'
        },
        {
          id: 'settle_up',
          title: '🤝 Settle Up',
          type: 'navigate',
          destination: 'SettleUp'
        }
      ]
    };
  }

  private getOwedInfo(context: EnhancedChatContext): EnhancedChatResponse {
    const { userBalance, friends } = context;
    
    if (!userBalance) {
      return {
        message: "You don't have any outstanding balances right now! 🎉",
        actions: []
      };
    }

    const owedDetails = Object.entries(userBalance.owedBy)
      .filter(([, amount]) => amount > 0)
      .map(([friendId, amount]) => {
        const friend = friends.find(f => f.id === friendId);
        return `• ${friend?.name || 'Unknown'}: $${(amount || 0).toFixed(2)}`;
      });

    const totalOwed = Object.values(userBalance.owedBy).reduce((sum, amount) => sum + amount, 0);

    if (owedDetails.length === 0) {
      return {
        message: "No one owes you money right now! 🎉",
        actions: []
      };
    }

    return {
      message: `💰 **People who owe you money:**\n\n${owedDetails.join('\n')}\n\n**Total: ${(totalOwed || 0).toFixed(2)}**`,
      actions: [
        {
          id: 'settle_up',
          title: '🤝 Settle Up',
          type: 'navigate',
          destination: 'SettleUp'
        }
      ]
    };
  }

  private getOwingInfo(context: EnhancedChatContext): EnhancedChatResponse {
    const { userBalance, friends } = context;
    
    if (!userBalance) {
      return {
        message: "You don't owe anyone money right now! 🎉",
        actions: []
      };
    }

    const owingDetails = Object.entries(userBalance.owes)
      .filter(([, amount]) => amount > 0)
      .map(([friendId, amount]) => {
        const friend = friends.find(f => f.id === friendId);
        return `• ${friend?.name || 'Unknown'}: $${(amount || 0).toFixed(2)}`;
      });

    const totalOwing = Object.values(userBalance.owes).reduce((sum, amount) => sum + amount, 0);

    if (owingDetails.length === 0) {
      return {
        message: "You don't owe anyone money right now! 🎉",
        actions: []
      };
    }

    return {
      message: `💳 **People you owe money to:**\n\n${owingDetails.join('\n')}\n\n**Total: ${(totalOwing || 0).toFixed(2)}**`,
      actions: [
        {
          id: 'settle_up',
          title: '🤝 Settle Up',
          type: 'navigate',
          destination: 'SettleUp'
        }
      ]
    };
  }
}

export const enhancedAIAssistant = new EnhancedAIAssistantService();