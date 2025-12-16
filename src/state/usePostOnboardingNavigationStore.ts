/**
 * Post-Onboarding Navigation Intent Store
 * 
 * Temporarily stores navigation intent after onboarding completion
 * so we can navigate to specific screens once AppNavigator is mounted.
 */

import { create } from 'zustand';
import type { RootStackParamList } from '../types/navigation';

type NavigationIntent = 
  | { type: 'AddFriend'; params?: RootStackParamList['AddFriend'] }
  | { type: 'BillchopCreate'; params?: RootStackParamList['BillchopCreate'] }
  | null;

interface PostOnboardingNavigationState {
  pendingIntent: NavigationIntent;
  setPendingIntent: (intent: NavigationIntent) => void;
  clearPendingIntent: () => void;
}

export const usePostOnboardingNavigationStore = create<PostOnboardingNavigationState>((set) => ({
  pendingIntent: null,
  setPendingIntent: (intent) => set({ pendingIntent: intent }),
  clearPendingIntent: () => set({ pendingIntent: null }),
}));





















