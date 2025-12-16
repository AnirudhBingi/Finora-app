import AsyncStorage from '@react-native-async-storage/async-storage';
import { devConsole } from '../../utils/consoleCleanup';

export interface SearchFilters {
  dateRange?: { start: Date; end: Date };
  amountRange?: { min: number; max: number };
  category?: string;
  person?: string;
  group?: string;
  type?: string;
  status?: string;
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
  metadata: Record<string, unknown>;
}

export interface VoiceSearchResult {
  success: boolean;
  results: SearchResult[];
  suggestions: SearchSuggestion[];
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
  type: 'query' | 'filter' | 'category' | 'person';
  confidence: number;
  usage: number;
}

export interface NLPResult {
  success: boolean;
  intent?: string;
  structuredData?: Record<string, unknown>;
  entities?: Record<string, unknown>;
  suggestions?: string[];
  error?: string;
}

type StoredHistory = Record<string, SearchHistory[]>;
type StoredArray<T> = Record<string, T[]>;
type StoredObject<T> = Record<string, T>;

export type VoiceInputStatus = 'idle' | 'listening' | 'processing' | 'error' | 'success';

export type VoiceLanguage =
  | 'en-US'
  | 'en-GB'
  | 'es-ES'
  | 'fr-FR'
  | 'de-DE'
  | 'it-IT'
  | 'pt-BR'
  | 'zh-CN'
  | 'ja-JP'
  | 'ko-KR';

export type VoiceQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface VoiceInputResult {
  success: boolean;
  text: string;
  confidence: number;
  duration: number;
  language: VoiceLanguage;
  alternatives?: string[];
  error?: string;
  metadata: {
    timestamp: Date;
    userId: string;
    sessionId?: string;
    deviceInfo?: Record<string, unknown>;
    audioQuality?: VoiceQuality;
    processingTime?: number;
  };
}

export interface VoiceCommand {
  id: string;
  userId: string;
  command: string;
  recognizedText: string;
  confidence: number;
  intent: string;
  entities: Record<string, unknown>;
  timestamp: Date;
  processed: boolean;
  metadata?: Record<string, unknown>;
}

export interface VoiceSettings {
  userId: string;
  enabled: boolean;
  language: VoiceLanguage;
  quality: VoiceQuality;
  autoStart: boolean;
  timeout: number;
  sensitivity: number;
  noiseReduction: boolean;
  punctuation: boolean;
  capitalization: boolean;
  offlineMode: boolean;
  voiceCommands: {
    expenseEntry: boolean;
    navigation: boolean;
    search: boolean;
    quickActions: boolean;
  };
  lastUpdated: string;
}

interface VoiceHistory {
  id: string;
  userId: string;
  text: string;
  confidence: number;
  duration: number;
  timestamp: string;
  processed: boolean;
  success: boolean;
  error?: string;
}

class SearchService {
  private static instance: SearchService;

  private readonly HISTORY_KEY = 'search_service_history_v1';
  private readonly PREF_KEY = 'search_service_preferences_v1';
  private readonly NLP_HISTORY_KEY = 'search_service_nlp_history_v1';
  private readonly NLP_SETTINGS_KEY = 'search_service_nlp_settings_v1';
  private readonly NLP_PATTERN_KEY = 'search_service_nlp_patterns_v1';
  private readonly VOICE_SETTINGS_KEY = 'search_service_voice_settings_v1';
  private readonly VOICE_HISTORY_KEY = 'search_service_voice_history_v1';
  private readonly VOICE_COMMANDS_KEY = 'search_service_voice_commands_v1';

  private readonly historyLimit = 25;
  private readonly voiceHistoryLimit = 50;
  private readonly voiceCommandLimit = 50;
  private readonly suggestionsBase: string[] = [
    'recent expenses',
    'shared expenses',
    'pending chores',
    'community posts',
    'upcoming events',
    'ride history',
  ];
  private readonly voiceSamplePhrases: string[] = [
    'I spent twenty five dollars on lunch with John',
    'Add a grocery expense for forty two dollars',
    'Split fifty dollars with Sarah and Mike',
    'Show my recent transportation costs',
    'Remind me to pay the internet bill tomorrow',
    'Log a coffee expense for five dollars',
  ];
  private voiceStatus: VoiceInputStatus = 'idle';
  private voiceListening = false;
  private voiceTimeout: ReturnType<typeof setTimeout> | null = null;
  private cachedVoiceSettings: VoiceSettings | null = null;

  private constructor() {}

  public static getInstance(): SearchService {
    if (!SearchService.instance) {
      SearchService.instance = new SearchService();
    }
    return SearchService.instance;
  }

  public async search(
    query: string,
    filters: SearchFilters = {},
    userId: string,
    options: { limit?: number; offset?: number; sortBy?: 'relevance' | 'date' | 'amount'; sortOrder?: 'asc' | 'desc'; includeMetadata?: boolean } = {}
  ): Promise<VoiceSearchResult> {
    const normalizedQuery = (query || '').trim();
    if (!normalizedQuery || !userId) {
      return this.failResult('Query and user ID are required');
    }

    const start = Date.now();
    const validatedFilters = this.validateFilters(filters);
    if (!validatedFilters.valid) {
      return this.failResult(validatedFilters.error || 'Invalid filters');
    }

    const results = this.buildSyntheticResults(normalizedQuery, validatedFilters.filters, options);
    const suggestions = await this.buildSuggestions(userId, normalizedQuery, validatedFilters.filters);

    await this.appendHistory(userId, normalizedQuery, validatedFilters.filters, results.length);

    return {
      success: true,
      results,
      suggestions,
      totalCount: results.length,
      searchTime: Date.now() - start,
    };
  }

  public async voiceSearch(
    voiceQuery: string,
    userId: string,
    context: Record<string, unknown> = {}
  ): Promise<VoiceSearchResult> {
    const normalizedVoice = (voiceQuery || '').trim();
    if (!normalizedVoice || !userId) {
      return this.failResult('Voice query and user ID are required');
    }

    const parsedQuery = this.parseVoiceQuery(normalizedVoice, context);
    if (!parsedQuery.success) {
      return this.failResult(parsedQuery.error || 'Voice parsing failed', parsedQuery.suggestions);
    }

    return this.search(parsedQuery.query, parsedQuery.filters, userId, parsedQuery.options);
  }

  public async complexFilter(
    filters: SearchFilters,
    userId: string,
    options: { limit?: number; offset?: number; sortBy?: 'relevance' | 'date' | 'amount'; sortOrder?: 'asc' | 'desc' } = {}
  ): Promise<VoiceSearchResult> {
    if (!userId) {
      return this.failResult('User ID is required');
    }
    return this.search('filtered results', filters, userId, options);
  }

  public async getSearchHistory(userId: string, limit: number = 10): Promise<SearchHistory[]> {
    if (!userId) {
      return [];
    }
    const history = await this.readHistory();
    const entries = history[userId] || [];
    return entries
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit)
      .map((entry) => ({ ...entry, timestamp: new Date(entry.timestamp) }));
  }

  public async getSearchSuggestions(userId: string, query: string = '', limit: number = 10): Promise<SearchSuggestion[]> {
    const suggestions = await this.buildSuggestions(userId, query, {});
    return suggestions.slice(0, limit);
  }

  public async clearSearchHistory(userId: string): Promise<void> {
    if (!userId) return;
    const history = await this.readHistory();
    delete history[userId];
    await AsyncStorage.setItem(this.HISTORY_KEY, JSON.stringify(history));
  }

  public async updateSearchPreferences(userId: string, preferences: Record<string, unknown>): Promise<boolean> {
    if (!userId || !preferences) {
      return false;
    }
    const existing = await this.readObject(this.PREF_KEY);
    existing[userId] = {
      ...(existing[userId] || {}),
      ...preferences,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(this.PREF_KEY, JSON.stringify(existing));
    return true;
  }

  public async getSearchAnalytics(userId: string): Promise<Record<string, unknown> | null> {
    if (!userId) return null;
    const history = await this.getSearchHistory(userId, this.historyLimit);
    if (history.length === 0) {
      return {
        totalSearches: 0,
        averageResultsPerSearch: 0,
        topCategories: [],
        topQueries: [],
        lastSearchAt: null,
      };
    }

    const totalResults = history.reduce((sum, entry) => sum + entry.resultCount, 0);
    const categoryMap: Record<string, number> = {};
    history.forEach((entry) => {
      if (entry.filters.category) {
        categoryMap[entry.filters.category] = (categoryMap[entry.filters.category] || 0) + 1;
      }
    });

    return {
      totalSearches: history.length,
      averageResultsPerSearch: totalResults / history.length,
      topCategories: Object.entries(categoryMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([category, count]) => ({ category, count })),
      topQueries: history
        .map((entry) => entry.query)
        .reduce<Record<string, number>>((map, q) => {
          map[q] = (map[q] || 0) + 1;
          return map;
        }, {}),
      lastSearchAt: history[0]?.timestamp,
    };
  }

  public async processText(text: string, userId: string, context: Record<string, unknown> = {}): Promise<NLPResult> {
    const normalized = (text || '').trim();
    if (!normalized || !userId) {
      return { success: false, error: 'Text and user ID are required' };
    }

    const intent = this.detectIntent(normalized);
    const structuredData = this.extractStructuredData(normalized, context);
    const suggestions = this.buildNlpSuggestions(intent, structuredData);

    await this.appendNlpHistory(userId, {
      id: `nlp_${Date.now()}`,
      text: normalized,
      intent,
      structuredData,
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      intent,
      structuredData,
      entities: structuredData,
      suggestions,
    };
  }

  public async getNLPHistory(userId: string, limit: number = 10): Promise<any[]> {
    if (!userId) return [];
    const history = await this.readArray(this.NLP_HISTORY_KEY);
    const entries = history[userId] || [];
    return entries.slice(-limit).reverse();
  }

  public async updateNLPSettings(userId: string, settings: Record<string, unknown>): Promise<boolean> {
    if (!userId || !settings) {
      return false;
    }
    const existing = await this.readObject(this.NLP_SETTINGS_KEY);
    existing[userId] = {
      ...(existing[userId] || this.defaultNlpSettings()),
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(this.NLP_SETTINGS_KEY, JSON.stringify(existing));
    return true;
  }

  public async getNLPSettings(userId?: string): Promise<Record<string, unknown>> {
    if (!userId) {
      return this.defaultNlpSettings();
    }
    const existing = await this.readObject(this.NLP_SETTINGS_KEY);
    return existing[userId] || this.defaultNlpSettings();
  }

  public async addCustomPattern(userId: string, pattern: { intent: string; keywords: string[] }): Promise<boolean> {
    if (!userId || !pattern) {
      return false;
    }
    const patterns = await this.readArray(this.NLP_PATTERN_KEY);
    const userPatterns = patterns[userId] || [];
    userPatterns.push({
      ...pattern,
      createdAt: new Date().toISOString(),
    });
    patterns[userId] = userPatterns.slice(-20);
    await AsyncStorage.setItem(this.NLP_PATTERN_KEY, JSON.stringify(patterns));
    return true;
  }

  public async clearNLPData(userId: string): Promise<void> {
    if (!userId) return;
    const history = await this.readArray(this.NLP_HISTORY_KEY);
    delete history[userId];
    await AsyncStorage.setItem(this.NLP_HISTORY_KEY, JSON.stringify(history));

    const patterns = await this.readArray(this.NLP_PATTERN_KEY);
    delete patterns[userId];
    await AsyncStorage.setItem(this.NLP_PATTERN_KEY, JSON.stringify(patterns));
  }

  // Voice input -------------------------------------------------------------------------------------

  public async startVoiceInput(
    userId: string,
    options: { language?: VoiceLanguage; timeout?: number; autoStop?: boolean } = {}
  ): Promise<VoiceInputResult> {
    if (!userId) {
      throw new Error('User ID is required');
    }

    if (this.voiceListening) {
      throw new Error('Voice input is already active');
    }

    const settings = await this.ensureVoiceSettings(userId);
    const language = options.language || settings.language;
    const timeout = options.timeout || settings.timeout || 10;

    this.voiceStatus = 'listening';
    this.voiceListening = true;

    if (this.voiceTimeout) {
      clearTimeout(this.voiceTimeout);
    }

    if (timeout > 0) {
      this.voiceTimeout = setTimeout(() => {
        this.stopVoiceInput();
      }, timeout * 1000);
    }

    const start = Date.now();
    await this.delay(1000);

    const utterance = this.getSampleUtterance();
    const result: VoiceInputResult = {
      success: true,
      text: utterance,
      confidence: 0.94,
      duration: Date.now() - start,
      language,
      alternatives: this.voiceSamplePhrases.filter((phrase) => phrase !== utterance).slice(0, 2),
      metadata: {
        timestamp: new Date(),
        userId,
        audioQuality: settings.quality,
        processingTime: 800,
      },
    };

    this.voiceStatus = 'processing';
    await this.processVoiceResult(result);

    this.voiceStatus = 'success';
    this.voiceListening = false;

    if (this.voiceTimeout) {
      clearTimeout(this.voiceTimeout);
      this.voiceTimeout = null;
    }

    return result;
  }

  public async stopVoiceInput(): Promise<VoiceInputResult | null> {
    if (!this.voiceListening) {
      return null;
    }

    this.voiceListening = false;
    this.voiceStatus = 'processing';

    const result: VoiceInputResult = {
      success: true,
      text: 'Voice capture stopped',
      confidence: 0.8,
      duration: 500,
      language: this.cachedVoiceSettings?.language || 'en-US',
      metadata: {
        timestamp: new Date(),
        userId: this.cachedVoiceSettings?.userId || 'anonymous',
      },
    };

    await this.processVoiceResult(result);

    this.voiceStatus = 'idle';
    return result;
  }

  public async getVoiceHistory(userId: string, limit: number = 10): Promise<VoiceHistory[]> {
    if (!userId) {
      return [];
    }

    const historyStore = await this.readVoiceStore<VoiceHistory>(this.VOICE_HISTORY_KEY);
    const entries = historyStore[userId] || [];
    return entries.slice(0, limit).map((entry) => ({
      ...entry,
      timestamp: entry.timestamp,
    }));
  }

  public async getVoiceCommands(userId: string, limit: number = 10): Promise<VoiceCommand[]> {
    if (!userId) {
      return [];
    }

    const commandStore = await this.readVoiceStore<VoiceCommand>(this.VOICE_COMMANDS_KEY);
    const commands = commandStore[userId] || [];
    return commands.slice(0, limit).map((command) => ({
      ...command,
      timestamp: new Date(command.timestamp),
    }));
  }

  public async updateVoiceSettings(userId: string, updates: Partial<VoiceSettings>): Promise<boolean> {
    if (!userId || !updates) {
      return false;
    }

    const settingsStore = await this.readObject<StoredObject<VoiceSettings>>(this.VOICE_SETTINGS_KEY);
    const existing = settingsStore[userId] || this.defaultVoiceSettings(userId);
    const merged: VoiceSettings = {
      ...existing,
      ...updates,
      userId,
      lastUpdated: new Date().toISOString(),
    };

    settingsStore[userId] = merged;
    await this.writeObject(this.VOICE_SETTINGS_KEY, settingsStore);
    this.cachedVoiceSettings = merged;
    return true;
  }

  public async getVoiceSettings(): Promise<VoiceSettings> {
    if (this.cachedVoiceSettings) {
      return this.cachedVoiceSettings;
    }

    return this.defaultVoiceSettings('anonymous');
  }

  public async isVoiceInputSupported(): Promise<boolean> {
    return true;
  }

  private async processVoiceResult(result: VoiceInputResult): Promise<void> {
    await this.saveVoiceHistory(result);
    const command = await this.extractVoiceCommand(result);
    if (command) {
      await this.saveVoiceCommand(command);
    }
  }

  private async ensureVoiceSettings(userId: string): Promise<VoiceSettings> {
    if (this.cachedVoiceSettings && this.cachedVoiceSettings.userId === userId) {
      return this.cachedVoiceSettings;
    }

    const store = await this.readObject<StoredObject<VoiceSettings>>(this.VOICE_SETTINGS_KEY);
    let settings = store[userId];

    if (!settings) {
      settings = this.defaultVoiceSettings(userId);
      store[userId] = settings;
      await this.writeObject(this.VOICE_SETTINGS_KEY, store);
    }

    this.cachedVoiceSettings = settings;
    return settings;
  }

  private defaultVoiceSettings(userId: string): VoiceSettings {
    return {
      userId,
      enabled: true,
      language: 'en-US',
      quality: 'high',
      autoStart: false,
      timeout: 10,
      sensitivity: 0.7,
      noiseReduction: true,
      punctuation: true,
      capitalization: true,
      offlineMode: false,
      voiceCommands: {
        expenseEntry: true,
        navigation: true,
        search: true,
        quickActions: true,
      },
      lastUpdated: new Date().toISOString(),
    };
  }

  private getSampleUtterance(): string {
    const index = Math.floor(Math.random() * this.voiceSamplePhrases.length);
    return this.voiceSamplePhrases[index];
  }

  private async saveVoiceHistory(result: VoiceInputResult): Promise<void> {
    const historyStore = await this.readVoiceStore<VoiceHistory>(this.VOICE_HISTORY_KEY);
    const userHistory = historyStore[result.metadata.userId] || [];

    userHistory.unshift({
      id: `voice_${Date.now()}`,
      userId: result.metadata.userId,
      text: result.text,
      confidence: result.confidence,
      duration: result.duration,
      timestamp: new Date().toISOString(),
      processed: true,
      success: result.success,
      error: result.error,
    });

    historyStore[result.metadata.userId] = userHistory.slice(0, this.voiceHistoryLimit);
    await this.writeVoiceStore(this.VOICE_HISTORY_KEY, historyStore);
  }

  private async saveVoiceCommand(command: VoiceCommand): Promise<void> {
    const commandStore = await this.readVoiceStore<VoiceCommand>(this.VOICE_COMMANDS_KEY);
    const userCommands = commandStore[command.userId] || [];

    userCommands.unshift({
      ...command,
      timestamp: new Date(command.timestamp),
    });

    commandStore[command.userId] = userCommands.slice(0, this.voiceCommandLimit);
    await this.writeVoiceStore(this.VOICE_COMMANDS_KEY, commandStore);
  }

  private async extractVoiceCommand(result: VoiceInputResult): Promise<VoiceCommand | null> {
    if (!result.success || !result.text) {
      return null;
    }

    const text = result.text.toLowerCase();
    let intent = '';

    if (text.includes('split') || text.includes('spent') || text.includes('expense')) {
      intent = 'create_expense';
    } else if (text.includes('go to') || text.includes('open') || text.includes('show me')) {
      intent = 'navigate';
    } else if (text.includes('search') || text.includes('find')) {
      intent = 'search';
    }

    if (!intent) {
      return null;
    }

    return {
      id: `cmd_${Date.now()}`,
      userId: result.metadata.userId,
      command: intent,
      recognizedText: result.text,
      confidence: result.confidence,
      intent,
      entities: this.extractVoiceEntities(result.text),
      timestamp: new Date(),
      processed: false,
      metadata: result.metadata,
    };
  }

  private extractVoiceEntities(text: string): Record<string, unknown> {
    const entities: Record<string, unknown> = {};

    const amountMatch = text.match(/(\d+(?:\.\d{1,2})?)/);
    if (amountMatch) {
      entities.amount = parseFloat(amountMatch[1]);
      entities.currency = text.includes('€') ? 'EUR' : 'USD';
    }

    const categoryMatch = text.match(/for\s+([a-z\s]+)/i);
    if (categoryMatch) {
      entities.category = categoryMatch[1].trim();
    }

    const personMatch = text.match(/with\s+([A-Z][a-z]+)/);
    if (personMatch) {
      entities.person = personMatch[1];
    }

    if (text.includes('community')) {
      entities.screen = 'Community';
    } else if (text.includes('dashboard')) {
      entities.screen = 'Dashboard';
    }

    return entities;
  }

  private async readVoiceStore<T>(key: string): Promise<StoredArray<T>> {
    return this.readObject<StoredArray<T>>(key);
  }

  private async writeVoiceStore<T>(key: string, data: StoredArray<T>): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  }

  private async writeObject(key: string, value: Record<string, unknown>): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  }

  private async delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Helpers ----------------------------------------------------------------------------------------

  private failResult(error: string, suggestions: SearchSuggestion[] = []): VoiceSearchResult {
    return {
      success: false,
      results: [],
      suggestions,
      totalCount: 0,
      searchTime: 0,
      error,
    };
  }

  private validateFilters(filters: SearchFilters): { valid: boolean; filters: SearchFilters; error?: string } {
    try {
      if (filters.dateRange && filters.dateRange.start > filters.dateRange.end) {
        return { valid: false, filters, error: 'Start date must be before end date' };
      }
      if (filters.amountRange) {
        if (filters.amountRange.min < 0 || filters.amountRange.max < 0) {
          return { valid: false, filters, error: 'Amount must be positive' };
        }
        if (filters.amountRange.min > filters.amountRange.max) {
          return { valid: false, filters, error: 'Minimum amount must be less than maximum amount' };
        }
      }
      return { valid: true, filters };
    } catch (error) {
      devConsole.warn('[SearchService] Filter validation failed', error);
      return { valid: false, filters, error: 'Invalid filters' };
    }
  }

  private buildSyntheticResults(query: string, filters: SearchFilters, options: Record<string, unknown>): SearchResult[] {
    const result: SearchResult = {
      id: `result_${Date.now()}`,
      type: filters.type || 'insight',
      title: `Search for "${query}"`,
      description: filters.category ? `Filtered by ${filters.category}` : 'No category filter applied',
      amount: filters.amountRange?.max,
      date: new Date(),
      category: filters.category,
      person: filters.person,
      group: filters.group,
      status: filters.status,
      tags: filters.tags,
      location: filters.location,
      relevanceScore: 0.5,
      metadata: {
        filters,
        options,
      },
    };
    return [result];
  }

  private async buildSuggestions(userId: string, query: string, filters: SearchFilters): Promise<SearchSuggestion[]> {
    const history = await this.getSearchHistory(userId, 5);
    const historySuggestions: SearchSuggestion[] = history.map((entry) => ({
      text: entry.query,
      type: 'query',
      confidence: 0.7,
      usage: 1,
    }));

    const base = this.suggestionsBase
      .filter((text) => !query || text.includes(query.toLowerCase()))
      .map<SearchSuggestion>((text) => ({
        text,
        type: 'query',
        confidence: 0.5,
        usage: 0.5,
      }));

    if (filters.category) {
      base.push({
        text: `Category: ${filters.category}`,
        type: 'category',
        confidence: 0.6,
        usage: 0.5,
      });
    }

    return [...historySuggestions, ...base].slice(0, 10);
  }

  private parseVoiceQuery(voiceQuery: string, context: Record<string, unknown>): {
    success: boolean;
    query: string;
    filters: SearchFilters;
    options: Record<string, unknown>;
    error?: string;
    suggestions?: SearchSuggestion[];
  } {
    try {
      const lower = voiceQuery.toLowerCase();
      const filters: SearchFilters = {};

      const categoryMatch = lower.match(/category\s+(?<category>[a-z]+)/);
      if (categoryMatch?.groups?.category) {
        filters.category = categoryMatch.groups.category;
      }

      const personMatch = lower.match(/with\s+(?<person>[a-z]+)/);
      if (personMatch?.groups?.person) {
        filters.person = personMatch.groups.person;
      }

      if (lower.includes('pending')) {
        filters.status = 'pending';
      }

      const query = voiceQuery.replace(/show|find|search|for|expenses|transactions/gi, '').trim() || voiceQuery;
      return {
        success: true,
        query,
        filters,
        options: { sortBy: 'date' },
      };
    } catch (error) {
      return {
        success: false,
        query: '',
        filters: {},
        options: {},
        error: 'Failed to parse voice query',
        suggestions: this.suggestionsBase.slice(0, 3).map((text) => ({
          text,
          type: 'query',
          confidence: 0.4,
          usage: 0.4,
        })),
      };
    }
  }

  private detectIntent(text: string): string {
    const lower = text.toLowerCase();
    if (lower.includes('split') || lower.includes('shared')) return 'create_split_expense';
    if (lower.includes('spent') || lower.includes('expense') || lower.includes('buy')) return 'create_expense';
    if (lower.includes('add friend') || lower.includes('invite')) return 'add_friend';
    if (lower.includes('create group')) return 'create_group';
    if (lower.includes('add chore')) return 'add_chore';
    if (lower.includes('ride') || lower.includes('drive')) return 'start_ride';
    if (lower.includes('balance') || lower.includes('owe')) return 'get_balance';
    return 'general';
  }

  private extractStructuredData(text: string, _context: Record<string, unknown>): Record<string, unknown> {
    const structured: Record<string, unknown> = {};
    const amountMatch = text.match(/(?:\$|usd)?\s*(\d+(?:\.\d{1,2})?)/i);
    if (amountMatch) {
      structured.amount = parseFloat(amountMatch[1]);
      structured.currency = 'USD';
    }

    const personMatch = text.match(/with\s+([A-Z][a-z]+)/);
    if (personMatch) {
      structured.person = personMatch[1];
    }

    const categoryMatch = text.match(/for\s+([a-z\s]+)/i);
    if (categoryMatch) {
      structured.category = categoryMatch[1].trim();
    }

    const locationMatch = text.match(/to\s+([A-Z][a-z]+)/);
    if (locationMatch) {
      structured.location = locationMatch[1];
    }

    structured.description = text;
    return structured;
  }

  private buildNlpSuggestions(intent: string, structuredData: Record<string, unknown>): string[] {
    const suggestions: string[] = [];
    if (intent === 'create_expense' && structuredData.amount) {
      suggestions.push(`Create expense for $${structuredData.amount}`);
    }
    if (intent === 'create_split_expense' && structuredData.person) {
      suggestions.push(`Split with ${structuredData.person}`);
    }
    if (intent === 'general') {
      suggestions.push('Try asking about your balance or recent expenses.');
    }
    return suggestions;
  }

  private defaultNlpSettings() {
    return {
      enabled: true,
      language: 'en-US',
      autoDetectCurrency: true,
      autoDetectCategory: true,
      suggestCorrections: true,
      updatedAt: null,
    };
  }

  private async appendHistory(userId: string, query: string, filters: SearchFilters, resultCount: number): Promise<void> {
    const history = await this.readHistory();
    const userHistory = history[userId] || [];
    userHistory.unshift({
      id: `history_${Date.now()}`,
      query,
      filters,
      resultCount,
      timestamp: new Date(),
      userId,
    });
    history[userId] = userHistory.slice(0, this.historyLimit);
    await AsyncStorage.setItem(this.HISTORY_KEY, JSON.stringify(history));
  }

  private async appendNlpHistory(userId: string, entry: Record<string, unknown>): Promise<void> {
    const history = await this.readArray(this.NLP_HISTORY_KEY);
    const userHistory = history[userId] || [];
    userHistory.unshift(entry);
    history[userId] = userHistory.slice(0, 20);
    await AsyncStorage.setItem(this.NLP_HISTORY_KEY, JSON.stringify(history));
  }

  private async readHistory(): Promise<StoredHistory> {
    return this.readObject(this.HISTORY_KEY);
  }

  private async readObject<T extends Record<string, any>>(key: string): Promise<T> {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return {} as T;
    try {
      return JSON.parse(raw) as T;
    } catch (error) {
      devConsole.warn(`[SearchService] Failed to parse storage for ${key}`, error);
      return {} as T;
    }
  }

  private async readArray(key: string): Promise<StoredArray<any>> {
    return this.readObject<StoredArray<any>>(key);
  }
}

export const searchService = SearchService.getInstance();


