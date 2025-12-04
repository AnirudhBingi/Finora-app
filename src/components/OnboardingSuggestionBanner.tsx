import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  FadeInDown, 
  FadeOutUp, 
  SlideInRight,
  SlideOutRight 
} from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { OnboardingSuggestion } from '../hooks/useOnboardingSuggestions';
import { useOnboarding } from '../hooks/useOnboarding';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dismissSuggestion as dismissOnboardingSuggestion } from '../utils/onboardingState';

interface OnboardingSuggestionBannerProps {
  suggestion: OnboardingSuggestion;
  onAction: (screen?: string) => void;
  onDismiss?: (suggestionId: string) => void;
}

export default function OnboardingSuggestionBanner({
  suggestion,
  onAction,
  onDismiss,
}: OnboardingSuggestionBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const { colors } = useTheme();

  const handleDismiss = async () => {
    if (!suggestion.dismissable) return;

    setDismissed(true);
    
    // Save dismissal to Firestore via onboardingStateService
    try {
      const { useProfileStore } = await import('../state/stores/useProfileStore');
      const { currentUser } = useProfileStore.getState();
      
      if (currentUser?.id) {
        await dismissOnboardingSuggestion(currentUser.id, suggestion.id);
      }
    } catch (error) {
      console.warn('Failed to save dismissal state:', error);
      // Fallback to AsyncStorage if Firestore fails
      try {
        const dismissedKey = `suggestion_dismissed_${suggestion.id}`;
        await AsyncStorage.setItem(dismissedKey, Date.now().toString());
      } catch (storageError) {
        console.warn('Failed to save dismissal to AsyncStorage:', storageError);
      }
    }

    if (onDismiss) {
      onDismiss(suggestion.id);
    }
  };

  const handleAction = () => {
    onAction(suggestion.screen);
  };

  if (dismissed) return null;

  const getPriorityStyle = () => {
    switch (suggestion.priority) {
      case 'critical':
        return {
          borderColor: '#EF4444',
          borderWidth: 2,
        };
      case 'high':
        return {
          borderColor: '#F59E0B',
          borderWidth: 1,
        };
      default:
        return {
          borderColor: colors.border,
          borderWidth: 1,
        };
    }
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(500).delay(300)}
      exiting={FadeOutUp.duration(300)}
      style={styles.container}
    >
      <LinearGradient
        colors={suggestion.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.banner, getPriorityStyle()]}
      >
        {/* Single Line Layout - Icon, Content, Action */}
        <View style={styles.singleLineContainer}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <Ionicons name={suggestion.icon as any} size={16} color="white" />
          </View>

          {/* Content */}
          <View style={styles.contentContainer}>
            <Text style={styles.title}>{suggestion.title}</Text>
            {suggestion.priority === 'critical' && (
              <View style={styles.criticalBadge}>
                <Text style={styles.criticalText}>Required</Text>
              </View>
            )}
          </View>

          {/* Action */}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleAction}
          >
            <Text style={styles.actionText}>{suggestion.action}</Text>
            <Ionicons name="arrow-forward" size={12} color="white" />
          </TouchableOpacity>

          {/* Dismiss */}
          {suggestion.dismissable && (
            <Pressable style={styles.dismissButton} onPress={handleDismiss}>
              <Ionicons name="close" size={14} color="rgba(255,255,255,0.8)" />
            </Pressable>
          )}
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  banner: {
    borderRadius: 8,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  singleLineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contentContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    marginRight: 8,
  },
  criticalBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  criticalText: {
    fontSize: 9,
    fontWeight: '600',
    color: 'white',
    textTransform: 'uppercase',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginRight: 8,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'white',
    marginRight: 4,
  },
  dismissButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

