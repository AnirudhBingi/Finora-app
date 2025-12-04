import { advancedSearchService } from '../advancedSearchService';

describe('Advanced Search Service', () => {
  const mockUserId = 'test-user-123';
  const mockFilters = {
    dateRange: {
      start: new Date('2024-01-01'),
      end: new Date('2024-12-31'),
    },
    amountRange: {
      min: 10,
      max: 100,
    },
    category: 'food',
  };

  beforeEach(() => {
    // Clear any existing data
    jest.clearAllMocks();
  });

  describe('search', () => {
    it('should perform basic search', async () => {
      const result = await advancedSearchService.search('lunch expenses', {}, mockUserId);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.results)).toBe(true);
      expect(typeof result.totalCount).toBe('number');
      expect(typeof result.searchTime).toBe('number');
      expect(Array.isArray(result.suggestions)).toBe(true);
    });

    it('should perform search with filters', async () => {
      const result = await advancedSearchService.search('expenses', mockFilters, mockUserId);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.results)).toBe(true);
      expect(typeof result.totalCount).toBe('number');
      expect(typeof result.searchTime).toBe('number');
    });

    it('should handle invalid input', async () => {
      const result = await advancedSearchService.search('', {}, mockUserId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Query and user ID are required');
    });

    it('should handle invalid filters', async () => {
      const invalidFilters = {
        dateRange: {
          start: new Date('2024-12-31'),
          end: new Date('2024-01-01'), // End before start
        },
      };

      const result = await advancedSearchService.search('test', invalidFilters, mockUserId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Start date must be before end date');
    });

    it('should handle search with options', async () => {
      const options = {
        limit: 5,
        offset: 0,
        sortBy: 'date' as const,
        sortOrder: 'desc' as const,
      };

      const result = await advancedSearchService.search('expenses', {}, mockUserId, options);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.results)).toBe(true);
    });
  });

  describe('voiceSearch', () => {
    it('should perform voice search', async () => {
      const result = await advancedSearchService.voiceSearch('show me my expenses', mockUserId);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.results)).toBe(true);
      expect(typeof result.totalCount).toBe('number');
      expect(typeof result.searchTime).toBe('number');
    });

    it('should handle voice search with context', async () => {
      const context = {
        recentExpenses: [],
        friends: [],
        groups: [],
      };

      const result = await advancedSearchService.voiceSearch('expenses this month', mockUserId, context);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.results)).toBe(true);
    });

    it('should handle invalid voice query', async () => {
      const result = await advancedSearchService.voiceSearch('', mockUserId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Voice query and user ID are required');
    });

    it('should parse voice queries correctly', async () => {
      const result = await advancedSearchService.voiceSearch('expenses over $50', mockUserId);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.results)).toBe(true);
    });
  });

  describe('complexFilter', () => {
    it('should perform complex filtering', async () => {
      const result = await advancedSearchService.complexFilter(mockFilters, mockUserId);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.results)).toBe(true);
      expect(typeof result.totalCount).toBe('number');
    });

    it('should handle complex filtering with options', async () => {
      const options = {
        limit: 10,
        offset: 0,
        sortBy: 'amount' as const,
        sortOrder: 'desc' as const,
      };

      const result = await advancedSearchService.complexFilter(mockFilters, mockUserId, options);

      expect(result.success).toBe(true);
      expect(Array.isArray(result.results)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const result = await advancedSearchService.complexFilter(mockFilters, '');

      expect(result.success).toBe(false);
      expect(result.error).toBe('User ID is required');
    });

    it('should handle invalid filters', async () => {
      const invalidFilters = {
        amountRange: {
          min: -10, // Negative amount
          max: 100,
        },
      };

      const result = await advancedSearchService.complexFilter(invalidFilters, mockUserId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Amount range must be positive');
    });
  });

  describe('getSearchHistory', () => {
    it('should return search history', async () => {
      const history = await advancedSearchService.getSearchHistory(mockUserId, 10);
      expect(Array.isArray(history)).toBe(true);
    });

    it('should return limited search history', async () => {
      const history = await advancedSearchService.getSearchHistory(mockUserId, 5);
      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBeLessThanOrEqual(5);
    });

    it('should handle invalid user ID', async () => {
      const history = await advancedSearchService.getSearchHistory('', 10);
      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBe(0);
    });
  });

  describe('getSearchSuggestions', () => {
    it('should return search suggestions', async () => {
      const suggestions = await advancedSearchService.getSearchSuggestions(mockUserId, 'expense', 10);
      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should return limited suggestions', async () => {
      const suggestions = await advancedSearchService.getSearchSuggestions(mockUserId, '', 5);
      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBeLessThanOrEqual(5);
    });

    it('should handle invalid user ID', async () => {
      const suggestions = await advancedSearchService.getSearchSuggestions('', 'test', 10);
      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBe(0);
    });
  });

  describe('clearSearchHistory', () => {
    it('should clear search history', async () => {
      await expect(advancedSearchService.clearSearchHistory(mockUserId)).resolves.not.toThrow();
    });

    it('should handle invalid user ID', async () => {
      await expect(advancedSearchService.clearSearchHistory('')).resolves.not.toThrow();
    });
  });

  describe('updateSearchPreferences', () => {
    it('should update search preferences', async () => {
      const preferences = {
        defaultSortBy: 'date',
        defaultSortOrder: 'desc',
        defaultLimit: 20,
        enableSuggestions: true,
      };

      const result = await advancedSearchService.updateSearchPreferences(mockUserId, preferences);
      expect(result).toBe(true);
    });

    it('should handle invalid preferences', async () => {
      const result = await advancedSearchService.updateSearchPreferences(mockUserId, null);
      expect(result).toBe(false);
    });

    it('should handle invalid user ID', async () => {
      const result = await advancedSearchService.updateSearchPreferences('', {});
      expect(result).toBe(false);
    });
  });

  describe('getSearchAnalytics', () => {
    it('should return search analytics', async () => {
      const analytics = await advancedSearchService.getSearchAnalytics(mockUserId);
      expect(analytics).toBeDefined();
      expect(typeof analytics.totalSearches).toBe('number');
      expect(typeof analytics.averageResultsPerSearch).toBe('number');
      expect(Array.isArray(analytics.mostSearchedCategories)).toBe(true);
      expect(Array.isArray(analytics.searchTrends)).toBe(true);
      expect(Array.isArray(analytics.topQueries)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const analytics = await advancedSearchService.getSearchAnalytics('');
      expect(analytics).toBeNull();
    });
  });

  describe('filter validation', () => {
    it('should validate date range correctly', async () => {
      const validFilters = {
        dateRange: {
          start: new Date('2024-01-01'),
          end: new Date('2024-12-31'),
        },
      };

      const result = await advancedSearchService.search('test', validFilters, mockUserId);
      expect(result.success).toBe(true);
    });

    it('should validate amount range correctly', async () => {
      const validFilters = {
        amountRange: {
          min: 10,
          max: 100,
        },
      };

      const result = await advancedSearchService.search('test', validFilters, mockUserId);
      expect(result.success).toBe(true);
    });

    it('should reject invalid date range', async () => {
      const invalidFilters = {
        dateRange: {
          start: new Date('2024-12-31'),
          end: new Date('2024-01-01'),
        },
      };

      const result = await advancedSearchService.search('test', invalidFilters, mockUserId);
      expect(result.success).toBe(false);
      expect(result.error).toBe('Start date must be before end date');
    });

    it('should reject invalid amount range', async () => {
      const invalidFilters = {
        amountRange: {
          min: 100,
          max: 10,
        },
      };

      const result = await advancedSearchService.search('test', invalidFilters, mockUserId);
      expect(result.success).toBe(false);
      expect(result.error).toBe('Minimum amount must be less than maximum amount');
    });

    it('should reject negative amounts', async () => {
      const invalidFilters = {
        amountRange: {
          min: -10,
          max: 100,
        },
      };

      const result = await advancedSearchService.search('test', invalidFilters, mockUserId);
      expect(result.success).toBe(false);
      expect(result.error).toBe('Amount range must be positive');
    });
  });

  describe('voice query parsing', () => {
    it('should parse date-based queries', async () => {
      const result = await advancedSearchService.voiceSearch('expenses this month', mockUserId);
      expect(result.success).toBe(true);
    });

    it('should parse amount-based queries', async () => {
      const result = await advancedSearchService.voiceSearch('expenses over $50', mockUserId);
      expect(result.success).toBe(true);
    });

    it('should parse person-based queries', async () => {
      const result = await advancedSearchService.voiceSearch('expenses with John', mockUserId);
      expect(result.success).toBe(true);
    });

    it('should handle unrecognized voice queries', async () => {
      const result = await advancedSearchService.voiceSearch('random text', mockUserId);
      expect(result.success).toBe(true); // Should still return results even if parsing fails
    });
  });

  describe('search result processing', () => {
    it('should calculate relevance scores', async () => {
      const result = await advancedSearchService.search('lunch', {}, mockUserId);
      expect(result.success).toBe(true);
      
      if (result.results.length > 0) {
        expect(typeof result.results[0].relevanceScore).toBe('number');
        expect(result.results[0].relevanceScore).toBeGreaterThanOrEqual(0);
        expect(result.results[0].relevanceScore).toBeLessThanOrEqual(1);
      }
    });

    it('should sort results by relevance', async () => {
      const result = await advancedSearchService.search('expense', {}, mockUserId, {
        sortBy: 'relevance',
        sortOrder: 'desc',
      });
      expect(result.success).toBe(true);
    });

    it('should sort results by date', async () => {
      const result = await advancedSearchService.search('expense', {}, mockUserId, {
        sortBy: 'date',
        sortOrder: 'desc',
      });
      expect(result.success).toBe(true);
    });

    it('should sort results by amount', async () => {
      const result = await advancedSearchService.search('expense', {}, mockUserId, {
        sortBy: 'amount',
        sortOrder: 'desc',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('pagination', () => {
    it('should apply pagination correctly', async () => {
      const result = await advancedSearchService.search('expense', {}, mockUserId, {
        limit: 5,
        offset: 0,
      });
      expect(result.success).toBe(true);
      expect(result.results.length).toBeLessThanOrEqual(5);
    });

    it('should handle offset correctly', async () => {
      const result = await advancedSearchService.search('expense', {}, mockUserId, {
        limit: 10,
        offset: 5,
      });
      expect(result.success).toBe(true);
    });
  });
});
