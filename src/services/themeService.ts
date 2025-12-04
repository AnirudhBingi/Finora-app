import AsyncStorage from '@react-native-async-storage/async-storage';

export type Theme = 'light' | 'dark' | 'system';

class ThemeService {
  private static instance: ThemeService;
  private currentTheme: Theme = 'light';
  private listeners: ((theme: Theme) => void)[] = [];

  private constructor() {}

  public static getInstance(): ThemeService {
    if (!ThemeService.instance) {
      ThemeService.instance = new ThemeService();
    }
    return ThemeService.instance;
  }

  /**
   * Initialize the theme service
   */
  async initialize(): Promise<void> {
    try {
      const savedTheme = await AsyncStorage.getItem('user-theme');
      if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system')) {
        this.currentTheme = savedTheme as Theme;
      }
      console.log('✅ Theme service initialized with theme:', this.currentTheme);
    } catch (error) {
      console.warn('⚠️ Failed to load theme preference, using default:', error);
      this.currentTheme = 'light';
    }
  }

  /**
   * Get current theme
   */
  getCurrentTheme(): Theme {
    return this.currentTheme;
  }

  /**
   * Set theme and save to storage
   */
  async setTheme(theme: Theme): Promise<void> {
    try {
      this.currentTheme = theme;
      await AsyncStorage.setItem('user-theme', theme);
      this.notifyListeners(theme);
      console.log('✅ Theme changed to:', theme);
    } catch (error) {
      console.error('❌ Failed to save theme preference:', error);
    }
  }

  /**
   * Toggle between light and dark themes
   */
  async toggleTheme(): Promise<void> {
    const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    await this.setTheme(newTheme);
  }

  /**
   * Add theme change listener
   */
  addListener(listener: (theme: Theme) => void): () => void {
    this.listeners.push(listener);
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify all listeners of theme change
   */
  private notifyListeners(theme: Theme): void {
    this.listeners.forEach(listener => {
      try {
        listener(theme);
      } catch (error) {
        console.error('❌ Theme listener error:', error);
      }
    });
  }

  /**
   * Check if current theme is dark
   */
  isDarkTheme(): boolean {
    return this.currentTheme === 'dark';
  }

  /**
   * Check if current theme is light
   */
  isLightTheme(): boolean {
    return this.currentTheme === 'light';
  }

  /**
   * Check if using system theme
   */
  isSystemTheme(): boolean {
    return this.currentTheme === 'system';
  }
}

export const themeService = ThemeService.getInstance();
export default themeService;
