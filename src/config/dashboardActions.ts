/**
 * Dashboard Quick Actions Configuration
 * 
 * Centralized configuration for dashboard quick action buttons.
 * This makes actions easier to customize, test, and extend.
 */

import React from 'react';
import { ROUTES } from '../constants/routes';
import { RootStackParamList } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  SplitIcon,
  ReceiptIcon,
  SettleIcon,
  HistoryIcon,
  AnalyticsIcon,
  BudgetIcon,
  GoalIcon,
  AddExpenseIcon,
  AddIncomeIcon,
  AddChoreIcon,
  RepeatIcon,
  RideIcon,
  PeopleIcon,
  CommunityIcon,
  AddFriendIcon,
  TrendingUpIcon,
  CreatePostIcon,
  ChatInboxIcon,
} from '../components/icons/CustomIcons';

type DashboardScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export interface QuickActionConfig {
  title: string;
  description?: string; // Optional description for card-based actions
  iconComponent: React.ComponentType<{ size?: number; color?: string }>;
  color: string;
  route: keyof RootStackParamList;
  params?: any;
  cardType?: 'financialCoach' | 'financialHealth' | 'analytics' | 'budgets' | 'goals'; // For pattern + data visualization
}

export interface QuickActionSectionConfig {
  id: string;
  title: string;
  icon: string;
  actions: QuickActionConfig[];
  quickActions?: QuickActionConfig[]; // Separate quick action buttons (e.g., Add Expense, Add Income)
}

export interface QuickAction {
  title: string;
  description?: string; // Optional description for card-based actions
  customIcon: React.ReactElement;
  iconComponent?: React.ComponentType<{ size?: number; color?: string }>; // Store component for card rendering
  color: string;
  onPress: () => void;
  cardType?: 'financialCoach' | 'financialHealth' | 'analytics' | 'budgets' | 'goals';
  route?: keyof RootStackParamList; // Store route for dynamic navigation
  params?: any; // Store params for dynamic navigation
}

export interface QuickActionSection {
  id: string;
  title: string;
  icon: string;
  actions: QuickAction[];
  quickActions?: QuickAction[]; // Separate quick action buttons
}

/**
 * Get all quick action sections for the dashboard
 * 
 * @param navigation - Navigation prop for route navigation
 * @param getAdjustedColor - Function to adjust colors for dark mode
 * @param preferences - Optional dashboard preferences to filter and order sections
 * @returns Array of quick action sections (filtered and ordered by preferences)
 */
export function getDashboardActionSections(
  navigation: DashboardScreenNavigationProp,
  getAdjustedColor: (color: string) => string,
  preferences?: { sections: Record<string, { visible: boolean; order: number }> }
): QuickActionSection[] {
  const sections: QuickActionSectionConfig[] = [
    {
      id: 'billchop',
      title: 'Billchop',
      icon: 'git-branch',
      // Quick action buttons (simple buttons, not cards)
      quickActions: [
        {
          title: 'Split Bill',
          iconComponent: SplitIcon,
          color: '#06B6D4',
          route: ROUTES.BILLCHOP_CREATE,
        },
        {
          title: 'Scan Receipt',
          iconComponent: ReceiptIcon,
          color: '#8B5CF6',
          route: ROUTES.RECEIPT_SCAN,
        },
      ],
      // Feature cards (with descriptions)
      actions: [
        {
          title: 'Groups',
          description: 'Manage expense groups',
          iconComponent: PeopleIcon,
          color: '#10B981',
          route: ROUTES.BILLCHOP_TAB,
          cardType: 'groups',
        },
        {
          title: 'Settle Up',
          description: 'Clear outstanding balances',
          iconComponent: SettleIcon,
          color: '#F43F5E',
          route: ROUTES.SETTLE_UP,
          cardType: 'settleUp',
        },
        {
          title: 'History',
          description: 'View past expenses',
          iconComponent: HistoryIcon,
          color: '#6366F1',
          route: ROUTES.EXPENSE_HISTORY,
          cardType: 'history',
        },
      ],
    },
    {
      id: 'personalFinance',
      title: 'Personal Finance',
      icon: 'wallet',
      // Quick action buttons (simple buttons, not cards)
      quickActions: [
        {
          title: 'Add Expense',
          iconComponent: AddExpenseIcon,
          color: '#EF4444',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialType: 'expense' },
        },
        {
          title: 'Add Income',
          iconComponent: AddIncomeIcon,
          color: '#22C55E',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialType: 'income' },
        },
        {
          title: 'Create Budget',
          iconComponent: BudgetIcon,
          color: '#EC4899',
          route: ROUTES.BUDGET_MANAGER,
          params: { selectedMode: 'local', prefill: true },
        },
        {
          title: 'Create Goal',
          iconComponent: GoalIcon,
          color: '#10B981',
          route: ROUTES.GOAL_MANAGER,
          params: { selectedMode: 'local', prefill: true },
        },
      ],
      // Feature cards (with descriptions)
      actions: [
        {
          title: 'Financial Coach',
          description: 'Get AI-powered financial guidance',
          iconComponent: TrendingUpIcon,
          color: '#8B5CF6',
          route: 'FinancialCoach' as keyof RootStackParamList,
          cardType: 'financialCoach',
        },
        {
          title: 'Financial Health',
          description: 'Track your financial wellness score',
          iconComponent: AnalyticsIcon,
          color: '#F59E0B',
          route: 'FinancialHealth' as keyof RootStackParamList,
          cardType: 'financialHealth',
        },
        {
          title: 'Analytics',
          description: 'Deep insights into spending patterns',
          iconComponent: AnalyticsIcon,
          color: '#3B82F6',
          route: 'Analytics' as keyof RootStackParamList,
          cardType: 'analytics',
        },
        {
          title: 'Budgets',
          description: 'Manage and track spending limits',
          iconComponent: BudgetIcon,
          color: '#EC4899',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialTab: 'budget' },
          cardType: 'budgets',
        },
        {
          title: 'Goals',
          description: 'Set and achieve savings goals',
          iconComponent: GoalIcon,
          color: '#10B981',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialTab: 'goals' },
          cardType: 'goals',
        },
      ],
    },
    {
      id: 'chores',
      title: 'Chores',
      icon: 'checkbox',
      // Quick action buttons (simple buttons, not cards)
      quickActions: [
        {
          title: 'Add Chore',
          iconComponent: AddChoreIcon,
          color: '#10B981',
          route: ROUTES.CHORE_CREATE,
        },
      ],
      // Feature cards (with descriptions)
      actions: [
        {
          title: 'History',
          description: 'View completed chores',
          iconComponent: HistoryIcon,
          color: '#6366F1',
          route: 'ChoreHistory' as keyof RootStackParamList,
          cardType: 'choreHistory',
        },
        {
          title: 'Verification',
          description: 'Approve pending chores',
          iconComponent: ReceiptIcon,
          color: '#F59E0B',
          route: 'ChoreVerification' as keyof RootStackParamList,
          cardType: 'choreVerification',
        },
        {
          title: 'Recurring',
          description: 'Manage recurring tasks',
          iconComponent: RepeatIcon,
          color: '#8B5CF6',
          route: 'RecurringChores' as keyof RootStackParamList,
          cardType: 'recurringChores',
        },
      ],
    },
    {
      id: 'rideshare',
      title: 'Rideshare',
      icon: 'car',
      // Quick action buttons (simple buttons, not cards)
      quickActions: [
        {
          title: 'Create Ride',
          iconComponent: RideIcon,
          color: '#10B981',
          route: ROUTES.CREATE_RIDE,
        },
        {
          title: 'Track Ride',
          iconComponent: RideIcon,
          color: '#3B82F6',
          route: ROUTES.RIDE_LOGGER,
        },
      ],
      // Feature cards (with descriptions)
      actions: [
        {
          title: 'History',
          description: 'View past rides',
          iconComponent: HistoryIcon,
          color: '#6366F1',
          route: 'RideHistory' as keyof RootStackParamList,
          cardType: 'rideHistory',
        },
        {
          title: 'Riders',
          description: 'Manage frequent riders',
          iconComponent: PeopleIcon,
          color: '#8B5CF6',
          route: ROUTES.RIDER_MANAGER,
          cardType: 'riders',
        },
      ],
    },
    {
      id: 'community',
      title: 'Community',
      icon: 'people',
      // Quick action buttons (simple buttons, not cards)
      quickActions: [
        {
          title: 'Add Friend',
          iconComponent: AddFriendIcon,
          color: '#F43F5E',
          route: ROUTES.ADD_FRIEND,
        },
      ],
      // Feature cards (with descriptions)
      actions: [
        {
          title: 'Create Post',
          description: 'Share with community',
          iconComponent: CreatePostIcon,
          color: '#8B5CF6',
          route: 'CommunityCreation' as keyof RootStackParamList,
          params: { initialTab: 'post' },
          cardType: 'createPost',
        },
        {
          title: 'Chat Inbox',
          description: 'Your messages',
          iconComponent: ChatInboxIcon,
          color: '#EC4899',
          route: 'Inbox' as keyof RootStackParamList,
          cardType: 'chatInbox',
        },
        {
          title: 'Feed',
          description: 'Browse community posts',
          iconComponent: CommunityIcon,
          color: '#6366F1',
          route: ROUTES.COMMUNITY,
          cardType: 'communityFeed',
        },
        {
          title: 'My Posts',
          description: 'View your posts',
          iconComponent: TrendingUpIcon,
          color: '#10B981',
          route: 'MyPosts' as keyof RootStackParamList,
          cardType: 'myPosts',
        },
        {
          title: 'Saved',
          description: 'Saved items',
          iconComponent: HistoryIcon,
          color: '#F59E0B',
          route: 'SavedItems' as keyof RootStackParamList,
          cardType: 'savedItems',
        },
      ],
    },
  ];

  // Convert config to actual QuickActionSection with JSX icons
  let result = sections.map(section => {
    const convertActions = (actions: QuickActionConfig[]) => {
      return actions.map(action => {
        const IconComponent = action.iconComponent;
        const adjustedColor = getAdjustedColor(action.color);
        return {
          title: action.title,
          description: action.description,
          customIcon: React.createElement(IconComponent, { size: 18, color: adjustedColor }),
          iconComponent: IconComponent, // Store component for card rendering
          color: adjustedColor,
          cardType: action.cardType,
          route: action.route, // Store route for dynamic updates
          params: action.params, // Store params for dynamic updates
          onPress: () => {
            const targetRoute = action.route as keyof RootStackParamList;
            if (action.params) {
              (navigation as any).navigate(targetRoute, action.params);
            } else {
              navigation.navigate(targetRoute as never);
            }
          },
        };
      });
    };

    return {
      id: section.id,
      title: section.title,
      icon: section.icon,
      actions: convertActions(section.actions),
      quickActions: section.quickActions ? convertActions(section.quickActions) : undefined,
    };
  });

  // Apply preferences: filter visible sections and sort by order
  if (preferences) {
    result = result
      .filter(section => {
        const sectionPrefs = preferences.sections[section.id];
        return sectionPrefs?.visible !== false; // Default to visible if not set
      })
      .sort((a, b) => {
        const orderA = preferences.sections[a.id]?.order ?? 999;
        const orderB = preferences.sections[b.id]?.order ?? 999;
        return orderA - orderB;
      });
  }

  return result;
}

