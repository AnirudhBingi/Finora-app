// AI API removed - using simple fallback responses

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
  private conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = [];

  async chat(userMessage: string, context: SafeChatContext) {
    try {
      // AI API removed - using simple fallback responses
      const personalIncome = (context.personalExpenses || [])
        .filter((e) => e?.type === "income")
        .reduce((sum, e) => sum + Number(e?.amount || 0), 0);

      const personalExpenses = (context.personalExpenses || [])
        .filter((e) => e?.type === "expense")
        .reduce((sum, e) => sum + Number(e?.amount || 0), 0);

      const personalBalance = personalIncome - personalExpenses;

      // Simple response generation based on user input
      const lowerMessage = userMessage.toLowerCase();
      let response = "I'm here to help with your finances! 💰";

      if (lowerMessage.includes("balance") || lowerMessage.includes("owe")) {
        response = `Your current balance is $${personalBalance.toFixed(2)} 💰`;
      } else if (lowerMessage.includes("budget") || lowerMessage.includes("spending")) {
        response = `You have ${(context.budgets || []).length} active budgets 📊`;
      } else if (lowerMessage.includes("goal") || lowerMessage.includes("target")) {
        response = `You have ${(context.goals || []).length} active financial goals 🎯`;
      } else if (lowerMessage.includes("friend") || lowerMessage.includes("split")) {
        response = `You can split expenses with ${(context.friends || []).length} friends 👥`;
      } else if (lowerMessage.includes("help") || lowerMessage.includes("what")) {
        response = "I can help you check balances, view budgets, track goals, and manage expenses! 💡";
      }

      this.conversationHistory.push({ role: "user", content: userMessage }, { role: "assistant", content: response });

      return {
        message: response,
        actions: this.generateQuickActions(userMessage),
      };
    } catch (error) {
      console.error("AI Service Error:", error);
      return {
        message: "I'm here to help! Ask me about your expenses, budgets, or splitting bills with friends. 😊",
        actions: [
          { label: "💰 Check Balance", action: "balance" },
          { label: "📊 View Budgets", action: "budgets" },
          { label: "➕ Add Expense", action: "add_expense" },
        ],
      };
    }
  }

  private generateQuickActions(message: string) {
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes("balance") || lowerMessage.includes("owe")) {
      return [
        { label: "💰 Check Full Balance", action: "balance" },
        { label: "💳 Settle Up", action: "settle" },
      ];
    }

    if (lowerMessage.includes("budget") || lowerMessage.includes("spending")) {
      return [
        { label: "📊 View Budgets", action: "budgets" },
        { label: "➕ Create Budget", action: "create_budget" },
      ];
    }

    return [
      { label: "➕ Add Expense", action: "add_expense" },
      { label: "👥 Split Bill", action: "split_bill" },
      { label: "💰 Check Balance", action: "balance" },
    ];
  }
}

export const safeAIService = new SafeAIService();
