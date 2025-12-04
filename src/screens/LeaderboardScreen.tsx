/**
 * Leaderboard Screen
 * 
 * Shows community leaderboard with:
 * - Friends filter
 * - Search functionality
 * - Pagination (25 per page)
 * - Category filters (overall, splitBill, chore, verification)
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useAuthStore } from '../state/useAuthStore';
import { RootStackParamList, ReliabilityScore } from '../types';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import TrustBadge, { BadgeRow, getUserBadges } from '../components/TrustBadge';
import UserAvatar from '../components/UserAvatar';
import { getCurrentUserId } from '../utils/authUtils';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type CategoryFilter = 'overall' | 'splitBill' | 'chore' | 'verification';
type ViewFilter = 'all' | 'friends';

const MEMBERS_PER_PAGE = 25;

export default function LeaderboardScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useAuthStore();
  const { friends, searchUsers } = useFriendsStore();
  const userId = getCurrentUserId();
  
  const [refreshing, setRefreshing] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('overall');
  const [viewFilter, setViewFilter] = useState<ViewFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ReliabilityScore[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Data
  const [allScores, setAllScores] = useState<ReliabilityScore[]>([]);
  const [displayedScores, setDisplayedScores] = useState<ReliabilityScore[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [userRank, setUserRank] = useState<number | null>(null);

  useEffect(() => {
    loadLeaderboardData();
  }, [categoryFilter]);

  useEffect(() => {
    if (searchQuery.length >= 2) {
      performSearch();
    } else {
      setSearchResults([]);
      setIsSearching(false);
      updateDisplayedScores();
    }
  }, [searchQuery, allScores, viewFilter]);

  useEffect(() => {
    updateDisplayedScores();
  }, [allScores, viewFilter, currentPage]);

  const loadLeaderboardData = async () => {
    try {
      setLoading(true);
      const scores = await advancedFeaturesService.reliability.scores.getAll();

      // Sort by selected category
      let sorted = [...scores];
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

      setAllScores(sorted);
      setCurrentPage(1);

      // Find user's rank
      if (userId) {
        const rank = sorted.findIndex(s => s.userId === userId) + 1;
        setUserRank(rank || null);
      }
    } catch (error) {
      console.error('Error loading leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const performSearch = async () => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      // Search users by name/email
      const users = await searchUsers(searchQuery);
      const userIds = new Set(users.map(u => u.id));
      
      // Filter scores to only include searched users
      const filtered = allScores.filter(score => userIds.has(score.userId));
      setSearchResults(filtered);
    } catch (error) {
      console.error('Error searching:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const updateDisplayedScores = () => {
    let scoresToDisplay = searchQuery.length >= 2 ? searchResults : allScores;

    // Apply friends filter
    if (viewFilter === 'friends' && friends && friends.length > 0) {
      const friendIds = new Set(friends.map(f => f.id));
      scoresToDisplay = scoresToDisplay.filter(score => friendIds.has(score.userId));
    }

    // Apply pagination
    const startIndex = 0;
    const endIndex = currentPage * MEMBERS_PER_PAGE;
    setDisplayedScores(scoresToDisplay.slice(startIndex, endIndex));
  };

  const handleLoadMore = () => {
    const totalDisplayed = displayedScores.length;
    const totalAvailable = searchQuery.length >= 2 
      ? searchResults.length 
      : (viewFilter === 'friends' 
          ? allScores.filter(s => friends?.some(f => f.id === s.userId)).length
          : allScores.length);

    if (totalDisplayed < totalAvailable) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadLeaderboardData();
    setRefreshing(false);
  };

  const getScore = (user: ReliabilityScore) => {
    switch (categoryFilter) {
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

  const getRankEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    if (rank <= 10) return '🏆';
    return '⭐';
  };

  const getCategoryLabel = () => {
    switch (categoryFilter) {
      case 'splitBill': return 'Split Bill';
      case 'chore': return 'Chores';
      case 'verification': return 'Verification';
      default: return 'Overall';
    }
  };

  const getRank = (user: ReliabilityScore) => {
    const sorted = [...allScores];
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
      default:
        sorted.sort((a, b) => b.score - a.score);
    }
    return sorted.findIndex(s => s.userId === user.userId) + 1;
  };

  const renderUserCard = (user: ReliabilityScore, index: number) => {
    const rank = getRank(user);
    const score = getScore(user);
    const scoreColor = getScoreColor(score);
    const isCurrentUser = user.userId === userId;
    const isTopThree = rank <= 3;
    const verificationFlags = {
      phoneVerified: user.verificationStatus.securityBadges?.includes('phone_verified') ?? false,
      emailVerified: user.verificationStatus.securityBadges?.includes('email_verified') ?? false,
      idVerified:
        user.verificationStatus.verificationLevel === 'verified' ||
        user.verificationStatus.verificationLevel === 'premium',
    };
    const badges = getUserBadges(user.score, verificationFlags);

    return (
      <Animated.View
        key={user.userId}
        entering={FadeInUp.delay(index * 50)}
        style={{ marginHorizontal: 16, marginBottom: 12 }}
      >
        <Pressable
          onPress={() => navigation.navigate('MySpace' as any, { userId: user.userId })}
          style={{
            backgroundColor: isCurrentUser ? colors.primary + '10' : colors.surface,
            borderRadius: 12,
            padding: 16,
            borderWidth: isCurrentUser ? 2 : 1,
            borderColor: isCurrentUser ? colors.primary : colors.border,
            shadowColor: isTopThree ? '#F59E0B' : '#000',
            shadowOffset: { width: 0, height: isTopThree ? 4 : 2 },
            shadowOpacity: isTopThree ? 0.3 : 0.1,
            shadowRadius: isTopThree ? 8 : 4,
            elevation: isTopThree ? 5 : 3,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* Rank */}
            <View style={{ width: 50, alignItems: 'center', marginRight: 12 }}>
              <Text style={{ fontSize: 28 }}>
                {getRankEmoji(rank)}
              </Text>
              <Text style={{
                fontSize: 16,
                fontWeight: '800',
                color: isTopThree ? '#F59E0B' : colors.textPrimary,
                marginTop: 2,
              }}>
                #{rank}
              </Text>
            </View>

            {/* Avatar */}
            <UserAvatar
              user={{ id: user.userId, name: user.userName } as any}
              size={56}
            />

            {/* User Info */}
            <View style={{ flex: 1, marginLeft: 12 }}>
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
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  Split: {user.splitBillScore}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>•</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  Chore: {user.choreScore}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>•</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  {user.splitBillMetrics.totalSplitExpenses + user.choreMetrics.totalGroupChores} activities
                </Text>
              </View>

              {/* Score */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="shield-checkmark" size={16} color={scoreColor} />
                <Text style={{
                  fontSize: 18,
                  fontWeight: '700',
                  color: scoreColor,
                }}>
                  {score}/100
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  {getCategoryLabel()}
                </Text>
              </View>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  };

  const totalAvailable = searchQuery.length >= 2 
    ? searchResults.length 
    : (viewFilter === 'friends' 
        ? allScores.filter(s => friends?.some(f => f.id === s.userId)).length
        : allScores.length);
  const hasMore = displayedScores.length < totalAvailable;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="🏆 Leaderboard"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max((insets?.bottom || 0) + 160, 200),
        }}
      >
        {/* Category Filters */}
        <View style={{ flexDirection: 'row', paddingVertical: 12, gap: 8 }}>
          {(['overall', 'splitBill', 'chore', 'verification'] as CategoryFilter[]).map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => {
                setCategoryFilter(cat);
                setCurrentPage(1);
              }}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 20,
                backgroundColor: categoryFilter === cat ? colors.primary : colors.surface,
                borderWidth: 1,
                borderColor: categoryFilter === cat ? colors.primary : colors.border,
              }}
            >
              <Text style={{
                fontSize: 13,
                fontWeight: '600',
                color: categoryFilter === cat ? '#FFFFFF' : colors.textPrimary,
              }}>
                {cat === 'splitBill' ? 'Split Bill' : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* View Filter (All / Friends) */}
        <View style={{ flexDirection: 'row', paddingBottom: 12, gap: 8 }}>
          <TouchableOpacity
            onPress={() => {
              setViewFilter('all');
              setCurrentPage(1);
            }}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              backgroundColor: viewFilter === 'all' ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: viewFilter === 'all' ? colors.primary : colors.border,
            }}
          >
            <Text style={{
              fontSize: 13,
              fontWeight: '600',
              color: viewFilter === 'all' ? '#FFFFFF' : colors.textPrimary,
            }}>
              All Users
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setViewFilter('friends');
              setCurrentPage(1);
            }}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              backgroundColor: viewFilter === 'friends' ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: viewFilter === 'friends' ? colors.primary : colors.border,
            }}
          >
            <Text style={{
              fontSize: 13,
              fontWeight: '600',
              color: viewFilter === 'friends' ? '#FFFFFF' : colors.textPrimary,
            }}>
              Friends ({friends?.length || 0})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={{ paddingBottom: 16 }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderWidth: 1,
            borderColor: colors.border,
          }}>
            <Ionicons name="search" size={20} color={colors.textSecondary} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by name or email..."
              placeholderTextColor={colors.textTertiary}
              style={{
                flex: 1,
                marginLeft: 8,
                fontSize: 16,
                color: colors.textPrimary,
              }}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* User's Rank Card */}
        {userRank && (
          <View style={{ marginBottom: 16 }}>
            <View style={{
              backgroundColor: colors.primary + '15',
              borderRadius: 12,
              padding: 16,
              borderWidth: 2,
              borderColor: colors.primary,
            }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '700',
                color: colors.textPrimary,
                marginBottom: 4,
              }}>
                Your Rank: #{userRank}
              </Text>
              <Text style={{
                fontSize: 14,
                color: colors.textSecondary,
              }}>
                {allScores[userRank - 1] ? `${getScore(allScores[userRank - 1])}/100 ${getCategoryLabel()}` : 'Calculating...'}
              </Text>
            </View>
          </View>
        )}

        {/* Leaderboard Title */}
        <View style={{ marginTop: 8, marginBottom: 16 }}>
          <Text style={{
            fontSize: 20,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 4,
          }}>
            {getCategoryLabel()} Leaderboard
          </Text>
          <Text style={{
            fontSize: 14,
            color: colors.textSecondary,
          }}>
            {searchQuery.length >= 2 
              ? `Search results: ${searchResults.length}`
              : viewFilter === 'friends'
                ? `Your friends: ${totalAvailable}`
                : `Total members: ${totalAvailable}`}
          </Text>
        </View>

        {/* Loading State */}
        {loading && displayedScores.length === 0 && (
          <View style={{ padding: 32, alignItems: 'center' }}>
            <Text style={{ color: colors.textSecondary }}>Loading leaderboard...</Text>
          </View>
        )}

        {/* Leaderboard List */}
        {!loading && displayedScores.length > 0 && (
          <>
            {displayedScores.map((user, index) => renderUserCard(user, index))}
            
            {/* Load More Button */}
            {hasMore && (
              <TouchableOpacity
                onPress={handleLoadMore}
                style={{
                  marginHorizontal: 16,
                  marginVertical: 16,
                  padding: 16,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.primary,
                }}>
                  View More ({totalAvailable - displayedScores.length} remaining)
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {/* Empty State */}
        {!loading && displayedScores.length === 0 && (
          <View style={{ padding: 32, alignItems: 'center' }}>
            <Ionicons name="trophy-outline" size={64} color={colors.textTertiary} />
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginTop: 16,
            }}>
              {searchQuery.length >= 2 ? 'No results found' : 'No leaderboard data yet'}
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              marginTop: 8,
              textAlign: 'center',
            }}>
              {searchQuery.length >= 2 
                ? 'Try a different search term'
                : 'Start using the app to see rankings'}
            </Text>
          </View>
        )}

        {/* Bottom Padding */}
        <View style={{ height: Math.max(100, insets.bottom + 80) }} />
      </ScrollView>
    </View>
  );
}
