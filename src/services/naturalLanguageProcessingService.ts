/**
 * Natural Language Processing Service
 * 
 * Provides advanced NLP capabilities for parsing natural language expense entries
 * and commands with Firebase ML integration and intelligent entity extraction.
 */

import { doc, setDoc, getDoc, serverTimestamp, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from './firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// NLP Types and Interfaces
export type NLPLanguage = 'en' | 'es' | 'fr' | 'de' | 'it' | 'pt' | 'zh' | 'ja' | 'ko';

export type NLPIntent = 
  | 'create_expense' 
  | 'create_split_expense' 
  | 'add_friend' 
  | 'create_group' 
  | 'add_chore' 
  | 'start_ride' 
  | 'search' 
  | 'navigate' 
  | 'get_balance' 
  | 'settle_up' 
  | 'unknown';

export type NLPEntityType = 
  | 'amount' 
  | 'currency' 
  | 'category' 
  | 'person' 
  | 'merchant' 
  | 'location' 
  | 'date' 
  | 'time' 
  | 'description' 
  | 'payment_method' 
  | 'split_method';

export interface NLPEntity {
  type: NLPEntityType;
  value: any;
  confidence: number;
  startIndex: number;
  endIndex: number;
  text: string;
}

export interface NLPResult {
  success: boolean;
  text: string;
  intent: NLPIntent;
  confidence: number;
  entities: NLPEntity[];
  structuredData: {
    amount?: number;
    currency?: string;
    category?: string;
    description?: string;
    person?: string;
    merchant?: string;
    location?: string;
    date?: Date;
    time?: string;
    paymentMethod?: string;
    splitMethod?: string;
    splitAmounts?: number[];
    splitPercentages?: number[];
  };
  suggestions: string[];
  error?: string;
  metadata: {
    timestamp: Date;
    userId: string;
    language: NLPLanguage;
    processingTime: number;
  };
}

export interface NLPPattern {
  id: string;
  pattern: RegExp;
  intent: NLPIntent;
  entities: NLPEntityType[];
  examples: string[];
  confidence: number;
  usageCount: number;
  lastUsed: Date;
}

export interface NLPSettings {
  userId: string;
  language: NLPLanguage;
  autoDetectLanguage: boolean;
  enableLearning: boolean;
  confidenceThreshold: number;
  enableSuggestions: boolean;
  enableContextualParsing: boolean;
  customPatterns: NLPPattern[];
  lastUpdated: Date;
}

// Storage keys for NLP data
const NLP_STORAGE_KEYS = {
  SETTINGS: 'nlp_settings',
  PATTERNS: 'nlp_patterns',
  HISTORY: 'nlp_history',
  CUSTOM_PATTERNS: 'nlp_custom_patterns',
  LANGUAGE_MODELS: 'nlp_language_models',
};

export class NaturalLanguageProcessingService {
  private static instance: NaturalLanguageProcessingService;
  private settings: NLPSettings | null = null;
  private patterns: NLPPattern[] = [];
  private languageModels: Map<NLPLanguage, any> = new Map();

  // Default patterns for common expense phrases
  private readonly DEFAULT_PATTERNS: NLPPattern[] = [
    {
      id: 'expense_basic',
      pattern: /(?:i\s+)?(?:spent|paid|bought|purchased)\s+(\$?\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:on|for)\s*(.+)/i,
      intent: 'create_expense',
      entities: ['amount', 'currency', 'description'],
      examples: ['I spent $20 on lunch', 'Paid $15 for coffee', 'Bought $50 groceries'],
      confidence: 0.9,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'expense_with_person',
      pattern: /(?:i\s+)?(?:spent|paid|bought|purchased)\s+(\$?\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:on|for)\s*(.+?)\s+(?:with|and)\s+([A-Z][a-z]+)/i,
      intent: 'create_split_expense',
      entities: ['amount', 'currency', 'description', 'person'],
      examples: ['I spent $20 on lunch with John', 'Paid $30 for dinner with Sarah'],
      confidence: 0.95,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'expense_with_merchant',
      pattern: /(?:i\s+)?(?:spent|paid|bought|purchased)\s+(\$?\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:at|from)\s+([A-Z][a-z\s]+)/i,
      intent: 'create_expense',
      entities: ['amount', 'currency', 'merchant'],
      examples: ['I spent $25 at Starbucks', 'Paid $40 from Amazon'],
      confidence: 0.9,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'expense_with_category',
      pattern: /(?:i\s+)?(?:spent|paid|bought|purchased)\s+(\$?\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:on|for)\s+(food|transportation|entertainment|shopping|utilities|healthcare|education|other)/i,
      intent: 'create_expense',
      entities: ['amount', 'currency', 'category'],
      examples: ['I spent $20 on food', 'Paid $50 for transportation'],
      confidence: 0.9,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'split_expense_equal',
      pattern: /(?:split|divide)\s+(\$?\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)?\s*(?:between|among)\s+(\d+)\s*(?:people|friends?)/i,
      intent: 'create_split_expense',
      entities: ['amount', 'currency', 'split_method'],
      examples: ['Split $60 between 3 people', 'Divide $100 among 4 friends'],
      confidence: 0.9,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'add_friend',
      pattern: /(?:add|invite)\s+(?:friend|buddy)\s+([A-Z][a-z]+)/i,
      intent: 'add_friend',
      entities: ['person'],
      examples: ['Add friend John', 'Invite buddy Sarah'],
      confidence: 0.9,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'create_group',
      pattern: /(?:create|make)\s+(?:group|team)\s+(?:called|named)\s+(.+)/i,
      intent: 'create_group',
      entities: ['description'],
      examples: ['Create group called Roommates', 'Make team named Work Friends'],
      confidence: 0.9,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'add_chore',
      pattern: /(?:add|create)\s+(?:chore|task)\s+(?:called|named)\s+(.+)/i,
      intent: 'add_chore',
      entities: ['description'],
      examples: ['Add chore called dishes', 'Create task named vacuum'],
      confidence: 0.9,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'start_ride',
      pattern: /(?:start|begin)\s+(?:ride|trip)\s+(?:to|from)\s+(.+)/i,
      intent: 'start_ride',
      entities: ['location'],
      examples: ['Start ride to airport', 'Begin trip from downtown'],
      confidence: 0.9,
      usageCount: 0,
      lastUsed: new Date(),
    },
    {
      id: 'get_balance',
      pattern: /(?:what|how\s+much)\s+(?:do\s+i\s+)?(?:owe|balance|money)/i,
      intent: 'get_balance',
      entities: [],
      examples: ['What do I owe?', 'How much balance?', 'Money?'],
      confidence: 0.8,
      usageCount: 0,
      lastUsed: new Date(),
    },
  ];

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): NaturalLanguageProcessingService {
    if (!NaturalLanguageProcessingService.instance) {
      NaturalLanguageProcessingService.instance = new NaturalLanguageProcessingService();
    }
    return NaturalLanguageProcessingService.instance;
  }

  /**
   * Initialize the NLP service
   */
  private async initializeService(): Promise<void> {
    try {
      await this.loadSettings();
      await this.loadPatterns();
      await this.loadLanguageModels();
    } catch (error) {
      console.error('❌ Failed to initialize NLP service:', error);
    }
  }

  /**
   * Process natural language text
   */
  public async processText(
    text: string,
    userId: string,
    context?: any
  ): Promise<NLPResult> {
    try {
      if (!text || !userId) {
        throw new Error('Text and user ID are required');
      }

      const startTime = Date.now();
      const language = await this.detectLanguage(text);
      
      // Find matching pattern
      const matchedPattern = await this.findMatchingPattern(text);
      
      if (!matchedPattern) {
        return {
          success: false,
          text,
          intent: 'unknown',
          confidence: 0,
          entities: [],
          structuredData: {},
          suggestions: this.generateSuggestions(text),
          error: 'No matching pattern found',
          metadata: {
            timestamp: new Date(),
            userId,
            language,
            processingTime: Date.now() - startTime,
          },
        };
      }

      // Extract entities
      const entities = await this.extractEntities(text, matchedPattern);
      
      // Build structured data
      const structuredData = await this.buildStructuredData(entities, context);
      
      // Update pattern usage
      await this.updatePatternUsage(matchedPattern.id);

      const result: NLPResult = {
        success: true,
        text,
        intent: matchedPattern.intent,
        confidence: matchedPattern.confidence,
        entities,
        structuredData,
        suggestions: this.generateSuggestions(text, matchedPattern.intent),
        metadata: {
          timestamp: new Date(),
          userId,
          language,
          processingTime: Date.now() - startTime,
        },
      };

      // Save to history
      await this.saveToHistory(result);

      // Log to Firebase
      await this.logNLPResult(result);

      return result;
    } catch (error: any) {
      console.error('❌ Failed to process text:', error);
      
      return {
        success: false,
        text,
        intent: 'unknown',
        confidence: 0,
        entities: [],
        structuredData: {},
        suggestions: this.generateSuggestions(text),
        error: error.message || 'Text processing failed',
        metadata: {
          timestamp: new Date(),
          userId,
          language: 'en',
          processingTime: 0,
        },
      };
    }
  }

  /**
   * Find matching pattern for text
   */
  private async findMatchingPattern(text: string): Promise<NLPPattern | null> {
    try {
      const allPatterns = [...this.DEFAULT_PATTERNS, ...this.patterns];
      
      for (const pattern of allPatterns) {
        if (pattern.pattern.test(text)) {
          return pattern;
        }
      }
      
      return null;
    } catch (error: any) {
      console.error('❌ Failed to find matching pattern:', error);
      return null;
    }
  }

  /**
   * Extract entities from text using pattern
   */
  private async extractEntities(text: string, pattern: NLPPattern): Promise<NLPEntity[]> {
    try {
      const entities: NLPEntity[] = [];
      const match = text.match(pattern.pattern);
      
      if (!match) {
        return entities;
      }

      // Extract amount
      if (pattern.entities.includes('amount')) {
        const amountMatch = text.match(/(\$?\d+(?:\.\d{2})?)/);
        if (amountMatch) {
          entities.push({
            type: 'amount',
            value: parseFloat(amountMatch[1].replace('$', '')),
            confidence: 0.9,
            startIndex: amountMatch.index || 0,
            endIndex: (amountMatch.index || 0) + amountMatch[0].length,
            text: amountMatch[0],
          });
        }
      }

      // Extract currency
      if (pattern.entities.includes('currency')) {
        const currencyMatch = text.match(/(dollars?|dollar|\$)/i);
        if (currencyMatch) {
          entities.push({
            type: 'currency',
            value: 'USD',
            confidence: 0.9,
            startIndex: currencyMatch.index || 0,
            endIndex: (currencyMatch.index || 0) + currencyMatch[0].length,
            text: currencyMatch[0],
          });
        }
      }

      // Extract person
      if (pattern.entities.includes('person')) {
        const personMatch = text.match(/(?:with|and)\s+([A-Z][a-z]+)/i);
        if (personMatch) {
          entities.push({
            type: 'person',
            value: personMatch[1],
            confidence: 0.9,
            startIndex: personMatch.index || 0,
            endIndex: (personMatch.index || 0) + personMatch[0].length,
            text: personMatch[0],
          });
        }
      }

      // Extract category
      if (pattern.entities.includes('category')) {
        const categories = ['food', 'transportation', 'entertainment', 'shopping', 'utilities', 'healthcare', 'education', 'other'];
        for (const category of categories) {
          if (text.toLowerCase().includes(category)) {
            entities.push({
              type: 'category',
              value: category,
              confidence: 0.9,
              startIndex: text.toLowerCase().indexOf(category),
              endIndex: text.toLowerCase().indexOf(category) + category.length,
              text: category,
            });
            break;
          }
        }
      }

      // Extract merchant
      if (pattern.entities.includes('merchant')) {
        const merchantMatch = text.match(/(?:at|from)\s+([A-Z][a-z\s]+)/i);
        if (merchantMatch) {
          entities.push({
            type: 'merchant',
            value: merchantMatch[1].trim(),
            confidence: 0.9,
            startIndex: merchantMatch.index || 0,
            endIndex: (merchantMatch.index || 0) + merchantMatch[0].length,
            text: merchantMatch[0],
          });
        }
      }

      // Extract description
      if (pattern.entities.includes('description')) {
        const descriptionMatch = text.match(/(?:on|for)\s+(.+?)(?:\s+(?:with|and)\s+[A-Z][a-z]+|\s+(?:at|from)\s+[A-Z][a-z\s]+|$)/i);
        if (descriptionMatch) {
          entities.push({
            type: 'description',
            value: descriptionMatch[1].trim(),
            confidence: 0.8,
            startIndex: descriptionMatch.index || 0,
            endIndex: (descriptionMatch.index || 0) + descriptionMatch[0].length,
            text: descriptionMatch[0],
          });
        }
      }

      return entities;
    } catch (error: any) {
      console.error('❌ Failed to extract entities:', error);
      return [];
    }
  }

  /**
   * Build structured data from entities
   */
  private async buildStructuredData(entities: NLPEntity[], context?: any): Promise<any> {
    try {
      const structuredData: any = {};

      for (const entity of entities) {
        switch (entity.type) {
          case 'amount':
            structuredData.amount = entity.value;
            break;
          case 'currency':
            structuredData.currency = entity.value;
            break;
          case 'category':
            structuredData.category = entity.value;
            break;
          case 'person':
            structuredData.person = entity.value;
            break;
          case 'merchant':
            structuredData.merchant = entity.value;
            break;
          case 'description':
            structuredData.description = entity.value;
            break;
          case 'location':
            structuredData.location = entity.value;
            break;
          case 'date':
            structuredData.date = entity.value;
            break;
          case 'time':
            structuredData.time = entity.value;
            break;
          case 'payment_method':
            structuredData.paymentMethod = entity.value;
            break;
          case 'split_method':
            structuredData.splitMethod = entity.value;
            break;
        }
      }

      // Set defaults
      if (!structuredData.currency) {
        structuredData.currency = 'USD';
      }

      if (!structuredData.date) {
        structuredData.date = new Date();
      }

      return structuredData;
    } catch (error: any) {
      console.error('❌ Failed to build structured data:', error);
      return {};
    }
  }

  /**
   * Detect language of text
   */
  private async detectLanguage(text: string): Promise<NLPLanguage> {
    try {
      // Simple language detection based on common words
      const languageIndicators = {
        en: ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'],
        es: ['el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'es', 'se', 'no', 'te', 'lo'],
        fr: ['le', 'de', 'et', 'à', 'un', 'il', 'être', 'et', 'en', 'avoir', 'que', 'pour'],
        de: ['der', 'die', 'und', 'in', 'den', 'von', 'zu', 'das', 'mit', 'sich', 'des', 'auf'],
      };

      const words = text.toLowerCase().split(/\s+/);
      const scores: Record<string, number> = {};

      for (const [lang, indicators] of Object.entries(languageIndicators)) {
        scores[lang] = 0;
        for (const word of words) {
          if (indicators.includes(word)) {
            scores[lang]++;
          }
        }
      }

      const detectedLang = Object.keys(scores).reduce((a, b) => scores[a] > scores[b] ? a : b);
      return detectedLang as NLPLanguage || 'en';
    } catch (error: any) {
      console.error('❌ Failed to detect language:', error);
      return 'en';
    }
  }

  /**
   * Generate suggestions based on text and intent
   */
  private generateSuggestions(text: string, intent?: NLPIntent): string[] {
    try {
      const suggestions: string[] = [];

      if (intent === 'create_expense') {
        suggestions.push('Add receipt photo', 'Set reminder', 'Add to budget', 'Split with friends');
      } else if (intent === 'create_split_expense') {
        suggestions.push('Equal split', 'Custom amounts', 'Percentage split', 'Add more people');
      } else if (intent === 'add_friend') {
        suggestions.push('Send invitation', 'Add phone number', 'Add email', 'Create group');
      } else if (intent === 'create_group') {
        suggestions.push('Add members', 'Set permissions', 'Create rules', 'Add description');
      } else {
        suggestions.push('Try: "I spent $20 on lunch"', 'Try: "Split $60 between 3 people"', 'Try: "Add friend John"');
      }

      return suggestions;
    } catch (error: any) {
      console.error('❌ Failed to generate suggestions:', error);
      return ['Try rephrasing your request'];
    }
  }

  /**
   * Update pattern usage statistics
   */
  private async updatePatternUsage(patternId: string): Promise<void> {
    try {
      const pattern = this.patterns.find(p => p.id === patternId) || 
                     this.DEFAULT_PATTERNS.find(p => p.id === patternId);
      
      if (pattern) {
        pattern.usageCount++;
        pattern.lastUsed = new Date();
      }
    } catch (error: any) {
      console.error('❌ Failed to update pattern usage:', error);
    }
  }

  /**
   * Save result to history
   */
  private async saveToHistory(result: NLPResult): Promise<void> {
    try {
      const userId = result.metadata.userId;
      const historyKey = `${NLP_STORAGE_KEYS.HISTORY}_${userId}`;
      
      const existingHistory = await AsyncStorage.getItem(historyKey);
      const history = existingHistory ? JSON.parse(existingHistory) : [];
      
      history.unshift(result);
      
      // Keep only recent items
      if (history.length > 100) {
        history.splice(100);
      }
      
      await AsyncStorage.setItem(historyKey, JSON.stringify(history));
    } catch (error: any) {
      console.error('❌ Failed to save to history:', error);
    }
  }

  /**
   * Log NLP result to Firebase
   */
  private async logNLPResult(result: NLPResult): Promise<void> {
    try {
      const logRef = doc(db, 'nlpLogs', `${result.metadata.userId}_${Date.now()}`);
      await setDoc(logRef, {
        userId: result.metadata.userId,
        result,
        timestamp: serverTimestamp(),
      });
    } catch (error: any) {
      console.error('❌ Failed to log NLP result:', error);
    }
  }

  /**
   * Get NLP history
   */
  public async getNLPHistory(userId: string, limit: number = 20): Promise<NLPResult[]> {
    try {
      const historyKey = `${NLP_STORAGE_KEYS.HISTORY}_${userId}`;
      const historyJson = await AsyncStorage.getItem(historyKey);
      
      if (historyJson) {
        const history = JSON.parse(historyJson);
        return history.slice(0, limit);
      }
      
      return [];
    } catch (error: any) {
      console.error('❌ Failed to get NLP history:', error);
      return [];
    }
  }

  /**
   * Update NLP settings
   */
  public async updateNLPSettings(userId: string, updates: Partial<NLPSettings>): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      if (!this.settings) {
        await this.loadSettings();
      }

      const updatedSettings: NLPSettings = {
        ...this.settings!,
        ...updates,
        userId,
        lastUpdated: new Date(),
      };

      // Save to Firebase
      const settingsRef = doc(db, 'nlpSettings', userId);
      await setDoc(settingsRef, {
        ...updatedSettings,
        lastUpdated: serverTimestamp(),
      });

      // Save to local storage
      await AsyncStorage.setItem(NLP_STORAGE_KEYS.SETTINGS, JSON.stringify(updatedSettings));

      this.settings = updatedSettings;

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update NLP settings:', error);
      return false;
    }
  }

  /**
   * Get NLP settings
   */
  public async getNLPSettings(): Promise<NLPSettings | null> {
    try {
      if (!this.settings) {
        await this.loadSettings();
      }
      return this.settings;
    } catch (error: any) {
      console.error('❌ Failed to get NLP settings:', error);
      return null;
    }
  }

  /**
   * Add custom pattern
   */
  public async addCustomPattern(userId: string, pattern: Omit<NLPPattern, 'id' | 'usageCount' | 'lastUsed'>): Promise<boolean> {
    try {
      if (!userId || !pattern.pattern) {
        return false;
      }

      const customPattern: NLPPattern = {
        ...pattern,
        id: `custom_${Date.now()}`,
        usageCount: 0,
        lastUsed: new Date(),
      };

      this.patterns.push(customPattern);

      // Save to storage
      await AsyncStorage.setItem(`${NLP_STORAGE_KEYS.CUSTOM_PATTERNS}_${userId}`, JSON.stringify(this.patterns));

      return true;
    } catch (error: any) {
      console.error('❌ Failed to add custom pattern:', error);
      return false;
    }
  }

  /**
   * Load settings from storage
   */
  private async loadSettings(): Promise<void> {
    try {
      const settingsJson = await AsyncStorage.getItem(NLP_STORAGE_KEYS.SETTINGS);
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      } else {
        // Create default settings
        this.settings = {
          userId: '',
          language: 'en',
          autoDetectLanguage: true,
          enableLearning: true,
          confidenceThreshold: 0.7,
          enableSuggestions: true,
          enableContextualParsing: true,
          customPatterns: [],
          lastUpdated: new Date(),
        };
      }
    } catch (error: any) {
      console.error('❌ Failed to load NLP settings:', error);
      this.settings = null;
    }
  }

  /**
   * Load patterns from storage
   */
  private async loadPatterns(): Promise<void> {
    try {
      const patternsJson = await AsyncStorage.getItem(NLP_STORAGE_KEYS.PATTERNS);
      if (patternsJson) {
        this.patterns = JSON.parse(patternsJson);
      }
    } catch (error: any) {
      console.error('❌ Failed to load patterns:', error);
      this.patterns = [];
    }
  }

  /**
   * Load language models from storage
   */
  private async loadLanguageModels(): Promise<void> {
    try {
      // Mock implementation - would load actual language models
      this.languageModels.set('en', {});
      this.languageModels.set('es', {});
      this.languageModels.set('fr', {});
      this.languageModels.set('de', {});
    } catch (error: any) {
      console.error('❌ Failed to load language models:', error);
    }
  }

  /**
   * Clear NLP data
   */
  public async clearNLPData(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${NLP_STORAGE_KEYS.HISTORY}_${userId}`);
      await AsyncStorage.removeItem(`${NLP_STORAGE_KEYS.CUSTOM_PATTERNS}_${userId}`);
    } catch (error: any) {
      console.error('❌ Failed to clear NLP data:', error);
    }
  }
}

// Export singleton instance
export const naturalLanguageProcessingService = NaturalLanguageProcessingService.getInstance();
