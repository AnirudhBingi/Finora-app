import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

export interface ErrorLog {
  id: string;
  timestamp: Date;
  error: {
    message: string;
    stack?: string;
    code?: string;
    name?: string;
  };
  context: {
    userId?: string;
    screen?: string;
    action?: string;
    component?: string;
    data?: any;
  };
  severity: 'low' | 'medium' | 'high' | 'critical';
  resolved: boolean;
  resolution?: string;
  metadata?: {
    appVersion?: string;
    deviceInfo?: string;
    networkStatus?: string;
    firebaseStatus?: string;
  };
}

export interface ErrorRecoveryStrategy {
  canRecover: boolean;
  recoveryAction?: () => Promise<void>;
  fallbackAction?: () => void;
  userMessage?: string;
}

class ErrorLoggingService {
  private static instance: ErrorLoggingService;
  private errorQueue: ErrorLog[] = [];
  private isProcessing = false;
  private maxRetries = 3;
  private retryDelay = 1000; // 1 second

  private constructor() {
    this.setupGlobalErrorHandling();
  }

  public static getInstance(): ErrorLoggingService {
    if (!ErrorLoggingService.instance) {
      ErrorLoggingService.instance = new ErrorLoggingService();
    }
    return ErrorLoggingService.instance;
  }

  // Public methods
  public async logError(
    error: Error | string,
    context: Partial<ErrorLog['context']> = {},
    severity: ErrorLog['severity'] = 'medium'
  ): Promise<string> {
    const errorLog: ErrorLog = {
      id: this.generateErrorId(),
      timestamp: new Date(),
      error: this.normalizeError(error),
      context: {
        ...context,
        timestamp: new Date().toISOString(),
      },
      severity,
      resolved: false,
      metadata: await this.getMetadata(),
    };

    // Add to queue for processing
    this.errorQueue.push(errorLog);

    // Process queue if not already processing
    if (!this.isProcessing) {
      this.processErrorQueue();
    }

    // Return error ID for tracking
    return errorLog.id;
  }

  public async logCriticalError(
    error: Error | string,
    context: Partial<ErrorLog['context']> = {},
    userId?: string
  ): Promise<string> {
    const errorId = await this.logError(error, context, 'critical');
    
    // For critical errors, try to save immediately
    if (userId) {
      try {
        await this.saveErrorToFirebase(errorId, userId);
      } catch (firebaseError) {
        console.error('Failed to save critical error to Firebase:', firebaseError);
      }
    }

    return errorId;
  }

  public async resolveError(errorId: string, resolution: string): Promise<void> {
    try {
      const errorIndex = this.errorQueue.findIndex(e => e.id === errorId);
      if (errorIndex !== -1) {
        this.errorQueue[errorIndex].resolved = true;
        this.errorQueue[errorId].resolution = resolution;
        
        // Update in Firebase if possible
        await this.updateErrorInFirebase(errorId, resolution);
      }
    } catch (error) {
      console.warn('Failed to resolve error:', error);
    }
  }

  public getErrorRecoveryStrategy(error: Error | string): ErrorRecoveryStrategy {
    const errorMessage = typeof error === 'string' ? error : error.message;
    const errorCode = typeof error === 'object' ? (error as any).code : undefined;

    // Firebase-specific error recovery strategies
    if (errorCode) {
      switch (errorCode) {
        case 'auth/user-not-found':
          return {
            canRecover: true,
            recoveryAction: async () => {
              // Redirect to login
              console.log('Redirecting to login due to user not found');
            },
            userMessage: 'Please sign in again to continue.',
          };

        case 'auth/network-request-failed':
          return {
            canRecover: true,
            recoveryAction: async () => {
              // Wait and retry
              await this.delay(2000);
            },
            userMessage: 'Network error. Retrying...',
          };

        case 'permission-denied':
          return {
            canRecover: false,
            userMessage: 'Access denied. Please contact support.',
          };

        case 'unavailable':
          return {
            canRecover: true,
            recoveryAction: async () => {
              // Wait and retry
              await this.delay(5000);
            },
            userMessage: 'Service temporarily unavailable. Retrying...',
          };

        default:
          break;
      }
    }

    // Generic error recovery strategies
    if (errorMessage.includes('network') || errorMessage.includes('connection')) {
      return {
        canRecover: true,
        recoveryAction: async () => {
          await this.delay(3000);
        },
        userMessage: 'Network issue detected. Retrying...',
      };
    }

    if (errorMessage.includes('permission') || errorMessage.includes('unauthorized')) {
      return {
        canRecover: false,
        userMessage: 'Access denied. Please check your permissions.',
      };
    }

    if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
      return {
        canRecover: false,
        userMessage: 'Service limit reached. Please try again later.',
      };
    }

    // Default strategy
    return {
      canRecover: false,
      userMessage: 'An unexpected error occurred. Please try again.',
    };
  }

  public async retryOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = this.maxRetries,
    context?: Partial<ErrorLog['context']>
  ): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        // Log the error
        await this.logError(lastError, {
          ...context,
          action: `retry_attempt_${attempt}`,
        }, attempt === maxRetries ? 'high' : 'medium');

        // If this is the last attempt, throw the error
        if (attempt === maxRetries) {
          throw lastError;
        }

        // Wait before retrying
        const delay = this.retryDelay * Math.pow(2, attempt - 1); // Exponential backoff
        await this.delay(delay);
      }
    }

    throw lastError || new Error('Operation failed after all retry attempts');
  }

  public getErrorStats(): {
    totalErrors: number;
    resolvedErrors: number;
    criticalErrors: number;
    errorsBySeverity: Record<ErrorLog['severity'], number>;
  } {
    const stats = {
      totalErrors: this.errorQueue.length,
      resolvedErrors: this.errorQueue.filter(e => e.resolved).length,
      criticalErrors: this.errorQueue.filter(e => e.severity === 'critical').length,
      errorsBySeverity: {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      } as Record<ErrorLog['severity'], number>,
    };

    this.errorQueue.forEach(error => {
      stats.errorsBySeverity[error.severity]++;
    });

    return stats;
  }

  public clearResolvedErrors(): void {
    this.errorQueue = this.errorQueue.filter(e => !e.resolved);
  }

  // Private methods
  private setupGlobalErrorHandling(): void {
    try {
      // React Native global error handler (Hermes safe)
      const g: any = global as any;
      if (g?.ErrorUtils?.setGlobalHandler) {
        const defaultHandler = g.ErrorUtils.getGlobalHandler && g.ErrorUtils.getGlobalHandler();
        g.ErrorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
          this.logError(
            error instanceof Error ? error : new Error(String(error)),
            { action: isFatal ? 'fatal' : 'error' },
            isFatal ? 'critical' : 'high'
          );
          if (typeof defaultHandler === 'function') {
            defaultHandler(error, isFatal);
          }
        });
      }

      // Node.js-only handlers (guarded for RN/Hermes)
      const maybeProcess: any = (global as any).process;
      if (maybeProcess && typeof maybeProcess.on === 'function') {
        // Handle unhandled promise rejections
        maybeProcess.on('unhandledRejection', (reason: any) => {
          this.logError(
            reason instanceof Error ? reason : new Error(String(reason)),
            { action: 'unhandled_rejection' },
            'high'
          );
        });

        // Handle uncaught exceptions
        maybeProcess.on('uncaughtException', (error: any) => {
          this.logError(error instanceof Error ? error : new Error(String(error)), { action: 'uncaught_exception' }, 'critical');
        });
      }
    } catch (_e) {
      // Silently ignore if environment doesn't support global handlers
    }
  }

  private async processErrorQueue(): Promise<void> {
    if (this.isProcessing || this.errorQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    try {
      while (this.errorQueue.length > 0) {
        const errorLog = this.errorQueue.shift();
        if (errorLog) {
          await this.processError(errorLog);
        }
      }
    } catch (error) {
      console.error('Error processing error queue:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  private async processError(errorLog: ErrorLog): Promise<void> {
    try {
      // Try to save to Firebase if user is available
      if (errorLog.context.userId) {
        await this.saveErrorToFirebase(errorLog.id, errorLog.context.userId);
      }

      // Development logging removed for production

      // For critical errors, show user notification
      if (errorLog.severity === 'critical') {
        this.showCriticalErrorNotification(errorLog);
      }

    } catch (error) {
      console.warn('Failed to process error:', error);
    }
  }

  private async saveErrorToFirebase(errorId: string, userId: string): Promise<void> {
    try {
      const errorRef = doc(db, 'users', userId, 'errorLogs', errorId);
      const errorLog = this.errorQueue.find(e => e.id === errorId);
      
      if (errorLog) {
        await setDoc(errorRef, {
          ...sanitizeForFirestore(errorLog),
          timestamp: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.warn('Failed to save error to Firebase:', error);
    }
  }

  private async updateErrorInFirebase(errorId: string, resolution: string): Promise<void> {
    try {
      const errorLog = this.errorQueue.find(e => e.id === errorId);
      if (errorLog?.context.userId) {
        const errorRef = doc(db, 'users', errorLog.context.userId, 'errorLogs', errorId);
        await setDoc(errorRef, {
          resolved: true,
          resolution,
          updatedAt: serverTimestamp(),
        }, { merge: true });
      }
    } catch (error) {
      console.warn('Failed to update error in Firebase:', error);
    }
  }

  private normalizeError(error: Error | string): ErrorLog['error'] {
    if (typeof error === 'string') {
      return {
        message: error,
        name: 'StringError',
      };
    }

    return {
      message: error.message || 'Unknown error',
      stack: error.stack,
      code: (error as any).code,
      name: error.name || 'Error',
    };
  }

  private generateErrorId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async getMetadata(): Promise<ErrorLog['metadata']> {
    return {
      appVersion: '1.0.0', // TODO: Get from app config
      deviceInfo: 'React Native', // TODO: Get device info
      networkStatus: 'unknown', // TODO: Get network status
      firebaseStatus: 'connected', // TODO: Check Firebase connection
    };
  }

  private showCriticalErrorNotification(errorLog: ErrorLog): void {
    // TODO: Implement user notification system
    console.error('🚨 CRITICAL ERROR:', errorLog.error.message);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const errorLoggingService = ErrorLoggingService.getInstance();
