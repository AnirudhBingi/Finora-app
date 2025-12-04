import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  tier: BadgeTier;
  progress: number;
  maxProgress: number;
  isUnlocked: boolean;
  unlockedAt?: Date;
  points: number;
}

interface AchievementBadgeProps {
  achievement: Achievement;
  onPress?: () => void;
  size?: 'small' | 'medium' | 'large';
  showProgress?: boolean;
}

const tierGradients: Record<BadgeTier, [string, string]> = {
  bronze: ['#CD7F32', '#B8860B'],
  silver: ['#C0C0C0', '#D3D3D3'],
  gold: ['#FFD700', '#FFA500'],
  platinum: ['#E5E4E2', '#B9F2FF'],
};

const tierColors: Record<BadgeTier, string> = {
  bronze: '#CD7F32',
  silver: '#C0C0C0',
  gold: '#FFD700',
  platinum: '#B9F2FF',
};

export default function AchievementBadge({
  achievement,
  onPress,
  size = 'medium',
  showProgress = true,
}: AchievementBadgeProps) {
  const { colors } = useTheme();

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          container: { width: 80, height: 80 },
          icon: 24,
          title: 11,
          points: 10,
        };
      case 'large':
        return {
          container: { width: 120, height: 120 },
          icon: 48,
          title: 15,
          points: 13,
        };
      default: // medium
        return {
          container: { width: 100, height: 100 },
          icon: 32,
          title: 13,
          points: 11,
        };
    }
  };

  const sizeStyles = getSizeStyles();
  const progressPercentage = (achievement.progress / achievement.maxProgress) * 100;

  return (
    <Pressable onPress={onPress} disabled={!onPress}>
      <Animated.View
        entering={achievement.isUnlocked ? ZoomIn.duration(600) : FadeInUp}
        style={[
          styles.container,
          sizeStyles.container,
          !achievement.isUnlocked && styles.lockedContainer,
        ]}
      >
        {achievement.isUnlocked ? (
          <LinearGradient
            colors={tierGradients[achievement.tier]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.badge}
          >
            <Ionicons
              name={achievement.icon}
              size={sizeStyles.icon}
              color="white"
            />
            {size !== 'small' && (
              <Text style={[styles.title, { fontSize: sizeStyles.title }]}>
                {achievement.title}
              </Text>
            )}
            <View style={styles.pointsBadge}>
              <Text style={[styles.pointsText, { fontSize: sizeStyles.points }]}>
                +{achievement.points}
              </Text>
            </View>
          </LinearGradient>
        ) : (
          <View style={[styles.lockedBadge, { backgroundColor: colors.surfaceVariant }]}>
            <Ionicons
              name="lock-closed"
              size={sizeStyles.icon}
              color={colors.textTertiary}
            />
            {size !== 'small' && showProgress && (
              <>
                <Text
                  style={[
                    styles.lockedTitle,
                    { fontSize: sizeStyles.title, color: colors.textTertiary },
                  ]}
                >
                  {achievement.title}
                </Text>
                <View style={styles.progressContainer}>
                  <View style={[styles.progressBarBg, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${progressPercentage}%`,
                          backgroundColor: tierColors[achievement.tier],
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progressText, { color: colors.textTertiary }]}>
                    {achievement.progress}/{achievement.maxProgress}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}

        {/* New Badge Indicator */}
        {achievement.isUnlocked && achievement.unlockedAt && (
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>NEW!</Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lockedContainer: {
    opacity: 0.7,
  },
  badge: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  lockedBadge: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  title: {
    fontWeight: '700',
    color: 'white',
    marginTop: 6,
    textAlign: 'center',
  },
  lockedTitle: {
    fontWeight: '600',
    marginTop: 6,
    textAlign: 'center',
  },
  pointsBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pointsText: {
    fontWeight: '700',
    color: 'white',
  },
  progressContainer: {
    width: '80%',
    marginTop: 8,
  },
  progressBarBg: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 10,
    textAlign: 'center',
    fontWeight: '600',
  },
  newBadge: {
    position: 'absolute',
    top: -4,
    left: -4,
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  newBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: 'white',
  },
});

