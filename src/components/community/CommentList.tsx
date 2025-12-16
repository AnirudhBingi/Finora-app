/**
 * @fileoverview Comment List Component
 * 
 * Displays list of comments with:
 * - Loading state
 * - Empty state
 * - Sort options (newest/oldest/top)
 * - Nested replies support
 * - Infinite scroll (future)
 * 
 * @module CommentList
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import OptimizedFlatList from '../OptimizedFlatList';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { FeedComment } from '../../types';
import CommentItem from './CommentItem';

interface CommentListProps {
  comments: FeedComment[];
  loading: boolean;
  currentUserId?: string;
  onLikeComment: (commentId: string) => Promise<void>;
  onReplyComment: (comment: FeedComment) => void;
  onEditComment?: (commentId: string, newContent: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onProfilePress: (userId: string) => void;
  onRefresh?: () => Promise<void>;
}

type SortOption = 'newest' | 'oldest' | 'top';

export default function CommentList({
  comments,
  loading,
  currentUserId,
  onLikeComment,
  onReplyComment,
  onEditComment,
  onDeleteComment,
  onProfilePress,
  onRefresh,
}: CommentListProps) {
  const { colors } = useTheme();
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [refreshing, setRefreshing] = useState(false);

  // Sort comments based on selected option
  const sortedComments = useMemo(() => {
    const sorted = [...comments];
    
    switch (sortBy) {
      case 'newest':
        return sorted.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      case 'oldest':
        return sorted.sort((a, b) => 
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      case 'top':
        return sorted.sort((a, b) => b.likes - a.likes);
      default:
        return sorted;
    }
  }, [comments, sortBy]);

  // Separate parent comments and replies
  const { parentComments, repliesMap } = useMemo(() => {
    const parents: FeedComment[] = [];
    const replies: { [key: string]: FeedComment[] } = {};

    sortedComments.forEach(comment => {
      if (comment.parentCommentId) {
        // It's a reply
        if (!replies[comment.parentCommentId]) {
          replies[comment.parentCommentId] = [];
        }
        replies[comment.parentCommentId].push(comment);
      } else {
        // It's a parent comment
        parents.push(comment);
      }
    });

    return { parentComments: parents, repliesMap: replies };
  }, [sortedComments]);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  // Render sort options
  const renderSortOptions = () => (
    <View style={[styles.sortContainer, { borderBottomColor: colors.border }]}>
      <View style={styles.sortOptions}>
        {(['newest', 'oldest', 'top'] as SortOption[]).map((option) => (
          <Pressable
            key={option}
            style={[
              styles.sortButton,
              sortBy === option && styles.sortButtonActive,
              sortBy === option && { backgroundColor: colors.primary + '15' },
            ]}
            onPress={() => setSortBy(option)}
          >
            <Text
              style={[
                styles.sortButtonText,
                { color: sortBy === option ? colors.primary : colors.textSecondary },
              ]}
            >
              {option === 'newest' && '🕒 Newest'}
              {option === 'oldest' && '⏰ Oldest'}
              {option === 'top' && '⭐ Top'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={[styles.countText, { color: colors.textTertiary }]}>
        {comments.length}{comments.length === 1 ? ' comment' : ' comments'}
      </Text>
    </View>
  );

  // Render individual comment with its replies
  const renderCommentWithReplies = ({ item }: { item: FeedComment }) => {
    const replies = repliesMap[item.id] || [];
    
    return (
      <View>
        {/* Parent Comment */}
        <CommentItem
          comment={item}
          currentUserId={currentUserId}
          onLike={onLikeComment}
          onReply={onReplyComment}
          onEdit={onEditComment}
          onDelete={onDeleteComment}
          onProfilePress={onProfilePress}
        />
        
        {/* Nested Replies */}
        {replies.length > 0 && (
          <View style={styles.repliesContainer}>
            {replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                currentUserId={currentUserId}
                onLike={onLikeComment}
                onReply={onReplyComment}
                onEdit={onEditComment}
                onDelete={onDeleteComment}
                onProfilePress={onProfilePress}
                isNested={true}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  // Loading state
  if (loading && comments.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Loading comments...
        </Text>
      </View>
    );
  }

  // Empty state
  if (!loading && comments.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="chatbubbles-outline" size={64} color={colors.textTertiary} />
        <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
          No comments yet
        </Text>
        <Text style={[styles.emptySubtitle, { color: colors.textTertiary }]}>
          Be the first to share your thoughts!
        </Text>
      </View>
    );
  }

  // Comment list
  return (
    <View style={styles.container}>
      {renderSortOptions()}
      
      <OptimizedFlatList
        data={parentComments}
        keyExtractor={(item) => item.id}
        renderItem={renderCommentWithReplies}
        scrollEnabled={false} // Nested in parent ScrollView
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
        refreshing={refreshing}
        onRefresh={onRefresh ? handleRefresh : undefined}
        ListFooterComponent={
          loading && comments.length > 0 ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.loadingMoreText, { color: colors.textSecondary }]}>
                Loading more comments...
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sortContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  sortOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  sortButtonActive: {
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  sortButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
  },
  separator: {
    height: 1,
    marginHorizontal: 16,
  },
  repliesContainer: {
    paddingLeft: 0,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  loadingMoreText: {
    fontSize: 13,
  },
});

