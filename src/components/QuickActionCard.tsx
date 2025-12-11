import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import {
  FinancialCoachPattern,
  FinancialHealthPattern,
  AnalyticsPattern,
  BudgetsPattern,
  GoalsPattern,
  SettleUpPattern,
  HistoryPattern,
  GroupsPattern,
  ChoreHistoryPattern,
  ChoreVerificationPattern,
  RecurringChoresPattern,
  RideHistoryPattern,
  RidersPattern,
  CommunityFeedPattern,
  MyPostsPattern,
  SavedItemsPattern,
  CreatePostPattern,
  ChatInboxPattern,
} from './cards/CardPatterns';
import {
  ProgressRing,
  MiniBarChart,
  MiniSparkline,
  HorizontalProgressBar,
} from './cards/CardDataVisualizations';

export type CardType = 'financialCoach' | 'financialHealth' | 'analytics' | 'budgets' | 'goals' | 'settleUp' | 'history' | 'groups' | 'choreHistory' | 'choreVerification' | 'recurringChores' | 'rideHistory' | 'riders' | 'communityFeed' | 'myPosts' | 'savedItems' | 'createPost' | 'chatInbox';

interface QuickActionCardProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  customIcon?: React.ReactNode;
  onPress: () => void;
  color: string;
  cardType?: CardType;
  // Data for visualizations
  data?: {
    progress?: number; // 0-100 for progress rings/bars
    sparklineData?: number[]; // Array of normalized values 0-1
    barChartData?: number[]; // Array of normalized values 0-1
  };
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export const QuickActionCard: React.FC<QuickActionCardProps> = ({ 
  title, 
  description,
  icon, 
  customIcon, 
  onPress, 
  color,
  cardType,
  data
}) => {
  const { colors, isDark } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
  };

  // Create gradient colors from the base color
  // Convert hex to rgba for proper gradient effect
  const hexToRgba = (hex: string, alpha: number) => {
    // Handle hex colors like #8B5CF6
    if (hex.startsWith('#')) {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    // If already rgba or rgb, try to extract and modify
    if (hex.startsWith('rgba')) {
      return hex.replace(/[\d.]+\)$/g, `${alpha})`);
    }
    // Fallback: return original color with opacity
    return color;
  };

  const gradientColors = [
    color,
    hexToRgba(color, 0.85), // Slightly more transparent for gradient effect
  ];

  // Get pattern component based on card type
  const getPattern = () => {
    const patternProps = { width: 200, height: 200, opacity: 0.12 };
    switch (cardType) {
      case 'financialCoach':
        return <FinancialCoachPattern {...patternProps} />;
      case 'financialHealth':
        return <FinancialHealthPattern {...patternProps} />;
      case 'analytics':
        return <AnalyticsPattern {...patternProps} />;
      case 'budgets':
        return <BudgetsPattern {...patternProps} />;
      case 'goals':
        return <GoalsPattern {...patternProps} />;
      case 'settleUp':
        return <SettleUpPattern {...patternProps} />;
      case 'history':
        return <HistoryPattern {...patternProps} />;
      case 'groups':
        return <GroupsPattern {...patternProps} />;
      case 'choreHistory':
        return <ChoreHistoryPattern {...patternProps} />;
      case 'choreVerification':
        return <ChoreVerificationPattern {...patternProps} />;
      case 'recurringChores':
        return <RecurringChoresPattern {...patternProps} />;
      case 'rideHistory':
        return <RideHistoryPattern {...patternProps} />;
      case 'riders':
        return <RidersPattern {...patternProps} />;
      case 'communityFeed':
        return <CommunityFeedPattern {...patternProps} />;
      case 'myPosts':
        return <MyPostsPattern {...patternProps} />;
      case 'savedItems':
        return <SavedItemsPattern {...patternProps} />;
      case 'createPost':
        return <CreatePostPattern {...patternProps} />;
      case 'chatInbox':
        return <ChatInboxPattern {...patternProps} />;
      default:
        return null;
    }
  };

  // Get data visualization component
  const getDataVisualization = () => {
    if (!data) return null;

    // Show count for budgets, goals, groups, history, chores, rideshare, and community
    if (data.count !== undefined) {
      if (cardType === 'budgets' || cardType === 'goals' || cardType === 'groups' || cardType === 'history' || 
          cardType === 'choreHistory' || cardType === 'choreVerification' || cardType === 'recurringChores' ||
          cardType === 'rideHistory' || cardType === 'riders' || cardType === 'myPosts' || cardType === 'savedItems') {
        const getLabel = () => {
          if (cardType === 'budgets') return data.count === 1 ? 'Budget' : 'Budgets';
          if (cardType === 'goals') return data.count === 1 ? 'Goal' : 'Goals';
          if (cardType === 'groups') return data.count === 1 ? 'Group' : 'Groups';
          if (cardType === 'history') return data.count === 1 ? 'Expense' : 'Expenses';
          if (cardType === 'choreHistory') return data.count === 1 ? 'Chore' : 'Chores';
          if (cardType === 'choreVerification') return data.count === 1 ? 'Pending' : 'Pending';
          if (cardType === 'recurringChores') return data.count === 1 ? 'Recurring' : 'Recurring';
          if (cardType === 'rideHistory') return data.count === 1 ? 'Ride' : 'Rides';
          if (cardType === 'riders') return data.count === 1 ? 'Rider' : 'Riders';
          if (cardType === 'myPosts') return data.count === 1 ? 'Post' : 'Posts';
          if (cardType === 'savedItems') return data.count === 1 ? 'Saved' : 'Saved';
          return '';
        };
        return (
          <View style={styles.dataVizContainer}>
            <Text style={styles.countText}>{data.count}</Text>
            <Text style={styles.countLabel}>{getLabel()}</Text>
          </View>
        );
      }
    }

    // Show balance amount for settle up
    if (data.balance !== undefined && cardType === 'settleUp') {
      const isPositive = data.balance > 0;
      return (
        <View style={styles.dataVizContainer}>
          <Text style={styles.countText}>
            {isPositive ? '+' : ''}{Math.abs(data.balance).toFixed(0)}
          </Text>
          <Text style={styles.countLabel}>
            {isPositive ? 'Owed to you' : 'You owe'}
          </Text>
        </View>
      );
    }

    if (data.progress !== undefined) {
      // Use progress ring for health score only
      if (cardType === 'financialHealth') {
        return (
          <View style={styles.dataVizContainer}>
            <ProgressRing progress={data.progress} size={50} color="white" />
            <Text style={styles.dataVizText}>{Math.round(data.progress)}%</Text>
          </View>
        );
      }
    }

    if (data.sparklineData && data.sparklineData.length > 0) {
      // Use sparkline for Financial Coach
      if (cardType === 'financialCoach') {
        return (
          <View style={styles.dataVizContainer}>
            <MiniSparkline data={data.sparklineData} width={60} height={30} color="white" />
          </View>
        );
      }
    }

    if (data.barChartData && data.barChartData.length > 0) {
      // Use bar chart for Analytics
      if (cardType === 'analytics') {
        return (
          <View style={styles.dataVizContainer}>
            <MiniBarChart data={data.barChartData} width={60} height={30} color="white" />
          </View>
        );
      }
    }

    return null;
  };

  const styles = StyleSheet.create({
    container: {
      width: 200,
      height: 180,
      marginRight: 12,
    },
    card: {
      flex: 1,
      borderRadius: 18,
      overflow: 'hidden',
      shadowColor: color,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.35,
      shadowRadius: 10,
      elevation: 7,
    },
    gradient: {
      flex: 1,
      padding: 18,
      justifyContent: 'space-between',
      position: 'relative',
    },
    patternOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      pointerEvents: 'none',
    },
    darkOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.08)',
      pointerEvents: 'none',
    },
    topSection: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 12,
    },
    iconContainer: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: 'rgba(255, 255, 255, 0.35)',
    },
    dataVizContainer: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    dataVizText: {
      fontSize: 11,
      fontWeight: '600',
      color: 'white',
      marginTop: 4,
      opacity: 0.9,
    },
    countText: {
      fontSize: 32,
      fontWeight: '700',
      color: 'white',
      lineHeight: 38,
      letterSpacing: -0.5,
    },
    countLabel: {
      fontSize: 11,
      fontWeight: '500',
      color: 'rgba(255, 255, 255, 0.9)',
      marginTop: 2,
      textTransform: 'capitalize',
    },
    content: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: 'white',
      marginBottom: 5,
      letterSpacing: -0.3,
    },
    description: {
      fontSize: 12.5,
      color: 'rgba(255, 255, 255, 0.92)',
      lineHeight: 17,
      letterSpacing: 0.1,
    },
  });

  return (
    <AnimatedTouchable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.container, animatedStyle]}
      activeOpacity={1}
      accessible={true}
      accessibilityLabel={`${title}. ${description}`}
      accessibilityRole="button"
      accessibilityHint={`Tap to ${title.toLowerCase()}`}
    >
      <View style={styles.card}>
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {/* Pattern Overlay */}
          {cardType && (
            <View style={styles.patternOverlay}>
              {getPattern()}
            </View>
          )}
          
          {/* Dark overlay for contrast */}
          <View style={styles.darkOverlay} />
          
          {/* Content */}
          <View style={styles.topSection}>
            <View style={styles.iconContainer}>
              {customIcon || icon}
            </View>
            {getDataVisualization()}
          </View>
          
          <View style={styles.content}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.description} numberOfLines={2}>
              {description}
            </Text>
          </View>
        </LinearGradient>
      </View>
    </AnimatedTouchable>
  );
};

