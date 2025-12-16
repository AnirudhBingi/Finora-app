/**
 * Comprehensive Error Boundary Component
 * 
 * Provides robust error handling with user-friendly error screens,
 * recovery options, and detailed error reporting.
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { handleError } from '../utils/errorHandlingUtils';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string;
  retryCount: number;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  resetOnPropsChange?: boolean;
  resetKeys?: Array<string | number>;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private resetTimeoutId: NodeJS.Timeout | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
      retryCount: 0
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
      errorId: `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error details
    console.error('🚨 Error Boundary caught an error:', error);
    console.error('🚨 Error Info:', errorInfo);

    // Update state
    this.setState({
      error,
      errorInfo
    });

    // Call custom error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Log error for debugging
    handleError(error, {
      feature: 'error-boundary',
      action: 'catch error',
      additionalData: {
        errorId: this.state.errorId,
        componentStack: errorInfo.componentStack,
        retryCount: this.state.retryCount
      }
    }, {
      showAlert: false,
      logError: true,
      severity: 'critical'
    });
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    const { resetKeys, resetOnPropsChange } = this.props;
    const { hasError } = this.state;

    if (hasError && resetOnPropsChange) {
      if (resetKeys) {
        const hasResetKeyChanged = resetKeys.some((key, index) => 
          key !== prevProps.resetKeys?.[index]
        );
        
        if (hasResetKeyChanged) {
          this.resetErrorBoundary();
        }
      } else {
        this.resetErrorBoundary();
      }
    }
  }

  componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
    }
  }

  resetErrorBoundary = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
      retryCount: this.state.retryCount + 1
    });
  };

  handleRetry = () => {
    this.resetErrorBoundary();
  };

  handleReportError = () => {
    const { error, errorInfo, errorId } = this.state;
    
    Alert.alert(
      'Report Error',
      'Would you like to report this error to help improve the app?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          onPress: () => {
            // In a real app, this would send error details to a crash reporting service
            console.log('📧 Error Report:', {
              errorId,
              error: error?.message,
              stack: error?.stack,
              componentStack: errorInfo?.componentStack,
              timestamp: new Date().toISOString(),
              userAgent: 'React Native App',
              version: '1.0.0' // This would come from app config
            });
            
            Alert.alert('Thank You', 'Error report sent successfully.');
          }
        }
      ]
    );
  };

  render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return <ErrorFallback 
        error={this.state.error}
        errorInfo={this.state.errorInfo}
        errorId={this.state.errorId}
        retryCount={this.state.retryCount}
        onRetry={this.handleRetry}
        onReportError={this.handleReportError}
      />;
    }

    return this.props.children;
  }
}

// Error Fallback Component
interface ErrorFallbackProps {
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string;
  retryCount: number;
  onRetry: () => void;
  onReportError: () => void;
}

function ErrorFallback({ 
  error, 
  errorInfo, 
  errorId, 
  retryCount, 
  onRetry, 
  onReportError 
}: ErrorFallbackProps) {
  const { colors, isDark } = useTheme();

  return (
    <View style={{
      flex: 1,
      backgroundColor: colors.background,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20
    }}>
      <ScrollView 
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Error Icon */}
        <View style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: colors.error + '20',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 24
        }}>
          <Ionicons name="warning" size={40} color={colors.error} />
        </View>

        {/* Error Title */}
        <Text style={{
          fontSize: 24,
          fontWeight: '700',
          color: colors.textPrimary,
          textAlign: 'center',
          marginBottom: 12
        }}>
          Something went wrong
        </Text>

        {/* Error Message */}
        <Text style={{
          fontSize: 16,
          color: colors.textSecondary,
          textAlign: 'center',
          lineHeight: 24,
          marginBottom: 24
        }}>
          We're sorry, but something unexpected happened. Don't worry, your data is safe.
        </Text>

        {/* Error Details (Development Only) */}
        {__DEV__ && error && (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 16,
            marginBottom: 24,
            width: '100%',
            borderWidth: 1,
            borderColor: colors.border
          }}>
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 8
            }}>
              Error Details (Development)
            </Text>
            <Text style={{
              fontSize: 12,
              color: colors.textSecondary,
              fontFamily: 'monospace'
            }}>
              {error.message}
            </Text>
            {errorInfo?.componentStack && (
              <Text style={{
                fontSize: 10,
                color: colors.textTertiary,
                fontFamily: 'monospace',
                marginTop: 8
              }}>
                {errorInfo.componentStack}
              </Text>
            )}
          </View>
        )}

        {/* Error ID */}
        <Text style={{
          fontSize: 12,
          color: colors.textTertiary,
          textAlign: 'center',
          marginBottom: 24
        }}>
          Error ID: {errorId}
        </Text>

        {/* Action Buttons */}
        <View style={{ width: '100%', gap: 12 }}>
          <Pressable
            onPress={onRetry}
            style={{
              backgroundColor: colors.primary,
              paddingVertical: 16,
              paddingHorizontal: 24,
              borderRadius: 12,
              alignItems: 'center'
            }}
          >
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textInverse
            }}>
              Try Again
            </Text>
          </Pressable>

          <Pressable
            onPress={onReportError}
            style={{
              backgroundColor: 'transparent',
              paddingVertical: 16,
              paddingHorizontal: 24,
              borderRadius: 12,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border
            }}
          >
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary
            }}>
              Report Error
            </Text>
          </Pressable>
        </View>

        {/* Retry Count */}
        {retryCount > 0 && (
          <Text style={{
            fontSize: 12,
            color: colors.textTertiary,
            textAlign: 'center',
            marginTop: 16
          }}>
            Retry attempt: {retryCount}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

// Higher-order component for error boundaries
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  
  return WrappedComponent;
}

// Hook for error boundary context
export function useErrorBoundary() {
  const [error, setError] = React.useState<Error | null>(null);

  const resetError = React.useCallback(() => {
    setError(null);
  }, []);

  const captureError = React.useCallback((error: Error) => {
    setError(error);
  }, []);

  React.useEffect(() => {
    if (error) {
      throw error;
    }
  }, [error]);

  return { captureError, resetError };
}

export default ErrorBoundary;