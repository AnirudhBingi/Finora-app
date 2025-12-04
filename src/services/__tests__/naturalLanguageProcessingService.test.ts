import { naturalLanguageProcessingService } from '../naturalLanguageProcessingService';

describe('Natural Language Processing Service', () => {
  const mockUserId = 'test-user-123';
  const mockContext = {
    userId: mockUserId,
    personalIncome: [],
    personalExpenses: [],
    friends: [],
    groups: [],
    budgets: [],
    goals: [],
    chores: [],
    rides: [],
    communityPosts: [],
    marketplaceItems: [],
    notifications: [],
    settings: {},
  };

  beforeEach(() => {
    // Clear any existing data
    jest.clearAllMocks();
  });

  describe('processText', () => {
    it('should process expense creation text', async () => {
      const text = 'I spent $20 on lunch';
      const result = await naturalLanguageProcessingService.processText(text, mockUserId, mockContext);

      expect(result.success).toBe(true);
      expect(result.intent).toBe('create_expense');
      expect(result.structuredData.amount).toBe(20);
      expect(result.structuredData.category).toBe('food');
    });

    it('should process split expense text', async () => {
      const text = 'I spent $50 on dinner with John';
      const result = await naturalLanguageProcessingService.processText(text, mockUserId, mockContext);

      expect(result.success).toBe(true);
      expect(result.intent).toBe('create_split_expense');
      expect(result.structuredData.amount).toBe(50);
      expect(result.structuredData.person).toBe('John');
      expect(result.structuredData.category).toBe('food');
    });

    it('should process friend addition text', async () => {
      const text = 'Add Sarah as a friend';
      const result = await naturalLanguageProcessingService.processText(text, mockUserId, mockContext);

      expect(result.success).toBe(true);
      expect(result.intent).toBe('add_friend');
      expect(result.structuredData.person).toBe('Sarah');
    });

    it('should process group creation text', async () => {
      const text = 'Create a group called Roommates';
      const result = await naturalLanguageProcessingService.processText(text, mockUserId, mockContext);

      expect(result.success).toBe(true);
      expect(result.intent).toBe('create_group');
      expect(result.structuredData.description).toBe('Roommates');
    });

    it('should process chore addition text', async () => {
      const text = 'Add a chore to clean the kitchen';
      const result = await naturalLanguageProcessingService.processText(text, mockUserId, mockContext);

      expect(result.success).toBe(true);
      expect(result.intent).toBe('add_chore');
      expect(result.structuredData.description).toBe('clean the kitchen');
    });

    it('should process ride start text', async () => {
      const text = 'Start a ride to downtown';
      const result = await naturalLanguageProcessingService.processText(text, mockUserId, mockContext);

      expect(result.success).toBe(true);
      expect(result.intent).toBe('start_ride');
      expect(result.structuredData.location).toBe('downtown');
    });

    it('should process balance inquiry text', async () => {
      const text = 'What is my current balance?';
      const result = await naturalLanguageProcessingService.processText(text, mockUserId, mockContext);

      expect(result.success).toBe(true);
      expect(result.intent).toBe('get_balance');
    });

    it('should handle unrecognized text', async () => {
      const text = 'Random text that makes no sense';
      const result = await naturalLanguageProcessingService.processText(text, mockUserId, mockContext);

      expect(result.success).toBe(false);
      expect(result.intent).toBeUndefined();
      expect(result.error).toBeDefined();
    });

    it('should validate input parameters', async () => {
      const result = await naturalLanguageProcessingService.processText('', mockUserId, mockContext);
      expect(result.success).toBe(false);
      expect(result.error).toBe('Text is required');

      const result2 = await naturalLanguageProcessingService.processText('test', '', mockContext);
      expect(result2.success).toBe(false);
      expect(result2.error).toBe('User ID is required');
    });
  });

  describe('getNLPHistory', () => {
    it('should return NLP history', async () => {
      const history = await naturalLanguageProcessingService.getNLPHistory(mockUserId, 5);
      expect(Array.isArray(history)).toBe(true);
    });

    it('should handle invalid user ID', async () => {
      const history = await naturalLanguageProcessingService.getNLPHistory('', 5);
      expect(Array.isArray(history)).toBe(true);
    });
  });

  describe('updateNLPSettings', () => {
    it('should update NLP settings', async () => {
      const settings = {
        language: 'en',
        confidenceThreshold: 0.7,
        enableLearning: true,
      };
      const result = await naturalLanguageProcessingService.updateNLPSettings(mockUserId, settings);
      expect(result).toBe(true);
    });

    it('should handle invalid settings', async () => {
      const result = await naturalLanguageProcessingService.updateNLPSettings(mockUserId, null);
      expect(result).toBe(false);
    });
  });

  describe('getNLPSettings', () => {
    it('should return NLP settings', async () => {
      const settings = await naturalLanguageProcessingService.getNLPSettings();
      expect(settings).toBeDefined();
      expect(settings.language).toBe('en');
    });
  });

  describe('addCustomPattern', () => {
    it('should add custom pattern', async () => {
      const pattern = {
        intent: 'custom_intent',
        pattern: 'custom pattern',
        entities: ['entity1', 'entity2'],
      };
      const result = await naturalLanguageProcessingService.addCustomPattern(mockUserId, pattern);
      expect(result).toBe(true);
    });

    it('should handle invalid pattern', async () => {
      const result = await naturalLanguageProcessingService.addCustomPattern(mockUserId, null);
      expect(result).toBe(false);
    });
  });

  describe('clearNLPData', () => {
    it('should clear NLP data', async () => {
      await expect(naturalLanguageProcessingService.clearNLPData(mockUserId)).resolves.not.toThrow();
    });

    it('should handle invalid user ID', async () => {
      await expect(naturalLanguageProcessingService.clearNLPData('')).resolves.not.toThrow();
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return supported languages', async () => {
      const languages = await naturalLanguageProcessingService.getSupportedLanguages();
      expect(Array.isArray(languages)).toBe(true);
      expect(languages).toContain('en');
    });
  });

  describe('getLanguageConfidence', () => {
    it('should return language confidence', async () => {
      const confidence = await naturalLanguageProcessingService.getLanguageConfidence('Hello world');
      expect(typeof confidence).toBe('number');
      expect(confidence).toBeGreaterThanOrEqual(0);
      expect(confidence).toBeLessThanOrEqual(1);
    });

    it('should handle empty text', async () => {
      const confidence = await naturalLanguageProcessingService.getLanguageConfidence('');
      expect(confidence).toBe(0);
    });
  });

  describe('getEntityConfidence', () => {
    it('should return entity confidence', async () => {
      const confidence = await naturalLanguageProcessingService.getEntityConfidence('$20', 'amount');
      expect(typeof confidence).toBe('number');
      expect(confidence).toBeGreaterThanOrEqual(0);
      expect(confidence).toBeLessThanOrEqual(1);
    });

    it('should handle invalid entity', async () => {
      const confidence = await naturalLanguageProcessingService.getEntityConfidence('test', 'invalid');
      expect(confidence).toBe(0);
    });
  });

  describe('getIntentConfidence', () => {
    it('should return intent confidence', async () => {
      const confidence = await naturalLanguageProcessingService.getIntentConfidence('I spent $20', 'create_expense');
      expect(typeof confidence).toBe('number');
      expect(confidence).toBeGreaterThanOrEqual(0);
      expect(confidence).toBeLessThanOrEqual(1);
    });

    it('should handle invalid intent', async () => {
      const confidence = await naturalLanguageProcessingService.getIntentConfidence('test', 'invalid');
      expect(confidence).toBe(0);
    });
  });

  describe('getProcessingStats', () => {
    it('should return processing stats', async () => {
      const stats = await naturalLanguageProcessingService.getProcessingStats(mockUserId);
      expect(stats).toBeDefined();
      expect(typeof stats.totalProcessed).toBe('number');
      expect(typeof stats.successRate).toBe('number');
    });
  });

  describe('exportNLPData', () => {
    it('should export NLP data', async () => {
      const data = await naturalLanguageProcessingService.exportNLPData(mockUserId);
      expect(data).toBeDefined();
      expect(data.userId).toBe(mockUserId);
    });
  });

  describe('importNLPData', () => {
    it('should import NLP data', async () => {
      const data = {
        userId: mockUserId,
        history: [],
        settings: {},
        customPatterns: [],
      };
      const result = await naturalLanguageProcessingService.importNLPData(data);
      expect(result).toBe(true);
    });

    it('should handle invalid data', async () => {
      const result = await naturalLanguageProcessingService.importNLPData(null);
      expect(result).toBe(false);
    });
  });
});