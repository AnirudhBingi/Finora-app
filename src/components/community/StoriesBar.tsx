import React from 'react';
import { View, Text, ScrollView, Pressable, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import * as Haptics from 'expo-haptics';

interface Story {
  id: string;
  userId: string;
  userName: string;
  userImage?: string;
  type: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  hasNew: boolean;
  timestamp: Date;
}

interface StoriesBarProps {
  stories: Story[];
  onStoryPress: (story: Story) => void;
  onCreateStory?: () => void;
}

export default function StoriesBar({ stories, onStoryPress, onCreateStory }: StoriesBarProps) {
  const { colors } = useTheme();

  const getStoryTypeIcon = (type: string): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'marketplace': return 'bag';
      case 'room': return 'home';
      case 'roommate': return 'people';
      case 'event': return 'calendar';
      default: return 'document-text';
    }
  };

  const getStoryTypeColor = (type: string): string => {
    switch (type) {
      case 'marketplace': return '#F59E0B';
      case 'room': return '#8B5CF6';
      case 'roommate': return '#EC4899';
      case 'event': return '#06B6D4';
      default: return '#3B82F6';
    }
  };

  const handleStoryPress = (story: Story) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onStoryPress(story);
  };

  const handleCreatePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onCreateStory?.();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Create New Story - Card Style */}
        <Pressable 
          style={[styles.createCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={handleCreatePress}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Create a new community story"
        >
          <View style={[styles.createIconContainer, { backgroundColor: colors.primary + '20' }]}>
            <Ionicons name="add-circle" size={24} color={colors.primary} />
          </View>
          <Text style={[styles.createLabel, { color: colors.textPrimary }]}>
            Share Story
          </Text>
        </Pressable>

        {/* Community Stories - Card Style with Glow */}
        {stories.map((story) => (
          <View key={story.id} style={styles.storyCardWrapper}>
            {/* Glow Effect - Only for New Stories */}
            {story.hasNew && (
              <View 
                style={[
                  styles.glowEffect,
                  { 
                    shadowColor: colors.primary,
                    backgroundColor: colors.primary + '30',
                  }
                ]} 
              />
            )}
            
            <Pressable 
              style={[
                styles.storyCard, 
                { 
                  backgroundColor: colors.surface,
                  borderColor: story.hasNew ? colors.primary : 'transparent',
                  borderWidth: story.hasNew ? 2 : 0,
                }
              ]}
              onPress={() => handleStoryPress(story)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`View ${story.userName}'s ${story.type} story`}
              accessibilityHint={story.hasNew ? 'Has new content' : 'Already viewed'}
            >
              {/* Story Preview Image */}
              <View style={styles.storyImageContainer}>
                <Image
                  source={{ uri: story.userImage || 'https://via.placeholder.com/80' }}
                  style={styles.storyImage}
                />
                {/* Type Badge */}
                <View style={[styles.typeBadge, { backgroundColor: getStoryTypeColor(story.type) }]}>
                  <Ionicons 
                    name={getStoryTypeIcon(story.type)} 
                    size={12} 
                    color="#fff" 
                  />
                </View>
              </View>
              
              {/* Story Info */}
              <View style={styles.storyInfo}>
                <Text 
                  style={[styles.storyUserName, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {story.userName}
                </Text>
                <Text 
                  style={[styles.storyType, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {story.type.charAt(0).toUpperCase() + story.type.slice(1)}
                </Text>
              </View>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  // Story Card Wrapper - For Glow Effect
  storyCardWrapper: {
    position: 'relative',
    width: 80,
    height: 90,
  },
  // Glow Effect - Behind Story Card
  glowEffect: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
  },
  // Create Story Card
  createCard: {
    width: 80,
    height: 90,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  createIconContainer: {
    width: 32, // Reduced size
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6, // Reduced margin
  },
  createLabel: {
    fontSize: 10, // Reduced font size
    fontWeight: '600',
    textAlign: 'center',
  },
  // Story Cards - With Curved Edges
  storyCard: {
    width: '100%',
    height: '100%',
    padding: 6,
    borderRadius: 16,
    overflow: 'hidden',
  },
  storyImageContainer: {
    flex: 1,
    borderRadius: 16, // More curved corners
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 8,
  },
  storyImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E5E7EB',
  },
  typeBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  storyInfo: {
    alignItems: 'center',
  },
  storyUserName: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 2,
  },
  storyType: {
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
  },
});

