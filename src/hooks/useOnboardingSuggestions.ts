/**
 * @fileoverview Onboarding Suggestions Hook
 * 
 * React hook for managing onboarding suggestions with real-time updates.
 * Provides suggestions based on user state and syncs with checklist and achievements.
 * 
 * @module useOnboardingSuggestions
 */

import { useState, useEffect, useCallback } from 'react';
import { useProfileStore } from '../state/stores/useProfileStore';
import { smartSuggestionsService } from '../utils/smartSuggestions';
import {
  getUserOnboardingState,
  subscribeToOnboardingUpdates,
  dismissSuggestion as dismissOnboardingSuggestion,
  markActionStarted as markOnboardingActionStarted,
} from '../utils/onboardingState';

export interface OnboardingSuggestion {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  gradient: [string, string];
  priority: 'critical' | 'high' | 'medium' | 'low';
  action: string;
  screen?: string;
  dismissable: boolean;
  category?: string;
  confidence: number;
}

/**
 * Hook to get and manage onboarding suggestions
 */
export function useOnboardingSuggestions() {
  const { currentUser } = useProfileStore();
  const [suggestions, setSuggestions] = useState<OnboardingSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSuggestions = useCallback(async () => {
    if (!currentUser?.id) {
      setSuggestions([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get onboarding state (includes dismissed suggestions)
      const state = await getUserOnboardingState(currentUser.id);
      
      // Get smart suggestions from service
      const smartSuggestions = await smartSuggestionsService.getOnboardingSuggestions(currentUser.id);
      
      // Filter out dismissed suggestions
      const activeSuggestions = smartSuggestions.filter(
        suggestion => !state.dismissedSuggestions.includes(suggestion.id)
      );
      
      // Convert to OnboardingSuggestion format with normalized priority
      const formattedSuggestions: OnboardingSuggestion[] = activeSuggestions.map(suggestion => {
        // Normalize priority: 'urgent' -> 'critical', others stay the same
        const normalizedPriority = suggestion.priority === 'urgent' 
          ? 'critical' 
          : (suggestion.priority as 'critical' | 'high' | 'medium' | 'low');
        
        return {
          id: suggestion.id,
          title: suggestion.title,
          description: suggestion.description,
          icon: suggestion.type === 'action' ? 'flash' : 'bulb',
          color: normalizedPriority === 'critical' ? '#EF4444' : '#60A5FA',
          gradient: normalizedPriority === 'critical' 
            ? ['#EF4444', '#DC2626'] 
            : ['#60A5FA', '#A78BFA'],
          priority: normalizedPriority,
          action: suggestion.action || 'Get Started',
          screen: suggestion.metadata?.screen,
          dismissable: normalizedPriority !== 'critical',
          category: 'onboarding',
          confidence: suggestion.confidence,
        };
      });
      
      setSuggestions(formattedSuggestions);
    } catch (err: any) {
      console.error('❌ Failed to load onboarding suggestions:', err);
      setError(err.message || 'Failed to load suggestions');
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id]);

  // Load suggestions on mount and when user changes
  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!currentUser?.id) return;

    const unsubscribe = subscribeToOnboardingUpdates(
      currentUser.id,
      () => {
        // Reload suggestions when state changes
        loadSuggestions();
      }
    );

    return unsubscribe;
  }, [currentUser?.id, loadSuggestions]);

  // Subscribe to onboarding state changes to trigger immediate refresh
  // This is more efficient than polling - refreshes happen when actions complete
  useEffect(() => {
    if (!currentUser?.id) return;

    // Real-time Firestore listeners already refresh onboarding state
    // Additional refresh happens whenever the onboardingState document changes
    // No need for polling - handled by Firestore subscriptions
  }, [currentUser?.id]);

  const dismissSuggestion = useCallback(async (suggestionId: string) => {
    if (!currentUser?.id) return;

    try {
      await dismissOnboardingSuggestion(currentUser.id, suggestionId);
      // Suggestions will reload via subscription
    } catch (err: any) {
      console.error('❌ Failed to dismiss suggestion:', err);
    }
  }, [currentUser?.id]);

  const handleSuggestionAction = useCallback(async (suggestion: OnboardingSuggestion) => {
    if (!currentUser?.id) return;

    try {
      // Mark action as started (for analytics)
      await markOnboardingActionStarted(currentUser.id, suggestion.id);
      
      // Return the screen to navigate to
      return suggestion.screen;
    } catch (err: any) {
      console.error('❌ Failed to track suggestion action:', err);
      return suggestion.screen;
    }
  }, [currentUser?.id]);

  return {
    suggestions,
    topSuggestion: suggestions[0] || null,
    loading,
    error,
    reload: loadSuggestions,
    dismiss: dismissSuggestion,
    handleAction: handleSuggestionAction,
  };
}

export default useOnboardingSuggestions;

