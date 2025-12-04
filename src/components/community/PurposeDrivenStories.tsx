import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ImageBackground } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { appendAlpha, getStoryTheme } from './theme';
import Animated, { 
  FadeInUp, 
  FadeOutDown, 
  useAnimatedStyle, 
  withSpring, 
  withTiming,
  interpolate,
  Extrapolate,
  useSharedValue,
  runOnJS
} from 'react-native-reanimated';
import MiniPostPreview from './MiniPostPreview';
import { StoryItem } from '../../screens/community/CommunityDataManager';
import { CommunityPost } from '../../types';

interface PurposeDrivenStoriesProps {
  stories: StoryItem[]; // Real story data from CommunityDataManager
  onStoryPress: (story: StoryItem) => void;
  onCreateStory: () => void;
  onNavigateToCreation: (type: string, context?: any) => void;
  collapsed?: boolean;
  onStoryViewed?: (story: StoryItem) => void;
}

const PurposeDrivenStories: React.FC<PurposeDrivenStoriesProps> = ({
  stories,
  onStoryPress,
  onCreateStory,
  onNavigateToCreation,
  collapsed = false,
  onStoryViewed,
}) => {
  const { colors, isDark } = useTheme();
  
  // Animation values for smooth transition
  const collapseProgress = useSharedValue(collapsed ? 1 : 0);

  useEffect(() => {
    collapseProgress.value = withSpring(collapsed ? 1 : 0, {
      damping: 20,
      stiffness: 90,
      mass: 0.5,
    });
  }, [collapsed]);

  const getStoryColor = (type: string) => {
    switch (type) {
      case 'announcement': return '#3B82F6';
      case 'question': return '#8B5CF6';
      case 'event': return '#EF4444';
      case 'general': return '#10B981';
      case 'accommodation': return '#F59E0B';
      case 'marketplace': return '#EC4899';
      case 'post': return '#10B981';
      default: return colors.primary;
    }
  };

  const getStoryIcon = (type: string): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'announcement': return 'megaphone';
      case 'question': return 'help-circle';
      case 'event': return 'calendar';
      case 'general': return 'chatbubble';
      case 'accommodation': return 'home';
      case 'marketplace': return 'bag';
      case 'post': return 'document';
      default: return 'document';
    }
  };

  // Animated style for card container
  const cardAnimatedStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      collapseProgress.value,
      [0, 1],
      [1, 0.8],
      Extrapolate.CLAMP
    );
    const opacity = interpolate(
      collapseProgress.value,
      [0, 1],
      [1, 0],
      Extrapolate.CLAMP
    );
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  // Animated style for collapsed icons
  const iconAnimatedStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      collapseProgress.value,
      [0, 1],
      [0, 1],
      Extrapolate.CLAMP
    );
    const opacity = interpolate(
      collapseProgress.value,
      [0, 1],
      [0, 1],
      Extrapolate.CLAMP
    );
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  const handleStoryPress = (story: StoryItem) => {
    const viewedAt = story.timestamp.getTime();
    onStoryViewed?.(story);
    onStoryPress(story);
  };

  const renderNewBadge = (accent: string) => (
    <View style={[styles.newBadge, { backgroundColor: accent }]}>
      <Text style={styles.newBadgeText}>NEW</Text>
    </View>
  );

  const renderPreviewBody = (story: StoryItem) => {
    const preview = story.preview;
    const storyTheme = getStoryTheme(story.type, isDark);
    const accentColor = storyTheme.accent || getStoryColor(story.type);
    const metadata = preview?.metadata?.slice(0, 1) || [];
    const fallbackTitleColor = colors.textPrimary;
    const fallbackSubtitleColor = colors.textSecondary;
    const metadataBackground = storyTheme.metadataBackground || appendAlpha(accentColor, isDark ? '33' : '22');
    const metadataTextColor = storyTheme.metadataText || colors.textPrimary;
    const badgeText = storyTheme.badgeText || colors.textInverse;
    const cardGradient = storyTheme.cardGradient || [colors.surface, colors.surfaceVariant];

    if (preview?.primaryImage) {
      return (
        <View style={styles.previewImageWrapper}>
          <ImageBackground
            source={{ uri: preview.primaryImage }}
            style={styles.previewImage}
            imageStyle={styles.previewImageRadius}
          >
            <LinearGradient
              colors={[
                appendAlpha(accentColor, isDark ? '35' : '12'),
                isDark ? 'rgba(0,0,0,0.75)' : 'rgba(15,23,42,0.38)'
              ]}
              style={styles.previewImageOverlay}
            >
              <View style={styles.previewTextBlock}>
                <Text style={styles.previewTitle}>{preview.headline}</Text>
                {preview.tagline && (
                  <Text style={styles.previewSubtitle}>{preview.tagline}</Text>
                )}
              </View>
              {metadata.length > 0 && (
                <View style={styles.previewMetadataRow}>
                  {metadata.map((meta) => (
                    <View
                      key={`${story.id}-${meta.id}`}
                      style={[styles.previewMetadataPill, { backgroundColor: metadataBackground }]}
                    >
                      <Text style={[styles.previewMetadataLabel, { color: badgeText }]}>{meta.label}</Text>
                      <Text style={[styles.previewMetadataValue, { color: metadataTextColor }]}>{meta.value}</Text>
                    </View>
                  ))}
                </View>
              )}
            </LinearGradient>
          </ImageBackground>
        </View>
      );
    }

    return (
      <LinearGradient
        colors={cardGradient}
        style={styles.previewFallback}
      >
        <Text style={[styles.previewTitle, { color: fallbackTitleColor }]}>{preview?.headline || story.userName}</Text>
        {preview?.tagline && (
          <Text style={[styles.previewSubtitle, { color: fallbackSubtitleColor }]}>{preview.tagline}</Text>
        )}
        {metadata.length > 0 && (
          <View style={styles.previewMetadataRow}>
            {metadata.map((meta) => (
              <View
                key={`${story.id}-${meta.id}`}
                style={[styles.previewMetadataPill, { backgroundColor: metadataBackground }]}
              >
                <Text style={[styles.previewMetadataLabel, { color: accentColor }]}>{meta.label}</Text>
                <Text style={[styles.previewMetadataValue, { color: metadataTextColor }]}>{meta.value}</Text>
              </View>
            ))}
          </View>
        )}
      </LinearGradient>
    );
  };

  const renderStoryItem = (story: StoryItem, index: number) => {
    const storyTheme = getStoryTheme(story.type, isDark);
    const storyColor = storyTheme.accent || getStoryColor(story.type);
    const hasPreview = Boolean(story.preview);
    const overlayIcon = story.preview?.overlayIcon || getStoryIcon(story.type);

    // If story has postData, use MiniPostPreview
    const hasMiniPost = Boolean(story.postData && story.postData.id);

    if (hasMiniPost) {
      const miniPost = story.postData as CommunityPost;
      return (
        <Animated.View
          key={story.id}
          entering={FadeInUp.delay(index * 50).duration(300)}
          exiting={FadeOutDown.duration(200)}
          style={styles.storyItem}
        >
          <Animated.View style={cardAnimatedStyle}>
            <View>
              {story.hasNew && renderNewBadge(storyTheme.badgeBackground || storyColor)}
              <MiniPostPreview
                post={miniPost}
                onPress={() => handleStoryPress(story)}
              />
            </View>
          </Animated.View>
        </Animated.View>
      );
    }

    // Fallback for non-post stories (marketplace, etc.)
    return (
      <Animated.View
        key={story.id}
        entering={FadeInUp.delay(index * 50).duration(300)}
        exiting={FadeOutDown.duration(200)}
        style={styles.storyItem}
      >
        <Animated.View style={cardAnimatedStyle}>
          <TouchableOpacity
            style={[styles.storyCard, { backgroundColor: colors.surface }]}
            onPress={() => handleStoryPress(story)}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
          >
            <LinearGradient
              colors={storyTheme.cardGradient || [colors.surface, colors.surfaceVariant]}
              style={styles.storyGradient}
            >
              <View style={styles.storyHeader}>
                <View style={styles.storyTopRow}>
                  <View style={[styles.userProfile, { backgroundColor: storyColor + '30' }]}>
                    {story.userImage ? (
                      <Image
                        source={{ uri: story.userImage }}
                        style={styles.profileImage}
                      />
                    ) : (
                      <Ionicons name={overlayIcon as keyof typeof Ionicons.glyphMap} size={16} color={storyColor} />
                    )}
                  </View>
                  {story.hasNew && renderNewBadge(storyColor)}
                </View>
              </View>

              <Text style={[styles.storyTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                {story.preview?.headline || story.userName}
              </Text>

              {hasPreview && renderPreviewBody(story)}

              <View
                style={[styles.typeBadgeContainer, { backgroundColor: storyTheme.badgeBackground || appendAlpha(storyColor, isDark ? '33' : '18') }]}
              >
                <Ionicons name={overlayIcon as keyof typeof Ionicons.glyphMap} size={12} color={storyTheme.badgeText || '#FFFFFF'} />
                <Text style={[styles.typeText, { color: storyTheme.badgeText || '#FFFFFF' }]}>{story.type}</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    );
  };

  const renderCollapsedStory = (story: StoryItem, index: number) => {
    const storyTheme = getStoryTheme(story.type, isDark);
    const storyColor = storyTheme.accent || getStoryColor(story.type);
    const overlayIcon = story.preview?.overlayIcon || getStoryIcon(story.type);
    
    return (
      <Animated.View
        key={story.id}
        entering={FadeInUp.delay(index * 30).duration(250)}
        style={styles.collapsedStoryItem}
      >
        <Animated.View style={iconAnimatedStyle}>
          <TouchableOpacity
            onPress={() => handleStoryPress(story)}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`${story.userName} story`}
          >
            <View style={[styles.collapsedProfile, { borderColor: storyColor }]}>
              {story.userImage ? (
                <Image
                  source={{ uri: story.userImage }}
                  style={styles.collapsedProfileImage}
                />
              ) : (
                <View style={[styles.collapsedProfilePlaceholder, { backgroundColor: appendAlpha(storyColor, '33') }]}>
                  <Ionicons name={overlayIcon as keyof typeof Ionicons.glyphMap} size={20} color={storyColor} />
                </View>
              )}
              {story.hasNew && (
                <View style={[styles.collapsedNewIndicator, { backgroundColor: storyTheme.badgeBackground || storyColor }]} />
              )}
            </View>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    );
  };

  // Render both views and animate between them for smooth transition
  return (
    <View style={styles.wrapper}>
      {/* Expanded story cards */}
      <Animated.View 
        style={[
          styles.container, 
          cardAnimatedStyle,
          { position: collapsed ? 'absolute' : 'relative', width: '100%' }
        ]}
        pointerEvents={collapsed ? 'none' : 'auto'}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {stories.length > 0 ? (
            stories.map((story, index) => renderStoryItem(story, index))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="images-outline" size={32} color={colors.textSecondary} />
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                No stories yet. Create one!
              </Text>
              <TouchableOpacity
                style={[styles.createButton, { backgroundColor: colors.primary }]}
                onPress={onCreateStory}
              >
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </Animated.View>

      {/* Collapsed Instagram-style icons */}
      <Animated.View 
        style={[
          styles.collapsedContainer, 
          iconAnimatedStyle,
          { position: collapsed ? 'relative' : 'absolute', width: '100%' }
        ]}
        pointerEvents={collapsed ? 'auto' : 'none'}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.collapsedScrollContent}
        >
          {stories.length > 0 ? (
            stories.map((story, index) => renderCollapsedStory(story, index))
          ) : (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                No stories yet
              </Text>
            </View>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    minHeight: 60,
  },
  container: {
    marginBottom: 4,
  },
  scrollContent: {
    paddingRight: 16,
  },
  storyItem: {
    marginRight: 12,
  },
  storyCard: {
    width: 180,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
  },
  storyGradient: {
    padding: 12,
    gap: 8,
  },
  storyHeader: {
    marginBottom: 6,
  },
  storyTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userProfile: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  profileImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  newBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  newBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  storyTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  typeBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 4,
    textTransform: 'capitalize',
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 20,
  },
  previewSubtitle: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 16,
  },
  previewImageWrapper: {
    marginTop: 6,
    borderRadius: 12,
    overflow: 'hidden',
    gap: 6,
  },
  previewImage: {
    width: '100%',
    height: 120,
  },
  previewImageRadius: {
    borderRadius: 12,
  },
  previewImageOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 12,
  },
  previewTextBlock: {
    gap: 4,
  },
  previewMetadataRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 8,
  },
  previewMetadataPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  previewMetadataLabel: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  previewMetadataValue: {
    fontSize: 11,
    fontWeight: '600',
  },
  previewFallback: {
    marginTop: 8,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  collapsedContainer: {
    height: 60,
    justifyContent: 'center',
  },
  collapsedScrollContent: {
    paddingRight: 16,
    alignItems: 'center',
  },
  collapsedStoryItem: {
    marginRight: 12,
    alignItems: 'center',
  },
  collapsedProfile: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  collapsedProfileImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  collapsedProfilePlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  collapsedNewIndicator: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#fff',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 40,
  },
  emptyStateText: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
});

export default PurposeDrivenStories;
