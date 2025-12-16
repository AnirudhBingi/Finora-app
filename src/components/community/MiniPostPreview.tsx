import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { CommunityPost } from '../../types';

interface MiniPostPreviewProps {
  post: CommunityPost;
  onPress?: () => void;
}

/**
 * MiniPostPreview - Compact post preview for story cards
 * Shows a mini version of the actual post without like, share, comment buttons
 */
const MiniPostPreview: React.FC<MiniPostPreviewProps> = ({ post, onPress }) => {
  if (!post) {
    return null;
  }

  const { colors } = useTheme();

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'announcement': return '#3B82F6';
      case 'question': return '#8B5CF6';
      case 'event': return '#EF4444';
      case 'general': return '#10B981';
      case 'accommodation': return '#F59E0B';
      case 'marketplace': return '#EC4899';
      default: return colors.primary;
    }
  };

  const getTypeIcon = (type: string): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'announcement':
        return 'megaphone-outline';
      case 'question':
        return 'help-circle-outline';
      case 'event':
        return 'calendar-outline';
      case 'accommodation':
        return 'home-outline';
      case 'marketplace':
        return 'bag-handle-outline';
      case 'general':
      default:
        return 'chatbubble-ellipses-outline';
    }
  };

  const accentColor = getTypeColor(post.type);
  const typeIcon = getTypeIcon(post.type);

  const rawContent = typeof post.content === 'string' ? post.content : '';
  const truncatedContent = rawContent.length > 100
    ? `${rawContent.substring(0, 100)}...`
    : rawContent;

  const coverImage = post.images && post.images.length > 0 ? post.images[0] : undefined;

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.surface }]}
      onPress={onPress}
      activeOpacity={0.8}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`${post.title}: ${truncatedContent}`}
    >
      <LinearGradient
        colors={[accentColor + '22', accentColor + '05']}
        style={styles.gradient}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.userNameHeadline, { color: colors.textPrimary }]} numberOfLines={1}>
            {post.userName}
          </Text>
          <View style={[styles.typeBadge, { backgroundColor: accentColor }]}>
            <Ionicons name={typeIcon} size={10} color="#fff" />
            <Text style={styles.typeText}>{post.type}</Text>
          </View>
        </View>

        {coverImage ? (
          <View style={styles.heroWrapper}>
            <ImageBackground
              source={{ uri: coverImage }}
              style={styles.heroImage}
              imageStyle={styles.heroImageRadius}
            >
              <LinearGradient
                colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.75)']}
                style={styles.heroOverlay}
              >
                <Text style={styles.heroTitle} numberOfLines={2}>
                  {post.title}
                </Text>
                <Text style={styles.heroSubtitle} numberOfLines={2}>
                  {truncatedContent}
                </Text>
              </LinearGradient>
            </ImageBackground>
          </View>
        ) : (
          <LinearGradient
            colors={[accentColor + '44', accentColor + '11']}
            style={styles.heroFallback}
          >
            <Text style={[styles.heroTitle, { color: '#0B1120' }]} numberOfLines={2}>
              {post.title}
            </Text>
            <Text style={[styles.heroSubtitle, { color: '#1F2937' }]} numberOfLines={3}>
              {truncatedContent}
            </Text>
          </LinearGradient>
        )}

        <View style={styles.metaRow}>
          {post.tags && post.tags.length > 0 && (
            <View style={styles.tagPill}>
              <Text style={[styles.tagPillText, { color: accentColor }]}>#{post.tags[0]}</Text>
            </View>
          )}
          <View style={styles.metricsRow}>
            {post.likes ? (
              <View style={styles.metric}>
                <Ionicons name="heart" size={12} color={accentColor} />
                <Text style={[styles.metricText, { color: accentColor }]}>{post.likes}</Text>
              </View>
            ) : null}
            {post.comments ? (
              <View style={styles.metric}>
                <Ionicons name="chatbubble" size={12} color={accentColor} />
                <Text style={[styles.metricText, { color: accentColor }]}>{post.comments}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 188,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
  },
  gradient: {
    padding: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userNameHeadline: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'capitalize',
    letterSpacing: 0.4,
  },
  heroWrapper: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: 132,
  },
  heroImageRadius: {
    borderRadius: 14,
  },
  heroOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 12,
    gap: 6,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.82)',
  },
  heroFallback: {
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tagPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  metric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: 10,
    fontWeight: '700',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 9,
    fontWeight: '600',
  },
});

export default MiniPostPreview;

