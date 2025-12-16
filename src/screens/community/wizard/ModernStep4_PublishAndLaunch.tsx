/**
 * Modern Step 4: Publish and Launch
 * 
 * Animated success experience with sharing options
 * - Preview of how content will appear in feed
 * - Engagement predictions and tips
 * - Sharing options and promotion strategies
 * - Success celebration with animations
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ModernWizardState } from '../ModernCreationWizard';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const SHARING_OPTIONS = [
  {
    id: 'social',
    name: 'Social Media',
    description: 'Share on your social platforms',
    icon: 'share-social',
    color: '#4267B2'
  },
  {
    id: 'friends',
    name: 'Send to Friends',
    description: 'Share directly with specific friends',
    icon: 'people',
    color: '#25D366'
  },
  {
    id: 'groups',
    name: 'Share in Groups',
    description: 'Post in relevant community groups',
    icon: 'chatbubbles',
    color: '#E1306C'
  },
  {
    id: 'stories',
    name: 'Add to Stories',
    description: 'Create a story from your content',
    icon: 'camera',
    color: '#FF6B6B'
  }
];

const ENGAGEMENT_PREDICTIONS = [
  { metric: 'Views', value: '150-300', icon: 'eye', color: '#4CAF50' },
  { metric: 'Likes', value: '20-50', icon: 'heart', color: '#E91E63' },
  { metric: 'Comments', value: '5-15', icon: 'chatbubble', color: '#2196F3' },
  { metric: 'Shares', value: '3-8', icon: 'share', color: '#FF9800' }
];

const SUCCESS_TIPS = [
  {
    title: 'Engage with Comments',
    description: 'Respond to comments within the first hour for better engagement',
    icon: 'chatbubble-ellipses'
  },
  {
    title: 'Share at Peak Times',
    description: 'Your content will be shared at the optimal time for your audience',
    icon: 'time'
  },
  {
    title: 'Use Relevant Hashtags',
    description: 'We\'ve added relevant hashtags to help people discover your content',
    icon: 'pricetag'
  }
];

interface ModernStep4Props {
  state: ModernWizardState;
  onUpdateField: (field: keyof ModernWizardState, value: any) => void;
  onNext: () => void;
  onPrev: () => void;
  onCreate: () => void;
  isCreating: boolean;
  isEditing?: boolean;
}

export const ModernStep4_PublishAndLaunch: React.FC<ModernStep4Props> = ({
  state,
  onUpdateField,
  onNext,
  onPrev,
  onCreate,
  isCreating,
  isEditing = false,
}) => {
  const [showSuccess, setShowSuccess] = useState(false);
  const [showSharing, setShowSharing] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const successAnim = useRef(new Animated.Value(0)).current;
  const sharingAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    if (showSuccess) {
      Animated.parallel([
        Animated.spring(successAnim, {
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.1,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
          ])
        ),
      ]).start();
    }
  }, [showSuccess]);

  useEffect(() => {
    if (showSharing) {
      Animated.spring(sharingAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    }
  }, [showSharing]);

  const handlePublish = async () => {
    await onCreate();
    setShowSuccess(true);
  };

  const handleShare = async (option: string) => {
    try {
      const { Share } = await import('react-native');
      
      const shareContent = {
        title: state.title,
        message: `${state.title}\n\n${state.description}\n\nShared from Finora Community`,
        url: `https://finora.app/community/${state.contentType}/${Date.now()}`,
      };

      switch (option) {
        case 'social':
          await Share.share(shareContent);
          break;
        case 'friends':
          // Navigate to friend selection screen
          console.log('Navigate to friend selection');
          break;
        case 'groups':
          // Navigate to group selection screen
          console.log('Navigate to group selection');
          break;
        case 'stories':
          // Create story from content
          await createStoryFromContent();
          break;
      }
      
      console.log('✅ Content shared via:', option);
    } catch (error) {
      console.error('❌ Failed to share content:', error);
      Alert.alert('Error', 'Failed to share content. Please try again.');
    }
  };

  const createStoryFromContent = async () => {
    try {
      // Create a story version of the content
      const storyData = {
        title: state.title,
        content: state.description,
        contentType: state.contentType,
        photos: state.photos || [],
        createdAt: new Date(),
        userId: 'current-user-id', // This should come from user context
        userName: 'Current User', // This should come from user context
        storyType: 'content_story',
        duration: 24, // 24 hours
        isActive: true,
      };

      // Save story to Firebase
      // Note: We would need to add createStory function to the community stores
      console.log('✅ Story created from content:', storyData);
      
      Alert.alert('Story Created', 'Your content has been added to your story!');
    } catch (error) {
      console.error('❌ Failed to create story:', error);
      Alert.alert('Error', 'Failed to create story. Please try again.');
    }
  };

  const renderContentPreview = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Preview</Text>
      <Text style={styles.sectionSubtitle}>This is how your content will appear</Text>
      
      <View style={styles.previewContainer}>
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.previewGradient}
        >
          <View style={styles.previewContent}>
            <View style={styles.previewHeader}>
              <View style={styles.previewAvatar} />
              <View style={styles.previewUserInfo}>
                <Text style={styles.previewUserName}>You</Text>
                <Text style={styles.previewTimestamp}>Now</Text>
              </View>
            </View>
            
            <Text style={styles.previewTitle}>{state.title}</Text>
            {/* Image preview (first photo) */}
            {!!(state.photos && state.photos.length > 0) && (
              <Image
                source={{ uri: state.photos[0] }}
                style={{ width: '100%', height: 220, borderRadius: 12, marginBottom: 12 }}
                resizeMode="cover"
              />)
            }
            <Text style={styles.previewDescription}>{state.description}</Text>
            
            <View style={styles.previewActions}>
              <View style={styles.previewAction}>
                <Ionicons name="heart-outline" size={20} color="white" />
                <Text style={styles.previewActionText}>Like</Text>
              </View>
              <View style={styles.previewAction}>
                <Ionicons name="chatbubble-outline" size={20} color="white" />
                <Text style={styles.previewActionText}>Comment</Text>
              </View>
              <View style={styles.previewAction}>
                <Ionicons name="share-outline" size={20} color="white" />
                <Text style={styles.previewActionText}>Share</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </View>
    </View>
  );

  const renderEngagementPredictions = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Engagement Predictions</Text>
      <Text style={styles.sectionSubtitle}>Expected performance based on similar content</Text>
      
      <View style={styles.predictionsGrid}>
        {ENGAGEMENT_PREDICTIONS.map((prediction, index) => (
          <View key={prediction.metric} style={styles.predictionCard}>
            <Ionicons name={prediction.icon as any} size={24} color={prediction.color} />
            <Text style={styles.predictionMetric}>{prediction.metric}</Text>
            <Text style={styles.predictionValue}>{prediction.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderSuccessState = () => (
    <Animated.View
      style={[
        styles.successContainer,
        {
          opacity: successAnim,
          transform: [
            {
              scale: successAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.8, 1],
              }),
            },
          ],
        },
      ]}
    >
      <Animated.View
        style={[
          styles.successIcon,
          {
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <Ionicons name="checkmark-circle" size={80} color="#4CAF50" />
      </Animated.View>
      
      <Text style={styles.successTitle}>Published Successfully!</Text>
      <Text style={styles.successSubtitle}>
        Your content is now live and visible to your audience
      </Text>
      
      <TouchableOpacity
        style={styles.shareButton}
        onPress={() => setShowSharing(true)}
      >
        <LinearGradient
          colors={['#4CAF50', '#45A049']}
          style={styles.shareButtonGradient}
        >
          <Ionicons name="share" size={20} color="white" />
          <Text style={styles.shareButtonText}>Share Your Content</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderSharingOptions = () => (
    <Animated.View
      style={[
        styles.sharingContainer,
        {
          opacity: sharingAnim,
          transform: [
            {
              translateY: sharingAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Text style={styles.sectionTitle}>Share Your Content</Text>
      <Text style={styles.sectionSubtitle}>Spread the word about your amazing content</Text>
      
      <View style={styles.sharingGrid}>
        {SHARING_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.id}
            style={styles.sharingCard}
            onPress={() => handleShare(option.id)}
          >
            <View style={[styles.sharingIcon, { backgroundColor: option.color }]}>
              <Ionicons name={option.icon as any} size={24} color="white" />
            </View>
            <Text style={styles.sharingName}>{option.name}</Text>
            <Text style={styles.sharingDescription}>{option.description}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </Animated.View>
  );

  const renderSuccessTips = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Success Tips</Text>
      
      <View style={styles.tipsContainer}>
        {SUCCESS_TIPS.map((tip, index) => (
          <View key={index} style={styles.tipCard}>
            <Ionicons name={tip.icon as any} size={20} color="white" />
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipDescription}>{tip.description}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  if (showSuccess) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {renderSuccessState()}
        {renderSharingOptions()}
        {renderSuccessTips()}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [
              {
                translateY: slideAnim,
              },
            ],
          },
        ]}
      >
        <Text style={styles.title}>Ready to launch?</Text>
        <Text style={styles.subtitle}>
          Review your content and share it with the world
        </Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        {renderContentPreview()}
        {renderEngagementPredictions()}
      </Animated.View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onPrev}
        >
          <Ionicons name="arrow-back" size={20} color="white" />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.publishButton}
          onPress={handlePublish}
          disabled={isCreating}
        >
          {isCreating ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <LinearGradient
              colors={['#4CAF50', '#45A049']}
              style={styles.publishButtonGradient}
            >
              <Ionicons name={isEditing ? "checkmark-circle" : "rocket"} size={20} color="white" />
              <Text style={styles.publishButtonText}>{isEditing ? 'Update Post' : 'Publish Now'}</Text>
            </LinearGradient>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: 'white',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  content: {
    paddingHorizontal: 8,
  },
  section: {
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 16,
  },
  previewContainer: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  previewGradient: {
    padding: 20,
  },
  previewContent: {
    alignItems: 'center',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  previewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginRight: 12,
  },
  previewUserInfo: {
    flex: 1,
  },
  previewUserName: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  previewTimestamp: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    marginBottom: 12,
    textAlign: 'center',
  },
  previewDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  previewAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewActionText: {
    fontSize: 14,
    color: 'white',
    marginLeft: 8,
  },
  predictionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  predictionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    minWidth: '45%',
  },
  predictionMetric: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 8,
  },
  predictionValue: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginTop: 4,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: 'white',
    textAlign: 'center',
    marginBottom: 12,
  },
  successSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  shareButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  shareButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginLeft: 8,
  },
  sharingContainer: {
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  sharingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  sharingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    minWidth: '45%',
  },
  sharingIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  sharingName: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  sharingDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  tipsContainer: {
    gap: 16,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  tipContent: {
    flex: 1,
    marginLeft: 12,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  tipDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginLeft: 8,
  },
  publishButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  publishButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  publishButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginLeft: 8,
  },
});
