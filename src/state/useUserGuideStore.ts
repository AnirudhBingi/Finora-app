import { create } from "zustand";
import { persist } from "zustand/middleware";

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

  // Actions
  completeStep: (stepId: string) => void;
  unlockCategory: (categoryId: string) => void;
  setCurrentStep: (stepId: string | null) => void;
  toggleHelpTooltips: () => void;
  markFirstTimeUser: () => void;
  resetProgress: () => void;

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
        screen: "SplitBill",
        helpText: "Create expenses and split them with your friends",
      },
      {
        id: "split-methods",
        title: "Learn Split Methods",
        description: "Understand equal, percentage, and custom splits",
        category: "feature",
        isCompleted: false,
        isLocked: true,
        requiredSteps: ["create-expense"],
        screen: "SplitBill",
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

      // Actions
      completeStep: (stepId: string) => {
        const { completedSteps, unlockedCategories } = get();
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
      },

      unlockCategory: (categoryId: string) => {
        const { unlockedCategories } = get();
        if (!unlockedCategories.includes(categoryId)) {
          set({
            unlockedCategories: [...unlockedCategories, categoryId],
          });
        }
      },

      setCurrentStep: (stepId: string | null) => {
        set({ currentStep: stepId });
      },

      toggleHelpTooltips: () => {
        const { showHelpTooltips } = get();
        set({ showHelpTooltips: !showHelpTooltips });
      },

      markFirstTimeUser: () => {
        set({ isFirstTimeUser: false });
      },

      resetProgress: () => {
        set({
          currentStep: null,
          completedSteps: [],
          unlockedCategories: ["getting-started"],
          showHelpTooltips: true,
          isFirstTimeUser: true,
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
