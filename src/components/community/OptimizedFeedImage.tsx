/**
 * @fileoverview Optimized Feed Image Component
 * 
 * Displays community images with:
 * - Automatic size selection based on context
 * - Loading states
 * - Error handling
 * - Progressive loading
 * - Image caching
 * 
 * @module OptimizedFeedImage
 */

import React, { useState, useCallback } from 'react';
import { View, Image, ActivityIndicator, Pressable, Text, StyleSheet, ViewStyle, ImageStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { communityService } from '../../services/facade/communityService';

type OptimizedImageSource =
  | string
  | {
      url?: string;
      original?: string;
      xs?: string;
      sm?: string;
      md?: string;
      lg?: string;
      [key: string]: string | undefined;
    };

interface OptimizedFeedImageProps {
  images: OptimizedImageSource | OptimizedImageSource[];
  context?: 'feed' | 'preview' | 'detail' | 'zoom';
  style?: ViewStyle;
  imageStyle?: ImageStyle;
  onPress?: () => void;
  showImageCount?: boolean;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center';
}

/**
 * Optimized image component for community feed
 * Automatically selects appropriate image size based on context
 */
export default function OptimizedFeedImage({
  images,
  context = 'feed',
  style,
  imageStyle,
  onPress,
  showImageCount = false,
  resizeMode = 'cover'
}: OptimizedFeedImageProps) {
  const { colors } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Normalize images to array format
  const imagesArray = Array.isArray(images) ? images : [images];
  const firstImage = imagesArray[0];
  
  // Get appropriate image URL based on context
  const imageUrl = useCallback(() => {
    if (!firstImage) {
      return '';
    }

    if (typeof firstImage === 'string') {
      return communityService.media.getOptimizedUrl(firstImage);
    }

    const variantOrder = [
      context,
      'md',
      'lg',
      'sm',
      'xs',
      'original',
      'url',
    ] as const;

    for (const key of variantOrder) {
      const candidate = firstImage?.[key];
      if (typeof candidate === 'string' && candidate.length > 0) {
        return communityService.media.getOptimizedUrl(candidate);
      }
    }

    return communityService.media.getOptimizedUrl(firstImage.url ?? '');
  }, [firstImage, context]);

  // Get image count
  const imageCount = imagesArray.length;

  // Handle image load error with retry logic
  const handleError = useCallback(() => {
    console.warn('⚠️ Image load failed, attempt:', retryCount + 1);
    setIsLoading(false);
    
    if (retryCount < 2) {
      // Retry up to 2 times
      setTimeout(() => {
        setRetryCount(prev => prev + 1);
        setIsLoading(true);
        setHasError(false);
      }, 1000);
    } else {
      setHasError(true);
    }
  }, [retryCount]);

  // Handle successful load
  const handleLoadEnd = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
  }, []);

  const containerStyle = [
    styles.container,
    style
  ];

  const finalImageStyle = [
    styles.image,
    imageStyle,
    { resizeMode }
  ];

  return (
    <Pressable 
      onPress={onPress} 
      style={containerStyle}
      disabled={!onPress}
      accessible={true}
      accessibilityRole="image"
      accessibilityLabel={`Community image${imageCount > 1 ? `, ${imageCount} images total` : ''}`}
    >
      {/* Loading State */}
      {isLoading && !hasError && (
        <View style={[styles.loadingContainer, { backgroundColor: colors.surface }]}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textTertiary }]}>
            Loading...
          </Text>
        </View>
      )}

      {/* Error State */}
      {hasError && (
        <View style={[styles.errorContainer, { backgroundColor: colors.surface }]}>
          <Ionicons name="image-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            Image unavailable
          </Text>
          {retryCount < 2 && (
            <Pressable 
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                setRetryCount(prev => prev + 1);
                setIsLoading(true);
                setHasError(false);
              }}
            >
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Optimized Image */}
      {!hasError && (
          <Image
          source={{ uri: imageUrl() }}
          style={finalImageStyle}
          onLoadStart={() => setIsLoading(true)}
          onLoadEnd={handleLoadEnd}
          onError={handleError}
          // CRITICAL: Progressive JPEG loading
          progressiveRenderingEnabled={true}
          // Accessibility
          accessibilityIgnoresInvertColors={true}
        />
      )}

      {/* Image Count Badge */}
      {showImageCount && imageCount > 1 && !isLoading && !hasError && (
        <View style={[styles.imageCountBadge, { backgroundColor: colors.overlay }]}>
          <Ionicons name="images" size={14} color="white" />
          <Text style={styles.imageCountText}>{imageCount}</Text>
        </View>
      )}

      {/* Loading Progress Overlay (subtle) */}
      {isLoading && !hasError && (
        <View style={styles.loadingOverlay}>
          <View style={[styles.shimmer, { backgroundColor: colors.surface }]} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 12,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  shimmer: {
    width: '100%',
    height: '100%',
    opacity: 0.3,
  },
  errorContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 2,
  },
  errorText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  imageCountBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
    zIndex: 3,
  },
  imageCountText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
  },
});

