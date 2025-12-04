import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { useAuthStore } from '../state/useAuthStore';
import { RootStackParamList, ReliabilityScore } from '../types';
import { UnifiedCommunityService } from '../services/UnifiedCommunityService';
import TrustBadge, { BadgeRow, getUserBadges } from '../components/TrustBadge';
import { adjustColorForDarkMode, adjustGradientForDarkMode, getPresetColor } from '../utils/darkModeColors';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type TimeFilter = 'week' | 'month' | 'all';
type CategoryFilter = 'overall' | 'splitBill' | 'chore' | 'verification';

export default function LeaderboardScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);
  
  // Filters
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('week');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('overall');
  
  // Data
  const [leaderboard, setLeaderboard] = useState<ReliabilityScore[]>([]);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboardData();
  }, [timeFilter, categoryFilter]);

  const loadLeaderboardData = async () => {
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const allScores = await communityService.getAllReliabilityScores();

      // Sort by selected category
      let sorted = [...allScores];
      switch (categoryFilter) {
        case 'splitBill':
          sorted.sort((a, b) => b.splitBillScore - a.splitBillScore);
          break;
        case 'chore':
          sorted.sort((a, b) => b.choreScore - a.choreScore);
          break;
        case 'verification':
          sorted.sort((a, b) => b.verificationScore - a.verificationScore);
          break;
        default: // overall
          sorted.sort((a, b) => b.score - a.score);
      }

      setLeaderboard(sorted);

      // Find user's rank
      if (currentUser?.id) {
        const rank = sorted.findIndex(s => s.userId === currentUser.id) + 1;
        setUserRank(rank || null);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadLeaderboardData();
    setRefreshing(false);
  };

  const getRankEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    if (rank <= 10) return '🏆';
    return '⭐';
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return '#10B981'; // Excellent
    if (score >= 75) return '#3B82F6'; // Good
    if (score >= 60) return '#F59E0B'; // Fair
    return '#EF4444'; // Poor
  };

  const getScore = (user: ReliabilityScore) => {
    switch (categoryFilter) {
      case 'splitBill': return user.splitBillScore;
      case 'chore': return user.choreScore;
      case 'verification': return user.verificationScore;
      default: return user.score;
    }
  };

  const getCategoryLabel = () => {
    switch (categoryFilter) {
      case 'splitBill': return 'Split Bills';
      case 'chore': return 'Chores';
      case 'verification': return 'Verification';
      default: return 'Overall';
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="🏆 Leaderboard"
        subtitle="Top reliable community members"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />

      {/* Time Filters */}
      <Animated.View entering={FadeInUp} style={{ marginTop: 24, marginHorizontal: 16 }}>
        <View style={{
          flexDirection: 'row',
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 4,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 4,
          elevation: 2,
        }}>
          {(['week', 'month', 'all'] as TimeFilter[]).map((filter) => (
            <Pressable
              key={filter}
              onPress={() => setTimeFilter(filter)}
              style={{
                flex: 1,
                paddingVertical: 10,
                paddingHorizontal: 8,
                borderRadius: 8,
                backgroundColor: timeFilter === filter ? colors.primary : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: timeFilter === filter ? '700' : '600',
                color: timeFilter === filter ? 'white' : colors.textSecondary,
              }}>
                {filter === 'week' ? 'This Week' : filter === 'month' ? 'This Month' : 'All Time'}
              </Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      {/* Category Filters */}
      <Animated.View entering={FadeInUp.delay(100)} style={{ marginTop: 16, marginHorizontal: 16 }}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {[
            { key: 'overall', label: 'Overall', icon: 'trophy' },
            { key: 'splitBill', label: 'Split Bills', icon: 'cash' },
            { key: 'chore', label: 'Chores', icon: 'checkbox' },
            { key: 'verification', label: 'Verified', icon: 'shield-checkmark' },
          ].map((category) => (
            <Pressable
              key={category.key}
              onPress={() => setCategoryFilter(category.key as CategoryFilter)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                paddingHorizontal: 14,
                borderRadius: 20,
                backgroundColor: categoryFilter === category.key ? colors.primary + '20' : colors.surfaceVariant,
                borderWidth: categoryFilter === category.key ? 2 : 1,
                borderColor: categoryFilter === category.key ? colors.primary : colors.border,
              }}
            >
              <Ionicons 
                name={category.icon as keyof typeof Ionicons.glyphMap} 
                size={16} 
                color={categoryFilter === category.key ? colors.primary : colors.textSecondary} 
              />
              <Text style={{
                fontSize: 13,
                fontWeight: categoryFilter === category.key ? '700' : '600',
                color: categoryFilter === category.key ? colors.primary : colors.textSecondary,
                marginLeft: 6,
              }}>
                {category.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* User's Rank Card (if not in top 10) */}
        {userRank && userRank > 10 && (
          <Animated.View entering={FadeInDown.delay(200)} style={{ marginTop: 24, marginHorizontal: 16 }}>
            <LinearGradient
              colors={adjustGradientForDarkMode(['#6366F1', '#8B5CF6'], isDark)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 12,
                padding: 16,
                shadowColor: adjustColorForDarkMode('#6366F1', { isDark }),
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: isDark ? 0.4 : 0.3,
                shadowRadius: 8,
                elevation: 5,
              }}
            >
              <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 8 }}>
                YOUR RANK
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 40, marginRight: 12 }}>
                    {getRankEmoji(userRank)}
                  </Text>
                  <View>
                    <Text style={{ fontSize: 24, fontWeight: '800', color: 'white' }}>
                      #{userRank}
                    </Text>
                    <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>
                      out of {leaderboard.length}
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: 'white' }}>
                    {leaderboard[userRank - 1] ? getScore(leaderboard[userRank - 1]) : 0}
                  </Text>
                  <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>
                    points
                  </Text>
                </View>
              </View>
              {userRank > 10 && (
                <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 12, fontStyle: 'italic' }}>
                  💡 {userRank - 10} more points to reach Top 10!
                </Text>
              )}
            </LinearGradient>
          </Animated.View>
        )}

        {/* Leaderboard Title */}
        <Animated.View entering={FadeInUp.delay(300)} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <Text style={{
            fontSize: 20,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 4,
          }}>
            Top 10 - {getCategoryLabel()}
          </Text>
          <Text style={{
            fontSize: 14,
            color: colors.textSecondary,
            marginBottom: 16,
          }}>
            Most reliable members in the community
          </Text>
        </Animated.View>

        {/* Leaderboard List */}
        {leaderboard.slice(0, 50).map((user, index) => {
          const rank = index + 1;
          const score = getScore(user);
          const scoreColor = getScoreColor(score);
          const isCurrentUser = user.userId === currentUser?.id;
          const isTopThree = rank <= 3;
          const badges = getUserBadges(user.score, user.verificationStatus);

          return (
            <Animated.View
              key={user.userId}
              entering={FadeInUp.delay(350 + index * 50)}
              style={{ marginHorizontal: 16, marginBottom: 12 }}
            >
              <Pressable
                onPress={() => navigation.navigate('UserProfile', { userId: user.userId })}
                style={{
                  backgroundColor: isCurrentUser ? colors.primary + '10' : colors.card,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: isCurrentUser ? 2 : 1,
                  borderColor: isCurrentUser ? colors.primary : colors.border,
                  shadowColor: isTopThree ? getPresetColor('warning', isDark) : '#000',
                  shadowOffset: { width: 0, height: isTopThree ? 4 : 2 },
                  shadowOpacity: isTopThree ? 0.3 : 0.1,
                  shadowRadius: isTopThree ? 8 : 4,
                  elevation: isTopThree ? 5 : 3,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {/* Rank */}
                  <View style={{ width: 40, alignItems: 'center', marginRight: 12 }}>
                    <Text style={{ fontSize: 28 }}>
                      {getRankEmoji(rank)}
                    </Text>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '800',
                      color: isTopThree ? getPresetColor('warning', isDark) : colors.textPrimary,
                      marginTop: 2,
                    }}>
                      #{rank}
                    </Text>
                  </View>

                  {/* Avatar */}
                  <View style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: scoreColor + '20',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                    borderWidth: 2,
                    borderColor: scoreColor,
                  }}>
                    <Text style={{
                      fontSize: 18,
                      fontWeight: '600',
                      color: scoreColor,
                    }}>
                      {user.userName.charAt(0).toUpperCase()}
                    </Text>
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
                        {isCurrentUser ? 'YOU' : user.userName}
                      </Text>
                      <BadgeRow badges={badges.slice(0, 2)} size="small" />
                    </View>
                    
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        Split: {user.splitBillScore}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        •
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        Chore: {user.choreScore}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        •
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        {user.splitBillMetrics.totalSplitExpenses + user.choreMetrics.totalGroupChores} activities
                      </Text>
                    </View>

                    {/* User Quote or Achievement */}
                    {isTopThree && (
                      <Text style={{
                        fontSize: 12,
                        color: colors.textSecondary,
                        fontStyle: 'italic',
                        marginTop: 4,
                      }}>
                        "{rank === 1 ? 'Always on time with payments!' : rank === 2 ? 'Consistency is my strength' : 'Helping the community grow'}"
                      </Text>
                    )}
                  </View>

                  {/* Score Display */}
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{
                      fontSize: 24,
                      fontWeight: '800',
                      color: scoreColor,
                      marginBottom: 4,
                    }}>
                      {score}
                    </Text>
                    <View style={{
                      backgroundColor: scoreColor + '20',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 10,
                    }}>
                      <Text style={{
                        fontSize: 10,
                        fontWeight: '600',
                        color: scoreColor,
                      }}>
                        {score >= 90 ? 'Elite' : score >= 75 ? 'Great' : score >= 60 ? 'Good' : 'Fair'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Action Buttons for Top 3 */}
                {isTopThree && !isCurrentUser && (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                    <Pressable
                      style={{
                        flex: 1,
                        backgroundColor: colors.primary,
                        paddingVertical: 8,
                        paddingHorizontal: 12,
                        borderRadius: 8,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onPress={() => navigation.navigate('UserProfile', { userId: user.userId })}
                    >
                      <Ionicons name="person" size={14} color="white" />
                      <Text style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: 'white',
                        marginLeft: 4,
                      }}>
                        View Profile
                      </Text>
                    </Pressable>
                    <Pressable
                      style={{
                        flex: 1,
                        backgroundColor: colors.success,
                        paddingVertical: 8,
                        paddingHorizontal: 12,
                        borderRadius: 8,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onPress={() => navigation.navigate('AddFriend')}
                    >
                      <Ionicons name="person-add" size={14} color="white" />
                      <Text style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: 'white',
                        marginLeft: 4,
                      }}>
                        Add Friend
                      </Text>
                    </Pressable>
                  </View>
                )}
              </Pressable>
            </Animated.View>
          );
        })}

        {/* Empty State */}
        {leaderboard.length === 0 && !loading && (
          <View style={{
            marginTop: 40,
            alignItems: 'center',
            paddingHorizontal: 32,
          }}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>🏆</Text>
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 8,
              textAlign: 'center',
            }}>
              No Leaderboard Data Yet
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              textAlign: 'center',
            }}>
              Start splitting bills and completing chores to build your reliability score!
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

