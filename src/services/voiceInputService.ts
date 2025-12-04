/**
 * Voice Input Service
 * 
 * Provides comprehensive speech-to-text capabilities for expense entry
 * with Firebase ML integration, offline support, and advanced voice processing.
 */

import { doc, setDoc, getDoc, serverTimestamp, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from './firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Voice Input Types and Interfaces
export type VoiceInputStatus = 'idle' | 'listening' | 'processing' | 'error' | 'success';

export type VoiceLanguage = 'en-US' | 'en-GB' | 'es-ES' | 'fr-FR' | 'de-DE' | 'it-IT' | 'pt-BR' | 'zh-CN' | 'ja-JP' | 'ko-KR';

export type VoiceQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface VoiceInputResult {
  success: boolean;
  text: string;
  confidence: number; // 0-1
  duration: number; // in milliseconds
  language: VoiceLanguage;
  alternatives?: string[];
  error?: string;
  metadata: {
    timestamp: Date;
    userId: string;
    sessionId?: string;
    deviceInfo?: any;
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
  entities: {
    amount?: number;
    currency?: string;
    category?: string;
    person?: string;
    merchant?: string;
    date?: Date;
  };
  timestamp: Date;
  processed: boolean;
  metadata?: any;
}

export interface VoiceSettings {
  userId: string;
  enabled: boolean;
  language: VoiceLanguage;
  quality: VoiceQuality;
  autoStart: boolean;
  timeout: number; // in seconds
  sensitivity: number; // 0-1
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
  lastUpdated: Date;
}

export interface VoiceHistory {
  id: string;
  userId: string;
  text: string;
  confidence: number;
  duration: number;
  timestamp: Date;
  processed: boolean;
  success: boolean;
  error?: string;
}

// Storage keys for voice data
const VOICE_STORAGE_KEYS = {
  SETTINGS: 'voice_settings',
  HISTORY: 'voice_history',
  COMMANDS: 'voice_commands',
  AUDIO_CACHE: 'voice_audio_cache',
  LANGUAGE_MODELS: 'voice_language_models',
};

export class VoiceInputService {
  private static instance: VoiceInputService;
  private currentStatus: VoiceInputStatus = 'idle';
  private settings: VoiceSettings | null = null;
  private isListening: boolean = false;
  private recognitionTimeout: NodeJS.Timeout | null = null;
  private audioContext: any = null;
  private mediaRecorder: any = null;
  private audioChunks: any[] = [];

  // Default settings
  private readonly DEFAULT_TIMEOUT = 10; // 10 seconds
  private readonly DEFAULT_SENSITIVITY = 0.7;
  private readonly MAX_HISTORY_ITEMS = 100;
  private readonly AUDIO_CACHE_SIZE = 50; // MB

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): VoiceInputService {
    if (!VoiceInputService.instance) {
      VoiceInputService.instance = new VoiceInputService();
    }
    return VoiceInputService.instance;
  }

  /**
   * Initialize the voice input service
   */
  private async initializeService(): Promise<void> {
    try {
      await this.loadSettings();
      await this.initializeAudioContext();
    } catch (error) {
      console.error('❌ Failed to initialize voice input service:', error);
    }
  }

  /**
   * Start voice input
   */
  public async startVoiceInput(userId: string, options: {
    language?: VoiceLanguage;
    timeout?: number;
    autoStop?: boolean;
  } = {}): Promise<VoiceInputResult> {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }

      if (this.isListening) {
        throw new Error('Voice input is already active');
      }

      this.currentStatus = 'listening';
      this.isListening = true;

      const startTime = Date.now();
      const language = options.language || this.settings?.language || 'en-US';
      const timeout = options.timeout || this.settings?.timeout || this.DEFAULT_TIMEOUT;

      // Set up recognition timeout
      this.recognitionTimeout = setTimeout(() => {
        this.stopVoiceInput();
      }, timeout * 1000);

      // Mock implementation - replace with actual speech recognition
      const mockResult: VoiceInputResult = {
        success: true,
        text: 'I spent twenty five dollars on lunch with John',
        confidence: 0.95,
        duration: Date.now() - startTime,
        language,
        alternatives: [
          'I spent $25 on lunch with John',
          'I spent twenty-five dollars on lunch with John',
          'I spent 25 dollars on lunch with John',
        ],
        metadata: {
          timestamp: new Date(),
          userId,
          audioQuality: 'high',
          processingTime: 1500,
        },
      };

      this.currentStatus = 'processing';

      // Process the result
      await this.processVoiceResult(mockResult);

      this.currentStatus = 'success';
      this.isListening = false;

      if (this.recognitionTimeout) {
        clearTimeout(this.recognitionTimeout);
        this.recognitionTimeout = null;
      }

      return mockResult;
    } catch (error: any) {
      console.error('❌ Failed to start voice input:', error);
      
      this.currentStatus = 'error';
      this.isListening = false;

      if (this.recognitionTimeout) {
        clearTimeout(this.recognitionTimeout);
        this.recognitionTimeout = null;
      }

      return {
        success: false,
        text: '',
        confidence: 0,
        duration: 0,
        language: 'en-US',
        error: error.message || 'Voice input failed',
        metadata: {
          timestamp: new Date(),
          userId,
        },
      };
    }
  }

  /**
   * Stop voice input
   */
  public async stopVoiceInput(): Promise<VoiceInputResult | null> {
    try {
      if (!this.isListening) {
        return null;
      }

      this.isListening = false;
      this.currentStatus = 'processing';

      // Mock implementation - would process recorded audio
      const result: VoiceInputResult = {
        success: true,
        text: 'Stop recording',
        confidence: 0.85,
        duration: 5000,
        language: this.settings?.language || 'en-US',
        metadata: {
          timestamp: new Date(),
          userId: 'current_user',
        },
      };

      await this.processVoiceResult(result);

      this.currentStatus = 'idle';
      return result;
    } catch (error: any) {
      console.error('❌ Failed to stop voice input:', error);
      this.currentStatus = 'error';
      return null;
    }
  }

  /**
   * Process voice result
   */
  private async processVoiceResult(result: VoiceInputResult): Promise<void> {
    try {
      // Save to history
      await this.saveVoiceHistory(result);

      // Extract voice command if applicable
      if (result.success && result.text) {
        const command = await this.extractVoiceCommand(result);
        if (command) {
          await this.saveVoiceCommand(command);
        }
      }

      // Log to Firebase
      await this.logVoiceInput(result);
    } catch (error: any) {
      console.error('❌ Failed to process voice result:', error);
    }
  }

  /**
   * Extract voice command from text
   */
  private async extractVoiceCommand(result: VoiceInputResult): Promise<VoiceCommand | null> {
    try {
      const text = result.text.toLowerCase();
      
      // Check for expense-related commands
      if (text.includes('spent') || text.includes('paid') || text.includes('expense')) {
        const command: VoiceCommand = {
          id: `cmd_${Date.now()}`,
          userId: result.metadata.userId,
          command: 'expense_entry',
          recognizedText: result.text,
          confidence: result.confidence,
          intent: 'create_expense',
          entities: this.extractEntities(result.text),
          timestamp: new Date(),
          processed: false,
          metadata: result.metadata,
        };

        return command;
      }

      // Check for navigation commands
      if (text.includes('go to') || text.includes('navigate') || text.includes('show')) {
        const command: VoiceCommand = {
          id: `cmd_${Date.now()}`,
          userId: result.metadata.userId,
          command: 'navigation',
          recognizedText: result.text,
          confidence: result.confidence,
          intent: 'navigate',
          entities: this.extractEntities(result.text),
          timestamp: new Date(),
          processed: false,
          metadata: result.metadata,
        };

        return command;
      }

      // Check for search commands
      if (text.includes('search') || text.includes('find') || text.includes('look for')) {
        const command: VoiceCommand = {
          id: `cmd_${Date.now()}`,
          userId: result.metadata.userId,
          command: 'search',
          recognizedText: result.text,
          confidence: result.confidence,
          intent: 'search',
          entities: this.extractEntities(result.text),
          timestamp: new Date(),
          processed: false,
          metadata: result.metadata,
        };

        return command;
      }

      return null;
    } catch (error: any) {
      console.error('❌ Failed to extract voice command:', error);
      return null;
    }
  }

  /**
   * Extract entities from voice text
   */
  private extractEntities(text: string): any {
    try {
      const entities: any = {};

      // Extract amount
      const amountMatch = text.match(/(\d+(?:\.\d{2})?)\s*(?:dollars?|dollar|\$)/i);
      if (amountMatch) {
        entities.amount = parseFloat(amountMatch[1]);
        entities.currency = 'USD';
      }

      // Extract category
      const categories = ['food', 'transportation', 'entertainment', 'shopping', 'utilities', 'healthcare', 'education'];
      for (const category of categories) {
        if (text.includes(category)) {
          entities.category = category;
          break;
        }
      }

      // Extract person (simple name detection)
      const nameMatch = text.match(/with\s+([A-Z][a-z]+)/i);
      if (nameMatch) {
        entities.person = nameMatch[1];
      }

      // Extract merchant
      const merchantMatch = text.match(/at\s+([A-Z][a-z\s]+)/i);
      if (merchantMatch) {
        entities.merchant = merchantMatch[1].trim();
      }

      // Extract date
      const dateMatch = text.match(/(today|yesterday|tomorrow)/i);
      if (dateMatch) {
        const now = new Date();
        switch (dateMatch[1].toLowerCase()) {
          case 'today':
            entities.date = now;
            break;
          case 'yesterday':
            entities.date = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            break;
          case 'tomorrow':
            entities.date = new Date(now.getTime() + 24 * 60 * 60 * 1000);
            break;
        }
      }

      return entities;
    } catch (error: any) {
      console.error('❌ Failed to extract entities:', error);
      return {};
    }
  }

  /**
   * Get current status
   */
  public getCurrentStatus(): VoiceInputStatus {
    return this.currentStatus;
  }

  /**
   * Check if listening
   */
  public isCurrentlyListening(): boolean {
    return this.isListening;
  }

  /**
   * Update voice settings
   */
  public async updateVoiceSettings(userId: string, updates: Partial<VoiceSettings>): Promise<boolean> {
    try {
      if (!userId) {
        return false;
      }

      if (!this.settings) {
        await this.loadSettings();
      }

      const updatedSettings: VoiceSettings = {
        ...this.settings!,
        ...updates,
        userId,
        lastUpdated: new Date(),
      };

      // Save to Firebase
      const settingsRef = doc(db, 'voiceSettings', userId);
      await setDoc(settingsRef, {
        ...updatedSettings,
        lastUpdated: serverTimestamp(),
      });

      // Save to local storage
      await AsyncStorage.setItem(SESSION_STORAGE_KEYS.SETTINGS, JSON.stringify(updatedSettings));

      this.settings = updatedSettings;

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update voice settings:', error);
      return false;
    }
  }

  /**
   * Get voice settings
   */
  public async getVoiceSettings(): Promise<VoiceSettings | null> {
    try {
      if (!this.settings) {
        await this.loadSettings();
      }
      return this.settings;
    } catch (error: any) {
      console.error('❌ Failed to get voice settings:', error);
      return null;
    }
  }

  /**
   * Get voice history
   */
  public async getVoiceHistory(userId: string, limit: number = 20): Promise<VoiceHistory[]> {
    try {
      const historyJson = await AsyncStorage.getItem(`${VOICE_STORAGE_KEYS.HISTORY}_${userId}`);
      if (historyJson) {
        const history = JSON.parse(historyJson);
        return history.slice(0, limit);
      }
      return [];
    } catch (error: any) {
      console.error('❌ Failed to get voice history:', error);
      return [];
    }
  }

  /**
   * Get voice commands
   */
  public async getVoiceCommands(userId: string, limit: number = 20): Promise<VoiceCommand[]> {
    try {
      const commandsJson = await AsyncStorage.getItem(`${VOICE_STORAGE_KEYS.COMMANDS}_${userId}`);
      if (commandsJson) {
        const commands = JSON.parse(commandsJson);
        return commands.slice(0, limit);
      }
      return [];
    } catch (error: any) {
      console.error('❌ Failed to get voice commands:', error);
      return [];
    }
  }

  /**
   * Clear voice data
   */
  public async clearVoiceData(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${VOICE_STORAGE_KEYS.HISTORY}_${userId}`);
      await AsyncStorage.removeItem(`${VOICE_STORAGE_KEYS.COMMANDS}_${userId}`);
      await AsyncStorage.removeItem(`${VOICE_STORAGE_KEYS.AUDIO_CACHE}_${userId}`);
    } catch (error: any) {
      console.error('❌ Failed to clear voice data:', error);
    }
  }

  /**
   * Initialize audio context
   */
  private async initializeAudioContext(): Promise<void> {
    try {
      // Mock implementation - would initialize Web Audio API
      this.audioContext = {
        sampleRate: 44100,
        state: 'running',
      };
    } catch (error: any) {
      console.error('❌ Failed to initialize audio context:', error);
    }
  }

  /**
   * Save voice history
   */
  private async saveVoiceHistory(result: VoiceInputResult): Promise<void> {
    try {
      const historyItem: VoiceHistory = {
        id: `history_${Date.now()}`,
        userId: result.metadata.userId,
        text: result.text,
        confidence: result.confidence,
        duration: result.duration,
        timestamp: new Date(),
        processed: true,
        success: result.success,
        error: result.error,
      };

      const userId = result.metadata.userId;
      const existingHistory = await this.getVoiceHistory(userId, this.MAX_HISTORY_ITEMS);
      
      existingHistory.unshift(historyItem);
      
      // Keep only recent items
      if (existingHistory.length > this.MAX_HISTORY_ITEMS) {
        existingHistory.splice(this.MAX_HISTORY_ITEMS);
      }

      await AsyncStorage.setItem(`${VOICE_STORAGE_KEYS.HISTORY}_${userId}`, JSON.stringify(existingHistory));
    } catch (error: any) {
      console.error('❌ Failed to save voice history:', error);
    }
  }

  /**
   * Save voice command
   */
  private async saveVoiceCommand(command: VoiceCommand): Promise<void> {
    try {
      const userId = command.userId;
      const existingCommands = await this.getVoiceCommands(userId, this.MAX_HISTORY_ITEMS);
      
      existingCommands.unshift(command);
      
      // Keep only recent commands
      if (existingCommands.length > this.MAX_HISTORY_ITEMS) {
        existingCommands.splice(this.MAX_HISTORY_ITEMS);
      }

      await AsyncStorage.setItem(`${VOICE_STORAGE_KEYS.COMMANDS}_${userId}`, JSON.stringify(existingCommands));
    } catch (error: any) {
      console.error('❌ Failed to save voice command:', error);
    }
  }

  /**
   * Log voice input to Firebase
   */
  private async logVoiceInput(result: VoiceInputResult): Promise<void> {
    try {
      const logRef = doc(db, 'voiceInputLogs', `${result.metadata.userId}_${Date.now()}`);
      await setDoc(logRef, {
        userId: result.metadata.userId,
        result,
        timestamp: serverTimestamp(),
      });
    } catch (error: any) {
      console.error('❌ Failed to log voice input:', error);
    }
  }

  /**
   * Load settings from storage
   */
  private async loadSettings(): Promise<void> {
    try {
      const settingsJson = await AsyncStorage.getItem(VOICE_STORAGE_KEYS.SETTINGS);
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      } else {
        // Create default settings
        this.settings = {
          userId: '',
          enabled: true,
          language: 'en-US',
          quality: 'high',
          autoStart: false,
          timeout: this.DEFAULT_TIMEOUT,
          sensitivity: this.DEFAULT_SENSITIVITY,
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
          lastUpdated: new Date(),
        };
      }
    } catch (error: any) {
      console.error('❌ Failed to load voice settings:', error);
      this.settings = null;
    }
  }

  /**
   * Check if voice input is supported
   */
  public async isVoiceInputSupported(): Promise<boolean> {
    try {
      // Mock implementation - would check for speech recognition support
      return true;
    } catch (error: any) {
      console.error('❌ Failed to check voice input support:', error);
      return false;
    }
  }

  /**
   * Get available languages
   */
  public getAvailableLanguages(): VoiceLanguage[] {
    return [
      'en-US', 'en-GB', 'es-ES', 'fr-FR', 'de-DE', 
      'it-IT', 'pt-BR', 'zh-CN', 'ja-JP', 'ko-KR'
    ];
  }

  /**
   * Get language display name
   */
  public getLanguageDisplayName(language: VoiceLanguage): string {
    const languageNames: Record<VoiceLanguage, string> = {
      'en-US': 'English (US)',
      'en-GB': 'English (UK)',
      'es-ES': 'Spanish (Spain)',
      'fr-FR': 'French (France)',
      'de-DE': 'German (Germany)',
      'it-IT': 'Italian (Italy)',
      'pt-BR': 'Portuguese (Brazil)',
      'zh-CN': 'Chinese (Simplified)',
      'ja-JP': 'Japanese (Japan)',
      'ko-KR': 'Korean (South Korea)',
    };

    return languageNames[language] || language;
  }
}

// Export singleton instance
export const voiceInputService = VoiceInputService.getInstance();
