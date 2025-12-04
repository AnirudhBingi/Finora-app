import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, Alert, FlatList, ActivityIndicator, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';

import { User, FriendRequest, Group } from '../types';

import { importContactsAndMatch } from '../services/contactsService';
import { 
  BoldCard, 
  BoldActionButton, 
  BoldMetricCard, 
  BoldQuickActionGrid,
  TabBar
} from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import TopBar from '../components/TopBar';
import { RootStackParamList } from '../types';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';

type AddFriendScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProps = NativeStackScreenProps<RootStackParamList, 'AddFriend'>;


type NavigationProps = {
  navigate: (screen: string, params?: any) => void;
  goBack: () => void;
  addListener: (event: string, callback: () => void) => () => void;
};

export default function AddFriendScreen() {
  const navigation = useNavigation<NavigationProps>();
  const route = useRoute() as any;
  const { colors } = useTheme();
  const { 
    settings, 
    friends, 
    friendRequests,
    currentUser,
    sendFriendRequest, 
    searchUsers, 
    getFriendshipStatus,
    acceptFriendRequest,
    declineFriendRequest,
    cancelFriendRequest,
    removeFriend
  } = useUserStore();

  const { groups, addGroup, updateGroup, deleteGroup, loadGroupsFromFirebase } = useExpenseStore();

  
  // Enhanced friend request management
  const pendingReceived = friendRequests.filter(r => r.status === 'pending' && r.toUserId === currentUser?.id).filter(Boolean);
  const pendingSent = friendRequests.filter(r => r.status === 'pending' && r.fromUserId === currentUser?.id).filter(Boolean);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'discover' | 'invite' | 'friends' | 'groups' | 'contacts'>('discover');
  const [contactMatches, setContactMatches] = useState<User[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDescription, setEditGroupDescription] = useState('');
  const [managingGroup, setManagingGroup] = useState<Group | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);



  useEffect(() => {
    if (searchQuery.length >= 2) {
      performSearch();
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  // Load groups when component mounts
  useEffect(() => {
    if (currentUser?.id) {
      setGroupsLoading(true);
      loadGroupsFromFirebase(currentUser.id).finally(() => setGroupsLoading(false));
    }
  }, [currentUser?.id]);

  // Debug logging for groups data
  useEffect(() => {
    if (groups) {
      console.log('🔍 Groups data:', groups);
      console.log('🔍 Groups length:', groups.length);
      console.log('🔍 Groups IDs:', groups.map(g => g?.id));
    }
  }, [groups]);

  // Refresh groups when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (currentUser?.id) {
        setGroupsLoading(true);
        loadGroupsFromFirebase(currentUser.id).finally(() => setGroupsLoading(false));
      }
    });

    return unsubscribe;
  }, [navigation, currentUser?.id]);

  const performSearch = async () => {
    setLoading(true);
    try {
      const results = await searchUsers(searchQuery);
      setSearchResults(results);
    } catch (error) {
      Alert.alert('Error', 'Failed to search users');
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = async (userId: string) => {
    try {
      await sendFriendRequest(userId, `Hi! I'd like to add you as a friend on BillChop.`);
      Alert.alert('Success!', 'Friend request sent successfully');
      // Refresh search results to show updated status
      if (searchQuery.length >= 2) {
        performSearch();
      }
      // Refresh contact matches if they exist
      if (contactMatches.length > 0) {
        const matches = await importContactsAndMatch();
        setContactMatches(matches);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to send friend request. Please try again.');
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await acceptFriendRequest(requestId);
      Alert.alert('Success!', 'Friend request accepted');
    } catch (error) {
      Alert.alert('Error', 'Failed to accept friend request');
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    try {
      await declineFriendRequest(requestId);
      Alert.alert('Success!', 'Friend request declined');
    } catch (error) {
      Alert.alert('Error', 'Failed to decline friend request');
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    try {
      await cancelFriendRequest(requestId);
      Alert.alert('Success!', 'Friend request cancelled');
    } catch (error) {
      Alert.alert('Error', 'Failed to cancel friend request');
    }
  };

  const handleUnfriend = async (friendId: string, friendName: string) => {
    Alert.alert(
      'Unfriend User',
      `Are you sure you want to remove ${friendName} from your friends list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Unfriend', 
          style: 'destructive',
          onPress: async () => {
            try {
              await removeFriend(friendId);
              Alert.alert('Success!', `${friendName} has been removed from your friends list`);
              // The friends list will automatically update due to Zustand state management
            } catch (error) {
              Alert.alert('Error', 'Failed to remove friend. Please try again.');
            }
          }
        }
      ]
    );
  };





  const handleNavigateToFriendRequests = () => {
    navigation.navigate('FriendRequests');
  };

  const handleFriendRequestAction = async (requestId: string, action: 'accept' | 'decline' | 'cancel') => {
    try {
      switch (action) {
        case 'accept':
          await acceptFriendRequest(requestId);
          Alert.alert('Success!', 'Friend request accepted');
          // If opened for rideshare, auto-add as favorite rider
          if (route?.params?.addAsFavoriteRider) {
            try {
              const request = friendRequests.find(r => r.id === requestId);
              const newFriendId = request?.fromUserId === currentUser?.id ? request?.toUserId : request?.fromUserId;
              const friend = friends.find(f => f.id === newFriendId);
              if (friend) {
                const { useRideLoggerStore } = await import('../state/useRideLoggerStore');
                useRideLoggerStore.getState().addFavoriteRider({ id: friend.id, name: friend.name, rate: 0.5, rateType: 'per_mile', commonDestination: '' } as any);
              }
            } catch {}
          }
          // Refresh friends list when accepting a request
          // The friends list will automatically update due to Zustand state management
          break;
        case 'decline':
          await declineFriendRequest(requestId);
          Alert.alert('Success!', 'Friend request declined');
          break;
        case 'cancel':
          await cancelFriendRequest(requestId);
          Alert.alert('Success!', 'Friend request cancelled');
          break;
      }
      // Refresh the UI to show updated friend requests
      // This will trigger a re-render with updated pendingReceived/pendingSent
    } catch (error) {
      Alert.alert('Error', `Failed to ${action} friend request. Please try again.`);
    }
  };

  const handleCreateGroup = () => {
    Alert.alert('Create Group', 'Create new expense group');
  };

  const handleCreateRide = () => {
    Alert.alert('Add Ride', 'Log a shared ride');
  };

  const handleReceiptScan = () => {
    Alert.alert('Scan Receipt', 'Scan receipt to add expense');
  };

  const handleAddChore = () => {
    Alert.alert('Add Chore', 'Create a new chore task');
  };



  const renderInviteMethod = (title: string, description: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void) => (
    <BoldCard
      color={colors.surface}
      style={{ marginBottom: 12 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: colors.success,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12
        }}>
          <Ionicons name={icon} size={24} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{
            fontSize: 16,
            fontWeight: '600',
            color: colors.textPrimary,
            marginBottom: 4
          }}>
            {title}
          </Text>
          <Text style={{
            fontSize: 14,
            color: colors.textSecondary
          }}>
            {description}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </View>
    </BoldCard>
  );





  const renderUserItem = ({ item }: { item: User }) => {
    // Safety check for invalid user data
    if (!item || !item.id) {
      return null;
    }
    
    const friendshipStatus = getFriendshipStatus(item.id);
    
    let buttonText = 'Add Friend';
    let buttonColor = colors.primary;
    let buttonDisabled = false;
    let buttonIcon: keyof typeof Ionicons.glyphMap = 'person-add';

    switch (friendshipStatus.status) {
      case 'friends':
        buttonText = 'Friends';
        buttonColor = colors.success;
        buttonDisabled = true;
        buttonIcon = 'checkmark-circle';
        break;
      case 'pending_sent':
        buttonText = 'Pending';
        buttonColor = colors.warning;
        buttonDisabled = true;
        buttonIcon = 'time';
        break;
      case 'pending_received':
        buttonText = 'Respond';
        buttonColor = colors.accent;
        buttonIcon = 'mail';
        break;
    }

    return (
      <BoldCard
        color={colors.surface}
        style={{ marginBottom: 12 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 18 }}>
              {item.name && item.name.length > 0 ? item.name.charAt(0).toUpperCase() : '?'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 4
            }}>
              {item.name || 'Unknown User'}
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary
            }}>
              {item.email || 'No email'}
            </Text>
          </View>
          <Pressable
            onPress={() => handleSendRequest(item.id)}
            disabled={buttonDisabled}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 16,
              backgroundColor: buttonDisabled ? colors.textTertiary : buttonColor,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: buttonColor,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 4,
              elevation: 3,
              opacity: buttonDisabled ? 0.6 : 1,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>
              {buttonText}
            </Text>
          </Pressable>
        </View>
      </BoldCard>
    );
  };

  const handleEditGroup = (group: Group) => {
    setEditingGroup(group);
    setEditGroupName(group.name);
    setEditGroupDescription(group.description || '');
  };

  const handleSaveGroupEdit = async () => {
    if (!editingGroup || !editGroupName.trim()) return;
    
    try {
      await updateGroup(editingGroup.id, {
        name: editGroupName.trim(),
        description: editGroupDescription.trim()
      });
      
      Alert.alert('Success', 'Group updated successfully');
      setEditingGroup(null);
      setEditGroupName('');
      setEditGroupDescription('');
      
      // Refresh groups
      if (currentUser?.id) {
        loadGroupsFromFirebase(currentUser.id);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update group. Please try again.');
    }
  };

  const handleCancelGroupEdit = () => {
    setEditingGroup(null);
    setEditGroupName('');
    setEditGroupDescription('');
  };

  const handleManageGroupMembers = (group: Group) => {
    setManagingGroup(group);
    setSelectedMembers([...group.members]);
  };

  const handleSaveGroupMembers = async () => {
    if (!managingGroup) return;
    
    try {
      await updateGroup(managingGroup.id, {
        members: selectedMembers
      });
      
      Alert.alert('Success', 'Group members updated successfully');
      setManagingGroup(null);
      setSelectedMembers([]);
      
      // Refresh groups
      if (currentUser?.id) {
        loadGroupsFromFirebase(currentUser.id);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update group members. Please try again.');
    }
  };

  const handleCancelGroupMembers = () => {
    setManagingGroup(null);
    setSelectedMembers([]);
  };

  const toggleMember = (friendId: string) => {
    setSelectedMembers(prev => 
      prev.includes(friendId) 
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    );
  };

  const renderFriendItem = ({ item }: { item: User }) => {
    // Safety check for invalid user data
    if (!item || !item.id) {
      return null;
    }
    
    return (
      <BoldCard
        color={colors.surface}
        style={{ marginBottom: 12 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 18 }}>
              {item.name && item.name.length > 0 ? item.name.charAt(0).toUpperCase() : '?'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 4
            }}>
              {item.name || 'Unknown User'}
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary
            }}>
              {item.email || 'No email'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Pressable
              onPress={() => {
                // Navigate to existing chat screen with this friend
                try {
                  navigation.navigate('Chat', { otherUserId: item.id });
                } catch (e) {
                  Alert.alert('Error', 'Unable to open chat.');
                }
              }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.info,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: colors.info,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <Ionicons name="chatbubble" size={18} color="white" />
            </Pressable>
            <Pressable
              onPress={() => handleUnfriend(item.id, item.name || 'Unknown User')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.error,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: colors.error,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <Ionicons name="person-remove" size={18} color="white" />
            </Pressable>
          </View>
        </View>
      </BoldCard>
    );
  };

  const renderGroupItem = ({ item }: { item: Group }) => {
    // Safety check for invalid group data
    if (!item || !item.id || !item.name) {
      return null;
    }
    
    const memberCount = item.members?.length || 0;
    const isOwner = item.createdBy === currentUser?.id;
    
    return (
      <BoldCard
        color={colors.surface}
        style={{ marginBottom: 12 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <Ionicons name="people-circle" size={24} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 4
            }}>
              {item.name}
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              marginBottom: 4
            }}>
              {memberCount} member{memberCount !== 1 ? 's' : ''} • {item.type || 'other'}
            </Text>
            {item.description && (
              <Text style={{
                fontSize: 12,
                color: colors.textTertiary,
                marginBottom: 4
              }}>
                {item.description}
              </Text>
            )}
            <Text style={{
              fontSize: 11,
              color: colors.textTertiary
            }}>
              Created {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Unknown date'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable
              onPress={() => handleManageGroupMembers(item)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.success,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: colors.success,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <Ionicons name="people" size={16} color="white" />
            </Pressable>
            <Pressable
              onPress={() => handleEditGroup(item)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.info,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: colors.info,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <Ionicons name="create" size={16} color="white" />
            </Pressable>
            {isOwner && (
              <Pressable
                onPress={() => {
                  Alert.alert(
                    'Delete Group',
                    `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { 
                        text: 'Delete', 
                        style: 'destructive',
                        onPress: async () => {
                          try {
                            await deleteGroup(item.id);
                            Alert.alert('Success', `Group "${item.name}" has been deleted`);
                          } catch (error) {
                            Alert.alert('Error', 'Failed to delete group. Please try again.');
                          }
                        }
                      }
                    ]
                  );
                }}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.error,
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: colors.error,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                <Ionicons name="trash" size={16} color="white" />
              </Pressable>
            )}
          </View>
        </View>
      </BoldCard>
    );
  };

  const renderTabContent = () => {
  

    switch (selectedTab) {
      case 'discover':
        return (
          <View>
            <TextInput
              placeholder="Search for friends by name or email"
              placeholderTextColor={colors.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                color: colors.textPrimary,
                marginBottom: 20,
                borderWidth: 1,
                borderColor: colors.border
              }}
            />
            
            {loading ? (
              <View style={{ alignItems: 'center', padding: 20 }}>
                <Text style={{ color: colors.textSecondary }}>Searching...</Text>
              </View>
            ) : searchResults.length > 0 ? (
              <FlatList
                data={searchResults}
                renderItem={renderUserItem}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
              />
            ) : searchQuery.length >= 2 ? (
              <View style={{ alignItems: 'center', padding: 20 }}>
                <Text style={{ color: colors.textSecondary }}>No users found</Text>
              </View>
            ) : (
              <View style={{ alignItems: 'center', padding: 20 }}>
                <Ionicons name="search" size={48} color={colors.textTertiary} />
                <Text style={{ 
                  color: colors.textSecondary, 
                  fontSize: 16, 
                  marginTop: 12,
                  textAlign: 'center'
                }}>
                  Start typing to discover friends
                </Text>
              </View>
            )}
          </View>
        );

      case 'invite':
        return (
          <View>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16
            }}>
              Invite Methods
            </Text>
            
            {renderInviteMethod(
              'Email Invite',
              'Send invitation via email',
              'mail',
              async () => {
                try {
                  const { shareInvite } = await import('../services/inviteService');
                  await shareInvite('email');
                } catch {
                  Alert.alert('Email Invite', 'Email not available on this device.');
                }
              }
            )}
            
            {renderInviteMethod(
              'SMS Invite',
              'Send invitation via text message',
              'chatbubble',
              async () => {
                try {
                  const { shareInvite } = await import('../services/inviteService');
                  await shareInvite('sms');
                } catch {
                  Alert.alert('SMS Invite', 'SMS not available on this device.');
                }
              }
            )}
            
            {renderInviteMethod(
              'Share Link',
              'Share your unique invite link',
              'share',
              async () => {
                try {
                  const { shareInvite } = await import('../services/inviteService');
                  await shareInvite('share');
                } catch {
                  Alert.alert('Share Link', 'Sharing is not available on this device.');
                }
              }
            )}
            
            {renderInviteMethod(
              'QR Code',
              'Generate QR code for easy sharing',
              'qr-code',
              async () => {
                try {
                  const { openInviteQRCode } = await import('../services/inviteService');
                  await openInviteQRCode(navigation as any);
                } catch {
                  Alert.alert('QR Code', 'Unable to generate QR code.');
                }
              }
            )}
          </View>
        );

      case 'friends':
        return (
          <View>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16
            }}>
              Your Friends ({friends.length})
            </Text>
            
            {friends.length > 0 ? (
              <>
                {/* Friends List */}
                <FlatList
                  data={friends}
                  renderItem={renderFriendItem}
                  keyExtractor={(item) => item.id}
                  showsVerticalScrollIndicator={false}
                  style={{ marginBottom: 24 }}
                />
                

                

              </>
            ) : (
              <View style={{ alignItems: 'center', padding: 40 }}>
                <View style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <Ionicons name="people" size={40} color={colors.textTertiary} />
                </View>
                <Text style={{ 
                  fontSize: 18,
                  fontWeight: '600',
                  color: colors.textPrimary, 
                  marginBottom: 8,
                  textAlign: 'center'
                }}>
                  No friends yet
                </Text>
                <Text style={{ 
                  color: colors.textSecondary, 
                  fontSize: 14, 
                  marginBottom: 20,
                  textAlign: 'center',
                  lineHeight: 20
                }}>
                  Start building your network by discovering friends or importing contacts
                </Text>
              </View>
            )}
          </View>
        );

      case 'groups':
        return (
          <View>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16
            }}>
              Manage Groups
            </Text>
            
            {/* Quick Actions */}
            <View style={{ 
              flexDirection: 'row', 
              gap: 12, 
              marginBottom: 20,
              justifyContent: 'center'
            }}>
              <Pressable
                onPress={() => navigation.navigate('CreateGroup')}
                style={{
                  flex: 1,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 20,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: colors.primary,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                <Text style={{ color: 'white', fontWeight: '600', fontSize: 14 }}>
                  Create Group
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setSelectedTab('friends')}
                style={{
                  flex: 1,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 20,
                  backgroundColor: colors.success,
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: colors.success,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                <Text style={{ color: 'white', fontWeight: '600', fontSize: 14 }}>
                  Add Friends
                </Text>
              </Pressable>
            </View>
            


            {/* Groups List */}
            {groupsLoading ? (
              <View style={{ alignItems: 'center', padding: 40 }}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ 
                  color: colors.textSecondary, 
                  fontSize: 14,
                  marginTop: 16,
                  textAlign: 'center'
                }}>
                  Loading groups...
                </Text>
              </View>
            ) : groups && Array.isArray(groups) && groups.length > 0 ? (
              <FlatList
                data={groups.filter(group => group && group.id && group.name)}
                renderItem={renderGroupItem}
                keyExtractor={(item, index) => `${item.id}-${index}`}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={{ alignItems: 'center', padding: 40 }}>
                <View style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <Ionicons name="people-circle" size={40} color={colors.textTertiary} />
                </View>
                <Text style={{ 
                  fontSize: 18,
                  fontWeight: '600',
                  color: colors.textPrimary, 
                  marginBottom: 8,
                  textAlign: 'center'
                }}>
                  No groups yet
                </Text>
                <Text style={{ 
                  color: colors.textSecondary, 
                  fontSize: 14,
                  marginBottom: 20,
                  textAlign: 'center',
                  lineHeight: 20
                }}>
                  Create your first group to start sharing expenses and chores with friends
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('CreateGroup')}
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    borderRadius: 20,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.3,
                    shadowRadius: 4,
                    elevation: 3,
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: '600', fontSize: 14 }}>
                    Create Group
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Group Edit Modal */}
            {editingGroup && (
              <Modal
                visible={true}
                transparent={true}
                animationType="slide"
                onRequestClose={handleCancelGroupEdit}
              >
                <View style={{
                  flex: 1,
                  backgroundColor: 'rgba(0,0,0,0.5)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 20
                }}>
                  <View style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 24,
                    width: '100%',
                    maxWidth: 400,
                    borderWidth: 1,
                    borderColor: colors.border
                  }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 20,
                      textAlign: 'center'
                    }}>
                      Edit Group
                    </Text>
                    
                    <TextInput
                      placeholder="Group name"
                      placeholderTextColor={colors.textTertiary}
                      value={editGroupName}
                      onChangeText={setEditGroupName}
                      style={{
                        backgroundColor: colors.surfaceVariant,
                        borderRadius: 12,
                        padding: 16,
                        fontSize: 16,
                        color: colors.textPrimary,
                        marginBottom: 16,
                        borderWidth: 1,
                        borderColor: colors.border
                      }}
                    />
                    
                    <TextInput
                      placeholder="Description (optional)"
                      placeholderTextColor={colors.textTertiary}
                      value={editGroupDescription}
                      onChangeText={setEditGroupDescription}
                      multiline
                      numberOfLines={3}
                      style={{
                        backgroundColor: colors.surfaceVariant,
                        borderRadius: 12,
                        padding: 16,
                        fontSize: 16,
                        color: colors.textPrimary,
                        marginBottom: 24,
                        borderWidth: 1,
                        borderColor: colors.border,
                        textAlignVertical: 'top'
                      }}
                    />
                    
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      <Pressable
                        onPress={handleCancelGroupEdit}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 16,
                          borderRadius: 12,
                          backgroundColor: colors.surfaceVariant,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: colors.border
                        }}
                      >
                        <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>
                          Cancel
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={handleSaveGroupEdit}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 16,
                          borderRadius: 12,
                          backgroundColor: colors.primary,
                          alignItems: 'center',
                          justifyContent: 'center',
                          shadowColor: colors.primary,
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.3,
                          shadowRadius: 4,
                          elevation: 3,
                        }}
                      >
                        <Text style={{ color: 'white', fontWeight: '600' }}>
                          Save
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </Modal>
            )}

            {/* Group Member Management Modal */}
            {managingGroup && (
              <Modal
                visible={true}
                transparent={true}
                animationType="slide"
                onRequestClose={handleCancelGroupMembers}
              >
                <View style={{
                  flex: 1,
                  backgroundColor: 'rgba(0,0,0,0.5)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 20
                }}>
                  <View style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 24,
                    width: '100%',
                    maxWidth: 400,
                    maxHeight: '80%',
                    borderWidth: 1,
                    borderColor: colors.border
                  }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 20,
                      textAlign: 'center'
                    }}>
                      Manage Members
                    </Text>
                    
                    <Text style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                      marginBottom: 16,
                      textAlign: 'center'
                    }}>
                      {managingGroup.name} • {selectedMembers.length} members
                    </Text>

                    {/* Current user (always included) */}
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 12,
                      marginBottom: 12,
                      borderWidth: 2,
                      borderColor: colors.primary,
                      backgroundColor: colors.surfaceVariant
                    }}>
                      <View style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12
                      }}>
                        <Text style={{ color: 'white', fontWeight: '600' }}>
                          {currentUser?.name?.charAt(0) || 'Y'}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '500',
                          color: colors.textPrimary
                        }}>
                          {currentUser?.name || 'You'} (Admin)
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: colors.textSecondary
                        }}>
                          Group creator
                        </Text>
                      </View>
                      <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                    </View>

                    {/* Friends list */}
                    <ScrollView style={{ maxHeight: 200, marginBottom: 20 }}>
                      {friends.length > 0 ? (
                        friends.map(friend => (
                          <Pressable
                            key={friend.id}
                            onPress={() => toggleMember(friend.id)}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              padding: 12,
                              borderRadius: 12,
                              marginBottom: 8,
                              borderWidth: 2,
                              borderColor: selectedMembers.includes(friend.id) ? colors.primary : colors.border,
                              backgroundColor: selectedMembers.includes(friend.id) ? 
                                colors.surfaceVariant : colors.surface
                            }}
                          >
                            <View style={{
                              width: 40,
                              height: 40,
                              borderRadius: 20,
                              backgroundColor: selectedMembers.includes(friend.id) ? colors.primary : colors.textTertiary,
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: 12
                            }}>
                              <Text style={{ color: 'white', fontWeight: '600' }}>
                                {friend.name?.charAt(0) || '?'}
                              </Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{
                                fontSize: 16,
                                fontWeight: '500',
                                color: colors.textPrimary
                              }}>
                                {friend.name || 'Unknown User'}
                              </Text>
                              <Text style={{
                                fontSize: 12,
                                color: colors.textSecondary
                              }}>
                                {friend.email || 'No email'}
                              </Text>
                            </View>
                            <Ionicons
                              name={selectedMembers.includes(friend.id) ? 
                                "checkmark-circle" : "ellipse-outline"}
                              size={24}
                              color={colors.primary}
                            />
                          </Pressable>
                        ))
                      ) : (
                        <View style={{
                          padding: 20,
                          alignItems: 'center',
                          backgroundColor: colors.surfaceVariant,
                          borderRadius: 12,
                          borderWidth: 2,
                          borderColor: colors.border,
                          borderStyle: 'dashed'
                        }}>
                          <Ionicons name="person-add-outline" size={32} color={colors.textTertiary} />
                          <Text style={{
                            fontSize: 14,
                            color: colors.textSecondary,
                            marginTop: 8,
                            textAlign: 'center'
                          }}>
                            No friends yet. Add friends first to include them in groups.
                          </Text>
                        </View>
                      )}
                    </ScrollView>
                    
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      <Pressable
                        onPress={handleCancelGroupMembers}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 16,
                          borderRadius: 12,
                          backgroundColor: colors.surfaceVariant,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: colors.border
                        }}
                      >
                        <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>
                          Cancel
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={handleSaveGroupMembers}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 16,
                          borderRadius: 12,
                          backgroundColor: colors.primary,
                          alignItems: 'center',
                          justifyContent: 'center',
                          shadowColor: colors.primary,
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.3,
                          shadowRadius: 4,
                          elevation: 3,
                        }}
                      >
                        <Text style={{ color: 'white', fontWeight: '600' }}>
                          Save
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </Modal>
            )}
          </View>
        );

      case 'contacts':
        return (
          <View>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16
            }}>
              Import from Contacts
            </Text>
            <Pressable
              onPress={async () => {
                setContactsLoading(true);
                try {
                  const matches = await importContactsAndMatch();
                  setContactMatches(matches);
                } finally {
                  setContactsLoading(false);
                }
              }}
              style={{
                paddingHorizontal: 20,
                paddingVertical: 12,
                borderRadius: 24,
                backgroundColor: colors.success,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: colors.success,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 3,
                alignSelf: 'center',
              }}
            >
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 16 }}>
                {contactsLoading ? 'Scanning…' : 'Import Contacts'}
              </Text>
            </Pressable>

            {contactMatches.length > 0 ? (
              <>
                <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>
                  Found {contactMatches.length} on BillChop
                </Text>
                <FlatList
                  data={contactMatches}
                  renderItem={renderUserItem}
                  keyExtractor={(item) => item.id}
                  showsVerticalScrollIndicator={false}
                />
              </>
            ) : (
              <View style={{ alignItems: 'center', padding: 40 }}>
                <View style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <Ionicons name="person-add" size={40} color={colors.textTertiary} />
                </View>
                <Text style={{ 
                  fontSize: 18,
                  fontWeight: '600',
                  color: colors.textPrimary, 
                  marginBottom: 8,
                  textAlign: 'center'
                }}>
                  No contacts imported yet
                </Text>
                <Text style={{ 
                  color: colors.textSecondary, 
                  fontSize: 14,
                  marginBottom: 20,
                  textAlign: 'center',
                  lineHeight: 20
                }}>
                  Import your phone contacts to find friends who are already on BillChop
                </Text>
                <BoldActionButton
                  title="Import Contacts"
                  icon="people"
                  color={colors.success}
                  size="medium"
                  onPress={async () => {
                    setContactsLoading(true);
                    try {
                      const matches = await importContactsAndMatch();
                      setContactMatches(matches);
                    } finally {
                      setContactsLoading(false);
                    }
                  }}
                />
              </View>
            )}
          </View>
        );



      default:
        return null;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <TopBar 
        variant="screen"
        title="Connect Friends" 
        showBack={true}
        showSettings={true}
        rightIcon="search"
        onRightPress={() => {/* Add search functionality */}}
      />

      {/* Integrated Tab Navigation (standardized) */}
        <TabBar
          tabs={[
            { key: 'discover', label: 'Discover', icon: 'search' },
            { key: 'invite', label: 'Invite', icon: 'mail' },
            { key: 'friends', label: 'Friends', icon: 'people' },
            { key: 'groups', label: 'Groups', icon: 'people-circle' },
            { key: 'contacts', label: 'Contacts', icon: 'person-add' }
          ]}
          activeTab={selectedTab}
          onTabPress={(k) => setSelectedTab(k as typeof selectedTab)}
          style={{ marginHorizontal: 16, marginTop: 8 }}
        />

      {/* Content with proper padding */}
      <View style={{ flex: 1, padding: 16 }}>
        {/* Friend Requests Summary */}
        {(pendingReceived.length > 0 || pendingSent.length > 0) && (
          <View style={{
            backgroundColor: colors.surface,
            padding: 16,
            borderRadius: 12,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.border
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: colors.textPrimary
              }}>
                Friend Requests
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Pressable
                  onPress={handleNavigateToFriendRequests}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 16,
                    backgroundColor: colors.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: colors.accent,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.3,
                    shadowRadius: 4,
                    elevation: 3,
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>View All</Text>
                </Pressable>
                <Pressable
                  onPress={() => setSelectedTab('friends')}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 16,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.3,
                    shadowRadius: 4,
                    elevation: 3,
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>Friends</Text>
                </Pressable>
              </View>
            </View>
            
            <View style={{ flexDirection: 'row', gap: 16 }}>
              {pendingReceived.length > 0 && (
                <BoldMetricCard
                  title="Received"
                  value={pendingReceived.length.toString()}
                  subtitle="Pending requests"
                  color={colors.accent}
                  icon="mail"
                />
              )}
              {pendingSent.length > 0 && (
                <BoldMetricCard
                  title="Sent"
                  value={pendingSent.length.toString()}
                  subtitle="Waiting for response"
                  color={colors.warning}
                  icon="time"
                />
              )}
            </View>
          </View>
        )}

        {/* Content */}
        {renderTabContent()}
      </View>
    </View>
  );
}