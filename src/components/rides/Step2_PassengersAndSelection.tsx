/**
 * Step 2: Passengers & Selection
 * 
 * Second step of ride wizard - select passengers based on ride type
 * - For 'give_ride': Friends and Favorite Riders selection
 * - For 'split_ride': Group selection and member picking
 * - For 'community_post': Community post settings
 */

import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, TextInput, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { RideWizardState } from '../../hooks/useRideWizard';
import { BoldActionButton, BoldCard } from '../UIComponents';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface Step2Props {
  state: RideWizardState;
  onUpdateField: (field: keyof RideWizardState, value: any) => void;
  onNext: () => void;
  onBack: () => void;
  friends: Array<{ id: string; name: string; email?: string }>;
  favoriteRiders: Array<{ id: string; name: string; rate?: number; rateType?: 'fixed' | 'per_mile' }>;
  groups: Array<{ id: string; name: string; members: string[] }>;
  currentUserId?: string;
  currentUser?: { id: string; name: string; email?: string };
}

export const Step2_PassengersAndSelection: React.FC<Step2Props> = ({
  state,
  onUpdateField,
  onNext,
  onBack,
  friends,
  favoriteRiders,
  groups,
  currentUserId,
  currentUser,
}) => {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [activeTab, setActiveTab] = useState<'friends' | 'favorites'>('friends');
  const [groupSelectionMode, setGroupSelectionMode] = useState<'all' | 'specific'>('all');

  // Get selected group members
  const selectedGroup = groups.find(g => g.id === state.selectedGroupId);
  const groupMembers = useMemo(() => {
    if (!selectedGroup) return [];
    // Include friends who are in the group
    const friendMembers = friends.filter(f => selectedGroup.members.includes(f.id));
    // ✅ FIXED: Include current user (driver) if they're in the group, so they can select/unselect themselves
    const allMembers = [...friendMembers];
    if (currentUserId && selectedGroup.members.includes(currentUserId)) {
      // Check if current user is already in the list
      const userInList = allMembers.find(m => m.id === currentUserId);
      if (!userInList && currentUser) {
        // Add current user to the list so they can be selected/unselected
        allMembers.push({
          id: currentUserId,
          name: currentUser.name || 'You',
          email: currentUser.email,
        });
      }
    }
    return allMembers;
  }, [selectedGroup, friends, currentUserId, currentUser]);

  const toggleFriend = (friendId: string) => {
    const current = state.selectedFriends;
    if (current.includes(friendId)) {
      onUpdateField('selectedFriends', current.filter(id => id !== friendId));
    } else {
      onUpdateField('selectedFriends', [...current, friendId]);
    }
  };

  const toggleFavoriteRider = (riderId: string) => {
    const current = state.favoriteRiders;
    if (current.includes(riderId)) {
      onUpdateField('favoriteRiders', current.filter(id => id !== riderId));
    } else {
      onUpdateField('favoriteRiders', [...current, riderId]);
    }
  };

  const toggleGroupMember = (memberId: string) => {
    const current = state.selectedGroupMembers;
    if (current.includes(memberId)) {
      onUpdateField('selectedGroupMembers', current.filter(id => id !== memberId));
    } else {
      onUpdateField('selectedGroupMembers', [...current, memberId]);
    }
  };

  const handleSelectAllGroup = () => {
    if (selectedGroup) {
      // ✅ FIXED: Include all group members, including driver if they're in the group
      // This allows driver to be part of the split if they want
      onUpdateField('selectedGroupMembers', [...selectedGroup.members]);
      setGroupSelectionMode('all');
    }
  };

  const handleSelectSpecific = () => {
    onUpdateField('selectedGroupMembers', []);
    setGroupSelectionMode('specific');
  };

  // Validation
  const canProceed = useMemo(() => {
    if (state.rideType === 'give_ride') {
      return (state.selectedFriends.length + state.favoriteRiders.length) > 0;
    } else if (state.rideType === 'split_ride') {
      if (!state.selectedGroupId) return false;
      // For 'all' mode, members should be auto-selected, so just check if group is selected
      // For 'specific' mode, need at least one member selected
      return state.selectedGroupMembers.length > 0;
    } else if (state.rideType === 'community_post') {
      if (state.postToCommunity) {
        return !!(state.communityPostTitle?.trim() && state.communityPostDescription?.trim());
      }
      return true; // Can proceed without posting
    }
    return false;
  }, [state, groupSelectionMode]);

  // Auto-select all members when group is selected and mode is 'all'
  React.useEffect(() => {
    if (state.rideType === 'split_ride' && state.selectedGroupId && groupSelectionMode === 'all' && selectedGroup) {
      const allMembers = selectedGroup.members;
      if (JSON.stringify(state.selectedGroupMembers.sort()) !== JSON.stringify(allMembers.sort())) {
        onUpdateField('selectedGroupMembers', allMembers);
      }
    }
  }, [state.selectedGroupId, groupSelectionMode, selectedGroup]);

  // Render based on ride type
  const renderContent = () => {
    if (state.rideType === 'give_ride') {
      return (
        <>
          {/* Tab Selection */}
          <Animated.View entering={FadeInUp.delay(100)} style={styles.section}>
            <View style={styles.tabContainer}>
              <Pressable
                onPress={() => setActiveTab('friends')}
                style={[
                  styles.tab,
                  {
                    backgroundColor: activeTab === 'friends' ? colors.primary : colors.surface,
                    borderColor: activeTab === 'friends' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[
                  styles.tabText,
                  { color: activeTab === 'friends' ? 'white' : colors.textPrimary }
                ]}>
                  👥 Friends
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setActiveTab('favorites')}
                style={[
                  styles.tab,
                  {
                    backgroundColor: activeTab === 'favorites' ? colors.primary : colors.surface,
                    borderColor: activeTab === 'favorites' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[
                  styles.tabText,
                  { color: activeTab === 'favorites' ? 'white' : colors.textPrimary }
                ]}>
                  ⭐ Favorites
                </Text>
              </Pressable>
            </View>
          </Animated.View>

          {/* Friends List */}
          {activeTab === 'friends' && (
            <Animated.View entering={FadeInUp.delay(200)} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Select Friends ({state.selectedFriends.length} selected)
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('AddFriend')}
                  style={[styles.addButton, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="person-add" size={16} color="white" />
                  <Text style={styles.addButtonText}>Add</Text>
                </Pressable>
              </View>
              {friends.length === 0 ? (
                <BoldCard style={{ backgroundColor: colors.surface, marginBottom: SPACING.md }}>
                  <View style={styles.emptyState}>
                    <Ionicons name="people-outline" size={48} color={colors.textSecondary} />
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      No friends yet
                    </Text>
                    <BoldActionButton
                      title="Add Your First Friend"
                      variant="primary"
                      size="medium"
                      fullWidth
                      onPress={() => navigation.navigate('AddFriend')}
                    />
                  </View>
                </BoldCard>
              ) : (
                <View style={styles.listContainer}>
                  {friends.map((friend) => {
                    const isSelected = state.selectedFriends.includes(friend.id);
                    return (
                      <Pressable
                        key={friend.id}
                        onPress={() => toggleFriend(friend.id)}
                        style={[
                          styles.listItem,
                          {
                            backgroundColor: isSelected ? colors.primary + '20' : colors.surface,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                          <Text style={styles.avatarText}>
                            {friend.name?.charAt(0).toUpperCase() || '?'}
                          </Text>
                        </View>
                        <View style={styles.listItemContent}>
                          <Text style={[styles.listItemName, { color: colors.textPrimary }]}>
                            {friend.name}
                          </Text>
                          {friend.email && (
                            <Text style={[styles.listItemEmail, { color: colors.textSecondary }]}>
                              {friend.email}
                            </Text>
                          )}
                        </View>
                        <View style={[
                          styles.checkbox,
                          {
                            borderColor: isSelected ? colors.primary : colors.border,
                            backgroundColor: isSelected ? colors.primary : 'transparent',
                          },
                        ]}>
                          {isSelected && (
                            <Ionicons name="checkmark" size={16} color="white" />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </Animated.View>
          )}

          {/* Favorite Riders List */}
          {activeTab === 'favorites' && (
            <Animated.View entering={FadeInUp.delay(200)} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Favorite Riders ({state.favoriteRiders.length} selected)
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('RiderManager')}
                  style={[styles.addButton, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="star" size={16} color="white" />
                  <Text style={styles.addButtonText}>Manage</Text>
                </Pressable>
              </View>
              {favoriteRiders.length === 0 ? (
                <BoldCard style={{ backgroundColor: colors.surface, marginBottom: SPACING.md }}>
                  <View style={styles.emptyState}>
                    <Ionicons name="star-outline" size={48} color={colors.textSecondary} />
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      No favorite riders yet
                    </Text>
                    <Text style={[styles.emptySubtext, { color: colors.textTertiary }]}>
                      Add friends as favorite riders for quick selection
                    </Text>
                    <BoldActionButton
                      title="Add Favorite Riders"
                      variant="primary"
                      size="medium"
                      fullWidth
                      onPress={() => navigation.navigate('RiderManager')}
                      style={{ marginTop: SPACING.md }}
                    />
                  </View>
                </BoldCard>
              ) : (
                <View style={styles.listContainer}>
                  {favoriteRiders.map((rider) => {
                    const isSelected = state.favoriteRiders.includes(rider.id);
                    return (
                      <Pressable
                        key={rider.id}
                        onPress={() => toggleFavoriteRider(rider.id)}
                        style={[
                          styles.listItem,
                          {
                            backgroundColor: isSelected ? colors.primary + '20' : colors.surface,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
                          <Ionicons name="star" size={20} color="white" />
                        </View>
                        <View style={styles.listItemContent}>
                          <Text style={[styles.listItemName, { color: colors.textPrimary }]}>
                            {rider.name}
                          </Text>
                          {rider.rate && (
                            <Text style={[styles.listItemEmail, { color: colors.textSecondary }]}>
                              ${rider.rate.toFixed(2)}{rider.rateType === 'per_mile' ? '/mile' : ' fixed'}
                            </Text>
                          )}
                        </View>
                        <View style={[
                          styles.checkbox,
                          {
                            borderColor: isSelected ? colors.primary : colors.border,
                            backgroundColor: isSelected ? colors.primary : 'transparent',
                          },
                        ]}>
                          {isSelected && (
                            <Ionicons name="checkmark" size={16} color="white" />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </Animated.View>
          )}
        </>
      );
    } else if (state.rideType === 'split_ride') {
      return (
        <>
          {/* Group Selection */}
          <Animated.View entering={FadeInUp.delay(100)} style={styles.section}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Select Group *
            </Text>
            {groups.length === 0 ? (
              <BoldCard style={{ backgroundColor: colors.surface, marginBottom: SPACING.md }}>
                <View style={styles.emptyState}>
                  <Ionicons name="people-outline" size={48} color={colors.textSecondary} />
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    No groups yet
                  </Text>
                  <BoldActionButton
                    title="Create Group"
                    variant="primary"
                    size="medium"
                    fullWidth
                    onPress={() => navigation.navigate('CreateGroup')}
                  />
                </View>
              </BoldCard>
            ) : (
              <View style={styles.listContainer}>
                {groups.map((group) => {
                  const isSelected = state.selectedGroupId === group.id;
                  return (
                    <Pressable
                      key={group.id}
                      onPress={() => {
                        onUpdateField('selectedGroupId', group.id);
                        setGroupSelectionMode('all');
                      }}
                      style={[
                        styles.listItem,
                        {
                          backgroundColor: isSelected ? colors.primary + '20' : colors.surface,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <View style={[styles.avatar, { backgroundColor: colors.secondary }]}>
                        <Ionicons name="people" size={20} color="white" />
                      </View>
                      <View style={styles.listItemContent}>
                        <Text style={[styles.listItemName, { color: colors.textPrimary }]}>
                          {group.name}
                        </Text>
                        <Text style={[styles.listItemEmail, { color: colors.textSecondary }]}>
                          {group.members.length} members
                        </Text>
                      </View>
                      <View style={[
                        styles.checkbox,
                        {
                          borderColor: isSelected ? colors.primary : colors.border,
                          backgroundColor: isSelected ? colors.primary : 'transparent',
                        },
                      ]}>
                        {isSelected && (
                          <Ionicons name="checkmark" size={16} color="white" />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </Animated.View>

          {/* Member Selection Mode */}
          {state.selectedGroupId && (
            <Animated.View entering={FadeInUp.delay(200)} style={styles.section}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>
                Select Members
              </Text>
              <View style={styles.tabContainer}>
                <Pressable
                  onPress={handleSelectAllGroup}
                  style={[
                    styles.tab,
                    {
                      backgroundColor: groupSelectionMode === 'all' ? colors.primary : colors.surface,
                      borderColor: groupSelectionMode === 'all' ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[
                    styles.tabText,
                    { color: groupSelectionMode === 'all' ? 'white' : colors.textPrimary }
                  ]}>
                    All Members
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleSelectSpecific}
                  style={[
                    styles.tab,
                    {
                      backgroundColor: groupSelectionMode === 'specific' ? colors.primary : colors.surface,
                      borderColor: groupSelectionMode === 'specific' ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[
                    styles.tabText,
                    { color: groupSelectionMode === 'specific' ? 'white' : colors.textPrimary }
                  ]}>
                    Specific Members
                  </Text>
                </Pressable>
              </View>

              {groupSelectionMode === 'specific' && (
                <View style={styles.listContainer}>
                  {groupMembers.map((member) => {
                    const isSelected = state.selectedGroupMembers.includes(member.id);
                    const isDriver = member.id === currentUserId;
                    return (
                      <Pressable
                        key={member.id}
                        onPress={() => toggleGroupMember(member.id)}
                        style={[
                          styles.listItem,
                          {
                            backgroundColor: isSelected ? colors.primary + '20' : colors.surface,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <View style={[styles.avatar, { backgroundColor: isDriver ? colors.secondary : colors.primary }]}>
                          <Text style={styles.avatarText}>
                            {member.name?.charAt(0).toUpperCase() || '?'}
                          </Text>
                        </View>
                        <View style={styles.listItemContent}>
                          <Text style={[styles.listItemName, { color: colors.textPrimary }]}>
                            {member.name} {isDriver && '(You)'}
                          </Text>
                          {isDriver && (
                            <Text style={[styles.listItemEmail, { color: colors.textSecondary, fontSize: 11 }]}>
                              Select to include yourself in the split
                            </Text>
                          )}
                        </View>
                        <View style={[
                          styles.checkbox,
                          {
                            borderColor: isSelected ? colors.primary : colors.border,
                            backgroundColor: isSelected ? colors.primary : 'transparent',
                          },
                        ]}>
                          {isSelected && (
                            <Ionicons name="checkmark" size={16} color="white" />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </Animated.View>
          )}
        </>
      );
    } else if (state.rideType === 'community_post') {
      return (
        <>
          <Animated.View entering={FadeInUp.delay(100)} style={styles.section}>
            <BoldCard style={{ backgroundColor: colors.surface, marginBottom: SPACING.md }}>
              <View style={styles.switchRow}>
                <View style={styles.switchContent}>
                  <Text style={[styles.label, { color: colors.textPrimary }]}>
                    Post to Community Feed
                  </Text>
                  <Text style={[styles.switchDescription, { color: colors.textSecondary }]}>
                    Share your ride offer with the community. Others can message you to join.
                  </Text>
                </View>
                <Switch
                  value={state.postToCommunity}
                  onValueChange={(value) => onUpdateField('postToCommunity', value)}
                  trackColor={{ false: colors.border, true: colors.primary + '80' }}
                  thumbColor={state.postToCommunity ? colors.primary : colors.textTertiary}
                />
              </View>
            </BoldCard>
          </Animated.View>

          {state.postToCommunity && (
            <>
              <Animated.View entering={FadeInUp.delay(200)} style={styles.section}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>
                  Post Title *
                </Text>
                <TextInput
                  value={state.communityPostTitle || ''}
                  onChangeText={(text) => onUpdateField('communityPostTitle', text)}
                  placeholder="e.g., Going to Chicago Friday 9AM"
                  placeholderTextColor={colors.textTertiary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      borderColor: state.communityPostTitle ? colors.primary : colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                />
              </Animated.View>

              <Animated.View entering={FadeInUp.delay(300)} style={styles.section}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>
                  Post Description *
                </Text>
                <TextInput
                  value={state.communityPostDescription || ''}
                  onChangeText={(text) => onUpdateField('communityPostDescription', text)}
                  placeholder="Describe your ride offer, route, and any details..."
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  numberOfLines={4}
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: colors.surface,
                      borderColor: state.communityPostDescription ? colors.primary : colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                />
              </Animated.View>
            </>
          )}
        </>
      );
    }
    return null;
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {renderContent()}

      {/* Navigation Buttons */}
      <Animated.View entering={FadeInUp.delay(400)} style={styles.navContainer}>
        <Pressable
          onPress={onBack}
          style={[styles.navButton, { backgroundColor: colors.surfaceVariant }]}
        >
          <Text style={[styles.navButtonText, { color: colors.textPrimary }]}>← Back</Text>
        </Pressable>
        <BoldActionButton
          title="Continue"
          variant="primary"
          size="large"
          fullWidth
          onPress={onNext}
          disabled={!canProceed}
          icon="arrow-forward"
          style={{ flex: 1, marginLeft: SPACING.sm }}
        />
      </Animated.View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.xl,
    paddingBottom: SPACING['2xl'] * 2,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  tabContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  tab: {
    flex: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  listContainer: {
    gap: SPACING.sm,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  avatarText: {
    color: 'white',
    fontWeight: '700',
    fontSize: FONT_SIZES.md,
  },
  listItemContent: {
    flex: 1,
  },
  listItemName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginBottom: 2,
  },
  listItemEmail: {
    fontSize: FONT_SIZES.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
  },
  addButtonText: {
    color: 'white',
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchContent: {
    flex: 1,
    marginRight: SPACING.md,
  },
  switchDescription: {
    fontSize: FONT_SIZES.sm,
    marginTop: SPACING.xs,
  },
  input: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 1,
  },
  textArea: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 1,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  navContainer: {
    flexDirection: 'row',
    marginTop: SPACING.xl,
  },
  navButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
});

