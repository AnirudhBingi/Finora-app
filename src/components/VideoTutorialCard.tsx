import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';

const { width } = Dimensions.get('window');

export interface VideoTutorial {
  id: string;
  title: string;
  description: string;
  duration: string;
  category: 'getting-started' | 'expense-splitting' | 'groups' | 'personal-finance' | 'advanced';
  thumbnailUrl?: string;
  videoUrl?: string;
  youtubeId?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  views?: number;
  isNew?: boolean;
}

interface VideoTutorialCardProps {
  tutorial: VideoTutorial;
  onPress?: () => void;
  variant?: 'default' | 'compact';
}

const categoryGradients: Record<VideoTutorial['category'], [string, string]> = {
  'getting-started': ['#60A5FA', '#A78BFA'],
  'expense-splitting': ['#10B981', '#06B6D4'],
  'groups': ['#F59E0B', '#EC4899'],
  'personal-finance': ['#8B5CF6', '#EC4899'],
  'advanced': ['#06B6D4', '#0EA5E9'],
};

const difficultyColors: Record<VideoTutorial['difficulty'], string> = {
  beginner: '#10B981',
  intermediate: '#F59E0B',
  advanced: '#EF4444',
};

export default function VideoTutorialCard({
  tutorial,
  onPress,
  variant = 'default',
}: VideoTutorialCardProps) {
  const [isWatched, setIsWatched] = useState(false);
  const { colors } = useTheme();

  const handlePress = () => {
    if (onPress) {
      onPress();
      setIsWatched(true);
      return;
    }

    // Open video (placeholder - would integrate with actual video player)
    if (tutorial.youtubeId) {
      Linking.openURL(`https://www.youtube.com/watch?v=${tutorial.youtubeId}`);
      setIsWatched(true);
    } else {
      Alert.alert(
        tutorial.title,
        'Video tutorial coming soon! We\'re creating high-quality video guides for all features.',
        [{ text: 'OK' }]
      );
    }
  };

  if (variant === 'compact') {
    return (
      <TouchableOpacity
        style={[styles.compactCard, { backgroundColor: colors.surface }]}
        onPress={handlePress}
      >
        <View style={[
          styles.compactThumbnail,
          { backgroundColor: categoryGradients[tutorial.category][0] + '20' }
        ]}>
          <Ionicons name="play-circle" size={32} color={categoryGradients[tutorial.category][0]} />
        </View>
        
        <View style={styles.compactContent}>
          <Text style={[styles.compactTitle, { color: colors.textPrimary }]} numberOfLines={2}>
            {tutorial.title}
          </Text>
          <View style={styles.compactMeta}>
            <Ionicons name="time" size={12} color={colors.textTertiary} />
            <Text style={[styles.compactDuration, { color: colors.textTertiary }]}>
              {tutorial.duration}
            </Text>
            {isWatched && (
              <View style={styles.watchedBadge}>
                <Ionicons name="checkmark" size={10} color="white" />
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <Animated.View entering={FadeInUp}>
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.surface }]}
        onPress={handlePress}
        activeOpacity={0.9}
      >
        {/* Thumbnail with gradient overlay */}
        <View style={styles.thumbnailContainer}>
          <LinearGradient
            colors={categoryGradients[tutorial.category]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.thumbnail}
          >
            <View style={styles.playButtonContainer}>
              <View style={styles.playButton}>
                <Ionicons name="play" size={32} color="white" />
              </View>
            </View>
            
            {/* Duration badge */}
            <View style={styles.durationBadge}>
              <Ionicons name="time" size={12} color="white" />
              <Text style={styles.durationText}>{tutorial.duration}</Text>
            </View>

            {/* New badge */}
            {tutorial.isNew && (
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>NEW</Text>
              </View>
            )}
          </LinearGradient>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
            {tutorial.title}
          </Text>
          <Text style={[styles.description, { color: colors.textTertiary }]} numberOfLines={2}>
            {tutorial.description}
          </Text>

          {/* Meta information */}
          <View style={styles.meta}>
            <View style={[
              styles.difficultyBadge,
              { backgroundColor: difficultyColors[tutorial.difficulty] + '20' }
            ]}>
              <Text style={[
                styles.difficultyText,
                { color: difficultyColors[tutorial.difficulty] }
              ]}>
                {tutorial.difficulty}
              </Text>
            </View>

            {tutorial.views && (
              <View style={styles.viewsContainer}>
                <Ionicons name="eye" size={14} color={colors.textTertiary} />
                <Text style={[styles.viewsText, { color: colors.textTertiary }]}>
                  {tutorial.views}
                </Text>
              </View>
            )}

            {isWatched && (
              <View style={[styles.watchedIndicator, { backgroundColor: '#10B981' }]}>
                <Ionicons name="checkmark" size={12} color="white" />
                <Text style={styles.watchedText}>Watched</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  thumbnailContainer: {
    width: '100%',
    height: 180,
  },
  thumbnail: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 4,
  },
  durationBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  newBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  newBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: 'white',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  viewsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  watchedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    marginLeft: 'auto',
  },
  watchedText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'white',
  },
  // Compact variant styles
  compactCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  compactThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compactContent: {
    flex: 1,
    justifyContent: 'center',
  },
  compactTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },
  compactMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactDuration: {
    fontSize: 12,
  },
  watchedBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
});

// Sample video tutorials data
export const SAMPLE_TUTORIALS: VideoTutorial[] = [
  {
    id: 'tutorial-1',
    title: 'Getting Started with BillChop',
    description: 'Learn the basics of splitting expenses and adding friends',
    duration: '3:45',
    category: 'getting-started',
    difficulty: 'beginner',
    views: 1250,
    isNew: true,
  },
  {
    id: 'tutorial-2',
    title: 'Creating Your First Group',
    description: 'Set up a group for roommates or recurring expenses',
    duration: '2:30',
    category: 'groups',
    difficulty: 'beginner',
    views: 890,
  },
  {
    id: 'tutorial-3',
    title: 'Understanding Split Methods',
    description: 'Equal, percentage, and custom splits explained',
    duration: '4:15',
    category: 'expense-splitting',
    difficulty: 'intermediate',
    views: 650,
  },
  {
    id: 'tutorial-4',
    title: 'Setting Up Budgets and Goals',
    description: 'Track spending and achieve your financial objectives',
    duration: '5:00',
    category: 'personal-finance',
    difficulty: 'intermediate',
    views: 420,
  },
  {
    id: 'tutorial-5',
    title: 'Advanced Receipt Scanning with AI',
    description: 'Scan and split receipts automatically with AI',
    duration: '3:20',
    category: 'advanced',
    difficulty: 'advanced',
    views: 310,
    isNew: true,
  },
];

