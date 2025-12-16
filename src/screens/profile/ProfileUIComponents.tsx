/**
 * Profile UI Components
 * 
 * Reusable UI components and rendering functions for the user profile screen.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { User, CommunityBadge, ReliabilityScore } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { BoldMetricCard, BoldCard } from '../../components/UIComponents';
import { format } from 'date-fns';
import { devConsole } from '../../utils/consoleCleanup';

interface ProfileHeaderProps {
  targetUser: User | null;
  profileContext: {
    isSelf: boolean;
    isFriend: boolean;
    isPendingSent: boolean;
    isPendingReceived: boolean;
    canSendRequest: boolean;
  };
  friendshipStatus: {
    status: 'self' | 'friends' | 'pending_sent' | 'pending_received' | 'none';
    requestId?: string;
  };
  userReliabilityScore?: ReliabilityScore;
  userBadges: CommunityBadge[];
  userVibeTags?: string[];
  mutualFriends?: User[];
  contentCounts?: { posts: number; rooms: number; items: number };
  onEditProfile: () => void;
  onSendMessage: () => void;
  onSendFriendRequest: () => void;
  onAcceptFriendRequest: () => void;
  onDeclineFriendRequest: () => void;
  onRemoveFriend: () => void;
  onBlockUser: () => void;
  onReportUser: () => void;
  onShareProfile: () => void;
  onViewTrustDetails: () => void;
  onViewBadge: (badge: CommunityBadge) => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  targetUser,
  profileContext,
  friendshipStatus,
  userReliabilityScore,
  userBadges,
  userVibeTags = [],
  mutualFriends = [],
  contentCounts = { posts: 0, rooms: 0, items: 0 },
  onEditProfile,
  onSendMessage,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onRemoveFriend,
  onBlockUser,
  onReportUser,
  onShareProfile,
  onViewTrustDetails,
  onViewBadge,
}) => {
  const { colors, isDark } = useTheme();

  if (!targetUser) {
    return (
      <View style={[styles.profileHeader, { backgroundColor: colors.background }]}> 
      <View style={styles.profileImageContainer}>
        <View style={[styles.profileImageWrapper, { borderColor: colors.primary }]}> 
          <View style={[styles.profileImage, { backgroundColor: colors.card }]} />
        </View>
          <View style={styles.profileInfo}>
            <View style={{ width: 140, height: 18, borderRadius: 4, backgroundColor: colors.card, marginBottom: 6 }} />
            <View style={{ width: 200, height: 14, borderRadius: 4, backgroundColor: colors.card }} />
          </View>
        </View>
      </View>
    );
  }

  const getTrustScoreColor = (score: number) => {
    if (score >= 80) return '#10B981';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const safeFormatDate = (dateValue: any, formatString: string = 'MMM d') => {
    try {
      if (!dateValue) return 'Unknown date';
      const date = new Date(dateValue);
      if (isNaN(date.getTime())) return 'Invalid date';
      return format(date, formatString);
    } catch (error) {
      devConsole.warn('Date formatting error:', error);
      return 'Unknown date';
    }
  };

  return (
    <View style={[styles.profileHeader, { backgroundColor: colors.background }]}>
      {/* Profile Image and Basic Info */}
      <View style={styles.profileImageContainer}>
        <View style={[styles.profileImageWrapper, { borderColor: colors.primary, backgroundColor: colors.card }]}>
          {targetUser.profileImage ? (
            <Image source={{ uri: targetUser.profileImage }} style={styles.profileImage} />
          ) : (
            <View style={[styles.profileImage, { alignItems: 'center', justifyContent: 'center' }]}> 
              <Text style={{ fontSize: 28, fontWeight: '700', color: colors.textSecondary }}>
                {(targetUser.name || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>
        
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.textPrimary }]}>{targetUser.name || 'User'}</Text>
          {!!targetUser.email && (
            <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{targetUser.email}</Text>
          )}
          <Text style={[styles.profileJoined, { color: colors.textSecondary }]}>
            Joined {safeFormatDate(targetUser.createdAt)}
          </Text>
        </View>
      </View>

    {/* Stats Row */}
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
      {[{label: 'Posts', value: contentCounts.posts}, {label: 'Rooms', value: contentCounts.rooms}, {label: 'Items', value: contentCounts.items}].map(s => (
        <View key={s.label} style={{ alignItems: 'center', flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>{s.value}</Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>{s.label}</Text>
        </View>
      ))}
    </View>

      {/* Trust Score */}
      {userReliabilityScore && (
        <TouchableOpacity
          style={[styles.trustScoreContainer, { backgroundColor: colors.card }]}
          onPress={onViewTrustDetails}
        >
          <View style={styles.trustScoreHeader}>
            <Ionicons name="shield-checkmark" size={20} color={getTrustScoreColor(userReliabilityScore.score)} />
            <Text style={[styles.trustScoreLabel, { color: colors.textPrimary }]}>Trust Score</Text>
          </View>
          <Text style={[styles.trustScoreValue, { color: getTrustScoreColor(userReliabilityScore.score) }]}>
            {userReliabilityScore.score}/100
          </Text>
        </TouchableOpacity>
      )}

      {/* Bio */}
      {!!(targetUser as any)?.preferences?.bio && (
        <View style={{ marginBottom: 12 }}>
          <Text style={{ color: colors.textPrimary, fontSize: 14, lineHeight: 18 }} numberOfLines={profileContext.isSelf || profileContext.isFriend ? 4 : 2}>
            {(targetUser as any).preferences.bio
          }</Text>
        </View>
      )}

      {/* Vibe Tags */}
      {userVibeTags.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {(profileContext.isSelf || profileContext.isFriend ? userVibeTags : userVibeTags.slice(0, 5)).map((tag, idx) => (
            <View key={`${tag}-${idx}`} style={{ backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6 }}>
              <Text style={{ color: colors.textPrimary, fontSize: 12 }}>#{tag}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Mutual Friends preview (for non-self) */}
      {!profileContext.isSelf && mutualFriends.length > 0 && (
        <View style={{ marginBottom: 12 }}>
          <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 6 }}>{mutualFriends.length} mutual friends</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {mutualFriends.slice(0, 12).map((f) => (
              <View key={f.id} style={{ marginRight: 8, alignItems: 'center' }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{(f.name || '?').charAt(0).toUpperCase()}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Badges */}
      {userBadges.length > 0 && (
        <View style={styles.badgesContainer}>
          <Text style={[styles.badgesTitle, { color: colors.textPrimary }]}>Badges</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {userBadges.slice(0, 5).map((badge) => {
              const badgeColor = badge.color || colors.primary;
              return (
                <TouchableOpacity
                  key={badge.id}
                  style={[styles.badgeItem, { backgroundColor: colors.card }]}
                  onPress={() => onViewBadge(badge)}
                >
                  <Ionicons name={badge.icon as any} size={16} color={badgeColor} />
                  <Text style={[styles.badgeName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {badge.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        {profileContext.isSelf ? (
          <>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={onEditProfile}
            >
              <Ionicons name="create-outline" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Edit My Space</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.card }]}
              onPress={onShareProfile}
            >
              <Ionicons name="share-outline" size={20} color={colors.textPrimary} />
              <Text style={[styles.actionButtonTextSecondary, { color: colors.textPrimary }]}>Share</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {profileContext.canSendRequest && (
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: colors.primary }]}
                onPress={onSendFriendRequest}
              >
                <Ionicons name="person-add-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Add Friend</Text>
              </TouchableOpacity>
            )}
            
            {profileContext.isPendingSent && (
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: colors.card }]}
                disabled
              >
                <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                <Text style={[styles.actionButtonTextSecondary, { color: colors.textSecondary }]}>Request Sent</Text>
              </TouchableOpacity>
            )}
            
            {profileContext.isPendingReceived && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.primary }]}
                  onPress={onAcceptFriendRequest}
                >
                  <Ionicons name="checkmark-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.card }]}
                  onPress={onDeclineFriendRequest}
                >
                  <Ionicons name="close-outline" size={20} color={colors.textPrimary} />
                  <Text style={[styles.actionButtonTextSecondary, { color: colors.textPrimary }]}>Decline</Text>
                </TouchableOpacity>
              </>
            )}
            
            {profileContext.isFriend && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.primary }]}
                  onPress={onSendMessage}
                >
                  <Ionicons name="chatbubble-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>Message</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.card }]}
                  onPress={onRemoveFriend}
                >
                  <Ionicons name="person-remove-outline" size={20} color={colors.textPrimary} />
                  <Text style={[styles.actionButtonTextSecondary, { color: colors.textPrimary }]}>Remove</Text>
                </TouchableOpacity>
              </>
            )}
            
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.card }]}
              onPress={onBlockUser}
            >
              <Ionicons name="ban-outline" size={20} color={colors.error} />
              <Text style={[styles.actionButtonTextSecondary, { color: colors.error }]}>Block</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.card }]}
              onPress={onReportUser}
            >
              <Ionicons name="flag-outline" size={20} color={colors.warning} />
              <Text style={[styles.actionButtonTextSecondary, { color: colors.warning }]}>Report</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

interface ProfileTabProps {
  selectedTab: 'overview' | 'activity' | 'community';
  onTabChange: (tab: 'overview' | 'activity' | 'community') => void;
}

export const ProfileTabs: React.FC<ProfileTabProps> = ({ selectedTab, onTabChange }) => {
  const { colors } = useTheme();

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'person-outline' },
    { id: 'activity', label: 'Activity', icon: 'time-outline' },
    { id: 'community', label: 'Community', icon: 'people-outline' },
  ] as const;

  return (
    <View style={[styles.tabContainer, { backgroundColor: colors.background }]}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.id}
          style={[
            styles.tab,
            selectedTab === tab.id && { backgroundColor: colors.primary }
          ]}
          onPress={() => onTabChange(tab.id)}
        >
          <Ionicons
            name={tab.icon}
            size={20}
            color={selectedTab === tab.id ? '#FFFFFF' : colors.textSecondary}
          />
          <Text style={[
            styles.tabLabel,
            { color: selectedTab === tab.id ? '#FFFFFF' : colors.textSecondary }
          ]}>
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

// Export the missing functions that are referenced in UserProfileScreen.tsx
export const renderProfileHeader = (
  styles: any,
  colors: any,
  targetUser: User | null,
  profileContext: any,
  friendshipStatus: any,
  onEditProfile: () => void,
  onSendMessage: () => void,
  onSendFriendRequest: () => void,
  onAcceptFriendRequest: () => void,
  onDeclineFriendRequest: () => void,
  onRemoveFriend: () => void,
  onBlockUser: () => void,
  onReportUser: () => void,
  onShareProfile: () => void
) => {
  return (
    <ProfileHeader
      targetUser={targetUser}
      profileContext={profileContext}
      friendshipStatus={friendshipStatus}
      userReliabilityScore={undefined}
      userBadges={[]}
      onEditProfile={onEditProfile}
      onSendMessage={onSendMessage}
      onSendFriendRequest={onSendFriendRequest}
      onAcceptFriendRequest={onAcceptFriendRequest}
      onDeclineFriendRequest={onDeclineFriendRequest}
      onRemoveFriend={onRemoveFriend}
      onBlockUser={onBlockUser}
      onReportUser={onReportUser}
      onShareProfile={onShareProfile}
      onViewTrustDetails={() => {}}
      onViewBadge={() => {}}
    />
  );
};

export const renderOverviewTab = (
  styles: any,
  colors: any,
  targetUser: User | null,
  userReliabilityScore: any,
  getTrustScoreColor: (score: number) => string,
  userBadges: CommunityBadge[],
  handleViewBadge: (badge: CommunityBadge) => void,
  userVibeTags: any[],
  userExpenses: any[],
  userChores: any[],
  mutualFriends: User[],
  safeFormatDate: (dateValue: any, formatString?: string) => string,
  navigation: any
) => {
  return (
    <View style={styles.tabContent}>
      <Text style={[styles.tabContentTitle, { color: colors.textPrimary }]}>Overview</Text>
      {/* Add overview content here */}
    </View>
  );
};

export const renderActivityTab = (
  styles: any,
  colors: any,
  userExpenses: any[],
  userChores: any[],
  userGroups: any[],
  safeFormatDate: (dateValue: any, formatString?: string) => string,
  handleViewExpense: (expenseId: string) => void,
  handleViewChore: (choreId: string) => void,
  navigation: any
) => {
  return (
    <View style={styles.tabContent}>
      <Text style={[styles.tabContentTitle, { color: colors.textPrimary }]}>Activity</Text>
      {/* Add activity content here */}
    </View>
  );
};

export const renderCommunityTab = (
  styles: any,
  colors: any,
  communityFilter: string,
  setCommunityFilter: (filter: string) => void,
  filteredContent: any[],
  handleViewPost: (postId: string) => void,
  handleViewRoom: (roomId: string) => void,
  handleViewMarketplaceItem: (itemId: string) => void
) => {
  return (
    <View style={styles.tabContent}>
      <Text style={[styles.tabContentTitle, { color: colors.textPrimary }]}>Community</Text>
      {/* Add community content here */}
    </View>
  );
};

export const getTrustScoreColor = (score: number) => {
  if (score >= 80) return '#10B981';
  if (score >= 60) return '#F59E0B';
  return '#EF4444';
};

export const UserProfileStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollViewContent: {
    paddingBottom: 20,
  },
  topBarRightButton: {
    padding: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  tabContent: {
    padding: 16,
  },
  tabContentTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  badgeModalContentContainer: {
    borderRadius: 15,
    padding: 20,
    margin: 20,
    maxWidth: '80%',
  },
  badgeModalHeader: {
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  badgeModalContent: {
    alignItems: 'center',
  },
  badgeModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 5,
  },
  badgeModalDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
  },
  badgeModalDate: {
    fontSize: 14,
  },
  optionsMenu: {
    borderRadius: 15,
    padding: 20,
    margin: 20,
    maxWidth: '80%',
  },
  optionsMenuTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  optionsMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionsMenuText: {
    marginLeft: 10,
    fontSize: 16,
  },
  deleteAction: {
    borderBottomWidth: 0,
  },
});

const styles = StyleSheet.create({
  profileHeader: {
    padding: 16,
  },
  profileImageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileImageWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    marginRight: 16,
  },
  profileImage: {
    width: 74,
    height: 74,
    borderRadius: 37,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 16,
    marginBottom: 4,
  },
  profileJoined: {
    fontSize: 14,
  },
  trustScoreContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  trustScoreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trustScoreLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  trustScoreValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  badgesContainer: {
    marginBottom: 16,
  },
  badgesTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  badgeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 4,
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  actionButtonTextSecondary: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
});
