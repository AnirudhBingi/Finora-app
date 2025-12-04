import { getFirestore } from '../lib/firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc, addDoc, updateDoc } from 'firebase/firestore';
import { getUserOnboardingState } from '../utils/onboardingState';

export interface SuggestionContext {
  userId: string;
  currentLocation?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
  dayOfWeek?: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  recentExpenses?: any[];
  recentSearches?: string[];
  userPreferences?: any;
  weather?: {
    condition: string;
    temperature: number;
  };
  calendarEvents?: any[];
  spendingPatterns?: any;
  budgetStatus?: any;
  goalProgress?: any;
}

export interface SmartSuggestion {
  id: string;
  type: 'expense' | 'budget' | 'goal' | 'reminder' | 'tip' | 'action' | 'category' | 'location' | 'person' | 'group';
  title: string;
  description: string;
  confidence: number;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category?: string;
  amount?: number;
  person?: string;
  group?: string;
  location?: string;
  action?: string;
  metadata?: any;
  expiresAt?: Date;
  createdAt: Date;
  userId: string;
}

export interface SuggestionResponse {
  success: boolean;
  suggestions: SmartSuggestion[];
  context: SuggestionContext;
  totalCount: number;
  error?: string;
}

export interface SuggestionFeedback {
  suggestionId: string;
  userId: string;
  action: 'accepted' | 'dismissed' | 'modified';
  feedback?: string;
  timestamp: Date;
}

class SmartSuggestionsService {
  private db = getFirestore();
  private suggestionCache: Map<string, SmartSuggestion[]> = new Map();
  private contextCache: Map<string, SuggestionContext> = new Map();
  private feedbackHistory: SuggestionFeedback[] = [];

  // Main method to get smart suggestions
  async getSmartSuggestions(
    userId: string,
    context: Partial<SuggestionContext> = {},
    options: {
      limit?: number;
      types?: string[];
      priority?: string[];
      includeExpired?: boolean;
    } = {}
  ): Promise<SuggestionResponse> {
    try {
      if (!userId) {
        return {
          success: false,
          suggestions: [],
          context: {} as SuggestionContext,
          totalCount: 0,
          error: 'User ID is required',
        };
      }

      // Build comprehensive context
      const fullContext = await this.buildSuggestionContext(userId, context);
      
      // Generate suggestions based on context
      const suggestions = await this.generateSuggestions(fullContext, options);
      
      // Filter and rank suggestions
      const filteredSuggestions = this.filterAndRankSuggestions(suggestions, options);
      
      // Cache suggestions
      this.suggestionCache.set(userId, filteredSuggestions);
      this.contextCache.set(userId, fullContext);

      return {
        success: true,
        suggestions: filteredSuggestions,
        context: fullContext,
        totalCount: filteredSuggestions.length,
      };
    } catch (error: any) {
      console.error('❌ Smart suggestions failed:', error);
      return {
        success: false,
        suggestions: [],
        context: {} as SuggestionContext,
        totalCount: 0,
        error: error.message || 'Failed to generate suggestions',
      };
    }
  }

  /**
   * Get onboarding-specific suggestions
   * Optimized for first-time users and early app usage
   */
  async getOnboardingSuggestions(userId: string): Promise<SmartSuggestion[]> {
    try {
      const suggestions: SmartSuggestion[] = [];
      
      // Get user data from Firestore
      const userDoc = await getDoc(doc(this.db, 'users', userId));
      if (!userDoc.exists()) {
        return [];
      }
      
      const userData = userDoc.data();
      const userCreatedAt = userData.createdAt?.toDate?.() || new Date();
      const daysSinceJoined = (Date.now() - userCreatedAt.getTime()) / (1000 * 60 * 60 * 24);
      
      // Only show onboarding suggestions for users < 30 days old
      if (daysSinceJoined > 30) {
        return [];
      }
      
      // Critical: Currency not set
      // First check onboarding state (most reliable - if user completed the action, don't show banner)
      let needsCurrency = true;
      
      try {
        const onboardingState = await getUserOnboardingState(userId);
        if (onboardingState.completedActions.includes('set-currency')) {
          // User has completed currency setup - don't show banner
          needsCurrency = false;
        } else {
          // Check if currency exists in user data (fallback check)
          // Currency can be stored in multiple places:
          // 1. userData.preferences.currency (from ProfileCompletionWizard)
          // 2. userData.preferredCurrency (legacy field)
          // 3. userData.settings?.primaryCurrency (from Settings screen)
          // 4. userData.currency (direct field)
          const hasCurrency = !!(
            userData.preferences?.currency ||
            userData.preferredCurrency ||
            userData.settings?.primaryCurrency ||
            userData.currency
          );
          
          // Only show banner if currency is missing AND action not completed
          needsCurrency = !hasCurrency;
        }
      } catch (error) {
        // If onboarding state check fails, fallback to currency field check
        console.warn('⚠️ Failed to check onboarding state, using currency field check:', error);
        const hasCurrency = !!(
          userData.preferences?.currency ||
          userData.preferredCurrency ||
          userData.settings?.primaryCurrency ||
          userData.currency
        );
        needsCurrency = !hasCurrency;
      }
      
      if (needsCurrency) {
        suggestions.push({
          id: 'onboarding-set-currency',
          type: 'action',
          title: 'Set Your Currency',
          description: 'Choose your primary currency to start tracking expenses accurately',
          priority: 'urgent',
          action: 'Set Currency',
          metadata: { screen: 'Settings' },
          createdAt: new Date(),
          userId,
          confidence: 1.0,
        });
      }
      
      // High: No friends added (check both friendships collection and onboarding state)
      let hasFriends = false;
      try {
        // Check onboarding state first (more reliable)
        const onboardingState = await getUserOnboardingState(userId);
        hasFriends = onboardingState.completedActions.includes('add-friend');
      } catch (error) {
        // Fallback to checking friendships collection
        try {
          const friendsQuery = query(
            collection(this.db, 'friendships'),
            where('users', 'array-contains', userId),
            limit(1)
          );
          const friendsSnapshot = await getDocs(friendsQuery);
          hasFriends = !friendsSnapshot.empty;
        } catch (e) {
          console.warn('⚠️ Failed to check friendships:', e);
        }
      }
      
      if (!hasFriends && daysSinceJoined < 7) {
        suggestions.push({
          id: 'onboarding-add-friend',
          type: 'action',
          title: 'Add Your First Friend',
          description: 'Connect with friends to start splitting expenses together',
          priority: 'high',
          action: 'Add Friend',
          metadata: { screen: 'AddFriend' },
          createdAt: new Date(),
          userId,
          confidence: 0.9,
        });
      }
      
      // High: No expenses created (check createdBy or userId field)
      const expensesQueryByUser = query(
        collection(this.db, 'expenses'),
        where('createdBy', '==', userId),
        limit(1)
      );
      const expensesQueryByUserId = query(
        collection(this.db, 'expenses'),
        where('userId', '==', userId),
        limit(1)
      );
      
      const [expensesSnapshotByUser, expensesSnapshotByUserId] = await Promise.all([
        getDocs(expensesQueryByUser).catch(() => ({ empty: true })),
        getDocs(expensesQueryByUserId).catch(() => ({ empty: true })),
      ]);
      
      const hasExpenses = !expensesSnapshotByUser.empty || !expensesSnapshotByUserId.empty;
      
      if (!hasExpenses && daysSinceJoined < 7) {
        suggestions.push({
          id: 'onboarding-create-expense',
          type: 'action',
          title: 'Create Your First Expense',
          description: 'Track your spending and see how easy expense management can be',
          priority: 'high',
          action: 'Create Expense',
          metadata: { screen: 'BillchopCreate' },
          createdAt: new Date(),
          userId,
          confidence: 0.85,
        });
      }
      
      // Medium: Profile incomplete (check using profile completion utility)
      let isProfileComplete = false;
      try {
        const { isProfileComplete: checkProfile } = await import('../utils/profileCompletion');
        isProfileComplete = checkProfile(userData as any);
      } catch (error) {
        // Fallback to simple check
        isProfileComplete = !!(userData.bio && userData.location);
      }
      
      // Also check onboarding state to avoid showing if already completed
      try {
        const onboardingState = await getUserOnboardingState(userId);
        if (onboardingState.completedActions.includes('complete-profile')) {
          isProfileComplete = true;
        }
      } catch (error) {
        // Ignore error, use profile check result
      }
      
      if (!isProfileComplete && daysSinceJoined < 7) {
        suggestions.push({
          id: 'onboarding-complete-profile',
          type: 'action',
          title: 'Complete Your Space',
          description: 'Add bio and location to help friends find and connect with you',
          priority: 'medium',
          action: 'Edit My Space',
          metadata: { screen: 'MySpace' },
          createdAt: new Date(),
          userId,
          confidence: 0.7,
        });
      }
      
      // Low: User guide not visited (check onboarding state for completed actions)
      try {
        const onboardingState = await getUserOnboardingState(userId);
        const hasViewedGuide = onboardingState.completedActions.includes('view-guide');
        
        if (!hasViewedGuide && daysSinceJoined < 14) {
          suggestions.push({
            id: 'onboarding-user-guide',
            type: 'tip',
            title: 'Explore the User Guide',
            description: 'Learn all features step by step with our interactive guide',
            priority: 'low',
            action: 'View Guide',
            metadata: { screen: 'UserGuide' },
            createdAt: new Date(),
            userId,
            confidence: 0.6,
          });
        }
      } catch (error) {
        // Fallback: check old userGuideState field if onboarding state check fails
        if (!userData.userGuideState?.isFirstTimeUser && daysSinceJoined < 14) {
          suggestions.push({
            id: 'onboarding-user-guide',
            type: 'tip',
            title: 'Explore the User Guide',
            description: 'Learn all features step by step with our interactive guide',
            priority: 'low',
            action: 'View Guide',
            metadata: { screen: 'UserGuide' },
            createdAt: new Date(),
            userId,
            confidence: 0.6,
          });
        }
      }
      
      // Sort by priority and confidence
      return suggestions.sort((a, b) => {
        const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return b.confidence - a.confidence;
      });
    } catch (error) {
      console.error('❌ Failed to get onboarding suggestions:', error);
      return [];
    }
  }

  // Get contextual expense suggestions
  async getExpenseSuggestions(
    userId: string,
    context: Partial<SuggestionContext> = {}
  ): Promise<SmartSuggestion[]> {
    try {
      const fullContext = await this.buildSuggestionContext(userId, context);
      const suggestions: SmartSuggestion[] = [];

      // Location-based suggestions
      if (fullContext.currentLocation) {
        const locationSuggestions = await this.generateLocationBasedSuggestions(fullContext);
        suggestions.push(...locationSuggestions);
      }

      // Time-based suggestions
      if (fullContext.timeOfDay) {
        const timeSuggestions = await this.generateTimeBasedSuggestions(fullContext);
        suggestions.push(...timeSuggestions);
      }

      // Pattern-based suggestions
      if (fullContext.spendingPatterns) {
        const patternSuggestions = await this.generatePatternBasedSuggestions(fullContext);
        suggestions.push(...patternSuggestions);
      }

      // Weather-based suggestions
      if (fullContext.weather) {
        const weatherSuggestions = await this.generateWeatherBasedSuggestions(fullContext);
        suggestions.push(...weatherSuggestions);
      }

      return suggestions;
    } catch (error: any) {
      console.error('❌ Expense suggestions failed:', error);
      return [];
    }
  }

  // Get budget and goal suggestions
  async getBudgetGoalSuggestions(
    userId: string,
    context: Partial<SuggestionContext> = {}
  ): Promise<SmartSuggestion[]> {
    try {
      const fullContext = await this.buildSuggestionContext(userId, context);
      const suggestions: SmartSuggestion[] = [];

      // Budget status suggestions
      if (fullContext.budgetStatus) {
        const budgetSuggestions = await this.generateBudgetSuggestions(fullContext);
        suggestions.push(...budgetSuggestions);
      }

      // Goal progress suggestions
      if (fullContext.goalProgress) {
        const goalSuggestions = await this.generateGoalSuggestions(fullContext);
        suggestions.push(...goalSuggestions);
      }

      return suggestions;
    } catch (error: any) {
      console.error('❌ Budget goal suggestions failed:', error);
      return [];
    }
  }

  // Get smart reminders
  async getSmartReminders(
    userId: string,
    context: Partial<SuggestionContext> = {}
  ): Promise<SmartSuggestion[]> {
    try {
      const fullContext = await this.buildSuggestionContext(userId, context);
      const suggestions: SmartSuggestion[] = [];

      // Recurring expense reminders
      const recurringReminders = await this.generateRecurringReminders(fullContext);
      suggestions.push(...recurringReminders);

      // Bill payment reminders
      const reminderSuggestions = await this.generateReminderSuggestions(fullContext);
      suggestions.push(...reminderSuggestions);

      // Goal milestone reminders
      const milestoneReminders = await this.generateMilestoneReminders(fullContext);
      suggestions.push(...milestoneReminders);

      return suggestions;
    } catch (error: any) {
      console.error('❌ Smart reminders failed:', error);
      return [];
    }
  }

  // Get personalized tips
  async getPersonalizedTips(
    userId: string,
    context: Partial<SuggestionContext> = {}
  ): Promise<SmartSuggestion[]> {
    try {
      const fullContext = await this.buildSuggestionContext(userId, context);
      const suggestions: SmartSuggestion[] = [];

      // Spending optimization tips
      const spendingTips = await this.generateSpendingOptimizationTips(fullContext);
      suggestions.push(...spendingTips);

      // Budget improvement tips
      const budgetTips = await this.generateBudgetImprovementTips(fullContext);
      suggestions.push(...budgetTips);

      // Goal achievement tips
      const goalTips = await this.generateGoalAchievementTips(fullContext);
      suggestions.push(...goalTips);

      return suggestions;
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
      if (!suggestionId || !userId) {
        return false;
      }

      const feedbackEntry: SuggestionFeedback = {
        suggestionId,
        userId,
        action,
        feedback,
        timestamp: new Date(),
      };

      this.feedbackHistory.push(feedbackEntry);

      // Update suggestion learning based on feedback
      await this.updateSuggestionLearning(suggestionId, action, feedback);

      return true;
    } catch (error: any) {
      console.error('❌ Suggestion feedback failed:', error);
      return false;
    }
  }

  // Get suggestion analytics
  async getSuggestionAnalytics(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      const userFeedback = this.feedbackHistory.filter(f => f.userId === userId);
      
      const analytics = {
        totalSuggestions: userFeedback.length,
        acceptanceRate: this.calculateAcceptanceRate(userFeedback),
        mostAcceptedTypes: this.getMostAcceptedTypes(userFeedback),
        mostDismissedTypes: this.getMostDismissedTypes(userFeedback),
        averageConfidence: this.calculateAverageConfidence(userFeedback),
        improvementAreas: this.identifyImprovementAreas(userFeedback),
      };

      return analytics;
    } catch (error: any) {
      console.error('❌ Suggestion analytics failed:', error);
      return null;
    }
  }

  // Clear suggestion cache
  async clearSuggestionCache(userId: string): Promise<void> {
    try {
      this.suggestionCache.delete(userId);
      this.contextCache.delete(userId);
    } catch (error: any) {
      console.error('❌ Failed to clear suggestion cache:', error);
    }
  }

  // Private helper methods
  private async buildSuggestionContext(userId: string, context: Partial<SuggestionContext>): Promise<SuggestionContext> {
    try {
      // Start with provided context
      let fullContext: SuggestionContext = {
        userId,
        ...context,
      } as SuggestionContext;

      // Add current time information
      const now = new Date();
      fullContext.timeOfDay = this.getTimeOfDay(now);
      fullContext.dayOfWeek = this.getDayOfWeek(now);

      // Add recent expenses if not provided
      if (!fullContext.recentExpenses) {
        fullContext.recentExpenses = await this.getRecentExpenses(userId);
      }

      // Add recent searches if not provided
      if (!fullContext.recentSearches) {
        fullContext.recentSearches = await this.getRecentSearches(userId);
      }

      // Add spending patterns if not provided
      if (!fullContext.spendingPatterns) {
        fullContext.spendingPatterns = await this.getSpendingPatterns(userId);
      }

      // Add budget status if not provided
      if (!fullContext.budgetStatus) {
        fullContext.budgetStatus = await this.getBudgetStatus(userId);
      }

      // Add goal progress if not provided
      if (!fullContext.goalProgress) {
        fullContext.goalProgress = await this.getGoalProgress(userId);
      }

      return fullContext;
    } catch (error: any) {
      console.error('❌ Failed to build suggestion context:', error);
      return {
        userId,
        ...context,
      } as SuggestionContext;
    }
  }

  private async generateSuggestions(context: SuggestionContext, options: any): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    // Generate different types of suggestions
    const expenseSuggestions = await this.getExpenseSuggestions(context.userId, context);
    const budgetSuggestions = await this.getBudgetGoalSuggestions(context.userId, context);
    const reminderSuggestions = await this.getSmartReminders(context.userId, context);
    const tipSuggestions = await this.getPersonalizedTips(context.userId, context);

    suggestions.push(...expenseSuggestions, ...budgetSuggestions, ...reminderSuggestions, ...tipSuggestions);

    return suggestions;
  }

  private filterAndRankSuggestions(suggestions: SmartSuggestion[], options: any): SmartSuggestion[] {
    let filtered = suggestions;

    // Filter by type
    if (options.types && options.types.length > 0) {
      filtered = filtered.filter(s => options.types.includes(s.type));
    }

    // Filter by priority
    if (options.priority && options.priority.length > 0) {
      filtered = filtered.filter(s => options.priority.includes(s.priority));
    }

    // Filter expired suggestions
    if (!options.includeExpired) {
      const now = new Date();
      filtered = filtered.filter(s => !s.expiresAt || s.expiresAt > now);
    }

    // Sort by confidence and priority
    filtered.sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return b.confidence - a.confidence;
    });

    // Apply limit
    if (options.limit) {
      filtered = filtered.slice(0, options.limit);
    }

    return filtered;
  }

  private async generateLocationBasedSuggestions(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    if (!context.currentLocation) return suggestions;

    // Mock location-based suggestions
    suggestions.push({
      id: `location-${Date.now()}`,
      type: 'expense',
      title: 'Nearby Restaurant',
      description: 'You\'re near a popular restaurant. Add an expense?',
      confidence: 0.8,
      priority: 'medium',
      category: 'food',
      location: context.currentLocation.address || 'Current Location',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async generateTimeBasedSuggestions(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    if (!context.timeOfDay) return suggestions;

    // Time-based suggestions
    switch (context.timeOfDay) {
      case 'morning':
        suggestions.push({
          id: `morning-${Date.now()}`,
          type: 'expense',
          title: 'Coffee Break',
          description: 'Time for your morning coffee?',
          confidence: 0.7,
          priority: 'low',
          category: 'food',
          createdAt: new Date(),
          userId: context.userId,
        });
        break;
      case 'afternoon': // 'lunch' mapped to 'afternoon'
        suggestions.push({
          id: `lunch-${Date.now()}`,
          type: 'expense',
          title: 'Lunch Time',
          description: 'Don\'t forget to log your lunch expense',
          confidence: 0.9,
          priority: 'high',
          category: 'food',
          createdAt: new Date(),
          userId: context.userId,
        });
        break;
      case 'evening':
        suggestions.push({
          id: `evening-${Date.now()}`,
          type: 'expense',
          title: 'Dinner',
          description: 'Time for dinner?',
          confidence: 0.8,
          priority: 'medium',
          category: 'food',
          createdAt: new Date(),
          userId: context.userId,
        });
        break;
    }

    return suggestions;
  }

  private async generatePatternBasedSuggestions(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    if (!context.spendingPatterns) return suggestions;

    // Pattern-based suggestions
    suggestions.push({
      id: `pattern-${Date.now()}`,
      type: 'tip',
      title: 'Spending Pattern Detected',
      description: 'You usually spend more on weekends. Consider setting a weekend budget.',
      confidence: 0.6,
      priority: 'medium',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async generateWeatherBasedSuggestions(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    if (!context.weather) return suggestions;

    // Weather-based suggestions
    if (context.weather.condition === 'rain') {
      suggestions.push({
        id: `weather-${Date.now()}`,
        type: 'expense',
        title: 'Uber/Taxi',
        description: 'It\'s raining. Consider taking a ride?',
        confidence: 0.7,
        priority: 'medium',
        category: 'transportation',
        createdAt: new Date(),
        userId: context.userId,
      });
    }

    return suggestions;
  }

  private async generateBudgetSuggestions(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    if (!context.budgetStatus) return suggestions;

    // Budget-based suggestions
    suggestions.push({
      id: `budget-${Date.now()}`,
      type: 'budget',
      title: 'Budget Alert',
      description: 'You\'re approaching your monthly budget limit',
      confidence: 0.9,
      priority: 'high',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async generateGoalSuggestions(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    if (!context.goalProgress) return suggestions;

    // Goal-based suggestions
    suggestions.push({
      id: `goal-${Date.now()}`,
      type: 'goal',
      title: 'Goal Progress',
      description: 'You\'re 80% towards your savings goal!',
      confidence: 0.8,
      priority: 'medium',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async generateRecurringReminders(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    // Recurring expense reminders
    suggestions.push({
      id: `recurring-${Date.now()}`,
      type: 'reminder',
      title: 'Monthly Subscription',
      description: 'Don\'t forget to log your Netflix subscription',
      confidence: 0.9,
      priority: 'medium',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async generateReminderSuggestions(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    try {
      if (!context.userId) {
        return suggestions;
      }

      const reminderServiceModule = await import('./reminderService');
      const reminderService = reminderServiceModule.default;
      const reminderLists = await Promise.all([
        reminderService.getUserReminders(context.userId, 'local'),
        reminderService.getUserReminders(context.userId, 'home'),
      ]);

      const reminders = reminderLists.flat();
      const now = new Date();

      reminders.forEach((reminder) => {
        const dueDate = reminder.nextDueDate || reminder.dueDate;
        const diffDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        if (!reminder.isActive) {
          return;
        }

        if (diffDays < 0) {
          suggestions.push({
            id: `reminder-overdue-${reminder.id}`,
            type: 'reminder',
            title: `${reminder.title} overdue`,
            description: `${reminder.title} was due ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'} ago.`,
            confidence: 0.95,
            priority: 'urgent',
            createdAt: new Date(),
            userId: context.userId,
            amount: reminder.amount,
            metadata: { reminderId: reminder.id, dueDate },
          });
        } else if (diffDays <= 3) {
          suggestions.push({
            id: `reminder-upcoming-${reminder.id}`,
            type: 'reminder',
            title: `${reminder.title} due soon`,
            description: `${reminder.title} is due in ${diffDays} day${diffDays === 1 ? '' : 's'}.`,
            confidence: 0.9,
            priority: diffDays <= 1 ? 'high' : 'medium',
            createdAt: new Date(),
            userId: context.userId,
            amount: reminder.amount,
            metadata: { reminderId: reminder.id, dueDate },
          });
        }
      });
    } catch (error) {
      console.error('Failed to generate reminder suggestions:', error);
    }

    return suggestions;
  }

  private async generateMilestoneReminders(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    // Goal milestone reminders
    suggestions.push({
      id: `milestone-${Date.now()}`,
      type: 'reminder',
      title: 'Goal Milestone',
      description: 'You\'ve reached a savings milestone!',
      confidence: 0.8,
      priority: 'high',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async generateSpendingOptimizationTips(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    // Spending optimization tips
    suggestions.push({
      id: `spending-tip-${Date.now()}`,
      type: 'tip',
      title: 'Spending Tip',
      description: 'Consider cooking at home to save money on food expenses',
      confidence: 0.6,
      priority: 'low',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async generateBudgetImprovementTips(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    // Budget improvement tips
    suggestions.push({
      id: `budget-tip-${Date.now()}`,
      type: 'tip',
      title: 'Budget Tip',
      description: 'Try the 50/30/20 rule for better budget allocation',
      confidence: 0.7,
      priority: 'medium',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async generateGoalAchievementTips(context: SuggestionContext): Promise<SmartSuggestion[]> {
    const suggestions: SmartSuggestion[] = [];

    // Goal achievement tips
    suggestions.push({
      id: `goal-tip-${Date.now()}`,
      type: 'tip',
      title: 'Goal Tip',
      description: 'Set smaller milestones to achieve your big goals faster',
      confidence: 0.8,
      priority: 'medium',
      createdAt: new Date(),
      userId: context.userId,
    });

    return suggestions;
  }

  private async updateSuggestionLearning(suggestionId: string, action: string, feedback?: string): Promise<void> {
    try {
      // Update learning algorithms based on feedback
      // This would integrate with machine learning models
      console.log(`Learning from feedback: ${suggestionId} - ${action}`);
    } catch (error: any) {
      console.error('❌ Failed to update suggestion learning:', error);
    }
  }

  private getTimeOfDay(date: Date): 'morning' | 'afternoon' | 'evening' | 'night' {
    const hour = date.getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  }

  private getDayOfWeek(date: Date): 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday' {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[date.getDay()] as any;
  }

  private async getRecentExpenses(userId: string): Promise<any[]> {
    // Mock implementation - would fetch from Firestore
    return [];
  }

  private async getRecentSearches(userId: string): Promise<string[]> {
    // Mock implementation - would fetch from search history
    return [];
  }

  private async getSpendingPatterns(userId: string): Promise<any> {
    // Mock implementation - would analyze spending patterns
    return {};
  }

  private async getBudgetStatus(userId: string): Promise<any> {
    // Mock implementation - would fetch budget status
    return {};
  }

  private async getGoalProgress(userId: string): Promise<any> {
    // Mock implementation - would fetch goal progress
    return {};
  }

  private calculateAcceptanceRate(feedback: SuggestionFeedback[]): number {
    const accepted = feedback.filter(f => f.action === 'accepted').length;
    return feedback.length > 0 ? accepted / feedback.length : 0;
  }

  private getMostAcceptedTypes(feedback: SuggestionFeedback[]): string[] {
    // Mock implementation - would analyze accepted suggestion types
    return ['expense', 'budget', 'tip'];
  }

  private getMostDismissedTypes(feedback: SuggestionFeedback[]): string[] {
    // Mock implementation - would analyze dismissed suggestion types
    return ['reminder', 'action'];
  }

  private calculateAverageConfidence(feedback: SuggestionFeedback[]): number {
    // Mock implementation - would calculate average confidence
    return 0.7;
  }

  private identifyImprovementAreas(feedback: SuggestionFeedback[]): string[] {
    // Mock implementation - would identify improvement areas
    return ['timing', 'relevance', 'accuracy'];
  }
}

export const smartSuggestionsService = new SmartSuggestionsService();
