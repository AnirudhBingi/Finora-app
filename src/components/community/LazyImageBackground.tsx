/**
 * LazyImageBackground - Lazy Loading Image Background Component
 * 
 * Only loads images when they become visible in the viewport
 * Reduces initial load time and improves scroll performance
 */

import React, { useState, useEffect, useRef } from 'react';
import { ImageBackground, View, StyleSheet, ImageStyle, ViewStyle, ActivityIndicator } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface LazyImageBackgroundProps {
  source: { uri: string };
  style?: ViewStyle;
  imageStyle?: ImageStyle;
  children?: React.ReactNode;
  shouldLoad?: boolean; // Control loading externally
  onLoadEnd?: () => void;
  onError?: () => void;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'repeat' | 'center';
}

export const LazyImageBackground: React.FC<LazyImageBackgroundProps> = ({
  source,
  style,
  imageStyle,
  children,
  shouldLoad = true,
  onLoadEnd,
  onError,
  resizeMode = 'cover',
}) => {
  const { colors } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [shouldRender, setShouldRender] = useState(shouldLoad);

  // Update render state when shouldLoad changes
  useEffect(() => {
    if (shouldLoad && !shouldRender) {
      setShouldRender(true);
    }
  }, [shouldLoad, shouldRender]);

  const handleLoadEnd = () => {
    setIsLoading(false);
    onLoadEnd?.();
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
    onError?.();
  };

  // Don't render until shouldLoad is true
  if (!shouldRender) {
    return (
      <View style={[style, { backgroundColor: colors.surface }]}>
        {children}
      </View>
    );
  }

  return (
    <ImageBackground
      source={source}
      style={style}
      imageStyle={imageStyle}
      resizeMode={resizeMode}
      onLoadEnd={handleLoadEnd}
      onError={handleError}
    >
      {/* Loading overlay */}
      {isLoading && !hasError && (
        <View style={[StyleSheet.absoluteFill, styles.loadingOverlay]}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      )}
      
      {/* Error state - show children even if image fails */}
      {hasError && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface }]} />
      )}
      
      {children}
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  loadingOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
});

