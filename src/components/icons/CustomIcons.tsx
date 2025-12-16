import React from 'react';
import Svg, { Path, Circle, Rect, Polygon } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

const defaultSize = 24;
const defaultColor = '#3B82F6';

// Billchop Icon - Receipt with diagonal cut and knife overlay
export const BillchopIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {/* Receipt */}
    <Path d="M6 3h10a2 2 0 0 1 2 2v14l-2-1-2 1-2-1-2 1-2-1-2 1V5a2 2 0 0 1 2-2z" stroke={color} strokeWidth="2" fill="none" />
    {/* Receipt lines */}
    <Path d="M8 8h8M8 11h8M8 14h6" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    {/* Diagonal cut */}
    <Path d="M18 4L6 20" stroke={color} strokeWidth="2" strokeDasharray="3 3" />
    {/* Knife */}
    <Path d="M19 5l-5 5" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    <Path d="M19 5c.8-.8 1.6-1.6 2.2-2.2" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Split Icon - Two people dividing money
export const SplitIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="9" cy="10" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M2 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" stroke={color} strokeWidth="2" fill="none" />
    <Circle cx="16" cy="10" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M23 20v-2a4 4 0 0 0-4-4h-6a4 4 0 0 0-4 4v2" stroke={color} strokeWidth="2" fill="none" />
    <Rect x="10" y="9" width="4" height="2" fill={color} />
  </Svg>
);

// Receipt Icon - Phone scan brackets with receipt
export const ReceiptIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {/* Scan brackets */}
    <Path d="M4 7V5a1 1 0 0 1 1-1h2M20 7V5a1 1 0 0 0-1-1h-2M4 17v2a1 1 0 0 0 1 1h2M20 17v2a1 1 0 0 1-1 1h-2" stroke={color} strokeWidth="2" strokeLinecap="round" />
    {/* Receipt */}
    <Rect x="7" y="7" width="10" height="10" rx="1" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M9 10h6M9 13h5" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
  </Svg>
);

// Settle Icon - Hands exchanging a coin
export const SettleIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {/* Coin */}
    <Circle cx="12" cy="8" r="3" stroke={color} strokeWidth="2" fill="none" />
    {/* Give hand */}
    <Path d="M4 14h6c1.5 0 2.5 1 2.5 2.5S11.5 19 10 19H6" stroke={color} strokeWidth="2" strokeLinecap="round" />
    {/* Receive hand */}
    <Path d="M20 14h-6c-1.5 0-2.5 1-2.5 2.5S12.5 19 14 19h4" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Wallet Icon - Wallet with money
export const WalletIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 10h18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"
      stroke={color}
      strokeWidth="2"
      fill="none"
    />
    <Path d="M3 10V8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2" stroke={color} strokeWidth="2" />
    <Circle cx="17" cy="14" r="2" fill={color} />
  </Svg>
);

// Analytics Icon - Chart bars
export const AnalyticsIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 18h18M3 12h12M3 6h6"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <Path d="M18 15v3M12 9v9M6 3v15" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);

// Goal Icon - Bullseye with flag
export const GoalIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {/* Bullseye */}
    <Circle cx="10" cy="14" r="5" stroke={color} strokeWidth="2" fill="none" />
    <Circle cx="10" cy="14" r="2" fill={color} />
    {/* Flag */}
    <Path d="M15 5v10" stroke={color} strokeWidth="2" />
    <Path d="M15 6h4l-1.5 2L19 10h-4V6z" fill={color} />
  </Svg>
);

// Budget Icon - Gauge showing usage
export const BudgetIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 14a8 8 0 1 1 16 0v3a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-3z" stroke={color} strokeWidth="2" fill="none" />
    {/* Needle */}
    <Path d="M12 14l4-6" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    {/* Ticks */}
    <Path d="M12 6v2M8 7l1 2M16 7l-1 2" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
  </Svg>
);

// Add Expense Icon - Wallet with minus badge
export const AddExpenseIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 10h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M3 10V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2" stroke={color} strokeWidth="2" />
    <Circle cx="18" cy="8" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M16.5 8h3" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Add Income Icon - Wallet with plus badge
export const AddIncomeIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 10h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M3 10V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2" stroke={color} strokeWidth="2" />
    <Circle cx="18" cy="8" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M18 6v4M16 8h4" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Add Chore Icon - Checkbox with plus
export const AddChoreIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="4" width="16" height="16" rx="2" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M12 8v8M8 12h8" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// History Icon - Clock
export const HistoryIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M12 6v6l4 2" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Ride Icon - Car
export const RideIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 17h14l-1.5-5H6.5L5 17zM7 17l-1.5-5"
      stroke={color}
      strokeWidth="2"
      fill="none"
    />
    <Circle cx="8" cy="19" r="2" stroke={color} strokeWidth="2" fill="none" />
    <Circle cx="16" cy="19" r="2" stroke={color} strokeWidth="2" fill="none" />
    <Rect x="3" y="12" width="18" height="3" rx="1" stroke={color} strokeWidth="2" fill="none" />
  </Svg>
);

// People Icon - Multiple users
export const PeopleIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="9" cy="7" r="4" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M0 20v-2a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2" stroke={color} strokeWidth="2" fill="none" />
    <Circle cx="18" cy="7" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M23 20v-1a2 2 0 0 0-2-2H14a2 2 0 0 0-2 2v1" stroke={color} strokeWidth="2" fill="none" />
  </Svg>
);

// Community Icon - Network
export const CommunityIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="6" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Circle cx="6" cy="18" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Circle cx="18" cy="18" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M12 9v7M8 16l4-3M12 16l4 3" stroke={color} strokeWidth="2" />
  </Svg>
);

// Add Friend Icon - Person plus
export const AddFriendIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="9" r="4" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" stroke={color} strokeWidth="2" />
    <Circle cx="19" cy="9" r="2" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M22 7h-4M20 5v4" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Cash Icon - Stack of bills
export const CashIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="7" width="18" height="10" rx="2" stroke={color} strokeWidth="2" fill="none" />
    <Rect x="5" y="9" width="14" height="6" rx="1" stroke={color} strokeWidth="1.5" fill="none" />
    <Circle cx="12" cy="12" r="2" stroke={color} strokeWidth="1.5" fill="none" />
  </Svg>
);

// Card Icon - Credit card
export const CardIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="6" width="18" height="12" rx="2" stroke={color} strokeWidth="2" fill="none" />
    <Rect x="6" y="13" width="6" height="2" rx="1" fill={color} />
    <Rect x="14" y="13" width="4" height="2" rx="1" fill={color} />
  </Svg>
);

// Currency Icon - Dollar sign
export const CurrencyIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2v20M16 8.5c0-1.933-1.79-3.5-4-3.5s-4 1.567-4 3.5 1.79 3.5 4 3.5 4 1.567 4 3.5-1.79 3.5-4 3.5-4-1.567-4-3.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Search Icon - Magnifier
export const SearchIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M20 20l-3.5-3.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// People Circle Icon
export const PeopleCircleIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" fill="none" />
    <Circle cx="12" cy="9" r="3" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M6 18v-1a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v1" stroke={color} strokeWidth="2" fill="none" />
  </Svg>
);

// Trending Up Icon
export const TrendingUpIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 17l6-6 4 4 7-7" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M14 8h7v7" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Trending Down Icon
export const TrendingDownIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 7l6 6 4-4 7 7" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M14 16h7v-7" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Arrow Up Icon
export const ArrowUpIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 20V6" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    <Path d="M6 12l6-6 6 6" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Arrow Down Icon
export const ArrowDownIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 4v14" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    <Path d="M6 12l6 6 6-6" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Chevron Right Icon
export const ChevronRightIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 6l6 6-6 6" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Arrow Forward Icon
export const ArrowForwardIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 12h12" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    <Path d="M12 6l6 6-6 6" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Close Icon
export const CloseIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);

// Home Icon - House
export const HomeIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 0 0 1 1h3m10-11l2 2m-2-2v10a1 1 0 0 1-1 1h-3m-6 0a1 1 0 0 0 1-1v-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4a1 1 0 0 0 1 1m-6 0h6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Repeat/Recurring Icon - Circular arrows
export const RepeatIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M17 1l4 4-4 4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3 11V9a4 4 0 0 1 4-4h14" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M7 23l-4-4 4-4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M21 13v2a4 4 0 0 1-4 4H3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Create Post Icon - Document with plus
export const CreatePostIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M14 2v6h6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 18v-6M9 15h6" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Chat Inbox Icon - Message bubbles
export const ChatInboxIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M8 10h.01M12 10h.01M16 10h.01" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Circle cx="19" cy="5" r="3" fill={color} opacity="0.8" />
  </Svg>
);

// Chore Icon - Completed checkbox with task lines
export const ChoreIcon: React.FC<IconProps> = ({ size = defaultSize, color = defaultColor }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="4" width="16" height="16" rx="2" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M8 12l2 2 4-4" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M6 8h12M6 16h8" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
  </Svg>
);

