import React from 'react';
import { FlatList, FlatListProps, Platform } from 'react-native';

/**
 * Optimized FlatList component with performance best practices
 * 
 * Performance optimizations:
 * - removeClippedSubviews: Removes off-screen views from native view hierarchy
 * - maxToRenderPerBatch: Controls batch size for rendering
 * - windowSize: Controls viewport multiplier
 * - initialNumToRender: Number of items to render initially
 * - updateCellsBatchingPeriod: Time between batches
 * - getItemLayout: Optimizes scrolling when item heights are known
 * 
 * Usage:
 * ```tsx
 * <OptimizedFlatList
 *   data={items}
 *   renderItem={({ item }) => <ItemComponent item={item} />}
 *   keyExtractor={item => item.id}
 * />
 * ```
 */
export function OptimizedFlatList<T>(
  props: FlatListProps<T> & {
    /**
     * Optional: Provide if all items have the same height
     * This enables getItemLayout optimization
     */
    itemHeight?: number;
    /**
     * Optional: Custom window size multiplier (default: 5)
     * Lower = less memory, higher = smoother scrolling
     */
    windowSizeMultiplier?: number;
  }
) {
  const {
    itemHeight,
    windowSizeMultiplier = 5,
    ...flatListProps
  } = props;

  // Performance-optimized props
  const optimizedProps: Partial<FlatListProps<T>> = {
    // Remove off-screen views from native hierarchy (Android optimization)
    removeClippedSubviews: Platform.OS === 'android',
    
    // Render 10 items per batch (default is 10, but explicit is better)
    maxToRenderPerBatch: 10,
    
    // Window size: 5 means render 5x viewport height (2.5x above + 2.5x below)
    // Lower values = less memory, higher = smoother scrolling
    windowSize: windowSizeMultiplier,
    
    // Render 10 items initially (good balance between startup time and smooth scrolling)
    initialNumToRender: 10,
    
    // Update cells every 50ms (default is 50, but explicit is better)
    updateCellsBatchingPeriod: 50,
    
    // Enable getItemLayout if itemHeight is provided (major performance boost)
    ...(itemHeight && {
      getItemLayout: (_data, index) => ({
        length: itemHeight,
        offset: itemHeight * index,
        index,
      }),
    }),
  };

  return <FlatList {...optimizedProps} {...flatListProps} />;
}

export default OptimizedFlatList;

