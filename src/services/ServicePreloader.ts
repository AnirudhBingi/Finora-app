/**
 * Service Preloader
 * 
 * Preloads commonly used services in the background after app startup
 * to prevent empty loading screens when navigating to screens that need them.
 * 
 * Strategy:
 * 1. Load critical services immediately after app startup (non-blocking)
 * 2. Load services based on navigation patterns (preload likely screens)
 * 3. Track which services are loaded to avoid duplicate loading
 */

import { devConsole } from '../utils/consoleCleanup';
import { advancedFeaturesService } from './facade/advancedFeaturesService';
import { loadNotificationService } from '../utils/lazyServices';

interface ServiceLoadStatus {
  loaded: boolean;
  loading: boolean;
  error: Error | null;
  loadTime?: number;
}

class ServicePreloader {
  private static instance: ServicePreloader;
  private serviceStatus: Map<string, ServiceLoadStatus> = new Map();
  private preloadQueue: Array<() => Promise<void>> = [];
  private isPreloading = false;

  private constructor() {}

  public static getInstance(): ServicePreloader {
    if (!ServicePreloader.instance) {
      ServicePreloader.instance = new ServicePreloader();
    }
    return ServicePreloader.instance;
  }

  /**
   * Preload a service (idempotent - won't load twice)
   */
  public async preloadService(serviceName: string, loader: () => Promise<any>): Promise<void> {
    // Check if already loaded or loading
    const status = this.serviceStatus.get(serviceName);
    if (status?.loaded) {
      return; // Already loaded
    }
    if (status?.loading) {
      // Wait for existing load to complete
      return new Promise((resolve) => {
        const checkInterval = setInterval(() => {
          const currentStatus = this.serviceStatus.get(serviceName);
          if (currentStatus?.loaded || currentStatus?.error) {
            clearInterval(checkInterval);
            resolve();
          }
        }, 50);
      });
    }

    // Mark as loading
    this.serviceStatus.set(serviceName, { loaded: false, loading: true, error: null });
    const startTime = Date.now();

    try {
      await loader();
      const loadTime = Date.now() - startTime;
      this.serviceStatus.set(serviceName, { loaded: true, loading: false, error: null, loadTime });
      devConsole.log(`✅ Preloaded service: ${serviceName} (${loadTime}ms)`);
    } catch (error) {
      const loadTime = Date.now() - startTime;
      this.serviceStatus.set(serviceName, { 
        loaded: false, 
        loading: false, 
        error: error as Error,
        loadTime 
      });
      devConsole.warn(`⚠️ Failed to preload service: ${serviceName}`, error);
    }
  }

  /**
   * Check if a service is loaded
   */
  public isServiceLoaded(serviceName: string): boolean {
    return this.serviceStatus.get(serviceName)?.loaded ?? false;
  }

  /**
   * Get service load status
   */
  public getServiceStatus(serviceName: string): ServiceLoadStatus | null {
    return this.serviceStatus.get(serviceName) ?? null;
  }

  /**
   * Preload critical services used across multiple screens
   * Called after app startup (non-blocking)
   */
  public async preloadCriticalServices(): Promise<void> {
    if (this.isPreloading) {
      return; // Already preloading
    }

    this.isPreloading = true;
    devConsole.log('🚀 Starting critical services preload...');

    // Preload in parallel (but with delay to not block startup)
    setTimeout(() => {
      Promise.all([
        // Services used in multiple screens/components
        this.preloadService('NotificationService', () => loadNotificationService()),
        this.preloadService('BillchopReminders', async () => {
          const { billchopService } = await import('./facade/billchopService');
          await billchopService.reminders.warmup();
        }),
        this.preloadService('BillchopTemplates', async () => {
          const { billchopService } = await import('./facade/billchopService');
          await billchopService.templates.warmup();
        }),
      ]).then(() => {
        devConsole.log('✅ Critical services preload complete');
        this.isPreloading = false;
      }).catch((error) => {
        devConsole.warn('⚠️ Critical services preload had errors:', error);
        this.isPreloading = false;
      });
    }, 2000); // Wait 2 seconds after app startup to not block initial render
  }

  /**
   * Preload services for a specific screen/feature
   * Called when user is likely to navigate to that screen
   */
  public async preloadForScreen(screenName: string): Promise<void> {
    const screenPreloaders: Record<string, Array<() => Promise<any>>> = {
      'BillchopCreate': [
        () => import('./facade/billchopService').then(async (m) => {
          await m.billchopService.templates.warmup();
        }),
        () => import('./facade/billchopService').then(async (m) => {
          await m.billchopService.reminders.warmup();
        }),
        () => loadNotificationService(),
      ],
      'Personal': [],
      'Community': [
        () =>
          import('./facade/communityService').then(async (m) => {
            const { getCurrentUserId } = await import('../utils/authUtils');
            const userId = getCurrentUserId?.();
            await m.communityService.hydrateCommunity(userId);
          }),
      ],
      'EnhancedAIChat': [
        () => advancedFeaturesService.preloadFeature('ai'),
      ],
      'UniversalReceiptScan': [
        () => advancedFeaturesService.preloadFeature('receipt'),
      ],
      'SettleUp': [
        () => import('./facade/billchopService').then(async (m) => {
          await m.billchopService.reminders.warmup();
        }),
        () => loadNotificationService(),
      ],
    };

    const preloaders = screenPreloaders[screenName];
    if (!preloaders) {
      return; // No preloaders for this screen
    }

    devConsole.log(`🚀 Preloading services for screen: ${screenName}`);
    
    await Promise.all(
      preloaders.map((loader, index) => 
        this.preloadService(`${screenName}_${index}`, loader)
      )
    );
  }

  /**
   * Preload services when user hovers/focuses on navigation item
   * (Proactive preloading based on user intent)
   */
  public async preloadOnNavigationIntent(routeName: string): Promise<void> {
    // Map route names to screen names
    const routeToScreen: Record<string, string> = {
      'BillchopCreate': 'BillchopCreate',
      'BillchopCreate_Wizard': 'BillchopCreate',
      'Personal': 'Personal',
      'EnhancedCommunity': 'Community',
      'EnhancedAIChat': 'EnhancedAIChat',
      'UniversalReceiptScan': 'UniversalReceiptScan',
      'SettleUp': 'SettleUp',
    };

    const screenName = routeToScreen[routeName];
    if (screenName) {
      await this.preloadForScreen(screenName);
    }
  }

  /**
   * Get preload statistics
   */
  public getPreloadStats(): {
    total: number;
    loaded: number;
    loading: number;
    failed: number;
    averageLoadTime: number;
  } {
    const services = Array.from(this.serviceStatus.values());
    const loaded = services.filter(s => s.loaded).length;
    const loading = services.filter(s => s.loading).length;
    const failed = services.filter(s => s.error).length;
    const loadedServices = services.filter(s => s.loaded && s.loadTime);
    const avgLoadTime = loadedServices.length > 0
      ? loadedServices.reduce((sum, s) => sum + (s.loadTime || 0), 0) / loadedServices.length
      : 0;

    return {
      total: services.length,
      loaded,
      loading,
      failed,
      averageLoadTime: Math.round(avgLoadTime),
    };
  }
}

export const servicePreloader = ServicePreloader.getInstance();
export default servicePreloader;

