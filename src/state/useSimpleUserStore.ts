import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';

interface SimpleUserState {
  currentUser: User | null;
  hasManuallySignedOut: boolean;
  settings: {
    theme: 'light' | 'dark';
    currency: string;
    language: string;
    notifications: boolean;
  };
  
  // Actions
  setCurrentUser: (user: User | null) => void;
  setHasManuallySignedOut: (value: boolean) => void;
  setSettings: (settings: Partial<SimpleUserState['settings']>) => void;
}

export const useSimpleUserStore = create<SimpleUserState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentUser: null,
      hasManuallySignedOut: false,
      settings: {
        theme: 'light',
        currency: 'USD',
        language: 'en',
        notifications: true,
      },
      
      // Actions
      setCurrentUser: (user) => {
        console.log('🔄 Setting current user:', user ? user.email : 'null');
        set({ currentUser: user });
      },
      
      setHasManuallySignedOut: (value) => {
        console.log('🔄 Setting manually signed out:', value);
        set({ hasManuallySignedOut: value });
      },
      
      setSettings: (newSettings) => {
        set({ settings: { ...get().settings, ...newSettings } });
      },
    }),
    {
      name: 'simple-user-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentUser: state.currentUser,
        hasManuallySignedOut: state.hasManuallySignedOut,
        settings: state.settings,
      }),
    }
  )
);