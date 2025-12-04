import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  BillchopIcon,
  SplitIcon,
  ReceiptIcon,
  SettleIcon,
  WalletIcon,
  AnalyticsIcon,
  GoalIcon,
  BudgetIcon,
  AddExpenseIcon,
  AddIncomeIcon,
  AddChoreIcon,
  HistoryIcon,
  RideIcon,
  PeopleIcon,
  CommunityIcon,
  AddFriendIcon,
  ChevronRightIcon,
  ArrowForwardIcon,
  CloseIcon,
  CashIcon,
  CardIcon,
  CurrencyIcon,
  SearchIcon,
  PeopleCircleIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  HomeIcon,
  ChoreIcon,
} from './icons/CustomIcons';

type IoniconName = keyof typeof Ionicons.glyphMap;

export type AppIconName =
  | 'billchop'
  | 'split'
  | 'receipt'
  | 'settle'
  | 'wallet'
  | 'analytics'
  | 'goal'
  | 'budget'
  | 'addExpense'
  | 'addIncome'
  | 'addChore'
  | 'history'
  | 'ride'
  | 'people'
  | 'community'
  | 'addFriend'
  | 'chevronRight'
  | 'arrowForward'
  | 'close'
  | 'cash'
  | 'card'
  | 'currency'
  | 'search'
  | 'peopleCircle'
  | 'trendingUp'
  | 'trendingDown'
  | 'arrowUp'
  | 'arrowDown'
  | 'home'
  | 'chore';

export interface AppIconProps {
  // Preferred: use our canonical custom icon names
  customName?: AppIconName;
  // Backward compat: pass existing Ionicons name; we'll map to custom when possible
  name?: IoniconName | string;
  size?: number;
  color?: string;
  style?: any;
}

const mapIoniconsToCustom: Partial<Record<IoniconName, AppIconName>> = {
  'git-branch': 'split',
  'scan-circle': 'receipt',
  'swap-vertical': 'settle',
  'wallet': 'wallet',
  'wallet-outline': 'wallet',
  'analytics': 'analytics',
  'flag': 'goal',
  'flag-outline': 'goal',
  'layers': 'budget',
  'remove-circle': 'addExpense',
  'add-circle': 'addIncome',
  'checkbox': 'addChore',
  'list': 'history',
  'car': 'ride',
  'people': 'people',
  'people-outline': 'people',
  'people-circle-outline': 'peopleCircle',
  'newspaper': 'community',
  'person-add': 'addFriend',
  'chevron-forward': 'chevronRight',
  'arrow-forward': 'arrowForward',
  'arrow-up': 'arrowUp',
  'arrow-down': 'arrowDown',
  'trending-up': 'trendingUp',
  'trending-down': 'trendingDown',
  'close': 'close',
  'close-circle': 'close',
  'cash': 'cash',
  'card': 'card',
  'search': 'search',
  'time-outline': 'history',
  'scan-outline': 'receipt',
  'home': 'home',
  'home-outline': 'home',
  'checkbox-outline': 'chore',
};

export const AppIcon: React.FC<AppIconProps> = ({ customName, name, size = 20, color = '#3B82F6', style }) => {
  const resolved: AppIconName | undefined =
    customName ||
    (typeof name === 'string' ? mapIoniconsToCustom[name as IoniconName] : undefined);

  switch (resolved) {
    case 'billchop':
      return <BillchopIcon size={size} color={color} />;
    case 'split':
      return <SplitIcon size={size} color={color} />;
    case 'receipt':
      return <ReceiptIcon size={size} color={color} />;
    case 'settle':
      return <SettleIcon size={size} color={color} />;
    case 'wallet':
      return <WalletIcon size={size} color={color} />;
    case 'analytics':
      return <AnalyticsIcon size={size} color={color} />;
    case 'goal':
      return <GoalIcon size={size} color={color} />;
    case 'budget':
      return <BudgetIcon size={size} color={color} />;
    case 'addExpense':
      return <AddExpenseIcon size={size} color={color} />;
    case 'addIncome':
      return <AddIncomeIcon size={size} color={color} />;
    case 'addChore':
      return <AddChoreIcon size={size} color={color} />;
    case 'history':
      return <HistoryIcon size={size} color={color} />;
    case 'ride':
      return <RideIcon size={size} color={color} />;
    case 'people':
      return <PeopleIcon size={size} color={color} />;
    case 'community':
      return <CommunityIcon size={size} color={color} />;
    case 'addFriend':
      return <AddFriendIcon size={size} color={color} />;
    case 'chevronRight':
      return <ChevronRightIcon size={size} color={color} />;
    case 'arrowForward':
      return <ArrowForwardIcon size={size} color={color} />;
    case 'close':
      return <CloseIcon size={size} color={color} />;
    case 'cash':
      return <CashIcon size={size} color={color} />;
    case 'card':
      return <CardIcon size={size} color={color} />;
    case 'currency':
      return <CurrencyIcon size={size} color={color} />;
    case 'search':
      return <SearchIcon size={size} color={color} />;
    case 'peopleCircle':
      return <PeopleCircleIcon size={size} color={color} />;
    case 'trendingUp':
      return <TrendingUpIcon size={size} color={color} />;
    case 'trendingDown':
      return <TrendingDownIcon size={size} color={color} />;
    case 'arrowUp':
      return <ArrowUpIcon size={size} color={color} />;
    case 'arrowDown':
      return <ArrowDownIcon size={size} color={color} />;
    case 'home':
      return <HomeIcon size={size} color={color} />;
    case 'chore':
      return <ChoreIcon size={size} color={color} />;
    default:
      // Fallback to Ionicons when we don't have a custom mapping
      const ionName = (name || 'help-circle') as IoniconName;
      return <Ionicons name={ionName} size={size} color={color} style={style} />;
  }
};

export default AppIcon;



