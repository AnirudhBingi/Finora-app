/**
 * Unified Financial Health Score Card Component
 * Displays the unified health score combining personal finance, billchop, goals, and savings
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import type { UnifiedHealthScore } from '../../types/analytics';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface UnifiedHealthScoreCardProps {
  healthScore: UnifiedHealthScore;
  onPress?: () => void;
  showDetails?: boolean;
}

export const UnifiedHealthScoreCard: React.FC<UnifiedHealthScoreCardProps> = ({
  healthScore,
  onPress,
  showDetails = true,
}) => {
  const { colors, isDark } = useTheme();
  
  const getHealthColor = () => {
    if (healthScore.overall >= 80) return '#10B981'; // Green
    if (healthScore.overall >= 65) return '#3B82F6'; // Blue
    if (healthScore.overall >= 50) return '#F59E0B'; // Yellow
    return '#EF4444'; // Red
  };
  
  const getTrendIcon = () => {
    switch (healthScore.trend) {
      case 'improving':
        return 'trending-up';
      case 'declining':
        return 'trending-down';
      default:
        return 'remove';
    }
  };
  
  const getTrendColor = () => {
    switch (healthScore.trend) {
      case 'improving':
        return '#10B981';
      case 'declining':
        return '#EF4444';
      default:
        return colors.textSecondary;
    }
  };
  
  const healthColor = getHealthColor();
  const trendIcon = getTrendIcon();
  const trendColor = getTrendColor();
  
  const CardContent = (
    <Animated.View entering={FadeInUp} style={styles.container}>
      <LinearGradient
        colors={isDark 
          ? [healthColor + 'CC', healthColor + '80']
          : [healthColor, healthColor + 'DD']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
              <Ionicons name="heart" size={24} color="white" />
            </View>
            <View>
              <Text style={styles.title}>Financial Health</Text>
              <Text style={styles.subtitle}>Unified Score</Text>
            </View>
          </View>
          <View style={[styles.trendContainer, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
            <Ionicons name={trendIcon as any} size={16} color="white" />
            <Text style={styles.trendText}>
              {healthScore.trend === 'improving' ? '+' : healthScore.trend === 'declining' ? '-' : ''}
              {healthScore.trendPercentage.toFixed(0)}%
            </Text>
          </View>
        </View>
        
        {/* Main Score */}
        <View style={styles.scoreContainer}>
          <Text style={styles.score}>{healthScore.overall}</Text>
          <Text style={styles.rating}>{healthScore.rating}</Text>
        </View>
        
        {/* Component Breakdown */}
        {showDetails && (
          <View style={styles.componentsContainer}>
            <View style={styles.componentRow}>
              <View style={styles.componentLabel}>
                <Ionicons name="wallet-outline" size={14} color="rgba(255,255,255,0.9)" />
                <Text style={styles.componentText}>Personal</Text>
              </View>
              <View style={styles.progressBarContainer}>
                <View style={[styles.progressBar, { width: `${healthScore.components.personalFinance}%` }]} />
              </View>
              <Text style={styles.componentScore}>{healthScore.components.personalFinance}</Text>
            </View>
            
            <View style={styles.componentRow}>
              <View style={styles.componentLabel}>
                <Ionicons name="people-outline" size={14} color="rgba(255,255,255,0.9)" />
                <Text style={styles.componentText}>Billchop</Text>
              </View>
              <View style={styles.progressBarContainer}>
                <View style={[styles.progressBar, { width: `${healthScore.components.billchop}%` }]} />
              </View>
              <Text style={styles.componentScore}>{healthScore.components.billchop}</Text>
            </View>
            
            <View style={styles.componentRow}>
              <View style={styles.componentLabel}>
                <Ionicons name="flag-outline" size={14} color="rgba(255,255,255,0.9)" />
                <Text style={styles.componentText}>Goals</Text>
              </View>
              <View style={styles.progressBarContainer}>
                <View style={[styles.progressBar, { width: `${healthScore.components.goals}%` }]} />
              </View>
              <Text style={styles.componentScore}>{healthScore.components.goals}</Text>
            </View>
            
            <View style={styles.componentRow}>
              <View style={styles.componentLabel}>
                <Ionicons name="trending-up-outline" size={14} color="rgba(255,255,255,0.9)" />
                <Text style={styles.componentText}>Savings</Text>
              </View>
              <View style={styles.progressBarContainer}>
                <View style={[styles.progressBar, { width: `${healthScore.components.savings}%` }]} />
              </View>
              <Text style={styles.componentScore}>{healthScore.components.savings}</Text>
            </View>
          </View>
        )}
        
        {/* Quick Factors */}
        {showDetails && healthScore.factors.strengths.length > 0 && (
          <View style={styles.factorsContainer}>
            <Text style={styles.factorsTitle}>Strengths</Text>
            {healthScore.factors.strengths.slice(0, 2).map((strength, index) => (
              <View key={index} style={styles.factorItem}>
                <Ionicons name="checkmark-circle" size={12} color="white" />
                <Text style={styles.factorText}>{strength}</Text>
              </View>
            ))}
          </View>
        )}
      </LinearGradient>
    </Animated.View>
  );
  
  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
        {CardContent}
      </TouchableOpacity>
    );
  }
  
  return CardContent;
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  gradient: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  subtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '700',
    color: 'white',
  },
  scoreContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  score: {
    fontSize: 56,
    fontWeight: '900',
    color: 'white',
    marginBottom: 4,
  },
  rating: {
    fontSize: 18,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.95)',
  },
  componentsContainer: {
    gap: 12,
    marginBottom: 16,
  },
  componentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  componentLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: 80,
  },
  componentText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },
  progressBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: 'white',
    borderRadius: 4,
  },
  componentScore: {
    fontSize: 14,
    fontWeight: '700',
    color: 'white',
    width: 35,
    textAlign: 'right',
  },
  factorsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  factorsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 8,
  },
  factorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  factorText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
    flex: 1,
  },
});

