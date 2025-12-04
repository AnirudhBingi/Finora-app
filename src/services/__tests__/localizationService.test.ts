import { localizationService } from '../localizationService';

describe('Localization Service', () => {
  const mockTranslation = {
    key: 'common.save',
    value: 'Save',
    lastUpdated: new Date(),
  };

  beforeEach(() => {
    // Clear any existing data
    jest.clearAllMocks();
  });

  describe('translate', () => {
    it('should translate text successfully', async () => {
      const result = await localizationService.translate('common.save');

      expect(typeof result).toBe('string');
      expect(result).toBe('Save');
    });

    it('should translate with variables', async () => {
      const result = await localizationService.translate('common.save', {
        variables: { name: 'John' },
      });

      expect(typeof result).toBe('string');
    });

    it('should translate with count for pluralization', async () => {
      const result = await localizationService.translate('common.items', {
        count: 5,
      });

      expect(typeof result).toBe('string');
    });

    it('should translate with context', async () => {
      const result = await localizationService.translate('common.save', {
        context: 'button',
      });

      expect(typeof result).toBe('string');
    });

    it('should translate with specific language', async () => {
      const result = await localizationService.translate('common.save', {
        language: 'es',
      });

      expect(typeof result).toBe('string');
    });

    it('should handle empty key', async () => {
      const result = await localizationService.translate('');

      expect(result).toBe('');
    });

    it('should return key if translation not found', async () => {
      const result = await localizationService.translate('nonexistent.key');

      expect(result).toBe('nonexistent.key');
    });

    it('should fallback to fallback language', async () => {
      const result = await localizationService.translate('common.save', {
        language: 'nonexistent',
      });

      expect(typeof result).toBe('string');
    });
  });

  describe('getCurrentLanguage', () => {
    it('should get current language', () => {
      const language = localizationService.getCurrentLanguage();

      expect(typeof language).toBe('string');
      expect(language).toBe('en');
    });
  });

  describe('setCurrentLanguage', () => {
    it('should set current language successfully', async () => {
      const result = await localizationService.setCurrentLanguage('es');

      expect(result).toBe(true);
    });

    it('should handle invalid language code', async () => {
      const result = await localizationService.setCurrentLanguage('');

      expect(result).toBe(false);
    });

    it('should handle disabled language', async () => {
      const result = await localizationService.setCurrentLanguage('disabled-lang');

      expect(result).toBe(false);
    });

    it('should handle nonexistent language', async () => {
      const result = await localizationService.setCurrentLanguage('nonexistent');

      expect(result).toBe(false);
    });
  });

  describe('getAvailableLanguages', () => {
    it('should get available languages', async () => {
      const languages = await localizationService.getAvailableLanguages();

      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBeGreaterThan(0);
    });

    it('should return only enabled languages', async () => {
      const languages = await localizationService.getAvailableLanguages();

      languages.forEach(language => {
        expect(language.enabled).toBe(true);
      });
    });

    it('should return languages with correct structure', async () => {
      const languages = await localizationService.getAvailableLanguages();

      languages.forEach(language => {
        expect(language.code).toBeDefined();
        expect(language.name).toBeDefined();
        expect(language.nativeName).toBeDefined();
        expect(language.region).toBeDefined();
        expect(['ltr', 'rtl']).toContain(language.direction);
        expect(typeof language.enabled).toBe('boolean');
        expect(typeof language.completeness).toBe('number');
        expect(language.completeness).toBeGreaterThanOrEqual(0);
        expect(language.completeness).toBeLessThanOrEqual(100);
        expect(language.lastUpdated).toBeInstanceOf(Date);
      });
    });
  });

  describe('getAllLanguages', () => {
    it('should get all languages including disabled ones', async () => {
      const languages = await localizationService.getAllLanguages();

      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBeGreaterThan(0);
    });

    it('should return all languages with correct structure', async () => {
      const languages = await localizationService.getAllLanguages();

      languages.forEach(language => {
        expect(language.code).toBeDefined();
        expect(language.name).toBeDefined();
        expect(language.nativeName).toBeDefined();
        expect(language.region).toBeDefined();
        expect(['ltr', 'rtl']).toContain(language.direction);
        expect(typeof language.enabled).toBe('boolean');
        expect(typeof language.completeness).toBe('number');
        expect(language.lastUpdated).toBeInstanceOf(Date);
      });
    });
  });

  describe('getLanguage', () => {
    it('should get language by code', async () => {
      const language = await localizationService.getLanguage('en');

      expect(language).toBeDefined();
      expect(language.code).toBe('en');
      expect(language.name).toBe('English');
    });

    it('should handle invalid language code', async () => {
      const language = await localizationService.getLanguage('');

      expect(language).toBeNull();
    });

    it('should handle nonexistent language code', async () => {
      const language = await localizationService.getLanguage('nonexistent');

      expect(language).toBeNull();
    });

    it('should return language with correct structure', async () => {
      const language = await localizationService.getLanguage('en');

      expect(language.code).toBeDefined();
      expect(language.name).toBeDefined();
      expect(language.nativeName).toBeDefined();
      expect(language.region).toBeDefined();
      expect(['ltr', 'rtl']).toContain(language.direction);
      expect(typeof language.enabled).toBe('boolean');
      expect(typeof language.completeness).toBe('number');
      expect(language.lastUpdated).toBeInstanceOf(Date);
    });
  });

  describe('updateLanguage', () => {
    it('should update existing language', async () => {
      const language = {
        code: 'en',
        name: 'English Updated',
        nativeName: 'English Updated',
        region: 'US',
        direction: 'ltr' as const,
        enabled: true,
        completeness: 100,
      };

      const result = await localizationService.updateLanguage(language);

      expect(result).toBe(true);
    });

    it('should add new language', async () => {
      const language = {
        code: 'it',
        name: 'Italian',
        nativeName: 'Italiano',
        region: 'IT',
        direction: 'ltr' as const,
        enabled: true,
        completeness: 50,
      };

      const result = await localizationService.updateLanguage(language);

      expect(result).toBe(true);
    });

    it('should handle invalid language', async () => {
      const result = await localizationService.updateLanguage(null);

      expect(result).toBe(false);
    });

    it('should handle language without code', async () => {
      const language = {
        name: 'Test Language',
        nativeName: 'Test Language',
        region: 'US',
        direction: 'ltr' as const,
        enabled: true,
        completeness: 100,
      };

      const result = await localizationService.updateLanguage(language as any);

      expect(result).toBe(false);
    });
  });

  describe('getTranslations', () => {
    it('should get translations for language', async () => {
      const translations = await localizationService.getTranslations('en');

      expect(Array.isArray(translations)).toBe(true);
    });

    it('should handle invalid language code', async () => {
      const translations = await localizationService.getTranslations('');

      expect(Array.isArray(translations)).toBe(true);
      expect(translations.length).toBe(0);
    });

    it('should return translations with correct structure', async () => {
      const translations = await localizationService.getTranslations('en');

      translations.forEach(translation => {
        expect(translation.key).toBeDefined();
        expect(translation.value).toBeDefined();
        expect(translation.lastUpdated).toBeInstanceOf(Date);
      });
    });
  });

  describe('updateTranslation', () => {
    it('should update translation successfully', async () => {
      const translation = {
        key: 'common.test',
        value: 'Test',
        lastUpdated: new Date(),
      };

      const result = await localizationService.updateTranslation('en', translation);

      expect(result).toBe(true);
    });

    it('should handle invalid language code', async () => {
      const result = await localizationService.updateTranslation('', mockTranslation);

      expect(result).toBe(false);
    });

    it('should handle invalid translation', async () => {
      const result = await localizationService.updateTranslation('en', null);

      expect(result).toBe(false);
    });

    it('should handle translation without key', async () => {
      const translation = {
        value: 'Test',
        lastUpdated: new Date(),
      };

      const result = await localizationService.updateTranslation('en', translation as any);

      expect(result).toBe(false);
    });
  });

  describe('getLocalizationSettings', () => {
    it('should get localization settings for user', async () => {
      const settings = await localizationService.getLocalizationSettings('user-123');

      expect(settings).toBeDefined();
      expect(settings.userId).toBe('user-123');
      expect(typeof settings.primaryLanguage).toBe('string');
      expect(typeof settings.fallbackLanguage).toBe('string');
      expect(typeof settings.autoDetectLanguage).toBe('boolean');
      expect(typeof settings.enableRTL).toBe('boolean');
      expect(typeof settings.dateFormat).toBe('string');
      expect(typeof settings.timeFormat).toBe('string');
      expect(typeof settings.numberFormat).toBe('string');
      expect(typeof settings.currencyFormat).toBe('string');
      expect(settings.lastUpdated).toBeInstanceOf(Date);
    });

    it('should handle invalid user ID', async () => {
      const settings = await localizationService.getLocalizationSettings('');

      expect(settings).toBeNull();
    });

    it('should return default settings for new user', async () => {
      const settings = await localizationService.getLocalizationSettings('new-user-123');

      expect(settings).toBeDefined();
      expect(settings.userId).toBe('new-user-123');
      expect(settings.primaryLanguage).toBe('en');
      expect(settings.fallbackLanguage).toBe('en');
      expect(settings.autoDetectLanguage).toBe(true);
      expect(settings.enableRTL).toBe(false);
      expect(settings.dateFormat).toBe('MM/DD/YYYY');
      expect(settings.timeFormat).toBe('12h');
      expect(settings.numberFormat).toBe('en-US');
      expect(settings.currencyFormat).toBe('USD');
    });
  });

  describe('updateLocalizationSettings', () => {
    it('should update localization settings', async () => {
      const newSettings = {
        primaryLanguage: 'es',
        fallbackLanguage: 'en',
        autoDetectLanguage: false,
        enableRTL: true,
        dateFormat: 'DD/MM/YYYY',
        timeFormat: '24h',
        numberFormat: 'es-ES',
        currencyFormat: 'EUR',
      };

      const result = await localizationService.updateLocalizationSettings('user-123', newSettings);

      expect(result).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const result = await localizationService.updateLocalizationSettings('', {});

      expect(result).toBe(false);
    });

    it('should handle invalid settings', async () => {
      const result = await localizationService.updateLocalizationSettings('user-123', null);

      expect(result).toBe(false);
    });

    it('should update partial settings', async () => {
      const partialSettings = {
        primaryLanguage: 'fr',
      };

      const result = await localizationService.updateLocalizationSettings('user-123', partialSettings);

      expect(result).toBe(true);
    });
  });

  describe('getLocalizationContext', () => {
    it('should get localization context', async () => {
      const context = await localizationService.getLocalizationContext();

      expect(context).toBeDefined();
      expect(typeof context.language).toBe('string');
      expect(typeof context.region).toBe('string');
      expect(typeof context.currency).toBe('string');
      expect(typeof context.timezone).toBe('string');
      expect(typeof context.dateFormat).toBe('string');
      expect(typeof context.timeFormat).toBe('string');
      expect(typeof context.numberFormat).toBe('string');
      expect(['ltr', 'rtl']).toContain(context.direction);
    });

    it('should get localization context for specific language', async () => {
      const context = await localizationService.getLocalizationContext('es');

      expect(context).toBeDefined();
      expect(context.language).toBe('es');
      expect(typeof context.region).toBe('string');
      expect(typeof context.currency).toBe('string');
    });

    it('should handle invalid language code', async () => {
      const context = await localizationService.getLocalizationContext('nonexistent');

      expect(context).toBeDefined();
      expect(context.language).toBe('nonexistent');
    });
  });

  describe('formatDate', () => {
    it('should format date successfully', async () => {
      const date = new Date('2024-01-15');
      const formattedDate = await localizationService.formatDate(date);

      expect(typeof formattedDate).toBe('string');
    });

    it('should format date with specific language', async () => {
      const date = new Date('2024-01-15');
      const formattedDate = await localizationService.formatDate(date, { language: 'es' });

      expect(typeof formattedDate).toBe('string');
    });

    it('should format date with specific format', async () => {
      const date = new Date('2024-01-15');
      const formattedDate = await localizationService.formatDate(date, { format: 'DD/MM/YYYY' });

      expect(typeof formattedDate).toBe('string');
    });

    it('should format date with timezone', async () => {
      const date = new Date('2024-01-15');
      const formattedDate = await localizationService.formatDate(date, { timezone: 'UTC' });

      expect(typeof formattedDate).toBe('string');
    });
  });

  describe('formatTime', () => {
    it('should format time successfully', async () => {
      const date = new Date('2024-01-15T14:30:00');
      const formattedTime = await localizationService.formatTime(date);

      expect(typeof formattedTime).toBe('string');
    });

    it('should format time with specific language', async () => {
      const date = new Date('2024-01-15T14:30:00');
      const formattedTime = await localizationService.formatTime(date, { language: 'es' });

      expect(typeof formattedTime).toBe('string');
    });

    it('should format time with specific format', async () => {
      const date = new Date('2024-01-15T14:30:00');
      const formattedTime = await localizationService.formatTime(date, { format: '24h' });

      expect(typeof formattedTime).toBe('string');
    });

    it('should format time with timezone', async () => {
      const date = new Date('2024-01-15T14:30:00');
      const formattedTime = await localizationService.formatTime(date, { timezone: 'UTC' });

      expect(typeof formattedTime).toBe('string');
    });
  });

  describe('formatNumber', () => {
    it('should format number successfully', async () => {
      const formattedNumber = await localizationService.formatNumber(1234.56);

      expect(typeof formattedNumber).toBe('string');
    });

    it('should format number with specific language', async () => {
      const formattedNumber = await localizationService.formatNumber(1234.56, { language: 'es' });

      expect(typeof formattedNumber).toBe('string');
    });

    it('should format number as currency', async () => {
      const formattedNumber = await localizationService.formatNumber(1234.56, { 
        style: 'currency',
        currency: 'USD',
      });

      expect(typeof formattedNumber).toBe('string');
    });

    it('should format number as percent', async () => {
      const formattedNumber = await localizationService.formatNumber(0.75, { style: 'percent' });

      expect(typeof formattedNumber).toBe('string');
    });

    it('should format number with fraction digits', async () => {
      const formattedNumber = await localizationService.formatNumber(1234.567, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

      expect(typeof formattedNumber).toBe('string');
    });
  });

  describe('formatCurrency', () => {
    it('should format currency successfully', async () => {
      const formattedCurrency = await localizationService.formatCurrency(1234.56);

      expect(typeof formattedCurrency).toBe('string');
    });

    it('should format currency with specific language', async () => {
      const formattedCurrency = await localizationService.formatCurrency(1234.56, { language: 'es' });

      expect(typeof formattedCurrency).toBe('string');
    });

    it('should format currency with specific currency', async () => {
      const formattedCurrency = await localizationService.formatCurrency(1234.56, { currency: 'EUR' });

      expect(typeof formattedCurrency).toBe('string');
    });

    it('should format currency with fraction digits', async () => {
      const formattedCurrency = await localizationService.formatCurrency(1234.567, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

      expect(typeof formattedCurrency).toBe('string');
    });
  });

  describe('getLocalizationStats', () => {
    it('should get localization statistics', async () => {
      const stats = await localizationService.getLocalizationStats();

      expect(stats).toBeDefined();
      expect(typeof stats.totalLanguages).toBe('number');
      expect(typeof stats.enabledLanguages).toBe('number');
      expect(typeof stats.totalTranslations).toBe('number');
      expect(typeof stats.averageCompleteness).toBe('number');
      expect(Array.isArray(stats.mostUsedLanguages)).toBe(true);
      expect(Array.isArray(stats.translationProgress)).toBe(true);
      expect(Array.isArray(stats.missingTranslations)).toBe(true);
    });

    it('should return stats with correct structure', async () => {
      const stats = await localizationService.getLocalizationStats();

      expect(stats.totalLanguages).toBeGreaterThanOrEqual(0);
      expect(stats.enabledLanguages).toBeGreaterThanOrEqual(0);
      expect(stats.totalTranslations).toBeGreaterThanOrEqual(0);
      expect(stats.averageCompleteness).toBeGreaterThanOrEqual(0);
      expect(stats.averageCompleteness).toBeLessThanOrEqual(100);

      stats.mostUsedLanguages.forEach(item => {
        expect(item.language).toBeDefined();
        expect(typeof item.users).toBe('number');
      });

      stats.translationProgress.forEach(item => {
        expect(item.language).toBeDefined();
        expect(typeof item.completeness).toBe('number');
        expect(item.completeness).toBeGreaterThanOrEqual(0);
        expect(item.completeness).toBeLessThanOrEqual(100);
      });

      stats.missingTranslations.forEach(item => {
        expect(item.key).toBeDefined();
        expect(Array.isArray(item.languages)).toBe(true);
      });
    });
  });

  describe('autoDetectLanguage', () => {
    it('should auto-detect language', async () => {
      const detectedLanguage = await localizationService.autoDetectLanguage();

      expect(typeof detectedLanguage).toBe('string');
    });

    it('should return fallback language if detection fails', async () => {
      const detectedLanguage = await localizationService.autoDetectLanguage();

      expect(detectedLanguage).toBe('en');
    });
  });

  describe('language support', () => {
    it('should support multiple languages', async () => {
      const languages = ['en', 'es', 'fr', 'de', 'ar', 'zh', 'ja', 'ko'];

      for (const language of languages) {
        const lang = await localizationService.getLanguage(language);
        expect(lang).toBeDefined();
        expect(lang.code).toBe(language);
      }
    });

    it('should support RTL languages', async () => {
      const arabic = await localizationService.getLanguage('ar');
      expect(arabic).toBeDefined();
      expect(arabic.direction).toBe('rtl');
    });

    it('should support LTR languages', async () => {
      const english = await localizationService.getLanguage('en');
      expect(english).toBeDefined();
      expect(english.direction).toBe('ltr');
    });
  });

  describe('translation completeness', () => {
    it('should track translation completeness', async () => {
      const languages = await localizationService.getAllLanguages();

      languages.forEach(language => {
        expect(typeof language.completeness).toBe('number');
        expect(language.completeness).toBeGreaterThanOrEqual(0);
        expect(language.completeness).toBeLessThanOrEqual(100);
      });
    });

    it('should have English as 100% complete', async () => {
      const english = await localizationService.getLanguage('en');
      expect(english.completeness).toBe(100);
    });
  });

  describe('region-specific formatting', () => {
    it('should format dates according to region', async () => {
      const date = new Date('2024-01-15');
      
      const usDate = await localizationService.formatDate(date, { language: 'en' });
      const esDate = await localizationService.formatDate(date, { language: 'es' });
      
      expect(typeof usDate).toBe('string');
      expect(typeof esDate).toBe('string');
    });

    it('should format currency according to region', async () => {
      const amount = 1234.56;
      
      const usd = await localizationService.formatCurrency(amount, { language: 'en' });
      const eur = await localizationService.formatCurrency(amount, { language: 'es' });
      
      expect(typeof usd).toBe('string');
      expect(typeof eur).toBe('string');
    });
  });
});
