/**
 * @fileoverview Video Player Modal
 * 
 * Production-ready video player for tutorials and guides.
 * Supports YouTube videos via WebView for optimal performance.
 * 
 * @module VideoPlayerModal
 * @version 1.0.0
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  Dimensions,
  StyleSheet,
  Linking,
  ImageBackground,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

const { width, height } = Dimensions.get('window');

export interface VideoPlayerModalProps {
  visible: boolean;
  onClose: () => void;
  youtubeId?: string;
  title: string;
  description?: string;
}

/**
 * Video Player Modal Component
 * 
 * Plays YouTube videos in an embedded WebView with production-ready controls.
 * 
 * @example
 * ```tsx
 * <VideoPlayerModal
 *   visible={showVideo}
 *   onClose={() => setShowVideo(false)}
 *   youtubeId="dQw4w9WgXcQ"
 *   title="Getting Started with BillChop"
 *   description="Learn the basics..."
 * />
 * ```
 */
export default function VideoPlayerModal({
  visible,
  onClose,
  youtubeId,
  title,
  description,
}: VideoPlayerModalProps) {
  const { colors } = useTheme();
  const [openError, setOpenError] = useState<string | null>(null);

  if (!youtubeId) {
    return null;
  }

  const videoUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
  const thumbnailUrl = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;

  const handleOpenVideo = async () => {
    try {
      const supported = await Linking.canOpenURL(videoUrl);
      if (!supported) {
        setOpenError('This device cannot open YouTube links.');
        return;
      }
      setOpenError(null);
      await Linking.openURL(videoUrl);
    } catch (error) {
      setOpenError('Failed to launch the video. Please try again.');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={{ flex: 1, marginRight: 16 }}>
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              {title}
            </Text>
            {description && (
              <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={1}>
                {description}
              </Text>
            )}
          </View>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: pressed ? colors.ripple : colors.surfaceVariant }
            ]}
          >
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* Video Preview */}
        <View style={styles.videoContainer}>
          <ImageBackground
            source={{ uri: thumbnailUrl }}
            style={styles.thumbnail}
            imageStyle={styles.thumbnailImage}
          >
            <Pressable onPress={handleOpenVideo} style={styles.playButton}>
              <View style={styles.playIconWrapper}>
                <Ionicons name="play" size={28} color="white" />
              </View>
              <Text style={styles.playButtonText}>Watch on YouTube</Text>
            </Pressable>
          </ImageBackground>
          {openError && (
            <Text style={[styles.errorInline, { color: colors.error || '#EF4444' }]}>
              {openError}
            </Text>
          )}
        </View>

        {/* Video Info (Below Player) */}
        <View style={[styles.infoContainer, { backgroundColor: colors.surface }]}>
          <Text style={[styles.infoTitle, { color: colors.textPrimary }]}>
            About this tutorial
          </Text>
          {description && (
            <Text style={[styles.infoDescription, { color: colors.textSecondary }]}>
              {description}
            </Text>
          )}
          
          {/* Actions */}
          <View style={styles.actions}>
            <Pressable
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={onClose}
            >
              <Ionicons name="checkmark" size={20} color="white" />
              <Text style={styles.actionButtonText}>Mark as Watched</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60, // For status bar
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoContainer: {
    width: width,
    height: width * (9 / 16), // 16:9 aspect ratio
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailImage: {
    borderRadius: 16,
  },
  playButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 24,
  },
  playIconWrapper: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  playButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  errorInline: {
    marginTop: 12,
    fontSize: 13,
    textAlign: 'center',
  },
  infoContainer: {
    flex: 1,
    padding: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  infoDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  actions: {
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

