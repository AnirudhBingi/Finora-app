/**
 * @fileoverview Comment Item Component
 * 
 * Displays individual comments with:
 * - User info and avatar
 * - Comment content
 * - Like/Reply actions
 * - Timestamp
 * - Delete option (for own comments)
 * 
 * @module CommentItem
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { FeedComment } from '../../types';
import { formatDistanceToNow } from 'date-fns';

interface CommentItemProps {
  comment: FeedComment;
  currentUserId?: string;
  onLike: (commentId: string) => Promise<void>;
  onReply: (comment: FeedComment) => void;
  onDelete: (commentId: string) => Promise<void>;
  onProfilePress: (userId: string) => void;
  isNested?: boolean;
}

export default function CommentItem({
  comment,
  currentUserId,
  onLike,
  onReply,
  onDelete,
  onProfilePress,
  isNested = false,
}: CommentItemProps) {
  const { colors } = useTheme();
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isOwnComment = currentUserId === comment.userId;

  const handleLike = async () => {
    if (isLiking) return;
    
    setIsLiking(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    try {
      await onLike(comment.id);
    } catch (error) {
      console.error('Failed to like comment:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Comment',
      'Are you sure you want to delete this comment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              await onDelete(comment.id);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              console.error('Failed to delete comment:', error);
              Alert.alert('Error', 'Failed to delete comment');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  const formatTimestamp = (date: Date) => {
    try {
      return formatDistanceToNow(date, { addSuffix: true });
    } catch (error) {
      return 'Just now';
    }
  };

  if (isDeleting) {
    return (
      <View style={[styles.container, isNested && styles.nestedContainer]}>
        <View style={styles.deletingContainer}>
          <ActivityIndicator size="small" color={colors.textTertiary} />
          <Text style={[styles.deletingText, { color: colors.textTertiary }]}>
            Deleting...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, isNested && styles.nestedContainer]}>
      {/* User Avatar */}
      <Pressable onPress={() => onProfilePress(comment.userId)}>
        <Image
          source={{ uri: comment.userProfilePicture || 'https://via.placeholder.com/32' }}
          style={styles.avatar}
        />
      </Pressable>

      {/* Comment Content */}
      <View style={styles.content}>
        {/* Header: Username + Timestamp */}
        <View style={styles.header}>
          <Pressable onPress={() => onProfilePress(comment.userId)}>
            <Text style={[styles.userName, { color: colors.textPrimary }]}>
              {comment.userName}
            </Text>
          </Pressable>
          <Text style={[styles.separator, { color: colors.textTertiary }]}>·</Text>
          <Text style={[styles.timestamp, { color: colors.textTertiary }]}>
            {formatTimestamp(comment.createdAt)}
          </Text>
        </View>

        {/* Comment Text */}
        <Text style={[styles.commentText, { color: colors.textPrimary }]}>
          {comment.content}
        </Text>

        {/* Actions: Like, Reply, Delete */}
        <View style={styles.actions}>
          {/* Like */}
          <Pressable
            style={styles.action}
            onPress={handleLike}
            disabled={isLiking}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={comment.userLiked ? 'Unlike comment' : 'Like comment'}
          >
            {isLiking ? (
              <ActivityIndicator size="small" color={colors.textTertiary} />
            ) : (
              <>
                <Ionicons
                  name={comment.userLiked ? 'heart' : 'heart-outline'}
                  size={16}
                  color={comment.userLiked ? '#EF4444' : colors.textSecondary}
                />
                {comment.likes > 0 && (
                  <Text style={[styles.actionText, { color: colors.textSecondary }]}>
                    {comment.likes}
                  </Text>
                )}
              </>
            )}
          </Pressable>

          {/* Reply */}
          {!isNested && (
            <Pressable
              style={styles.action}
              onPress={() => onReply(comment)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Reply to comment"
            >
              <Ionicons
                name="chatbubble-outline"
                size={16}
                color={colors.textSecondary}
              />
              <Text style={[styles.actionText, { color: colors.textSecondary }]}>
                Reply
              </Text>
            </Pressable>
          )}

          {/* Delete (own comments only) */}
          {isOwnComment && (
            <Pressable
              style={styles.action}
              onPress={handleDelete}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Delete comment"
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color={colors.error}
              />
              <Text style={[styles.actionText, { color: colors.error }]}>
                Delete
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: 12,
    gap: 12,
  },
  nestedContainer: {
    paddingLeft: 44,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0E0E0',
  },
  content: {
    flex: 1,
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
  },
  separator: {
    fontSize: 12,
  },
  timestamp: {
    fontSize: 12,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 4,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deletingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  deletingText: {
    fontSize: 13,
    fontStyle: 'italic',
  },
});

