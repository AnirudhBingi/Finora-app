import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import type { ReliabilityScore } from '../types/community';
import Animated, { 
  FadeInUp,
  FadeOutUp,
  SlideInUp,
  SlideOutUp
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

interface ReliabilityScoreDisplayProps {
  score: ReliabilityScore;
  size?: 'small' | 'medium' | 'large';
  showBreakdown?: boolean;
  onPress?: () => void;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function ReliabilityScoreDisplay({ 
  score, 
  size = 'medium', 
  showBreakdown = false,
  onPress 
}: ReliabilityScoreDisplayProps) {
  const { colors, isDark } = useTheme();
  // Size configurations
  const sizeConfig = {
    small: { container: 80, circle: 60, stroke: 4, fontSize: 14, iconSize: 16 },
    medium: { container: 120, circle: 90, stroke: 6, fontSize: 18, iconSize: 20 },
    large: { container: 160, circle: 120, stroke: 8, fontSize: 24, iconSize: 24 }
  };
  
  const config = sizeConfig[size];
  const radius = (config.circle - config.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  
  // Static progress calculation (no animation for v2 compatibility)
  const progressValue = score.score / 100;
  const strokeDashoffset = circumference * (1 - progressValue);

  const getScoreColor = (scoreValue: number) => {
    if (scoreValue >= 90) return '#10B981';
    if (scoreValue >= 80) return '#3B82F6';
    if (scoreValue >= 70) return '#F59E0B';
    if (scoreValue >= 60) return '#EF4444';
    return '#DC2626';
  };

  const getScoreIcon = (level: string) => {
    switch (level) {
      case 'excellent': return 'shield-checkmark';
      case 'good': return 'thumbs-up';
      case 'fair': return 'thumbs-up-outline';
      case 'poor': return 'warning';
      case 'very_poor': return 'close-circle';
      default: return 'help-circle';
    }
  };

  const scoreColor = getScoreColor(score.score);
  const scoreLevel =
    score.score >= 90 ? 'excellent' :
    score.score >= 75 ? 'good' :
    score.score >= 60 ? 'fair' :
    score.score >= 45 ? 'poor' : 'very_poor';
  const scoreIcon = getScoreIcon(scoreLevel);

  const getScoreDescription = (value: number) => {
    if (value >= 90) return 'Outstanding reliability across expenses and chores';
    if (value >= 75) return 'Consistently dependable roommate';
    if (value >= 60) return 'Generally reliable with room to improve';
    return 'Build more consistency with shared responsibilities';
  };

  const renderCircularProgress = () => (
    <View style={{ 
      width: config.container, 
      height: config.container, 
      alignItems: 'center', 
      justifyContent: 'center' 
    }}>
      <Svg width={config.circle} height={config.circle} style={{ position: 'absolute' }}>
        {/* Background circle */}
        <Circle
          cx={config.circle / 2}
          cy={config.circle / 2}
          r={radius}
          stroke={isDark ? '#374151' : '#E5E7EB'}
          strokeWidth={config.stroke}
          fill="transparent"
        />
        {/* Progress circle */}
        <AnimatedCircle
          cx={config.circle / 2}
          cy={config.circle / 2}
          r={radius}
          stroke={scoreColor}
          strokeWidth={config.stroke}
          fill="transparent"
          strokeDasharray={circumference}
          strokeLinecap="round"
          transform={`rotate(-90 ${config.circle / 2} ${config.circle / 2})`}
          strokeDashoffset={strokeDashoffset}
        />
      </Svg>
      
      {/* Score content */}
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{
          fontSize: config.fontSize,
          fontWeight: '700',
          color: scoreColor,
          marginBottom: 2
        }}>
          {score.score}
        </Text>
        <Ionicons 
          name={scoreIcon as keyof typeof Ionicons.glyphMap} 
          size={config.iconSize} 
          color={scoreColor} 
        />
      </View>
    </View>
  );

  const renderBreakdown = () => (
    <View style={{ marginTop: 16 }}>
      {/* Split Expense Breakdown */}
      <View style={{ marginBottom: 16 }}>
        <Text style={{
          fontSize: 16,
          fontWeight: '600',
          color: colors.textPrimary,
          marginBottom: 8
        }}>
          Split Expenses ({score.splitBillScore}/100)
        </Text>
        
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Settlement Timeliness</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: '#10B981'
              }} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
                {score.splitBillMetrics.settlementTimeliness.toFixed(1)}
              </Text>
            </View>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Payment Consistency</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: '#3B82F6'
              }} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
                {score.splitBillMetrics.paymentConsistency.toFixed(1)}
              </Text>
            </View>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Dispute Resolution</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: '#8B5CF6'
              }} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
                {score.splitBillMetrics.disputeResolutionRate.toFixed(1)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Chore Breakdown */}
      <View>
        <Text style={{
          fontSize: 16,
          fontWeight: '600',
          color: colors.textPrimary,
          marginBottom: 8
        }}>
          Chores ({score.choreScore}/100)
        </Text>
        
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Task Completion</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: '#F59E0B'
              }} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
                {score.choreMetrics.completionRate.toFixed(1)}
              </Text>
            </View>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Punctuality</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: '#EF4444'
              }} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
                {score.choreMetrics.punctualityScore.toFixed(1)}
              </Text>
            </View>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Quality Score</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: '#6B7280'
              }} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>
                {score.choreMetrics.qualityScore.toFixed(1)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  const renderQuickStats = () => (
    <View style={{ 
      flexDirection: 'row', 
      justifyContent: 'space-around', 
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border
    }}>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
          {score.splitBillMetrics.totalSplitExpenses}
        </Text>
        <Text style={{ fontSize: 10, color: colors.textSecondary }}>Splits</Text>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
          {score.choreMetrics.completedGroupChores}
        </Text>
        <Text style={{ fontSize: 10, color: colors.textSecondary }}>Tasks</Text>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
          {(() => {
            if (score.splitBillMetrics.totalSplitExpenses <= 0) {
              return 0;
            }
            const settlementRate =
              (score.splitBillMetrics.onTimeSettlements / score.splitBillMetrics.totalSplitExpenses) * 100;
            return Math.round(settlementRate);
          })()}%
        </Text>
        <Text style={{ fontSize: 10, color: colors.textSecondary }}>Settled</Text>
      </View>
    </View>
  );

  const content = (
    <View style={{
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center'
    }}>
      {/* Main Score Display */}
      <View style={{ alignItems: 'center' }}>
        {renderCircularProgress()}
        
        <Text style={{
          fontSize: 16,
          fontWeight: '600',
          color: colors.textPrimary,
          marginTop: 12,
          textAlign: 'center'
        }}>
          {getScoreDescription(score.score)}
        </Text>
        
        <Text style={{
          fontSize: 12,
          color: colors.textSecondary,
          marginTop: 4,
          textAlign: 'center'
        }}>
          Last updated: {score.lastUpdated.toLocaleDateString()}
        </Text>
      </View>

      {/* Quick Stats */}
      {renderQuickStats()}

      {/* Detailed Breakdown */}
      {showBreakdown && renderBreakdown()}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={{ margin: 8 }}>
        {content}
      </Pressable>
    );
  }

  return <View style={{ margin: 8 }}>{content}</View>;
}
