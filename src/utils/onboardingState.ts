import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  Unsubscribe,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { getFirestore } from '../lib/firebase';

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
  actionStartedAt: Record<string, Date>;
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

const listeners: Map<string, Unsubscribe> = new Map();

export async function getUserOnboardingState(userId: string): Promise<OnboardingState> {
  try {
    const stateRef = doc(db, 'onboardingState', userId);
    const stateDoc = await getDoc(stateRef);

    if (stateDoc.exists()) {
      const data = stateDoc.data();
      return {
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
      };
    }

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

    return { userId, ...initialState };
  } catch (error) {
    console.error('❌ Failed to get onboarding state:', error);
    return {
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
    };
  }
}

export async function markActionComplete(userId: string, action: OnboardingAction): Promise<void> {
  try {
    const { advancedFeaturesService } = await import('../services/facade/advancedFeaturesService');
    
    await advancedFeaturesService.notifications.initializeUserAchievements(userId);

    const stateRef = doc(db, 'onboardingState', userId);
    const state = await getUserOnboardingState(userId);
    if (state.completedActions.includes(action)) {
      return;
    }

    await updateDoc(stateRef, {
      completedActions: arrayUnion(action),
      lastUpdated: serverTimestamp(),
    });

    const checklistTaskId = ACTION_TO_CHECKLIST_TASK[action];
    if (checklistTaskId) {
      await markChecklistTaskComplete(userId, checklistTaskId);
    }

    const achievementId = ACTION_TO_ACHIEVEMENT[action];
    if (achievementId) {
      await advancedFeaturesService.notifications.trackAchievement(userId, achievementId, 1);
    }
  } catch (error) {
    console.error(`❌ Failed to mark action complete (${action}):`, error);
    throw error;
  }
}

export async function markActionStarted(userId: string, suggestionId: string): Promise<void> {
  try {
    const stateRef = doc(db, 'onboardingState', userId);
    const state = await getUserOnboardingState(userId);

    await updateDoc(stateRef, {
      actionStartedAt: {
        ...state.actionStartedAt,
        [suggestionId]: new Date(),
      },
      lastUpdated: serverTimestamp(),
    });
  } catch (error) {
    console.error('❌ Failed to mark action started:', error);
  }
}

export async function dismissSuggestion(userId: string, suggestionId: string): Promise<void> {
  try {
    const stateRef = doc(db, 'onboardingState', userId);
    await updateDoc(stateRef, {
      dismissedSuggestions: arrayUnion(suggestionId),
      lastUpdated: serverTimestamp(),
    });
  } catch (error) {
    console.error('❌ Failed to dismiss suggestion:', error);
    throw error;
  }
}

export function subscribeToOnboardingUpdates(
  userId: string,
  callback: (state: OnboardingState) => void,
): () => void {
  const stateRef = doc(db, 'onboardingState', userId);

  const unsubscribe = onSnapshot(stateRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data();
      const state: OnboardingState = {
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
      };
      callback(state);
    }
  });

  listeners.set(userId, unsubscribe);
  return unsubscribe;
}

export function cleanupOnboardingListeners(userId?: string): void {
  if (userId && listeners.has(userId)) {
    listeners.get(userId)?.();
    listeners.delete(userId);
    return;
  }

  listeners.forEach((unsub) => unsub());
  listeners.clear();
}

export async function removeDismissedSuggestion(userId: string, suggestionId: string): Promise<void> {
  try {
    const stateRef = doc(db, 'onboardingState', userId);
    await updateDoc(stateRef, {
      dismissedSuggestions: arrayRemove(suggestionId),
      lastUpdated: serverTimestamp(),
    });
  } catch (error) {
    console.error('❌ Failed to remove dismissed suggestion:', error);
  }
}

export async function markChecklistTaskComplete(userId: string, taskId: string): Promise<void> {
  try {
    const tasksRef = doc(db, 'onboardingTasks', userId);
    const tasksDoc = await getDoc(tasksRef);

    if (tasksDoc.exists()) {
      const data = tasksDoc.data();
      const tasks = data.tasks || [];

      const updatedTasks = tasks.map((task: any) => {
        if (task.id === taskId && !task.isCompleted) {
          return {
            ...task,
            isCompleted: true,
            completedAt: new Date(),
          };
        }
        return task;
      });

      const completedCount = updatedTasks.filter((t: any) => t.isCompleted).length;
      const totalCount = updatedTasks.length;
      const progress = Math.round((completedCount / totalCount) * 100);
      const oldProgress = data.progress || 0;

      await updateDoc(tasksRef, {
        tasks: updatedTasks,
        progress,
        lastUpdated: serverTimestamp(),
      });

      await awardMilestonePoints(userId, oldProgress, progress);
    }
  } catch (error) {
    console.error('❌ Failed to mark checklist task complete:', error);
  }
}

async function awardMilestonePoints(userId: string, oldProgress: number, newProgress: number) {
  const milestones = [25, 50, 75, 100];

  const { advancedFeaturesService } = await import('../services/facade/advancedFeaturesService');
  for (const milestone of milestones) {
    if (newProgress >= milestone && oldProgress < milestone) {
      const achievementId = `onboarding-milestone-${milestone}`;
      await advancedFeaturesService.notifications.trackAchievement(userId, achievementId, 1);
    }
  }
}

