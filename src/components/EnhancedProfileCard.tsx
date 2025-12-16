import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { ReliabilityScore, User } from '../types';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import TrustBadge, { BadgeRow, getUserBadges, BadgeType } from './TrustBadge';
// ✅ Uses advancedFeaturesService facade to keep reliability logic centralized

interface EnhancedProfileCardProps {
  userId: string;
  compact?: boolean; // Compact mode for list views
  onPress?: () => void;
  showActions?: boolean; // Show action buttons
  onAddFriend?: () => void;
  onMessage?: () => void;
}

export default function EnhancedProfileCard({
  userId,
  compact = false,
  onPress,
  showActions = false,
  onAddFriend,
  onMessage,
}: EnhancedProfileCardProps) {
  const { colors } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [reliabilityScore, setReliabilityScore] = useState<ReliabilityScore | null>(null);
  const [rank, setRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, [userId]);

  const loadUserData = async () => {
    try {
      const { useProfileStore } = await import('../state/stores/useProfileStore');
      
      // Get user data
      const userData = await useProfileStore.getState().getUserById(userId);
      setUser(userData);

      // Get reliability score
      const scoreData = await advancedFeaturesService.reliability.scores.get(userId);
      setReliabilityScore(scoreData);

      // Get rank
      const allScores = await advancedFeaturesService.reliability.scores.getAll();
      const sortedScores = allScores.sort((a, b) => b.score - a.score);
      const userRank = sortedScores.findIndex(s => s.userId === userId) + 1;
      setRank(userRank || null);

      setLoading(false);
    } catch (error) {
      console.error('Error loading user data:', error);
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return '#10B981';
    if (score >= 75) return '#3B82F6';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const getRankEmoji = (rank: number | null) => {
    if (!rank) return '📊';
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    if (rank <= 10) return '🏆';
    return '⭐';
  };

  if (loading || !user || !reliabilityScore) {
    return (
      <View style={{
        backgroundColor: colors.card,
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.border,
      }}>
        <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>
          Loading profile...
        </Text>
      </View>
    );
  }

  const score = reliabilityScore.score;
  const scoreColor = getScoreColor(score);
  // Map verificationStatus to the format expected by getUserBadges
  const verificationFlags = {
    phoneVerified: reliabilityScore.verificationStatus.securityBadges.includes('phone-verified') || reliabilityScore.verificationStatus.verificationLevel === 'verified' || reliabilityScore.verificationStatus.verificationLevel === 'premium',
    emailVerified: reliabilityScore.verificationStatus.securityBadges.includes('email-verified') || reliabilityScore.verificationStatus.verificationLevel === 'verified' || reliabilityScore.verificationStatus.verificationLevel === 'premium',
    idVerified: reliabilityScore.verificationStatus.securityBadges.includes('id-verified') || reliabilityScore.verificationStatus.verificationLevel === 'premium',
  };
  const badges = getUserBadges(score, verificationFlags);

  // Add achievement badges based on score and metrics
  const achievementBadges: BadgeType[] = [...badges];
  if (score >= 95) achievementBadges.push('elite');
  if (score >= 90) achievementBadges.push('super-reliable');
  if (reliabilityScore.splitBillScore >= 95) achievementBadges.push('payment-pro');
  if (reliabilityScore.choreScore >= 95) achievementBadges.push('chore-master');
  if (rank && rank <= 10) achievementBadges.push('top-10');

  // Compact mode for list views
  if (compact) {
    return (
      <Pressable
        onPress={onPress}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.card,
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: colors.border,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 4,
          elevation: 2,
        }}
      >
        {/* Avatar with Score Ring */}
        <View style={{ marginRight: 12, position: 'relative' }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: scoreColor + '20',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: scoreColor,
          }}>
            {user.profilePicture ? (
              <Image
                source={{ uri: user.profilePicture }}
                style={{ width: 44, height: 44, borderRadius: 22 }}
              />
            ) : (
              <Text style={{ fontSize: 18, fontWeight: '600', color: scoreColor }}>
                {user.name.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          {/* Score Badge */}
          <View style={{
            position: 'absolute',
            bottom: -4,
            right: -4,
            backgroundColor: scoreColor,
            borderRadius: 10,
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderWidth: 2,
            borderColor: colors.card,
          }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: 'white' }}>
              {score}
            </Text>
          </View>
        </View>

        {/* User Info */}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '700',
              color: colors.textPrimary,
              marginRight: 6,
            }}>
              {user.name}
            </Text>
            <BadgeRow badges={achievementBadges} size="small" maxVisible={2} />
          </View>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            ⭐ {score}/100 • {rank ? `Rank #${rank}` : 'Unranked'}
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </Pressable>
    );
  }

  // Full card mode
  return (
    <Animated.View entering={FadeInUp}>
      <Pressable
        onPress={onPress}
        style={{
          backgroundColor: colors.card,
          borderRadius: 16,
          padding: 20,
          borderWidth: 1,
          borderColor: colors.border,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }}
      >
        {/* Header Row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          {/* Avatar with Gradient Ring */}
          <View style={{ marginRight: 16, position: 'relative' }}>
            <LinearGradient
              colors={[scoreColor, scoreColor + '80']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                padding: 3,
                shadowColor: scoreColor,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 5,
              }}
            >
              <View style={{
                width: '100%',
                height: '100%',
                borderRadius: 37,
                backgroundColor: colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}>
                {user.profilePicture ? (
                  <Image
                    source={{ uri: user.profilePicture }}
                    style={{ width: '100%', height: '100%', borderRadius: 37 }}
                  />
                ) : (
                  <Text style={{ fontSize: 32, fontWeight: '700', color: scoreColor }}>
                    {user.name.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
            </LinearGradient>
            
            {/* Rank Badge */}
            {rank && rank <= 10 && (
              <View style={{
                position: 'absolute',
                top: -4,
                right: -4,
                backgroundColor: '#F59E0B',
                borderRadius: 14,
                width: 28,
                height: 28,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: colors.card,
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.4,
                shadowRadius: 4,
                elevation: 4,
              }}>
                <Text style={{ fontSize: 14 }}>
                  {getRankEmoji(rank)}
                </Text>
              </View>
            )}
          </View>

          {/* User Info */}
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 20,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 4,
            }}>
              {user.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginRight: 8 }}>
                ⭐ {score}/100
              </Text>
              {rank && (
                <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                  • Rank #{rank}
                </Text>
              )}
            </View>
            {/* Badges */}
            <BadgeRow badges={achievementBadges} size="small" maxVisible={4} />
          </View>
        </View>

        {/* Trust Metrics - 3 Column Grid */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          <View style={{
            flex: 1,
            backgroundColor: colors.surfaceVariant,
            borderRadius: 12,
            padding: 12,
            alignItems: 'center',
          }}>
            <Ionicons name="cash" size={20} color="#3B82F6" style={{ marginBottom: 4 }} />
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 2,
            }}>
              {reliabilityScore.splitBillScore}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, textAlign: 'center' }}>
              Split Bills
            </Text>
          </View>
          
          <View style={{
            flex: 1,
            backgroundColor: colors.surfaceVariant,
            borderRadius: 12,
            padding: 12,
            alignItems: 'center',
          }}>
            <Ionicons name="checkbox" size={20} color="#10B981" style={{ marginBottom: 4 }} />
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 2,
            }}>
              {reliabilityScore.choreScore}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, textAlign: 'center' }}>
              Chores
            </Text>
          </View>
          
          <View style={{
            flex: 1,
            backgroundColor: colors.surfaceVariant,
            borderRadius: 12,
            padding: 12,
            alignItems: 'center',
          }}>
            <Ionicons name="shield-checkmark" size={20} color="#8B5CF6" style={{ marginBottom: 4 }} />
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 2,
            }}>
              {reliabilityScore.verificationScore}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, textAlign: 'center' }}>
              Verified
            </Text>
          </View>
        </View>

        {/* Activity Statistics */}
        <View style={{
          backgroundColor: colors.surfaceVariant,
          borderRadius: 12,
          padding: 12,
          marginBottom: 16,
        }}>
          <Text style={{
            fontSize: 13,
            fontWeight: '600',
            color: colors.textSecondary,
            marginBottom: 8,
          }}>
            Activity Statistics
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="git-branch" size={14} color={colors.textSecondary} />
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginLeft: 4 }}>
                {reliabilityScore.splitBillMetrics.totalSplitExpenses} splits
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="checkbox-outline" size={14} color={colors.textSecondary} />
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginLeft: 4 }}>
                {reliabilityScore.choreMetrics.totalGroupChores} chores
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginLeft: 4 }}>
                {reliabilityScore.splitBillMetrics.averageSettlementDays}d avg settlement
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="checkmark-done" size={14} color={colors.success} />
              <Text style={{ fontSize: 12, color: colors.success, marginLeft: 4, fontWeight: '600' }}>
                {reliabilityScore.splitBillMetrics.paymentConsistency}% on-time
              </Text>
            </View>
          </View>
        </View>

        {/* Key Highlights */}
        <View style={{
          backgroundColor: scoreColor + '10',
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: scoreColor + '30',
          marginBottom: showActions ? 16 : 0,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Ionicons name="star" size={16} color={scoreColor} />
            <Text style={{
              fontSize: 13,
              fontWeight: '600',
              color: scoreColor,
              marginLeft: 6,
            }}>
              Key Strengths
            </Text>
          </View>
          <View style={{ gap: 4 }}>
            {reliabilityScore.splitBillMetrics.paymentConsistency >= 90 && (
              <Text style={{ fontSize: 12, color: colors.textPrimary }}>
                • {reliabilityScore.splitBillMetrics.paymentConsistency}% payment consistency
              </Text>
            )}
            {reliabilityScore.choreMetrics.completionRate >= 90 && (
              <Text style={{ fontSize: 12, color: colors.textPrimary }}>
                • {reliabilityScore.choreMetrics.completionRate}% chore completion rate
              </Text>
            )}
            {verificationFlags.phoneVerified && 
             verificationFlags.emailVerified &&
             verificationFlags.idVerified && (
              <Text style={{ fontSize: 12, color: colors.textPrimary }}>
                • Fully verified member
              </Text>
            )}
            {reliabilityScore.splitBillMetrics.averageSettlementDays < 3 && (
              <Text style={{ fontSize: 12, color: colors.textPrimary }}>
                • Lightning-fast settlements ({reliabilityScore.splitBillMetrics.averageSettlementDays}d avg)
              </Text>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        {showActions && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {onAddFriend && (
              <Pressable
                onPress={onAddFriend}
                style={{
                  flex: 1,
                  backgroundColor: colors.primary,
                  paddingVertical: 12,
                  borderRadius: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: colors.primary,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                <Ionicons name="person-add" size={16} color="white" />
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: 'white',
                  marginLeft: 6,
                }}>
                  Add Friend
                </Text>
              </Pressable>
            )}
            {onMessage && (
              <Pressable
                onPress={onMessage}
                style={{
                  flex: 1,
                  backgroundColor: colors.success,
                  paddingVertical: 12,
                  borderRadius: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: colors.success,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                <Ionicons name="chatbubble" size={16} color="white" />
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: 'white',
                  marginLeft: 6,
                }}>
                  Message
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

