/**
 * ✅ CONVERTED: From services/onboardingStateService.ts
 * Onboarding state management hook
 */

import { useState, useEffect, useCallback } from 'react';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  serverTimestamp, 
  onSnapshot,
  arrayUnion,
  Unsubscribe,
} from 'firebase/firestore';
import { getFirestore } from '../lib/firebase';
import { useNotificationService } from './useNotificationService';

const db = getFirestore();

export type OnboardingAction = 
  | 'set-currency'
  | 'add-friend'
  | 'create-expense'
  | 'complete-profile'
  | 'view-guide'
  | 'create-budget'
  | 'create-group'
  | 'enable-notifications';

export interface OnboardingState {
  userId: string;
  dismissedSuggestions: string[];
  completedActions: OnboardingAction[];
  actionStartedAt: { [action: string]: Date };
  checklistTaskIds: string[];
  lastChecklistSync: Date;
  achievementIds: string[];
  lastAchievementSync: Date;
  createdAt: Date;
  lastUpdated: Date;
}

const ACTION_TO_CHECKLIST_TASK: Record<OnboardingAction, string> = {
  'set-currency': 'complete-profile',
  'add-friend': 'add-first-friend',
  'create-expense': 'create-first-expense',
  'complete-profile': 'complete-profile',
  'view-guide': 'explore-user-guide',
  'create-budget': 'create-first-budget',
  'create-group': 'create-group',
  'enable-notifications': 'enable-notifications',
};

const ACTION_TO_ACHIEVEMENT: Record<OnboardingAction, string> = {
  'set-currency': 'complete-profile',
  'add-friend': 'first-friend',
  'create-expense': 'first-expense',
  'complete-profile': 'complete-profile',
  'view-guide': 'guide-reader',
  'create-budget': 'budget-setter',
  'create-group': 'group-creator',
  'enable-notifications': 'complete-profile',
};

export function useOnboarding(userId: string) {
  const [state, setState] = useState<OnboardingState | null>(null);
  const [loading, setLoading] = useState(true);
  const notificationService = useNotificationService();

  // Get initial state
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const loadState = async () => {
      try {
        const stateRef = doc(db, 'onboardingState', userId);
        const stateDoc = await getDoc(stateRef);

        if (stateDoc.exists()) {
          const data = stateDoc.data();
          setState({
            userId,
            dismissedSuggestions: data.dismissedSuggestions || [],
            completedActions: data.completedActions || [],
            actionStartedAt: data.actionStartedAt || {},
            checklistTaskIds: data.checklistTaskIds || [],
            lastChecklistSync: data.lastChecklistSync?.toDate() || new Date(),
            achievementIds: data.achievementIds || [],
            lastAchievementSync: data.lastAchievementSync?.toDate() || new Date(),
            createdAt: data.createdAt?.toDate() || new Date(),
            lastUpdated: data.lastUpdated?.toDate() || new Date(),
          });
        } else {
          // Create initial state
          const initialState: Omit<OnboardingState, 'userId'> = {
            dismissedSuggestions: [],
            completedActions: [],
            actionStartedAt: {},
            checklistTaskIds: [],
            lastChecklistSync: new Date(),
            achievementIds: [],
            lastAchievementSync: new Date(),
            createdAt: new Date(),
            lastUpdated: new Date(),
          };

          await setDoc(stateRef, {
            ...initialState,
            userId,
            createdAt: serverTimestamp(),
            lastUpdated: serverTimestamp(),
          });

          setState({ userId, ...initialState });
        }
      } catch (error) {
        console.error('❌ Failed to get onboarding state:', error);
        setState({
          userId,
          dismissedSuggestions: [],
          completedActions: [],
          actionStartedAt: {},
          checklistTaskIds: [],
          lastChecklistSync: new Date(),
          achievementIds: [],
          lastAchievementSync: new Date(),
          createdAt: new Date(),
          lastUpdated: new Date(),
        });
      } finally {
        setLoading(false);
      }
    };

    loadState();
  }, [userId]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!userId) return;

    const stateRef = doc(db, 'onboardingState', userId);
    const unsubscribe = onSnapshot(stateRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setState({
          userId,
          dismissedSuggestions: data.dismissedSuggestions || [],
          completedActions: data.completedActions || [],
          actionStartedAt: data.actionStartedAt || {},
          checklistTaskIds: data.checklistTaskIds || [],
          lastChecklistSync: data.lastChecklistSync?.toDate() || new Date(),
          achievementIds: data.achievementIds || [],
          lastAchievementSync: data.lastAchievementSync?.toDate() || new Date(),
          createdAt: data.createdAt?.toDate() || new Date(),
          lastUpdated: data.lastUpdated?.toDate() || new Date(),
        });
      }
    });

    return () => unsubscribe();
  }, [userId]);

  // Mark action as completed
  const markActionComplete = useCallback(async (action: OnboardingAction) => {
    if (!userId || !state) return;

    try {
      // Check if already completed
      if (state.completedActions.includes(action)) {
        return;
      }

      // Initialize achievements if needed
      if (!notificationService) {
        return;
      }
      await notificationService.initializeUserAchievements(userId);

      const stateRef = doc(db, 'onboardingState', userId);
      await updateDoc(stateRef, {
        completedActions: arrayUnion(action),
        lastUpdated: serverTimestamp(),
      });

      // Sync with checklist
      const checklistTaskId = ACTION_TO_CHECKLIST_TASK[action];
      if (checklistTaskId) {
        // Mark checklist task complete (would need checklist service)
      }

      // Sync with achievements
      const achievementId = ACTION_TO_ACHIEVEMENT[action];
      if (achievementId) {
        await notificationService.trackAction(userId, achievementId, 1);
      }
    } catch (error) {
      console.error(`❌ Failed to mark action complete (${action}):`, error);
    }
  }, [userId, state, notificationService]);

  // Dismiss suggestion
  const dismissSuggestion = useCallback(async (suggestionId: string) => {
    if (!userId) return;

    try {
      const stateRef = doc(db, 'onboardingState', userId);
      await updateDoc(stateRef, {
        dismissedSuggestions: arrayUnion(suggestionId),
        lastUpdated: serverTimestamp(),
      });
    } catch (error) {
      console.error('❌ Failed to dismiss suggestion:', error);
    }
  }, [userId]);

  return {
    state,
    loading,
    markActionComplete,
    dismissSuggestion,
    hasCompletedAction: (action: OnboardingAction) => state?.completedActions.includes(action) || false,
    isSuggestionDismissed: (suggestionId: string) => state?.dismissedSuggestions.includes(suggestionId) || false,
  };
}

