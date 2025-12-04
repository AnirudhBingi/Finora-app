import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

export interface PerformanceMetric {
  id: string;
  timestamp: Date;
  type: 'firebase_operation' | 'api_call' | 'ui_render' | 'navigation' | 'data_sync';
  name: string;
  duration: number; // milliseconds
  success: boolean;
  error?: string;
  metadata: {
    userId?: string;
    screen?: string;
    component?: string;
    dataSize?: number;
    networkType?: string;
    deviceInfo?: string;
  };
}

export interface FirebaseOperationMetric extends PerformanceMetric {
  type: 'firebase_operation';
  operation: 'read' | 'write' | 'delete' | 'query' | 'listener';
  collection: string;
  documentId?: string;
  queryComplexity?: 'simple' | 'medium' | 'complex';
  dataSize?: number;
}

export interface PerformanceReport {
  totalOperations: number;
  averageResponseTime: number;
  successRate: number;
  slowestOperations: PerformanceMetric[];
  errorRate: number;
  recommendations: string[];
}

class PerformanceMonitoringService {
  private static instance: PerformanceMonitoringService;
  private metrics: PerformanceMetric[] = [];
  private maxMetrics = 1000; // Keep last 1000 metrics
  private isEnabled = true;

  private constructor() {
    this.setupPerformanceMonitoring();
  }

  public static getInstance(): PerformanceMonitoringService {
    if (!PerformanceMonitoringService.instance) {
      PerformanceMonitoringService.instance = new PerformanceMonitoringService();
    }
    return PerformanceMonitoringService.instance;
  }

  // Public methods
  public startTimer(operationName: string): string {
    if (!this.isEnabled) return '';
    
    const timerId = `timer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    (global as any)[timerId] = Date.now();
    return timerId;
  }

  public endTimer(
    timerId: string,
    type: PerformanceMetric['type'],
    name: string,
    success: boolean = true,
    error?: string,
    metadata: Partial<PerformanceMetric['metadata']> = {}
  ): void {
    if (!this.isEnabled || !timerId || !(global as any)[timerId]) return;

    const startTime = (global as any)[timerId];
    const endTime = Date.now();
    const duration = endTime - startTime;

    // Clean up timer
    delete (global as any)[timerId];

    this.recordMetric({
      id: this.generateMetricId(),
      timestamp: new Date(),
      type,
      name,
      duration,
      success,
      error,
      metadata,
    });
  }

  public async measureFirebaseOperation<T>(
    operation: () => Promise<T>,
    operationName: string,
    operationType: FirebaseOperationMetric['operation'],
    collection: string,
    metadata: Partial<FirebaseOperationMetric['metadata']> = {}
  ): Promise<T> {
    const timerId = this.startTimer(operationName);
    
    try {
      const result = await operation();
      
      this.endTimer(timerId, 'firebase_operation', operationName, true, undefined, {
        ...metadata,
        collection,
        operation: operationType,
      });
      
      return result;
    } catch (error) {
      this.endTimer(timerId, 'firebase_operation', operationName, false, error instanceof Error ? error.message : String(error), {
        ...metadata,
        collection,
        operation: operationType,
      });
      throw error;
    }
  }

  public recordMetric(metric: Omit<PerformanceMetric, 'id'>): void {
    if (!this.isEnabled) return;

    const fullMetric: PerformanceMetric = {
      ...metric,
      id: this.generateMetricId(),
    };

    this.metrics.push(fullMetric);

    // Keep only the last maxMetrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }

    // Log slow operations
    if (metric.duration > 1000) { // 1 second threshold
      console.warn(`🐌 Slow operation detected: ${metric.name} took ${metric.duration}ms`);
    }

    // Log failed operations
    if (!metric.success) {
      console.error(`❌ Failed operation: ${metric.name} - ${metric.error}`);
    }
  }

  public getPerformanceReport(): PerformanceReport {
    if (this.metrics.length === 0) {
      return {
        totalOperations: 0,
        averageResponseTime: 0,
        successRate: 100,
        slowestOperations: [],
        errorRate: 0,
        recommendations: [],
      };
    }

    const totalOperations = this.metrics.length;
    const successfulOperations = this.metrics.filter(m => m.success).length;
    const totalDuration = this.metrics.reduce((sum, m) => sum + m.duration, 0);
    const averageResponseTime = totalDuration / totalOperations;
    const successRate = (successfulOperations / totalOperations) * 100;
    const errorRate = 100 - successRate;

    // Get slowest operations (top 5)
    const slowestOperations = [...this.metrics]
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 5);

    // Generate recommendations
    const recommendations = this.generateRecommendations();

    return {
      totalOperations,
      averageResponseTime,
      successRate,
      slowestOperations,
      errorRate,
      recommendations,
    };
  }

  public getFirebaseMetrics(): FirebaseOperationMetric[] {
    return this.metrics.filter((m): m is FirebaseOperationMetric => m.type === 'firebase_operation');
  }

  public getMetricsByType(type: PerformanceMetric['type']): PerformanceMetric[] {
    return this.metrics.filter(m => m.type === type);
  }

  public getMetricsByCollection(collection: string): FirebaseOperationMetric[] {
    return this.getFirebaseMetrics().filter(m => m.collection === collection);
  }

  public async saveMetricsToFirebase(userId: string): Promise<void> {
    try {
      const metricsRef = doc(db, 'users', userId, 'performanceMetrics', 'latest');
      const report = this.getPerformanceReport();
      
      await setDoc(metricsRef, {
        report,
        metrics: this.metrics.slice(-100), // Save last 100 metrics
        timestamp: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Performance metrics saved to Firebase');
    } catch (error) {
      console.warn('⚠️ Failed to save performance metrics to Firebase:', error);
    }
  }

  public clearMetrics(): void {
    this.metrics = [];
    console.log('🧹 Performance metrics cleared');
  }

  public enable(): void {
    this.isEnabled = true;
    console.log('✅ Performance monitoring enabled');
  }

  public disable(): void {
    this.isEnabled = false;
    console.log('⏸️ Performance monitoring disabled');
  }

  public isMonitoringEnabled(): boolean {
    return this.isEnabled;
  }

  // Private methods
  private setupPerformanceMonitoring(): void {
    // Monitor Firebase operations
    this.setupFirebaseMonitoring();
    
    // Monitor navigation performance
    this.setupNavigationMonitoring();
    
    // Monitor UI render performance
    this.setupUIMonitoring();
  }

  private setupFirebaseMonitoring(): void {
    // Override Firebase methods to add performance monitoring
    const originalGetDocs = (global as any).getDocs;
    if (typeof originalGetDocs === 'function') {
      (global as any).getDocs = async (...args: any[]) => {
        const startTime = Date.now();
        try {
          const result = await originalGetDocs(...args);
          const duration = Date.now() - startTime;
          
          this.recordMetric({
            id: this.generateMetricId(),
            timestamp: new Date(),
            type: 'firebase_operation',
            name: 'getDocs',
            duration,
            success: true,
            metadata: {
              operation: 'query',
              collection: args[0]?.path || 'unknown',
            },
          });
          
          return result;
        } catch (error) {
          const duration = Date.now() - startTime;
          
          this.recordMetric({
            id: this.generateMetricId(),
            timestamp: new Date(),
            type: 'firebase_operation',
            name: 'getDocs',
            duration,
            success: false,
            error: error instanceof Error ? error.message : String(error),
            metadata: {
              operation: 'query',
              collection: args[0]?.path || 'unknown',
            },
          });
          
          throw error;
        }
      };
    }
  }

  private setupNavigationMonitoring(): void {
    // Monitor navigation performance
    if (typeof (global as any).navigation !== 'undefined') {
      const originalNavigate = (global as any).navigation.navigate;
      if (typeof originalNavigate === 'function') {
        (global as any).navigation.navigate = (...args: any[]) => {
          const startTime = Date.now();
          const result = originalNavigate(...args);
          
          // Measure navigation time
          setTimeout(() => {
            const duration = Date.now() - startTime;
            this.recordMetric({
              id: this.generateMetricId(),
              timestamp: new Date(),
              type: 'navigation',
              name: `navigate_to_${args[0]}`,
              duration,
              success: true,
              metadata: {
                screen: args[0],
                params: args[1],
              },
            });
          }, 100);
          
          return result;
        };
      }
    }
  }

  private setupUIMonitoring(): void {
    // Monitor UI render performance
    if (typeof (global as any).requestAnimationFrame !== 'undefined') {
      const originalRAF = (global as any).requestAnimationFrame;
      (global as any).requestAnimationFrame = (callback: FrameRequestCallback) => {
        const startTime = performance.now();
        
        return originalRAF((timestamp) => {
          const duration = performance.now() - startTime;
          
          this.recordMetric({
            id: this.generateMetricId(),
            timestamp: new Date(),
            type: 'ui_render',
            name: 'requestAnimationFrame',
            duration,
            success: true,
            metadata: {
              timestamp,
            },
          });
          
          callback(timestamp);
        });
      };
    }
  }

  private generateMetricId(): string {
    return `metric_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    const firebaseMetrics = this.getFirebaseMetrics();

    // Check for slow Firebase operations
    const slowOperations = firebaseMetrics.filter(m => m.duration > 1000);
    if (slowOperations.length > 0) {
      recommendations.push(`Consider optimizing ${slowOperations.length} slow Firebase operations`);
    }

    // Check for high error rates
    const errorRate = this.getPerformanceReport().errorRate;
    if (errorRate > 10) {
      recommendations.push(`High error rate (${errorRate.toFixed(1)}%). Review error handling and network connectivity.`);
    }

    // Check for large data operations
    const largeDataOps = firebaseMetrics.filter(m => (m.dataSize || 0) > 1000000); // 1MB
    if (largeDataOps.length > 0) {
      recommendations.push(`Consider pagination for large data operations (${largeDataOps.length} operations > 1MB)`);
    }

    // Check for complex queries
    const complexQueries = firebaseMetrics.filter(m => m.queryComplexity === 'complex');
    if (complexQueries.length > 0) {
      recommendations.push(`Optimize ${complexQueries.length} complex Firebase queries with proper indexing`);
    }

    // Check average response time
    const avgResponseTime = this.getPerformanceReport().averageResponseTime;
    if (avgResponseTime > 500) {
      recommendations.push(`High average response time (${avgResponseTime.toFixed(0)}ms). Consider caching and optimization.`);
    }

    return recommendations;
  }
}

export const performanceMonitoringService = PerformanceMonitoringService.getInstance();
