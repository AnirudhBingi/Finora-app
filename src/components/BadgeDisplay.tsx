import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import TrustBadge, { BadgeType } from './TrustBadge';

interface BadgeInfo {
  type: BadgeType;
  earned: boolean;
  progress?: number; // 0-100 for locked badges
  requirement?: string; // What's needed to unlock
}

interface BadgeDisplayProps {
  badges: BadgeInfo[];
  compact?: boolean;
  onBadgePress?: (badge: BadgeInfo) => void;
}

export default function BadgeDisplay({ badges, compact = false, onBadgePress }: BadgeDisplayProps) {
  const { colors } = useTheme();

  const earnedBadges = badges.filter(b => b.earned);
  const lockedBadges = badges.filter(b => !b.earned);

  if (compact) {
    // Compact mode - horizontal scroll
    return (
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{
            fontSize: 16,
            fontWeight: '700',
            color: colors.textPrimary,
          }}>
            Badges {earnedBadges.length > 0 && `(${earnedBadges.length})`}
          </Text>
          {lockedBadges.length > 0 && (
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
              {lockedBadges.length} more to unlock
            </Text>
          )}
        </View>
        
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12 }}
        >
          {earnedBadges.map((badge, index) => (
            <Animated.View key={`earned-${badge.type}-${index}`} entering={FadeIn.delay(index * 50)}>
              <Pressable onPress={() => onBadgePress?.(badge)}>
                <TrustBadge type={badge.type} size="large" showLabel />
              </Pressable>
            </Animated.View>
          ))}
          {lockedBadges.slice(0, 3).map((badge, index) => (
            <Animated.View 
              key={`locked-${badge.type}-${index}`} 
              entering={FadeIn.delay((earnedBadges.length + index) * 50)}
            >
              <Pressable onPress={() => onBadgePress?.(badge)}>
                <View style={{ opacity: 0.3 }}>
                  <TrustBadge type={badge.type} size="large" showLabel />
                </View>
                {badge.progress !== undefined && (
                  <View style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    backgroundColor: colors.surface,
                    borderRadius: 8,
                    padding: 4,
                  }}>
                    <View style={{
                      height: 4,
                      backgroundColor: colors.surfaceVariant,
                      borderRadius: 2,
                      overflow: 'hidden',
                    }}>
                      <View style={{
                        width: `${badge.progress}%`,
                        height: '100%',
                        backgroundColor: colors.primary,
                      }} />
                    </View>
                    <Text style={{
                      fontSize: 9,
                      color: colors.textSecondary,
                      textAlign: 'center',
                      marginTop: 2,
                    }}>
                      {badge.progress}%
                    </Text>
                  </View>
                )}
              </Pressable>
            </Animated.View>
          ))}
        </ScrollView>
      </View>
    );
  }

  // Full mode - grid layout
  return (
    <View>
      {/* Earned Badges */}
      {earnedBadges.length > 0 && (
        <View style={{ marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="trophy" size={20} color="#F59E0B" style={{ marginRight: 8 }} />
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
            }}>
              Earned Badges ({earnedBadges.length})
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {earnedBadges.map((badge, index) => (
              <Animated.View 
                key={`earned-${badge.type}-${index}`} 
                entering={FadeIn.delay(index * 100)}
              >
                <Pressable
                  onPress={() => onBadgePress?.(badge)}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    padding: 16,
                    alignItems: 'center',
                    minWidth: 110,
                    borderWidth: 1,
                    borderColor: colors.border,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 4,
                    elevation: 2,
                  }}
                >
                  <TrustBadge type={badge.type} size="large" />
                  <View style={{ height: 8 }} />
                  <TrustBadge type={badge.type} size="medium" showLabel />
                </Pressable>
              </Animated.View>
            ))}
          </View>
        </View>
      )}

      {/* Locked Badges */}
      {lockedBadges.length > 0 && (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="lock-closed" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
            }}>
              Locked Badges ({lockedBadges.length})
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {lockedBadges.map((badge, index) => (
              <Animated.View 
                key={`locked-${badge.type}-${index}`} 
                entering={FadeIn.delay((earnedBadges.length + index) * 100)}
              >
                <Pressable
                  onPress={() => onBadgePress?.(badge)}
                  style={{
                    backgroundColor: colors.surfaceVariant,
                    borderRadius: 12,
                    padding: 16,
                    alignItems: 'center',
                    minWidth: 110,
                    borderWidth: 1,
                    borderColor: colors.border,
                    opacity: 0.6,
                  }}
                >
                  <View style={{ opacity: 0.4 }}>
                    <TrustBadge type={badge.type} size="large" />
                  </View>
                  <View style={{ height: 8 }} />
                  <View style={{ opacity: 0.4 }}>
                    <TrustBadge type={badge.type} size="medium" showLabel />
                  </View>

                  {/* Progress Bar */}
                  {badge.progress !== undefined && (
                    <View style={{ width: '100%', marginTop: 8 }}>
                      <View style={{
                        height: 6,
                        backgroundColor: colors.surface,
                        borderRadius: 3,
                        overflow: 'hidden',
                      }}>
                        <LinearGradient
                          colors={['#3B82F6', '#8B5CF6']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={{
                            width: `${badge.progress}%`,
                            height: '100%',
                          }}
                        />
                      </View>
                      <Text style={{
                        fontSize: 10,
                        color: colors.textSecondary,
                        textAlign: 'center',
                        marginTop: 4,
                      }}>
                        {badge.progress}% Complete
                      </Text>
                    </View>
                  )}

                  {/* Requirement */}
                  {badge.requirement && (
                    <Text style={{
                      fontSize: 10,
                      color: colors.textSecondary,
                      textAlign: 'center',
                      marginTop: 6,
                    }}>
                      {badge.requirement}
                    </Text>
                  )}
                </Pressable>
              </Animated.View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

// Helper function to determine which badges a user should have
export function getUserBadgeInfo(reliabilityScore: number | null, verificationStatus: {
  phoneVerified?: boolean;
  emailVerified?: boolean;
  idVerified?: boolean;
}, metrics?: {
  splitBillScore: number;
  choreScore: number;
  totalSplits: number;
  totalChores: number;
}): BadgeInfo[] {
  const badges: BadgeInfo[] = [];

  // Verification badges
  badges.push({
    type: 'phone-verified',
    earned: verificationStatus.phoneVerified || false,
    progress: verificationStatus.phoneVerified ? 100 : 0,
    requirement: 'Verify your phone number',
  });

  badges.push({
    type: 'email-verified',
    earned: verificationStatus.emailVerified || false,
    progress: verificationStatus.emailVerified ? 100 : 0,
    requirement: 'Verify your email address',
  });

  badges.push({
    type: 'id-verified',
    earned: verificationStatus.idVerified || false,
    progress: verificationStatus.idVerified ? 100 : 0,
    requirement: 'Verify your ID',
  });

  // Score-based badges
  if (reliabilityScore !== null) {
    badges.push({
      type: 'super-reliable',
      earned: reliabilityScore >= 90,
      progress: Math.min(100, (reliabilityScore / 90) * 100),
      requirement: 'Reach 90 reliability score',
    });

    badges.push({
      type: 'elite',
      earned: reliabilityScore >= 95,
      progress: Math.min(100, (reliabilityScore / 95) * 100),
      requirement: 'Reach 95 reliability score',
    });
  }

  // Activity-based badges
  if (metrics) {
    badges.push({
      type: 'payment-pro',
      earned: metrics.splitBillScore >= 95,
      progress: Math.min(100, (metrics.splitBillScore / 95) * 100),
      requirement: 'Reach 95 split bill score',
    });

    badges.push({
      type: 'chore-master',
      earned: metrics.choreScore >= 95,
      progress: Math.min(100, (metrics.choreScore / 95) * 100),
      requirement: 'Reach 95 chore score',
    });

    badges.push({
      type: 'community-hero',
      earned: metrics.totalSplits >= 50 && metrics.totalChores >= 50,
      progress: Math.min(100, ((metrics.totalSplits + metrics.totalChores) / 100) * 100),
      requirement: '50+ splits and 50+ chores',
    });

    badges.push({
      type: 'veteran',
      earned: false, // Would check account age
      progress: 0,
      requirement: 'Be a member for 1+ year',
    });
  }

  return badges;
}

