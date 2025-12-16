import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

interface FeedCardSkeletonProps {
  variant?: 'post' | 'marketplace' | 'room' | 'event';
}

const FeedCardSkeleton: React.FC<FeedCardSkeletonProps> = ({ variant = 'post' }) => {
  const { colors, isDark } = useTheme();

  const shimmerColors: [string, string, string] = isDark 
    ? ['#374151', '#4B5563', '#374151'] 
    : ['#F3F4F6', '#E5E7EB', '#F3F4F6'];

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      {/* Profile Header Skeleton */}
      <View style={styles.header}>
        <LinearGradient
          colors={shimmerColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.avatarSkeleton}
        />
        <View style={styles.headerContent}>
          <LinearGradient
            colors={shimmerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.nameSkeleton}
          />
          <LinearGradient
            colors={shimmerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.timeSkeleton}
          />
        </View>
      </View>

      {/* Content Skeleton */}
      <View style={styles.content}>
        <LinearGradient
          colors={shimmerColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.titleSkeleton}
        />
        <LinearGradient
          colors={shimmerColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.descriptionSkeleton}
        />
        <LinearGradient
          colors={shimmerColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.descriptionSkeleton2}
        />
      </View>

      {/* Image Skeleton */}
      <LinearGradient
        colors={shimmerColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.imageSkeleton}
      />

      {/* Action Bar Skeleton */}
      <View style={[styles.actionBar, { borderTopColor: colors.border }]}>
        <View style={styles.actionItem}>
          <LinearGradient
            colors={shimmerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.actionIconSkeleton}
          />
        </View>
        <View style={styles.actionItem}>
          <LinearGradient
            colors={shimmerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.actionIconSkeleton}
          />
        </View>
        <View style={styles.actionItem}>
          <LinearGradient
            colors={shimmerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.actionIconSkeleton}
          />
        </View>
        <View style={styles.actionItem}>
          <LinearGradient
            colors={shimmerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.actionIconSkeleton}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarSkeleton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  nameSkeleton: {
    height: 16,
    width: '60%',
    borderRadius: 8,
    marginBottom: 4,
  },
  timeSkeleton: {
    height: 12,
    width: '40%',
    borderRadius: 6,
  },
  content: {
    marginBottom: 12,
  },
  titleSkeleton: {
    height: 18,
    width: '80%',
    borderRadius: 9,
    marginBottom: 8,
  },
  descriptionSkeleton: {
    height: 14,
    width: '100%',
    borderRadius: 7,
    marginBottom: 4,
  },
  descriptionSkeleton2: {
    height: 14,
    width: '70%',
    borderRadius: 7,
  },
  imageSkeleton: {
    height: 200,
    width: '100%',
    borderRadius: 8,
    marginBottom: 12,
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  actionItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
  },
  actionIconSkeleton: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
});

export default FeedCardSkeleton;
