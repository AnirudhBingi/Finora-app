/**
 * Compact Leaderboard Component
 * 
 * Displays top 3 ranked users + user's friends with their ranks
 * for the community screen.
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLeaderboard, LeaderboardEntry } from '../../hooks/useLeaderboard';
import { useFriendsStore } from '../../state/stores/useFriendsStore';
import { useAuthStore } from '../../state/useAuthStore';
import { getCurrentUserId } from '../../utils/authUtils';
import Animated, { FadeInDown } from 'react-native-reanimated';
import UserAvatar from '../UserAvatar';

interface CompactLeaderboardProps {
  category?: 'overall' | 'splitBill' | 'chore' | 'verification';
}

export default function CompactLeaderboard({ 
  category = 'overall' 
}: CompactLeaderboardProps) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { currentUser } = useAuthStore();
  const { friends } = useFriendsStore();
  const userId = getCurrentUserId();
  
  // Get top 3 users
  const { data: topUsersData, loading: topUsersLoading } = useLeaderboard(userId ?? undefined, category, 'all', 100);
  
  // Get all users to find friend ranks
  const { data: allUsersData, loading: allUsersLoading } = useLeaderboard(userId ?? undefined, category, 'all', 1000);
  
  const loading = topUsersLoading || allUsersLoading;

  // Get top 3 users
  const top3Users = useMemo(() => {
    return topUsersData.entries.slice(0, 3);
  }, [topUsersData.entries]);

  // Get friends with their ranks
  const friendsWithRanks = useMemo(() => {
    if (!friends || friends.length === 0 || !allUsersData.entries.length) return [];
    
    const friendIds = new Set(friends.map(f => f.id));
    return allUsersData.entries
      .filter(entry => friendIds.has(entry.userId))
      .map(entry => ({
        ...entry,
        friend: friends.find(f => f.id === entry.userId)
      }));
  }, [friends, allUsersData.entries]);

  const getScore = (user: LeaderboardEntry) => {
    switch (category) {
      case 'splitBill': return user.splitBillScore;
      case 'chore': return user.choreScore;
      case 'verification': return user.verificationScore;
      default: return user.score;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10B981';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  const renderUserCard = (user: LeaderboardEntry, isTopThree: boolean = false) => {
    const score = getScore(user);
    const scoreColor = getScoreColor(score);
    const isCurrentUser = user.userId === userId;

    return (
      <TouchableOpacity
        key={user.userId}
        style={[
          styles.userCard,
          isCurrentUser && { backgroundColor: colors.primary + '15', borderColor: colors.primary },
          isTopThree && styles.topThreeCard
        ]}
        onPress={() => (navigation as any).navigate('MySpace', { userId: user.userId })}
        activeOpacity={0.7}
      >
        <View style={styles.userCardContent}>
          <View style={styles.rankBadge}>
            <Text style={[styles.rankText, { color: colors.textPrimary }]}>
              {getRankIcon(user.rank)}
            </Text>
            <Text style={[styles.rankNumber, { color: colors.textSecondary }]}>
              #{user.rank}
            </Text>
          </View>
          <UserAvatar
            user={{ id: user.userId, name: user.userName } as any}
            size={isTopThree ? 56 : 48}
          />
          <View style={styles.userInfo}>
            <Text 
              style={[styles.userName, { color: colors.textPrimary }]} 
              numberOfLines={1}
            >
              {isCurrentUser ? 'YOU' : user.userName || 'User'}
            </Text>
            <View style={styles.scoreRow}>
              <Ionicons name="shield-checkmark" size={14} color={scoreColor} />
              <Text style={[styles.scoreText, { color: scoreColor }]}>
                {score}/100
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Loading leaderboard...
        </Text>
      </View>
    );
  }

  return (
    <Animated.View entering={FadeInDown.delay(200)}>
      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Ionicons name="trophy" size={20} color="#F59E0B" />
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Community Leaders
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => (navigation as any).navigate('Leaderboard')}
            activeOpacity={0.7}
          >
            <Text style={[styles.viewAllText, { color: colors.primary }]}>
              View All
            </Text>
          </TouchableOpacity>
        </View>

        {/* Top 3 Users */}
        {top3Users.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              Top 3 Ranked
            </Text>
            {top3Users.map((user) => renderUserCard(user, true))}
          </View>
        )}

        {/* Friends Section */}
        {friendsWithRanks.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              Your Friends ({friendsWithRanks.length})
            </Text>
            <ScrollView 
              showsVerticalScrollIndicator={false}
              style={styles.friendsScroll}
            >
              {friendsWithRanks.map((entry) => renderUserCard(entry, false))}
            </ScrollView>
          </View>
        )}

        {/* Empty State */}
        {top3Users.length === 0 && friendsWithRanks.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="trophy-outline" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No leaderboard data yet
            </Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  userCard: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  topThreeCard: {
    borderWidth: 2,
    borderColor: '#F59E0B',
    backgroundColor: 'rgba(245, 158, 11, 0.05)',
  },
  userCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rankBadge: {
    alignItems: 'center',
    minWidth: 50,
  },
  rankText: {
    fontSize: 24,
  },
  rankNumber: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scoreText: {
    fontSize: 13,
    fontWeight: '600',
  },
  friendsScroll: {
    maxHeight: 200,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 12,
  },
  loadingText: {
    fontSize: 14,
    textAlign: 'center',
    padding: 16,
  },
});

