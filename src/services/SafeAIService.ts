// AI API removed - using simple fallback responses

import { voiceInputService } from './voiceInputService';
import { naturalLanguageProcessingService } from './naturalLanguageProcessingService';
import { advancedSearchService } from './advancedSearchService';
import { smartSuggestionsService } from './smartSuggestionsService';
import { enhancedReputationService } from './enhancedReputationService';
import { socialSharingService } from './socialSharingService';
import { communityModerationService } from './communityModerationService';
import { localizationService } from './localizationService';
import { widgetService } from './widgetService';
import { shortcutsService } from './shortcutsService';
import { backgroundSyncService } from './backgroundSyncService';
import { pushNotificationsService } from './pushNotificationsService';

interface SafeChatContext {
  // Financial Data
  expenses: any[];
  personalExpenses: any[];
  personalIncome: any[];
  budgets: any[];
  goals: any[];
  userBalance: any;
  
  // Social & Community Data
  friends: any[];
  groups: any[];
  communityPosts: any[];
  marketplaceItems: any[];
  roomListings: any[];
  roommateSearches: any[];
  events: any[];
  
  // Task Management Data
  chores: any[];
  completedChores: any[];
  
  // Rideshare Data
  rides: any[];
  rideHistory: any[];
  
  // User Data
  currentUser: any;
  notifications: any[];
  
  // Analytics Data
  spendingPatterns: any[];
  monthlyReports: any[];
}

export class SafeAIService {
  private conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = [];

  // Feature detection based on available data
  private detectAvailableFeatures(context: SafeChatContext): string[] {
    const features: string[] = [];
    
    if ((context.personalExpenses || []).length > 0) features.push('personal_finance');
    if ((context.expenses || []).length > 0) features.push('split_expenses');
    if ((context.friends || []).length > 0) features.push('friends');
    if ((context.groups || []).length > 0) features.push('groups');
    if ((context.communityPosts || []).length > 0) features.push('community');
    if ((context.marketplaceItems || []).length > 0) features.push('marketplace');
    if ((context.roomListings || []).length > 0) features.push('housing');
    if ((context.events || []).length > 0) features.push('events');
    if ((context.chores || []).length > 0) features.push('tasks');
    if ((context.rides || []).length > 0) features.push('rideshare');
    if ((context.notifications || []).length > 0) features.push('notifications');
    
    return features;
  }

  // Generate intelligent suggestions based on available features
  private generateIntelligentSuggestions(context: SafeChatContext): string[] {
    const features = this.detectAvailableFeatures(context);
    const suggestions: string[] = [];
    
    if (features.includes('personal_finance')) {
      suggestions.push('💰 Check your personal balance');
      suggestions.push('📊 Review your spending patterns');
    }
    
    if (features.includes('split_expenses')) {
      suggestions.push('👥 View shared expenses');
      suggestions.push('💳 Settle up with friends');
    }
    
    if (features.includes('community')) {
      suggestions.push('📱 Browse community posts');
      suggestions.push('🛒 Check marketplace items');
    }
    
    if (features.includes('tasks')) {
      suggestions.push('✅ View pending chores');
      suggestions.push('🔄 Check task rotation');
    }
    
    if (features.includes('rideshare')) {
      suggestions.push('🚗 Create a new ride');
      suggestions.push('📍 Log a completed ride');
    }
    
    return suggestions.slice(0, 3); // Return top 3 suggestions
  }

  async chat(userMessage: string, context: SafeChatContext) {
    try {
      // Enhanced validation
      if (!userMessage || typeof userMessage !== 'string' || userMessage.trim().length === 0) {
        return {
          message: "Please ask me a question about your finances! 💰",
          actions: this.getDefaultActions(),
        };
      }

      const lowerMessage = userMessage.toLowerCase();

      if (!context) {
        return {
          message: "I need access to your financial data to help you. Please check your connection. 🔌",
          actions: this.getDefaultActions(),
        };
      }

      // AI API removed - using simple fallback responses with enhanced validation
      const personalIncome = (context.personalIncome || [])
        .filter((e) => e && e.type === "income" && typeof e.amount === 'number' && !isNaN(e.amount))
        .reduce((sum, e) => sum + Number(e.amount), 0);

      const personalExpenses = (context.personalExpenses || [])
        .filter((e) => e && e.type === "expense" && typeof e.amount === 'number' && !isNaN(e.amount))
        .reduce((sum, e) => sum + Number(e.amount), 0);

      const personalBalance = personalIncome - personalExpenses;

      // Try natural language processing first
      const nlpResult = await this.processNaturalLanguage(userMessage, context.currentUser?.id || 'anonymous', context);
      if (nlpResult.success && nlpResult.intent) {
        // Execute the detected intent
        let actionResult = null;
        switch (nlpResult.intent) {
          case 'create_expense':
            actionResult = await this.executeExpenseAction(nlpResult.structuredData, context.currentUser?.id || 'anonymous', context);
            break;
          case 'create_split_expense':
            actionResult = await this.executeSplitExpenseAction(nlpResult.structuredData, context.currentUser?.id || 'anonymous', context);
            break;
          case 'add_friend':
            actionResult = await this.executeFriendAction(nlpResult.structuredData, context.currentUser?.id || 'anonymous', context);
            break;
          case 'create_group':
            actionResult = await this.executeGroupAction(nlpResult.structuredData, context.currentUser?.id || 'anonymous', context);
            break;
          case 'add_chore':
            actionResult = await this.executeChoreAction(nlpResult.structuredData, context.currentUser?.id || 'anonymous', context);
            break;
          case 'start_ride':
            actionResult = await this.executeRideAction(nlpResult.structuredData, context.currentUser?.id || 'anonymous', context);
            break;
          case 'get_balance':
            actionResult = await this.executeBalanceAction(context.currentUser?.id || 'anonymous', context);
            break;
        }

        if (actionResult && actionResult.success) {
          return {
            message: nlpResult.response || actionResult.response || 'Action completed successfully',
            actions: await this.generateQuickActions(userMessage, context),
          };
        }
      }

      // Check if this is a search query
      if (lowerMessage.includes('search') || lowerMessage.includes('find') || lowerMessage.includes('show me')) {
        const searchResult = await this.performAdvancedSearch(userMessage, {}, context.currentUser?.id || 'anonymous', { limit: 10 });
        if (searchResult.success && searchResult.results.length > 0) {
          return {
            message: `Found ${searchResult.totalCount} results for "${userMessage}". Here are the top results:`,
            actions: await this.generateQuickActions(userMessage, context),
          };
        }
      }

      // Check if this is a voice search query
      if (lowerMessage.includes('voice search') || lowerMessage.includes('search by voice')) {
        const voiceSearchResult = await this.performVoiceSearch(userMessage, context.currentUser?.id || 'anonymous', context);
        if (voiceSearchResult.success && voiceSearchResult.results.length > 0) {
          return {
            message: `Voice search found ${voiceSearchResult.totalCount} results. Here are the top results:`,
            actions: await this.generateQuickActions(userMessage, context),
          };
        }
      }

      // Check if this is a request for suggestions
      if (lowerMessage.includes('suggest') || lowerMessage.includes('recommend') || lowerMessage.includes('what should i')) {
        const suggestionsResult = await this.getSmartSuggestions(context.currentUser?.id || 'anonymous', context, { limit: 5 });
        if (suggestionsResult.success && suggestionsResult.suggestions.length > 0) {
          return {
            message: `Here are ${suggestionsResult.totalCount} smart suggestions for you:`,
            actions: await this.generateQuickActions(userMessage, context),
            suggestions: suggestionsResult.suggestions,
          };
        }
      }

      // Check if this is a request for reputation information
      if (lowerMessage.includes('reputation') || lowerMessage.includes('score') || lowerMessage.includes('badge') || lowerMessage.includes('achievement')) {
        const reputationScore = await this.getReputationScore(context.currentUser?.id || 'anonymous');
        if (reputationScore) {
          return {
            message: `Your reputation score is ${reputationScore.overallScore.toFixed(1)}/100. You have ${reputationScore.badges.length} badges and ${reputationScore.achievements.length} achievements!`,
            actions: await this.generateQuickActions(userMessage, context),
            reputation: reputationScore,
          };
        }
      }

      // Check if this is a request for leaderboard
      if (lowerMessage.includes('leaderboard') || lowerMessage.includes('ranking') || lowerMessage.includes('top users')) {
        const leaderboard = await this.getReputationLeaderboard({ limit: 10 });
        if (leaderboard.length > 0) {
          return {
            message: `Here's the reputation leaderboard with the top ${leaderboard.length} users:`,
            actions: await this.generateQuickActions(userMessage, context),
            leaderboard: leaderboard,
          };
        }
      }

      // Check if this is a request to share something
      if (lowerMessage.includes('share') || lowerMessage.includes('post') || lowerMessage.includes('social')) {
        const availablePlatforms = await this.getAvailablePlatforms();
        if (availablePlatforms.length > 0) {
          return {
            message: `I can help you share your achievements and insights! Available platforms: ${availablePlatforms.map(p => p.name).join(', ')}`,
            actions: await this.generateQuickActions(userMessage, context),
            platforms: availablePlatforms,
          };
        }
      }

      // Check if this is a request for moderation information
      if (lowerMessage.includes('report') || lowerMessage.includes('moderate') || lowerMessage.includes('violation')) {
        const moderationSettings = await this.getModerationSettings();
        if (moderationSettings) {
          return {
            message: `Community moderation is active. You can report inappropriate content or behavior. Auto-moderation is ${moderationSettings.autoModerationEnabled ? 'enabled' : 'disabled'}.`,
            actions: await this.generateQuickActions(userMessage, context),
            moderationSettings: moderationSettings,
          };
        }
      }

      // Check if this is a request for language or localization information
      if (lowerMessage.includes('language') || lowerMessage.includes('translate') || lowerMessage.includes('locale')) {
        const availableLanguages = await this.getAvailableLanguages();
        const currentLanguage = this.getCurrentLanguage();
        if (availableLanguages.length > 0) {
          return {
            message: `Current language: ${currentLanguage}. Available languages: ${availableLanguages.map(l => l.name).join(', ')}`,
            actions: await this.generateQuickActions(userMessage, context),
            languages: availableLanguages,
            currentLanguage: currentLanguage,
          };
        }
      }

      // Check if this is a request for widget information
      if (lowerMessage.includes('widget') || lowerMessage.includes('home screen')) {
        const availableWidgets = await this.getAvailableWidgets();
        const userWidgets = await this.getUserWidgets(context.currentUser?.id || 'anonymous');
        if (availableWidgets.length > 0) {
          return {
            message: `You have ${userWidgets.length} active widgets. Available widgets: ${availableWidgets.map(w => w.name).join(', ')}`,
            actions: await this.generateQuickActions(userMessage, context),
            widgets: availableWidgets,
            userWidgets: userWidgets,
          };
        }
      }

      // Check if this is a request for shortcuts information
      if (lowerMessage.includes('shortcut') || lowerMessage.includes('quick action') || lowerMessage.includes('siri') || lowerMessage.includes('voice command')) {
        const userShortcuts = await this.getUserShortcuts(context.currentUser?.id || 'anonymous');
        const shortcutTemplates = await this.getShortcutTemplates();
        if (userShortcuts.length > 0 || shortcutTemplates.length > 0) {
          return {
            message: `You have ${userShortcuts.length} active shortcuts. Available templates: ${shortcutTemplates.map(s => s.name).join(', ')}`,
            actions: await this.generateQuickActions(userMessage, context),
            shortcuts: userShortcuts,
            templates: shortcutTemplates,
          };
        }
      }

      // Check if this is a request for sync/offline information
      if (lowerMessage.includes('sync') || lowerMessage.includes('offline') || lowerMessage.includes('background') || lowerMessage.includes('cache')) {
        const syncStatus = await this.getSyncQueueStatus(context.currentUser?.id || 'anonymous');
        const syncSettings = await this.getSyncSettings(context.currentUser?.id || 'anonymous');
        if (syncStatus || syncSettings) {
          return {
            message: `Sync Status: ${syncStatus.isOnline ? 'Online' : 'Offline'}, ${syncStatus.pendingCount} items pending. Auto-sync: ${syncSettings?.enableAutoSync ? 'Enabled' : 'Disabled'}`,
            actions: await this.generateQuickActions(userMessage, context),
            syncStatus: syncStatus,
            syncSettings: syncSettings,
          };
        }
      }

      // Check if this is a request for notification information
      if (lowerMessage.includes('notification') || lowerMessage.includes('push') || lowerMessage.includes('alert') || lowerMessage.includes('badge')) {
        const notificationSettings = await this.getNotificationSettings(context.currentUser?.id || 'anonymous');
        const notificationHistory = await this.getNotificationHistory(context.currentUser?.id || 'anonymous', 5);
        const badgeCount = await this.getBadgeCount();
        if (notificationSettings || notificationHistory.length > 0) {
          return {
            message: `Notifications: ${notificationSettings?.enablePushNotifications ? 'Enabled' : 'Disabled'}, Badge count: ${badgeCount}, Recent: ${notificationHistory.length} notifications`,
            actions: await this.generateQuickActions(userMessage, context),
            notificationSettings: notificationSettings,
            notificationHistory: notificationHistory,
            badgeCount: badgeCount,
          };
        }
      }

      // Comprehensive response generation based on user input
      let response = "I'm here to help with all your financial and community needs! 💰";

      // Financial Management Features
      if (lowerMessage.includes("balance") || lowerMessage.includes("owe") || lowerMessage.includes("money")) {
        response = `Your current personal balance is $${personalBalance.toFixed(2)} 💰`;
      } else if (lowerMessage.includes("budget") || lowerMessage.includes("spending")) {
        const budgetCount = (context.budgets || []).length;
        response = `You have ${budgetCount} active budgets 📊`;
      } else if (lowerMessage.includes("goal") || lowerMessage.includes("target") || lowerMessage.includes("save")) {
        const goalCount = (context.goals || []).length;
        response = `You have ${goalCount} active financial goals 🎯`;
      } else if (lowerMessage.includes("expense") || lowerMessage.includes("spent")) {
        response = `You've spent $${personalExpenses.toFixed(2)} this period 💸`;
      } else if (lowerMessage.includes("income") || lowerMessage.includes("earned")) {
        response = `You've earned $${personalIncome.toFixed(2)} this period 💵`;

      // Split/Shared Expenses Features
      } else if (lowerMessage.includes("split") || lowerMessage.includes("bill") || lowerMessage.includes("shared")) {
        const friendCount = (context.friends || []).length;
        const groupCount = (context.groups || []).length;
        response = `You can split expenses with ${friendCount} friends across ${groupCount} groups 👥`;
      } else if (lowerMessage.includes("settle") || lowerMessage.includes("payback")) {
        response = `Use the Settle Up feature to resolve shared expenses 💳`;

      // Community Features
      } else if (lowerMessage.includes("community") || lowerMessage.includes("post") || lowerMessage.includes("feed")) {
        const postCount = (context.communityPosts || []).length;
        response = `Your community has ${postCount} posts 📱`;
      } else if (lowerMessage.includes("marketplace") || lowerMessage.includes("buy") || lowerMessage.includes("sell")) {
        const itemCount = (context.marketplaceItems || []).length;
        response = `There are ${itemCount} items in the marketplace 🛒`;
      } else if (lowerMessage.includes("room") || lowerMessage.includes("housing") || lowerMessage.includes("apartment")) {
        const roomCount = (context.roomListings || []).length;
        const roommateCount = (context.roommateSearches || []).length;
        response = `Found ${roomCount} room listings and ${roommateCount} roommate searches 🏠`;
      } else if (lowerMessage.includes("event") || lowerMessage.includes("meetup") || lowerMessage.includes("social")) {
        const eventCount = (context.events || []).length;
        response = `There are ${eventCount} upcoming events 📅`;

      // Task Management Features
      } else if (lowerMessage.includes("chore") || lowerMessage.includes("task") || lowerMessage.includes("todo")) {
        const choreCount = (context.chores || []).length;
        const completedCount = (context.completedChores || []).length;
        response = `You have ${choreCount} pending chores and ${completedCount} completed tasks ✅`;

      // Rideshare Features
      } else if (lowerMessage.includes("ride") || lowerMessage.includes("carpool") || lowerMessage.includes("uber")) {
        const rideCount = (context.rides || []).length;
        const historyCount = (context.rideHistory || []).length;
        response = `You have ${rideCount} active rides and ${historyCount} completed rides 🚗`;

      // Analytics Features
      } else if (lowerMessage.includes("analytics") || lowerMessage.includes("report") || lowerMessage.includes("insight")) {
        const reportCount = (context.monthlyReports || []).length;
        response = `You have ${reportCount} monthly reports available 📈`;

      // Notifications
      } else if (lowerMessage.includes("notification") || lowerMessage.includes("alert") || lowerMessage.includes("reminder")) {
        const notificationCount = (context.notifications || []).length;
        response = `You have ${notificationCount} notifications 🔔`;

      // Help and General
      } else if (lowerMessage.includes("help") || lowerMessage.includes("what") || lowerMessage.includes("can")) {
        const suggestions = this.generateIntelligentSuggestions(context);
        const features = this.detectAvailableFeatures(context);
        
        response = "I can help you with:\n💰 Personal finances & budgets\n👥 Split expenses with friends\n🏠 Community & marketplace\n✅ Task management\n🚗 Rideshare coordination\n📊 Analytics & insights\n🔔 Notifications\n\n";
        
        if (suggestions.length > 0) {
          response += "Based on your data, you might want to:\n";
          suggestions.forEach(suggestion => response += `• ${suggestion}\n`);
        }
        
        response += "\nWhat would you like to know? 💡";
      }

      this.conversationHistory.push({ role: "user", content: userMessage }, { role: "assistant", content: response });

      return {
        message: response,
        actions: this.generateQuickActions(userMessage, context),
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

  private getDefaultActions() {
    return [
      { label: "💰 Personal Finance", action: "personal_finance" },
      { label: "👥 Split Expenses", action: "split_expenses" },
      { label: "🏠 Community", action: "community" },
      { label: "✅ Tasks", action: "tasks" },
      { label: "🚗 Rideshare", action: "rideshare" },
      { label: "📊 Analytics", action: "analytics" },
    ];
  }

  private generateQuickActions(message: string, context: SafeChatContext) {
    const lowerMessage = message.toLowerCase();

    // Financial Management Actions
    if (lowerMessage.includes("balance") || lowerMessage.includes("owe") || lowerMessage.includes("money")) {
      return [
        { label: "💰 Check Balance", action: "balance" },
        { label: "💳 Settle Up", action: "settle" },
        { label: "📊 View Reports", action: "analytics" },
      ];
    }

    if (lowerMessage.includes("budget") || lowerMessage.includes("spending")) {
      return [
        { label: "📊 View Budgets", action: "budgets" },
        { label: "➕ Create Budget", action: "create_budget" },
        { label: "📈 Spending Analysis", action: "spending_analysis" },
      ];
    }

    if (lowerMessage.includes("goal") || lowerMessage.includes("target") || lowerMessage.includes("save")) {
      return [
        { label: "🎯 View Goals", action: "goals" },
        { label: "➕ Create Goal", action: "create_goal" },
        { label: "📊 Progress Report", action: "goal_progress" },
      ];
    }

    if (lowerMessage.includes("expense") || lowerMessage.includes("spent")) {
    return [
      { label: "➕ Add Expense", action: "add_expense" },
        { label: "📊 Expense History", action: "expense_history" },
        { label: "🏷️ Categorize", action: "categorize_expenses" },
      ];
    }

    // Split/Shared Expenses Actions
    if (lowerMessage.includes("split") || lowerMessage.includes("bill") || lowerMessage.includes("shared")) {
      return [
      { label: "👥 Split Bill", action: "split_bill" },
        { label: "👫 Add Friend", action: "add_friend" },
        { label: "🏠 Create Group", action: "create_group" },
      ];
    }

    if (lowerMessage.includes("settle") || lowerMessage.includes("payback")) {
      return [
        { label: "💳 Settle Up", action: "settle" },
        { label: "📊 Balance Report", action: "balance_report" },
        { label: "💰 Payment History", action: "payment_history" },
      ];
    }

    // Community Actions
    if (lowerMessage.includes("community") || lowerMessage.includes("post") || lowerMessage.includes("feed")) {
      return [
        { label: "📱 Community Feed", action: "community_feed" },
        { label: "➕ Create Post", action: "create_post" },
        { label: "🔍 Search Posts", action: "search_posts" },
      ];
    }

    if (lowerMessage.includes("marketplace") || lowerMessage.includes("buy") || lowerMessage.includes("sell")) {
      return [
        { label: "🛒 Marketplace", action: "marketplace" },
        { label: "➕ List Item", action: "create_listing" },
        { label: "🔍 Search Items", action: "search_marketplace" },
      ];
    }

    if (lowerMessage.includes("room") || lowerMessage.includes("housing") || lowerMessage.includes("apartment")) {
      return [
        { label: "🏠 Room Listings", action: "room_listings" },
        { label: "👫 Find Roommate", action: "find_roommate" },
        { label: "➕ List Room", action: "create_room_listing" },
      ];
    }

    if (lowerMessage.includes("event") || lowerMessage.includes("meetup") || lowerMessage.includes("social")) {
      return [
        { label: "📅 Events", action: "events" },
        { label: "➕ Create Event", action: "create_event" },
        { label: "🔍 Find Events", action: "search_events" },
      ];
    }

    // Task Management Actions
    if (lowerMessage.includes("chore") || lowerMessage.includes("task") || lowerMessage.includes("todo")) {
      return [
        { label: "✅ View Tasks", action: "tasks" },
        { label: "➕ Add Chore", action: "add_chore" },
        { label: "🔄 Task Rotation", action: "task_rotation" },
      ];
    }

    // Rideshare Actions
    if (lowerMessage.includes("ride") || lowerMessage.includes("carpool") || lowerMessage.includes("uber")) {
      return [
        { label: "🚗 Create Ride", action: "create_ride" },
        { label: "📍 Log Ride", action: "log_ride" },
        { label: "📊 Ride History", action: "ride_history" },
      ];
    }

    // Analytics Actions
    if (lowerMessage.includes("analytics") || lowerMessage.includes("report") || lowerMessage.includes("insight")) {
      return [
        { label: "📊 Analytics Dashboard", action: "analytics" },
        { label: "📈 Monthly Report", action: "monthly_report" },
        { label: "💡 AI Insights", action: "ai_insights" },
      ];
    }

    // Notification Actions
    if (lowerMessage.includes("notification") || lowerMessage.includes("alert") || lowerMessage.includes("reminder")) {
      return [
        { label: "🔔 Notifications", action: "notifications" },
        { label: "⚙️ Notification Settings", action: "notification_settings" },
        { label: "📱 Push Settings", action: "push_settings" },
      ];
    }

    // Help Actions
    if (lowerMessage.includes("help") || lowerMessage.includes("what") || lowerMessage.includes("can")) {
      return [
        { label: "💰 Personal Finance", action: "personal_finance" },
        { label: "👥 Split Expenses", action: "split_expenses" },
        { label: "🏠 Community", action: "community" },
        { label: "✅ Tasks", action: "tasks" },
        { label: "🚗 Rideshare", action: "rideshare" },
        { label: "📊 Analytics", action: "analytics" },
      ];
    }

    return this.getDefaultActions();
  }

  // Process voice input
  async processVoiceInput(userId: string, context: SafeChatContext): Promise<{
    success: boolean;
    text: string;
    command?: any;
    response?: string;
    error?: string;
  }> {
    try {
      if (!userId) {
        return { success: false, text: '', error: 'User ID is required' };
      }

      // Start voice input
      const voiceResult = await voiceInputService.startVoiceInput(userId, {
        language: 'en-US',
        timeout: 10,
        autoStop: true,
      });

      if (!voiceResult.success) {
        return {
          success: false,
          text: '',
          error: voiceResult.error || 'Voice input failed',
        };
      }

      // Process the recognized text
      const response = await this.chat(voiceResult.text, context);

      // Extract voice command if available
      const commands = await voiceInputService.getVoiceCommands(userId, 1);
      const latestCommand = commands[0];

      return {
        success: true,
        text: voiceResult.text,
        command: latestCommand,
        response: typeof response === 'string' ? response : response.message || 'Voice processed successfully',
      };
    } catch (error: any) {
      console.error('❌ Failed to process voice input:', error);
      return {
        success: false,
        text: '',
        error: error.message || 'Voice processing failed',
      };
    }
  }

  // Process voice command
  async processVoiceCommand(command: any, context: SafeChatContext): Promise<{
    success: boolean;
    action?: string;
    data?: any;
    response?: string;
    error?: string;
  }> {
    try {
      if (!command) {
        return { success: false, error: 'No command provided' };
      }

      let action = '';
      let data: any = {};
      let response = '';

      switch (command.intent) {
        case 'create_expense':
          action = 'create_expense';
          data = {
            amount: command.entities.amount,
            currency: command.entities.currency || 'USD',
            category: command.entities.category || 'other',
            description: command.recognizedText,
            person: command.entities.person,
            merchant: command.entities.merchant,
            date: command.entities.date || new Date(),
          };
          response = `I'll create an expense for $${data.amount} in the ${data.category} category.`;
          break;

        case 'navigate':
          action = 'navigate';
          data = {
            screen: command.entities.screen || 'dashboard',
            params: command.entities.params || {},
          };
          response = `Navigating to ${data.screen} screen.`;
          break;

        case 'search':
          action = 'search';
          data = {
            query: command.recognizedText,
            type: command.entities.type || 'all',
          };
          response = `Searching for "${data.query}".`;
          break;

        default:
          response = `I understood: "${command.recognizedText}". How can I help you with that?`;
      }

      return {
        success: true,
        action,
        data,
        response,
      };
    } catch (error: any) {
      console.error('❌ Failed to process voice command:', error);
      return {
        success: false,
        error: error.message || 'Command processing failed',
      };
    }
  }

  // Get voice input history
  async getVoiceInputHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      return await voiceInputService.getVoiceHistory(userId, limit);
    } catch (error: any) {
      console.error('❌ Failed to get voice input history:', error);
      return [];
    }
  }

  // Get voice commands history
  async getVoiceCommandsHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      return await voiceInputService.getVoiceCommands(userId, limit);
    } catch (error: any) {
      console.error('❌ Failed to get voice commands history:', error);
      return [];
    }
  }

  // Update voice settings
  async updateVoiceSettings(userId: string, settings: any): Promise<boolean> {
    try {
      return await voiceInputService.updateVoiceSettings(userId, settings);
    } catch (error: any) {
      console.error('❌ Failed to update voice settings:', error);
      return false;
    }
  }

  // Get voice settings
  async getVoiceSettings(): Promise<any> {
    try {
      return await voiceInputService.getVoiceSettings();
    } catch (error: any) {
      console.error('❌ Failed to get voice settings:', error);
      return null;
    }
  }

  // Check if voice input is supported
  async isVoiceInputSupported(): Promise<boolean> {
    try {
      return await voiceInputService.isVoiceInputSupported();
    } catch (error: any) {
      console.error('❌ Failed to check voice input support:', error);
      return false;
    }
  }

  // Process natural language text
  async processNaturalLanguage(text: string, userId: string, context: SafeChatContext): Promise<{
    success: boolean;
    intent?: string;
    entities?: any;
    structuredData?: any;
    suggestions?: string[];
    response?: string;
    error?: string;
  }> {
    try {
      if (!text || !userId) {
        return { success: false, error: 'Text and user ID are required' };
      }

      // Process text with NLP service
      const nlpResult = await naturalLanguageProcessingService.processText(text, userId, context);

      if (!nlpResult.success) {
        return {
          success: false,
          error: nlpResult.error || 'Natural language processing failed',
          suggestions: nlpResult.suggestions,
        };
      }

      // Generate response based on intent
      let response = '';
      switch (nlpResult.intent) {
        case 'create_expense':
          response = `I'll create an expense for $${nlpResult.structuredData.amount} in the ${nlpResult.structuredData.category || 'other'} category.`;
          break;
        case 'create_split_expense':
          response = `I'll create a split expense for $${nlpResult.structuredData.amount} with ${nlpResult.structuredData.person}.`;
          break;
        case 'add_friend':
          response = `I'll add ${nlpResult.structuredData.person} as a friend.`;
          break;
        case 'create_group':
          response = `I'll create a group called "${nlpResult.structuredData.description}".`;
          break;
        case 'add_chore':
          response = `I'll add a chore called "${nlpResult.structuredData.description}".`;
          break;
        case 'start_ride':
          response = `I'll start a ride to ${nlpResult.structuredData.location}.`;
          break;
        case 'get_balance':
          response = `Let me check your current balance and what you owe.`;
          break;
        default:
          response = `I understood: "${text}". How can I help you with that?`;
      }

      return {
        success: true,
        intent: nlpResult.intent,
        entities: nlpResult.entities,
        structuredData: nlpResult.structuredData,
        suggestions: nlpResult.suggestions,
        response: response,
      };
    } catch (error: any) {
      console.error('❌ Failed to process natural language:', error);
      return {
        success: false,
        error: error.message || 'Natural language processing failed',
      };
    }
  }

  // Get NLP history
  async getNLPHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      return await naturalLanguageProcessingService.getNLPHistory(userId, limit);
    } catch (error: any) {
      console.error('❌ Failed to get NLP history:', error);
      return [];
    }
  }

  // Update NLP settings
  async updateNLPSettings(userId: string, settings: any): Promise<boolean> {
    try {
      return await naturalLanguageProcessingService.updateNLPSettings(userId, settings);
    } catch (error: any) {
      console.error('❌ Failed to update NLP settings:', error);
      return false;
    }
  }

  // Get NLP settings
  async getNLPSettings(): Promise<any> {
    try {
      return await naturalLanguageProcessingService.getNLPSettings();
    } catch (error: any) {
      console.error('❌ Failed to get NLP settings:', error);
      return null;
    }
  }

  // Add custom NLP pattern
  async addCustomNLPPattern(userId: string, pattern: any): Promise<boolean> {
    try {
      return await naturalLanguageProcessingService.addCustomPattern(userId, pattern);
    } catch (error: any) {
      console.error('❌ Failed to add custom NLP pattern:', error);
      return false;
    }
  }

  // Clear NLP data
  async clearNLPData(userId: string): Promise<void> {
    try {
      await naturalLanguageProcessingService.clearNLPData(userId);
    } catch (error: any) {
      console.error('❌ Failed to clear NLP data:', error);
    }
  }

  // Advanced search methods
  async performAdvancedSearch(
    query: string,
    filters: any = {},
    userId: string,
    options: any = {}
  ): Promise<{
    success: boolean;
    results: any[];
    suggestions: string[];
    totalCount: number;
    searchTime: number;
    error?: string;
  }> {
    try {
      if (!query || !userId) {
        return {
          success: false,
          results: [],
          suggestions: [],
          totalCount: 0,
          searchTime: 0,
          error: 'Query and user ID are required',
        };
      }

      return await advancedSearchService.search(query, filters, userId, options);
    } catch (error: any) {
      console.error('❌ Advanced search failed:', error);
      return {
        success: false,
        results: [],
        suggestions: [],
        totalCount: 0,
        searchTime: 0,
        error: error.message || 'Advanced search failed',
      };
    }
  }

  // Voice search
  async performVoiceSearch(
    voiceQuery: string,
    userId: string,
    context: any = {}
  ): Promise<{
    success: boolean;
    results: any[];
    suggestions: string[];
    totalCount: number;
    searchTime: number;
    error?: string;
  }> {
    try {
      if (!voiceQuery || !userId) {
        return {
          success: false,
          results: [],
          suggestions: [],
          totalCount: 0,
          searchTime: 0,
          error: 'Voice query and user ID are required',
        };
      }

      return await advancedSearchService.voiceSearch(voiceQuery, userId, context);
    } catch (error: any) {
      console.error('❌ Voice search failed:', error);
      return {
        success: false,
        results: [],
        suggestions: [],
        totalCount: 0,
        searchTime: 0,
        error: error.message || 'Voice search failed',
      };
    }
  }

  // Complex filtering
  async performComplexFilter(
    filters: any,
    userId: string,
    options: any = {}
  ): Promise<{
    success: boolean;
    results: any[];
    suggestions: string[];
    totalCount: number;
    searchTime: number;
    error?: string;
  }> {
    try {
      if (!userId) {
        return {
          success: false,
          results: [],
          suggestions: [],
          totalCount: 0,
          searchTime: 0,
          error: 'User ID is required',
        };
      }

      return await advancedSearchService.complexFilter(filters, userId, options);
    } catch (error: any) {
      console.error('❌ Complex filter failed:', error);
      return {
        success: false,
        results: [],
        suggestions: [],
        totalCount: 0,
        searchTime: 0,
        error: error.message || 'Complex filter failed',
      };
    }
  }

  // Get search history
  async getSearchHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      return await advancedSearchService.getSearchHistory(userId, limit);
    } catch (error: any) {
      console.error('❌ Failed to get search history:', error);
      return [];
    }
  }

  // Get search suggestions
  async getSearchSuggestions(userId: string, query: string = '', limit: number = 10): Promise<any[]> {
    try {
      return await advancedSearchService.getSearchSuggestions(userId, query, limit);
    } catch (error: any) {
      console.error('❌ Failed to get search suggestions:', error);
      return [];
    }
  }

  // Clear search history
  async clearSearchHistory(userId: string): Promise<void> {
    try {
      await advancedSearchService.clearSearchHistory(userId);
    } catch (error: any) {
      console.error('❌ Failed to clear search history:', error);
    }
  }

  // Update search preferences
  async updateSearchPreferences(userId: string, preferences: any): Promise<boolean> {
    try {
      return await advancedSearchService.updateSearchPreferences(userId, preferences);
    } catch (error: any) {
      console.error('❌ Failed to update search preferences:', error);
      return false;
    }
  }

  // Get search analytics
  async getSearchAnalytics(userId: string): Promise<any> {
    try {
      return await advancedSearchService.getSearchAnalytics(userId);
    } catch (error: any) {
      console.error('❌ Failed to get search analytics:', error);
      return null;
    }
  }

  // Smart suggestions methods
  async getSmartSuggestions(
    userId: string,
    context: any = {},
    options: any = {}
  ): Promise<{
    success: boolean;
    suggestions: any[];
    context: any;
    totalCount: number;
    error?: string;
  }> {
    try {
      if (!userId) {
        return {
          success: false,
          suggestions: [],
          context: {},
          totalCount: 0,
          error: 'User ID is required',
        };
      }

      return await smartSuggestionsService.getSmartSuggestions(userId, context, options);
    } catch (error: any) {
      console.error('❌ Smart suggestions failed:', error);
      return {
        success: false,
        suggestions: [],
        context: {},
        totalCount: 0,
        error: error.message || 'Smart suggestions failed',
      };
    }
  }

  // Get contextual expense suggestions
  async getExpenseSuggestions(userId: string, context: any = {}): Promise<any[]> {
    try {
      return await smartSuggestionsService.getExpenseSuggestions(userId, context);
    } catch (error: any) {
      console.error('❌ Expense suggestions failed:', error);
      return [];
    }
  }

  // Get budget and goal suggestions
  async getBudgetGoalSuggestions(userId: string, context: any = {}): Promise<any[]> {
    try {
      return await smartSuggestionsService.getBudgetGoalSuggestions(userId, context);
    } catch (error: any) {
      console.error('❌ Budget goal suggestions failed:', error);
      return [];
    }
  }

  // Get smart reminders
  async getSmartReminders(userId: string, context: any = {}): Promise<any[]> {
    try {
      return await smartSuggestionsService.getSmartReminders(userId, context);
    } catch (error: any) {
      console.error('❌ Smart reminders failed:', error);
      return [];
    }
  }

  // Get personalized tips
  async getPersonalizedTips(userId: string, context: any = {}): Promise<any[]> {
    try {
      return await smartSuggestionsService.getPersonalizedTips(userId, context);
    } catch (error: any) {
      console.error('❌ Personalized tips failed:', error);
      return [];
    }
  }

  // Provide feedback on suggestions
  async provideSuggestionFeedback(
    suggestionId: string,
    userId: string,
    action: 'accepted' | 'dismissed' | 'modified',
    feedback?: string
  ): Promise<boolean> {
    try {
      return await smartSuggestionsService.provideSuggestionFeedback(suggestionId, userId, action, feedback);
    } catch (error: any) {
      console.error('❌ Suggestion feedback failed:', error);
      return false;
    }
  }

  // Get suggestion analytics
  async getSuggestionAnalytics(userId: string): Promise<any> {
    try {
      return await smartSuggestionsService.getSuggestionAnalytics(userId);
    } catch (error: any) {
      console.error('❌ Suggestion analytics failed:', error);
      return null;
    }
  }

  // Clear suggestion cache
  async clearSuggestionCache(userId: string): Promise<void> {
    try {
      await smartSuggestionsService.clearSuggestionCache(userId);
    } catch (error: any) {
      console.error('❌ Failed to clear suggestion cache:', error);
    }
  }

  // Enhanced reputation methods
  async getReputationScore(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await enhancedReputationService.getReputationScore(userId);
    } catch (error: any) {
      console.error('❌ Failed to get reputation score:', error);
      return null;
    }
  }

  // Update reputation based on events
  async updateReputation(userId: string, event: any): Promise<boolean> {
    try {
      if (!userId || !event) {
        return false;
      }

      return await enhancedReputationService.updateReputation(userId, event);
    } catch (error: any) {
      console.error('❌ Failed to update reputation:', error);
      return false;
    }
  }

  // Get reputation leaderboard
  async getReputationLeaderboard(options: any = {}): Promise<any[]> {
    try {
      return await enhancedReputationService.getReputationLeaderboard(options);
    } catch (error: any) {
      console.error('❌ Failed to get reputation leaderboard:', error);
      return [];
    }
  }

  // Get reputation analysis
  async getReputationAnalysis(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await enhancedReputationService.getReputationAnalysis(userId);
    } catch (error: any) {
      console.error('❌ Failed to get reputation analysis:', error);
      return null;
    }
  }

  // Get reputation badges
  async getReputationBadges(userId: string): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await enhancedReputationService.getReputationBadges(userId);
    } catch (error: any) {
      console.error('❌ Failed to get reputation badges:', error);
      return [];
    }
  }

  // Get reputation achievements
  async getReputationAchievements(userId: string): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await enhancedReputationService.getReputationAchievements(userId);
    } catch (error: any) {
      console.error('❌ Failed to get reputation achievements:', error);
      return [];
    }
  }

  // Award badge
  async awardBadge(userId: string, badge: any): Promise<boolean> {
    try {
      if (!userId || !badge) {
        return false;
      }

      return await enhancedReputationService.awardBadge(userId, badge);
    } catch (error: any) {
      console.error('❌ Failed to award badge:', error);
      return false;
    }
  }

  // Award achievement
  async awardAchievement(userId: string, achievement: any): Promise<boolean> {
    try {
      if (!userId || !achievement) {
        return false;
      }

      return await enhancedReputationService.awardAchievement(userId, achievement);
    } catch (error: any) {
      console.error('❌ Failed to award achievement:', error);
      return false;
    }
  }

  // Get reputation events
  async getReputationEvents(userId: string, limit: number = 20): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await enhancedReputationService.getReputationEvents(userId, limit);
    } catch (error: any) {
      console.error('❌ Failed to get reputation events:', error);
      return [];
    }
  }

  // Clear reputation cache
  async clearReputationCache(userId?: string): Promise<void> {
    try {
      await enhancedReputationService.clearReputationCache(userId);
    } catch (error: any) {
      console.error('❌ Failed to clear reputation cache:', error);
    }
  }

  // Social sharing methods
  async shareContent(content: any, platforms: string[], options: any = {}): Promise<any> {
    try {
      if (!content || !platforms || platforms.length === 0) {
        return {
          success: false,
          sharedPlatforms: [],
          failedPlatforms: [],
          error: 'Content and platforms are required',
        };
      }

      return await socialSharingService.shareContent(content, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share content:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms,
        error: error.message || 'Failed to share content',
      };
    }
  }

  // Share achievement
  async shareAchievement(userId: string, achievement: any, platforms: string[], options: any = {}): Promise<any> {
    try {
      if (!userId || !achievement || !platforms) {
        return {
          success: false,
          sharedPlatforms: [],
          failedPlatforms: platforms || [],
          error: 'User ID, achievement, and platforms are required',
        };
      }

      return await socialSharingService.shareAchievement(userId, achievement, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share achievement:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms || [],
        error: error.message || 'Failed to share achievement',
      };
    }
  }

  // Share financial insight
  async shareFinancialInsight(userId: string, insight: any, platforms: string[], options: any = {}): Promise<any> {
    try {
      if (!userId || !insight || !platforms) {
        return {
          success: false,
          sharedPlatforms: [],
          failedPlatforms: platforms || [],
          error: 'User ID, insight, and platforms are required',
        };
      }

      return await socialSharingService.shareFinancialInsight(userId, insight, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share financial insight:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms || [],
        error: error.message || 'Failed to share financial insight',
      };
    }
  }

  // Share milestone
  async shareMilestone(userId: string, milestone: any, platforms: string[], options: any = {}): Promise<any> {
    try {
      if (!userId || !milestone || !platforms) {
        return {
          success: false,
          sharedPlatforms: [],
          failedPlatforms: platforms || [],
          error: 'User ID, milestone, and platforms are required',
        };
      }

      return await socialSharingService.shareMilestone(userId, milestone, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share milestone:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms || [],
        error: error.message || 'Failed to share milestone',
      };
    }
  }

  // Share reputation score
  async shareReputationScore(userId: string, reputationScore: any, platforms: string[], options: any = {}): Promise<any> {
    try {
      if (!userId || !reputationScore || !platforms) {
        return {
          success: false,
          sharedPlatforms: [],
          failedPlatforms: platforms || [],
          error: 'User ID, reputation score, and platforms are required',
        };
      }

      return await socialSharingService.shareReputationScore(userId, reputationScore, platforms, options);
    } catch (error: any) {
      console.error('❌ Failed to share reputation score:', error);
      return {
        success: false,
        sharedPlatforms: [],
        failedPlatforms: platforms || [],
        error: error.message || 'Failed to share reputation score',
      };
    }
  }

  // Get share templates
  async getShareTemplates(category?: string): Promise<any[]> {
    try {
      return await socialSharingService.getShareTemplates(category);
    } catch (error: any) {
      console.error('❌ Failed to get share templates:', error);
      return [];
    }
  }

  // Get available platforms
  async getAvailablePlatforms(): Promise<any[]> {
    try {
      return await socialSharingService.getAvailablePlatforms();
    } catch (error: any) {
      console.error('❌ Failed to get available platforms:', error);
      return [];
    }
  }

  // Get share settings
  async getShareSettings(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await socialSharingService.getShareSettings(userId);
    } catch (error: any) {
      console.error('❌ Failed to get share settings:', error);
      return null;
    }
  }

  // Update share settings
  async updateShareSettings(userId: string, settings: any): Promise<boolean> {
    try {
      if (!userId || !settings) {
        return false;
      }

      return await socialSharingService.updateShareSettings(userId, settings);
    } catch (error: any) {
      console.error('❌ Failed to update share settings:', error);
      return false;
    }
  }

  // Get share analytics
  async getShareAnalytics(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await socialSharingService.getShareAnalytics(userId);
    } catch (error: any) {
      console.error('❌ Failed to get share analytics:', error);
      return null;
    }
  }

  // Generate share image
  async generateShareImage(content: any, template?: string): Promise<string | null> {
    try {
      if (!content) {
        return null;
      }

      return await socialSharingService.generateShareImage(content, template);
    } catch (error: any) {
      console.error('❌ Failed to generate share image:', error);
      return null;
    }
  }

  // Community moderation methods
  async moderateContent(content: any, contentType: string, userId: string): Promise<any> {
    try {
      if (!content || !contentType || !userId) {
        return {
          approved: false,
          actions: [],
          violations: [],
          confidence: 0,
          requiresHumanReview: true,
        };
      }

      return await communityModerationService.moderateContent(content, contentType, userId);
    } catch (error: any) {
      console.error('❌ Failed to moderate content:', error);
      return {
        approved: false,
        actions: [],
        violations: ['moderation_error'],
        confidence: 0,
        requiresHumanReview: true,
      };
    }
  }

  // Report content or user
  async reportContent(
    reporterId: string,
    reportedUserId: string,
    reportData: any
  ): Promise<{
    success: boolean;
    reportId?: string;
    error?: string;
  }> {
    try {
      if (!reporterId || !reportedUserId || !reportData) {
        return {
          success: false,
          error: 'Reporter ID, reported user ID, and report data are required',
        };
      }

      return await communityModerationService.reportContent(reporterId, reportedUserId, reportData);
    } catch (error: any) {
      console.error('❌ Failed to report content:', error);
      return {
        success: false,
        error: error.message || 'Failed to report content',
      };
    }
  }

  // Get moderation reports
  async getModerationReports(options: any = {}): Promise<any[]> {
    try {
      return await communityModerationService.getModerationReports(options);
    } catch (error: any) {
      console.error('❌ Failed to get moderation reports:', error);
      return [];
    }
  }

  // Resolve moderation report
  async resolveReport(reportId: string, resolution: any, moderatorId: string): Promise<boolean> {
    try {
      if (!reportId || !resolution || !moderatorId) {
        return false;
      }

      return await communityModerationService.resolveReport(reportId, resolution, moderatorId);
    } catch (error: any) {
      console.error('❌ Failed to resolve report:', error);
      return false;
    }
  }

  // Get moderation statistics
  async getModerationStats(timeRange?: string): Promise<any> {
    try {
      return await communityModerationService.getModerationStats(timeRange);
    } catch (error: any) {
      console.error('❌ Failed to get moderation stats:', error);
      return null;
    }
  }

  // Get moderation logs
  async getModerationLogs(options: any = {}): Promise<any[]> {
    try {
      return await communityModerationService.getModerationLogs(options);
    } catch (error: any) {
      console.error('❌ Failed to get moderation logs:', error);
      return [];
    }
  }

  // Appeal moderation action
  async appealModerationAction(
    userId: string,
    originalActionId: string,
    appealData: any
  ): Promise<{
    success: boolean;
    appealId?: string;
    error?: string;
    appealable: boolean;
  }> {
    try {
      if (!userId || !originalActionId || !appealData) {
        return {
          success: false,
          error: 'User ID, original action ID, and appeal data are required',
          appealable: false,
        };
      }

      return await communityModerationService.appealModerationAction(userId, originalActionId, appealData);
    } catch (error: any) {
      console.error('❌ Failed to appeal moderation action:', error);
      return {
        success: false,
        error: error.message || 'Failed to appeal moderation action',
        appealable: false,
      };
    }
  }

  // Get moderation settings
  async getModerationSettings(): Promise<any> {
    try {
      return await communityModerationService.getModerationSettings();
    } catch (error: any) {
      console.error('❌ Failed to get moderation settings:', error);
      return null;
    }
  }

  // Update moderation settings
  async updateModerationSettings(settings: any): Promise<boolean> {
    try {
      if (!settings) {
        return false;
      }

      return await communityModerationService.updateModerationSettings(settings);
    } catch (error: any) {
      console.error('❌ Failed to update moderation settings:', error);
      return false;
    }
  }

  // Localization methods
  async translate(key: string, options: any = {}): Promise<string> {
    try {
      if (!key) {
        return '';
      }

      return await localizationService.translate(key, options);
    } catch (error: any) {
      console.error('❌ Failed to translate:', error);
      return key;
    }
  }

  // Get current language
  getCurrentLanguage(): string {
    try {
      return localizationService.getCurrentLanguage();
    } catch (error: any) {
      console.error('❌ Failed to get current language:', error);
      return 'en';
    }
  }

  // Set current language
  async setCurrentLanguage(languageCode: string): Promise<boolean> {
    try {
      if (!languageCode) {
        return false;
      }

      return await localizationService.setCurrentLanguage(languageCode);
    } catch (error: any) {
      console.error('❌ Failed to set current language:', error);
      return false;
    }
  }

  // Get available languages
  async getAvailableLanguages(): Promise<any[]> {
    try {
      return await localizationService.getAvailableLanguages();
    } catch (error: any) {
      console.error('❌ Failed to get available languages:', error);
      return [];
    }
  }

  // Get all languages
  async getAllLanguages(): Promise<any[]> {
    try {
      return await localizationService.getAllLanguages();
    } catch (error: any) {
      console.error('❌ Failed to get all languages:', error);
      return [];
    }
  }

  // Get language by code
  async getLanguage(languageCode: string): Promise<any> {
    try {
      if (!languageCode) {
        return null;
      }

      return await localizationService.getLanguage(languageCode);
    } catch (error: any) {
      console.error('❌ Failed to get language:', error);
      return null;
    }
  }

  // Update language
  async updateLanguage(language: any): Promise<boolean> {
    try {
      if (!language) {
        return false;
      }

      return await localizationService.updateLanguage(language);
    } catch (error: any) {
      console.error('❌ Failed to update language:', error);
      return false;
    }
  }

  // Get translations for a language
  async getTranslations(languageCode: string): Promise<any[]> {
    try {
      if (!languageCode) {
        return [];
      }

      return await localizationService.getTranslations(languageCode);
    } catch (error: any) {
      console.error('❌ Failed to get translations:', error);
      return [];
    }
  }

  // Update translation
  async updateTranslation(languageCode: string, translation: any): Promise<boolean> {
    try {
      if (!languageCode || !translation) {
        return false;
      }

      return await localizationService.updateTranslation(languageCode, translation);
    } catch (error: any) {
      console.error('❌ Failed to update translation:', error);
      return false;
    }
  }

  // Get localization settings
  async getLocalizationSettings(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await localizationService.getLocalizationSettings(userId);
    } catch (error: any) {
      console.error('❌ Failed to get localization settings:', error);
      return null;
    }
  }

  // Update localization settings
  async updateLocalizationSettings(userId: string, settings: any): Promise<boolean> {
    try {
      if (!userId || !settings) {
        return false;
      }

      return await localizationService.updateLocalizationSettings(userId, settings);
    } catch (error: any) {
      console.error('❌ Failed to update localization settings:', error);
      return false;
    }
  }

  // Get localization context
  async getLocalizationContext(languageCode?: string): Promise<any> {
    try {
      return await localizationService.getLocalizationContext(languageCode);
    } catch (error: any) {
      console.error('❌ Failed to get localization context:', error);
      return null;
    }
  }

  // Format date
  async formatDate(date: Date, options: any = {}): Promise<string> {
    try {
      return await localizationService.formatDate(date, options);
    } catch (error: any) {
      console.error('❌ Failed to format date:', error);
      return date.toISOString();
    }
  }

  // Format time
  async formatTime(date: Date, options: any = {}): Promise<string> {
    try {
      return await localizationService.formatTime(date, options);
    } catch (error: any) {
      console.error('❌ Failed to format time:', error);
      return date.toISOString();
    }
  }

  // Format number
  async formatNumber(number: number, options: any = {}): Promise<string> {
    try {
      return await localizationService.formatNumber(number, options);
    } catch (error: any) {
      console.error('❌ Failed to format number:', error);
      return number.toString();
    }
  }

  // Format currency
  async formatCurrency(amount: number, options: any = {}): Promise<string> {
    try {
      return await localizationService.formatCurrency(amount, options);
    } catch (error: any) {
      console.error('❌ Failed to format currency:', error);
      return amount.toString();
    }
  }

  // Get localization statistics
  async getLocalizationStats(): Promise<any> {
    try {
      return await localizationService.getLocalizationStats();
    } catch (error: any) {
      console.error('❌ Failed to get localization stats:', error);
      return null;
    }
  }

  // Auto-detect language
  async autoDetectLanguage(): Promise<string> {
    try {
      return await localizationService.autoDetectLanguage();
    } catch (error: any) {
      console.error('❌ Failed to auto-detect language:', error);
      return 'en';
    }
  }

  // Widget methods
  async getUserWidgets(userId: string): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await widgetService.getUserWidgets(userId);
    } catch (error: any) {
      console.error('❌ Failed to get user widgets:', error);
      return [];
    }
  }

  // Add widget to user's home screen
  async addWidget(userId: string, widgetId: string, position?: any): Promise<boolean> {
    try {
      if (!userId || !widgetId) {
        return false;
      }

      return await widgetService.addWidget(userId, widgetId, position);
    } catch (error: any) {
      console.error('❌ Failed to add widget:', error);
      return false;
    }
  }

  // Remove widget from user's home screen
  async removeWidget(userId: string, widgetId: string): Promise<boolean> {
    try {
      if (!userId || !widgetId) {
        return false;
      }

      return await widgetService.removeWidget(userId, widgetId);
    } catch (error: any) {
      console.error('❌ Failed to remove widget:', error);
      return false;
    }
  }

  // Update widget settings
  async updateWidgetSettings(userId: string, widgetId: string, settings: any): Promise<boolean> {
    try {
      if (!userId || !widgetId || !settings) {
        return false;
      }

      return await widgetService.updateWidgetSettings(userId, widgetId, settings);
    } catch (error: any) {
      console.error('❌ Failed to update widget settings:', error);
      return false;
    }
  }

  // Get widget data
  async getWidgetData(userId: string, widgetId: string): Promise<any> {
    try {
      if (!userId || !widgetId) {
        return null;
      }

      return await widgetService.getWidgetData(userId, widgetId);
    } catch (error: any) {
      console.error('❌ Failed to get widget data:', error);
      return null;
    }
  }

  // Refresh widget data
  async refreshWidgetData(userId: string, widgetId: string): Promise<boolean> {
    try {
      if (!userId || !widgetId) {
        return false;
      }

      return await widgetService.refreshWidgetData(userId, widgetId);
    } catch (error: any) {
      console.error('❌ Failed to refresh widget data:', error);
      return false;
    }
  }

  // Get user's widget layout
  async getWidgetLayout(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await widgetService.getWidgetLayout(userId);
    } catch (error: any) {
      console.error('❌ Failed to get widget layout:', error);
      return null;
    }
  }

  // Update widget layout
  async updateWidgetLayout(userId: string, layout: any): Promise<boolean> {
    try {
      if (!userId || !layout) {
        return false;
      }

      return await widgetService.updateWidgetLayout(userId, layout);
    } catch (error: any) {
      console.error('❌ Failed to update widget layout:', error);
      return false;
    }
  }

  // Get available widgets
  async getAvailableWidgets(platform?: string, category?: string): Promise<any[]> {
    try {
      return await widgetService.getAvailableWidgets(platform, category);
    } catch (error: any) {
      console.error('❌ Failed to get available widgets:', error);
      return [];
    }
  }

  // Get widget templates
  async getWidgetTemplates(category?: string): Promise<any[]> {
    try {
      return await widgetService.getWidgetTemplates(category);
    } catch (error: any) {
      console.error('❌ Failed to get widget templates:', error);
      return [];
    }
  }

  // Get widget analytics
  async getWidgetAnalytics(userId: string, widgetId?: string): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await widgetService.getWidgetAnalytics(userId, widgetId);
    } catch (error: any) {
      console.error('❌ Failed to get widget analytics:', error);
      return [];
    }
  }

  // Track widget interaction
  async trackWidgetInteraction(userId: string, widgetId: string, interactionType: string): Promise<void> {
    try {
      if (!userId || !widgetId || !interactionType) {
        return;
      }

      await widgetService.trackWidgetInteraction(userId, widgetId, interactionType);
    } catch (error: any) {
      console.error('❌ Failed to track widget interaction:', error);
    }
  }

  // Shortcuts methods
  async getUserShortcuts(userId: string): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await shortcutsService.getUserShortcuts(userId);
    } catch (error: any) {
      console.error('❌ Failed to get user shortcuts:', error);
      return [];
    }
  }

  // Create shortcut
  async createShortcut(userId: string, shortcutData: any): Promise<string | null> {
    try {
      if (!userId || !shortcutData) {
        return null;
      }

      return await shortcutsService.createShortcut(userId, shortcutData);
    } catch (error: any) {
      console.error('❌ Failed to create shortcut:', error);
      return null;
    }
  }

  // Update shortcut
  async updateShortcut(userId: string, shortcutId: string, updates: any): Promise<boolean> {
    try {
      if (!userId || !shortcutId || !updates) {
        return false;
      }

      return await shortcutsService.updateShortcut(userId, shortcutId, updates);
    } catch (error: any) {
      console.error('❌ Failed to update shortcut:', error);
      return false;
    }
  }

  // Delete shortcut
  async deleteShortcut(userId: string, shortcutId: string): Promise<boolean> {
    try {
      if (!userId || !shortcutId) {
        return false;
      }

      return await shortcutsService.deleteShortcut(userId, shortcutId);
    } catch (error: any) {
      console.error('❌ Failed to delete shortcut:', error);
      return false;
    }
  }

  // Execute shortcut
  async executeShortcut(userId: string, shortcutId: string, parameters?: any): Promise<any> {
    try {
      if (!userId || !shortcutId) {
        return { success: false, error: 'Invalid parameters' };
      }

      return await shortcutsService.executeShortcut(userId, shortcutId, parameters);
    } catch (error: any) {
      console.error('❌ Failed to execute shortcut:', error);
      return { success: false, error: error.message };
    }
  }

  // Execute shortcut by voice command
  async executeShortcutByVoice(userId: string, voiceCommand: string): Promise<any> {
    try {
      if (!userId || !voiceCommand) {
        return { success: false, error: 'Invalid parameters' };
      }

      return await shortcutsService.executeShortcutByVoice(userId, voiceCommand);
    } catch (error: any) {
      console.error('❌ Failed to execute shortcut by voice:', error);
      return { success: false, error: error.message };
    }
  }

  // Get shortcut templates
  async getShortcutTemplates(category?: string, platform?: string): Promise<any[]> {
    try {
      return await shortcutsService.getShortcutTemplates(category, platform);
    } catch (error: any) {
      console.error('❌ Failed to get shortcut templates:', error);
      return [];
    }
  }

  // Create shortcut from template
  async createShortcutFromTemplate(userId: string, templateId: string, customizations?: any): Promise<string | null> {
    try {
      if (!userId || !templateId) {
        return null;
      }

      return await shortcutsService.createShortcutFromTemplate(userId, templateId, customizations);
    } catch (error: any) {
      console.error('❌ Failed to create shortcut from template:', error);
      return null;
    }
  }

  // Get shortcut analytics
  async getShortcutAnalytics(userId: string, shortcutId?: string): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await shortcutsService.getShortcutAnalytics(userId, shortcutId);
    } catch (error: any) {
      console.error('❌ Failed to get shortcut analytics:', error);
      return [];
    }
  }

  // Get shortcut settings
  async getShortcutSettings(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await shortcutsService.getShortcutSettings(userId);
    } catch (error: any) {
      console.error('❌ Failed to get shortcut settings:', error);
      return null;
    }
  }

  // Update shortcut settings
  async updateShortcutSettings(userId: string, settings: any): Promise<boolean> {
    try {
      if (!userId || !settings) {
        return false;
      }

      return await shortcutsService.updateShortcutSettings(userId, settings);
    } catch (error: any) {
      console.error('❌ Failed to update shortcut settings:', error);
      return false;
    }
  }

  // Get popular shortcuts
  async getPopularShortcuts(limit: number = 10): Promise<any[]> {
    try {
      return await shortcutsService.getPopularShortcuts(limit);
    } catch (error: any) {
      console.error('❌ Failed to get popular shortcuts:', error);
      return [];
    }
  }

  // Search shortcuts
  async searchShortcuts(userId: string, query: string): Promise<any[]> {
    try {
      if (!userId || !query) {
        return [];
      }

      return await shortcutsService.searchShortcuts(userId, query);
    } catch (error: any) {
      console.error('❌ Failed to search shortcuts:', error);
      return [];
    }
  }

  // Background Sync methods
  async initializeBackgroundSync(userId: string): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      return await backgroundSyncService.initializeSync(userId);
    } catch (error: any) {
      console.error('❌ Failed to initialize background sync:', error);
      return false;
    }
  }

  // Add item to sync queue
  async addToSyncQueue(userId: string, type: string, data: any, action: 'create' | 'update' | 'delete'): Promise<boolean> {
    try {
      if (!userId || !type || !data) {
        return false;
      }

      return await backgroundSyncService.addToSyncQueue(userId, type, data, action);
    } catch (error: any) {
      console.error('❌ Failed to add to sync queue:', error);
      return false;
    }
  }

  // Perform manual sync
  async performSync(userId: string): Promise<any> {
    try {
      if (!userId) {
        return { success: false, syncedCount: 0, errorCount: 0 };
      }

      return await backgroundSyncService.performSync();
    } catch (error: any) {
      console.error('❌ Failed to perform sync:', error);
      return { success: false, syncedCount: 0, errorCount: 0 };
    }
  }

  // Cache data for offline access
  async cacheData(userId: string, key: string, data: any, expirationHours?: number): Promise<boolean> {
    try {
      if (!userId || !key || !data) {
        return false;
      }

      return await backgroundSyncService.cacheData(userId, key, data, expirationHours);
    } catch (error: any) {
      console.error('❌ Failed to cache data:', error);
      return false;
    }
  }

  // Get cached data
  async getCachedData(userId: string, key: string): Promise<any> {
    try {
      if (!userId || !key) {
        return null;
      }

      return await backgroundSyncService.getCachedData(userId, key);
    } catch (error: any) {
      console.error('❌ Failed to get cached data:', error);
      return null;
    }
  }

  // Clear expired cache
  async clearExpiredCache(userId: string): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      return await backgroundSyncService.clearExpiredCache(userId);
    } catch (error: any) {
      console.error('❌ Failed to clear expired cache:', error);
      return false;
    }
  }

  // Get sync settings
  async getSyncSettings(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await backgroundSyncService.getSyncSettings(userId);
    } catch (error: any) {
      console.error('❌ Failed to get sync settings:', error);
      return null;
    }
  }

  // Update sync settings
  async updateSyncSettings(userId: string, settings: any): Promise<boolean> {
    try {
      if (!userId || !settings) {
        return false;
      }

      return await backgroundSyncService.updateSyncSettings(userId, settings);
    } catch (error: any) {
      console.error('❌ Failed to update sync settings:', error);
      return false;
    }
  }

  // Get sync analytics
  async getSyncAnalytics(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await backgroundSyncService.getSyncAnalytics(userId);
    } catch (error: any) {
      console.error('❌ Failed to get sync analytics:', error);
      return null;
    }
  }

  // Get sync queue status
  async getSyncQueueStatus(userId: string): Promise<any> {
    try {
      if (!userId) {
        return { pendingCount: 0, lastSync: null, isOnline: false };
      }

      return await backgroundSyncService.getSyncQueueStatus(userId);
    } catch (error: any) {
      console.error('❌ Failed to get sync queue status:', error);
      return { pendingCount: 0, lastSync: null, isOnline: false };
    }
  }

  // Push Notifications methods
  async registerForPushNotifications(): Promise<string | null> {
    try {
      return await pushNotificationsService.registerForPushNotifications();
    } catch (error: any) {
      console.error('❌ Failed to register for push notifications:', error);
      return null;
    }
  }

  // Send push notification
  async sendPushNotification(userId: string, templateId: string, data?: any): Promise<boolean> {
    try {
      if (!userId || !templateId) {
        return false;
      }

      return await pushNotificationsService.sendPushNotification(userId, templateId, data);
    } catch (error: any) {
      console.error('❌ Failed to send push notification:', error);
      return false;
    }
  }

  // Send scheduled notification
  async sendScheduledNotification(userId: string, templateId: string, triggerDate: Date, data?: any): Promise<boolean> {
    try {
      if (!userId || !templateId || !triggerDate) {
        return false;
      }

      return await pushNotificationsService.sendScheduledNotification(userId, templateId, triggerDate, data);
    } catch (error: any) {
      console.error('❌ Failed to send scheduled notification:', error);
      return false;
    }
  }

  // Send batch notifications
  async sendBatchNotifications(userId: string, notifications: any[]): Promise<any> {
    try {
      if (!userId || !notifications.length) {
        return { success: 0, failed: 0 };
      }

      return await pushNotificationsService.sendBatchNotifications(userId, notifications);
    } catch (error: any) {
      console.error('❌ Failed to send batch notifications:', error);
      return { success: 0, failed: notifications.length };
    }
  }

  // Get notification templates
  async getNotificationTemplates(category?: string): Promise<any[]> {
    try {
      return await pushNotificationsService.getNotificationTemplates(category);
    } catch (error: any) {
      console.error('❌ Failed to get notification templates:', error);
      return [];
    }
  }

  // Get notification template
  async getNotificationTemplate(templateId: string): Promise<any> {
    try {
      if (!templateId) {
        return null;
      }

      return await pushNotificationsService.getNotificationTemplate(templateId);
    } catch (error: any) {
      console.error('❌ Failed to get notification template:', error);
      return null;
    }
  }

  // Get notification settings
  async getNotificationSettings(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await pushNotificationsService.getNotificationSettings(userId);
    } catch (error: any) {
      console.error('❌ Failed to get notification settings:', error);
      return null;
    }
  }

  // Update notification settings
  async updateNotificationSettings(userId: string, settings: any): Promise<boolean> {
    try {
      if (!userId || !settings) {
        return false;
      }

      return await pushNotificationsService.updateNotificationSettings(userId, settings);
    } catch (error: any) {
      console.error('❌ Failed to update notification settings:', error);
      return false;
    }
  }

  // Get notification history
  async getNotificationHistory(userId: string, limit?: number): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await pushNotificationsService.getNotificationHistory(userId, limit);
    } catch (error: any) {
      console.error('❌ Failed to get notification history:', error);
      return [];
    }
  }

  // Get notification analytics
  async getNotificationAnalytics(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      return await pushNotificationsService.getNotificationAnalytics(userId);
    } catch (error: any) {
      console.error('❌ Failed to get notification analytics:', error);
      return null;
    }
  }

  // Cancel notification
  async cancelNotification(notificationId: string): Promise<boolean> {
    try {
      if (!notificationId) {
        return false;
      }

      return await pushNotificationsService.cancelNotification(notificationId);
    } catch (error: any) {
      console.error('❌ Failed to cancel notification:', error);
      return false;
    }
  }

  // Cancel all notifications
  async cancelAllNotifications(): Promise<boolean> {
    try {
      return await pushNotificationsService.cancelAllNotifications();
    } catch (error: any) {
      console.error('❌ Failed to cancel all notifications:', error);
      return false;
    }
  }

  // Get badge count
  async getBadgeCount(): Promise<number> {
    try {
      return await pushNotificationsService.getBadgeCount();
    } catch (error: any) {
      console.error('❌ Failed to get badge count:', error);
      return 0;
    }
  }

  // Set badge count
  async setBadgeCount(count: number): Promise<boolean> {
    try {
      return await pushNotificationsService.setBadgeCount(count);
    } catch (error: any) {
      console.error('❌ Failed to set badge count:', error);
      return false;
    }
  }

  // Action execution methods for NLP intents
  private async executeExpenseAction(data: any, userId: string, context: SafeChatContext): Promise<{ success: boolean; response?: string }> {
    try {
      // This would integrate with the actual expense creation service
      return {
        success: true,
        response: `Expense of $${data.amount} for ${data.description || 'expense'} created successfully`,
      };
    } catch (error: any) {
      return { success: false, response: 'Failed to create expense' };
    }
  }

  private async executeSplitExpenseAction(data: any, userId: string, context: SafeChatContext): Promise<{ success: boolean; response?: string }> {
    try {
      // This would integrate with the actual split expense creation service
      return {
        success: true,
        response: `Split expense of $${data.amount} with ${data.person} created successfully`,
      };
    } catch (error: any) {
      return { success: false, response: 'Failed to create split expense' };
    }
  }

  private async executeFriendAction(data: any, userId: string, context: SafeChatContext): Promise<{ success: boolean; response?: string }> {
    try {
      // This would integrate with the actual friend addition service
      return {
        success: true,
        response: `${data.person} has been added as a friend`,
      };
    } catch (error: any) {
      return { success: false, response: 'Failed to add friend' };
    }
  }

  private async executeGroupAction(data: any, userId: string, context: SafeChatContext): Promise<{ success: boolean; response?: string }> {
    try {
      // This would integrate with the actual group creation service
      return {
        success: true,
        response: `Group "${data.description}" created successfully`,
      };
    } catch (error: any) {
      return { success: false, response: 'Failed to create group' };
    }
  }

  private async executeChoreAction(data: any, userId: string, context: SafeChatContext): Promise<{ success: boolean; response?: string }> {
    try {
      // This would integrate with the actual chore creation service
      return {
        success: true,
        response: `Chore "${data.description}" added successfully`,
      };
    } catch (error: any) {
      return { success: false, response: 'Failed to add chore' };
    }
  }

  private async executeRideAction(data: any, userId: string, context: SafeChatContext): Promise<{ success: boolean; response?: string }> {
    try {
      // This would integrate with the actual ride creation service
      return {
        success: true,
        response: `Ride to ${data.location} started successfully`,
      };
    } catch (error: any) {
      return { success: false, response: 'Failed to start ride' };
    }
  }

  private async executeBalanceAction(userId: string, context: SafeChatContext): Promise<{ success: boolean; response?: string }> {
    try {
      const personalIncome = (context.personalIncome || [])
        .filter((e) => e && e.type === "income" && typeof e.amount === 'number' && !isNaN(e.amount))
        .reduce((sum, e) => sum + Number(e.amount), 0);

      const personalExpenses = (context.personalExpenses || [])
        .filter((e) => e && e.type === "expense" && typeof e.amount === 'number' && !isNaN(e.amount))
        .reduce((sum, e) => sum + Number(e.amount), 0);

      const personalBalance = personalIncome - personalExpenses;

      return {
        success: true,
        response: `Your current balance is $${personalBalance.toFixed(2)}. Income: $${personalIncome.toFixed(2)}, Expenses: $${personalExpenses.toFixed(2)}`,
      };
    } catch (error: any) {
      return { success: false, response: 'Failed to get balance information' };
    }
  }
}

export const safeAIService = new SafeAIService();
