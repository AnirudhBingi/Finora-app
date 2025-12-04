import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  Image, 
  Pressable, 
  StyleSheet, 
  Dimensions,
  ScrollView 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import Animated, { 
  FadeIn, 
  SlideInUp, 
  useSharedValue, 
  useAnimatedStyle,
  withSpring,
  withTiming 
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

interface QuickPreviewModalProps {
  visible: boolean;
  onClose: () => void;
  item: any;  // CommunityPost | MarketplaceItem | RoomListing | etc.
  type: string;
  onViewFull: () => void;
  onMessage: () => void;
  onSave: () => void;
}

export default function QuickPreviewModal({
  visible,
  onClose,
  item,
  type,
  onViewFull,
  onMessage,
  onSave
}: QuickPreviewModalProps) {
  const { colors } = useTheme();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      scale.value = withSpring(1, { damping: 15, stiffness: 100 });
      opacity.value = withTiming(1, { duration: 200 });
    } else {
      scale.value = withTiming(0.9, { duration: 150 });
      opacity.value = withTiming(0, { duration: 150 });
    }
  }, [visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (!item) return null;

  const images = item.images || item.photos || [];
  const price = item.price ? `$${item.price}` : (item.rent ? `$${item.rent}/mo` : null);
  const description = item.description || item.content || '';
  const userName = item.userName || 'Unknown User';
  const userImage = item.userImage;
  const isVerified = item.isVerified || false;
  const userReliabilityScore = item.userReliabilityScore || 0;
  const mutualFriends = item.mutualFriends || 0;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
    >
      <Pressable 
        style={styles.overlay}
        onPress={onClose}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Close preview"
      >
        <Animated.View 
          style={[styles.modal, { backgroundColor: colors.surface }, animatedStyle]}
          onStartShouldSetResponder={() => true}
        >
          {/* Image Gallery */}
          {images.length > 0 && (
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: images[currentImageIndex] }}
                style={styles.image}
                resizeMode="cover"
              />
              {images.length > 1 && (
                <View style={styles.imageIndicators}>
                  {images.map((_item: string, index: number) => (
                    <View
                      key={index}
                      style={[
                        styles.indicator,
                        {
                          backgroundColor: index === currentImageIndex 
                            ? 'white' 
                            : 'rgba(255,255,255,0.5)'
                        }
                      ]}
                    />
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Content */}
          <ScrollView 
            style={styles.content} 
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* Title + Price */}
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
                {item.title}
              </Text>
              {price && (
                <Text style={[styles.price, { color: colors.primary }]}>
                  {price}
                </Text>
              )}
            </View>

            {/* Type Badge */}
            <View style={[styles.typeBadge, { backgroundColor: colors.primary + '20' }]}>
              <Text style={[styles.typeBadgeText, { color: colors.primary }]}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Text>
            </View>

            {/* Description */}
            {description && (
              <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={4}>
                {description}
              </Text>
            )}

            {/* Author Info */}
            <View style={[styles.authorCard, { borderTopColor: colors.border }]}>
              <Image
                source={{ uri: userImage || 'https://via.placeholder.com/40' }}
                style={styles.authorAvatar}
              />
              <View style={styles.authorInfo}>
                <View style={styles.authorNameRow}>
                  <Text style={[styles.authorName, { color: colors.textPrimary }]}>
                    {userName}
                  </Text>
                  {isVerified && (
                    <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                  )}
                </View>
                <View style={styles.authorMeta}>
                  <Ionicons name="shield" size={12} color={colors.primary} />
                  <Text style={[styles.authorMetaText, { color: colors.textSecondary }]}>
                    {userReliabilityScore}/100
                  </Text>
                  <Text style={[styles.separator, { color: colors.textSecondary }]}>·</Text>
                  <Text style={[styles.authorMetaText, { color: colors.textSecondary }]}>
                    Usually replies in 1 hour
                  </Text>
                </View>
                {mutualFriends > 0 && (
                  <Text style={[styles.mutualFriends, { color: colors.textSecondary }]}>
                    👥 {mutualFriends} mutual friend{mutualFriends > 1 ? 's' : ''}
                  </Text>
                )}
              </View>
            </View>
          </ScrollView>

          {/* Quick Actions */}
          <View style={[styles.actions, { borderTopColor: colors.border }]}>
            <Pressable 
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onClose();
                onViewFull();
              }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="View full details"
            >
              <Text style={styles.actionButtonText}>View Full</Text>
            </Pressable>

            <Pressable 
              style={[styles.actionButton, { backgroundColor: colors.accent }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onClose();
                onMessage();
              }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <Ionicons name="chatbubble" size={16} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Message</Text>
            </Pressable>

            <Pressable 
              style={[styles.actionButton, { backgroundColor: colors.success }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSave();
              }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Save for later"
            >
              <Ionicons name="bookmark" size={16} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Close Hint */}
          <Text style={[styles.closeHint, { color: colors.textTertiary }]}>
            Tap outside to close
          </Text>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: width * 0.9,
    maxHeight: height * 0.8,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  imageContainer: {
    width: '100%',
    height: width * 0.9 * 0.75,
    backgroundColor: '#F3F4F6',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageIndicators: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  content: {
    padding: 16,
    maxHeight: 250,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
    flex: 1,
  },
  price: {
    fontSize: 20,
    fontWeight: '800',
  },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  authorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  authorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E5E7EB',
  },
  authorInfo: {
    flex: 1,
  },
  authorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
  },
  authorMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  authorMetaText: {
    fontSize: 12,
  },
  separator: {
    fontSize: 12,
  },
  mutualFriends: {
    fontSize: 12,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    padding: 16,
    gap: 10,
    borderTopWidth: 1,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  closeHint: {
    fontSize: 11,
    textAlign: 'center',
    paddingBottom: 12,
  },
});

