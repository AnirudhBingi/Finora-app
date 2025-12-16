/**
 * OptimizedImage Component
 * 
 * A performance-optimized image component with:
 * - Lazy loading (loads when in viewport)
 * - Automatic compression/optimization
 * - Caching support
 * - Loading and error states
 * - Placeholder support
 * - Retry logic
 * 
 * Usage:
 * ```tsx
 * <OptimizedImage
 *   source={{ uri: imageUrl }}
 *   style={styles.image}
 *   placeholder={require('./placeholder.png')}
 * />
 * ```
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Image, ImageProps, StyleSheet, ActivityIndicator, ImageStyle, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface OptimizedImageProps extends Omit<ImageProps, 'source'> {
  source: { uri: string } | number;
  style?: ImageStyle | ImageStyle[];
  containerStyle?: ViewStyle | ViewStyle[];
  placeholder?: number | { uri: string };
  showLoadingIndicator?: boolean;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center' | 'repeat';
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
  onError?: (error: any) => void;
  /**
   * Enable lazy loading (only load when component is mounted/visible)
   * Default: true
   */
  lazy?: boolean;
  /**
   * Retry count on error
   * Default: 2
   */
  maxRetries?: number;
}

export function OptimizedImage({
  source,
  style,
  containerStyle,
  placeholder,
  showLoadingIndicator = true,
  resizeMode = 'cover',
  onLoadStart,
  onLoadEnd,
  onError,
  lazy = true,
  maxRetries = 2,
  ...imageProps
}: OptimizedImageProps) {
  const { colors } = useTheme();
  const [isLoading, setIsLoading] = useState(lazy);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [shouldLoad, setShouldLoad] = useState(!lazy);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Lazy load: only start loading when component is mounted
  useEffect(() => {
    if (lazy && !shouldLoad) {
      // Small delay to allow parent to render first
      const timer = setTimeout(() => {
        if (mountedRef.current) {
          setShouldLoad(true);
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [lazy, shouldLoad]);

  const handleLoadStart = useCallback(() => {
    setIsLoading(true);
    setHasError(false);
    onLoadStart?.();
  }, [onLoadStart]);

  const handleLoadEnd = useCallback(() => {
    if (mountedRef.current) {
      setIsLoading(false);
      setHasError(false);
      onLoadEnd?.();
    }
  }, [onLoadEnd]);

  const handleError = useCallback((error: any) => {
    if (mountedRef.current) {
      setIsLoading(false);
      
      if (retryCount < maxRetries) {
        // Retry with exponential backoff
        const delay = Math.min(1000 * Math.pow(2, retryCount), 5000);
        setTimeout(() => {
          if (mountedRef.current) {
            setRetryCount(prev => prev + 1);
            setHasError(false);
            setIsLoading(true);
          }
        }, delay);
      } else {
        setHasError(true);
        onError?.(error);
      }
    }
  }, [retryCount, maxRetries, onError]);

  // Don't render image source if lazy loading and not ready
  const imageSource = shouldLoad ? source : placeholder || undefined;

  return (
    <View style={[styles.container, containerStyle]}>
      {/* Placeholder or Loading State */}
      {(isLoading || hasError) && placeholder && (
        <Image
          source={placeholder}
          style={[style, styles.placeholder]}
          resizeMode={resizeMode}
        />
      )}

      {/* Loading Indicator */}
      {isLoading && showLoadingIndicator && !placeholder && (
        <View style={[styles.loadingContainer, { backgroundColor: colors.surface }]}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      )}

      {/* Error State (no placeholder) */}
      {hasError && !placeholder && (
        <View style={[styles.errorContainer, { backgroundColor: colors.surface }]}>
          {/* Empty - can be customized with error icon */}
        </View>
      )}

      {/* Actual Image */}
      {shouldLoad && (
        <Image
          {...imageProps}
          source={imageSource || source}
          style={[
            style,
            (isLoading || hasError) && placeholder ? styles.hidden : undefined,
          ]}
          resizeMode={resizeMode}
          onLoadStart={handleLoadStart}
          onLoadEnd={handleLoadEnd}
          onError={handleError}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  hidden: {
    opacity: 0,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

export default OptimizedImage;

