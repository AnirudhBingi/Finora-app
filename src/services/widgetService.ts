import { db } from './firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc, addDoc, updateDoc } from 'firebase/firestore';

export interface Widget {
  id: string;
  name: string;
  description: string;
  type: 'balance' | 'expenses' | 'budget' | 'goals' | 'recent_transactions' | 'quick_actions' | 'calendar' | 'weather' | 'news' | 'custom';
  size: 'small' | 'medium' | 'large' | 'extra_large';
  platform: 'ios' | 'android' | 'both';
  category: 'financial' | 'productivity' | 'social' | 'entertainment' | 'utility';
  icon: string;
  color: string;
  dataSource: string;
  refreshInterval: number; // in minutes
  permissions: string[];
  settings: WidgetSettings;
  isEnabled: boolean;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WidgetSettings {
  showAmount: boolean;
  showCurrency: boolean;
  showDate: boolean;
  showTime: boolean;
  showIcon: boolean;
  showTitle: boolean;
  showDescription: boolean;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  borderRadius: number;
  padding: number;
  fontSize: number;
  fontFamily: string;
  animation: boolean;
  hapticFeedback: boolean;
  soundEffects: boolean;
  customData?: any;
}

export interface WidgetData {
  widgetId: string;
  userId: string;
  data: any;
  lastUpdated: Date;
  nextRefresh: Date;
  error?: string;
}

export interface WidgetLayout {
  id: string;
  userId: string;
  name: string;
  widgets: WidgetPosition[];
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WidgetPosition {
  widgetId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
}

export interface WidgetAnalytics {
  widgetId: string;
  userId: string;
  views: number;
  interactions: number;
  refreshes: number;
  errors: number;
  lastViewed: Date;
  averageViewTime: number; // in seconds
  popularityScore: number;
}

export interface WidgetTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  widgets: Widget[];
  layout: WidgetPosition[];
  isPublic: boolean;
  downloads: number;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

class WidgetService {
  private widgets: Widget[] = [];
  private widgetData: Map<string, WidgetData> = new Map();
  private widgetLayouts: Map<string, WidgetLayout[]> = new Map();
  private widgetAnalytics: Map<string, WidgetAnalytics> = new Map();

  constructor() {
    this.initializeDefaultWidgets();
  }

  // Main method to get widgets for user
  async getUserWidgets(userId: string): Promise<Widget[]> {
    try {
      if (!userId) {
        return [];
      }

      // Mock implementation - would fetch from Firestore
      return this.widgets.filter(widget => widget.isEnabled);
    } catch (error: any) {
      console.error('❌ Failed to get user widgets:', error);
      return [];
    }
  }

  // Add widget to user's home screen
  async addWidget(userId: string, widgetId: string, position?: WidgetPosition): Promise<boolean> {
    try {
      if (!userId || !widgetId) {
        return false;
      }

      const widget = this.widgets.find(w => w.id === widgetId);
      if (!widget || !widget.isEnabled) {
        return false;
      }

      // Add widget to user's layout
      await this.addWidgetToLayout(userId, widgetId, position);

      // Initialize widget data
      await this.initializeWidgetData(userId, widgetId);

      // Track analytics
      await this.trackWidgetAdd(userId, widgetId);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to add widget:', error);
      return false;
    }
  }

  // Remove widget from user's home screen
  async removeWidget(userId: string, widgetId: string): Promise<boolean> {
    try {
      if (!userId || !widgetId) {
        return false;
      }

      // Remove widget from user's layout
      await this.removeWidgetFromLayout(userId, widgetId);

      // Clear widget data
      this.widgetData.delete(`${userId}-${widgetId}`);

      // Track analytics
      await this.trackWidgetRemove(userId, widgetId);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to remove widget:', error);
      return false;
    }
  }

  // Update widget settings
  async updateWidgetSettings(userId: string, widgetId: string, settings: Partial<WidgetSettings>): Promise<boolean> {
    try {
      if (!userId || !widgetId || !settings) {
        return false;
      }

      const widget = this.widgets.find(w => w.id === widgetId);
      if (!widget) {
        return false;
      }

      // Update widget settings
      widget.settings = { ...widget.settings, ...settings };
      widget.updatedAt = new Date();

      // Track analytics
      await this.trackWidgetUpdate(userId, widgetId);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update widget settings:', error);
      return false;
    }
  }

  // Get widget data
  async getWidgetData(userId: string, widgetId: string): Promise<WidgetData | null> {
    try {
      if (!userId || !widgetId) {
        return null;
      }

      const dataKey = `${userId}-${widgetId}`;
      let widgetData = this.widgetData.get(dataKey);

      if (!widgetData) {
        // Initialize widget data
        await this.initializeWidgetData(userId, widgetId);
        widgetData = this.widgetData.get(dataKey);
      }

      // Check if data needs refresh
      if (widgetData && new Date() >= widgetData.nextRefresh) {
        await this.refreshWidgetData(userId, widgetId);
        widgetData = this.widgetData.get(dataKey);
      }

      return widgetData || null;
    } catch (error: any) {
      console.error('❌ Failed to get widget data:', error);
      return null;
    }
  }

  // Refresh widget data
  async refreshWidgetData(userId: string, widgetId: string): Promise<boolean> {
    try {
      if (!userId || !widgetId) {
        return false;
      }

      const widget = this.widgets.find(w => w.id === widgetId);
      if (!widget) {
        return false;
      }

      // Fetch fresh data based on widget type
      const data = await this.fetchWidgetData(widget, userId);

      // Update widget data
      const dataKey = `${userId}-${widgetId}`;
      const nextRefresh = new Date();
      nextRefresh.setMinutes(nextRefresh.getMinutes() + widget.refreshInterval);

      this.widgetData.set(dataKey, {
        widgetId,
        userId,
        data,
        lastUpdated: new Date(),
        nextRefresh,
      });

      // Track analytics
      await this.trackWidgetRefresh(userId, widgetId);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to refresh widget data:', error);
      
      // Update error in widget data
      const dataKey = `${userId}-${widgetId}`;
      const existingData = this.widgetData.get(dataKey);
      if (existingData) {
        existingData.error = error.message;
        this.widgetData.set(dataKey, existingData);
      }

      return false;
    }
  }

  // Get user's widget layout
  async getWidgetLayout(userId: string): Promise<WidgetLayout | null> {
    try {
      if (!userId) {
        return null;
      }

      const userLayouts = this.widgetLayouts.get(userId);
      if (!userLayouts || userLayouts.length === 0) {
        return null;
      }

      // Return the default layout or the first one
      return userLayouts.find(layout => layout.isDefault) || userLayouts[0];
    } catch (error: any) {
      console.error('❌ Failed to get widget layout:', error);
      return null;
    }
  }

  // Update widget layout
  async updateWidgetLayout(userId: string, layout: WidgetLayout): Promise<boolean> {
    try {
      if (!userId || !layout) {
        return false;
      }

      let userLayouts = this.widgetLayouts.get(userId) || [];
      
      // Update existing layout or add new one
      const existingIndex = userLayouts.findIndex(l => l.id === layout.id);
      if (existingIndex >= 0) {
        userLayouts[existingIndex] = { ...layout, updatedAt: new Date() };
      } else {
        userLayouts.push({ ...layout, createdAt: new Date(), updatedAt: new Date() });
      }

      this.widgetLayouts.set(userId, userLayouts);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update widget layout:', error);
      return false;
    }
  }

  // Get available widgets
  async getAvailableWidgets(platform?: string, category?: string): Promise<Widget[]> {
    try {
      let availableWidgets = this.widgets.filter(widget => widget.isEnabled);

      if (platform) {
        availableWidgets = availableWidgets.filter(widget => 
          widget.platform === platform || widget.platform === 'both'
        );
      }

      if (category) {
        availableWidgets = availableWidgets.filter(widget => widget.category === category);
      }

      return availableWidgets;
    } catch (error: any) {
      console.error('❌ Failed to get available widgets:', error);
      return [];
    }
  }

  // Get widget templates
  async getWidgetTemplates(category?: string): Promise<WidgetTemplate[]> {
    try {
      // Mock implementation - would fetch from Firestore
      const templates: WidgetTemplate[] = [
        {
          id: 'template-1',
          name: 'Financial Dashboard',
          description: 'Complete financial overview',
          category: 'financial',
          widgets: this.widgets.filter(w => w.category === 'financial'),
          layout: [],
          isPublic: true,
          downloads: 150,
          rating: 4.5,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      if (category) {
        return templates.filter(template => template.category === category);
      }

      return templates;
    } catch (error: any) {
      console.error('❌ Failed to get widget templates:', error);
      return [];
    }
  }

  // Get widget analytics
  async getWidgetAnalytics(userId: string, widgetId?: string): Promise<WidgetAnalytics[]> {
    try {
      if (!userId) {
        return [];
      }

      const analytics = Array.from(this.widgetAnalytics.values())
        .filter(a => a.userId === userId);

      if (widgetId) {
        return analytics.filter(a => a.widgetId === widgetId);
      }

      return analytics;
    } catch (error: any) {
      console.error('❌ Failed to get widget analytics:', error);
      return [];
    }
  }

  // Track widget interaction
  async trackWidgetInteraction(userId: string, widgetId: string, interactionType: string): Promise<void> {
    try {
      if (!userId || !widgetId) {
        return;
      }

      const analyticsKey = `${userId}-${widgetId}`;
      let analytics = this.widgetAnalytics.get(analyticsKey);

      if (!analytics) {
        analytics = {
          widgetId,
          userId,
          views: 0,
          interactions: 0,
          refreshes: 0,
          errors: 0,
          lastViewed: new Date(),
          averageViewTime: 0,
          popularityScore: 0,
        };
      }

      analytics.interactions++;
      analytics.lastViewed = new Date();

      this.widgetAnalytics.set(analyticsKey, analytics);
    } catch (error: any) {
      console.error('❌ Failed to track widget interaction:', error);
    }
  }

  // Private helper methods
  private async addWidgetToLayout(userId: string, widgetId: string, position?: WidgetPosition): Promise<void> {
    try {
      let userLayouts = this.widgetLayouts.get(userId) || [];
      let defaultLayout = userLayouts.find(layout => layout.isDefault);

      if (!defaultLayout) {
        defaultLayout = {
          id: `layout-${Date.now()}`,
          userId,
          name: 'Default Layout',
          widgets: [],
          isDefault: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        userLayouts.push(defaultLayout);
      }

      // Add widget to layout
      const widgetPosition: WidgetPosition = position || {
        widgetId,
        x: 0,
        y: 0,
        width: 2,
        height: 2,
        zIndex: 1,
      };

      defaultLayout.widgets.push(widgetPosition);
      defaultLayout.updatedAt = new Date();

      this.widgetLayouts.set(userId, userLayouts);
    } catch (error: any) {
      console.error('❌ Failed to add widget to layout:', error);
    }
  }

  private async removeWidgetFromLayout(userId: string, widgetId: string): Promise<void> {
    try {
      const userLayouts = this.widgetLayouts.get(userId) || [];
      
      userLayouts.forEach(layout => {
        layout.widgets = layout.widgets.filter(widget => widget.widgetId !== widgetId);
        layout.updatedAt = new Date();
      });

      this.widgetLayouts.set(userId, userLayouts);
    } catch (error: any) {
      console.error('❌ Failed to remove widget from layout:', error);
    }
  }

  private async initializeWidgetData(userId: string, widgetId: string): Promise<void> {
    try {
      const widget = this.widgets.find(w => w.id === widgetId);
      if (!widget) {
        return;
      }

      const data = await this.fetchWidgetData(widget, userId);
      const nextRefresh = new Date();
      nextRefresh.setMinutes(nextRefresh.getMinutes() + widget.refreshInterval);

      const dataKey = `${userId}-${widgetId}`;
      this.widgetData.set(dataKey, {
        widgetId,
        userId,
        data,
        lastUpdated: new Date(),
        nextRefresh,
      });
    } catch (error: any) {
      console.error('❌ Failed to initialize widget data:', error);
    }
  }

  private async fetchWidgetData(widget: Widget, userId: string): Promise<any> {
    try {
      // Mock implementation - would fetch actual data based on widget type
      switch (widget.type) {
        case 'balance':
          return {
            amount: 1250.75,
            currency: 'USD',
            change: 25.50,
            changePercent: 2.08,
          };
        case 'expenses':
          return {
            total: 850.25,
            currency: 'USD',
            categories: [
              { name: 'Food', amount: 300.00, percentage: 35.3 },
              { name: 'Transport', amount: 150.00, percentage: 17.6 },
              { name: 'Entertainment', amount: 200.00, percentage: 23.5 },
            ],
          };
        case 'budget':
          return {
            total: 2000.00,
            spent: 850.25,
            remaining: 1149.75,
            currency: 'USD',
            progress: 42.5,
          };
        case 'goals':
          return {
            goals: [
              { name: 'Emergency Fund', target: 5000, current: 2500, progress: 50 },
              { name: 'Vacation', target: 2000, current: 800, progress: 40 },
            ],
          };
        case 'recent_transactions':
          return {
            transactions: [
              { id: '1', description: 'Coffee Shop', amount: -4.50, date: new Date() },
              { id: '2', description: 'Salary', amount: 3000.00, date: new Date() },
              { id: '3', description: 'Gas Station', amount: -45.00, date: new Date() },
            ],
          };
        case 'quick_actions':
          return {
            actions: [
              { id: '1', name: 'Add Expense', icon: '💰', action: 'add_expense' },
              { id: '2', name: 'Split Bill', icon: '👥', action: 'split_bill' },
              { id: '3', name: 'View Reports', icon: '📊', action: 'view_reports' },
            ],
          };
        default:
          return {};
      }
    } catch (error: any) {
      console.error('❌ Failed to fetch widget data:', error);
      return {};
    }
  }

  private async trackWidgetAdd(userId: string, widgetId: string): Promise<void> {
    try {
      const analyticsKey = `${userId}-${widgetId}`;
      let analytics = this.widgetAnalytics.get(analyticsKey);

      if (!analytics) {
        analytics = {
          widgetId,
          userId,
          views: 0,
          interactions: 0,
          refreshes: 0,
          errors: 0,
          lastViewed: new Date(),
          averageViewTime: 0,
          popularityScore: 0,
        };
      }

      this.widgetAnalytics.set(analyticsKey, analytics);
    } catch (error: any) {
      console.error('❌ Failed to track widget add:', error);
    }
  }

  private async trackWidgetRemove(userId: string, widgetId: string): Promise<void> {
    try {
      const analyticsKey = `${userId}-${widgetId}`;
      this.widgetAnalytics.delete(analyticsKey);
    } catch (error: any) {
      console.error('❌ Failed to track widget remove:', error);
    }
  }

  private async trackWidgetUpdate(userId: string, widgetId: string): Promise<void> {
    try {
      const analyticsKey = `${userId}-${widgetId}`;
      let analytics = this.widgetAnalytics.get(analyticsKey);

      if (analytics) {
        analytics.lastViewed = new Date();
        this.widgetAnalytics.set(analyticsKey, analytics);
      }
    } catch (error: any) {
      console.error('❌ Failed to track widget update:', error);
    }
  }

  private async trackWidgetRefresh(userId: string, widgetId: string): Promise<void> {
    try {
      const analyticsKey = `${userId}-${widgetId}`;
      let analytics = this.widgetAnalytics.get(analyticsKey);

      if (analytics) {
        analytics.refreshes++;
        this.widgetAnalytics.set(analyticsKey, analytics);
      }
    } catch (error: any) {
      console.error('❌ Failed to track widget refresh:', error);
    }
  }

  private initializeDefaultWidgets(): void {
    this.widgets = [
      {
        id: 'balance-widget',
        name: 'Balance Widget',
        description: 'Shows your current balance',
        type: 'balance',
        size: 'small',
        platform: 'both',
        category: 'financial',
        icon: '💰',
        color: '#4CAF50',
        dataSource: 'balance',
        refreshInterval: 15,
        permissions: ['read_balance'],
        settings: {
          showAmount: true,
          showCurrency: true,
          showDate: false,
          showTime: false,
          showIcon: true,
          showTitle: true,
          showDescription: false,
          backgroundColor: '#FFFFFF',
          textColor: '#000000',
          accentColor: '#4CAF50',
          borderRadius: 8,
          padding: 16,
          fontSize: 16,
          fontFamily: 'System',
          animation: true,
          hapticFeedback: true,
          soundEffects: false,
        },
        isEnabled: true,
        isDefault: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'expenses-widget',
        name: 'Expenses Widget',
        description: 'Shows your recent expenses',
        type: 'expenses',
        size: 'medium',
        platform: 'both',
        category: 'financial',
        icon: '💸',
        color: '#FF5722',
        dataSource: 'expenses',
        refreshInterval: 30,
        permissions: ['read_expenses'],
        settings: {
          showAmount: true,
          showCurrency: true,
          showDate: true,
          showTime: false,
          showIcon: true,
          showTitle: true,
          showDescription: true,
          backgroundColor: '#FFFFFF',
          textColor: '#000000',
          accentColor: '#FF5722',
          borderRadius: 8,
          padding: 16,
          fontSize: 14,
          fontFamily: 'System',
          animation: true,
          hapticFeedback: true,
          soundEffects: false,
        },
        isEnabled: true,
        isDefault: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'budget-widget',
        name: 'Budget Widget',
        description: 'Shows your budget progress',
        type: 'budget',
        size: 'medium',
        platform: 'both',
        category: 'financial',
        icon: '📊',
        color: '#2196F3',
        dataSource: 'budget',
        refreshInterval: 60,
        permissions: ['read_budget'],
        settings: {
          showAmount: true,
          showCurrency: true,
          showDate: false,
          showTime: false,
          showIcon: true,
          showTitle: true,
          showDescription: true,
          backgroundColor: '#FFFFFF',
          textColor: '#000000',
          accentColor: '#2196F3',
          borderRadius: 8,
          padding: 16,
          fontSize: 14,
          fontFamily: 'System',
          animation: true,
          hapticFeedback: true,
          soundEffects: false,
        },
        isEnabled: true,
        isDefault: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'quick-actions-widget',
        name: 'Quick Actions Widget',
        description: 'Quick access to common actions',
        type: 'quick_actions',
        size: 'large',
        platform: 'both',
        category: 'productivity',
        icon: '⚡',
        color: '#9C27B0',
        dataSource: 'actions',
        refreshInterval: 120,
        permissions: ['read_actions'],
        settings: {
          showAmount: false,
          showCurrency: false,
          showDate: false,
          showTime: false,
          showIcon: true,
          showTitle: true,
          showDescription: false,
          backgroundColor: '#FFFFFF',
          textColor: '#000000',
          accentColor: '#9C27B0',
          borderRadius: 8,
          padding: 16,
          fontSize: 14,
          fontFamily: 'System',
          animation: true,
          hapticFeedback: true,
          soundEffects: false,
        },
        isEnabled: true,
        isDefault: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  }
}

export const widgetService = new WidgetService();
