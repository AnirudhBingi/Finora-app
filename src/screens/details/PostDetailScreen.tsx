import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
  Dimensions,
  Pressable,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../../components/TopBar';
import { useTheme } from '../../context/ThemeContext';
import { getPresetColor } from '../../utils/darkModeColors';
import { useUserStore } from '../../state/useUserStore';
import { CommunityPost, FeedComment } from '../../types';
import { UnifiedCommunityService } from '../../services/UnifiedCommunityService';
import ContactService from '../../services/ContactService';
import ShareService from '../../services/ShareService';
import ReportService from '../../services/ReportService';
import ImageOptimizationService from '../../services/ImageOptimizationService';
import { BoldCard, BoldActionButton } from '../../components/UIComponents';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { formatPostDate, formatCommentDate } from '../../utils/dateUtils';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type PostDetailRouteProp = RouteProp<RootStackParamList, 'PostDetail'>;

interface PostDetailScreenProps {
  navigation: NavigationProp;
  route: PostDetailRouteProp;
}

export default function PostDetailScreen({ navigation, route }: PostDetailScreenProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useUserStore();
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showFullContent, setShowFullContent] = useState(false);

  const { postId } = route.params;

  useEffect(() => {
    loadPostDetails();
  }, [postId]);

  const loadPostDetails = async () => {
    try {
      setIsLoading(true);
      const communityService = UnifiedCommunityService.getInstance();
      
      // Load post details
      const postData = await communityService.getCommunityPost(postId);
      setPost(postData);
      
      // Load comments
      const commentsData = await communityService.getPostComments(postId);
      setComments(commentsData);
      
      // Check if user has liked/saved this post
      if (currentUser) {
        setIsLiked(postData?.userLiked || false);
        setIsSaved(postData?.userSaved || false);
      }
    } catch (error) {
      console.error('Error loading post details:', error);
      Alert.alert('Error', 'Failed to load post details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPostDetails();
    setRefreshing(false);
  };

  const handleLike = async () => {
    if (!post || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newLikedState = !isLiked;
      
      if (newLikedState) {
        await communityService.likePost(postId, currentUser.id);
      } else {
        await communityService.unlikePost(postId, currentUser.id);
      }
      
      setIsLiked(newLikedState);
      setPost(prev => prev ? {
        ...prev,
        likes: prev.likes + (newLikedState ? 1 : -1),
        userLiked: newLikedState
      } : null);
    } catch (error) {
      console.error('Error toggling like:', error);
      Alert.alert('Error', 'Failed to update like status');
    }
  };

  const handleSave = async () => {
    if (!post || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newSavedState = !isSaved;
      
      if (newSavedState) {
        await communityService.savePost(postId, currentUser.id);
      } else {
        await communityService.unsavePost(postId, currentUser.id);
      }
      
      setIsSaved(newSavedState);
    } catch (error) {
      console.error('Error toggling save:', error);
      Alert.alert('Error', 'Failed to update save status');
    }
  };

  const handleShare = async () => {
    if (!post || !currentUser) return;
    
    try {
      const shareService = ShareService.getInstance();
      const shareContent = {
        title: 'Check out this post',
        message: post.title,
        type: 'post' as const,
        itemId: post.id,
        itemTitle: post.title,
        itemDescription: post.content,
        itemImage: post.images?.[0]
      };

      await shareService.shareWithOptions(shareContent);
    } catch (error) {
      console.error('Error sharing post:', error);
      Alert.alert('Error', 'Failed to share post');
    }
  };

  const handleReport = async () => {
    if (!post || !currentUser) return;
    
    try {
      const reportService = ReportService.getInstance();
      const success = await reportService.showReportDialog(
        post.id,
        'post',
        post.title,
        currentUser.id,
        currentUser.name || 'Anonymous'
      );
      
      if (success) {
        // Report submitted successfully
        console.log('Post reported successfully');
      }
    } catch (error) {
      console.error('Error reporting post:', error);
      Alert.alert('Error', 'Failed to report post');
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !currentUser || !post) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const comment: FeedComment = {
        id: `comment_${Date.now()}`,
        postId: post.id,
        userId: currentUser.id,
        userName: currentUser.name,
        userProfilePicture: currentUser.profilePicture,
        content: newComment.trim(),
        likes: 0,
        userLiked: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await communityService.addComment(comment);
      setComments(prev => [comment, ...prev]);
      setNewComment('');
      
      // Update post comment count
      setPost(prev => prev ? {
        ...prev,
        comments: prev.comments + 1
      } : null);
    } catch (error) {
      console.error('Error adding comment:', error);
      Alert.alert('Error', 'Failed to add comment');
    }
  };

  // Handle comment actions menu
  const handleCommentActions = (comment: FeedComment) => {
    if (currentUser?.id === comment.userId) {
      // Owner actions
      Alert.alert(
        'Comment Actions',
        'What would you like to do?',
        [
          {
            text: 'Edit',
            onPress: () => handleEditComment(comment)
          },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => handleDeleteComment(comment.id)
          },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    } else {
      // Viewer actions
      Alert.alert(
        'Comment Actions',
        'What would you like to do?',
        [
          {
            text: 'Report',
            style: 'destructive',
            onPress: () => handleReportComment(comment)
          },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    }
  };

  // Handle like comment
  const handleLikeComment = async (commentId: string) => {
    if (!currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const comment = comments.find(c => c.id === commentId);
      if (!comment) return;
      
      const newLikedState = !comment.userLiked;
      
      if (newLikedState) {
        await communityService.likeComment(commentId, currentUser.id);
      } else {
        await communityService.unlikeComment(commentId, currentUser.id);
      }
      
      // Update comment in state
      setComments(prev => prev.map(c => 
        c.id === commentId 
          ? { 
              ...c, 
              likes: c.likes + (newLikedState ? 1 : -1),
              userLiked: newLikedState 
            }
          : c
      ));
    } catch (error) {
      console.error('Error toggling comment like:', error);
      Alert.alert('Error', 'Failed to update like status');
    }
  };

  // Handle edit comment
  const handleEditComment = (comment: FeedComment) => {
    Alert.prompt(
      'Edit Comment',
      'Enter your updated comment:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: async (newContent) => {
            if (!newContent?.trim()) return;
            
            try {
              const communityService = UnifiedCommunityService.getInstance();
              await communityService.updateComment(comment.id, { content: newContent.trim() });
              
              // Update comment in state
              setComments(prev => prev.map(c => 
                c.id === comment.id 
                  ? { ...c, content: newContent.trim(), updatedAt: new Date() }
                  : c
              ));
            } catch (error) {
              console.error('Error updating comment:', error);
              Alert.alert('Error', 'Failed to update comment');
            }
          }
        }
      ],
      'plain-text',
      comment.content
    );
  };

  // Handle delete comment
  const handleDeleteComment = (commentId: string) => {
    Alert.alert(
      'Delete Comment',
      'Are you sure you want to delete this comment? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const communityService = UnifiedCommunityService.getInstance();
              await communityService.deleteComment(commentId);
              
              // Remove comment from state
              setComments(prev => prev.filter(c => c.id !== commentId));
              
              // Update post comment count
              setPost(prev => prev ? {
                ...prev,
                comments: prev.comments - 1
              } : null);
            } catch (error) {
              console.error('Error deleting comment:', error);
              Alert.alert('Error', 'Failed to delete comment');
            }
          }
        }
      ]
    );
  };

  // Handle reply to comment
  const handleReplyToComment = (comment: FeedComment) => {
    setNewComment(`@${comment.userName} `);
    // Focus on comment input (would need ref for this)
  };

  // Handle report comment
  const handleReportComment = async (comment: FeedComment) => {
    try {
      const reportService = ReportService.getInstance();
      await reportService.showReportDialog(
        comment.id,
        'comment',
        `Comment by ${comment.userName}`,
        currentUser?.id || '',
        currentUser?.name || 'Anonymous'
      );
    } catch (error) {
      console.error('Error reporting comment:', error);
    }
  };

  const renderImageGallery = () => {
    if (!post?.images || post.images.length === 0) return null;
    
    return (
      <View style={{ marginVertical: 16 }}>
        <FlatList
          data={post.images}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item, index) => `image_${index}`}
          renderItem={({ item: imageUrl }) => {
            // Use optimized image loading
            const [optimizedImage, setOptimizedImage] = useState<string | null>(null);
            
            useEffect(() => {
              const loadOptimizedImage = async () => {
                try {
                  const imageService = ImageOptimizationService.getInstance();
                  const optimized = await imageService.getOptimizedImage(imageUrl, width * 0.8, 200);
                  setOptimizedImage(optimized.optimizedUrl);
                } catch (error) {
                  console.error('Error loading optimized image:', error);
                  setOptimizedImage(imageUrl); // Fallback to original
                }
              };
              
              loadOptimizedImage();
            }, [imageUrl]);
            
            return (
              <Image
                source={{ uri: optimizedImage || imageUrl }}
                style={{
                  width: width * 0.8,
                  height: 200,
                  borderRadius: 12,
                  marginRight: 12,
                }}
                resizeMode="cover"
                onError={() => setOptimizedImage(imageUrl)} // Fallback on error
              />
            );
          }}
        />
      </View>
    );
  };

  const renderComments = () => {
    if (comments.length === 0) {
      return (
        <View style={{ padding: 20, alignItems: 'center' }}>
          <Ionicons name="chatbubble-outline" size={48} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, marginTop: 8 }}>
            No comments yet. Be the first to comment!
          </Text>
        </View>
      );
    }

    return (
      <View style={{ marginTop: 16 }}>
        <Text style={{
          fontSize: 18,
          fontWeight: '600',
          color: colors.textPrimary,
          marginBottom: 12,
        }}>
          Comments ({comments.length})
        </Text>
        
        {comments.map((comment, index) => (
          <Animated.View
            key={comment.id}
            entering={FadeInUp.delay(index * 100)}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 12,
              padding: 16,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            {/* Comment Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Image
                source={{ uri: comment.userProfilePicture || 'https://via.placeholder.com/40' }}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  marginRight: 12,
                }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textPrimary,
                }}>
                  {comment.userName}
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                }}>
                  {formatCommentDate(comment.createdAt)}
                </Text>
              </View>
              
              {/* Comment Actions Menu */}
              <Pressable
                onPress={() => handleCommentActions(comment)}
                style={{ padding: 4 }}
              >
                <Ionicons name="ellipsis-horizontal" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>
            
            {/* Comment Content */}
            <Text style={{
              fontSize: 14,
              color: colors.textPrimary,
              lineHeight: 20,
              marginBottom: 8,
            }}>
              {comment.content}
            </Text>

            {/* Comment Actions */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: colors.border + '30',
            }}>
              <Pressable
                onPress={() => handleLikeComment(comment.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  padding: 4,
                }}
              >
                <Ionicons 
                  name={comment.userLiked ? "heart" : "heart-outline"} 
                  size={16} 
                  color={comment.userLiked ? colors.error : colors.textSecondary} 
                />
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  fontWeight: '500',
                }}>
                  {comment.likes > 0 ? comment.likes : ''}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleReplyToComment(comment)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  padding: 4,
                }}
              >
                <Ionicons name="chatbubble-outline" size={14} color={colors.textSecondary} />
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  fontWeight: '500',
                }}>
                  Reply
                </Text>
              </Pressable>

              {/* Show edit/delete for comment owner */}
              {currentUser?.id === comment.userId && (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable
                    onPress={() => handleEditComment(comment)}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="create-outline" size={14} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleDeleteComment(comment.id)}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="trash-outline" size={14} color={colors.error} />
                  </Pressable>
                </View>
              )}
            </View>
          </Animated.View>
        ))}
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Text style={{ color: colors.textPrimary }}>Loading post...</Text>
      </View>
    );
  }

  if (!post) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Ionicons name="document-outline" size={64} color={colors.textSecondary} />
        <Text style={{
          fontSize: 18,
          color: colors.textSecondary,
          marginTop: 16,
        }}>
          Post not found
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="Post Details"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />

      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Post Content */}
        <BoldCard color={colors.surface} style={{ margin: 16, marginBottom: 0 }}>
          {/* Author Info */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Image
              source={{ uri: post.userProfilePicture || 'https://via.placeholder.com/50' }}
              style={{
                width: 50,
                height: 50,
                borderRadius: 25,
                marginRight: 12,
              }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: colors.textPrimary,
              }}>
                {post.userName}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
              }}>
                {formatPostDate(post.createdAt)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Ionicons name="star" size={12} color={getPresetColor('warning', isDark)} />
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginLeft: 4,
                }}>
                  {(post.userReliabilityScore || 0).toFixed(1)} reliability
                </Text>
              </View>
            </View>
          </View>

          {/* Post Title */}
          <Text style={{
            fontSize: 20,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 12,
          }}>
            {post.title}
          </Text>

          {/* Post Content */}
          <Text style={{
            fontSize: 16,
            color: colors.textPrimary,
            lineHeight: 24,
            marginBottom: 16,
          }}>
            {post.content}
          </Text>

          {/* Images */}
          {renderImageGallery()}

          {/* Location */}
          {post.location && (
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
              <Text style={{
                fontSize: 14,
                color: colors.textSecondary,
                marginLeft: 6,
              }}>
                {post.location.city}, {post.location.country}
              </Text>
            </View>
          )}

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
              {post.tags.map((tag, index) => (
                <View
                  key={index}
                  style={{
                    backgroundColor: colors.primary + '20',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 12,
                    marginRight: 8,
                    marginBottom: 4,
                  }}
                >
                  <Text style={{
                    fontSize: 12,
                    color: colors.primary,
                    fontWeight: '500',
                  }}>
                    #{tag}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Engagement Stats */}
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 16,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              {post.views} views
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              {post.shares} shares
            </Text>
          </View>
        </BoldCard>

        {/* Action Buttons with Better Visual Design */}
        <View style={{
          flexDirection: 'row',
          paddingHorizontal: 16,
          paddingVertical: 12,
          gap: 8,
        }}>
          {/* Like Button */}
          <Pressable
            onPress={handleLike}
            style={{
              flex: 1,
              backgroundColor: isLiked ? colors.error + '20' : colors.surface,
              borderWidth: 1,
              borderColor: isLiked ? colors.error : colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name={isLiked ? 'heart' : 'heart-outline'} 
              size={20} 
              color={isLiked ? colors.error : colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: isLiked ? colors.error : colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              {isLiked ? 'Liked' : 'Like'}
            </Text>
          </Pressable>

          {/* Save Button */}
          <Pressable
            onPress={handleSave}
            style={{
              flex: 1,
              backgroundColor: isSaved ? colors.success + '20' : colors.surface,
              borderWidth: 1,
              borderColor: isSaved ? colors.success : colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name={isSaved ? 'bookmark' : 'bookmark-outline'} 
              size={20} 
              color={isSaved ? colors.success : colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: isSaved ? colors.success : colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              {isSaved ? 'Saved' : 'Save'}
            </Text>
          </Pressable>

          {/* Share Button */}
          <Pressable
            onPress={handleShare}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name="share-outline" 
              size={20} 
              color={colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              Share
            </Text>
          </Pressable>

          {/* Report Button */}
          <Pressable
            onPress={handleReport}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name="flag-outline" 
              size={20} 
              color={colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              Report
            </Text>
          </Pressable>
        </View>

        {/* Comments Section */}
        <View style={{ paddingHorizontal: 16, paddingBottom: 20 }}>
          {renderComments()}
        </View>
      </ScrollView>

      {/* Comment Input */}
      <View style={{
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingBottom: Math.max(insets.bottom, 12),
      }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.background,
          borderRadius: 20,
          paddingHorizontal: 16,
          paddingVertical: 8,
        }}>
          <TextInput
            value={newComment}
            onChangeText={setNewComment}
            placeholder="Add a comment..."
            placeholderTextColor={colors.textSecondary}
            style={{
              flex: 1,
              fontSize: 14,
              color: colors.textPrimary,
              maxHeight: 100,
            }}
            multiline
          />
          <TouchableOpacity
            onPress={handleAddComment}
            disabled={!newComment.trim()}
            style={{
              backgroundColor: newComment.trim() ? colors.primary : colors.border,
              borderRadius: 16,
              paddingHorizontal: 12,
              paddingVertical: 6,
              marginLeft: 8,
            }}
          >
            <Ionicons
              name="send"
              size={16}
              color={newComment.trim() ? 'white' : colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
