import { create } from "zustand";
import { persist } from "zustand/middleware";
import { doc, updateDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { getFirestore } from "../lib/firebase";
import { markActionComplete as markOnboardingActionComplete } from "../utils/onboardingState";
const db = getFirestore();

export interface UserGuideStep {
  id: string;
  title: string;
  description: string;
  category: "onboarding" | "feature" | "advanced";
  isCompleted: boolean;
  isLocked: boolean;
  requiredSteps?: string[];
  screen?: string;
  action?: string;
  helpText?: string;
}

export interface UserGuideCategory {
  id: string;
  title: string;
  description: string;
  icon: string;
  steps: UserGuideStep[];
  isUnlocked: boolean;
  progress: number;
}

interface UserGuideState {
  // State
  currentStep: string | null;
  completedSteps: string[];
  unlockedCategories: string[];
  showHelpTooltips: boolean;
  isFirstTimeUser: boolean;
  userId?: string; // Add Firebase user ID for synchronization

  // Actions
  completeStep: (stepId: string) => void;
  unlockCategory: (categoryId: string) => void;
  setCurrentStep: (stepId: string | null) => void;
  toggleHelpTooltips: () => void;
  markFirstTimeUser: () => void;
  resetProgress: () => void;
  setUserId: (userId: string) => void; // Add method to set user ID

  // Computed
  getStepProgress: (categoryId: string) => number;
  getNextStep: (categoryId: string) => UserGuideStep | null;
  isStepAvailable: (stepId: string) => boolean;
  getUnlockedSteps: (categoryId: string) => UserGuideStep[];
}

const defaultCategories: UserGuideCategory[] = [
  {
    id: "getting-started",
    title: "Getting Started",
    description: "Learn the basics of BillChop",
    icon: "🚀",
    isUnlocked: true,
    progress: 0,
    steps: [
      {
        id: "welcome",
        title: "Welcome to BillChop",
        description: "Complete the welcome tour",
        category: "onboarding",
        isCompleted: false,
        isLocked: false,
        screen: "WelcomeOnboarding",
        helpText: "This is your first step into the world of smart expense splitting!",
      },
      {
        id: "create-account",
        title: "Create Your Account",
        description: "Set up your profile and preferences",
        category: "onboarding",
        isCompleted: false,
        isLocked: false,
        screen: "UnifiedLogin",
        helpText: "Create your account to start using all features",
      },
      {
        id: "add-first-friend",
        title: "Add Your First Friend",
        description: "Connect with someone to split expenses",
        category: "onboarding",
        isCompleted: false,
        isLocked: false,
        screen: "AddFriend",
        helpText: "Add friends to start splitting expenses together",
      },
    ],
  },
  {
    id: "expense-splitting",
    title: "Expense Splitting",
    description: "Master the art of splitting bills",
    icon: "💰",
    isUnlocked: false,
    progress: 0,
    steps: [
      {
        id: "create-expense",
        title: "Create Your First Expense",
        description: "Add an expense to split with friends",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["add-first-friend"],
        screen: "BillchopCreate",
        helpText: "Create billchops and split expenses with your friends",
      },
      {
        id: "split-methods",
        title: "Learn Split Methods",
        description: "Understand equal, percentage, and custom splits",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["create-expense"],
        screen: "BillchopCreate",
        helpText: "Choose how to split expenses: equally, by percentage, or custom amounts",
      },
      {
        id: "settle-balances",
        title: "Settle Balances",
        description: "Record payments and settle up",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["create-expense"],
        screen: "SettleUp",
        helpText: "Record payments to settle outstanding balances",
      },
    ],
  },
  {
    id: "groups",
    title: "Groups & Communities",
    description: "Organize expenses with groups",
    icon: "👥",
    isUnlocked: false,
    progress: 0,
    steps: [
      {
        id: "create-group",
        title: "Create a Group",
        description: "Start a group for shared expenses",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["add-first-friend"],
        screen: "CreateGroup",
        helpText: "Create groups to organize expenses with multiple people",
      },
      {
        id: "group-expenses",
        title: "Group Expenses",
        description: "Add expenses to your group",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["create-group"],
        screen: "GroupDetail",
        helpText: "Add expenses to your group and track balances",
      },
    ],
  },
  {
    id: "personal-finance",
    title: "Personal Finance",
    description: "Track your personal spending",
    icon: "📊",
    isUnlocked: false,
    progress: 0,
    steps: [
      {
        id: "add-personal-expense",
        title: "Add Personal Expense",
        description: "Track your individual spending",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["create-account"],
        screen: "PersonalFinance",
        helpText: "Track your personal expenses and income",
      },
      {
        id: "create-budget",
        title: "Create a Budget",
        description: "Set spending limits for categories",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["add-personal-expense"],
        screen: "PersonalFinance",
        helpText: "Set budgets to control your spending",
      },
      {
        id: "set-financial-goal",
        title: "Set Financial Goals",
        description: "Define and track your financial objectives",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["add-personal-expense"],
        screen: "PersonalFinance",
        helpText: "Set and track your financial goals",
      },
    ],
  },
  {
    id: "advanced-features",
    title: "Advanced Features",
    description: "Unlock powerful tools",
    icon: "⚡",
    isUnlocked: false,
    progress: 0,
    steps: [
      {
        id: "receipt-scanning",
        title: "Receipt Scanning",
        description: "Use AI to scan and split receipts",
        category: "advanced",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["create-expense"],
        screen: "ReceiptScan",
        helpText: "Scan receipts with AI for automatic expense creation",
      },
      {
        id: "ai-assistant",
        title: "AI Assistant",
        description: "Get help from your AI financial advisor",
        category: "advanced",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["add-personal-expense"],
        screen: "AIChat",
        helpText: "Get personalized financial advice from AI",
      },
      {
        id: "analytics",
        title: "Spending Analytics",
        description: "Analyze your spending patterns",
        category: "advanced",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["add-personal-expense"],
        screen: "Analytics",
        helpText: "View detailed insights about your spending",
      },
    ],
  },
];

export const useUserGuideStore = create<UserGuideState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentStep: null,
      completedSteps: [],
      unlockedCategories: ["getting-started"],
      showHelpTooltips: true,
      isFirstTimeUser: true,
      userId: undefined, // Initialize userId

      // Actions
      completeStep: (stepId: string) => {
        const { completedSteps, unlockedCategories, userId } = get();
        const newCompletedSteps = [...completedSteps, stepId];

        // Check if we should unlock new categories
        const newUnlockedCategories = [...unlockedCategories];

        defaultCategories.forEach((category) => {
          if (!newUnlockedCategories.includes(category.id)) {
            const canUnlock = category.steps.some((step) =>
              step.requiredSteps?.every((requiredStep) => newCompletedSteps.includes(requiredStep)),
            );

            if (canUnlock) {
              newUnlockedCategories.push(category.id);
            }
          }
        });

        set({
          completedSteps: newCompletedSteps,
          unlockedCategories: newUnlockedCategories,
        });

        // Sync to Firebase if user ID is available
        if (userId) {
          syncToFirebase(userId, newCompletedSteps, newUnlockedCategories);
          // Mark onboarding action when getting-started category is completed
          try {
            const gettingStarted = defaultCategories.find(c => c.id === 'getting-started');
            const allGettingStartedDone = gettingStarted ? gettingStarted.steps.every(s => newCompletedSteps.includes(s.id)) : false;
            if (allGettingStartedDone) {
              markOnboardingActionComplete(userId, 'view-guide').catch(() => {});
            }
          } catch {}
        }
      },

      unlockCategory: (categoryId: string) => {
        const { unlockedCategories, userId } = get();
        if (!unlockedCategories.includes(categoryId)) {
          const newUnlockedCategories = [...unlockedCategories, categoryId];
          set({ unlockedCategories: newUnlockedCategories });

          // Sync to Firebase if user ID is available
          if (userId) {
            syncToFirebase(userId, get().completedSteps, newUnlockedCategories);
          }
        }
      },

      setCurrentStep: (stepId: string | null) => {
        set({ currentStep: stepId });
      },

      toggleHelpTooltips: () => {
        const { showHelpTooltips, userId } = get();
        const newShowHelpTooltips = !showHelpTooltips;
        set({ showHelpTooltips: newShowHelpTooltips });

        // Sync to Firebase if user ID is available
        if (userId) {
          syncToFirebase(userId, get().completedSteps, get().unlockedCategories, newShowHelpTooltips);
        }
      },

      markFirstTimeUser: () => {
        const { userId } = get();
        set({ isFirstTimeUser: false });

        // Sync to Firebase if user ID is available
        if (userId) {
          syncToFirebase(userId, get().completedSteps, get().unlockedCategories, get().showHelpTooltips, false);
        }
      },

      resetProgress: () => {
        const { userId } = get();
        set({
          completedSteps: [],
          unlockedCategories: ["getting-started"],
          isFirstTimeUser: true,
        });

        // Sync to Firebase if user ID is available
        if (userId) {
          syncToFirebase(userId, [], ["getting-started"], true, true);
        }
      },

      setUserId: (userId: string) => {
        console.log('🔄 UserGuide: Setting user ID:', userId);
        set({ userId });
        
        // Load user-specific data from Firebase
        loadFromFirebase(userId).then(() => {
          console.log('✅ UserGuide: User-specific data loaded from Firebase');
        }).catch((error) => {
          console.warn('⚠️ UserGuide: Failed to load user data from Firebase:', error);
        });
      },

      // Computed
      getStepProgress: (categoryId: string) => {
        const { completedSteps } = get();
        const category = defaultCategories.find((c) => c.id === categoryId);
        if (!category) return 0;

        const completedInCategory = category.steps.filter((step) => completedSteps.includes(step.id)).length;

        return (completedInCategory / category.steps.length) * 100;
      },

      getNextStep: (categoryId: string) => {
        const { completedSteps } = get();
        const category = defaultCategories.find((c) => c.id === categoryId);
        if (!category) return null;

        return (
          category.steps.find(
            (step) =>
              !completedSteps.includes(step.id) &&
              !step.isLocked &&
              step.requiredSteps?.every((requiredStep) => completedSteps.includes(requiredStep)),
          ) || null
        );
      },

      isStepAvailable: (stepId: string) => {
        const { completedSteps, unlockedCategories } = get();
        const step = defaultCategories.flatMap((c) => c.steps).find((s) => s.id === stepId);

        if (!step) return false;

        // Check if category is unlocked
        const category = defaultCategories.find((c) => c.steps.some((s) => s.id === stepId));

        if (!category || !unlockedCategories.includes(category.id)) {
          return false;
        }

        // Check if required steps are completed
        return step.requiredSteps?.every((requiredStep) => completedSteps.includes(requiredStep)) ?? true;
      },

      getUnlockedSteps: (categoryId: string) => {
        const { completedSteps, unlockedCategories } = get();
        const category = defaultCategories.find((c) => c.id === categoryId);

        if (!category || !unlockedCategories.includes(category.id)) {
          return [];
        }

        return category.steps.filter(
          (step) => step.requiredSteps?.every((requiredStep) => completedSteps.includes(requiredStep)) ?? true,
        );
      },
    }),
    {
      name: "user-guide-storage",
      partialize: (state) => ({
        completedSteps: state.completedSteps,
        unlockedCategories: state.unlockedCategories,
        showHelpTooltips: state.showHelpTooltips,
        isFirstTimeUser: state.isFirstTimeUser,
        userId: state.userId, // Include userId in partialize
      }),
    },
  ),
);

// Helper functions
export const getUserGuideCategories = () => defaultCategories;

export const getStepById = (stepId: string): UserGuideStep | null => {
  for (const category of defaultCategories) {
    const step = category.steps.find((s) => s.id === stepId);
    if (step) return step;
  }
  return null;
};

// Firebase synchronization helper
async function syncToFirebase(
  userId: string, 
  completedSteps: string[], 
  unlockedCategories: string[], 
  showHelpTooltips: boolean = true, 
  isFirstTimeUser: boolean = true
): Promise<void> {
  try {
    // Prepare data for Firebase, filtering out undefined values
    const firebaseData: any = {
      lastActiveAt: serverTimestamp(),
    };

    const userGuideData: any = {};
    
    // Only add fields that have actual values
    if (completedSteps && completedSteps.length > 0) {
      userGuideData.completedSteps = completedSteps;
    }
    
    if (unlockedCategories && unlockedCategories.length > 0) {
      userGuideData.unlockedCategories = unlockedCategories;
    }
    
    if (showHelpTooltips !== undefined) {
      userGuideData.showHelpTooltips = showHelpTooltips;
    }
    
    if (isFirstTimeUser !== undefined) {
      userGuideData.isFirstTimeUser = isFirstTimeUser;
    }
    
    // Only add userGuideState if we have valid data
    if (Object.keys(userGuideData).length > 0) {
      userGuideData.updatedAt = serverTimestamp();
      firebaseData.userGuideState = userGuideData;
    }

    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, firebaseData);
    console.log('✅ UserGuide state synced to Firebase');
  } catch (error) {
    console.warn('⚠️ Failed to sync UserGuide state to Firebase:', error);
    // Don't throw - local state is still updated
  }
}

// Firebase loading helper
async function loadFromFirebase(userId: string): Promise<void> {
  try {
    console.log('🔄 UserGuide: Loading user data from Firebase for user:', userId);
    
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      const userData = userSnap.data();
      if (userData.userGuideState) {
        console.log('✅ UserGuide: Found user-specific data in Firebase');
        
        const userGuideData = userData.userGuideState;
        
        // Update the store with user-specific data
        useUserGuideStore.setState({
          completedSteps: userGuideData.completedSteps || [],
          unlockedCategories: userGuideData.unlockedCategories || ["getting-started"],
          showHelpTooltips: userGuideData.showHelpTooltips !== undefined ? userGuideData.showHelpTooltips : true,
          isFirstTimeUser: userGuideData.isFirstTimeUser !== undefined ? userGuideData.isFirstTimeUser : true,
        });
        
        console.log('✅ UserGuide: Store updated with user-specific data');
      } else {
        console.log('ℹ️ UserGuide: No user-specific data found, using defaults');
      }
    } else {
      console.log('ℹ️ UserGuide: User document not found, using defaults');
    }
  } catch (error: any) {
    console.warn('⚠️ UserGuide: Failed to load user data from Firebase:', error);
    // Don't throw - local state remains unchanged
  }
}
