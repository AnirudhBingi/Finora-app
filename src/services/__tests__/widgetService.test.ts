import { widgetService } from '../widgetService';

// Mock Firebase
jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  getDocs: jest.fn(),
  addDoc: jest.fn(),
  serverTimestamp: jest.fn(() => new Date()),
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('WidgetService', () => {
  const mockUserId = 'test-user-123';
  const mockWidgetId = 'expense-widget-1';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getUserWidgets', () => {
    it('should return user widgets successfully', async () => {
      const mockWidgets = [
        { id: 'widget-1', name: 'Expense Tracker', type: 'expense', position: { x: 0, y: 0 } },
        { id: 'widget-2', name: 'Budget Monitor', type: 'budget', position: { x: 1, y: 0 } },
      ];

      const result = await widgetService.getUserWidgets(mockUserId);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle empty user ID', async () => {
      const result = await widgetService.getUserWidgets('');
      expect(result).toEqual([]);
    });
  });

  describe('addWidget', () => {
    it('should add widget successfully', async () => {
      const mockPosition = { x: 0, y: 0 };
      const result = await widgetService.addWidget(mockUserId, mockWidgetId, mockPosition);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await widgetService.addWidget('', mockWidgetId);
      expect(result).toBe(false);
    });
  });

  describe('removeWidget', () => {
    it('should remove widget successfully', async () => {
      const result = await widgetService.removeWidget(mockUserId, mockWidgetId);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await widgetService.removeWidget('', mockWidgetId);
      expect(result).toBe(false);
    });
  });

  describe('updateWidgetSettings', () => {
    it('should update widget settings successfully', async () => {
      const mockSettings = { theme: 'dark', size: 'large', refreshInterval: 300 };
      const result = await widgetService.updateWidgetSettings(mockUserId, mockWidgetId, mockSettings);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await widgetService.updateWidgetSettings('', mockWidgetId, {});
      expect(result).toBe(false);
    });
  });

  describe('getWidgetData', () => {
    it('should get widget data successfully', async () => {
      const result = await widgetService.getWidgetData(mockUserId, mockWidgetId);
      expect(result).toBeDefined();
    });

    it('should handle missing parameters', async () => {
      const result = await widgetService.getWidgetData('', mockWidgetId);
      expect(result).toBeNull();
    });
  });

  describe('refreshWidgetData', () => {
    it('should refresh widget data successfully', async () => {
      const result = await widgetService.refreshWidgetData(mockUserId, mockWidgetId);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await widgetService.refreshWidgetData('', mockWidgetId);
      expect(result).toBe(false);
    });
  });

  describe('getWidgetLayout', () => {
    it('should get widget layout successfully', async () => {
      const result = await widgetService.getWidgetLayout(mockUserId);
      expect(result).toBeDefined();
    });

    it('should handle empty user ID', async () => {
      const result = await widgetService.getWidgetLayout('');
      expect(result).toBeNull();
    });
  });

  describe('updateWidgetLayout', () => {
    it('should update widget layout successfully', async () => {
      const mockLayout = { widgets: [], gridSize: { rows: 4, cols: 4 } };
      const result = await widgetService.updateWidgetLayout(mockUserId, mockLayout);
      expect(result).toBe(true);
    });

    it('should handle missing parameters', async () => {
      const result = await widgetService.updateWidgetLayout('', {});
      expect(result).toBe(false);
    });
  });

  describe('getAvailableWidgets', () => {
    it('should get available widgets successfully', async () => {
      const result = await widgetService.getAvailableWidgets();
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by platform', async () => {
      const result = await widgetService.getAvailableWidgets('ios');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by category', async () => {
      const result = await widgetService.getAvailableWidgets(undefined, 'finance');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getWidgetTemplates', () => {
    it('should get widget templates successfully', async () => {
      const result = await widgetService.getWidgetTemplates();
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by category', async () => {
      const result = await widgetService.getWidgetTemplates('finance');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getWidgetAnalytics', () => {
    it('should get widget analytics successfully', async () => {
      const result = await widgetService.getWidgetAnalytics(mockUserId);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by widget ID', async () => {
      const result = await widgetService.getWidgetAnalytics(mockUserId, mockWidgetId);
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle empty user ID', async () => {
      const result = await widgetService.getWidgetAnalytics('');
      expect(result).toEqual([]);
    });
  });

  describe('trackWidgetInteraction', () => {
    it('should track widget interaction successfully', async () => {
      await expect(widgetService.trackWidgetInteraction(mockUserId, mockWidgetId, 'tap')).resolves.not.toThrow();
    });

    it('should handle missing parameters', async () => {
      await expect(widgetService.trackWidgetInteraction('', mockWidgetId, 'tap')).resolves.not.toThrow();
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      // Test error handling by providing invalid data
      const result = await widgetService.getUserWidgets('invalid-user-id');
      expect(result).toBeDefined();
    });
  });
});
