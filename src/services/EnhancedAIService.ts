/**
 * Enhanced AI Service
 * 
 * Comprehensive AI assistant with financial coaching, guidance, and natural language understanding
 * Provides actual helpful responses, not just task suggestions
 */

import { matchUserInput, getSuggestions } from './AITrainingPatterns';
import { useExpenseStore } from '../state/expenseStore';
import { useUserStore } from '../state/userStore';

export interface EnhancedAIResponse {
  message: string;
  suggestions?: string[];
  category: 'expense' | 'income' | 'budget' | 'analysis' | 'coaching' | 'navigation' | 'general';
  data?: any;
  charts?: any[];
  actions?: any[];
  reasoning?: string;
}

export class EnhancedAIService {
  /**
   * Main chat function - processes all user messages with comprehensive understanding
   */
  async chat(message: string, context: any): Promise<EnhancedAIResponse> {
    try {
      const nlpMatch = matchUserInput(message);
      
      if (nlpMatch) {
        return await this.processIntent(nlpMatch, context);
      }
      
      // Fallback to general response with helpful suggestions
      return this.getGeneralResponse(message, context);
      
    } catch (error) {
      console.error('Chat error:', error);
      return {
        message: "I'm having trouble processing your request right now. Please try again in a moment! 😊",
        category: 'general',
        suggestions: [
          "Add 50 dollars for groceries",
          "Analyze my spending",
          "What can you help me with?"
        ]
      };
    }
  }

  /**
   * Process matched intent with comprehensive responses
   */
  private async processIntent(match: any, context: any): Promise<EnhancedAIResponse> {
    const { pattern, matches } = match;
    
    switch (pattern.intent) {
      case 'create_expense':
        return await this.processExpenseCreation(matches, context);
      
      case 'create_income':
        return await this.processIncomeCreation(matches, context);
      
      case 'split_bill':
        return await this.processBillSplitting(matches, context);
      
      case 'analyze_spending':
        return await this.processSpendingAnalysis(context);
      
      case 'create_budget':
        return await this.processBudgetCreation(matches, context);
      
      case 'financial_coaching':
        return await this.processFinancialCoaching(context);
      
      case 'check_balance':
        return await this.processBalanceInquiry(context);
      
      case 'search_transactions':
        return await this.processTransactionSearch(matches, context);
      
      // ✅ NEW: Balance & Settlement Queries
      case 'who_do_i_owe':
        return await this.processWhoDoIOwe(matches, context);
      
      case 'who_owes_me':
        return await this.processWhoOwesMe(matches, context);
      
      case 'settle_balance':
        return await this.processSettleBalance(matches, context);
      
      // ✅ NEW: Community Search
      case 'find_room':
        return await this.processFindRoom(matches, context);
      
      case 'find_roommate':
        return await this.processFindRoommate(matches, context);
      
      case 'find_item':
        return await this.processFindItem(matches, context);
      
      case 'view_events':
        return await this.processViewEvents(matches, context);
      
      // ✅ NEW: Chores & Rideshare
      case 'view_chores':
        return await this.processViewChores(matches, context);
      
      case 'leaderboard':
        return await this.processLeaderboard(matches, context);
      
      case 'view_rides':
        return await this.processViewRides(matches, context);
      
      case 'help':
        return this.getHelpResponse();
      
      default:
        return {
          message: pattern.response(matches),
          suggestions: pattern.examples?.slice(0, 3) || [],
          category: pattern.category
        };
    }
  }

  /**
   * Process expense creation with smart suggestions
   */
  private async processExpenseCreation(matches: any, context: any): Promise<EnhancedAIResponse> {
    const amount = parseFloat(matches.amount || matches.amount2 || '0');
    const merchant = matches.merchant || matches.merchant2 || '';
    const category = matches.category || this.suggestCategory(merchant);
    
    if (amount <= 0) {
      return {
        message: "I couldn't understand the amount. Please specify a valid amount, like 'Add 50 dollars for groceries'.",
        category: 'expense',
        suggestions: [
          "Add 50 dollars for groceries",
          "Create 25 dollar expense at Starbucks",
          "Log 100 dollar spending on gas"
        ]
      };
    }

    const expenseData = {
      amount,
      merchant,
      category,
      date: new Date().toISOString(),
      userId: context.currentUser?.id || '',
      type: 'expense'
    };

    return {
      message: `Perfect! I'll create an expense of $${amount}${merchant ? ` at ${merchant}` : ''}${category ? ` for ${category}` : ''}. ${this.getExpenseInsight(amount, category)}`,
      category: 'expense',
      data: expenseData,
      actions: [
        {
          label: 'Confirm & Add',
          action: 'create_expense',
          data: expenseData
        },
        {
          label: 'Add More Details',
          action: 'edit_expense',
          data: expenseData
        }
      ],
      reasoning: `Creating expense record with amount $${amount}, merchant "${merchant}", and category "${category}".`
    };
  }

  /**
   * Process income creation
   */
  private async processIncomeCreation(matches: any, context: any): Promise<EnhancedAIResponse> {
    const amount = parseFloat(matches.amount || '0');
    const source = matches.source || '';
    const category = matches.category || 'Income';
    
    if (amount <= 0) {
      return {
        message: "I couldn't understand the amount. Please specify a valid amount, like 'Add 3000 dollar income from job'.",
        category: 'income',
        suggestions: [
          "Add 3000 dollar income from job",
          "Received 500 dollars from freelance",
          "Log 1200 dollar salary payment"
        ]
      };
    }

    const incomeData = {
      amount,
      source,
      category,
      date: new Date().toISOString(),
      userId: context.currentUser?.id || '',
      type: 'income'
    };

    return {
      message: `Great! I'll add income of $${amount}${source ? ` from ${source}` : ''}${category ? ` to ${category}` : ''}. ${this.getIncomeInsight(amount)}`,
      category: 'income',
      data: incomeData,
      actions: [
        {
          label: 'Confirm & Add',
          action: 'create_income',
          data: incomeData
        },
        {
          label: 'Set as Recurring',
          action: 'create_recurring_income',
          data: incomeData
        }
      ],
      reasoning: `Creating income record with amount $${amount}, source "${source}", and category "${category}".`
    };
  }

  /**
   * Process bill splitting with detailed calculations
   */
  private async processBillSplitting(matches: any, context: any): Promise<EnhancedAIResponse> {
    const amount = parseFloat(matches.amount || '0');
    const participants = matches.participants?.split(/,\s*|\s+and\s+/) || [];
    
    if (amount <= 0 || participants.length === 0) {
      return {
        message: "I need more details to split the bill. Please specify an amount and participants, like 'Split 100 dollars with John and Sarah'.",
        category: 'expense',
        suggestions: [
          "Split 100 dollars with John and Sarah",
          "Divide 75 dollar bill with friends",
          "Split 50 dollars with my roommate"
        ]
      };
    }

    const totalPeople = participants.length + 1; // +1 for user
    const perPerson = amount / totalPeople;
    const splitData = {
      totalAmount: amount,
      participants: participants,
      userShare: perPerson,
      othersShare: perPerson,
      totalPeople: totalPeople
    };

    return {
      message: `I'll split $${amount} between you and ${participants.join(', ')}.\n\n💰 **Split Details:**\n• Total: $${amount}\n• Each person: $${perPerson.toFixed(2)}\n• Your share: $${perPerson.toFixed(2)}\n\nThis will create individual expense records for each participant.`,
      category: 'expense',
      data: splitData,
      actions: [
        {
          label: 'Create Split',
          action: 'create_bill_split',
          data: splitData
        },
        {
          label: 'Send to Participants',
          action: 'share_split',
          data: splitData
        }
      ],
      reasoning: `Calculating bill split: $${amount} ÷ ${totalPeople} people = $${perPerson.toFixed(2)} per person.`
    };
  }

  /**
   * Process spending analysis with insights
   */
  private async processSpendingAnalysis(context: any): Promise<EnhancedAIResponse> {
    const expenses = context.personalExpenses || [];
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyExpenses = expenses.filter((exp: any) => {
      const expenseDate = new Date(exp.date);
      return expenseDate.getMonth() === currentMonth && 
             expenseDate.getFullYear() === currentYear;
    });

    const totalSpent = monthlyExpenses.reduce((sum: number, exp: any) => sum + exp.amount, 0);
    const categoryBreakdown = this.calculateCategoryBreakdown(monthlyExpenses);
    const topCategories = this.getTopCategories(categoryBreakdown, 3);

    const insights = this.generateSpendingInsights(totalSpent, categoryBreakdown, monthlyExpenses);

    return {
      message: `📊 **Your Spending Analysis**\n\n💰 **This Month:** $${totalSpent.toFixed(2)}\n📈 **Top Categories:**\n${topCategories.map((cat: any) => `• ${cat.name}: $${cat.amount.toFixed(2)}`).join('\n')}\n\n💡 **Insights:**\n${insights.join('\n')}`,
      category: 'analysis',
      data: {
        totalSpent,
        categoryBreakdown,
        monthlyExpenses,
        insights
      },
      charts: [
        {
          type: 'pie',
          data: categoryBreakdown,
          title: 'Spending by Category'
        }
      ],
      actions: [
        {
          label: 'View Detailed Report',
          action: 'show_detailed_analysis',
          data: { totalSpent, categoryBreakdown }
        },
        {
          label: 'Set Budget Goals',
          action: 'create_budget',
          data: { insights }
        }
      ],
      reasoning: `Analyzed ${monthlyExpenses.length} transactions totaling $${totalSpent.toFixed(2)} for current month.`
    };
  }

  /**
   * Process budget creation with smart recommendations
   */
  private async processBudgetCreation(matches: any, context: any): Promise<EnhancedAIResponse> {
    const amount = parseFloat(matches.amount || '0');
    const category = matches.category || '';
    
    if (amount <= 0 || !category) {
      return {
        message: "I need more details to create a budget. Please specify an amount and category, like 'Create a budget of 500 dollars for groceries'.",
        category: 'budget',
        suggestions: [
          "Create a budget of 500 dollars for groceries",
          "Set a limit of 200 dollars for entertainment",
          "Budget 100 dollars for dining out"
        ]
      };
    }

    const budgetData = {
      category,
      amount,
      period: 'monthly',
      userId: context.currentUser?.id || '',
      startDate: new Date().toISOString()
    };

    const recommendations = this.getBudgetRecommendations(category, amount);

    return {
      message: `📋 **Budget Created Successfully!**\n\n💰 **${category} Budget:** $${amount}/month\n\n💡 **Recommendations:**\n${recommendations.join('\n')}\n\nI'll track your spending in this category and notify you when you're approaching your limit.`,
      category: 'budget',
      data: budgetData,
      actions: [
        {
          label: 'Confirm Budget',
          action: 'create_budget',
          data: budgetData
        },
        {
          label: 'Set Alerts',
          action: 'set_budget_alerts',
          data: budgetData
        }
      ],
      reasoning: `Creating ${category} budget with monthly limit of $${amount}.`
    };
  }

  /**
   * Process financial coaching with personalized advice
   */
  private async processFinancialCoaching(context: any): Promise<EnhancedAIResponse> {
    const expenses = context.personalExpenses || [];
    const income = context.income || [];
    
    const monthlyExpenses = this.getMonthlyTotal(expenses);
    const monthlyIncome = this.getMonthlyTotal(income);
    const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100 : 0;
    
    const coachingAdvice = this.generateCoachingAdvice(monthlyIncome, monthlyExpenses, savingsRate);

    return {
      message: `💡 **Your Financial Health Analysis**\n\n📊 **Current Status:**\n• Monthly Income: $${monthlyIncome.toFixed(2)}\n• Monthly Expenses: $${monthlyExpenses.toFixed(2)}\n• Savings Rate: ${savingsRate.toFixed(1)}%\n\n🎯 **Personalized Recommendations:**\n${coachingAdvice.join('\n')}`,
      category: 'coaching',
      data: {
        monthlyIncome,
        monthlyExpenses,
        savingsRate,
        advice: coachingAdvice
      },
      actions: [
        {
          label: 'Create Savings Plan',
          action: 'create_savings_plan',
          data: { monthlyIncome, monthlyExpenses, savingsRate }
        },
        {
          label: 'Optimize Spending',
          action: 'show_spending_optimization',
          data: { monthlyExpenses }
        }
      ],
      reasoning: `Analyzed financial health: ${savingsRate.toFixed(1)}% savings rate based on $${monthlyIncome.toFixed(2)} income and $${monthlyExpenses.toFixed(2)} expenses.`
    };
  }

  /**
   * Process balance inquiry
   */
  private async processBalanceInquiry(context: any): Promise<EnhancedAIResponse> {
    const expenses = context.personalExpenses || [];
    const income = context.income || [];
    
    const totalIncome = income.reduce((sum: number, inc: any) => sum + inc.amount, 0);
    const totalExpenses = expenses.reduce((sum: number, exp: any) => sum + exp.amount, 0);
    const balance = totalIncome - totalExpenses;
    
    const balanceStatus = balance > 0 ? 'positive' : balance < 0 ? 'negative' : 'neutral';
    const balanceMessage = this.getBalanceMessage(balance, balanceStatus);

    return {
      message: `💰 **Your Financial Summary**\n\n📈 **Total Income:** $${totalIncome.toFixed(2)}\n📉 **Total Expenses:** $${totalExpenses.toFixed(2)}\n💵 **Current Balance:** $${balance.toFixed(2)}\n\n${balanceMessage}`,
      category: 'analysis',
      data: {
        totalIncome,
        totalExpenses,
        balance,
        balanceStatus
      },
      actions: [
        {
          label: 'View Transaction History',
          action: 'show_transactions',
          data: { expenses, income }
        },
        {
          label: 'Create Budget',
          action: 'create_budget',
          data: { balance }
        }
      ],
      reasoning: `Calculated balance: $${totalIncome.toFixed(2)} income - $${totalExpenses.toFixed(2)} expenses = $${balance.toFixed(2)} balance.`
    };
  }

  /**
   * Process transaction search
   */
  private async processTransactionSearch(matches: any, context: any): Promise<EnhancedAIResponse> {
    const expenses = context.personalExpenses || [];
    const income = context.income || [];
    const allTransactions = [...expenses, ...income];
    
    let filteredTransactions = allTransactions;
    
    if (matches.amount) {
      const minAmount = parseFloat(matches.amount);
      filteredTransactions = allTransactions.filter((t: any) => t.amount >= minAmount);
    }
    
    if (matches.merchant) {
      const merchant = matches.merchant.toLowerCase();
      filteredTransactions = filteredTransactions.filter((t: any) => 
        t.merchant?.toLowerCase().includes(merchant) || 
        t.source?.toLowerCase().includes(merchant)
      );
    }

    const totalAmount = filteredTransactions.reduce((sum: number, t: any) => sum + t.amount, 0);
    const recentTransactions = filteredTransactions
      .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);

    return {
      message: `🔍 **Search Results**\n\nFound ${filteredTransactions.length} transactions${matches.amount ? ` over $${matches.amount}` : ''}${matches.merchant ? ` at ${matches.merchant}` : ''}\n\n💰 **Total Amount:** $${totalAmount.toFixed(2)}\n\n📋 **Recent Transactions:**\n${recentTransactions.map((t: any) => 
        `• ${t.merchant || t.source}: $${t.amount.toFixed(2)} (${new Date(t.date).toLocaleDateString()})`
      ).join('\n')}`,
      category: 'analysis',
      data: {
        transactions: filteredTransactions,
        totalAmount,
        recentTransactions
      },
      actions: [
        {
          label: 'View All Results',
          action: 'show_all_transactions',
          data: { transactions: filteredTransactions }
        },
        {
          label: 'Export Data',
          action: 'export_transactions',
          data: { transactions: filteredTransactions }
        }
      ],
      reasoning: `Found ${filteredTransactions.length} matching transactions with total value of $${totalAmount.toFixed(2)}.`
    };
  }

  /**
   * Get general help response
   */
  private getHelpResponse(): EnhancedAIResponse {
    return {
      message: `🤖 **I'm your Personal Financial AI Assistant!**\n\nI can help you with:\n\n💰 **Expense Tracking** - Add expenses by voice or text\n📊 **Spending Analysis** - Understand your spending patterns\n🧾 **Bill Splitting** - Split costs with friends and family\n📈 **Budget Management** - Create and track budgets\n💡 **Financial Coaching** - Get personalized money advice\n🔍 **Transaction Search** - Find specific purchases\n\n**Just speak or type naturally** - I understand context and intent! Try saying:\n• "Add 50 dollars for groceries"\n• "Analyze my spending"\n• "Split 100 dollars with friends"\n• "Help me save money"`,
      category: 'general',
      suggestions: [
        "Add 50 dollars for groceries",
        "Analyze my spending",
        "Split 100 dollars with friends",
        "Help me save money",
        "What's my balance?",
        "Create a budget for dining out"
      ]
    };
  }

  /**
   * Get general response for unmatched input
   */
  private getGeneralResponse(message: string, context: any): EnhancedAIResponse {
    const suggestions = getSuggestions(message);
    
    return {
      message: `I understand you're asking about "${message}". Let me help you with that!\n\nHere are some things I can assist you with:`,
      category: 'general',
      suggestions: suggestions.slice(0, 4),
      actions: [
        {
          label: 'Show All Features',
          action: 'show_features',
          data: {}
        },
        {
          label: 'Get Financial Advice',
          action: 'financial_coaching',
          data: {}
        }
      ]
    };
  }

  // Helper methods for insights and analysis
  private suggestCategory(merchant: string): string {
    const categoryMap: { [key: string]: string } = {
      'starbucks': 'Coffee & Drinks',
      'mcdonald': 'Fast Food',
      'walmart': 'Groceries',
      'target': 'Shopping',
      'amazon': 'Online Shopping',
      'gas': 'Transportation',
      'shell': 'Transportation',
      'exxon': 'Transportation'
    };
    
    const lowerMerchant = merchant.toLowerCase();
    for (const [key, category] of Object.entries(categoryMap)) {
      if (lowerMerchant.includes(key)) {
        return category;
      }
    }
    
    return 'Other';
  }

  private getExpenseInsight(amount: number, category: string): string {
    if (amount > 100) {
      return "This is a significant expense. Consider if this fits within your budget.";
    } else if (amount < 10) {
      return "Small expense recorded. These can add up quickly!";
    } else {
      return "Expense logged successfully.";
    }
  }

  private getIncomeInsight(amount: number): string {
    if (amount > 2000) {
      return "Great income! Consider setting aside some for savings.";
    } else if (amount < 500) {
      return "Income recorded. Every bit helps with your financial goals!";
    } else {
      return "Income logged successfully.";
    }
  }

  private calculateCategoryBreakdown(expenses: any[]): any[] {
    const breakdown: { [key: string]: number } = {};
    
    expenses.forEach(expense => {
      const category = expense.category || 'Other';
      breakdown[category] = (breakdown[category] || 0) + expense.amount;
    });
    
    return Object.entries(breakdown).map(([name, amount]) => ({
      name,
      amount,
      color: this.getCategoryColor(name)
    }));
  }

  private getTopCategories(breakdown: any[], limit: number): any[] {
    return breakdown
      .sort((a, b) => b.amount - a.amount)
      .slice(0, limit);
  }

  private generateSpendingInsights(totalSpent: number, breakdown: any[], expenses: any[]): string[] {
    const insights: string[] = [];
    
    if (totalSpent > 2000) {
      insights.push("• Your monthly spending is quite high. Consider reviewing your budget.");
    } else if (totalSpent < 500) {
      insights.push("• Great job keeping expenses low this month!");
    }
    
    const topCategory = breakdown[0];
    if (topCategory && topCategory.amount > totalSpent * 0.4) {
      insights.push(`• ${topCategory.name} is your biggest expense category (${((topCategory.amount/totalSpent)*100).toFixed(0)}% of total spending).`);
    }
    
    const dailyAverage = totalSpent / 30;
    insights.push(`• You're spending an average of $${dailyAverage.toFixed(2)} per day.`);
    
    return insights;
  }

  private getBudgetRecommendations(category: string, amount: number): string[] {
    const recommendations: string[] = [];
    
    const categoryLimits: { [key: string]: { min: number; max: number; advice: string } } = {
      'groceries': { min: 200, max: 800, advice: 'Consider meal planning to optimize grocery spending' },
      'dining out': { min: 100, max: 400, advice: 'Try cooking at home more often to save money' },
      'entertainment': { min: 50, max: 300, advice: 'Look for free or low-cost entertainment options' },
      'transportation': { min: 100, max: 500, advice: 'Consider carpooling or public transport to reduce costs' }
    };
    
    const limits = categoryLimits[category.toLowerCase()];
    if (limits) {
      if (amount < limits.min) {
        recommendations.push(`• Your budget seems low for ${category}. Consider increasing to $${limits.min}-$${limits.max}.`);
      } else if (amount > limits.max) {
        recommendations.push(`• Your budget is quite high for ${category}. Consider reducing to $${limits.min}-$${limits.max}.`);
      }
      recommendations.push(`• ${limits.advice}`);
    }
    
    recommendations.push('• Set up alerts when you reach 80% of your budget');
    recommendations.push('• Review and adjust your budget monthly');
    
    return recommendations;
  }

  private getMonthlyTotal(transactions: any[]): number {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    return transactions
      .filter(t => {
        const date = new Date(t.date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      })
      .reduce((sum, t) => sum + t.amount, 0);
  }

  private generateCoachingAdvice(income: number, expenses: number, savingsRate: number): string[] {
    const advice: string[] = [];
    
    if (savingsRate < 10) {
      advice.push("• Your savings rate is below 10%. Aim for at least 20% for healthy finances.");
      advice.push("• Review your expenses to identify areas where you can cut back.");
    } else if (savingsRate >= 20) {
      advice.push("• Excellent savings rate! You're on track for financial security.");
    }
    
    if (expenses > income * 0.8) {
      advice.push("• Your expenses are high relative to income. Consider creating a stricter budget.");
    }
    
    advice.push("• Build an emergency fund with 3-6 months of expenses.");
    advice.push("• Consider investing your savings for long-term growth.");
    
    return advice;
  }

  private getBalanceMessage(balance: number, status: string): string {
    switch (status) {
      case 'positive':
        return "🎉 Great job! You have a positive balance. Consider investing your surplus.";
      case 'negative':
        return "⚠️ You're spending more than you earn. Focus on reducing expenses or increasing income.";
      default:
        return "📊 Your income and expenses are balanced. Keep up the good work!";
    }
  }

  private getCategoryColor(category: string): string {
    const colors = [
      '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', 
      '#06B6D4', '#84CC16', '#F97316', '#EC4899'
    ];
    
    const hash = category.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    return colors[Math.abs(hash) % colors.length];
  }

  // ==================== NEW HANDLERS ====================

  /**
   * Handle "How much do I owe [friend]?"
   */
  private async processWhoDoIOwe(matches: any, context: any): Promise<EnhancedAIResponse> {
    const friendName = matches.friend_name;
    
    if (!friendName) {
      return {
        message: "Who would you like to check your balance with?",
        category: 'navigation',
        suggestions: [
          'Show all my balances',
          'Who owes me?',
          'View expenses'
        ]
      };
    }

    // Find friend by name
    const friend = context.friends?.find((f: any) => 
      f.name.toLowerCase().includes(friendName.toLowerCase())
    );

    if (!friend) {
      return {
        message: `I couldn't find a friend named "${friendName}". Would you like to add them first?`,
        category: 'navigation',
        suggestions: [
          'Show all my friends',
          'Add a new friend',
          'View all balances'
        ],
        actions: [{
          label: 'Add Friend',
          action: 'navigate',
          data: { screen: 'AddFriend' }
        }]
      };
    }

    // Get balance from context
    const userBalance = context.userBalance || context.balances?.find((b: any) => b.userId === context.currentUser?.id);
    const amountOwed = userBalance?.owes?.[friend.id] || 0;

    if (amountOwed === 0) {
      return {
        message: `✅ Great news! You don't owe ${friend.name} any money. You're all settled up!`,
        category: 'navigation',
        data: {
          friendId: friend.id,
          friendName: friend.name,
          amount: 0
        },
        suggestions: [
          'Who owes me?',
          'View all balances',
          'Show expenses with ' + friend.name
        ]
      };
    }

    return {
      message: `💰 You owe **${friend.name}** $${amountOwed.toFixed(2)}`,
      category: 'navigation',
      data: {
        friendId: friend.id,
        friendName: friend.name,
        amount: amountOwed
      },
      actions: [
        {
          label: `Settle $${amountOwed.toFixed(2)} with ${friend.name}`,
          action: 'navigate',
          data: { 
            screen: 'SettleUp', 
            params: { 
              friendId: friend.id, 
              friendName: friend.name 
            } 
          }
        },
        {
          label: 'View Shared Expenses',
          action: 'navigate',
          data: { 
            screen: 'ExpenseHistory',
            params: { friendId: friend.id }
          }
        }
      ],
      suggestions: [
        `Send payment reminder to ${friend.name}`,
        'Who owes me?',
        'View all balances'
      ]
    };
  }

  /**
   * Handle "Who owes me?"
   */
  private async processWhoOwesMe(matches: any, context: any): Promise<EnhancedAIResponse> {
    const friendName = matches.friend_name;
    const userBalance = context.userBalance || context.balances?.find((b: any) => b.userId === context.currentUser?.id);

    if (!friendName) {
      // Show all people who owe user
      if (!userBalance || Object.keys(userBalance.owedBy || {}).length === 0) {
        return {
          message: "🎉 Nobody owes you money right now. All your friends have settled up!",
          category: 'navigation',
          suggestions: [
            'How much do I owe?',
            'View all balances',
            'Show my expenses'
          ]
        };
      }

      const owedList = Object.entries(userBalance.owedBy || {})
        .map(([friendId, amount]: [string, any]) => {
          const friend = context.friends?.find((f: any) => f.id === friendId);
          return { friendId, friendName: friend?.name || 'Someone', amount };
        });

      const totalOwed = owedList.reduce((sum, item) => sum + item.amount, 0);
      const summary = owedList.slice(0, 3).map(item => 
        `• ${item.friendName}: $${item.amount.toFixed(2)}`
      ).join('\n');

      return {
        message: `💰 **People who owe you:**\n\n${summary}${owedList.length > 3 ? `\n\n...and ${owedList.length - 3} more` : ''}\n\n**Total:** $${totalOwed.toFixed(2)}`,
        category: 'navigation',
        data: { owedList, totalOwed },
        actions: [{
          label: 'View All Balances',
          action: 'navigate',
          data: { screen: 'SettleUp' }
        }],
        suggestions: [
          'How much do I owe?',
          'Send payment reminders'
        ]
      };
    }

    // Specific friend query
    const friend = context.friends?.find((f: any) => 
      f.name.toLowerCase().includes(friendName.toLowerCase())
    );

    if (!friend) {
      return {
        message: `I couldn't find a friend named "${friendName}".`,
        category: 'navigation',
        suggestions: [
          'Who owes me money?',
          'Show all my friends'
        ]
      };
    }

    const amountOwed = userBalance?.owedBy?.[friend.id] || 0;

    if (amountOwed === 0) {
      return {
        message: `${friend.name} doesn't owe you any money. You're all settled up! ✅`,
        category: 'navigation'
      };
    }

    return {
      message: `💰 **${friend.name}** owes you $${amountOwed.toFixed(2)}`,
      category: 'navigation',
      data: {
        friendId: friend.id,
        friendName: friend.name,
        amount: amountOwed
      },
      actions: [{
        label: 'Send Payment Reminder',
        action: 'send_reminder',
        data: { friendId: friend.id, amount: amountOwed }
      }],
      suggestions: [
        'View shared expenses',
        'How much do I owe?'
      ]
    };
  }

  /**
   * Handle "Settle with [friend]"
   */
  private async processSettleBalance(matches: any, context: any): Promise<EnhancedAIResponse> {
    const friendName = matches.friend_name;

    if (!friendName) {
      return {
        message: "Who would you like to settle up with?",
        category: 'navigation',
        actions: [{
          label: 'View All Balances',
          action: 'navigate',
          data: { screen: 'SettleUp' }
        }]
      };
    }

    const friend = context.friends?.find((f: any) => 
      f.name.toLowerCase().includes(friendName.toLowerCase())
    );

    if (!friend) {
      return {
        message: `I couldn't find a friend named "${friendName}".`,
        category: 'navigation'
      };
    }

    const userBalance = context.userBalance || context.balances?.find((b: any) => b.userId === context.currentUser?.id);
    const amountOwed = userBalance?.owes?.[friend.id] || 0;

    if (amountOwed === 0) {
      return {
        message: `You don't owe ${friend.name} anything. You're all settled! ✅`,
        category: 'navigation'
      };
    }

    return {
      message: `Ready to settle $${amountOwed.toFixed(2)} with ${friend.name}?`,
      category: 'navigation',
      data: {
        friendId: friend.id,
        friendName: friend.name,
        amount: amountOwed
      },
      actions: [{
        label: `Settle $${amountOwed.toFixed(2)}`,
        action: 'navigate',
        data: { 
          screen: 'SettleUp',
          params: {
            friendId: friend.id,
            friendName: friend.name
          }
        }
      }]
    };
  }

  /**
   * Handle "Find a room" or "Is there any room available?"
   */
  private async processFindRoom(matches: any, context: any): Promise<EnhancedAIResponse> {
    try {
      // Import community service dynamically
      const { UnifiedCommunityService } = await import('./UnifiedCommunityService');
      const communityService = UnifiedCommunityService.getInstance();
      
      const rooms = await communityService.getRoomListings(20);
      const availableRooms = rooms.filter((r: any) => r.status === 'active');

      if (availableRooms.length === 0) {
        return {
          message: "I couldn't find any available rooms right now. Would you like to create a roommate search post instead?",
          category: 'navigation',
          actions: [
            {
              label: 'Create Roommate Search',
              action: 'navigate',
              data: { screen: 'CreateListing', params: { type: 'roommate_search' } }
            },
            {
              label: 'Browse Community',
              action: 'navigate',
              data: { screen: 'Community' }
            }
          ],
          suggestions: ['Find a roommate', 'Show marketplace items']
        };
      }

      const topRooms = availableRooms.slice(0, 3);
      const roomSummary = topRooms.map((room: any, i: number) => 
        `${i + 1}. **${room.title}** - $${room.rent}/mo in ${room.city}`
      ).join('\n');

      return {
        message: `🏠 Found **${availableRooms.length}** available room${availableRooms.length === 1 ? '' : 's'}!\n\n${roomSummary}${availableRooms.length > 3 ? `\n\n...and ${availableRooms.length - 3} more` : ''}`,
        category: 'navigation',
        data: { rooms: topRooms, totalCount: availableRooms.length },
        actions: [
          {
            label: `View ${topRooms[0].title}`,
            action: 'navigate',
            data: { screen: 'RoomListingDetail', params: { roomId: topRooms[0].id } }
          },
          {
            label: `See All ${availableRooms.length} Rooms`,
            action: 'navigate',
            data: { screen: 'Community', params: { initialFilter: 'rooms' } }
          }
        ],
        suggestions: ['Find a roommate', 'Show marketplace']
      };

    } catch (error) {
      console.error('[AI] Error finding rooms:', error);
      return {
        message: "I'm having trouble searching for rooms. Let me open the community for you to browse manually.",
        category: 'navigation',
        actions: [{
          label: 'Open Community',
          action: 'navigate',
          data: { screen: 'Community' }
        }]
      };
    }
  }

  /**
   * Handle "Looking for a roommate"
   */
  private async processFindRoommate(matches: any, context: any): Promise<EnhancedAIResponse> {
    try {
      const { UnifiedCommunityService } = await import('./UnifiedCommunityService');
      const communityService = UnifiedCommunityService.getInstance();
      
      const searches = await communityService.getRoommateSearches(20);
      const activeSearches = searches.filter((s: any) => s.status === 'active');

      if (activeSearches.length === 0) {
        return {
          message: "No active roommate searches at the moment. Would you like to create one?",
          category: 'navigation',
          actions: [{
            label: 'Create Roommate Search',
            action: 'navigate',
            data: { screen: 'CreateListing', params: { type: 'roommate_search' } }
          }],
          suggestions: ['Find a room', 'Show marketplace']
        };
      }

      const topSearches = activeSearches.slice(0, 3);
      const searchSummary = topSearches.map((search: any, i: number) => 
        `${i + 1}. **${search.title}** - $${search.budget.min}-${search.budget.max} in ${search.preferredCities?.join(', ') || 'Various'}`
      ).join('\n');

      return {
        message: `👥 Found **${activeSearches.length}** ${activeSearches.length === 1 ? 'person' : 'people'} looking for roommates!\n\n${searchSummary}`,
        category: 'navigation',
        data: { searches: topSearches, totalCount: activeSearches.length },
        actions: [
          {
            label: `View ${topSearches[0].title}`,
            action: 'navigate',
            data: { screen: 'RoommateSearchDetail', params: { searchId: topSearches[0].id } }
          },
          {
            label: `See All Searches`,
            action: 'navigate',
            data: { screen: 'Community', params: { initialFilter: 'roommate_searches' } }
          }
        ]
      };

    } catch (error) {
      console.error('[AI] Error finding roommates:', error);
      return {
        message: "Let me open the community for you to browse roommate searches.",
        category: 'navigation',
        actions: [{
          label: 'Open Community',
          action: 'navigate',
          data: { screen: 'Community' }
        }]
      };
    }
  }

  /**
   * Handle "Looking for [item]" marketplace search
   */
  private async processFindItem(matches: any, context: any): Promise<EnhancedAIResponse> {
    try {
      const itemName = matches.item_name || '';
      const { UnifiedCommunityService } = await import('./UnifiedCommunityService');
      const communityService = UnifiedCommunityService.getInstance();
      
      const items = await communityService.getMarketplaceItems(50);
      const availableItems = items.filter((item: any) => item.status === 'available');

      // Filter by item name if provided
      let matchedItems = availableItems;
      if (itemName) {
        matchedItems = availableItems.filter((item: any) => 
          item.title.toLowerCase().includes(itemName.toLowerCase()) ||
          item.description?.toLowerCase().includes(itemName.toLowerCase()) ||
          item.category.toLowerCase().includes(itemName.toLowerCase())
        );
      }

      if (matchedItems.length === 0) {
        return {
          message: itemName 
            ? `I couldn't find any "${itemName}" in the marketplace. Check back later or create a wanted post!`
            : "The marketplace is empty right now.",
          category: 'navigation',
          actions: [{
            label: 'Browse Marketplace',
            action: 'navigate',
            data: { screen: 'Community', params: { initialFilter: 'marketplace' } }
          }]
        };
      }

      const topItems = matchedItems.slice(0, 3);
      const itemsSummary = topItems.map((item: any, i: number) => 
        `${i + 1}. **${item.title}** - $${item.price} (${item.condition})`
      ).join('\n');

      return {
        message: `🛒 Found **${matchedItems.length}** ${itemName ? `"${itemName}"` : 'item'}${matchedItems.length === 1 ? '' : 's'}!\n\n${itemsSummary}`,
        category: 'navigation',
        data: { items: topItems, totalCount: matchedItems.length },
        actions: [
          {
            label: `View ${topItems[0].title}`,
            action: 'navigate',
            data: { screen: 'MarketplaceItemDetail', params: { itemId: topItems[0].id } }
          },
          {
            label: `See All ${matchedItems.length} Items`,
            action: 'navigate',
            data: { screen: 'Community', params: { initialFilter: 'marketplace' } }
          }
        ]
      };

    } catch (error) {
      console.error('[AI] Error finding items:', error);
      return {
        message: "Let me open the marketplace for you to browse.",
        category: 'navigation',
        actions: [{
          label: 'Open Marketplace',
          action: 'navigate',
          data: { screen: 'Community' }
        }]
      };
    }
  }

  /**
   * Handle "Show events" or "What events are happening?"
   */
  private async processViewEvents(matches: any, context: any): Promise<EnhancedAIResponse> {
    try {
      const { UnifiedCommunityService } = await import('./UnifiedCommunityService');
      const communityService = UnifiedCommunityService.getInstance();
      
      const events = await communityService.getCommunityEvents(20);
      const upcomingEvents = events.filter((e: any) => 
        e.status === 'upcoming' && new Date(e.startDate) > new Date()
      );

      if (upcomingEvents.length === 0) {
        return {
          message: "No upcoming events at the moment. Would you like to create one?",
          category: 'navigation',
          actions: [{
            label: 'Create Event',
            action: 'navigate',
            data: { screen: 'CreateListing', params: { type: 'event' } }
          }]
        };
      }

      const topEvents = upcomingEvents.slice(0, 3);
      const eventsSummary = topEvents.map((event: any, i: number) => 
        `${i + 1}. **${event.title}** - ${new Date(event.startDate).toLocaleDateString()}`
      ).join('\n');

      return {
        message: `🎉 **${upcomingEvents.length}** upcoming event${upcomingEvents.length === 1 ? '' : 's'}:\n\n${eventsSummary}`,
        category: 'navigation',
        data: { events: topEvents, totalCount: upcomingEvents.length },
        actions: [
          {
            label: `View ${topEvents[0].title}`,
            action: 'navigate',
            data: { screen: 'EventDetail', params: { eventId: topEvents[0].id } }
          },
          {
            label: 'See All Events',
            action: 'navigate',
            data: { screen: 'Community', params: { initialFilter: 'events' } }
          }
        ]
      };

    } catch (error) {
      console.error('[AI] Error finding events:', error);
      return {
        message: "Let me open the community events for you.",
        category: 'navigation',
        actions: [{
          label: 'Open Events',
          action: 'navigate',
          data: { screen: 'Community' }
        }]
      };
    }
  }

  /**
   * Handle "Show my chores"
   */
  private async processViewChores(matches: any, context: any): Promise<EnhancedAIResponse> {
    const userChores = context.chores || [];
    const pendingChores = userChores.filter((c: any) => c.status === 'pending' || c.status === 'in_progress');
    const completedToday = userChores.filter((c: any) => {
      const completedAt = new Date(c.completedAt || 0);
      const today = new Date();
      return c.status === 'completed' && 
             completedAt.toDateString() === today.toDateString();
    });

    if (pendingChores.length === 0 && completedToday.length === 0) {
      return {
        message: "You don't have any chores assigned yet. Check the chores screen!",
        category: 'navigation',
        actions: [{
          label: 'View All Chores',
          action: 'navigate',
          data: { screen: 'Chores' }
        }]
      };
    }

    const totalPoints = userChores.reduce((sum: number, c: any) => sum + (c.points || 0), 0);
    const choresSummary = pendingChores.slice(0, 3).map((c: any, i: number) => 
      `${i + 1}. ${c.title} (${c.points} points)`
    ).join('\n');

    return {
      message: `✓ **Your Chores:**\n\n${choresSummary || 'All done!'}\n\n📊 ${pendingChores.length} pending • ${completedToday.length} completed today • ${totalPoints} total points`,
      category: 'navigation',
      data: { pendingChores, completedToday, totalPoints },
      actions: [
        {
          label: 'View All Chores',
          action: 'navigate',
          data: { screen: 'Chores' }
        },
        {
          label: 'View Leaderboard',
          action: 'navigate',
          data: { screen: 'Leaderboard' }
        }
      ]
    };
  }

  /**
   * Handle "Show leaderboard"
   */
  private async processLeaderboard(matches: any, context: any): Promise<EnhancedAIResponse> {
    return {
      message: "Let me show you the chore leaderboard rankings! 🏆",
      category: 'navigation',
      actions: [{
        label: 'View Leaderboard',
        action: 'navigate',
        data: { screen: 'Leaderboard' }
      }],
      suggestions: [
        'Show my chores',
        'My points total'
      ]
    };
  }

  /**
   * Handle "Show ride history"
   */
  private async processViewRides(matches: any, context: any): Promise<EnhancedAIResponse> {
    const rides = context.rideHistory || [];
    
    if (rides.length === 0) {
      return {
        message: "You haven't logged any rides yet. Start tracking your rideshare expenses!",
        category: 'navigation',
        actions: [{
          label: 'Log First Ride',
          action: 'navigate',
          data: { screen: 'RideLogger' }
        }]
      };
    }

    const totalRides = rides.length;
    const totalAmount = rides.reduce((sum: number, r: any) => sum + (r.totalCost || 0), 0);
    const avgCost = totalAmount / totalRides;

    return {
      message: `🚗 **Ride History:**\n\n📊 ${totalRides} rides • $${totalAmount.toFixed(2)} total • $${avgCost.toFixed(2)} average`,
      category: 'navigation',
      data: { totalRides, totalAmount, avgCost },
      actions: [
        {
          label: 'View Ride History',
          action: 'navigate',
          data: { screen: 'RideshareHistory' }
        },
        {
          label: 'Log New Ride',
          action: 'navigate',
          data: { screen: 'RideLogger' }
        }
      ]
    };
  }
}