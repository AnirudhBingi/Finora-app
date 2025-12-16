import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import { adjustColorForDarkMode, adjustGradientForDarkMode } from '../utils/darkModeColors';
import type { ReliabilityScore } from '../types/community';

interface ReliabilityScoreHeaderProps {
  onPress?: () => void;
}

export default function ReliabilityScoreHeader({ onPress }: ReliabilityScoreHeaderProps) {
  const { colors, isDark } = useTheme();
  const { currentUser } = useProfileStore();
  const [reliabilityScore, setReliabilityScore] = useState<ReliabilityScore | null>(null);
  const [rank, setRank] = useState<number | null>(null);
  const [weeklyChange, setWeeklyChange] = useState<number>(0);
  const [nextBadge, setNextBadge] = useState<{ name: string; required: number } | null>(null);
  
  // Animation values
  const progressAnim = useState(new Animated.Value(0))[0];
  const glowAnim = useState(new Animated.Value(0))[0];

  useEffect(() => {
    loadReliabilityData();
    startGlowAnimation();
  }, [currentUser?.id]);

  const loadReliabilityData = async () => {
    if (!currentUser?.id) return;

    try {
      // Get reliability score
      const scoreData = await advancedFeaturesService.reliability.scores.get(currentUser.id);
      setReliabilityScore(scoreData);

      // Get all scores to calculate rank
      const allScores = await advancedFeaturesService.reliability.scores.getAll();
      const sortedScores = allScores.sort((a, b) => b.score - a.score);
      const userRank = sortedScores.findIndex(s => s.userId === currentUser.id) + 1;
      setRank(userRank || null);

      // Calculate weekly change (mock for now - would need historical data)
      setWeeklyChange(Math.floor(Math.random() * 10) - 2); // -2 to +7

      // Determine next badge
      if (scoreData) {
        if (scoreData.score < 75) {
          setNextBadge({ name: 'Reliable Member', required: 75 });
        } else if (scoreData.score < 85) {
          setNextBadge({ name: 'Trusted Member', required: 85 });
        } else if (scoreData.score < 90) {
          setNextBadge({ name: 'Super Reliable', required: 90 });
        } else if (scoreData.score < 95) {
          setNextBadge({ name: 'Elite Member', required: 95 });
        } else {
          setNextBadge({ name: 'Legend Status', required: 100 });
        }
      }

      // Animate progress bar
      if (scoreData) {
        Animated.spring(progressAnim, {
          toValue: scoreData.score,
          useNativeDriver: false,
          tension: 50,
          friction: 7,
        }).start();
      }
    } catch (error) {
      console.error('Error loading reliability data:', error);
    }
  };

  const startGlowAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const getScoreColor = (score: number) => {
    let baseColor: string;
    if (score >= 90) baseColor = '#10B981'; // Excellent - Green
    else if (score >= 75) baseColor = '#3B82F6'; // Good - Blue
    else if (score >= 60) baseColor = '#F59E0B'; // Fair - Orange
    else baseColor = '#EF4444'; // Poor - Red
    
    return adjustColorForDarkMode(baseColor, { isDark });
  };

  const getScoreGradient = (score: number): [string, string] => {
    let baseGradient: [string, string];
    if (score >= 90) baseGradient = ['#10B981', '#059669']; // Green gradient
    else if (score >= 75) baseGradient = ['#3B82F6', '#2563EB']; // Blue gradient
    else if (score >= 60) baseGradient = ['#F59E0B', '#D97706']; // Orange gradient
    else baseGradient = ['#EF4444', '#DC2626']; // Red gradient
    
    const adjusted = adjustGradientForDarkMode(baseGradient, isDark);
    return [adjusted[0], adjusted[1]];
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 75) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs Improvement';
  };

  const getRankEmoji = (rank: number | null) => {
    if (!rank) return '📊';
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    if (rank <= 10) return '🏆';
    if (rank <= 50) return '⭐';
    return '📈';
  };

  if (!reliabilityScore) {
    return (
      <View style={{
        marginHorizontal: 16,
        marginTop: 16,
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.border,
      }}>
        <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>
          Loading your reliability score...
        </Text>
      </View>
    );
  }

  const score = reliabilityScore.score;
  const scoreColor = getScoreColor(score);
  const scoreGradient = getScoreGradient(score);
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <Pressable onPress={onPress} style={{ marginHorizontal: 16, marginTop: 16 }}>
      <LinearGradient
        colors={scoreGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 16,
          padding: 16,
          shadowColor: scoreColor,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 5,
        }}
      >
        {/* Header Row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: 'white', marginRight: 8 }}>
              YOUR RELIABILITY SCORE
            </Text>
            <Pressable onPress={() => console.log('Info pressed')}>
              <Ionicons name="information-circle-outline" size={18} color="rgba(255,255,255,0.8)" />
            </Pressable>
          </View>
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.2)',
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 12,
          }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: 'white' }}>
              {getScoreLabel(score)}
            </Text>
          </View>
        </View>

        {/* Score Display */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text style={{ fontSize: 48, fontWeight: '800', color: 'white', lineHeight: 48 }}>
                {score}
              </Text>
              <Text style={{ fontSize: 24, fontWeight: '600', color: 'rgba(255,255,255,0.8)', marginLeft: 4 }}>
                /100
              </Text>
            </View>
          </View>

          {/* Rank Display */}
          {rank && (
            <View style={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderRadius: 12,
              alignItems: 'center',
            }}>
              <Text style={{ fontSize: 24, marginBottom: 4 }}>
                {getRankEmoji(rank)}
              </Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 2 }}>
                Rank
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: 'white' }}>
                #{rank}
              </Text>
              {weeklyChange !== 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Ionicons 
                    name={weeklyChange > 0 ? 'trending-up' : 'trending-down'} 
                    size={12} 
                    color={weeklyChange > 0 
                      ? adjustColorForDarkMode('#10B981', { isDark }) 
                      : adjustColorForDarkMode('#EF4444', { isDark })} 
                  />
                  <Text style={{ 
                    fontSize: 11, 
                    fontWeight: '600', 
                    color: weeklyChange > 0 
                      ? adjustColorForDarkMode('#10B981', { isDark })
                      : adjustColorForDarkMode('#EF4444', { isDark }),
                    marginLeft: 2
                  }}>
                    {weeklyChange > 0 ? '+' : ''}{weeklyChange}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Progress Bar */}
        <View style={{
          height: 8,
          backgroundColor: 'rgba(255,255,255,0.2)',
          borderRadius: 4,
          overflow: 'hidden',
          marginBottom: 12,
        }}>
          <Animated.View
            style={{
              height: '100%',
              width: progressWidth,
              backgroundColor: 'white',
              borderRadius: 4,
            }}
          />
        </View>

        {/* Component Scores */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
              Split Bills
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: 'white' }}>
                {reliabilityScore.splitBillScore}
              </Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginLeft: 2 }}>
                /100
              </Text>
            </View>
          </View>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
              Chores
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: 'white' }}>
                {reliabilityScore.choreScore}
              </Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginLeft: 2 }}>
                /100
              </Text>
            </View>
          </View>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
              Verified
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: 'white' }}>
                {reliabilityScore.verificationScore}
              </Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginLeft: 2 }}>
                /100
              </Text>
            </View>
          </View>
        </View>

        {/* Next Achievement */}
        {nextBadge && score < nextBadge.required && (
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.15)',
            borderRadius: 8,
            padding: 10,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
            <Ionicons name="trophy" size={16} color="white" style={{ marginRight: 8 }} />
            <Text style={{ fontSize: 12, color: 'white', flex: 1 }}>
              Next: <Text style={{ fontWeight: '700' }}>{nextBadge.name}</Text> ({nextBadge.required - score} points to go)
            </Text>
            <Ionicons name="arrow-forward" size={14} color="rgba(255,255,255,0.8)" />
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

