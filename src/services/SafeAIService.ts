import { getAnthropicClient } from '../api/anthropic';

interface SafeChatContext {
  expenses: any[];
  personalExpenses: any[];
  budgets: any[];
  goals: any[];
  friends: any[];
  currentUser: any;
  userBalance: any;
}

export class SafeAIService {
  private conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  async chat(userMessage: string, context: SafeChatContext) {
    try {
      const client = getAnthropicClient();
      
      // Safe context building with null checks
      const personalIncome = (context.personalExpenses || [])
        .filter(e => e?.type === 'income')
        .reduce((sum, e) => sum + Number(e?.amount || 0), 0);
      
      const personalExpenses = (context.personalExpenses || [])
        .filter(e => e?.type === 'expense')
        .reduce((sum, e) => sum + Number(e?.amount || 0), 0);
      
      const personalBalance = personalIncome - personalExpenses;

      const systemPrompt = `You are Finley, a friendly AI assistant for BillChop expense tracking app.

Current user: ${context.currentUser?.name || 'User'}
Personal balance: $${personalBalance.toFixed(2)}
Budgets: ${(context.budgets || []).length} active
Goals: ${(context.goals || []).length} active
Friends: ${(context.friends || []).length} total

Help with:
- Balance checking
- Expense splitting
- Budget tracking
- Money management tips
- App navigation

Be friendly, helpful, and use emojis appropriately.`;

      const response = await client.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1000,
        messages: [
          ...this.conversationHistory,
          { role: 'user', content: userMessage }
        ],
        system: systemPrompt
      });

      const content = (response.content[0] as any)?.text || "I'm here to help with your finances! 💰";
      
      this.conversationHistory.push(
        { role: 'user', content: userMessage },
        { role: 'assistant', content }
      );

      return {
        message: content,
        actions: this.generateQuickActions(userMessage)
      };

    } catch (error) {
      console.error('AI Service Error:', error);
      return {
        message: "I'm here to help! Ask me about your expenses, budgets, or splitting bills with friends. 😊",
        actions: [
          { label: '💰 Check Balance', action: 'balance' },
          { label: '📊 View Budgets', action: 'budgets' },
          { label: '➕ Add Expense', action: 'add_expense' }
        ]
      };
    }
  }

  private generateQuickActions(message: string) {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('balance') || lowerMessage.includes('owe')) {
      return [
        { label: '💰 Check Full Balance', action: 'balance' },
        { label: '💳 Settle Up', action: 'settle' }
      ];
    }
    
    if (lowerMessage.includes('budget') || lowerMessage.includes('spending')) {
      return [
        { label: '📊 View Budgets', action: 'budgets' },
        { label: '➕ Create Budget', action: 'create_budget' }
      ];
    }
    
    return [
      { label: '➕ Add Expense', action: 'add_expense' },
      { label: '👥 Split Bill', action: 'split_bill' },
      { label: '💰 Check Balance', action: 'balance' }
    ];
  }
}

export const safeAIService = new SafeAIService();