/**
 * InstagramStyleFeedCard - Full-Screen Feed Cards
 * 
 * A revolutionary feed card system inspired by Instagram's design principles:
 * - Posts occupy most of the screen space
 * - Full-size images with minimal headers
 * - Subtle content type indicators
 * - Clean, uncluttered appearance
 * 
 * Features:
 * - Full-screen image display
 * - Minimal header with subtle content type hints
 * - Instagram-like spacing and proportions
 * - Touch-to-expand images
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Image,
  ImageBackground,
  Modal,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { selectEngagementState, selectLikeCount, selectCommentCount } from '../../utils/communityEngagementSelectors';
import { getCurrentUserId } from '../../utils/authUtils';
import { devConsole } from '../../utils/consoleCleanup';
import { LinearGradient } from 'expo-linear-gradient';
import { getFeedTypeTheme, appendAlpha } from './theme';
import { LazyImageBackground } from './LazyImageBackground';
import type { UnifiedFeedItem } from '../../services/facade/communityService';
import type { CommunityPost } from '../../types/community';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const loggedLocalUriWarnings = new Set<string>();

interface InstagramStyleFeedCardProps {
  item: UnifiedFeedItem;
  onPress: () => void;
  onLongPress: () => void;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
  onComment: () => void;
  onOwnerActions: () => void;
  onViewerActions: () => void;
  isLiked: boolean;
  isSaved: boolean;
  isOwner: boolean;
  isVisible?: boolean; // ✅ PERFORMANCE: Control lazy loading based on visibility
}

export const InstagramStyleFeedCard = React.memo<InstagramStyleFeedCardProps>(({ 
  item,
  onPress,
  onLongPress,
  onLike,
  onSave,
  onShare,
  onComment,
  onOwnerActions,
  onViewerActions,
  isLiked,
  isSaved,
  isOwner,
  isVisible = true, // ✅ PERFORMANCE: Default to visible for backward compatibility
}) => {
  const { colors, isDark } = useTheme();
  const feedTheme = useMemo(() => getFeedTypeTheme(item.type, isDark), [item.type, isDark]);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  
  // ✅ Use centralized selectors for consistent state derivation (source of truth)
  const userId = getCurrentUserId();
  const engagement = selectEngagementState(item.data, userId);
  const baseLikeCount = selectLikeCount(item.data);
  const baseCommentCount = selectCommentCount(item.data);
  
  // Use selectors as source of truth, but props can serve as hints for optimistic updates
  const sourceIsLiked = engagement.isLiked;
  const sourceIsSaved = engagement.isSaved;
  
  // Optimistic local UI state for highlight (syncs with selectors)
  const [localLiked, setLocalLiked] = useState<boolean>(sourceIsLiked);
  const [localSaved, setLocalSaved] = useState<boolean>(sourceIsSaved);

  // Keep local state in sync when selector-derived state changes (e.g., after refresh)
  React.useEffect(() => {
    setLocalLiked(sourceIsLiked);
  }, [sourceIsLiked]);
  React.useEffect(() => {
    setLocalSaved(sourceIsSaved);
  }, [sourceIsSaved]);
  
  // Animation values for like and save feedback
  const likeScale = useMemo(() => new Animated.Value(1), []);
  const saveScale = useMemo(() => new Animated.Value(1), []);
  const likeOpacity = useMemo(() => new Animated.Value(1), []);
  const saveOpacity = useMemo(() => new Animated.Value(1), []);

  // ✅ ERROR HANDLING: Validate item data
  if (!item || !item.data) {
    console.warn('⚠️ InstagramStyleFeedCard: Invalid item data', item);
    return null;
  }

  const showNewBadge = Boolean(item.isNew);

  const authorName = useMemo(() => {
    if (!item?.data) {
      return 'Community Member';
    }
    const data = item.data;
    if (item.type === 'post' && 'author' in data) {
      return (data as any).author?.name || 'Community Member';
    }
    if (item.type === 'marketplace' && 'sellerName' in data) {
      return (data as any).sellerName || 'Community Member';
    }
    if ((item.type === 'room' || item.type === 'roommate') && 'ownerName' in data) {
      return (data as any).ownerName || 'Community Member';
    }
    if ('userName' in data) {
      return (data as any).userName || 'Community Member';
    }
    return 'Community Member';
  }, [item.data, item.type]);

  // ✅ OPTIMIZED: Memoize expensive calculations
  const formattedTimestamp = useMemo(() => {
    try {
      const now = new Date();
      const diffMs = now.getTime() - item.timestamp.getTime();
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      
      if (diffHours < 1) return 'Just now';
      if (diffHours < 24) return `${diffHours}h ago`;
      return `${Math.floor(diffHours / 24)}d ago`;
    } catch (error) {
      console.warn('⚠️ Error formatting timestamp:', error);
      return 'Recently';
    }
  }, [item.timestamp]);

  const normalizeMedia = useCallback((sources: Array<string | undefined | null>) => {
    const seen = new Set<string>();
    const media: string[] = [];
    sources.forEach((src) => {
      if (!src || typeof src !== 'string') {
        return;
      }
      // Allow local file URIs (file:// or content://) - they work on the same device
      // These are from old posts that weren't uploaded to Firebase Storage
      // The Image component will handle errors gracefully if the file doesn't exist
      if (src.startsWith('file://') || src.startsWith('content://')) {
        if (__DEV__ && !loggedLocalUriWarnings.has(src)) {
          devConsole.warn('⚠️ Using local file URI (may not work on other devices):', src);
          loggedLocalUriWarnings.add(src);
        }
        // Include local URIs - they work on the same device where the post was created
        // Note: These won't work when viewing on other devices, but that's expected for old posts
      }
      if (seen.has(src)) {
        return;
      }
      seen.add(src);
      media.push(src);
    });
    return media;
  }, []);

  type PreviewMetadata = {
    id: string;
    label: string;
    value: string;
  };

  type PreviewData = {
    headline: string;
    tagline?: string;
    metadata: PreviewMetadata[];
    accentColor: string;
    overlayIcon: keyof typeof Ionicons.glyphMap;
    primaryImage?: string;
    additionalMedia: string[];
    callout?: string;
  };

  const buildMetadata = useCallback(
    (entries: Array<PreviewMetadata | null | undefined>) =>
      entries.filter((entry): entry is PreviewMetadata => Boolean(entry && entry.value)),
    [],
  );

  const preview = useMemo<PreviewData>(() => {
    switch (item.type) {
      case 'marketplace': {
        const data = item.data;
        const media = normalizeMedia([(data as any).coverImage, ...(data.photos || [])]);
        const taglineValue = data.city || ((data as any).state || undefined);
        return {
          headline: data.title,
          tagline: Array.isArray(taglineValue) ? taglineValue[0] : taglineValue,
          metadata: buildMetadata([
            data.price !== undefined && data.price !== null ? { id: 'price', label: 'Price', value: `$${Number(data.price).toLocaleString()}` } : null,
            data.condition ? { id: 'condition', label: 'Condition', value: data.condition } : null,
          ]),
          accentColor: feedTheme.accent,
          overlayIcon: 'bag-handle-outline',
          primaryImage: media[0],
          additionalMedia: media,
          callout: data.city || undefined,
        };
      }
      case 'room': {
        const data = item.data;
        const media = normalizeMedia([(data as any).coverImage, ...(data.photos || [])]);
        const taglineValue = data.city || ((data as any).neighborhood || undefined);
        return {
          headline: data.title,
          tagline: Array.isArray(taglineValue) ? taglineValue[0] : taglineValue,
          metadata: buildMetadata([
            data.rent ? { id: 'rent', label: 'Rent', value: `$${Number(data.rent).toLocaleString()}/mo` } : null,
            data.roomType ? { id: 'roomType', label: 'Type', value: data.roomType === 'private' ? 'Private' : 'Shared' } : null,
            data.availableFrom ? { id: 'available', label: 'Available', value: new Date(data.availableFrom).toLocaleDateString() } : null,
          ]),
          accentColor: feedTheme.accent,
          overlayIcon: 'home-outline',
          primaryImage: media[0],
          additionalMedia: media,
          callout: data.city || undefined,
        };
      }
      case 'roommate': {
        const data = item.data;
        const media = normalizeMedia([(data as any).coverImage, ...(((data as any).photos as string[]) || [])]);
        const taglineValue = data.preferredCities || ((data as any).lifestyleSummary || undefined);
        const calloutValue = data.preferredCities || undefined;
        return {
          headline: data.title,
          tagline: Array.isArray(taglineValue) ? taglineValue.join(', ') : (typeof taglineValue === 'string' ? taglineValue : undefined),
          metadata: buildMetadata([
            data.budget ? { id: 'budget', label: 'Budget', value: `$${data.budget.min} - $${data.budget.max}` } : null,
            (data as any).moveInDate ? { id: 'moveIn', label: 'Move In', value: new Date((data as any).moveInDate).toLocaleDateString() } : null,
          ]),
          accentColor: feedTheme.accent,
          overlayIcon: 'people-outline',
          primaryImage: media[0],
          additionalMedia: media,
          callout: Array.isArray(calloutValue) ? calloutValue[0] : calloutValue,
        };
      }
      case 'event': {
        const data = item.data;
        const media = normalizeMedia([data.coverImage, ...(data.images || [])]);
        return {
          headline: data.title,
          tagline: data.location?.city || ((data.location as any)?.venue || undefined),
          metadata: buildMetadata([
            data.startDate ? { id: 'starts', label: 'Starts', value: new Date(data.startDate).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) } : null,
            data.endDate ? { id: 'ends', label: 'Ends', value: new Date(data.endDate).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) } : null,
          ]),
          accentColor: feedTheme.accent,
          overlayIcon: 'calendar-outline',
          primaryImage: media[0],
          additionalMedia: media,
          callout: (data.location as any)?.venue || undefined,
        };
      }
      case 'post': {
        const data = item.data;
        const media = normalizeMedia([(data as any).coverImage, ...(data.images || []), ...((data as any).photos || [])]);
        const contentSnippet = data.content ? `${data.content}`.replace(/\s+/g, ' ').trim() : '';
        const clipped = contentSnippet.length > 140 ? `${contentSnippet.slice(0, 140)}…` : contentSnippet;
        const primaryTag = data.tags && data.tags.length > 0 ? `#${data.tags[0]}` : undefined;
        return {
          headline: data.title || clipped || 'Story update',
          tagline: clipped || undefined,
          metadata: buildMetadata([
            data.tags && data.tags.length > 1 ? { id: 'tags', label: 'Tags', value: `#${data.tags.slice(0, 2).join(' #')}` } : (primaryTag ? { id: 'tag', label: 'Tag', value: primaryTag } : null),
            data.likes ? { id: 'likes', label: 'Likes', value: `${data.likes}` } : null,
          ]),
          accentColor: feedTheme.accent,
          overlayIcon: 'sparkles-outline',
          primaryImage: media[0],
          additionalMedia: media,
          callout: undefined,
        };
      }
      default: {
        const data = (item as any).data as any;
        const media = normalizeMedia([data?.coverImage, ...(data?.images || []), ...(data?.photos || [])]);
        const contentSnippet = data?.content ? `${data.content}`.replace(/\s+/g, ' ').trim() : '';
        const clipped = contentSnippet.length > 140 ? `${contentSnippet.slice(0, 140)}…` : contentSnippet;
        return {
          headline: data?.title || clipped || 'Story update',
          tagline: clipped || undefined,
          metadata: buildMetadata([]),
          accentColor: feedTheme.accent,
          overlayIcon: 'sparkles-outline',
          primaryImage: media[0],
          additionalMedia: media,
          callout: undefined,
        };
      }
    }
  }, [item, buildMetadata, normalizeMedia, feedTheme]);

  // ✅ OPTIMIZED: Memoize callback functions
  const handleImagePress = useCallback((index: number) => {
    setSelectedImageIndex(index);
    setShowImageModal(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowImageModal(false);
  }, []);

  // Animated handlers for like and save
  const handleLikePress = useCallback(() => {
    // Optimistically toggle
    setLocalLiked((prev) => !prev);

    // Animate like button
    Animated.sequence([
      Animated.parallel([
        Animated.spring(likeScale, {
          toValue: 1.3,
          useNativeDriver: true,
          tension: 300,
          friction: 3,
        }),
        Animated.timing(likeOpacity, {
          toValue: 0.7,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.spring(likeScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 300,
          friction: 3,
        }),
        Animated.timing(likeOpacity, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
    
    onLike();
  }, [onLike, likeScale, likeOpacity]);

  const handleSavePress = useCallback(() => {
    // Optimistically toggle
    setLocalSaved((prev) => !prev);

    // Animate save button
    Animated.sequence([
      Animated.parallel([
        Animated.spring(saveScale, {
          toValue: 1.3,
          useNativeDriver: true,
          tension: 300,
          friction: 3,
        }),
        Animated.timing(saveOpacity, {
          toValue: 0.7,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.spring(saveScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 300,
          friction: 3,
        }),
        Animated.timing(saveOpacity, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
    
    onSave();
  }, [onSave, saveScale, saveOpacity]);

  const renderImageModal = () => (
    <Modal
      visible={showImageModal}
      transparent={true}
      animationType="fade"
      onRequestClose={handleCloseModal}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleCloseModal}
          >
            <Ionicons name="close" size={24} color="white" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.modalContent}>
          {preview.additionalMedia[selectedImageIndex] && (
            <Image
              source={{ uri: preview.additionalMedia[selectedImageIndex] }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );

  const renderHeroSection = () => {
    const fallbackTitleColor = colors.textPrimary;
    const fallbackSubtitleColor = colors.textSecondary;
    const heroGradient = feedTheme.heroGradient;
    const overlayColors = feedTheme.imageOverlay;
    const fallbackNewBadgeBackground = feedTheme.badgeBackground;
    const fallbackNewBadgeTextColor = feedTheme.badgeText;
    const accentColor = feedTheme.accent;

    if (preview.primaryImage) {
      return (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => handleImagePress(0)}
        >
          {/* ✅ PERFORMANCE: Use LazyImageBackground to only load when visible */}
          <LazyImageBackground
            source={{ uri: preview.primaryImage }}
            style={styles.heroImage}
            imageStyle={styles.heroImageRadius}
            shouldLoad={isVisible}
            resizeMode="cover"
          >
            <LinearGradient
              colors={overlayColors}
              style={styles.heroOverlay}
            >
              <View style={styles.heroHeaderRow}>
                {showNewBadge && (
                  <View style={[styles.newBadgeElevated, { backgroundColor: fallbackNewBadgeBackground }]}>
                    <Text style={[styles.newBadgeText, { color: fallbackNewBadgeTextColor }]}>NEW</Text>
                  </View>
                )}
              </View>
              <View style={styles.heroTextBlock}>
                <Text style={styles.heroTitle} numberOfLines={2}>{preview.headline}</Text>
                {preview.tagline && (
                  <Text style={styles.heroSubtitle} numberOfLines={2}>{preview.tagline}</Text>
                )}
              </View>
            </LinearGradient>
          </LazyImageBackground>
        </TouchableOpacity>
      );
    }

    return (
      <LinearGradient
        colors={heroGradient}
        style={styles.heroFallback}
      >
        <View style={styles.heroHeaderRow}>
          {showNewBadge && (
            <View style={[styles.newBadgeElevated, { backgroundColor: fallbackNewBadgeBackground }]}>
              <Text style={[styles.newBadgeText, { color: fallbackNewBadgeTextColor }]}>NEW</Text>
            </View>
          )}
        </View>
        <View style={styles.heroTextBlock}>
          <Text style={[styles.heroTitle, { color: fallbackTitleColor }]} numberOfLines={2}>{preview.headline}</Text>
          {preview.tagline && (
            <Text style={[styles.heroSubtitle, { color: fallbackSubtitleColor }]} numberOfLines={3}>{preview.tagline}</Text>
          )}
        </View>
      </LinearGradient>
    );
  };

  const renderPostContent = () => {
    const accentColor = feedTheme.accent || preview.accentColor || colors.primary;
    const metadataFill = feedTheme.softFill || appendAlpha(accentColor, isDark ? '28' : '18');
    const metadataBorder = feedTheme.softBorder || appendAlpha(accentColor, isDark ? '45' : '24');
    const metadataTextColor = feedTheme.softText || colors.textPrimary;

    return (
      <View style={styles.postContainer}>
      <View style={[styles.postHeader, { backgroundColor: colors.card }]}>
        <View style={styles.headerIdentity}>
          <Text style={[styles.authorName, { color: colors.textPrimary }]} numberOfLines={1}>
            {authorName}
          </Text>
          <View style={styles.identityMetaRow}>
            <Text style={[styles.timestampText, { color: colors.textSecondary }]}>{formattedTimestamp}</Text>
            {preview.callout && (
              <View style={styles.calloutPill}>
                <Ionicons name="location-outline" size={12} color={accentColor} />
                <Text style={[styles.calloutText, { color: accentColor }]} numberOfLines={1}>
                  {preview.callout}
                </Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.headerRightGroup}>
          <View style={[styles.headerTypeBadge, { backgroundColor: appendAlpha(accentColor, isDark ? '33' : '18') }]}> 
            <Ionicons name={preview.overlayIcon as keyof typeof Ionicons.glyphMap} size={14} color={accentColor} />
            <Text style={[styles.headerTypeText, { color: accentColor }]}>{item.type.toUpperCase()}</Text>
          </View>
          {showNewBadge && (
            <View style={[styles.inlineNewBadge, { backgroundColor: appendAlpha(accentColor, isDark ? '40' : '1F') }]}
            >
              <Text style={[styles.inlineNewBadgeText, { color: accentColor }]}>NEW</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.optionsButton}
            onPress={isOwner ? onOwnerActions : onViewerActions}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {renderHeroSection()}

      <View style={[styles.contentInfo, { backgroundColor: colors.card }]}> 
        {item.type !== 'post' && preview.metadata.length > 0 && (
          <View style={styles.metadataRow}>
            {preview.metadata.map((meta) => (
              <View
                key={`${item.id}-${meta.id}`}
                style={[
                  styles.metadataPill,
                  {
                    backgroundColor: metadataFill,
                    borderColor: metadataBorder,
                  },
                ]}
              >
                <Text style={[styles.metadataLabel, { color: accentColor }]}>{meta.label}</Text>
                <Text style={[styles.metadataValue, { color: metadataTextColor }]} numberOfLines={1}>
                  {meta.value}
                </Text>
              </View>
            ))}
          </View>
        )}

        {postDescription && (
          <Text style={[styles.postDescription, { color: colors.textSecondary }]} numberOfLines={3}>
            {postDescription}
          </Text>
        )}
      </View>

      <View style={[styles.actions, { borderTopColor: colors.border, backgroundColor: colors.card }]}>
        <View style={styles.actionLeft}>
          <TouchableOpacity style={styles.actionButton} onPress={handleLikePress} activeOpacity={0.7}>
            <Animated.View style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              transform: [{ scale: likeScale }],
              opacity: likeOpacity,
            }}>
              <Ionicons
                name={localLiked ? 'heart' : 'heart-outline'}
                size={24}
                color={localLiked ? '#EF4444' : colors.textPrimary}
              />
              {(() => {
                const delta = localLiked === engagement.isLiked ? 0 : localLiked ? 1 : -1;
                const effective = Math.max(0, baseLikeCount + delta);
                if (effective > 0) {
                  return (
                    <Text
                      style={{
                        color: colors.textPrimary,
                        fontSize: 14,
                        fontWeight: '600',
                        minWidth: 16,
                        textAlign: 'left',
                      }}
                    >
                      {effective}
                    </Text>
                  );
                }
                return null;
              })()}
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={onComment} activeOpacity={0.7}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="chatbubble-outline" size={24} color={colors.textPrimary} />
              {baseCommentCount > 0 && (
                <Text
                  style={{
                    color: colors.textPrimary,
                    fontSize: 14,
                    fontWeight: '600',
                    minWidth: 16,
                    textAlign: 'left',
                  }}
                >
                  {baseCommentCount}
                </Text>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={onShare} activeOpacity={0.7}>
            <Ionicons name="share-outline" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.actionButton} onPress={handleSavePress} activeOpacity={0.7}>
          <Animated.View
            style={{
              transform: [{ scale: saveScale }],
              opacity: saveOpacity,
            }}
          >
            <Ionicons
              name={localSaved ? 'bookmark' : 'bookmark-outline'}
              size={24}
              color={localSaved ? '#F59E0B' : colors.textPrimary}
            />
          </Animated.View>
        </TouchableOpacity>
      </View>

      <View style={[styles.engagementSection, { backgroundColor: colors.card }]}>
        {baseCommentCount > 0 && (
          <TouchableOpacity onPress={onComment} style={styles.commentsPreview}>
            <Text style={[styles.viewComments, { color: colors.textSecondary }]}>
              View all {baseCommentCount} {baseCommentCount === 1 ? 'comment' : 'comments'}
            </Text>
          </TouchableOpacity>
        )}

        <Text style={[styles.postDate, { color: colors.textSecondary, opacity: 0.7 }]}>
          {formattedTimestamp}
        </Text>
      </View>
    </View>
    );
  };

  const postDescription = item.type === 'post' ? (item.data as any).description : undefined;

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.card }]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.9}
    >
      {renderPostContent()}
      {renderImageModal()}
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 0,
    marginVertical: 12,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  postContainer: {
    flex: 1,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionsButton: {
    padding: 4,
    marginLeft: 8,
  },
  profilePictureContainer: {
    marginRight: 8,
  },
  profilePicture: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
  },
  badgeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentTypeHint: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  contentTypeText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  timestamp: {
    fontSize: 12,
    fontWeight: '500',
  },
  imagesContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  imageWrapper: {
    flex: 1,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: screenWidth * 0.95,
    justifyContent: 'flex-end',
  },
  heroImageRadius: {
    borderRadius: 24,
  },
  heroOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: 24,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  heroTextBlock: {
    gap: 10,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  heroSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 20,
  },
  heroFallback: {
    borderRadius: 24,
    padding: 20,
    gap: 12,
  },
  newBadgeElevated: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  moreImagesOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreImagesText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  contentInfo: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  postDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  actionLeft: {
    flexDirection: 'row',
    gap: 16, // Reduced gap for tighter alignment
    alignItems: 'center',
    flex: 1,
  },
  actionButton: {
    padding: 6,
    borderRadius: 20,
    minHeight: 36, // Ensure consistent button height
    justifyContent: 'center',
    alignItems: 'center',
  },
  engagementSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  likeCount: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 8,
  },
  captionContainer: {
    marginBottom: 8,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
  },
  usernameInCaption: {
    fontWeight: '600',
  },
  commentsPreview: {
    marginBottom: 8,
  },
  viewComments: {
    fontSize: 14,
    fontWeight: '500',
  },
  postDate: {
    fontSize: 12,
    fontWeight: '500',
  },
  // Modal styles for full-screen image viewing
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeButton: {
    padding: 8,
  },
  modalContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: screenWidth,
    height: screenHeight * 0.8,
  },
  newBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#F97316',
    marginLeft: 8,
  },
  newBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerIdentity: {
    flex: 1,
  },
  authorName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  identityMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timestampText: {
    fontSize: 12,
    fontWeight: '500',
  },
  calloutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  calloutText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  headerTypeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  inlineNewBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  inlineNewBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metadataRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  metadataPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  metadataLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
  },
  metadataValue: {
    fontSize: 14,
    fontWeight: '500',
  },
});
