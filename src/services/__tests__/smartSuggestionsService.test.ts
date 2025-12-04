import { smartSuggestionsService } from '../smartSuggestionsService';

describe('Smart Suggestions Service', () => {
  const mockUserId = 'test-user-123';
  const mockContext = {
    userId: mockUserId,
    currentLocation: {
      latitude: 40.7128,
      longitude: -74.0060,
      address: 'New York, NY',
    },
    timeOfDay: 'afternoon' as const,
    dayOfWeek: 'monday' as const,
    recentExpenses: [],
    recentSearches: [],
    userPreferences: {},
    weather: {
      condition: 'sunny',
      temperature: 72,
    },
    calendarEvents: [],
    spendingPatterns: {},
    budgetStatus: {},
    goalProgress: {},
  };

  beforeEach(() => {
    // Clear any existing data
    jest.clearAllMocks();
  });

  describe('getSmartSuggestions', () => {
    it('should get smart suggestions with context', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, mockContext);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.suggestions)).toBe(true);
      expect(typeof result.totalCount).toBe('number');
      expect(result.context).toBeDefined();
      expect(result.context.userId).toBe(mockUserId);
    });

    it('should get smart suggestions with options', async () => {
      const options = {
        limit: 5,
        types: ['expense', 'tip'],
        priority: ['high', 'medium'],
        includeExpired: false,
      };

      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, mockContext, options);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.suggestions)).toBe(true);
      expect(result.suggestions.length).toBeLessThanOrEqual(5);
    });

    it('should handle invalid user ID', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions('', mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID is required');
    });

    it('should build comprehensive context', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, {});

      expect(result.success).toBe(true);
      expect(result.context).toBeDefined();
      expect(result.context.userId).toBe(mockUserId);
      expect(result.context.timeOfDay).toBeDefined();
      expect(result.context.dayOfWeek).toBeDefined();
    });
  });

  describe('getExpenseSuggestions', () => {
    it('should get expense suggestions', async () => {
      const suggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, mockContext);

      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should get location-based suggestions', async () => {
      const suggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, {
        currentLocation: mockContext.currentLocation,
      });

      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should get time-based suggestions', async () => {
      const suggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, {
        timeOfDay: 'morning',
      });

      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should get weather-based suggestions', async () => {
      const suggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, {
        weather: { condition: 'rain', temperature: 65 },
      });

      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should handle empty context', async () => {
      const suggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, {});

      expect(Array.isArray(suggestions)).toBe(true);
    });
  });

  describe('getBudgetGoalSuggestions', () => {
    it('should get budget goal suggestions', async () => {
      const suggestions = await smartSuggestionsService.getBudgetGoalSuggestions(mockUserId, mockContext);

      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should get budget suggestions', async () => {
      const suggestions = await smartSuggestionsService.getBudgetGoalSuggestions(mockUserId, {
        budgetStatus: { remaining: 100, limit: 1000 },
      });

      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should get goal suggestions', async () => {
      const suggestions = await smartSuggestionsService.getBudgetGoalSuggestions(mockUserId, {
        goalProgress: { progress: 80, target: 100 },
      });

      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should handle empty context', async () => {
      const suggestions = await smartSuggestionsService.getBudgetGoalSuggestions(mockUserId, {});

      expect(Array.isArray(suggestions)).toBe(true);
    });
  });

  describe('getSmartReminders', () => {
    it('should get smart reminders', async () => {
      const reminders = await smartSuggestionsService.getSmartReminders(mockUserId, mockContext);

      expect(Array.isArray(reminders)).toBe(true);
    });

    it('should get recurring reminders', async () => {
      const reminders = await smartSuggestionsService.getSmartReminders(mockUserId, {
        recentExpenses: [
          { type: 'subscription', amount: 15, description: 'Netflix' },
        ],
      });

      expect(Array.isArray(reminders)).toBe(true);
    });

    it('should get bill reminders', async () => {
      const reminders = await smartSuggestionsService.getSmartReminders(mockUserId, {
        calendarEvents: [
          { title: 'Electricity Bill Due', date: new Date() },
        ],
      });

      expect(Array.isArray(reminders)).toBe(true);
    });

    it('should get milestone reminders', async () => {
      const reminders = await smartSuggestionsService.getSmartReminders(mockUserId, {
        goalProgress: { progress: 100, target: 100 },
      });

      expect(Array.isArray(reminders)).toBe(true);
    });

    it('should handle empty context', async () => {
      const reminders = await smartSuggestionsService.getSmartReminders(mockUserId, {});

      expect(Array.isArray(reminders)).toBe(true);
    });
  });

  describe('getPersonalizedTips', () => {
    it('should get personalized tips', async () => {
      const tips = await smartSuggestionsService.getPersonalizedTips(mockUserId, mockContext);

      expect(Array.isArray(tips)).toBe(true);
    });

    it('should get spending optimization tips', async () => {
      const tips = await smartSuggestionsService.getPersonalizedTips(mockUserId, {
        spendingPatterns: { highSpending: true },
      });

      expect(Array.isArray(tips)).toBe(true);
    });

    it('should get budget improvement tips', async () => {
      const tips = await smartSuggestionsService.getPersonalizedTips(mockUserId, {
        budgetStatus: { overspent: true },
      });

      expect(Array.isArray(tips)).toBe(true);
    });

    it('should get goal achievement tips', async () => {
      const tips = await smartSuggestionsService.getPersonalizedTips(mockUserId, {
        goalProgress: { slowProgress: true },
      });

      expect(Array.isArray(tips)).toBe(true);
    });

    it('should handle empty context', async () => {
      const tips = await smartSuggestionsService.getPersonalizedTips(mockUserId, {});

      expect(Array.isArray(tips)).toBe(true);
    });
  });

  describe('provideSuggestionFeedback', () => {
    it('should provide feedback on suggestions', async () => {
      const result = await smartSuggestionsService.provideSuggestionFeedback(
        'suggestion-123',
        mockUserId,
        'accepted',
        'Great suggestion!'
      );

      expect(result).toBe(true);
    });

    it('should provide feedback without message', async () => {
      const result = await smartSuggestionsService.provideSuggestionFeedback(
        'suggestion-123',
        mockUserId,
        'dismissed'
      );

      expect(result).toBe(true);
    });

    it('should handle invalid suggestion ID', async () => {
      const result = await smartSuggestionsService.provideSuggestionFeedback(
        '',
        mockUserId,
        'accepted'
      );

      expect(result).toBe(false);
    });

    it('should handle invalid user ID', async () => {
      const result = await smartSuggestionsService.provideSuggestionFeedback(
        'suggestion-123',
        '',
        'accepted'
      );

      expect(result).toBe(false);
    });

    it('should handle all feedback actions', async () => {
      const actions = ['accepted', 'dismissed', 'modified'] as const;
      
      for (const action of actions) {
        const result = await smartSuggestionsService.provideSuggestionFeedback(
          `suggestion-${action}`,
          mockUserId,
          action
        );
        expect(result).toBe(true);
      }
    });
  });

  describe('getSuggestionAnalytics', () => {
    it('should get suggestion analytics', async () => {
      const analytics = await smartSuggestionsService.getSuggestionAnalytics(mockUserId);

      expect(analytics).toBeDefined();
      expect(typeof analytics.totalSuggestions).toBe('number');
      expect(typeof analytics.acceptanceRate).toBe('number');
      expect(Array.isArray(analytics.mostAcceptedTypes)).toBe(true);
      expect(Array.isArray(analytics.mostDismissedTypes)).toBe(true);
      expect(typeof analytics.averageConfidence).toBe('number');
      expect(Array.isArray(analytics.improvementAreas)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const analytics = await smartSuggestionsService.getSuggestionAnalytics('');

      expect(analytics).toBeNull();
    });
  });

  describe('clearSuggestionCache', () => {
    it('should clear suggestion cache', async () => {
      await expect(smartSuggestionsService.clearSuggestionCache(mockUserId)).resolves.not.toThrow();
    });

    it('should handle invalid user ID', async () => {
      await expect(smartSuggestionsService.clearSuggestionCache('')).resolves.not.toThrow();
    });
  });

  describe('suggestion generation', () => {
    it('should generate location-based suggestions', async () => {
      const suggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, {
        currentLocation: {
          latitude: 40.7128,
          longitude: -74.0060,
          address: 'Restaurant District',
        },
      });

      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should generate time-based suggestions', async () => {
      const timeSuggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, {
        timeOfDay: 'morning',
      });

      expect(Array.isArray(timeSuggestions)).toBe(true);
    });

    it('should generate pattern-based suggestions', async () => {
      const patternSuggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, {
        spendingPatterns: {
          weekendSpending: 'high',
          weekdaySpending: 'low',
        },
      });

      expect(Array.isArray(patternSuggestions)).toBe(true);
    });

    it('should generate weather-based suggestions', async () => {
      const weatherSuggestions = await smartSuggestionsService.getExpenseSuggestions(mockUserId, {
        weather: {
          condition: 'rain',
          temperature: 50,
        },
      });

      expect(Array.isArray(weatherSuggestions)).toBe(true);
    });
  });

  describe('suggestion filtering and ranking', () => {
    it('should filter suggestions by type', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, mockContext, {
        types: ['expense', 'tip'],
      });

      expect(result.success).toBe(true);
      if (result.suggestions.length > 0) {
        result.suggestions.forEach(suggestion => {
          expect(['expense', 'tip']).toContain(suggestion.type);
        });
      }
    });

    it('should filter suggestions by priority', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, mockContext, {
        priority: ['high', 'urgent'],
      });

      expect(result.success).toBe(true);
      if (result.suggestions.length > 0) {
        result.suggestions.forEach(suggestion => {
          expect(['high', 'urgent']).toContain(suggestion.priority);
        });
      }
    });

    it('should limit suggestions', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, mockContext, {
        limit: 3,
      });

      expect(result.success).toBe(true);
      expect(result.suggestions.length).toBeLessThanOrEqual(3);
    });

    it('should exclude expired suggestions', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, mockContext, {
        includeExpired: false,
      });

      expect(result.success).toBe(true);
      if (result.suggestions.length > 0) {
        result.suggestions.forEach(suggestion => {
          if (suggestion.expiresAt) {
            expect(suggestion.expiresAt).toBeInstanceOf(Date);
            expect(suggestion.expiresAt.getTime()).toBeGreaterThan(Date.now());
          }
        });
      }
    });
  });

  describe('context building', () => {
    it('should build context with time information', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, {});

      expect(result.success).toBe(true);
      expect(result.context.timeOfDay).toBeDefined();
      expect(['morning', 'afternoon', 'evening', 'night']).toContain(result.context.timeOfDay);
      expect(result.context.dayOfWeek).toBeDefined();
      expect(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']).toContain(result.context.dayOfWeek);
    });

    it('should preserve provided context', async () => {
      const customContext = {
        currentLocation: mockContext.currentLocation,
        weather: mockContext.weather,
      };

      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, customContext);

      expect(result.success).toBe(true);
      expect(result.context.currentLocation).toEqual(customContext.currentLocation);
      expect(result.context.weather).toEqual(customContext.weather);
    });

    it('should add default values for missing context', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, {});

      expect(result.success).toBe(true);
      expect(Array.isArray(result.context.recentExpenses)).toBe(true);
      expect(Array.isArray(result.context.recentSearches)).toBe(true);
      expect(typeof result.context.spendingPatterns).toBe('object');
      expect(typeof result.context.budgetStatus).toBe('object');
      expect(typeof result.context.goalProgress).toBe('object');
    });
  });

  describe('suggestion properties', () => {
    it('should generate suggestions with required properties', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, mockContext);

      expect(result.success).toBe(true);
      if (result.suggestions.length > 0) {
        result.suggestions.forEach(suggestion => {
          expect(suggestion.id).toBeDefined();
          expect(suggestion.type).toBeDefined();
          expect(suggestion.title).toBeDefined();
          expect(suggestion.description).toBeDefined();
          expect(typeof suggestion.confidence).toBe('number');
          expect(suggestion.confidence).toBeGreaterThanOrEqual(0);
          expect(suggestion.confidence).toBeLessThanOrEqual(1);
          expect(['low', 'medium', 'high', 'urgent']).toContain(suggestion.priority);
          expect(suggestion.createdAt).toBeInstanceOf(Date);
          expect(suggestion.userId).toBe(mockUserId);
        });
      }
    });

    it('should generate suggestions with optional properties', async () => {
      const result = await smartSuggestionsService.getSmartSuggestions(mockUserId, mockContext);

      expect(result.success).toBe(true);
      if (result.suggestions.length > 0) {
        result.suggestions.forEach(suggestion => {
          if (suggestion.category) {
            expect(typeof suggestion.category).toBe('string');
          }
          if (suggestion.amount) {
            expect(typeof suggestion.amount).toBe('number');
          }
          if (suggestion.person) {
            expect(typeof suggestion.person).toBe('string');
          }
          if (suggestion.group) {
            expect(typeof suggestion.group).toBe('string');
          }
          if (suggestion.location) {
            expect(typeof suggestion.location).toBe('string');
          }
          if (suggestion.action) {
            expect(typeof suggestion.action).toBe('string');
          }
          if (suggestion.metadata) {
            expect(typeof suggestion.metadata).toBe('object');
          }
          if (suggestion.expiresAt) {
            expect(suggestion.expiresAt).toBeInstanceOf(Date);
          }
        });
      }
    });
  });
});
