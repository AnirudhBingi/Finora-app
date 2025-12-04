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
  RideIcon,
  PeopleIcon,
  CommunityIcon,
  AddFriendIcon,
  TrendingUpIcon,
} from '../components/icons/CustomIcons';

type DashboardScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export interface QuickActionConfig {
  title: string;
  iconComponent: React.ComponentType<{ size?: number; color?: string }>;
  color: string;
  route: keyof RootStackParamList;
  params?: any;
}

export interface QuickActionSectionConfig {
  id: string;
  title: string;
  icon: string;
  actions: QuickActionConfig[];
}

export interface QuickAction {
  title: string;
  customIcon: React.ReactElement;
  color: string;
  onPress: () => void;
}

export interface QuickActionSection {
  id: string;
  title: string;
  icon: string;
  actions: QuickAction[];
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
      actions: [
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
        {
          title: 'Settle Up',
          iconComponent: SettleIcon,
          color: '#F43F5E',
          route: ROUTES.SETTLE_UP,
        },
        {
          title: 'History',
          iconComponent: HistoryIcon,
          color: '#6366F1',
          route: ROUTES.EXPENSE_HISTORY,
        },
      ],
    },
    {
      id: 'personalFinance',
      title: 'Personal Finance',
      icon: 'wallet',
      actions: [
        {
          title: 'Insights',
          iconComponent: AnalyticsIcon,
          color: '#F59E0B',
          route: ROUTES.SMART_INSIGHTS,
        },
        {
          title: 'Budgets',
          iconComponent: BudgetIcon,
          color: '#EC4899',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialTab: 'budget' },
        },
        {
          title: 'Goals',
          iconComponent: GoalIcon,
          color: '#10B981',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialTab: 'goals' },
        },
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
      ],
    },
    {
      id: 'chores',
      title: 'Chores',
      icon: 'checkbox',
      actions: [
        {
          title: 'Add Chore',
          iconComponent: AddChoreIcon,
          color: '#10B981',
          route: ROUTES.CHORE_CREATE,
        },
      ],
    },
    {
      id: 'rideshare',
      title: 'Rideshare',
      icon: 'car',
      actions: [
        {
          title: 'Create Ride',
          iconComponent: RideIcon,
          color: '#10B981',
          route: ROUTES.CREATE_RIDE,
        },
        {
          title: 'Ride History',
          iconComponent: HistoryIcon,
          color: '#6366F1',
          route: ROUTES.RIDESHARE_HISTORY,
        },
        {
          title: 'Track Ride',
          iconComponent: RideIcon,
          color: '#3B82F6',
          route: ROUTES.RIDE_LOGGER,
        },
      ],
    },
    {
      id: 'community',
      title: 'Community',
      icon: 'people',
      actions: [
        {
          title: 'Feed',
          iconComponent: CommunityIcon,
          color: '#6366F1',
          route: ROUTES.COMMUNITY,
        },
        {
          title: 'Add Friend',
          iconComponent: AddFriendIcon,
          color: '#F43F5E',
          route: ROUTES.ADD_FRIEND,
        },
      ],
    },
  ];

  // Convert config to actual QuickActionSection with JSX icons
  let result = sections.map(section => ({
    id: section.id,
    title: section.title,
    icon: section.icon,
    actions: section.actions.map(action => {
      const IconComponent = action.iconComponent;
      const adjustedColor = getAdjustedColor(action.color);
      return {
        title: action.title,
        customIcon: React.createElement(IconComponent, { size: 18, color: adjustedColor }),
        color: adjustedColor,
        onPress: () => {
          const targetRoute = action.route as keyof RootStackParamList;
          if (action.params) {
            (navigation as any).navigate(targetRoute, action.params);
          } else {
            navigation.navigate(targetRoute as never);
          }
        },
      };
    }),
  }));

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

