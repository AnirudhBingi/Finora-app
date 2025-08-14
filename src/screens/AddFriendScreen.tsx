import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, Alert, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useChoreStore } from '../state/useChoreStore';
import { User } from '../types';
import { cn } from '../utils/cn';
import { importContactsAndMatch } from '../services/contactsService';

export default function AddFriendScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { settings, friends, sendFriendRequest, searchUsers, getFriendshipStatus } = useUserStore();
  const { expenses } = useExpenseStore();
  const { chores } = useChoreStore();
  const isDark = settings.theme === 'dark';
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'discover' | 'invite' | 'contacts' | 'community'>('discover');
  const [contactMatches, setContactMatches] = useState<User[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const { groups, addGroup, updateGroup, deleteGroup } = useExpenseStore();

  useEffect(() => {
    if (searchQuery.length >= 2) {
      performSearch();
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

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
      if (searchQuery.length >= 2) {
        performSearch();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to send friend request');
    }
  };

  const getFeatureCounts = () => {
    const splitCount = expenses.filter(e => !e.isDraft).length;
    const choreCount = chores.filter(c => c.status !== 'completed').length;
    const rideCount = expenses.filter(e => e.category === 'transportation' && e.title.includes('🚗')).length;
    const communityCount = friends.length;

    return {
      split: splitCount,
      chores: choreCount,
      rideshare: rideCount,
      community: communityCount
    };
  };

  const handleNavigateToSplit = () => {
    Alert.alert('Split Bills', 'Navigate to Split Bills feature');
  };

  const handleNavigateToChores = () => {
    Alert.alert('Chores', 'Navigate to Chores feature');
  };

  const handleNavigateToCommunity = () => {
    Alert.alert('Community', 'Navigate to Community feature');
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

  const renderFeatureCard = (title: string, description: string, icon: string, count: number, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: isDark ? '#374151' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: isDark ? '#4B5563' : '#E5E7EB',
        flexDirection: 'row',
        alignItems: 'center'
      }}
    >
      <View style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#3B82F6',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12
      }}>
        <Ionicons name={icon as any} size={24} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{
          fontSize: 16,
          fontWeight: '600',
          color: isDark ? '#F9FAFB' : '#111827',
          marginBottom: 4
        }}>
          {title}
        </Text>
        <Text style={{
          fontSize: 14,
          color: isDark ? '#9CA3AF' : '#6B7280',
          marginBottom: 4
        }}>
          {description}
        </Text>
        <Text style={{
          fontSize: 12,
          color: '#3B82F6',
          fontWeight: '500'
        }}>
          {count} active
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
    </Pressable>
  );

  const renderInviteMethod = (title: string, description: string, icon: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: isDark ? '#374151' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: isDark ? '#4B5563' : '#E5E7EB',
        flexDirection: 'row',
        alignItems: 'center'
      }}
    >
      <View style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#10B981',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12
      }}>
        <Ionicons name={icon as any} size={24} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{
          fontSize: 16,
          fontWeight: '600',
          color: isDark ? '#F9FAFB' : '#111827',
          marginBottom: 4
        }}>
          {title}
        </Text>
        <Text style={{
          fontSize: 14,
          color: isDark ? '#9CA3AF' : '#6B7280'
        }}>
          {description}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
    </Pressable>
  );

  const renderCommunityFeature = (title: string, description: string, icon: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: isDark ? '#374151' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: isDark ? '#4B5563' : '#E5E7EB',
        flexDirection: 'row',
        alignItems: 'center'
      }}
    >
      <View style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#8B5CF6',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12
      }}>
        <Ionicons name={icon as any} size={24} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{
          fontSize: 16,
          fontWeight: '600',
          color: isDark ? '#F9FAFB' : '#111827',
          marginBottom: 4
        }}>
          {title}
        </Text>
        <Text style={{
          fontSize: 14,
          color: isDark ? '#9CA3AF' : '#6B7280'
        }}>
          {description}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
    </Pressable>
  );

  const renderGroupsManager = () => (
    <View>
      <Text style={{ fontSize: 18, fontWeight: '600', color: isDark ? '#F9FAFB' : '#111827', marginBottom: 16 }}>Groups</Text>
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        <TextInput
          placeholder={editingGroupId ? 'Rename group' : 'New group name'}
          placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
          value={groupName}
          onChangeText={setGroupName}
          style={{ flex: 1, backgroundColor: isDark ? '#374151' : '#F9FAFB', borderRadius: 12, padding: 12, color: isDark ? '#FFFFFF' : '#111827', borderWidth: 1, borderColor: isDark ? '#4B5563' : '#E5E7EB' }}
        />
        <Pressable
          onPress={async () => {
            if (!groupName.trim()) return;
            if (editingGroupId) {
              await updateGroup(editingGroupId, { name: groupName.trim() });
              setEditingGroupId(null);
              setGroupName('');
              return;
            }
            await addGroup({ id: Date.now().toString(), name: groupName.trim(), members: [useUserStore.getState().currentUser?.id || ''], createdAt: new Date() } as any);
            setGroupName('');
          }}
          style={{ marginLeft: 8, backgroundColor: '#3B82F6', borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' }}
        >
          <Text style={{ color: 'white', fontWeight: '600' }}>{editingGroupId ? 'Save' : 'Create'}</Text>
        </Pressable>
      </View>
      {groups.length === 0 ? (
        <Text style={{ color: isDark ? '#9CA3AF' : '#6B7280' }}>No groups yet</Text>
      ) : (
        groups.map(g => (
          <View key={g.id} style={{ backgroundColor: isDark ? '#374151' : '#FFFFFF', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: isDark ? '#4B5563' : '#E5E7EB', marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: isDark ? '#F9FAFB' : '#111827', fontWeight: '600' }}>{g.name}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => { setEditingGroupId(g.id); setGroupName(g.name); }} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#2563EB33', borderWidth: 1, borderColor: '#2563EB' }}>
                <Text style={{ color: '#2563EB', fontWeight: '600' }}>Edit</Text>
              </Pressable>
              <Pressable onPress={() => deleteGroup(g.id)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#EF44441A', borderWidth: 1, borderColor: '#EF4444' }}>
                <Text style={{ color: '#EF4444', fontWeight: '600' }}>Delete</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderUserItem = ({ item }: { item: User }) => {
    const friendshipStatus = getFriendshipStatus(item.id);
    
    let buttonText = 'Add Friend';
    let buttonColor = '#3B82F6';
    let buttonDisabled = false;
    let buttonIcon: keyof typeof Ionicons.glyphMap = 'person-add';

    switch (friendshipStatus.status) {
      case 'friends':
        buttonText = 'Friends';
        buttonColor = '#10B981';
        buttonDisabled = true;
        buttonIcon = 'checkmark-circle';
        break;
      case 'pending_sent':
        buttonText = 'Pending';
        buttonColor = '#F59E0B';
        buttonDisabled = true;
        buttonIcon = 'time';
        break;
      case 'pending_received':
        buttonText = 'Respond';
        buttonColor = '#8B5CF6';
        buttonIcon = 'mail';
        break;
    }

    return (
      <View style={{
        backgroundColor: isDark ? '#374151' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: isDark ? '#4B5563' : '#E5E7EB',
        flexDirection: 'row',
        alignItems: 'center'
      }}>
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: '#3B82F6',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12
        }}>
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 18 }}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{
            fontSize: 16,
            fontWeight: '600',
            color: isDark ? '#F9FAFB' : '#111827',
            marginBottom: 4
          }}>
            {item.name}
          </Text>
          <Text style={{
            fontSize: 14,
            color: isDark ? '#9CA3AF' : '#6B7280'
          }}>
            {item.email}
          </Text>
        </View>
        <Pressable
          onPress={() => handleSendRequest(item.id)}
          disabled={buttonDisabled}
          style={{
            backgroundColor: buttonColor,
            borderRadius: 8,
            paddingHorizontal: 16,
            paddingVertical: 8,
            opacity: buttonDisabled ? 0.6 : 1
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '500' }}>
            {buttonText}
          </Text>
        </Pressable>
      </View>
    );
  };

  const renderTabContent = () => {
    const counts = getFeatureCounts();

    switch (selectedTab) {
      case 'discover':
        return (
          <View>
            <TextInput
              placeholder="Search for friends by name or email"
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={{
                backgroundColor: isDark ? '#374151' : '#F9FAFB',
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 20
              }}
            />
            
            {loading ? (
              <View style={{ alignItems: 'center', padding: 20 }}>
                <Text style={{ color: isDark ? '#9CA3AF' : '#6B7280' }}>Searching...</Text>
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
                <Text style={{ color: isDark ? '#9CA3AF' : '#6B7280' }}>No users found</Text>
              </View>
            ) : (
              <View style={{ alignItems: 'center', padding: 20 }}>
                <Ionicons name="search" size={48} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text style={{ 
                  color: isDark ? '#9CA3AF' : '#6B7280', 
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
              color: isDark ? '#F9FAFB' : '#111827',
              marginBottom: 16
            }}>
              Invite Methods
            </Text>
            
            {renderInviteMethod(
              'Email Invite',
              'Send invitation via email',
              'mail',
              () => Alert.alert('Email Invite', 'Email invite functionality coming soon')
            )}
            
            {renderInviteMethod(
              'SMS Invite',
              'Send invitation via text message',
              'chatbubble',
              () => Alert.alert('SMS Invite', 'SMS invite functionality coming soon')
            )}
            
            {renderInviteMethod(
              'Share Link',
              'Share your unique invite link',
              'share',
              () => Alert.alert('Share Link', 'Share link functionality coming soon')
            )}
            
            {renderInviteMethod(
              'QR Code',
              'Generate QR code for easy sharing',
              'qr-code',
              () => Alert.alert('QR Code', 'QR code functionality coming soon')
            )}
          </View>
        );

      case 'contacts':
        return (
          <View>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: isDark ? '#F9FAFB' : '#111827',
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
                backgroundColor: '#10B981',
                borderRadius: 12,
                padding: 14,
                alignItems: 'center',
                marginBottom: 16
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>
                {contactsLoading ? 'Scanning contacts…' : 'Find friends from contacts'}
              </Text>
            </Pressable>

            {contactMatches.length > 0 ? (
              <>
                <Text style={{ color: isDark ? '#9CA3AF' : '#6B7280', marginBottom: 8 }}>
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
              <>
                <Text style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: isDark ? '#F9FAFB' : '#111827',
                  marginVertical: 16
                }}>
                  Your Friends ({friends.length})
                </Text>
                {friends.length > 0 ? (
                  <FlatList
                    data={friends}
                    renderItem={renderUserItem}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                  />
                ) : (
                  <View style={{ alignItems: 'center', padding: 20 }}>
                    <Ionicons name="people" size={48} color={isDark ? '#9CA3AF' : '#6B7280'} />
                    <Text style={{ 
                      color: isDark ? '#9CA3AF' : '#6B7280', 
                      fontSize: 16, 
                      marginTop: 12,
                      textAlign: 'center'
                    }}>
                      No friends yet. Start by importing contacts or discovering friends.
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        );

      case 'community':
        return (
          <View>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: isDark ? '#F9FAFB' : '#111827',
              marginBottom: 16
            }}>
              Community Features
            </Text>
            
            {renderFeatureCard(
              'Split Bills',
              'Manage shared expenses with friends',
              'card',
              counts.split,
              handleNavigateToSplit
            )}
            
            {renderFeatureCard(
              'Chore Management',
              'Assign and track household chores',
              'checkmark-circle',
              counts.chores,
              handleNavigateToChores
            )}
            
            {renderFeatureCard(
              'Rideshare',
              'Share rides and split transportation costs',
              'car',
              counts.rideshare,
              handleNavigateToCommunity
            )}
            
            {renderFeatureCard(
              'Community Feed',
              'Connect with your community',
              'people',
              counts.community,
              handleNavigateToCommunity
            )}
            
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: isDark ? '#F9FAFB' : '#111827',
              marginTop: 24,
              marginBottom: 16
            }}>
              Quick Actions
            </Text>
            
            {renderCommunityFeature(
              'Create Group',
              'Start a new expense group',
              'people-circle',
              handleCreateGroup
            )}
            
            {renderCommunityFeature(
              'Add Chore',
              'Create a new chore task',
              'add-circle',
              handleAddChore
            )}
            
            {renderCommunityFeature(
              'Log Ride',
              'Record a shared ride',
              'car-sport',
              handleCreateRide
            )}
            
            {renderCommunityFeature(
              'Scan Receipt',
              'Quickly add expenses from receipts',
              'camera',
              handleReceiptScan
            )}
            
            {renderCommunityFeature(
              'View Split Bills',
              'See all your shared expenses',
              'list',
              handleNavigateToSplit
            )}
            
            {renderCommunityFeature(
              'View Chores',
              'Check your chore assignments',
              'checkmark-done',
              handleNavigateToChores
            )}
            
            {renderCommunityFeature(
              'Community Feed',
              'Browse community posts',
              'newspaper',
              handleNavigateToCommunity
            )}

            {/* Groups Manager */}
            <View style={{ height: 12 }} />
            {renderGroupsManager()}
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={{
      flex: 1,
      backgroundColor: isDark ? '#111827' : '#F9FAFB',
      paddingTop: insets.top
    }}>
      {/* Header */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#374151' : '#E5E7EB'
      }}>
        <Text style={{
          fontSize: 24,
          fontWeight: '700',
          color: isDark ? '#F9FAFB' : '#111827'
        }}>
          Connect Friends
        </Text>
        <Pressable onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={24} color={isDark ? '#F9FAFB' : '#111827'} />
        </Pressable>
      </View>

      {/* Tab Selector */}
      <View style={{
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingVertical: 12,
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#374151' : '#E5E7EB'
      }}>
        {([
          { id: 'discover', label: '🔍 Discover', icon: 'search' },
          { id: 'invite', label: '📤 Invite', icon: 'mail' },
          { id: 'contacts', label: '👥 Contacts', icon: 'people' },
          { id: 'community', label: '🏘️ Community', icon: 'home' }
        ] as const).map(tab => (
          <Pressable
            key={tab.id}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 12,
              paddingHorizontal: 8,
              marginHorizontal: 4,
              borderRadius: 8,
              backgroundColor: selectedTab === tab.id ? '#3B82F6' : 'transparent'
            }}
            onPress={() => setSelectedTab(tab.id)}
          >
            <Text style={{
              fontSize: 12,
              fontWeight: '600',
              color: selectedTab === tab.id ? '#FFFFFF' : (isDark ? '#9CA3AF' : '#6B7280'),
              textAlign: 'center'
            }}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {renderTabContent()}
      </ScrollView>
    </View>
  );
}