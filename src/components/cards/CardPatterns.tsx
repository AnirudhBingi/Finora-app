import React from 'react';
import Svg, { Path, Circle, Line, Rect, Defs, Pattern } from 'react-native-svg';

interface PatternProps {
  width: number;
  height: number;
  opacity?: number;
}

/**
 * Financial Coach Pattern - Interconnected nodes/network
 */
export const FinancialCoachPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="coachPattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
        <Circle cx="20" cy="20" r="2" fill="white" />
        <Line x1="20" y1="20" x2="40" y2="20" stroke="white" strokeWidth="1" opacity="0.3" />
        <Line x1="20" y1="20" x2="20" y2="40" stroke="white" strokeWidth="1" opacity="0.3" />
        <Line x1="20" y1="20" x2="40" y2="40" stroke="white" strokeWidth="1" opacity="0.2" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#coachPattern)" />
  </Svg>
);

/**
 * Financial Health Pattern - Hexagonal health pattern
 */
export const FinancialHealthPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="healthPattern" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
        <Path
          d="M15,5 L25,10 L25,20 L15,25 L5,20 L5,10 Z"
          fill="none"
          stroke="white"
          strokeWidth="1"
          opacity="0.4"
        />
        <Circle cx="15" cy="15" r="3" fill="white" opacity="0.5" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#healthPattern)" />
  </Svg>
);

/**
 * Analytics Pattern - Data visualization lines
 */
export const AnalyticsPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="analyticsPattern" x="0" y="0" width="50" height="30" patternUnits="userSpaceOnUse">
        <Line x1="0" y1="15" x2="10" y2="10" stroke="white" strokeWidth="1.5" opacity="0.4" />
        <Line x1="10" y1="10" x2="20" y2="20" stroke="white" strokeWidth="1.5" opacity="0.4" />
        <Line x1="20" y1="20" x2="30" y2="5" stroke="white" strokeWidth="1.5" opacity="0.4" />
        <Line x1="30" y1="5" x2="40" y2="15" stroke="white" strokeWidth="1.5" opacity="0.4" />
        <Line x1="40" y1="15" x2="50" y2="25" stroke="white" strokeWidth="1.5" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#analyticsPattern)" />
  </Svg>
);

/**
 * Budgets Pattern - Pie chart segments
 */
export const BudgetsPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="budgetPattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
        <Circle cx="20" cy="20" r="15" fill="none" stroke="white" strokeWidth="1" opacity="0.3" />
        <Path d="M20,20 L20,5 A15,15 0 0,1 30,15 Z" fill="white" opacity="0.3" />
        <Path d="M20,20 L30,15 A15,15 0 0,1 35,30 Z" fill="white" opacity="0.2" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#budgetPattern)" />
  </Svg>
);

/**
 * Goals Pattern - Target rings
 */
export const GoalsPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="goalsPattern" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
        <Circle cx="25" cy="25" r="20" fill="none" stroke="white" strokeWidth="1" opacity="0.3" />
        <Circle cx="25" cy="25" r="12" fill="none" stroke="white" strokeWidth="1" opacity="0.3" />
        <Circle cx="25" cy="25" r="4" fill="white" opacity="0.5" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#goalsPattern)" />
  </Svg>
);

/**
 * Settle Up Pattern - Exchange arrows
 */
export const SettleUpPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="settleUpPattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
        <Path d="M10,20 L30,20" stroke="white" strokeWidth="1.5" opacity="0.4" />
        <Path d="M25,15 L30,20 L25,25" stroke="white" strokeWidth="1.5" fill="none" opacity="0.4" />
        <Path d="M15,15 L10,20 L15,25" stroke="white" strokeWidth="1.5" fill="none" opacity="0.4" />
        <Circle cx="20" cy="20" r="3" fill="white" opacity="0.3" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#settleUpPattern)" />
  </Svg>
);

/**
 * History Pattern - Timeline dots
 */
export const HistoryPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="historyPattern" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
        <Line x1="15" y1="0" x2="15" y2="30" stroke="white" strokeWidth="1" opacity="0.3" />
        <Circle cx="15" cy="8" r="2" fill="white" opacity="0.4" />
        <Circle cx="15" cy="15" r="2" fill="white" opacity="0.4" />
        <Circle cx="15" cy="22" r="2" fill="white" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#historyPattern)" />
  </Svg>
);

/**
 * Groups Pattern - Connected nodes
 */
export const GroupsPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="groupsPattern" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
        <Circle cx="15" cy="15" r="4" fill="white" opacity="0.4" />
        <Circle cx="35" cy="15" r="4" fill="white" opacity="0.4" />
        <Circle cx="25" cy="35" r="4" fill="white" opacity="0.4" />
        <Line x1="15" y1="15" x2="35" y2="15" stroke="white" strokeWidth="1" opacity="0.3" />
        <Line x1="15" y1="15" x2="25" y2="35" stroke="white" strokeWidth="1" opacity="0.3" />
        <Line x1="35" y1="15" x2="25" y2="35" stroke="white" strokeWidth="1" opacity="0.3" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#groupsPattern)" />
  </Svg>
);

/**
 * Chore History Pattern - Checkmarks
 */
export const ChoreHistoryPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="choreHistoryPattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
        <Circle cx="20" cy="20" r="8" fill="none" stroke="white" strokeWidth="1.5" opacity="0.3" />
        <Path d="M16 20l3 3 5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#choreHistoryPattern)" />
  </Svg>
);

/**
 * Chore Verification Pattern - Approval stamps
 */
export const ChoreVerificationPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="choreVerificationPattern" x="0" y="0" width="45" height="45" patternUnits="userSpaceOnUse">
        <Rect x="15" y="15" width="15" height="15" rx="2" fill="none" stroke="white" strokeWidth="1" opacity="0.3" />
        <Path d="M18 22l3 3 6-6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#choreVerificationPattern)" />
  </Svg>
);

/**
 * Recurring Chores Pattern - Circular arrows
 */
export const RecurringChoresPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="recurringChoresPattern" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
        <Circle cx="25" cy="25" r="12" fill="none" stroke="white" strokeWidth="1.5" opacity="0.3" />
        <Path d="M20 20l5-5M25 15v10M30 20l-5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#recurringChoresPattern)" />
  </Svg>
);

/**
 * Ride History Pattern - Road lines
 */
export const RideHistoryPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="rideHistoryPattern" x="0" y="0" width="60" height="40" patternUnits="userSpaceOnUse">
        <Line x1="0" y1="20" x2="60" y2="20" stroke="white" strokeWidth="2" opacity="0.3" strokeDasharray="4 4" />
        <Circle cx="15" cy="20" r="3" fill="white" opacity="0.4" />
        <Circle cx="45" cy="20" r="3" fill="white" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#rideHistoryPattern)" />
  </Svg>
);

/**
 * Riders Pattern - People icons
 */
export const RidersPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="ridersPattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
        <Circle cx="12" cy="12" r="3" fill="white" opacity="0.4" />
        <Path d="M6 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" stroke="white" strokeWidth="1.5" fill="none" opacity="0.3" />
        <Circle cx="28" cy="12" r="3" fill="white" opacity="0.4" />
        <Path d="M22 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" stroke="white" strokeWidth="1.5" fill="none" opacity="0.3" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#ridersPattern)" />
  </Svg>
);

/**
 * Community Feed Pattern - Network nodes
 */
export const CommunityFeedPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="communityFeedPattern" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
        <Circle cx="15" cy="15" r="3" fill="white" opacity="0.4" />
        <Circle cx="35" cy="15" r="3" fill="white" opacity="0.4" />
        <Circle cx="25" cy="35" r="3" fill="white" opacity="0.4" />
        <Line x1="15" y1="15" x2="25" y2="35" stroke="white" strokeWidth="1" opacity="0.3" />
        <Line x1="35" y1="15" x2="25" y2="35" stroke="white" strokeWidth="1" opacity="0.3" />
        <Line x1="15" y1="15" x2="35" y2="15" stroke="white" strokeWidth="1" opacity="0.3" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#communityFeedPattern)" />
  </Svg>
);

/**
 * My Posts Pattern - Document icons
 */
export const MyPostsPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="myPostsPattern" x="0" y="0" width="45" height="45" patternUnits="userSpaceOnUse">
        <Rect x="15" y="10" width="15" height="20" rx="2" fill="none" stroke="white" strokeWidth="1.5" opacity="0.3" />
        <Line x1="18" y1="15" x2="27" y2="15" stroke="white" strokeWidth="1" opacity="0.4" />
        <Line x1="18" y1="20" x2="27" y2="20" stroke="white" strokeWidth="1" opacity="0.4" />
        <Line x1="18" y1="25" x2="24" y2="25" stroke="white" strokeWidth="1" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#myPostsPattern)" />
  </Svg>
);

/**
 * Saved Items Pattern - Bookmark icons
 */
export const SavedItemsPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="savedItemsPattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
        <Path d="M12 6l2 2 6-6v16l-8-4-8 4V2l6 4z" fill="none" stroke="white" strokeWidth="1.5" opacity="0.4" />
        <Path d="M28 6l2 2 6-6v16l-8-4-8 4V2l6 4z" fill="none" stroke="white" strokeWidth="1.5" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#savedItemsPattern)" />
  </Svg>
);

/**
 * Create Post Pattern - Plus signs
 */
export const CreatePostPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="createPostPattern" x="0" y="0" width="35" height="35" patternUnits="userSpaceOnUse">
        <Circle cx="17.5" cy="17.5" r="6" fill="none" stroke="white" strokeWidth="1.5" opacity="0.3" />
        <Line x1="17.5" y1="13.5" x2="17.5" y2="21.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
        <Line x1="13.5" y1="17.5" x2="21.5" y2="17.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#createPostPattern)" />
  </Svg>
);

/**
 * Chat Inbox Pattern - Message bubbles
 */
export const ChatInboxPattern: React.FC<PatternProps> = ({ width, height, opacity = 0.12 }) => (
  <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0, opacity }}>
    <Defs>
      <Pattern id="chatInboxPattern" x="0" y="0" width="45" height="45" patternUnits="userSpaceOnUse">
        <Path d="M12 8c-2 0-4 1.5-4 3.5s2 3.5 4 3.5 4-1.5 4-3.5-2-3.5-4-3.5z" fill="none" stroke="white" strokeWidth="1.5" opacity="0.4" />
        <Path d="M22 12c-1.5 0-3 1-3 2.5s1.5 2.5 3 2.5 3-1 3-2.5-1.5-2.5-3-2.5z" fill="none" stroke="white" strokeWidth="1.5" opacity="0.4" />
      </Pattern>
    </Defs>
    <Rect width={width} height={height} fill="url(#chatInboxPattern)" />
  </Svg>
);

