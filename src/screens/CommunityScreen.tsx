import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  RefreshControl,
  StyleSheet,
  Dimensions,
  TextInput,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useChoreStore } from '../state/useChoreStore';
import { 
  CommunityMember, 
  DependencyScore, 
  CommunityInsight,
  ReliabilityScore,
  CommunityBadge,
  VibeTag,
  RoomListing,
  RoommateSearch,
  MarketplaceItem,
  CommunityLeaderboard
} from '../types';
import { ReliabilityScoreService } from '../services/reliabilityScoreService';
import { BadgeService } from '../services/badgeService';
import { MarketplaceService } from '../services/marketplaceService';

const { width } = Dimensions.get('window');

export default function CommunityScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { 
    currentUser, 
    settings, 
    communityMembers, 
    dependencyScores, 
    communityInsights,
    reliabilityScores,
    communityBadges,
    vibeTags,
    roomListings,
    roommateSearches,
    marketplaceItems,
    communityLeaderboards,
    loadCommunityMembers, 
    loadDependencyScores, 
    loadCommunityInsights,
    loadReliabilityScores,
    loadCommunityBadges,
    loadVibeTags,
    loadRoomListings,
    loadRoommateSearches,
    loadMarketplaceItems,
    loadCommunityLeaderboards
  } = useUserStore();
  const { expenses, groups } = useExpenseStore();
  const { chores } = useChoreStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'members' | 'leaderboard' | 'marketplace' | 'rooms'>('members');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'shared_accommodation' | 'travel'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState<'room' | 'search' | 'item'>('room');
  
  const isDark = settings.theme === 'dark';

  useEffect(() => {
    loadCommunityData();
  }, []);

  const loadCommunityData = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadCommunityMembers(),
        loadDependencyScores(),
        loadCommunityInsights(),
        loadReliabilityScores(),
        loadCommunityBadges(),
        loadVibeTags(),
        loadRoomListings(),
        loadRoommateSearches(),
        loadMarketplaceItems(),
        loadCommunityLeaderboards()
      ]);
    } catch (error) {
      console.error('Error loading community data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    loadCommunityData();
  };

  const getReliabilityScoreColor = (score: number) => {
    if (score >= 80) return '#10B981'; // Green - Excellent
    if (score >= 60) return '#F59E0B'; // Yellow - Good
    return '#EF4444'; // Red - Needs improvement
  };

  const renderMemberCard = ({ item }: { item: CommunityMember }) => {
    const reliabilityScore = (reliabilityScores || []).find(s => s.userId === item.userId);
    const userBadges = (communityBadges || []).filter(b => b.userId === item.userId);
    const userVibeTags = (vibeTags || []).filter(t => t.userId === item.userId);
    const isCurrentUser = item.userId === currentUser?.id;

    return (
      <TouchableOpacity
        style={[
          styles.memberCard,
          {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderColor: isDark ? '#374151' : '#E5E7EB',
          }
        ]}
        onPress={() => {
          if (!isCurrentUser) {
            Alert.alert(
              'View Profile',
              `What would you like to do?`,
              [
                { text: 'View Profile', onPress: () => (navigation as any).navigate('UserProfile', { userId: item.userId }) },
                { text: 'Send Friend Request', onPress: () => handleSendFriendRequest(item.userId) },
                { text: 'Cancel', style: 'cancel' }
              ]
            );
                      } else {
              (navigation as any).navigate('UserProfile', { userId: item.userId });
            }
        }}
      >
        <View style={styles.memberHeader}>
          <Image
            source={{ uri: item.profilePicture || 'https://via.placeholder.com/50' }}
            style={styles.memberAvatar}
          />
          <View style={styles.memberInfo}>
            <Text style={[styles.memberName, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {item.userName}
              {isCurrentUser && ' (You)'}
            </Text>
            <Text style={[styles.memberLocation, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {item.location?.city}, {item.location?.country}
            </Text>
          </View>
          {reliabilityScore && (
            <View style={styles.scoreBadge}>
              <Text style={[styles.scoreText, { color: getReliabilityScoreColor(reliabilityScore.score) }]}>
                {reliabilityScore.score}
              </Text>
              <Text style={[styles.scoreLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                Reliability
              </Text>
            </View>
          )}
        </View>

        {/* Badges */}
        {userBadges.length > 0 && (
          <View style={styles.badgesContainer}>
            <Text style={[styles.sectionTitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Badges
            </Text>
            <View style={styles.badgesList}>
              {userBadges.slice(0, 3).map((badge, index) => (
                <View key={badge.id} style={styles.badgeItem}>
                  <Ionicons name={badge.icon as any} size={16} color="#F59E0B" />
                  <Text style={[styles.badgeText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                    {badge.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Vibe Tags */}
        {userVibeTags.length > 0 && (
          <View style={styles.vibeTagsContainer}>
            <Text style={[styles.sectionTitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Vibes
            </Text>
            <View style={styles.vibeTagsList}>
              {userVibeTags.slice(0, 4).map((tag, index) => (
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
                    <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.memberStats}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {item.totalExpenses}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Expenses
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {item.totalChores}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Chores
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {item.totalPoints}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Points
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {item.friendsCount}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Friends
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderLeaderboardCard = ({ item, index }: { item: CommunityLeaderboard['entries'][0], index: number }) => {
    return (
      <View
        style={[
          styles.leaderboardCard,
          {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderColor: isDark ? '#374151' : '#E5E7EB',
          }
        ]}
      >
        <View style={styles.leaderboardCardHeader}>
          <View style={styles.rankContainer}>
            <Text style={[styles.rankText, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              #{item.rank}
            </Text>
          </View>
          <View style={styles.leaderboardInfo}>
            <Text style={[styles.leaderboardName, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {item.userName}
            </Text>
            <Text style={[styles.leaderboardScore, { color: getReliabilityScoreColor(item.reliabilityScore) }]}>
              Reliability: {item.reliabilityScore}
            </Text>
          </View>
          <View style={styles.leaderboardStats}>
            <Text style={[styles.leaderboardStat, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {item.totalExpenses} expenses
            </Text>
            <Text style={[styles.leaderboardStat, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {item.totalChores} chores
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderRoomCard = ({ item }: { item: RoomListing }) => {
    return (
      <TouchableOpacity
        style={[
          styles.roomCard,
          {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderColor: isDark ? '#374151' : '#E5E7EB',
          }
        ]}
        onPress={() => handleViewRoom(item)}
      >
        <View style={styles.roomHeader}>
          <Text style={[styles.roomTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
            {item.title}
          </Text>
          <Text style={[styles.roomPrice, { color: '#10B981' }]}>
            ${item.rent}/month
          </Text>
        </View>
        
        <Text style={[styles.roomDescription, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          {item.description}
        </Text>
        
        <View style={styles.roomDetails}>
          <View style={styles.roomDetail}>
            <Ionicons name="location" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
            <Text style={[styles.roomDetailText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {item.city}, {item.state}
            </Text>
          </View>
          <View style={styles.roomDetail}>
            <Ionicons name="bed" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
            <Text style={[styles.roomDetailText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {item.roomType}
            </Text>
          </View>
        </View>
        
        <View style={styles.roomTags}>
          {item.lifestyleTags.slice(0, 3).map((tag, index) => (
            <View
              key={index}
              style={[
                styles.roomTag,
                { backgroundColor: isDark ? '#374151' : '#F3F4F6' }
              ]}
            >
              <Text style={[styles.roomTagText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                {tag.replace('_', ' ')}
              </Text>
            </View>
          ))}
        </View>
        
        <View style={styles.roomFooter}>
          <Text style={[styles.roomUser, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            by {item.userName}
          </Text>
          <Text style={[styles.roomReliability, { color: getReliabilityScoreColor(item.userReliabilityScore) }]}>
            {item.userReliabilityScore} reliability
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderMarketplaceCard = ({ item }: { item: MarketplaceItem }) => {
    return (
      <TouchableOpacity
        style={[
          styles.marketplaceCard,
          {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderColor: isDark ? '#374151' : '#E5E7EB',
          }
        ]}
        onPress={() => handleViewItem(item)}
      >
        <View style={styles.marketplaceHeader}>
          <Text style={[styles.marketplaceTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
            {item.title}
          </Text>
          <Text style={[styles.marketplacePrice, { color: '#10B981' }]}>
            ${item.price}
          </Text>
        </View>
        
        <Text style={[styles.marketplaceDescription, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          {item.description}
        </Text>
        
        <View style={styles.marketplaceDetails}>
          <View style={styles.marketplaceDetail}>
            <Ionicons name="cube" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
            <Text style={[styles.marketplaceDetailText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {item.condition}
            </Text>
          </View>
          <View style={styles.marketplaceDetail}>
            <Ionicons name="location" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
            <Text style={[styles.marketplaceDetailText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {item.city}
            </Text>
          </View>
        </View>
        
        {item.isBundle && (
          <View style={styles.bundleBadge}>
            <Ionicons name="gift" size={16} color="#F59E0B" />
            <Text style={[styles.bundleText, { color: '#F59E0B' }]}>
              Bundle - {item.bundleDiscount}% off
            </Text>
          </View>
        )}
        
        <View style={styles.marketplaceFooter}>
          <Text style={[styles.marketplaceUser, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            by {item.userName}
          </Text>
          <Text style={[styles.marketplaceReliability, { color: getReliabilityScoreColor(item.userReliabilityScore) }]}>
            {item.userReliabilityScore} reliability
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const handleSendFriendRequest = async (userId: string) => {
    try {
      Alert.alert('Success', 'Friend request sent successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to send friend request');
    }
  };

  const handleViewRoom = (room: RoomListing) => {
    Alert.alert(
      'Room Details',
      `${room.title}\n\n${room.description}\n\nRent: $${room.rent}/month\nDeposit: $${room.deposit}\nLocation: ${room.address}, ${room.city}, ${room.state}`,
      [
        { text: 'Contact', onPress: () => handleContactUser(room.userId) },
        { text: 'Close', style: 'cancel' }
      ]
    );
  };

  const handleViewItem = (item: MarketplaceItem) => {
    Alert.alert(
      'Item Details',
      `${item.title}\n\n${item.description}\n\nPrice: $${item.price}\nCondition: ${item.condition}\nLocation: ${item.pickupLocation}`,
      [
        { text: 'Contact', onPress: () => handleContactUser(item.userId) },
        { text: 'Close', style: 'cancel' }
      ]
    );
  };

  const handleContactUser = (userId: string) => {
    Alert.alert('Contact', 'This would open a chat or contact form in the real app.');
  };

  const handleCreateListing = () => {
    (navigation as any).navigate('CreateListing');
  };

  const filteredMembers = (communityMembers || []).filter(member => {
    const matchesSearch = member.userName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterType === 'all' || 
      member.preferences?.lookingFor?.includes(filterType);
    return matchesSearch && matchesFilter;
  });

  const currentLeaderboard = communityLeaderboards[0] || { entries: [] };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDark ? '#F9FAFB' : '#111827'}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          Community
        </Text>
        <View style={styles.headerRight}>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => (navigation as any).navigate('OnboardingChecklist')}
          >
            <Ionicons
              name="list"
              size={24}
              color={isDark ? '#F9FAFB' : '#111827'}
            />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={handleRefresh}
          >
            <Ionicons
              name="refresh"
              size={24}
              color={isDark ? '#F9FAFB' : '#111827'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'members' && { borderBottomColor: '#3B82F6' }
          ]}
          onPress={() => setSelectedTab('members')}
        >
                      <Text style={[
              styles.tabText,
              { color: isDark ? '#F9FAFB' : '#111827' },
              selectedTab === 'members' && { color: '#3B82F6' }
            ]}>
              Members ({(communityMembers || []).length})
            </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'leaderboard' && { borderBottomColor: '#3B82F6' }
          ]}
          onPress={() => setSelectedTab('leaderboard')}
        >
          <Text style={[
            styles.tabText,
            { color: isDark ? '#F9FAFB' : '#111827' },
            selectedTab === 'leaderboard' && { color: '#3B82F6' }
          ]}>
            Leaderboard
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'rooms' && { borderBottomColor: '#3B82F6' }
          ]}
          onPress={() => setSelectedTab('rooms')}
        >
          <Text style={[
            styles.tabText,
            { color: isDark ? '#F9FAFB' : '#111827' },
            selectedTab === 'rooms' && { color: '#3B82F6' }
          ]}>
            Rooms ({roomListings.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === 'marketplace' && { borderBottomColor: '#3B82F6' }
          ]}
          onPress={() => setSelectedTab('marketplace')}
        >
          <Text style={[
            styles.tabText,
            { color: isDark ? '#F9FAFB' : '#111827' },
            selectedTab === 'marketplace' && { color: '#3B82F6' }
          ]}>
            Marketplace ({marketplaceItems.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {selectedTab === 'members' && (
          <View style={styles.tabContent}>
            {/* Search and Filter */}
            <View style={styles.searchContainer}>
              <View style={[styles.searchInput, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}>
                <Ionicons
                  name="search"
                  size={20}
                  color={isDark ? '#9CA3AF' : '#6B7280'}
                />
                <TextInput
                  style={[styles.searchText, { color: isDark ? '#F9FAFB' : '#111827' }]}
                  placeholder="Search members..."
                  placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
              <TouchableOpacity
                style={[styles.filterButton, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}
                onPress={() => {
                  Alert.alert(
                    'Filter',
                    'Select filter type',
                    [
                      { text: 'All', onPress: () => setFilterType('all') },
                      { text: 'Shared Accommodation', onPress: () => setFilterType('shared_accommodation') },
                      { text: 'Travel', onPress: () => setFilterType('travel') },
                      { text: 'Cancel', style: 'cancel' }
                    ]
                  );
                }}
              >
                <Ionicons
                  name="filter"
                  size={20}
                  color={isDark ? '#9CA3AF' : '#6B7280'}
                />
              </TouchableOpacity>
            </View>

            <FlatList
              data={filteredMembers}
              renderItem={renderMemberCard}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {selectedTab === 'leaderboard' && (
          <View style={styles.tabContent}>
            <View style={styles.leaderboardHeader}>
              <Text style={[styles.leaderboardTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                Top Reliable Members
              </Text>
              <Text style={[styles.leaderboardSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                Based on reliability scores
              </Text>
            </View>
            
            <FlatList
              data={currentLeaderboard.entries}
              renderItem={renderLeaderboardCard}
              keyExtractor={(item) => item.userId}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {selectedTab === 'rooms' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                Available Rooms
              </Text>
              <TouchableOpacity
                style={[styles.createButton, { backgroundColor: '#10B981' }]}
                onPress={() => {
                  setCreateType('room');
                  setShowCreateModal(true);
                }}
              >
                <Ionicons name="add" size={20} color="white" />
                <Text style={styles.createButtonText}>List Room</Text>
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={roomListings}
              renderItem={renderRoomCard}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {selectedTab === 'marketplace' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                Move-Out Items
              </Text>
              <TouchableOpacity
                style={[styles.createButton, { backgroundColor: '#10B981' }]}
                onPress={() => {
                  setCreateType('item');
                  setShowCreateModal(true);
                }}
              >
                <Ionicons name="add" size={20} color="white" />
                <Text style={styles.createButtonText}>Sell Item</Text>
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={marketplaceItems}
              renderItem={renderMarketplaceCard}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}
      </ScrollView>

      {/* Create Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              {createType === 'room' ? 'List Your Room' : 
               createType === 'search' ? 'Find Roommate' : 'Sell Item'}
            </Text>
            <TouchableOpacity onPress={() => setShowCreateModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#F9FAFB' : '#111827'} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <Text style={[styles.modalDescription, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {createType === 'room' ? 'Share your room with the community' :
               createType === 'search' ? 'Find the perfect roommate' : 'Sell items before moving out'}
            </Text>
            
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: '#10B981' }]}
              onPress={() => {
                setShowCreateModal(false);
                Alert.alert('Coming Soon', 'This feature will be implemented in the next update!');
              }}
            >
              <Text style={styles.modalButtonText}>Get Started</Text>
            </TouchableOpacity>
          </ScrollView>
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerButton: {
    padding: 8,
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
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  tabContent: {
    padding: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
  },
  filterButton: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  memberCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  memberAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  memberLocation: {
    fontSize: 14,
  },
  scoreBadge: {
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  scoreLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  badgesContainer: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  badgesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badgeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  vibeTagsContainer: {
    marginBottom: 12,
  },
  vibeTagsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  vibeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  vibeTagText: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  memberStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  leaderboardHeader: {
    marginBottom: 16,
  },
  leaderboardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  leaderboardSubtitle: {
    fontSize: 14,
  },
  leaderboardCard: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  leaderboardCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  leaderboardInfo: {
    flex: 1,
  },
  leaderboardName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  leaderboardScore: {
    fontSize: 14,
    fontWeight: '600',
  },
  leaderboardStats: {
    alignItems: 'flex-end',
  },
  leaderboardStat: {
    fontSize: 12,
    marginBottom: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  createButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  roomCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  roomTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  roomPrice: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  roomDescription: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  roomDetails: {
    marginBottom: 12,
  },
  roomDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  roomDetailText: {
    fontSize: 14,
  },
  roomTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  roomTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roomTagText: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  roomFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roomUser: {
    fontSize: 12,
  },
  roomReliability: {
    fontSize: 12,
    fontWeight: '600',
  },
  marketplaceCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  marketplaceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  marketplaceTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  marketplacePrice: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  marketplaceDescription: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  marketplaceDetails: {
    marginBottom: 12,
  },
  marketplaceDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  marketplaceDetailText: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  bundleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 12,
    gap: 4,
  },
  bundleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  marketplaceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  marketplaceUser: {
    fontSize: 12,
  },
  marketplaceReliability: {
    fontSize: 12,
    fontWeight: '600',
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
  modalDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },
  modalButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
}); 