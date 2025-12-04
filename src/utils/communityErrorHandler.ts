/**
 * Community Error Handler
 *
 * Centralized error handling for community features with consistent
 * error messages, logging, and user feedback.
 */

import { Alert } from 'react-native';
import { devConsole } from './consoleCleanup';

export interface CommunityError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
  userId?: string;
  action?: string;
}

export interface ErrorHandlingOptions {
  showAlert?: boolean;
  logError?: boolean;
  fallbackMessage?: string;
  onError?: (error: CommunityError) => void;
}

class CommunityErrorHandler {
  private errorHistory: CommunityError[] = [];
  private maxHistorySize = 50;

  handleError(
    error: Error | string | any,
    context: string,
    options: ErrorHandlingOptions = {}
  ): CommunityError {
    const {
      showAlert = true,
      logError = true,
      fallbackMessage = 'Something went wrong. Please try again.',
      onError,
    } = options;

    const communityError: CommunityError = {
      code: this.extractErrorCode(error),
      message: this.extractErrorMessage(error),
      details: error,
      timestamp: new Date(),
      action: context,
    };

    this.addToHistory(communityError);

    if (logError) {
      this.logError(communityError, context);
    }

    if (showAlert) {
      this.showErrorAlert(communityError, fallbackMessage);
    }

    if (onError) {
      onError(communityError);
    }

    return communityError;
  }

  handleActionError(
    action: string,
    error: Error | string | any,
    options: ErrorHandlingOptions = {}
  ): CommunityError {
    return this.handleError(error, `Community Action: ${action}`, {
      ...options,
      fallbackMessage: `Failed to ${action}. Please try again.`,
    });
  }

  handleDataLoadingError(
    dataType: string,
    error: Error | string | any,
    options: ErrorHandlingOptions = {}
  ): CommunityError {
    return this.handleError(error, `Data Loading: ${dataType}`, {
      ...options,
      fallbackMessage: `Failed to load ${dataType}. Please refresh and try again.`,
    });
  }

  handleNetworkError(
    operation: string,
    error: Error | string | any,
    options: ErrorHandlingOptions = {}
  ): CommunityError {
    return this.handleError(error, `Network Error: ${operation}`, {
      ...options,
      fallbackMessage: 'Network error. Please check your connection and try again.',
    });
  }

  handleAuthError(
    operation: string,
    error: Error | string | any,
    options: ErrorHandlingOptions = {}
  ): CommunityError {
    return this.handleError(error, `Auth Error: ${operation}`, {
      ...options,
      fallbackMessage: 'Please log in to continue.',
    });
  }

  handleValidationError(
    field: string,
    error: Error | string | any,
    options: ErrorHandlingOptions = {}
  ): CommunityError {
    return this.handleError(error, `Validation Error: ${field}`, {
      ...options,
      fallbackMessage: `Please check your ${field} and try again.`,
    });
  }

  private extractErrorCode(error: any): string {
    if (typeof error === 'string') {
      return 'STRING_ERROR';
    }
    if (error?.code) {
      return error.code;
    }
    if (error?.name) {
      return error.name;
    }
    return 'UNKNOWN_ERROR';
  }

  private extractErrorMessage(error: any): string {
    if (typeof error === 'string') {
      return error;
    }
    if (error?.message) {
      return error.message;
    }
    if (error?.error) {
      return error.error;
    }
    return 'An unknown error occurred';
  }

  private addToHistory(error: CommunityError): void {
    this.errorHistory.unshift(error);
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory = this.errorHistory.slice(0, this.maxHistorySize);
    }
  }

  private logError(error: CommunityError, context: string): void {
    devConsole.error(`❌ Community Error [${context}]:`, {
      code: error.code,
      message: error.message,
      timestamp: error.timestamp,
      action: error.action,
      details: error.details,
    });
  }

  private showErrorAlert(error: CommunityError, fallbackMessage: string): void {
    const message = error.message || fallbackMessage;
    Alert.alert('Error', message, [{ text: 'OK', style: 'default' }]);
  }

  getErrorHistory(): CommunityError[] {
    return [...this.errorHistory];
  }

  clearErrorHistory(): void {
    this.errorHistory = [];
  }

  getErrorStats(): {
    totalErrors: number;
    errorsByCode: Record<string, number>;
    recentErrors: CommunityError[];
  } {
    const errorsByCode = this.errorHistory.reduce((acc, error) => {
      acc[error.code] = (acc[error.code] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalErrors: this.errorHistory.length,
      errorsByCode,
      recentErrors: this.errorHistory.slice(0, 10),
    };
  }

  isRecoverableError(error: CommunityError): boolean {
    const recoverableCodes = [
      'NETWORK_ERROR',
      'TIMEOUT_ERROR',
      'RATE_LIMIT_ERROR',
      'TEMPORARY_ERROR',
    ];
    return recoverableCodes.includes(error.code);
  }

  getRetryDelay(error: CommunityError): number {
    const retryDelays: Record<string, number> = {
      NETWORK_ERROR: 2000,
      TIMEOUT_ERROR: 3000,
      RATE_LIMIT_ERROR: 5000,
      TEMPORARY_ERROR: 1000,
    };
    return retryDelays[error.code] || 1000;
  }
}

export const communityErrorHandler = new CommunityErrorHandler();
export default communityErrorHandler;

