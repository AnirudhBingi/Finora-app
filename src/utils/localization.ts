import { getFirestore } from '../lib/firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc, addDoc, updateDoc } from 'firebase/firestore';
// import * as Localization from 'expo-localization'; // Temporarily disabled to fix Jimp error

const db = getFirestore();
export interface Language {
  code: string;
  name: string;
  nativeName: string;
  region: string;
  direction: 'ltr' | 'rtl';
  enabled: boolean;
  completeness: number; // 0-100
  lastUpdated: Date;
}

export interface Translation {
  key: string;
  value: string;
  context?: string;
  plural?: {
    zero?: string;
    one?: string;
    two?: string;
    few?: string;
    many?: string;
    other?: string;
  };
  variables?: string[];
  lastUpdated: Date;
}

export interface LocalizationSettings {
  userId: string;
  primaryLanguage: string;
  fallbackLanguage: string;
  autoDetectLanguage: boolean;
  enableRTL: boolean;
  dateFormat: string;
  timeFormat: string;
  numberFormat: string;
  currencyFormat: string;
  lastUpdated: Date;
}

export interface LocalizationStats {
  totalLanguages: number;
  enabledLanguages: number;
  totalTranslations: number;
  averageCompleteness: number;
  mostUsedLanguages: { language: string; users: number }[];
  translationProgress: { language: string; completeness: number }[];
  missingTranslations: { key: string; languages: string[] }[];
}

export interface LocalizationContext {
  language: string;
  region: string;
  currency: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  numberFormat: string;
  direction: 'ltr' | 'rtl';
}

class LocalizationService {
  private translations: Map<string, Map<string, Translation>> = new Map();
  private languages: Language[] = [];
  private currentLanguage: string = 'en';
  private fallbackLanguage: string = 'en';
  private localizationSettings: Map<string, LocalizationSettings> = new Map();

  constructor() {
    this.initializeLanguages();
    this.loadDefaultTranslations();
  }


  // Main method to get translated text
  async translate(
    key: string,
    options: {
      language?: string;
      variables?: { [key: string]: any };
      count?: number;
      context?: string;
    } = {}
  ): Promise<string> {
    try {
      if (!key) {
        return '';
      }

      const language = options.language || this.currentLanguage;
      const translation = await this.getTranslation(key, language, options.context);

      if (!translation) {
        // Try fallback language
        if (language !== this.fallbackLanguage) {
          const fallbackTranslation = await this.getTranslation(key, this.fallbackLanguage, options.context);
          if (fallbackTranslation) {
            return this.processTranslation(fallbackTranslation, options);
          }
        }

        // Return key if no translation found
        console.warn(`Translation missing for key: ${key} in language: ${language}`);
        return key;
      }

      return this.processTranslation(translation, options);
    } catch (error: any) {
      console.error('❌ Translation failed:', error);
      return key;
    }
  }

  // Get current language
  getCurrentLanguage(): string {
    return this.currentLanguage;
  }

  // Set current language
  async setCurrentLanguage(languageCode: string): Promise<boolean> {
    try {
      if (!languageCode) {
        return false;
      }

      const language = this.languages.find(l => l.code === languageCode);
      if (!language || !language.enabled) {
        return false;
      }

      this.currentLanguage = languageCode;
      await this.loadTranslations(languageCode);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to set current language:', error);
      return false;
    }
  }

  // Get available languages
  async getAvailableLanguages(): Promise<Language[]> {
    try {
      return this.languages.filter(language => language.enabled);
    } catch (error: any) {
      console.error('❌ Failed to get available languages:', error);
      return [];
    }
  }

  // Get all languages
  async getAllLanguages(): Promise<Language[]> {
    try {
      return this.languages;
    } catch (error: any) {
      console.error('❌ Failed to get all languages:', error);
      return [];
    }
  }

  // Get language by code
  async getLanguage(languageCode: string): Promise<Language | null> {
    try {
      if (!languageCode) {
        return null;
      }

      return this.languages.find(l => l.code === languageCode) || null;
    } catch (error: any) {
      console.error('❌ Failed to get language:', error);
      return null;
    }
  }

  // Add or update language
  async updateLanguage(language: Language): Promise<boolean> {
    try {
      if (!language || !language.code) {
        return false;
      }

      const existingIndex = this.languages.findIndex(l => l.code === language.code);
      if (existingIndex >= 0) {
        this.languages[existingIndex] = { ...language, lastUpdated: new Date() };
      } else {
        this.languages.push({ ...language, lastUpdated: new Date() });
      }

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update language:', error);
      return false;
    }
  }

  // Get translations for a language
  async getTranslations(languageCode: string): Promise<Translation[]> {
    try {
      if (!languageCode) {
        return [];
      }

      const languageTranslations = this.translations.get(languageCode);
      if (!languageTranslations) {
        await this.loadTranslations(languageCode);
        return Array.from(this.translations.get(languageCode)?.values() || []);
      }

      return Array.from(languageTranslations.values());
    } catch (error: any) {
      console.error('❌ Failed to get translations:', error);
      return [];
    }
  }

  // Add or update translation
  async updateTranslation(languageCode: string, translation: Translation): Promise<boolean> {
    try {
      if (!languageCode || !translation || !translation.key) {
        return false;
      }

      let languageTranslations = this.translations.get(languageCode);
      if (!languageTranslations) {
        languageTranslations = new Map();
        this.translations.set(languageCode, languageTranslations);
      }

      languageTranslations.set(translation.key, { ...translation, lastUpdated: new Date() });

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update translation:', error);
      return false;
    }
  }

  // Get localization settings for user
  async getLocalizationSettings(userId: string): Promise<LocalizationSettings | null> {
    try {
      if (!userId) {
        return null;
      }

      if (this.localizationSettings.has(userId)) {
        return this.localizationSettings.get(userId)!;
      }

      // Return default settings
      const defaultSettings: LocalizationSettings = {
        userId,
        primaryLanguage: this.currentLanguage,
        fallbackLanguage: this.fallbackLanguage,
        autoDetectLanguage: true,
        enableRTL: false,
        dateFormat: 'MM/DD/YYYY',
        timeFormat: '12h',
        numberFormat: 'en-US',
        currencyFormat: 'USD',
        lastUpdated: new Date(),
      };

      this.localizationSettings.set(userId, defaultSettings);
      return defaultSettings;
    } catch (error: any) {
      console.error('❌ Failed to get localization settings:', error);
      return null;
    }
  }

  // Update localization settings
  async updateLocalizationSettings(userId: string, settings: Partial<LocalizationSettings>): Promise<boolean> {
    try {
      if (!userId || !settings) {
        return false;
      }

      const currentSettings = await this.getLocalizationSettings(userId);
      if (!currentSettings) {
        return false;
      }

      const updatedSettings = { ...currentSettings, ...settings, lastUpdated: new Date() };
      this.localizationSettings.set(userId, updatedSettings);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update localization settings:', error);
      return false;
    }
  }

  // Get localization context
  async getLocalizationContext(languageCode?: string): Promise<LocalizationContext> {
    try {
      const language = languageCode || this.currentLanguage;
      const languageInfo = await this.getLanguage(language);

      return {
        language,
        region: languageInfo?.region || 'US',
        currency: this.getCurrencyForRegion(languageInfo?.region || 'US'),
        timezone: 'UTC', // Localization.timezone || 'UTC',
        dateFormat: this.getDateFormatForRegion(languageInfo?.region || 'US'),
        timeFormat: this.getTimeFormatForRegion(languageInfo?.region || 'US'),
        numberFormat: this.getNumberFormatForRegion(languageInfo?.region || 'US'),
        direction: languageInfo?.direction || 'ltr',
      };
    } catch (error: any) {
      console.error('❌ Failed to get localization context:', error);
      return {
        language: 'en',
        region: 'US',
        currency: 'USD',
        timezone: 'UTC',
        dateFormat: 'MM/DD/YYYY',
        timeFormat: '12h',
        numberFormat: 'en-US',
        direction: 'ltr',
      };
    }
  }

  // Format date
  async formatDate(date: Date, options: {
    language?: string;
    format?: string;
    timezone?: string;
  } = {}): Promise<string> {
    try {
      const language = options.language || this.currentLanguage;
      const format = options.format || this.getDateFormatForLanguage(language);
      const timezone = options.timezone || 'UTC'; // Localization.timezone;

      // Mock implementation - would use proper date formatting library
      return date.toLocaleDateString(language, {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch (error: any) {
      console.error('❌ Failed to format date:', error);
      return date.toISOString();
    }
  }

  // Format time
  async formatTime(date: Date, options: {
    language?: string;
    format?: string;
    timezone?: string;
  } = {}): Promise<string> {
    try {
      const language = options.language || this.currentLanguage;
      const format = options.format || this.getTimeFormatForLanguage(language);
      const timezone = options.timezone || 'UTC'; // Localization.timezone;

      // Mock implementation - would use proper time formatting library
      return date.toLocaleTimeString(language, {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: format === '12h',
      });
    } catch (error: any) {
      console.error('❌ Failed to format time:', error);
      return date.toISOString();
    }
  }

  // Format number
  async formatNumber(number: number, options: {
    language?: string;
    style?: 'decimal' | 'currency' | 'percent';
    currency?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  } = {}): Promise<string> {
    try {
      const language = options.language || this.currentLanguage;
      const style = options.style || 'decimal';

      // Mock implementation - would use proper number formatting library
      return number.toLocaleString(language, {
        style,
        currency: options.currency || 'USD',
        minimumFractionDigits: options.minimumFractionDigits || 0,
        maximumFractionDigits: options.maximumFractionDigits || 2,
      });
    } catch (error: any) {
      console.error('❌ Failed to format number:', error);
      return number.toString();
    }
  }

  // Format currency
  async formatCurrency(amount: number, options: {
    language?: string;
    currency?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  } = {}): Promise<string> {
    try {
      const language = options.language || this.currentLanguage;
      const currency = options.currency || this.getCurrencyForLanguage(language);

      return await this.formatNumber(amount, {
        language,
        style: 'currency',
        currency,
        minimumFractionDigits: options.minimumFractionDigits || 2,
        maximumFractionDigits: options.maximumFractionDigits || 2,
      });
    } catch (error: any) {
      console.error('❌ Failed to format currency:', error);
      return amount.toString();
    }
  }

  // Get localization statistics
  async getLocalizationStats(): Promise<LocalizationStats | null> {
    try {
      // Mock implementation - would calculate from actual data
      const stats: LocalizationStats = {
        totalLanguages: this.languages.length,
        enabledLanguages: this.languages.filter(l => l.enabled).length,
        totalTranslations: Array.from(this.translations.values()).reduce((sum, lang) => sum + lang.size, 0),
        averageCompleteness: this.languages.reduce((sum, l) => sum + l.completeness, 0) / this.languages.length,
        mostUsedLanguages: [
          { language: 'en', users: 1000 },
          { language: 'es', users: 500 },
          { language: 'fr', users: 300 },
        ],
        translationProgress: this.languages.map(l => ({
          language: l.code,
          completeness: l.completeness,
        })),
        missingTranslations: [
          { key: 'common.save', languages: ['fr', 'de'] },
          { key: 'common.cancel', languages: ['es'] },
        ],
      };

      return stats;
    } catch (error: any) {
      console.error('❌ Failed to get localization stats:', error);
      return null;
    }
  }

  // Auto-detect language
  async autoDetectLanguage(): Promise<string> {
    try {
      const deviceLanguage = 'en-US'; // Localization.locale;
      const languageCode = deviceLanguage.split('-')[0];

      const language = this.languages.find(l => l.code === languageCode && l.enabled);
      if (language) {
        return languageCode;
      }

      // Try to find a similar language
      const similarLanguage = this.languages.find(l => 
        l.code.startsWith(languageCode) && l.enabled
      );
      if (similarLanguage) {
        return similarLanguage.code;
      }

      return this.fallbackLanguage;
    } catch (error: any) {
      console.error('❌ Failed to auto-detect language:', error);
      return this.fallbackLanguage;
    }
  }

  // Private helper methods
  private async getTranslation(key: string, language: string, context?: string): Promise<Translation | null> {
    try {
      const languageTranslations = this.translations.get(language);
      if (!languageTranslations) {
        await this.loadTranslations(language);
        return this.translations.get(language)?.get(key) || null;
      }

      return languageTranslations.get(key) || null;
    } catch (error: any) {
      console.error('❌ Failed to get translation:', error);
      return null;
    }
  }

  private processTranslation(translation: Translation, options: any): string {
    try {
      let text = translation.value;

      // Handle pluralization
      if (options.count !== undefined && translation.plural) {
        const pluralForm = this.getPluralForm(options.count, translation.plural);
        if (pluralForm) {
          text = pluralForm;
        }
      }

      // Handle variables
      if (options.variables) {
        for (const [key, value] of Object.entries(options.variables)) {
          text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value));
        }
      }

      return text;
    } catch (error: any) {
      console.error('❌ Failed to process translation:', error);
      return translation.value;
    }
  }

  private getPluralForm(count: number, plural: any): string | null {
    try {
      if (count === 0 && plural.zero) return plural.zero;
      if (count === 1 && plural.one) return plural.one;
      if (count === 2 && plural.two) return plural.two;
      if (count >= 3 && count <= 10 && plural.few) return plural.few;
      if (count > 10 && plural.many) return plural.many;
      return plural.other || null;
    } catch (error: any) {
      console.error('❌ Failed to get plural form:', error);
      return null;
    }
  }

  private async loadTranslations(languageCode: string): Promise<void> {
    try {
      // Mock implementation - would load from Firestore
      const mockTranslations: Translation[] = [
        {
          key: 'common.save',
          value: 'Save',
          lastUpdated: new Date(),
        },
        {
          key: 'common.cancel',
          value: 'Cancel',
          lastUpdated: new Date(),
        },
        {
          key: 'common.delete',
          value: 'Delete',
          lastUpdated: new Date(),
        },
      ];

      const languageTranslations = new Map<string, Translation>();
      mockTranslations.forEach(translation => {
        languageTranslations.set(translation.key, translation);
      });

      this.translations.set(languageCode, languageTranslations);
    } catch (error: any) {
      console.error('❌ Failed to load translations:', error);
    }
  }

  private initializeLanguages(): void {
    this.languages = [
      {
        code: 'en',
        name: 'English',
        nativeName: 'English',
        region: 'US',
        direction: 'ltr',
        enabled: true,
        completeness: 100,
        lastUpdated: new Date(),
      },
      {
        code: 'es',
        name: 'Spanish',
        nativeName: 'Español',
        region: 'ES',
        direction: 'ltr',
        enabled: true,
        completeness: 85,
        lastUpdated: new Date(),
      },
      {
        code: 'fr',
        name: 'French',
        nativeName: 'Français',
        region: 'FR',
        direction: 'ltr',
        enabled: true,
        completeness: 80,
        lastUpdated: new Date(),
      },
      {
        code: 'de',
        name: 'German',
        nativeName: 'Deutsch',
        region: 'DE',
        direction: 'ltr',
        enabled: true,
        completeness: 75,
        lastUpdated: new Date(),
      },
      {
        code: 'ar',
        name: 'Arabic',
        nativeName: 'العربية',
        region: 'SA',
        direction: 'rtl',
        enabled: true,
        completeness: 70,
        lastUpdated: new Date(),
      },
      {
        code: 'zh',
        name: 'Chinese',
        nativeName: '中文',
        region: 'CN',
        direction: 'ltr',
        enabled: true,
        completeness: 65,
        lastUpdated: new Date(),
      },
      {
        code: 'ja',
        name: 'Japanese',
        nativeName: '日本語',
        region: 'JP',
        direction: 'ltr',
        enabled: true,
        completeness: 60,
        lastUpdated: new Date(),
      },
      {
        code: 'ko',
        name: 'Korean',
        nativeName: '한국어',
        region: 'KR',
        direction: 'ltr',
        enabled: true,
        completeness: 55,
        lastUpdated: new Date(),
      },
    ];
  }

  private loadDefaultTranslations(): void {
    // Load English translations by default
    this.loadTranslations('en');
  }

  private getCurrencyForRegion(region: string): string {
    const currencyMap: { [key: string]: string } = {
      'US': 'USD',
      'ES': 'EUR',
      'FR': 'EUR',
      'DE': 'EUR',
      'SA': 'SAR',
      'CN': 'CNY',
      'JP': 'JPY',
      'KR': 'KRW',
    };
    return currencyMap[region] || 'USD';
  }

  private getCurrencyForLanguage(language: string): string {
    const currencyMap: { [key: string]: string } = {
      'en': 'USD',
      'es': 'EUR',
      'fr': 'EUR',
      'de': 'EUR',
      'ar': 'SAR',
      'zh': 'CNY',
      'ja': 'JPY',
      'ko': 'KRW',
    };
    return currencyMap[language] || 'USD';
  }

  private getDateFormatForRegion(region: string): string {
    const dateFormatMap: { [key: string]: string } = {
      'US': 'MM/DD/YYYY',
      'ES': 'DD/MM/YYYY',
      'FR': 'DD/MM/YYYY',
      'DE': 'DD.MM.YYYY',
      'SA': 'DD/MM/YYYY',
      'CN': 'YYYY/MM/DD',
      'JP': 'YYYY/MM/DD',
      'KR': 'YYYY/MM/DD',
    };
    return dateFormatMap[region] || 'MM/DD/YYYY';
  }

  private getDateFormatForLanguage(language: string): string {
    const dateFormatMap: { [key: string]: string } = {
      'en': 'MM/DD/YYYY',
      'es': 'DD/MM/YYYY',
      'fr': 'DD/MM/YYYY',
      'de': 'DD.MM.YYYY',
      'ar': 'DD/MM/YYYY',
      'zh': 'YYYY/MM/DD',
      'ja': 'YYYY/MM/DD',
      'ko': 'YYYY/MM/DD',
    };
    return dateFormatMap[language] || 'MM/DD/YYYY';
  }

  private getTimeFormatForRegion(region: string): string {
    const timeFormatMap: { [key: string]: string } = {
      'US': '12h',
      'ES': '24h',
      'FR': '24h',
      'DE': '24h',
      'SA': '12h',
      'CN': '24h',
      'JP': '24h',
      'KR': '24h',
    };
    return timeFormatMap[region] || '12h';
  }

  private getTimeFormatForLanguage(language: string): string {
    const timeFormatMap: { [key: string]: string } = {
      'en': '12h',
      'es': '24h',
      'fr': '24h',
      'de': '24h',
      'ar': '12h',
      'zh': '24h',
      'ja': '24h',
      'ko': '24h',
    };
    return timeFormatMap[language] || '12h';
  }

  private getNumberFormatForRegion(region: string): string {
    const numberFormatMap: { [key: string]: string } = {
      'US': 'en-US',
      'ES': 'es-ES',
      'FR': 'fr-FR',
      'DE': 'de-DE',
      'SA': 'ar-SA',
      'CN': 'zh-CN',
      'JP': 'ja-JP',
      'KR': 'ko-KR',
    };
    return numberFormatMap[region] || 'en-US';
  }
}

export const localizationService = new LocalizationService();
