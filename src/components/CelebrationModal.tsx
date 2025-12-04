import React, { useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeIn,
  ZoomIn,
  BounceIn,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withDelay,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import AchievementBadge, { Achievement } from './AchievementBadge';
import { adjustGradientForDarkMode, getPresetColor } from '../utils/darkModeColors';

const { width, height } = Dimensions.get('window');

interface CelebrationModalProps {
  visible: boolean;
  achievement: Achievement;
  onClose: () => void;
  onShare?: () => void;
}

export default function CelebrationModal({
  visible,
  achievement,
  onClose,
  onShare,
}: CelebrationModalProps) {
  const { colors, isDark } = useTheme();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <BlurView
        intensity={Platform.OS === 'ios' ? 30 : 60}
        tint={isDark ? 'dark' : 'light'}
        style={styles.container}
      >
        {/* Confetti-like decorations */}
        <Animated.View
          entering={BounceIn.delay(200).duration(1000)}
          style={[styles.confetti, { top: 100, left: 50 }]}
        >
          <Text style={styles.confettiEmoji}>🎉</Text>
        </Animated.View>
        <Animated.View
          entering={BounceIn.delay(300).duration(1000)}
          style={[styles.confetti, { top: 150, right: 60 }]}
        >
          <Text style={styles.confettiEmoji}>✨</Text>
        </Animated.View>
        <Animated.View
          entering={BounceIn.delay(400).duration(1000)}
          style={[styles.confetti, { bottom: 200, left: 70 }]}
        >
          <Text style={styles.confettiEmoji}>🌟</Text>
        </Animated.View>
        <Animated.View
          entering={BounceIn.delay(500).duration(1000)}
          style={[styles.confetti, { bottom: 250, right: 50 }]}
        >
          <Text style={styles.confettiEmoji}>🎊</Text>
        </Animated.View>

        {/* Main Content */}
        <Animated.View
          entering={ZoomIn.delay(100).duration(600)}
          style={[styles.modal, { backgroundColor: colors.background }]}
        >
          {/* Header */}
          <LinearGradient
            colors={adjustGradientForDarkMode(['#60A5FA', '#A78BFA'], isDark) as [string, string, ...string[]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <Text style={styles.headerTitle}>Achievement Unlocked! 🎉</Text>
            <Text style={styles.headerSubtitle}>You're making great progress!</Text>
          </LinearGradient>

          {/* Badge Display */}
          <View style={styles.badgeContainer}>
            <AchievementBadge achievement={achievement} size="large" showProgress={false} />
          </View>

          {/* Achievement Details */}
          <View style={styles.detailsContainer}>
            <Text style={[styles.achievementTitle, { color: colors.textPrimary }]}>
              {achievement.title}
            </Text>
            <Text style={[styles.achievementDescription, { color: colors.textSecondary }]}>
              {achievement.description}
            </Text>

            {/* Points Earned */}
            <View style={[styles.pointsCard, { backgroundColor: colors.surfaceVariant }]}>
              <Ionicons name="trophy" size={24} color={getPresetColor('warning', isDark)} />
              <View style={styles.pointsInfo}>
                <Text style={[styles.pointsLabel, { color: colors.textTertiary }]}>
                  Points Earned
                </Text>
                <Text style={[styles.pointsValue, { color: colors.textPrimary }]}>
                  +{achievement.points}
                </Text>
              </View>
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            {onShare && (
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.shareButton,
                  {
                    backgroundColor: colors.surfaceVariant,
                    borderColor: colors.border,
                  },
                ]}
                onPress={onShare}
              >
                <Ionicons name="share-social" size={20} color={colors.primary} />
                <Text style={[styles.shareButtonText, { color: colors.primary }]}>
                  Share
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.button, styles.closeButton, { backgroundColor: colors.primary }]}
              onPress={onClose}
            >
              <Text style={styles.closeButtonText}>Awesome!</Text>
              <Ionicons name="checkmark-circle" size={20} color="white" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confetti: {
    position: 'absolute',
  },
  confettiEmoji: {
    fontSize: 40,
  },
  modal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
    elevation: 15,
  },
  header: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  badgeContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  detailsContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: 'center',
  },
  achievementTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  achievementDescription: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 20,
  },
  pointsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    gap: 16,
    width: '100%',
  },
  pointsInfo: {
    flex: 1,
  },
  pointsLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  pointsValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  shareButton: {
    flex: 1,
    borderWidth: 2,
  },
  shareButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  closeButton: {
    flex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
});

