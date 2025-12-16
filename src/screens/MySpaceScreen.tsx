import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Modal,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { CommunityBadge } from '../types';
import EditMySpaceModal from '../components/EditMySpaceModal';
import { InstagramStyleFeedCard } from '../components/community/InstagramStyleFeedCard';
import { format } from 'date-fns';
import { useProfileDataManager } from './profile/ProfileDataManager';
import { useProfileActions } from './profile/ProfileActions';
import { SafeAreaView } from 'react-native-safe-area-context';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { loadCommunityOverview } from '../state/stores/communityDataLoader';
import UserAvatar from '../components/UserAvatar';
import ReliabilityMetricsCard from '../components/community/ReliabilityMetricsCard';

interface MySpaceScreenProps {
  userId?: string;
}

export default function MySpaceScreen({ userId }: MySpaceScreenProps) {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const { friends: currentUserFriends, loadFriendsFromFirebase, subscribeToFriendRequests } = useFriendsStore();

  // Get target user ID
  const targetUserId = userId || (route.params as { userId?: string })?.userId;

  // UI State
  const [selectedTab, setSelectedTab] = useState<'friends' | 'posts' | 'marketplace' | 'trust'>('friends');
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<CommunityBadge | null>(null);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  
  // Create tabs for TopBar
  const tabs = [
    { id: 'friends', label: 'Friends', active: selectedTab === 'friends' },
    { id: 'posts', label: 'Posts', active: selectedTab === 'posts' },
    { id: 'marketplace', label: 'Marketplace', active: selectedTab === 'marketplace' },
    { id: 'trust', label: 'Trust', active: selectedTab === 'trust' },
  ];

  // Use modular data manager
  const {
    targetUser,
    friendshipStatus,
    profileContext,
    userReliabilityScore,
    userBadges,
    userVibeTags,
    userRooms,
    userItems,
    userPosts,
    mutualFriends,
    refreshing,
    onRefresh,
  } = useProfileDataManager(targetUserId);

  // Debug logging
  console.log('🎯 MySpaceScreen Debug:', {
    targetUserId,
    hasTargetUser: !!targetUser,
    targetUserName: targetUser?.name,
    targetUserProfileImage: targetUser?.profileImage,
    targetUserProfilePicture: targetUser?.profilePicture,
    targetUserAvatar: targetUser?.avatar,
    isSelf: profileContext.isSelf,
    friendshipStatus: friendshipStatus.status,
    hasReliabilityScore: !!userReliabilityScore,
    reliabilityScore: userReliabilityScore?.score,
    badgeCount: userBadges.length,
    vibeTagCount: userVibeTags.length,
    postCount: userPosts.length,
    friendsCount: profileContext.isSelf ? currentUserFriends.length : mutualFriends.length,
    showEditButton: profileContext.isSelf,
    showAddFriendButton: profileContext.canSendRequest,
  });

  // Reload community data and friends when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      console.log('🔄 MySpaceScreen focused, reloading community data...');
      loadCommunityOverview({ forceRefresh: true }).catch(() => undefined);
      
      // Sync friends list
      if (currentUser?.id) {
        loadFriendsFromFirebase();
      }
    }, [currentUser?.id, loadFriendsFromFirebase])
  );

  // Subscribe to real-time friend request updates
  useEffect(() => {
    if (!currentUser?.id) return;
    
    const unsubscribe = subscribeToFriendRequests(currentUser.id);
    return unsubscribe;
  }, [currentUser?.id, subscribeToFriendRequests]);

  // Use modular actions
  const actions = useProfileActions(
    targetUserId,
    profileContext,
    friendshipStatus,
    setShowEditProfileModal,
    setSelectedBadge,
    setShowBadgeModal
  );

  // Helper functions
  const safeFormatDate = (dateValue: any, formatString: string = 'MMM d, yyyy') => {
    try {
      if (!dateValue) return 'Unknown';
      const date = new Date(dateValue);
      if (isNaN(date.getTime())) return 'Unknown';
      return format(date, formatString);
    } catch (error) {
      return 'Unknown';
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Top Bar */}
      <TopBar
        variant="screen"
        title={profileContext.isSelf ? 'My Space' : targetUser?.name || 'Profile'}
        rightIcon={
          profileContext.canSendRequest && !profileContext.isSelf
            ? 'person-add-outline' 
            : undefined
        }
        onRightPress={
          profileContext.canSendRequest && !profileContext.isSelf
            ? actions.handleSendFriendRequest
            : undefined
        }
      />

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Cover Image Section with Stats */}
        <Animated.View 
          entering={FadeIn.duration(400)}
          style={styles.coverSection}
        >
          <LinearGradient
            colors={profileContext.isSelf 
              ? ['#8B5CF6', '#6366F1'] 
              : ['#6366F1', '#8B5CF6']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.coverGradient}
          >
            {/* User Name in Center - Stylish Font */}
            <View style={styles.coverContent}>
              <Text style={styles.coverUserName}>
                {targetUser?.name || 'User'}
              </Text>
            </View>
          </LinearGradient>

          {/* Profile Picture - Overlapping on cover */}
          <Animated.View 
            entering={FadeInUp.delay(200)}
            style={styles.profilePictureContainer}
          >
            <View style={{ position: 'relative' }}>
              <UserAvatar 
                user={targetUser} 
                size={120}
                showBorder={true}
                borderWidth={4}
                borderColor={colors.surface}
                onPress={profileContext.isSelf ? actions.handleEditProfile : undefined}
              />
              {profileContext.isSelf && (
                <View style={styles.editIconOverlay}>
                  <Ionicons name="camera" size={20} color="#FFFFFF" />
                </View>
              )}
            </View>
          </Animated.View>

          {/* Instagram-style Stats in Cover Top Right */}
          <Animated.View entering={FadeInUp.delay(200)} style={styles.coverStatsContainer}>
            <View style={styles.coverStats}>
              <View style={styles.coverStatItem}>
                <Text style={styles.coverStatValue}>
                  {profileContext.isSelf ? currentUserFriends.length : mutualFriends.length}
                </Text>
                <Text style={styles.coverStatLabel}>Friends</Text>
              </View>
              <View style={styles.coverStatDivider} />
              <View style={styles.coverStatItem}>
                <Text style={styles.coverStatValue}>{userPosts.length}</Text>
                <Text style={styles.coverStatLabel}>Posts</Text>
              </View>
            </View>
          </Animated.View>
        </Animated.View>

        {/* Profile Header Content - Bio, Location and Join Date */}
        <Animated.View 
          entering={FadeInUp.delay(300)}
          style={styles.profileHeaderSection}
        >
          {/* Edit Button - Right Corner */}
          {profileContext.isSelf && (
            <TouchableOpacity
              style={styles.editButtonContainer}
              onPress={actions.handleEditProfile}
              activeOpacity={0.7}
            >
              <Ionicons name="create-outline" size={20} color={colors.primary} />
            </TouchableOpacity>
          )}

          {/* Bio */}
          {targetUser?.preferences?.bio ? (
            <View style={styles.bioSection}>
              <Text style={[styles.bioText, { color: colors.textPrimary }]}>
                {targetUser.preferences.bio}
              </Text>
            </View>
          ) : (
            <View style={styles.bioPlaceholder}>
              <Text style={[styles.bioPlaceholderText, { color: colors.textTertiary }]}>
                No bio added yet
              </Text>
            </View>
          )}

          {/* Location and Join Date */}
          {targetUser?.location && (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.locationText, { color: colors.textSecondary }]}>
                {targetUser.location}
              </Text>
            </View>
          )}

          <Text style={[styles.joinedText, { color: colors.textTertiary }]}>
            Joined {safeFormatDate(targetUser?.createdAt)}
          </Text>
        </Animated.View>

        {/* Navigation Tabs Bar */}
        <Animated.View entering={FadeInUp.delay(400)} style={styles.tabsContainer}>
          <View style={styles.tabsBar}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={styles.tabButton}
                onPress={() => setSelectedTab(tab.id as 'friends' | 'posts' | 'marketplace' | 'trust')}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.tabButtonText,
                  { color: tab.active ? colors.primary : colors.textSecondary }
                ]}>
                  {tab.label}
                </Text>
                {tab.active && <View style={[styles.tabIndicator, { backgroundColor: colors.primary }]} />}
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* Profile Content */}
        <View style={styles.profileContent}>

          {/* Vibe Tags */}
          {userVibeTags.length > 0 && (
            <Animated.View 
              entering={FadeInUp.delay(800)}
              style={styles.tagsSection}
            >
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.tagsScrollView}
              >
                {(profileContext.isSelf || profileContext.isFriend 
                  ? userVibeTags 
                  : userVibeTags.slice(0, 8)
                ).map((tag, idx) => (
                  <View 
                    key={`tag-${idx}`} 
                    style={[styles.tagChip, { backgroundColor: colors.surface }]}
                  >
                    <Text style={[styles.tagText, { color: colors.textPrimary }]}>
                      {typeof tag === 'string'
                        ? tag
                        : (tag && typeof tag === 'object' && 'tag' in tag
                            ? String((tag as any).tag)
                            : 'Tag')}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </Animated.View>
          )}

          {/* Badges Section */}
          {userBadges.length > 0 && (
            <Animated.View 
              entering={FadeInUp.delay(900)}
              style={styles.badgesSection}
            >
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Achievements
              </Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.badgesScrollView}
              >
                {userBadges.slice(0, 10).map((badge) => {
                  const badgeColor = badge.color || colors.primary;
                  return (
                    <TouchableOpacity
                      key={badge.id}
                      style={styles.badgeCard}
                      onPress={() => actions.handleViewBadge(badge)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.badgeIconContainer, { backgroundColor: badgeColor + '20' }]}>
                        <Ionicons name={badge.icon as any} size={32} color={badgeColor} />
                      </View>
                      <Text style={[styles.badgeName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {badge.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </Animated.View>
          )}

          {/* Tab Content */}
          <Animated.View entering={FadeInUp.delay(1000)}>
            {selectedTab === 'friends' && (
              <>
                {(profileContext.isSelf ? currentUserFriends : mutualFriends).length > 0 ? (
                  <View style={styles.tabContentSection}>
                    <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                      {profileContext.isSelf 
                        ? `${currentUserFriends.length} Friend${currentUserFriends.length === 1 ? '' : 's'}` 
                        : `${mutualFriends.length} Mutual Friend${mutualFriends.length === 1 ? '' : 's'}`}
                    </Text>
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false}
                      style={styles.mutualFriendsScrollView}
                    >
                      {(profileContext.isSelf ? currentUserFriends : mutualFriends).slice(0, 15).map((friend) => (
                        <TouchableOpacity
                          key={friend.id}
                          style={styles.mutualFriendCard}
                          onPress={() => (navigation as any).navigate('MySpace', { userId: friend.id })}
                          activeOpacity={0.7}
                        >
                          <UserAvatar
                            user={friend}
                            size={56}
                            containerStyle={{ marginBottom: 6 }}
                          />
                          <Text style={[styles.mutualFriendName, { color: colors.textPrimary }]} numberOfLines={1}>
                            {friend.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="people-outline" size={64} color={colors.textTertiary} />
                    <Text style={[styles.emptyStateTitle, { color: colors.textSecondary }]}>
                      No friends yet
                    </Text>
                    <Text style={[styles.emptyStateSubtitle, { color: colors.textTertiary }]}>
                      {profileContext.isSelf 
                        ? 'Connect with others to build your community' 
                        : 'This user hasn\'t added any friends yet'}
                    </Text>
                  </View>
                )}
              </>
            )}

            {selectedTab === 'posts' && (
              <>
                {userPosts.length > 0 ? (
                  userPosts.map((item, index) => (
                    <View key={`post-${item.id}-${index}`} style={styles.contentItem}>
                      <InstagramStyleFeedCard
                        item={{
                          id: item.id,
                          type: 'post',
                          data: item,
                          timestamp: item.createdAt || new Date(),
                        }}
                        onPress={() => actions.handleViewPost(item.id)}
                        onLongPress={() => {}}
                        onLike={() => {}}
                        onComment={() => {}}
                        onSave={() => {}}
                        onShare={() => {}}
                        onOwnerActions={() => {}}
                        onViewerActions={() => {}}
                        isLiked={false}
                        isSaved={false}
                        isOwner={true}
                      />
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="document-outline" size={64} color={colors.textTertiary} />
                    <Text style={[styles.emptyStateTitle, { color: colors.textSecondary }]}>
                      No posts yet
                    </Text>
                    <Text style={[styles.emptyStateSubtitle, { color: colors.textTertiary }]}>
                      {profileContext.isSelf 
                        ? 'Share your first post with the community' 
                        : 'This user hasn\'t created any posts yet'}
                    </Text>
                  </View>
                )}
              </>
            )}

            {selectedTab === 'marketplace' && (
              <>
                {userItems.length > 0 ? (
                  userItems.map((item, index) => (
                    <View key={`item-${item.id}-${index}`} style={styles.contentItem}>
                      <InstagramStyleFeedCard
                        item={{
                          id: item.id,
                          type: 'marketplace',
                          data: item,
                          timestamp: item.createdAt || new Date(),
                        }}
                        onPress={() => actions.handleViewMarketplaceItem(item.id)}
                        onLongPress={() => {}}
                        onLike={() => {}}
                        onComment={() => {}}
                        onSave={() => {}}
                        onShare={() => {}}
                        onOwnerActions={() => {}}
                        onViewerActions={() => {}}
                        isLiked={false}
                        isSaved={false}
                        isOwner={true}
                      />
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="bag-outline" size={64} color={colors.textTertiary} />
                    <Text style={[styles.emptyStateTitle, { color: colors.textSecondary }]}>
                      No marketplace items yet
                    </Text>
                    <Text style={[styles.emptyStateSubtitle, { color: colors.textTertiary }]}>
                      {profileContext.isSelf 
                        ? 'List your first item for sale' 
                        : 'This user hasn\'t listed any items yet'}
                    </Text>
                  </View>
                )}
              </>
            )}

            {selectedTab === 'trust' && (
              <>
                {userReliabilityScore ? (
                  <View style={styles.trustTabContent}>
                    <ReliabilityMetricsCard
                      reliabilityScore={userReliabilityScore}
                      compact={false}
                      showDetails={true}
                    />
                  </View>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="shield-outline" size={64} color={colors.textTertiary} />
                    <Text style={[styles.emptyStateTitle, { color: colors.textSecondary }]}>
                      No trust score yet
                    </Text>
                    <Text style={[styles.emptyStateSubtitle, { color: colors.textTertiary }]}>
                      {profileContext.isSelf 
                        ? 'Start splitting bills and completing chores to build your trust score' 
                        : 'This user hasn\'t built a trust score yet'}
                    </Text>
                  </View>
                )}
              </>
            )}
          </Animated.View>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <EditMySpaceModal
        visible={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
        user={targetUser}
        onProfileUpdated={() => {}}
      />

      {/* Badge Detail Modal */}
      {selectedBadge && (
        <Modal
          visible={showBadgeModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowBadgeModal(false)}
        >
          <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Achievement Details
              </Text>
              <TouchableOpacity onPress={() => setShowBadgeModal(false)}>
                <Ionicons name="close" size={28} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalContent}>
              <View style={[
                styles.modalBadgeIcon,
                { backgroundColor: (selectedBadge.color || colors.primary) + '20' },
              ]}>
                <Ionicons
                  name={selectedBadge.icon as any}
                  size={80}
                  color={selectedBadge.color || colors.primary}
                />
              </View>
              <Text style={[styles.modalBadgeName, { color: colors.textPrimary }]}>
                {selectedBadge.name}
              </Text>
              <Text style={[styles.modalBadgeDescription, { color: colors.textSecondary }]}>
                {selectedBadge.description}
              </Text>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  profileHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  coverImage: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    marginBottom: 16,
  },
  profileInfo: {
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  bio: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  location: {
    fontSize: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  profileContent: {
    paddingHorizontal: 16,
  },
  tagsSection: {
    marginBottom: 20,
  },
  tagsScrollView: {
    marginTop: 8,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  badgesSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  badgesScrollView: {
    marginTop: 8,
  },
  badgeCard: {
    alignItems: 'center',
    marginRight: 16,
    width: 80,
  },
  badgeIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badgeName: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  tabContentSection: {
    marginBottom: 24,
  },
  mutualFriendsScrollView: {
    marginTop: 8,
  },
  mutualFriendCard: {
    alignItems: 'center',
    marginRight: 16,
    width: 80,
  },
  mutualFriendName: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  contentItem: {
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  trustTabContent: {
    paddingVertical: 16,
  },
  trustScoreSection: {
    marginBottom: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalContent: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBadgeIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalBadgeName: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  modalBadgeDescription: {
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  coverSection: {
    position: 'relative',
    height: 160,
    backgroundColor: '#8B5CF6',
  },
  coverGradient: {
    width: '100%',
    height: '100%',
  },
  coverContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverUserName: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  coverBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  coverBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  profilePictureContainer: {
    position: 'absolute',
    bottom: -50,
    left: 16,
    alignItems: 'center',
  },
  profilePictureWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  editIconOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#3B82F6',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    zIndex: 10,
  },
  profileHeaderSection: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 50,
    position: 'relative',
  },
  editButtonContainer: {
    position: 'absolute',
    top: 8,
    right: 16,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioSection: {
    marginBottom: 16,
    paddingTop: 8,
  },
  bioPlaceholder: {
    marginBottom: 16,
    paddingTop: 8,
  },
  bioPlaceholderText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  locationText: {
    fontSize: 14,
    marginLeft: 4,
  },
  joinedText: {
    fontSize: 13,
  },
  bioText: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  coverStatsContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
  },
  coverStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  coverStatItem: {
    alignItems: 'center',
  },
  coverStatDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 8,
  },
  coverStatValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  coverStatLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 2,
  },
  tabsContainer: {
    marginTop: 0,
    paddingBottom: 8,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderTopColor: '#E2E8F0',
    borderBottomColor: '#E2E8F0',
  },
  tabsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
});
