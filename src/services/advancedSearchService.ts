import { db } from './firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc } from 'firebase/firestore';

export interface SearchFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  amountRange?: {
    min: number;
    max: number;
  };
  category?: string;
  person?: string;
  group?: string;
  type?: 'expense' | 'income' | 'split' | 'chore' | 'ride' | 'post' | 'listing';
  status?: 'pending' | 'completed' | 'cancelled';
  tags?: string[];
  location?: string;
  description?: string;
}

export interface SearchResult {
  id: string;
  type: string;
  title: string;
  description: string;
  amount?: number;
  date: Date;
  category?: string;
  person?: string;
  group?: string;
  status?: string;
  tags?: string[];
  location?: string;
  relevanceScore: number;
  metadata: any;
}

export interface VoiceSearchResult {
  success: boolean;
  results: SearchResult[];
  suggestions: string[];
  totalCount: number;
  searchTime: number;
  error?: string;
}

export interface SearchHistory {
  id: string;
  query: string;
  filters: SearchFilters;
  resultCount: number;
  timestamp: Date;
  userId: string;
}

export interface SearchSuggestion {
  text: string;
  type: 'query' | 'filter' | 'category' | 'person' | 'location';
  confidence: number;
  usage: number;
}

class AdvancedSearchService {
  private searchHistory: SearchHistory[] = [];
  private searchSuggestions: SearchSuggestion[] = [];
  private searchIndex: Map<string, any> = new Map();

  // Main search method
  async search(
    query: string,
    filters: SearchFilters = {},
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      sortBy?: 'relevance' | 'date' | 'amount';
      sortOrder?: 'asc' | 'desc';
      includeMetadata?: boolean;
    } = {}
  ): Promise<VoiceSearchResult> {
    const startTime = Date.now();
    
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

      // Validate filters
      const validatedFilters = this.validateFilters(filters);
      if (!validatedFilters.valid) {
        return {
          success: false,
          results: [],
          suggestions: [],
          totalCount: 0,
          searchTime: 0,
          error: validatedFilters.error,
        };
      }

      // Build search query
      const searchQuery = this.buildSearchQuery(query, validatedFilters.filters, userId, options);
      
      // Execute search
      const results = await this.executeSearch(searchQuery, options);
      
      // Calculate relevance scores
      const scoredResults = this.calculateRelevanceScores(results, query, validatedFilters.filters);
      
      // Sort results
      const sortedResults = this.sortResults(scoredResults, options.sortBy || 'relevance', options.sortOrder || 'desc');
      
      // Apply pagination
      const paginatedResults = this.applyPagination(sortedResults, options.limit || 20, options.offset || 0);
      
      // Generate suggestions
      const suggestions = await this.generateSearchSuggestions(query, validatedFilters.filters, userId);
      
      // Update search history
      await this.updateSearchHistory(query, validatedFilters.filters, paginatedResults.length, userId);
      
      // Update search index
      await this.updateSearchIndex(query, paginatedResults);

      const searchTime = Date.now() - startTime;

      return {
        success: true,
        results: paginatedResults,
        suggestions,
        totalCount: sortedResults.length,
        searchTime,
      };
    } catch (error: any) {
      console.error('❌ Advanced search failed:', error);
      return {
        success: false,
        results: [],
        suggestions: [],
        totalCount: 0,
        searchTime: Date.now() - startTime,
        error: error.message || 'Search failed',
      };
    }
  }

  // Voice search with natural language processing
  async voiceSearch(
    voiceQuery: string,
    userId: string,
    context: any = {}
  ): Promise<VoiceSearchResult> {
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

      // Parse voice query into structured search
      const parsedQuery = await this.parseVoiceQuery(voiceQuery, userId, context);
      
      if (!parsedQuery.success) {
        return {
          success: false,
          results: [],
          suggestions: parsedQuery.suggestions || [],
          totalCount: 0,
          searchTime: 0,
          error: parsedQuery.error,
        };
      }

      // Execute search with parsed query
      return await this.search(
        parsedQuery.query,
        parsedQuery.filters,
        userId,
        parsedQuery.options
      );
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

  // Complex filtering with multiple criteria
  async complexFilter(
    filters: SearchFilters,
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      sortBy?: 'relevance' | 'date' | 'amount';
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<VoiceSearchResult> {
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

      // Validate filters
      const validatedFilters = this.validateFilters(filters);
      if (!validatedFilters.valid) {
        return {
          success: false,
          results: [],
          suggestions: [],
          totalCount: 0,
          searchTime: 0,
          error: validatedFilters.error,
        };
      }

      // Build complex filter query
      const filterQuery = this.buildFilterQuery(validatedFilters.filters, userId, options);
      
      // Execute filter search
      const results = await this.executeFilterSearch(filterQuery, options);
      
      // Sort results
      const sortedResults = this.sortResults(results, options.sortBy || 'date', options.sortOrder || 'desc');
      
      // Apply pagination
      const paginatedResults = this.applyPagination(sortedResults, options.limit || 20, options.offset || 0);

      return {
        success: true,
        results: paginatedResults,
        suggestions: [],
        totalCount: sortedResults.length,
        searchTime: 0,
      };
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
  async getSearchHistory(userId: string, limit: number = 10): Promise<SearchHistory[]> {
    try {
      if (!userId) {
        return [];
      }

      const userHistory = this.searchHistory
        .filter(h => h.userId === userId)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, limit);

      return userHistory;
    } catch (error: any) {
      console.error('❌ Failed to get search history:', error);
      return [];
    }
  }

  // Get search suggestions
  async getSearchSuggestions(userId: string, query: string = '', limit: number = 10): Promise<SearchSuggestion[]> {
    try {
      if (!userId) {
        return [];
      }

      let suggestions = this.searchSuggestions;

      // Filter by query if provided
      if (query) {
        suggestions = suggestions.filter(s => 
          s.text.toLowerCase().includes(query.toLowerCase())
        );
      }

      // Sort by confidence and usage
      suggestions = suggestions
        .sort((a, b) => (b.confidence + b.usage) - (a.confidence + a.usage))
        .slice(0, limit);

      return suggestions;
    } catch (error: any) {
      console.error('❌ Failed to get search suggestions:', error);
      return [];
    }
  }

  // Clear search history
  async clearSearchHistory(userId: string): Promise<void> {
    try {
      if (!userId) {
        return;
      }

      this.searchHistory = this.searchHistory.filter(h => h.userId !== userId);
    } catch (error: any) {
      console.error('❌ Failed to clear search history:', error);
    }
  }

  // Update search preferences
  async updateSearchPreferences(userId: string, preferences: any): Promise<boolean> {
    try {
      if (!userId || !preferences) {
        return false;
      }

      // Store search preferences (would integrate with user settings)
      return true;
    } catch (error: any) {
      console.error('❌ Failed to update search preferences:', error);
      return false;
    }
  }

  // Get search analytics
  async getSearchAnalytics(userId: string): Promise<any> {
    try {
      if (!userId) {
        return null;
      }

      const userHistory = this.searchHistory.filter(h => h.userId === userId);
      
      const analytics = {
        totalSearches: userHistory.length,
        averageResultsPerSearch: userHistory.reduce((sum, h) => sum + h.resultCount, 0) / userHistory.length,
        mostSearchedCategories: this.getMostSearchedCategories(userHistory),
        searchTrends: this.getSearchTrends(userHistory),
        topQueries: this.getTopQueries(userHistory),
      };

      return analytics;
    } catch (error: any) {
      console.error('❌ Failed to get search analytics:', error);
      return null;
    }
  }

  // Private helper methods
  private validateFilters(filters: SearchFilters): { valid: boolean; filters: SearchFilters; error?: string } {
    try {
      // Validate date range
      if (filters.dateRange) {
        if (filters.dateRange.start > filters.dateRange.end) {
          return { valid: false, filters, error: 'Start date must be before end date' };
        }
      }

      // Validate amount range
      if (filters.amountRange) {
        if (filters.amountRange.min < 0 || filters.amountRange.max < 0) {
          return { valid: false, filters, error: 'Amount range must be positive' };
        }
        if (filters.amountRange.min > filters.amountRange.max) {
          return { valid: false, filters, error: 'Minimum amount must be less than maximum amount' };
        }
      }

      return { valid: true, filters };
    } catch (error: any) {
      return { valid: false, filters, error: 'Invalid filter format' };
    }
  }

  private buildSearchQuery(query: string, filters: SearchFilters, userId: string, options: any): any {
    // This would build the actual Firestore query
    // For now, return a mock query structure
    return {
      query,
      filters,
      userId,
      options,
    };
  }

  private async executeSearch(searchQuery: any, options: any): Promise<SearchResult[]> {
    try {
      // Mock implementation - would execute actual Firestore queries
      const mockResults: SearchResult[] = [
        {
          id: '1',
          type: 'expense',
          title: 'Lunch',
          description: 'Lunch at restaurant',
          amount: 25.50,
          date: new Date(),
          category: 'food',
          relevanceScore: 0.9,
          metadata: {},
        },
      ];

      return mockResults;
    } catch (error: any) {
      console.error('❌ Search execution failed:', error);
      return [];
    }
  }

  private async executeFilterSearch(filterQuery: any, options: any): Promise<SearchResult[]> {
    try {
      // Mock implementation - would execute actual Firestore filter queries
      return [];
    } catch (error: any) {
      console.error('❌ Filter search execution failed:', error);
      return [];
    }
  }

  private calculateRelevanceScores(results: SearchResult[], query: string, filters: SearchFilters): SearchResult[] {
    return results.map(result => {
      let score = 0;

      // Text relevance
      if (result.title.toLowerCase().includes(query.toLowerCase())) {
        score += 0.4;
      }
      if (result.description.toLowerCase().includes(query.toLowerCase())) {
        score += 0.3;
      }

      // Filter relevance
      if (filters.category && result.category === filters.category) {
        score += 0.2;
      }
      if (filters.person && result.person === filters.person) {
        score += 0.2;
      }
      if (filters.group && result.group === filters.group) {
        score += 0.2;
      }

      // Date relevance (newer results get higher scores)
      const daysDiff = (Date.now() - result.date.getTime()) / (1000 * 60 * 60 * 24);
      score += Math.max(0, 0.1 - (daysDiff / 365) * 0.1);

      return {
        ...result,
        relevanceScore: Math.min(1, score),
      };
    });
  }

  private sortResults(results: SearchResult[], sortBy: string, sortOrder: string): SearchResult[] {
    return results.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'relevance':
          comparison = a.relevanceScore - b.relevanceScore;
          break;
        case 'date':
          comparison = a.date.getTime() - b.date.getTime();
          break;
        case 'amount':
          comparison = (a.amount || 0) - (b.amount || 0);
          break;
        default:
          comparison = a.relevanceScore - b.relevanceScore;
      }

      return sortOrder === 'desc' ? -comparison : comparison;
    });
  }

  private applyPagination(results: SearchResult[], limit: number, offset: number): SearchResult[] {
    return results.slice(offset, offset + limit);
  }

  private async generateSearchSuggestions(query: string, filters: SearchFilters, userId: string): Promise<string[]> {
    try {
      const suggestions: string[] = [];

      // Generate suggestions based on query
      if (query.toLowerCase().includes('expense')) {
        suggestions.push('Show all expenses', 'Expenses this month', 'Expenses by category');
      }
      if (query.toLowerCase().includes('split')) {
        suggestions.push('Split expenses', 'Settle up with friends', 'Group expenses');
      }
      if (query.toLowerCase().includes('balance')) {
        suggestions.push('Current balance', 'Balance history', 'What I owe');
      }

      // Generate suggestions based on filters
      if (filters.category) {
        suggestions.push(`More ${filters.category} expenses`);
      }
      if (filters.person) {
        suggestions.push(`All expenses with ${filters.person}`);
      }

      return suggestions.slice(0, 5);
    } catch (error: any) {
      console.error('❌ Failed to generate suggestions:', error);
      return [];
    }
  }

  private async parseVoiceQuery(voiceQuery: string, userId: string, context: any): Promise<{
    success: boolean;
    query?: string;
    filters?: SearchFilters;
    options?: any;
    suggestions?: string[];
    error?: string;
  }> {
    try {
      // Mock voice query parsing - would integrate with NLP service
      const lowerQuery = voiceQuery.toLowerCase();

      let query = voiceQuery;
      let filters: SearchFilters = {};
      let options: any = {};

      // Parse common voice patterns
      if (lowerQuery.includes('expenses') && lowerQuery.includes('this month')) {
        filters.dateRange = {
          start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          end: new Date(),
        };
      }

      if (lowerQuery.includes('over $')) {
        const amountMatch = lowerQuery.match(/over \$(\d+)/);
        if (amountMatch) {
          filters.amountRange = {
            min: parseInt(amountMatch[1]),
            max: Infinity,
          };
        }
      }

      if (lowerQuery.includes('with ') && lowerQuery.includes('expenses')) {
        const personMatch = lowerQuery.match(/with (\w+)/);
        if (personMatch) {
          filters.person = personMatch[1];
        }
      }

      return {
        success: true,
        query,
        filters,
        options,
      };
    } catch (error: any) {
      return {
        success: false,
        suggestions: ['Try saying "show my expenses"', 'Try saying "expenses this month"'],
        error: error.message || 'Failed to parse voice query',
      };
    }
  }

  private async updateSearchHistory(query: string, filters: SearchFilters, resultCount: number, userId: string): Promise<void> {
    try {
      const historyEntry: SearchHistory = {
        id: Date.now().toString(),
        query,
        filters,
        resultCount,
        timestamp: new Date(),
        userId,
      };

      this.searchHistory.unshift(historyEntry);

      // Keep only last 100 searches per user
      const userHistory = this.searchHistory.filter(h => h.userId === userId);
      if (userHistory.length > 100) {
        this.searchHistory = this.searchHistory.filter(h => h.userId !== userId);
        this.searchHistory.unshift(...userHistory.slice(0, 100));
      }
    } catch (error: any) {
      console.error('❌ Failed to update search history:', error);
    }
  }

  private async updateSearchIndex(query: string, results: SearchResult[]): Promise<void> {
    try {
      // Update search index for future suggestions
      const queryKey = query.toLowerCase();
      this.searchIndex.set(queryKey, {
        query,
        results,
        timestamp: new Date(),
      });
    } catch (error: any) {
      console.error('❌ Failed to update search index:', error);
    }
  }

  private buildFilterQuery(filters: SearchFilters, userId: string, options: any): any {
    // Mock implementation - would build actual Firestore filter queries
    return {
      filters,
      userId,
      options,
    };
  }

  private getMostSearchedCategories(history: SearchHistory[]): string[] {
    const categories: { [key: string]: number } = {};
    
    history.forEach(h => {
      if (h.filters.category) {
        categories[h.filters.category] = (categories[h.filters.category] || 0) + 1;
      }
    });

    return Object.entries(categories)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([category]) => category);
  }

  private getSearchTrends(history: SearchHistory[]): any[] {
    // Mock implementation - would analyze search trends over time
    return [];
  }

  private getTopQueries(history: SearchHistory[]): string[] {
    const queries: { [key: string]: number } = {};
    
    history.forEach(h => {
      queries[h.query] = (queries[h.query] || 0) + 1;
    });

    return Object.entries(queries)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([query]) => query);
  }
}

export const advancedSearchService = new AdvancedSearchService();
