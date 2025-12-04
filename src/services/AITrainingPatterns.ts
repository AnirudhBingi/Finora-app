/**
 * AI Training Patterns
 * 
 * Comprehensive natural language understanding patterns for financial AI assistant
 * Based on modern AI assistant patterns (ChatGPT, Google Assistant, etc.)
 */

export interface NLPPattern {
  id: string;
  intent: string;
  patterns: RegExp[];
  examples: string[];
  entities: string[];
  response: (matches: any) => string;
  requiresConfirmation?: boolean;
  safetyLevel: 'safe' | 'caution' | 'danger';
  category: 'expense' | 'income' | 'budget' | 'analysis' | 'coaching' | 'navigation' | 'general';
}

export interface NLPMatch {
  pattern: NLPPattern;
  matches: any;
  confidence: number;
}

// Comprehensive natural language patterns for financial AI
export const AI_PATTERNS: NLPPattern[] = [
  // === EXPENSE MANAGEMENT ===
  {
    id: 'expense_voice_entry',
    intent: 'create_expense',
    patterns: [
      /(?:add|create|log|record)\s+(?:a\s+)?\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:expense|spending|purchase)\s*(?:of|for|at)?\s*([A-Za-z\s]+?)(?:\s+(?:to|for)\s+([A-Za-z\s]+))?/i,
      /(?:add|create|log|record)\s+(?:a\s+)?\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:at|from)\s+([A-Za-z\s]+?)(?:\s+(?:to|for)\s+([A-Za-z\s]+))?/i,
      /(?:spent|paid)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:on|for|at)\s+([A-Za-z\s]+?)(?:\s+(?:to|for)\s+([A-Za-z\s]+))?/i,
      /(?:bought|purchased)\s+([A-Za-z\s]+?)\s+(?:for|at)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?(?:\s+(?:to|for)\s+([A-Za-z\s]+))?/i,
    ],
    examples: [
      'Add 50 dollars for groceries at Walmart',
      'Create 25 dollar expense at Starbucks',
      'Log 100 dollar spending on gas',
      'Record 15 dollar purchase at Target',
      'I spent 30 dollars on lunch',
      'Paid 75 dollars for groceries',
      'Bought coffee for 5 dollars at Starbucks'
    ],
    entities: ['amount', 'merchant', 'category'],
    response: (matches) => {
      const amount = matches.amount || matches.amount2;
      const merchant = matches.merchant || matches.merchant2;
      const category = matches.category;
      return `I'll create an expense of $${amount}${merchant ? ` at ${merchant}` : ''}${category ? ` for ${category}` : ''}. Let me add this to your records.`;
    },
    requiresConfirmation: true,
    safetyLevel: 'safe',
    category: 'expense'
  },

  // === INCOME MANAGEMENT ===
  {
    id: 'income_voice_entry',
    intent: 'create_income',
    patterns: [
      /(?:add|create|log|record)\s+(?:a\s+)?\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:income|salary|wage|earnings|payment)\s*(?:from|at)?\s*([A-Za-z\s]+?)(?:\s+(?:to|for)\s+([A-Za-z\s]+))?/i,
      /(?:received|got|earned)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:from|at)\s+([A-Za-z\s]+?)(?:\s+(?:to|for)\s+([A-Za-z\s]+))?/i,
      /(?:salary|paycheck|payment)\s+(?:of|for)?\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:from|at)?\s*([A-Za-z\s]+?)(?:\s+(?:to|for)\s+([A-Za-z\s]+))?/i,
    ],
    examples: [
      'Add 3000 dollar income from job',
      'Received 500 dollars from freelance work',
      'Log 1200 dollar salary payment',
      'Got 200 dollars from side gig',
      'Earned 150 dollars from consulting'
    ],
    entities: ['amount', 'source', 'category'],
    response: (matches) => {
      const amount = matches.amount;
      const source = matches.source;
      const category = matches.category;
      return `I'll add income of $${amount}${source ? ` from ${source}` : ''}${category ? ` to ${category}` : ''} to your records.`;
    },
    requiresConfirmation: true,
    safetyLevel: 'safe',
    category: 'income'
  },

  // === BILL SPLITTING ===
  {
    id: 'split_bill_natural',
    intent: 'split_bill',
    patterns: [
      /(?:split|divide)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:with|among|between)\s+([A-Za-z\s,]+)/i,
      /(?:split|divide)\s+(?:a\s+)?\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:bill|expense|cost)\s*(?:with|among|between)\s+([A-Za-z\s,]+)/i,
      /(?:share|split)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:with|among|between)\s+([A-Za-z\s,]+)/i,
    ],
    examples: [
      'Split 100 dollars with John and Sarah',
      'Divide 75 dollar bill with friends',
      'Split 50 dollars with my roommate',
      'Share 120 dollars among 4 people',
      'Split 200 dollar dinner with the group'
    ],
    entities: ['amount', 'participants'],
    response: (matches) => {
      const amount = matches.amount;
      const participants = matches.participants.split(/,\s*|\s+and\s+/);
      const totalPeople = participants.length + 1; // +1 for user
      const perPerson = (parseFloat(amount) / totalPeople).toFixed(2);
      return `I'll split $${amount} between you and ${participants.join(', ')}. Each person owes $${perPerson}. Let me create this split for you.`;
    },
    requiresConfirmation: true,
    safetyLevel: 'safe',
    category: 'expense'
  },

  // === SPENDING ANALYSIS ===
  {
    id: 'spending_analysis',
    intent: 'analyze_spending',
    patterns: [
      /(?:analyze|show|display|view)\s+(?:my\s+)?(?:spending|expenses|expenditures)/i,
      /(?:how\s+much\s+)?(?:did\s+i\s+)?(?:spend|spent)\s+(?:this\s+)?(?:week|month|year)?/i,
      /(?:show\s+me\s+)?(?:my\s+)?(?:spending\s+)?(?:patterns|trends|analysis)/i,
      /(?:where\s+did\s+)?(?:my\s+)?(?:money\s+)?(?:go|went)/i,
      /(?:breakdown|summary)\s+(?:of\s+)?(?:my\s+)?(?:spending|expenses)/i,
    ],
    examples: [
      'Analyze my spending',
      'Show my expenses this month',
      'How much did I spend this week?',
      'Display my spending patterns',
      'Where did my money go?',
      'Show me my expense breakdown'
    ],
    entities: ['timeframe'],
    response: () => `I'll analyze your spending patterns and show you insights about where your money is going. Let me gather your recent transaction data.`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'analysis'
  },

  // === BUDGET MANAGEMENT ===
  {
    id: 'budget_creation',
    intent: 'create_budget',
    patterns: [
      /(?:create|set|make)\s+(?:a\s+)?(?:budget|limit)\s+(?:of|for)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:for|on)\s+([A-Za-z\s]+)/i,
      /(?:budget|limit)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:for|on)\s+([A-Za-z\s]+)/i,
      /(?:set\s+)?(?:a\s+)?(?:monthly|weekly|daily)\s+(?:budget|limit)\s+(?:of|for)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:for|on)\s+([A-Za-z\s]+)/i,
    ],
    examples: [
      'Create a budget of 500 dollars for groceries',
      'Set a limit of 200 dollars for entertainment',
      'Budget 100 dollars for dining out',
      'Set monthly budget of 1000 dollars for rent',
      'Create a weekly budget of 50 dollars for coffee'
    ],
    entities: ['amount', 'category'],
    response: (matches) => {
      const amount = matches.amount;
      const category = matches.category;
      return `I'll create a budget of $${amount} for ${category}. This will help you track your spending and stay on target.`;
    },
    requiresConfirmation: true,
    safetyLevel: 'safe',
    category: 'budget'
  },

  // === FINANCIAL COACHING ===
  {
    id: 'financial_coaching',
    intent: 'financial_coaching',
    patterns: [
      /(?:help\s+me\s+)?(?:save\s+money|save\s+more|budget\s+better)/i,
      /(?:how\s+can\s+i\s+)?(?:improve\s+my\s+)?(?:financial\s+)?(?:health|situation)/i,
      /(?:what\s+should\s+i\s+)?(?:do\s+to\s+)?(?:manage\s+my\s+)?(?:money|finances)\s+(?:better|more\s+effectively)/i,
      /(?:give\s+me\s+)?(?:financial\s+)?(?:advice|tips|suggestions)/i,
      /(?:how\s+do\s+i\s+)?(?:start\s+)?(?:saving|investing|budgeting)/i,
    ],
    examples: [
      'Help me save money',
      'How can I improve my financial health?',
      'What should I do to manage my money better?',
      'Give me financial advice',
      'How do I start saving?',
      'Help me budget better'
    ],
    entities: [],
    response: () => `I'd be happy to help you improve your financial health! Let me analyze your current spending patterns and provide personalized recommendations.`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'coaching'
  },

  // === BALANCE INQUIRIES ===
  {
    id: 'balance_inquiry',
    intent: 'check_balance',
    patterns: [
      /(?:what\s+is\s+)?(?:my\s+)?(?:current\s+)?(?:balance|account\s+balance)/i,
      /(?:how\s+much\s+)?(?:do\s+i\s+)?(?:have|got)\s+(?:in\s+my\s+)?(?:account|bank)/i,
      /(?:show\s+me\s+)?(?:my\s+)?(?:balance|current\s+balance)/i,
      /(?:what\s+is\s+)?(?:my\s+)?(?:available\s+)?(?:balance|funds)/i,
    ],
    examples: [
      'What is my current balance?',
      'How much do I have in my account?',
      'Show me my balance',
      'What is my available balance?'
    ],
    entities: [],
    response: () => `Let me check your current account balance and show you a summary of your financial status.`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'analysis'
  },

  // === TRANSACTION SEARCH ===
  {
    id: 'transaction_search',
    intent: 'search_transactions',
    patterns: [
      /(?:show|find|search)\s+(?:me\s+)?(?:transactions?|expenses?)\s+(?:over|above|more\s+than)\s+\$?(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?/i,
      /(?:find|search)\s+(?:transactions?|expenses?)\s+(?:at|from)\s+([A-Za-z\s]+)/i,
      /(?:show\s+me\s+)?(?:recent|latest)\s+(?:transactions?|expenses?)/i,
      /(?:what\s+did\s+i\s+)?(?:buy|purchase)\s+(?:at|from)\s+([A-Za-z\s]+)/i,
    ],
    examples: [
      'Show transactions over 50 dollars',
      'Find expenses at Starbucks',
      'Show me recent transactions',
      'What did I buy at Target?'
    ],
    entities: ['amount', 'merchant'],
    response: (matches) => {
      if (matches.amount) {
        return `I'll find all your transactions over $${matches.amount}. Let me search through your records.`;
      } else if (matches.merchant) {
        return `I'll search for transactions at ${matches.merchant}. Let me look through your purchase history.`;
      } else {
        return `I'll show you your recent transactions. Let me pull up your latest activity.`;
      }
    },
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'analysis'
  },

  // === BALANCE & DEBT INQUIRIES ===
  {
    id: 'who_do_i_owe',
    intent: 'who_do_i_owe',
    patterns: [
      /(?:how\s+much\s+do\s+i\s+owe|what\s+do\s+i\s+owe)\s+(?:to\s+)?([A-Za-z\s]+)/i,
      /(?:do\s+i\s+owe)\s+([A-Za-z\s]+)\s+(?:anything|money|any\s+money)/i,
      /(?:my\s+debt\s+to|debt\s+with|balance\s+with)\s+([A-Za-z\s]+)/i,
    ],
    examples: [
      'How much do I owe John?',
      'What do I owe Sarah?',
      'Do I owe Mike anything?',
      'My debt to Alex'
    ],
    entities: ['friend_name'],
    response: (matches) => `Let me check your balance with ${matches.friend_name || 'that person'}...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },
  {
    id: 'who_owes_me',
    intent: 'who_owes_me',
    patterns: [
      /(?:who|what)\s+(?:owes|owe)\s+me(?:\s+money)?/i,
      /(?:how\s+much\s+does)\s+([A-Za-z\s]+)\s+(?:owe\s+me)/i,
      /(?:does)\s+([A-Za-z\s]+)\s+(?:owe\s+me)/i,
      /(?:am\s+i\s+owed|people\s+who\s+owe\s+me)/i,
    ],
    examples: [
      'Who owes me money?',
      'How much does John owe me?',
      'Does Sarah owe me?',
      'Am I owed anything?'
    ],
    entities: ['friend_name'],
    response: (matches) => `Let me check who owes you money${matches.friend_name ? `, specifically ${matches.friend_name}` : ''}...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },
  {
    id: 'settle_balance',
    intent: 'settle_balance',
    patterns: [
      /(?:settle|pay\s+back|pay\s+off)\s+(?:my\s+)?(?:balance|debt)\s+(?:with|to)\s+([A-Za-z\s]+)/i,
      /(?:settle\s+up|settle)\s+(?:with)\s+([A-Za-z\s]+)/i,
      /(?:pay)\s+([A-Za-z\s]+)\s+(?:back|the\s+money)/i,
    ],
    examples: [
      'Settle my balance with John',
      'Settle up with Sarah',
      'Pay Mike back'
    ],
    entities: ['friend_name'],
    response: (matches) => `Let me help you settle your balance with ${matches.friend_name}...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },

  // === COMMUNITY SEARCH ===
  {
    id: 'find_room',
    intent: 'find_room',
    patterns: [
      /(?:find|search\s+for|looking\s+for|need|want)\s+(?:a\s+)?(?:room|accommodation|place\s+to\s+stay|housing)/i,
      /(?:any|available)\s+(?:rooms?|apartments?)\s*(?:available)?/i,
      /(?:is\s+there\s+a\s+room)\s*(?:available)?/i,
      /(?:show\s+me\s+)?(?:room\s+)?(?:listings|rentals)/i,
    ],
    examples: [
      'Find a room for me',
      'Looking for accommodation',
      'Is there any room available?',
      'Show me room listings'
    ],
    entities: [],
    response: () => `Let me search the community for available rooms...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },
  {
    id: 'find_roommate',
    intent: 'find_roommate',
    patterns: [
      /(?:find|search\s+for|looking\s+for|need|want)\s+(?:a\s+)?(?:roommate|flatmate|housemate)/i,
      /(?:i\s+am\s+looking\s+for\s+a\s+roommate|roommate\s+search)/i,
      /(?:anyone|people)\s+(?:looking\s+for\s+)?(?:roommates?)/i,
    ],
    examples: [
      'I am looking for a roommate',
      'Find me a roommate',
      'Anyone looking for roommates?',
      'Roommate search'
    ],
    entities: [],
    response: () => `Searching the community for people looking for roommates...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },
  {
    id: 'find_marketplace_item',
    intent: 'find_item',
    patterns: [
      /(?:find|search\s+for|looking\s+for|buy|need)\s+(?:a\s+)?([A-Za-z\s]+)/i,
      /(?:anyone\s+selling)\s+(?:a\s+)?([A-Za-z\s]+)/i,
      /(?:is\s+there\s+a)\s+([A-Za-z\s]+)\s+(?:for\s+sale|available)/i,
    ],
    examples: [
      'Looking for a desk',
      'Find me a couch',
      'Anyone selling a bed?',
      'Need to buy furniture'
    ],
    entities: ['item_name'],
    response: (matches) => `Searching the marketplace for ${matches.item_name || 'items'}...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },
  {
    id: 'view_events',
    intent: 'view_events',
    patterns: [
      /(?:show|find|what)\s+(?:are\s+the\s+)?(?:upcoming\s+)?(?:events|meetups|gatherings)/i,
      /(?:any\s+)?(?:events|meetups)\s+(?:happening|coming\s+up|today|this\s+week)/i,
    ],
    examples: [
      'Show me upcoming events',
      'What events are happening?',
      'Any meetups this week?'
    ],
    entities: [],
    response: () => `Let me show you upcoming community events...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },

  // === CHORE MANAGEMENT ===
  {
    id: 'view_chores',
    intent: 'view_chores',
    patterns: [
      /(?:show|view|what\s+are)\s+(?:my\s+)?(?:chores|tasks)/i,
      /(?:what\s+do\s+i\s+need\s+to\s+do|my\s+todo\s+list)/i,
    ],
    examples: [
      'Show my chores',
      'What are my tasks?',
      'What do I need to do?'
    ],
    entities: [],
    response: () => `Let me show you your chores and tasks...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },
  {
    id: 'view_leaderboard',
    intent: 'leaderboard',
    patterns: [
      /(?:show|view|check)\s+(?:the\s+)?(?:chore\s+)?(?:leaderboard|rankings|scores)/i,
      /(?:who\s+is\s+)?(?:winning|leading|on\s+top)/i,
    ],
    examples: [
      'Show leaderboard',
      'Who is winning?',
      'View chore rankings'
    ],
    entities: [],
    response: () => `Let me show you the chore leaderboard...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },

  // === RIDESHARE ===
  {
    id: 'view_rides',
    intent: 'view_rides',
    patterns: [
      /(?:show|view)\s+(?:my\s+)?(?:rides|ride\s+history|trips)/i,
      /(?:ride\s+)?(?:history|past\s+rides)/i,
    ],
    examples: [
      'Show my rides',
      'View ride history',
      'Past rides'
    ],
    entities: [],
    response: () => `Let me show you your ride history...`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'navigation'
  },

  // === GENERAL HELP ===
  {
    id: 'general_help',
    intent: 'help',
    patterns: [
      /(?:what\s+can\s+you\s+)?(?:do|help\s+me\s+with)/i,
      /(?:how\s+do\s+i\s+)?(?:use\s+this\s+)?(?:app|assistant)/i,
      /(?:what\s+are\s+your\s+)?(?:features|capabilities)/i,
      /(?:help|guide|instructions)/i,
    ],
    examples: [
      'What can you do?',
      'How do I use this app?',
      'What are your features?',
      'Help me get started'
    ],
    entities: [],
    response: () => `I'm your personal financial AI assistant! I can help you with:\n\n💰 **Expense Tracking** - Add expenses by voice or text\n📊 **Spending Analysis** - Understand your spending patterns\n🧾 **Bill Splitting** - Split costs with friends and family\n📈 **Budget Management** - Create and track budgets\n💡 **Financial Coaching** - Get personalized money advice\n🔍 **Transaction Search** - Find specific purchases\n🏠 **Community Search** - Find rooms, roommates, items, events\n✓ **Chores & Rides** - Manage tasks and rideshare\n\nJust speak or type naturally - I understand context and intent!`,
    requiresConfirmation: false,
    safetyLevel: 'safe',
    category: 'general'
  }
];

/**
 * Match user input against all patterns
 */
export function matchUserInput(input: string): NLPMatch | null {
  const normalizedInput = input.toLowerCase().trim();
  
  for (const pattern of AI_PATTERNS) {
    for (const regex of pattern.patterns) {
      const match = normalizedInput.match(regex);
      if (match) {
        const matches = extractEntities(match, pattern.entities);
        return {
          pattern,
          matches,
          confidence: calculateConfidence(match, pattern)
        };
      }
    }
  }
  
  return null;
}

/**
 * Extract entities from regex matches
 */
function extractEntities(match: RegExpMatchArray, entities: string[]): any {
  const result: any = {};
  
  entities.forEach((entity, index) => {
    const value = match[index + 1];
    if (value) {
      result[entity] = value.trim();
    }
  });
  
  return result;
}

/**
 * Calculate confidence score for the match
 */
function calculateConfidence(match: RegExpMatchArray, pattern: NLPPattern): number {
  let confidence = 0.7; // Base confidence
  
  // Higher confidence for exact keyword matches
  const input = match.input;
  const hasKeywords = pattern.examples.some(example => 
    example.toLowerCase().includes(input.split(' ')[0])
  );
  
  if (hasKeywords) confidence += 0.2;
  
  // Higher confidence for longer matches
  if (match[0].length > 10) confidence += 0.1;
  
  return Math.min(confidence, 1.0);
}

/**
 * Get suggestions based on user input
 */
export function getSuggestions(input: string): string[] {
  const normalizedInput = input.toLowerCase();
  
  // If input is very short or empty, return general suggestions
  if (normalizedInput.length < 3) {
    return [
      "Add 50 dollars for groceries",
      "Analyze my spending",
      "Split 100 dollars with friends",
      "Create a budget for dining out"
    ];
  }
  
  // Find matching patterns and return their examples
  const suggestions: string[] = [];
  
  for (const pattern of AI_PATTERNS) {
    if (pattern.examples.some(example => 
      example.toLowerCase().includes(normalizedInput.substring(0, 3))
    )) {
      suggestions.push(...pattern.examples.slice(0, 2));
    }
  }
  
  return suggestions.slice(0, 4);
}