/**
 * Modern Step 3: Audience Targeting
 * 
 * Smart audience selection and privacy controls
 * - Visual audience selector with friend groups
 * - Privacy slider with clear visual indicators
 * - Schedule posting with calendar integration
 * - Audience insights and recommendations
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
  Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ModernWizardState } from '../ModernCreationWizard';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const AUDIENCE_GROUPS = [
  {
    id: 'everyone',
    name: 'Everyone',
    description: 'Visible to the entire community',
    icon: 'globe',
    color: '#4CAF50',
    memberCount: '1000+'
  },
  {
    id: 'friends',
    name: 'Friends',
    description: 'Only your friends can see this',
    icon: 'people',
    color: '#2196F3',
    memberCount: '50'
  },
  {
    id: 'study_group',
    name: 'Study Group',
    description: 'Your study group members',
    icon: 'school',
    color: '#FF9800',
    memberCount: '12'
  },
  {
    id: 'roommates',
    name: 'Roommates',
    description: 'Your current and past roommates',
    icon: 'home',
    color: '#9C27B0',
    memberCount: '8'
  },
  {
    id: 'close_friends',
    name: 'Close Friends',
    description: 'Your closest circle',
    icon: 'heart',
    color: '#E91E63',
    memberCount: '5'
  }
];

const PRIVACY_OPTIONS = [
  {
    id: 'public',
    name: 'Public',
    description: 'Anyone can see and interact with your content',
    icon: 'globe',
    color: '#4CAF50'
  },
  {
    id: 'friends_only',
    name: 'Friends Only',
    description: 'Only your friends can see and interact',
    icon: 'people',
    color: '#2196F3'
  },
  {
    id: 'private',
    name: 'Private',
    description: 'Only you can see this content',
    icon: 'lock-closed',
    color: '#FF9800'
  }
];

const SCHEDULE_OPTIONS = [
  { id: 'now', name: 'Post Now', icon: 'flash', description: 'Share immediately' },
  { id: '1hour', name: 'In 1 Hour', icon: 'time', description: 'Schedule for later' },
  { id: 'tomorrow', name: 'Tomorrow', icon: 'calendar', description: 'Post tomorrow morning' },
  { id: 'custom', name: 'Custom Time', icon: 'settings', description: 'Choose specific time' }
];

interface ModernStep3Props {
  state: ModernWizardState;
  onUpdateField: (field: keyof ModernWizardState, value: any) => void;
  onNext: () => void;
  onPrev: () => void;
  isCreating: boolean;
}

export const ModernStep3_AudienceTargeting: React.FC<ModernStep3Props> = ({
  state,
  onUpdateField,
  onNext,
  onPrev,
  isCreating,
}) => {
  const [selectedAudience, setSelectedAudience] = useState<string>('everyone');
  const [selectedPrivacy, setSelectedPrivacy] = useState<string>('public');
  const [selectedSchedule, setSelectedSchedule] = useState<string>('now');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const shareToStoriesEnabled = state.shareToStories !== false;
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const audienceAnim = useRef(new Animated.Value(0)).current;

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
      Animated.timing(audienceAnim, {
        toValue: 1,
        duration: 800,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const storyShareAccent = (() => {
    switch (state.contentType) {
      case 'post':
        return '#10B981';
      case 'event':
        return '#06B6D4';
      case 'marketplace':
        return '#F59E0B';
      case 'room':
        return '#8B5CF6';
      case 'roommate':
        return '#EC4899';
      default:
        return '#6366F1';
    }
  })();

  const storyShareLabel = (() => {
    switch (state.contentType) {
      case 'post':
        return 'Feature this story card in the community stories strip.';
      case 'event':
        return 'Highlight this event in stories to drive RSVPs.';
      case 'marketplace':
        return 'Spotlight this listing for 24 hours in community stories.';
      case 'room':
        return 'Show this room in stories for faster reach.';
      case 'roommate':
        return 'Share this roommate request in stories to find a match sooner.';
      default:
        return 'Boost visibility by sharing this update in community stories.';
    }
  })();

  const handleAudienceSelect = (audienceId: string) => {
    setSelectedAudience(audienceId);
    onUpdateField('targetAudience', [audienceId]);
  };

  const handlePrivacySelect = (privacyId: string) => {
    setSelectedPrivacy(privacyId);
    onUpdateField('privacy', privacyId);
  };

  const handleScheduleSelect = (scheduleId: string) => {
    setSelectedSchedule(scheduleId);
    onUpdateField('schedule', scheduleId);
  };

  const handleNext = () => {
    onNext();
  };

  const renderAudienceSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Who should see this?</Text>
      <Text style={styles.sectionSubtitle}>Choose your target audience</Text>
      
      <View style={styles.audienceGrid}>
        {AUDIENCE_GROUPS.map((group, index) => (
          <Animated.View
            key={group.id}
            style={[
              styles.audienceCard,
              {
                opacity: audienceAnim,
                transform: [
                  {
                    translateY: audienceAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0],
                    }),
                  },
                ],
              },
            ]}
          >
              <TouchableOpacity
              style={[
                styles.audienceButton,
                {
                  borderColor: selectedAudience === group.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: selectedAudience === group.id ? 2 : 1,
                },
              ]}
              onPress={() => handleAudienceSelect(group.id)}
            >
              <LinearGradient
                colors={[group.color, group.color]}
                style={styles.audienceGradient}
              >
                <View style={styles.audienceContent}>
                  <Ionicons name={group.icon as any} size={24} color="white" />
                  <Text style={styles.audienceName}>{group.name}</Text>
                  <Text style={styles.audienceDescription}>{group.description}</Text>
                  <Text style={styles.audienceCount}>{group.memberCount} members</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>
    </View>
  );

  const renderPrivacySection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Privacy Settings</Text>
      <Text style={styles.sectionSubtitle}>Control who can interact with your content</Text>
      
      <View style={styles.privacyOptions}>
        {PRIVACY_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.id}
            style={[
              styles.privacyOption,
              {
                borderColor: selectedPrivacy === option.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                borderWidth: selectedPrivacy === option.id ? 2 : 1,
              },
            ]}
            onPress={() => handlePrivacySelect(option.id)}
          >
            <View style={styles.privacyContent}>
              <View style={styles.privacyHeader}>
                <Ionicons name={option.icon as any} size={20} color="white" />
                <Text style={styles.privacyName}>{option.name}</Text>
              </View>
              <Text style={styles.privacyDescription}>{option.description}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderScheduleSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>When to share?</Text>
      <Text style={styles.sectionSubtitle}>Choose the best time to reach your audience</Text>
      
      <View style={styles.scheduleGrid}>
        {SCHEDULE_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.id}
            style={[
              styles.scheduleCard,
              {
                borderColor: selectedSchedule === option.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                borderWidth: selectedSchedule === option.id ? 2 : 1,
              },
            ]}
            onPress={() => handleScheduleSelect(option.id)}
          >
            <View style={styles.scheduleContent}>
              <Ionicons name={option.icon as any} size={20} color="white" />
              <Text style={styles.scheduleName}>{option.name}</Text>
              <Text style={styles.scheduleDescription}>{option.description}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStoryShareSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Story spotlight</Text>
      <Text style={styles.sectionSubtitle}>Decide if this should appear in community stories</Text>

      <LinearGradient
        colors={[storyShareAccent + '22', storyShareAccent + '05']}
        style={styles.storyShareCard}
      >
        <View style={styles.storyShareText}>
          <Text style={styles.storyShareTitle}>Add to stories</Text>
          <Text style={styles.storyShareDescription}>{storyShareLabel}</Text>
        </View>
        <Switch
          value={shareToStoriesEnabled}
          onValueChange={(value) => onUpdateField('shareToStories', value)}
          trackColor={{ false: 'rgba(255, 255, 255, 0.25)', true: storyShareAccent + '88' }}
          thumbColor={shareToStoriesEnabled ? '#FFFFFF' : '#F1F5F9'}
        />
      </LinearGradient>
    </View>
  );

  const renderAdvancedSection = () => (
    <View style={styles.section}>
      <TouchableOpacity
        style={styles.advancedToggle}
        onPress={() => setShowAdvanced(!showAdvanced)}
      >
        <Text style={styles.advancedTitle}>Advanced Options</Text>
        <Ionicons 
          name={showAdvanced ? 'chevron-up' : 'chevron-down'} 
          size={20} 
          color="white" 
        />
      </TouchableOpacity>
      
      {showAdvanced && (
        <Animated.View style={styles.advancedContent}>
          <View style={styles.advancedOption}>
            <Text style={styles.advancedOptionLabel}>Allow Comments</Text>
            <Switch
              value={true}
              onValueChange={(value) => onUpdateField('allowComments', value)}
              trackColor={{ false: 'rgba(255, 255, 255, 0.3)', true: 'rgba(255, 255, 255, 0.5)' }}
              thumbColor="white"
            />
          </View>
          
          <View style={styles.advancedOption}>
            <Text style={styles.advancedOptionLabel}>Allow Sharing</Text>
            <Switch
              value={true}
              onValueChange={(value) => onUpdateField('allowSharing', value)}
              trackColor={{ false: 'rgba(255, 255, 255, 0.3)', true: 'rgba(255, 255, 255, 0.5)' }}
              thumbColor="white"
            />
          </View>
          
          <View style={styles.advancedOption}>
            <Text style={styles.advancedOptionLabel}>Show in Feed</Text>
            <Switch
              value={true}
              onValueChange={(value) => onUpdateField('showInFeed', value)}
              trackColor={{ false: 'rgba(255, 255, 255, 0.3)', true: 'rgba(255, 255, 255, 0.5)' }}
              thumbColor="white"
            />
          </View>
        </Animated.View>
      )}
    </View>
  );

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
        <Text style={styles.title}>Reach the right people</Text>
        <Text style={styles.subtitle}>
          Choose your audience and control who can see your content
        </Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.content,
          {
            opacity: audienceAnim,
          },
        ]}
      >
        {renderAudienceSection()}
        {renderPrivacySection()}
        {renderScheduleSection()}
        {renderStoryShareSection()}
        {renderAdvancedSection()}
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
          style={styles.nextButton}
          onPress={handleNext}
        >
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            style={styles.nextButtonGradient}
          >
            <Text style={styles.nextButtonText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color="white" />
          </LinearGradient>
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
  audienceGrid: {
    gap: 16,
  },
  audienceCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  audienceButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  audienceGradient: {
    padding: 20,
  },
  audienceContent: {
    alignItems: 'center',
  },
  audienceName: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginTop: 12,
    marginBottom: 8,
  },
  audienceDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 8,
  },
  audienceCount: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  privacyOptions: {
    gap: 12,
  },
  privacyOption: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  privacyContent: {
    flex: 1,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  privacyName: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginLeft: 12,
  },
  privacyDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  scheduleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  scheduleCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    flex: 1,
    minWidth: '45%',
    borderWidth: 1,
  },
  scheduleContent: {
    alignItems: 'center',
  },
  scheduleName: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    marginTop: 8,
    marginBottom: 4,
    textAlign: 'center',
  },
  scheduleDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  advancedToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
  },
  advancedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  advancedContent: {
    marginTop: 16,
    gap: 16,
  },
  advancedOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
  },
  advancedOptionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: 'white',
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
  nextButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginRight: 8,
  },
  storyShareCard: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  storyShareText: {
    flex: 1,
    marginRight: 16,
    gap: 6,
  },
  storyShareTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  storyShareDescription: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 18,
  },
});

export default ModernStep3_AudienceTargeting;
