import { Achievement, BadgeTier } from '../components/AchievementBadge';

export const ACHIEVEMENTS: Achievement[] = [
  // Getting Started Achievements
  {
    id: 'first-login',
    title: 'First Steps',
    description: 'Created your account and logged in',
    icon: 'walk',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 10,
  },
  {
    id: 'complete-profile',
    title: 'Profile Pro',
    description: 'Completed your profile with all details',
    icon: 'person-circle',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 15,
  },
  {
    id: 'first-friend',
    title: 'Social Butterfly',
    description: 'Added your first friend',
    icon: 'person-add',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 20,
  },

  // Expense Achievements
  {
    id: 'first-expense',
    title: 'Money Tracker',
    description: 'Created your first expense',
    icon: 'add-circle',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 25,
  },
  {
    id: 'expense-master',
    title: 'Expense Master',
    description: 'Created 10 expenses',
    icon: 'trending-up',
    tier: 'silver',
    progress: 0,
    maxProgress: 10,
    isUnlocked: false,
    points: 50,
  },
  {
    id: 'expense-legend',
    title: 'Expense Legend',
    description: 'Created 50 expenses',
    icon: 'trophy',
    tier: 'gold',
    progress: 0,
    maxProgress: 50,
    isUnlocked: false,
    points: 150,
  },

  // Social Achievements
  {
    id: 'friend-collector',
    title: 'Friend Collector',
    description: 'Added 5 friends',
    icon: 'people',
    tier: 'silver',
    progress: 0,
    maxProgress: 5,
    isUnlocked: false,
    points: 40,
  },
  {
    id: 'social-star',
    title: 'Social Star',
    description: 'Added 20 friends',
    icon: 'star',
    tier: 'gold',
    progress: 0,
    maxProgress: 20,
    isUnlocked: false,
    points: 100,
  },

  // Group Achievements
  {
    id: 'group-creator',
    title: 'Group Creator',
    description: 'Created your first group',
    icon: 'people-circle',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 30,
  },
  {
    id: 'group-organizer',
    title: 'Group Organizer',
    description: 'Manage 3 active groups',
    icon: 'briefcase',
    tier: 'silver',
    progress: 0,
    maxProgress: 3,
    isUnlocked: false,
    points: 60,
  },

  // Learning Achievements
  {
    id: 'guide-reader',
    title: 'Eager Learner',
    description: 'Completed Getting Started guide',
    icon: 'book',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 25,
  },
  {
    id: 'guide-master',
    title: 'Guide Master',
    description: 'Completed all user guide categories',
    icon: 'school',
    tier: 'gold',
    progress: 0,
    maxProgress: 5,
    isUnlocked: false,
    points: 200,
  },

  // Financial Achievements
  {
    id: 'budget-setter',
    title: 'Budget Setter',
    description: 'Created your first budget',
    icon: 'pie-chart',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 30,
  },
  {
    id: 'goal-achiever',
    title: 'Goal Achiever',
    description: 'Reached a financial goal',
    icon: 'ribbon',
    tier: 'gold',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 100,
  },

  // Payment Achievements
  {
    id: 'debt-settler',
    title: 'Debt Settler',
    description: 'Settled your first balance',
    icon: 'checkmark-done-circle',
    tier: 'silver',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 35,
  },
  {
    id: 'balance-keeper',
    title: 'Balance Keeper',
    description: 'Maintained zero balance for 7 days',
    icon: 'happy',
    tier: 'gold',
    progress: 0,
    maxProgress: 7,
    isUnlocked: false,
    points: 120,
  },

  // Advanced Achievements
  {
    id: 'ai-user',
    title: 'AI Enthusiast',
    description: 'Used AI assistant 10 times',
    icon: 'chatbubbles',
    tier: 'silver',
    progress: 0,
    maxProgress: 10,
    isUnlocked: false,
    points: 50,
  },
  {
    id: 'receipt-scanner',
    title: 'Tech Savvy',
    description: 'Scanned 5 receipts with AI',
    icon: 'scan',
    tier: 'silver',
    progress: 0,
    maxProgress: 5,
    isUnlocked: false,
    points: 45,
  },

  // Community Achievements
  {
    id: 'community-member',
    title: 'Community Member',
    description: 'Posted in the community feed',
    icon: 'megaphone',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 20,
  },
  {
    id: 'helpful-neighbor',
    title: 'Helpful Neighbor',
    description: 'Helped 5 community members',
    icon: 'heart',
    tier: 'gold',
    progress: 0,
    maxProgress: 5,
    isUnlocked: false,
    points: 150,
  },

  // Ultimate Achievement
  {
    id: 'master-user',
    title: 'Master User',
    description: 'Unlocked all features and achievements',
    icon: 'diamond',
    tier: 'platinum',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 500,
  },

  // Onboarding Milestone Achievements
  {
    id: 'onboarding-milestone-25',
    title: 'Getting Started',
    description: 'Completed 25% of your onboarding checklist',
    icon: 'star',
    tier: 'bronze',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 15,
  },
  {
    id: 'onboarding-milestone-50',
    title: 'Halfway Hero',
    description: 'Completed 50% of your onboarding checklist',
    icon: 'trophy',
    tier: 'silver',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 30,
  },
  {
    id: 'onboarding-milestone-75',
    title: 'Almost There',
    description: 'Completed 75% of your onboarding checklist',
    icon: 'medal',
    tier: 'silver',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 45,
  },
  {
    id: 'onboarding-milestone-100',
    title: 'Onboarding Complete',
    description: 'Completed 100% of your onboarding checklist',
    icon: 'checkmark-circle',
    tier: 'gold',
    progress: 0,
    maxProgress: 1,
    isUnlocked: false,
    points: 100,
  },
];

/**
 * Calculate total points earned
 */
export function calculateTotalPoints(achievements: Achievement[]): number {
  return achievements
    .filter((a) => a.isUnlocked)
    .reduce((total, achievement) => total + achievement.points, 0);
}

/**
 * Calculate achievement completion percentage
 */
export function calculateAchievementProgress(achievements: Achievement[]): number {
  const unlockedCount = achievements.filter((a) => a.isUnlocked).length;
  return Math.round((unlockedCount / achievements.length) * 100);
}

/**
 * Get achievements by tier
 */
export function getAchievementsByTier(
  achievements: Achievement[],
  tier: BadgeTier
): Achievement[] {
  return achievements.filter((a) => a.tier === tier);
}

/**
 * Get next achievement to unlock
 */
export function getNextAchievement(achievements: Achievement[]): Achievement | null {
  return (
    achievements
      .filter((a) => !a.isUnlocked && a.progress > 0)
      .sort((a, b) => {
        const aProgress = a.progress / a.maxProgress;
        const bProgress = b.progress / b.maxProgress;
        return bProgress - aProgress; // Closest to completion first
      })[0] || null
  );
}

/**
 * Check if user unlocked a new achievement
 */
export function checkAchievementUnlock(
  achievement: Achievement,
  currentProgress: number
): boolean {
  return !achievement.isUnlocked && currentProgress >= achievement.maxProgress;
}

