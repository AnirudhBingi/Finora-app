import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  Alert,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import { 
  ReliabilityScore, 
  CommunityBadge, 
  VibeTag,
  RoomListing,
  MarketplaceItem
} from '../types';
import { ReliabilityScoreService } from '../services/reliabilityScoreService';
import { BadgeService } from '../services/badgeService';
import { MarketplaceService } from '../services/marketplaceService';

const { width } = Dimensions.get('window');

interface UserProfileScreenProps {
  userId?: string;
}

export default function UserProfileScreen({ userId }: UserProfileScreenProps) {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { 
    currentUser, 
    settings, 
    reliabilityScores,
    communityBadges,
    vibeTags,
    roomListings,
    marketplaceItems
  } = useUserStore();
  
  const [selectedTab, setSelectedTab] = useState<'overview' | 'activity' | 'listings'>((route.params?.initialTab as 'overview' | 'activity' | 'listings') || 'overview');
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<CommunityBadge | null>(null);
  
  const { colors, isDark } = useTheme();
  const targetUserId = userId || (route.params?.userId as string) || currentUser?.id;
  
  // Get user data
  const userReliabilityScore = reliabilityScores.find(s => s.userId === targetUserId);
  const userBadges = communityBadges.filter(b => b.userId === targetUserId);
  const userVibeTags = vibeTags.filter(t => t.userId === targetUserId);
  const userRooms = roomListings.filter(r => r.userId === targetUserId);
  const userItems = marketplaceItems.filter(i => i.userId === targetUserId);
  
  const isCurrentUser = targetUserId === currentUser?.id;

  const getReliabilityScoreColor = (score: number) => {
    if (score >= 80) return '#10B981'; // Green - Excellent
    if (score >= 60) return '#F59E0B'; // Yellow - Good
    return '#EF4444'; // Red - Needs improvement
  };

  const handleSendFriendRequest = () => {
    Alert.alert(
      'Send Friend Request',
      'Would you like to send a friend request?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send Request', onPress: () => {
          Alert.alert('Success', 'Friend request sent!');
        }}
      ]
    );
  };

  const handleViewBadge = (badge: CommunityBadge) => {
    setSelectedBadge(badge);
    setShowBadgeModal(true);
  };

  const renderReliabilityScore = () => {
    if (!userReliabilityScore) return null;

    return (
      <View style={[styles.scoreCard, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
        <Text style={[styles.scoreTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          Reliability Score
        </Text>
        
        <View style={styles.mainScore}>
          <Text style={[styles.scoreValue, { color: getReliabilityScoreColor(userReliabilityScore.score) }]}>
            {userReliabilityScore.score}
          </Text>
          <Text style={[styles.scoreLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            / 100
          </Text>
        </View>
        
        <Text style={[styles.scoreInterpretation, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          {ReliabilityScoreService.getReliabilityInterpretation(userReliabilityScore.score)}
        </Text>
        
        <View style={styles.componentScores}>
          <View style={styles.componentScore}>
            <Text style={[styles.componentLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Payments
            </Text>
            <Text style={[styles.componentValue, { color: getReliabilityScoreColor(userReliabilityScore.paymentScore) }]}>
              {userReliabilityScore.paymentScore}
            </Text>
          </View>
          <View style={styles.componentScore}>
            <Text style={[styles.componentLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Chores
            </Text>
            <Text style={[styles.componentValue, { color: getReliabilityScoreColor(userReliabilityScore.choreScore) }]}>
              {userReliabilityScore.choreScore}
            </Text>
          </View>
          <View style={styles.componentScore}>
            <Text style={[styles.componentLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Rideshare
            </Text>
            <Text style={[styles.componentValue, { color: getReliabilityScoreColor(userReliabilityScore.rideshareScore) }]}>
              {userReliabilityScore.rideshareScore}
            </Text>
          </View>
          <View style={styles.componentScore}>
            <Text style={[styles.componentLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Disputes
            </Text>
            <Text style={[styles.componentValue, { color: getReliabilityScoreColor(userReliabilityScore.disputeScore) }]}>
              {userReliabilityScore.disputeScore}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderBadges = () => {
    if (userBadges.length === 0) return null;

    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          Badges ({userBadges.length})
        </Text>
        <View style={styles.badgesGrid}>
          {userBadges.map((badge) => (
            <TouchableOpacity
              key={badge.id}
              style={[styles.badgeCard, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}
              onPress={() => handleViewBadge(badge)}
            >
              <Ionicons name={badge.icon as any} size={24} color="#F59E0B" />
              <Text style={[styles.badgeName, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                {badge.name}
              </Text>
              <Text style={[styles.badgeDescription, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                {badge.description}
              </Text>
              <Text style={[styles.badgeDate, { color: isDark ? '#6B7280' : '#9CA3AF' }]}>
                {badge.earnedAt.toLocaleDateString()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const renderVibeTags = () => {
    if (userVibeTags.length === 0) return null;

    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          Vibes ({userVibeTags.length})
        </Text>
        <View style={styles.vibeTagsContainer}>
          {userVibeTags.map((tag) => (
            <View
              key={tag.id}
              style={[
                styles.vibeTag,
                { backgroundColor: isDark ? '#374151' : '#F3F4F6' }
              ]}
            >
              <Text style={[styles.vibeTagText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                {tag.tag.replace('_', ' ')}
              </Text>
              {tag.isVerified && (
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              )}
              <Text style={[styles.verificationCount, { color: isDark ? '#6B7280' : '#9CA3AF' }]}>
                {tag.verificationCount} verifications
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderActivityStats = () => {
    if (!userReliabilityScore) return null;

    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          Activity Stats
        </Text>
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}>
            <Ionicons name="card" size={24} color="#10B981" />
            <Text style={[styles.statValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {userReliabilityScore.totalPayments}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Total Payments
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={[styles.statValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {userReliabilityScore.completedChores}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Completed Chores
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}>
            <Ionicons name="car" size={24} color="#10B981" />
            <Text style={[styles.statValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {userReliabilityScore.totalRides}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Total Rides
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}>
            <Ionicons name="shield-checkmark" size={24} color="#10B981" />
            <Text style={[styles.statValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {userReliabilityScore.resolvedDisputes}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Resolved Disputes
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderListings = () => {
    const hasRooms = userRooms.length > 0;
    const hasItems = userItems.length > 0;

    if (!hasRooms && !hasItems) {
      return (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
            Listings
          </Text>
          <Text style={[styles.emptyText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            No active listings
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          Active Listings
        </Text>
        
        {hasRooms && (
          <View style={styles.listingsSection}>
            <Text style={[styles.listingsSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Rooms ({userRooms.length})
            </Text>
            {userRooms.slice(0, 2).map((room) => (
              <View key={room.id} style={[styles.listingCard, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}>
                <Text style={[styles.listingTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                  {room.title}
                </Text>
                <Text style={[styles.listingPrice, { color: '#10B981' }]}>
                  ${room.rent}/month
                </Text>
                <Text style={[styles.listingLocation, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  {room.city}, {room.state}
                </Text>
              </View>
            ))}
          </View>
        )}
        
        {hasItems && (
          <View style={styles.listingsSection}>
            <Text style={[styles.listingsSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Marketplace Items ({userItems.length})
            </Text>
            {userItems.slice(0, 2).map((item) => (
              <View key={item.id} style={[styles.listingCard, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}>
                <Text style={[styles.listingTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                  {item.title}
                </Text>
                <Text style={[styles.listingPrice, { color: '#10B981' }]}>
                  ${item.price}
                </Text>
                <Text style={[styles.listingLocation, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  {item.city}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          {isCurrentUser ? 'My Profile' : 'User Profile'}
        </Text>
        {!isCurrentUser && (
          <TouchableOpacity
            style={[styles.friendButton, { backgroundColor: colors.primary }]}
            onPress={handleSendFriendRequest}
          >
            <Ionicons name="person-add" size={20} color={colors.textInverse} />
          </TouchableOpacity>
        )}
      </View>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'overview' && { borderBottomColor: '#3B82F6' }
          ]}
          onPress={() => setSelectedTab('overview')}
        >
          <Text style={[ 
            styles.tabText,
            { color: colors.textPrimary },
            selectedTab === 'overview' && { color: colors.primary }
          ]}>
            Overview
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'activity' && { borderBottomColor: '#3B82F6' }
          ]}
          onPress={() => setSelectedTab('activity')}
        >
          <Text style={[ 
            styles.tabText,
            { color: colors.textPrimary },
            selectedTab === 'activity' && { color: colors.primary }
          ]}>
            Activity
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'listings' && { borderBottomColor: '#3B82F6' }
          ]}
          onPress={() => setSelectedTab('listings')}
        >
          <Text style={[ 
            styles.tabText,
            { color: colors.textPrimary },
            selectedTab === 'listings' && { color: colors.primary }
          ]}>
            Listings
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={[styles.content, { backgroundColor: colors.background }]}>
        {selectedTab === 'overview' && (
          <View style={styles.tabContent}>
            {renderReliabilityScore()}
            {renderBadges()}
            {renderVibeTags()}
          </View>
        )}

        {selectedTab === 'activity' && (
          <View style={styles.tabContent}>
            {renderActivityStats()}
          </View>
        )}

        {selectedTab === 'listings' && (
          <View style={styles.tabContent}>
            {renderListings()}
          </View>
        )}
      </ScrollView>

      {/* Badge Modal */}
      <Modal
        visible={showBadgeModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.modal }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Badge Details
            </Text>
            <TouchableOpacity onPress={() => setShowBadgeModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          
          {selectedBadge && (
            <View style={styles.modalContent}>
              <View style={styles.badgeModalHeader}>
                <Ionicons name={selectedBadge.icon as any} size={48} color="#F59E0B" />
                <Text style={[styles.badgeModalName, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                  {selectedBadge.name}
                </Text>
                <Text style={[styles.badgeModalDescription, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                  {selectedBadge.description}
                </Text>
              </View>
              
              <View style={styles.badgeModalDetails}>
                <View style={styles.badgeDetail}>
                  <Text style={[styles.badgeDetailLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    Type
                  </Text>
                  <Text style={[styles.badgeDetailValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                    {selectedBadge.type}
                  </Text>
                </View>
                <View style={styles.badgeDetail}>
                  <Text style={[styles.badgeDetailLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    Earned
                  </Text>
                  <Text style={[styles.badgeDetailValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                    {selectedBadge.earnedAt.toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.badgeDetail}>
                  <Text style={[styles.badgeDetailLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    Status
                  </Text>
                  <Text style={[styles.badgeDetailValue, { color: selectedBadge.isActive ? '#10B981' : '#EF4444' }]}>
                    {selectedBadge.isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  friendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  tabContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  scoreCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 24,
  },
  scoreTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  mainScore: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  scoreLabel: {
    fontSize: 24,
    fontWeight: '600',
    marginLeft: 4,
  },
  scoreInterpretation: {
    fontSize: 16,
    marginBottom: 16,
  },
  componentScores: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  componentScore: {
    alignItems: 'center',
  },
  componentLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  componentValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  badgeCard: {
    width: (width - 48) / 2,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
    textAlign: 'center',
  },
  badgeDescription: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
  },
  badgeDate: {
    fontSize: 10,
  },
  vibeTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  vibeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  vibeTagText: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  verificationCount: {
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: (width - 48) / 2,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  listingsSection: {
    marginBottom: 20,
  },
  listingsSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  listingCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  listingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  listingPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  listingLocation: {
    fontSize: 14,
  },
  modalContainer: {
    flex: 1,
    paddingTop: 50,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  badgeModalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  badgeModalName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 8,
  },
  badgeModalDescription: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  badgeModalDetails: {
    gap: 16,
  },
  badgeDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  badgeDetailLabel: {
    fontSize: 16,
  },
  badgeDetailValue: {
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
}); 