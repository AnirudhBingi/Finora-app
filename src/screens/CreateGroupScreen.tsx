import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, Alert, Modal, KeyboardAvoidingView, Platform, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useTheme } from '../context/ThemeContext';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import TopBar from '../components/TopBar';
import { Group, User } from '../types';

type GroupType = 'apartment' | 'trip' | 'event' | 'other';
type SplitMethod = 'equal' | 'percentage' | 'amount';
type Currency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';

interface GroupSettings {
  allowMemberExpenses: boolean;
  requireApproval: boolean;
  splitMethod: SplitMethod;
  rewardPoolEnabled: boolean;
  notificationSettings: {
    expenseAdded: boolean;
    expenseUpdated: boolean;
    balanceChanged: boolean;
    settlementRequested: boolean;
  };
}

export default function CreateGroupScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CreateGroup'>>();
  const isFocused = useIsFocused();
  const [isReady, setIsReady] = useState(false);
  
  // Wait for screen to be focused and ready before showing modal content
  useEffect(() => {
    if (isFocused) {
      // Small delay to ensure screen is fully mounted and layout is ready
      const timer = setTimeout(() => setIsReady(true), 100);
      return () => clearTimeout(timer);
    } else {
      setIsReady(false);
    }
  }, [isFocused]);
  const insets = useSafeAreaInsets();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { addGroup } = useGroupStore();
  const { expenses } = useSharedExpenseStore();
  const { colors, isDark } = useTheme();
  
  // Get callback parameters from route
  const { returnTo, onGroupCreated } = route.params || {};
  
  // Core group data
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [groupType, setGroupType] = useState<GroupType>('apartment');
  const [currency, setCurrency] = useState<Currency>('USD');
  
  // Advanced settings
  const [settings, setSettings] = useState<GroupSettings>({
    allowMemberExpenses: true,
    requireApproval: false,
    splitMethod: 'equal',
    rewardPoolEnabled: false,
    notificationSettings: {
      expenseAdded: true,
      expenseUpdated: true,
      balanceChanged: true,
      settlementRequested: true,
    }
  });
  
  // UI state
  const [isCreating, setIsCreating] = useState(false);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showSplitMethodModal, setShowSplitMethodModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  
  // Initialize with current user (only on mount)
  useEffect(() => {
    if (currentUser?.id && selectedMembers.length === 0) {
      setSelectedMembers([currentUser.id]);
    }
  }, []);

  const { top, bottom } = insets;
  
  // ✅ Use safe default padding to prevent empty flash
  // Default to iPhone notch height (44) and home indicator (34) if insets not ready
  const safeTop = top > 0 ? top : 44;
  const safeBottom = bottom > 0 ? bottom : 34;

  const handleClose = () => {
    // Check for unsaved changes
    const hasUnsavedChanges = 
      groupName.trim().length > 0 || 
      description.trim().length > 0 || 
      (selectedMembers.length > 0 && selectedMembers.length > (currentUser?.id ? 1 : 0)) ||
      groupType !== 'apartment' ||
      currency !== 'USD' ||
      settings.allowMemberExpenses !== true ||
      settings.requireApproval !== false ||
      settings.splitMethod !== 'equal' ||
      settings.rewardPoolEnabled !== false;

    if (hasUnsavedChanges && !isCreating) {
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to leave?',
        [
          {
            text: "Keep Editing",
            style: 'cancel',
            onPress: () => {},
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              navigation.goBack();
            },
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  // Group type options
  const groupTypes = [
    { 
      id: 'apartment' as GroupType, 
      name: 'Apartment/House', 
      icon: 'home' as keyof typeof Ionicons.glyphMap, 
      color: colors.primary,
      description: 'Roommates, housemates, or apartment sharing',
      emoji: '🏠'
    },
    { 
      id: 'trip' as GroupType, 
      name: 'Trip/Vacation', 
      icon: 'airplane' as keyof typeof Ionicons.glyphMap, 
      color: colors.success,
      description: 'Travel expenses, vacation costs, or road trips',
      emoji: '✈️'
    },
    { 
      id: 'event' as GroupType, 
      name: 'Event/Party', 
      icon: 'musical-notes' as keyof typeof Ionicons.glyphMap, 
      color: colors.warning,
      description: 'Parties, events, celebrations, or gatherings',
      emoji: '🎉'
    },
    { 
      id: 'other' as GroupType, 
      name: 'Other', 
      icon: 'people' as keyof typeof Ionicons.glyphMap, 
      color: colors.accent,
      description: 'Any other type of expense sharing group',
      emoji: '👥'
    }
  ];

  // Currency options
  const currencies = [
    { code: 'USD' as Currency, name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
    { code: 'EUR' as Currency, name: 'Euro', symbol: '€', flag: '🇪🇺' },
    { code: 'GBP' as Currency, name: 'British Pound', symbol: '£', flag: '🇬🇧' },
    { code: 'CAD' as Currency, name: 'Canadian Dollar', symbol: 'C$', flag: '🇨🇦' },
    { code: 'AUD' as Currency, name: 'Australian Dollar', symbol: 'A$', flag: '🇦🇺' },
  ];

  // Split method options
  const splitMethods = [
    { id: 'equal' as SplitMethod, name: 'Equal Split', description: 'Split expenses equally among all members', icon: 'scale-outline' },
    { id: 'percentage' as SplitMethod, name: 'Percentage', description: 'Split based on custom percentages', icon: 'pie-chart-outline' },
    { id: 'amount' as SplitMethod, name: 'Custom Amount', description: 'Set specific amounts for each member', icon: 'calculator-outline' },
  ];

  // Validation
  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    if (!groupName.trim()) {
      newErrors.groupName = 'Group name is required';
    } else if (groupName.trim().length < 2) {
      newErrors.groupName = 'Group name must be at least 2 characters';
    }
    
    if (selectedMembers.length < 2) {
      newErrors.members = 'A group needs at least 2 members (including you)';
    }
    
    // Ensure current user is included in the group
    if (currentUser?.id && !selectedMembers.includes(currentUser.id)) {
      newErrors.members = 'You must be a member of the group';
    }
    
    // Validate that all selected members (except current user) are actually friends
    if (currentUser?.id && selectedMembers.length > 0) {
      const friendIds = new Set(friends.map(f => f.id));
      const invalidMembers = selectedMembers.filter(
        memberId => memberId !== currentUser.id && !friendIds.has(memberId)
      );
      
      if (invalidMembers.length > 0) {
        newErrors.members = `Some selected members are not your friends. Please add them as friends first.`;
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Create group
  const handleCreateGroup = async () => {
    if (!validateForm()) return;
    if (!currentUser?.id) {
      Alert.alert('Error', 'You must be signed in to create a group');
      return;
    }

    setIsCreating(true);

    const newGroup: Group = {
      id: Date.now().toString(),
      name: groupName.trim(),
      description: description.trim(),
      members: selectedMembers,
      createdBy: currentUser.id,
      createdAt: new Date(),
      isActive: true,
      type: groupType,
      currency: currency,
      settings: {
        allowMemberExpenses: settings.allowMemberExpenses,
        requireApproval: settings.requireApproval,
        splitMethod: settings.splitMethod,
        rewardPoolEnabled: settings.rewardPoolEnabled,
      }
    };

    try {
      const createdGroup = await addGroup(newGroup);
      
      // Call the callback if provided (for contextual group creation)
      if (onGroupCreated && newGroup.id) {
        onGroupCreated(newGroup.id);
        // Navigate back to the calling screen
        if (returnTo === 'ChoreCreate') {
          navigation.navigate('ChoreCreate');
        } else {
          navigation.goBack();
        }
        return;
      }
      
      // Default behavior for standalone group creation
      Alert.alert(
        'Group Created! 🎉', 
        `"${groupName}" has been created with ${selectedMembers.length} members.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error('❌ Group creation failed:', error);
      Alert.alert('Error', 'Failed to create group. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  // Get recent expenses for smart suggestions
  const recentExpenses = expenses
    .filter(expense => !expense.isDraft)
    .slice(0, 10)
    .map(expense => ({ splitBetween: expense.splitBetween }));

  // Available friends including current user
  const availableFriends = [
    ...(currentUser ? [currentUser] : []),
    ...friends.filter(f => f && f.id && f.name)
  ];

  const selectedTypeData = groupTypes.find(t => t.id === groupType);
  const selectedCurrencyData = currencies.find(c => c.code === currency);
  const selectedSplitMethodData = splitMethods.find(s => s.id === settings.splitMethod);

  // Don't render anything until screen is ready to prevent layout flash
  if (!isFocused || !isReady) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: "padding", android: undefined })}
      style={[styles.flex, { backgroundColor: colors.background }]}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: safeTop + 16,
            paddingBottom: safeBottom > 20 ? safeBottom : safeBottom + 16,
            backgroundColor: colors.background,
          },
        ]}
      >
          {/* Header */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            marginBottom: 8,
          }}>
            <Pressable
              onPress={handleClose}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
            </Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{
                fontSize: 22,
                fontWeight: '700',
                color: colors.textPrimary,
              }}>
                Create Group
              </Text>
            </View>
            <View style={{ width: 40 }} />
          </View>

        <ScrollView 
        style={{ flex: 1 }} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ 
          padding: 16,
          paddingBottom: 140 // Extra padding for bottom buttons
        }}
      >
          {/* Group Type Selection */}
        <View style={{ marginBottom: 24 }}>
            <Text style={{ 
            fontSize: 20, 
            fontWeight: '800', 
            color: colors.textPrimary,
            marginBottom: 16,
            letterSpacing: 0.5,
          }}>
            Choose Group Type
            </Text>
          
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {groupTypes.map(type => (
                <Pressable
                  key={type.id}
                  onPress={() => setGroupType(type.id)}
                style={{ flex: 1, minWidth: '45%' }}
              >
                <BoldCard
                  color={groupType === type.id ? type.color + '20' : colors.surface}
                  style={{
                    borderWidth: 2,
                    borderColor: groupType === type.id ? type.color : colors.border,
                    shadowColor: groupType === type.id ? type.color : 'transparent',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: groupType === type.id ? 6 : 0,
                    transform: [{ scale: groupType === type.id ? 1.02 : 1 }],
                  }}
                >
                  <View style={{ alignItems: 'center', paddingVertical: 16 }}>
                    <Text style={{ fontSize: 32, marginBottom: 8 }}>
                      {type.emoji}
                    </Text>
                  <Text style={{
                      fontSize: 16,
                      fontWeight: '800',
                      color: groupType === type.id ? type.color : colors.textPrimary,
                    textAlign: 'center',
                      marginBottom: 6,
                  }}>
                    {type.name}
                  </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      textAlign: 'center',
                      lineHeight: 16,
                    }}>
                      {type.description}
                    </Text>
                  </View>
                </BoldCard>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Group Details */}
        <View style={{ marginBottom: 24 }}>
            <Text style={{ 
            fontSize: 20, 
            fontWeight: '800', 
            color: colors.textPrimary,
            marginBottom: 16,
            letterSpacing: 0.5,
            }}>
              Group Details
            </Text>
          
          <BoldCard color={colors.surface} style={{ padding: 20 }}>
            <View style={{ marginBottom: 20 }}>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700', 
                color: colors.textPrimary,
                marginBottom: 8 
              }}>
                Group Name *
              </Text>
              <TextInput
                value={groupName}
                onChangeText={(text) => {
                  setGroupName(text);
                  if (errors.groupName) {
                    setErrors(prev => ({ ...prev, groupName: '' }));
                  }
                }}
                placeholder={`Enter ${selectedTypeData?.name.toLowerCase()} name`}
                placeholderTextColor={colors.textTertiary}
                style={{
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: errors.groupName ? colors.error : colors.border,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: colors.textPrimary,
                  fontWeight: '600',
                }}
              />
              {errors.groupName && (
                <Text style={{ color: colors.error, fontSize: 12, marginTop: 4 }}>
                  {errors.groupName}
                </Text>
              )}
            </View>

            <View>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700', 
                color: colors.textPrimary,
                marginBottom: 8 
              }}>
                Description (Optional)
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Add a description for your group"
                placeholderTextColor={colors.textTertiary}
                multiline
                numberOfLines={3}
                style={{
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: colors.textPrimary,
                  textAlignVertical: 'top',
                  minHeight: 80,
                }}
              />
            </View>
          </BoldCard>
          </View>

        {/* Member Selection */}
        <View style={{ marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <Text style={{ 
              fontSize: 20, 
              fontWeight: '800', 
              color: colors.textPrimary,
              letterSpacing: 0.5,
              }}>
                Add Members
              </Text>
              {friends.length === 0 && (
              <BoldActionButton
                title="Add Friends"
                icon="person-add"
                variant="primary"
                size="small"
                  onPress={() => navigation.navigate('AddFriend')}
              />
            )}
          </View>

          {friends && friends.length > 0 ? (
            <BoldCard color={colors.surface} style={{ padding: 20 }}>
              {/* Selected Members Display */}
              <View style={{ marginBottom: 16 }}>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '700', 
                  color: colors.textPrimary,
                  marginBottom: 12 
                }}>
                  Selected Members ({selectedMembers.length})
                </Text>
                
                {selectedMembers.length > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {selectedMembers.map(memberId => {
                      const member = memberId === currentUser?.id ? currentUser : friends.find(f => f.id === memberId);
                      const isCurrentUser = memberId === currentUser?.id;
                      const name = isCurrentUser ? 'You' : (member?.name || 'Unknown');
                      const initial = name?.charAt(0)?.toUpperCase() || '?';
                      
                      return (
                        <View
                          key={memberId}
                  style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                    backgroundColor: colors.primary,
                            borderRadius: 20,
                    paddingHorizontal: 12,
                            paddingVertical: 8,
                          }}
                        >
                          <View style={{
                            width: 24,
                            height: 24,
                            borderRadius: 12,
                            backgroundColor: colors.surface + '40',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 8,
                          }}>
                            <Text style={{ color: 'white', fontWeight: '700', fontSize: 12 }}>
                              {initial}
                  </Text>
                          </View>
                          <Text style={{ 
                            color: 'white', 
                            fontWeight: '600', 
                            fontSize: 14,
                            marginRight: 8 
                          }}>
                            {name}
                          </Text>
                          {!isCurrentUser && (
                            <Pressable
                              onPress={() => {
                                setSelectedMembers(prev => prev.filter(id => id !== memberId));
                                if (errors.members) {
                                  setErrors(prev => ({ ...prev, members: '' }));
                                }
                              }}
                              accessibilityLabel={`Remove ${name} from group`}
                              accessibilityRole="button"
                            >
                              <Ionicons name="close-circle" size={18} color="white" />
                </Pressable>
              )}
                          {isCurrentUser && (
                            <View style={{ width: 18 }} />
                          )}
            </View>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={{ 
                    fontSize: 14, 
                    color: colors.textTertiary, 
                    fontStyle: 'italic' 
                  }}>
                    No members selected yet
                  </Text>
                )}
              </View>

              {/* Add Members Section */}
              <View>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '700', 
                  color: colors.textPrimary,
                  marginBottom: 12 
                }}>
                  Add Members
                </Text>
                
                {/* Search Bar */}
              <View style={{ 
                  flexDirection: 'row',
                alignItems: 'center',
                  backgroundColor: colors.background,
                borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  marginBottom: 12,
                borderWidth: 1,
                  borderColor: colors.border,
                }}>
                  <Ionicons name="search" size={20} color={colors.textSecondary} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search friends..."
                    placeholderTextColor={colors.textTertiary}
                    style={{
                      flex: 1,
                      marginLeft: 8,
                      fontSize: 16,
                      color: colors.textPrimary,
                    }}
                  />
                  {searchQuery.length > 0 && (
                    <Pressable onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>

                {/* Friends List */}
                <View style={{ maxHeight: 200 }}>
                  {availableFriends.filter(friend => 
                    friend.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    friend.email?.toLowerCase().includes(searchQuery.toLowerCase())
                  ).map((friend) => {
                    const isSelected = selectedMembers.includes(friend.id);
                    const isCurrentUser = friend.id === currentUser?.id;
                    const name = isCurrentUser ? 'You' : friend.name;
                    const initial = name?.charAt(0)?.toUpperCase() || '?';
                    const canDeselect = !isCurrentUser; // Prevent deselecting current user
                    
                    return (
                      <Pressable
                        onPress={() => {
                          if (isCurrentUser && isSelected) {
                            // Can't deselect yourself
                            Alert.alert('Cannot Remove Yourself', 'You must be a member of the group you create.');
                            return;
                          }
                          
                          if (isSelected && canDeselect) {
                            setSelectedMembers(prev => prev.filter(id => id !== friend.id));
                          } else if (!isSelected) {
                            setSelectedMembers(prev => [...prev, friend.id]);
                          }
                          if (errors.members) {
                            setErrors(prev => ({ ...prev, members: '' }));
                          }
                        }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          padding: 12,
                          borderRadius: 12,
                          marginBottom: 8,
                          backgroundColor: isSelected ? colors.primary + '15' : colors.surfaceVariant,
                          borderWidth: 1,
                          borderColor: isSelected ? colors.primary : 'transparent',
                          opacity: isCurrentUser ? 1 : 1,
                        }}
                        accessibilityLabel={`${isSelected ? 'Remove' : 'Add'} ${name} ${isCurrentUser ? '(you cannot be removed)' : ''}`}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isSelected }}
                      >
                        {/* Avatar */}
                        <View style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: isSelected ? colors.primary : colors.textTertiary,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12,
                        }}>
                <Text style={{
                            color: 'white',
                            fontWeight: '700',
                            fontSize: 16,
                          }}>
                            {initial}
                          </Text>
                        </View>

                        {/* Name and email */}
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={{
                              fontSize: 16,
                  fontWeight: '600',
                  color: colors.textPrimary,
                            }}>
                              {name}
                            </Text>
                            {isCurrentUser && (
                              <View style={{
                                marginLeft: 6,
                                backgroundColor: colors.info + '20',
                                paddingHorizontal: 6,
                                paddingVertical: 2,
                                borderRadius: 4,
                              }}>
                                <Text style={{
                                  fontSize: 10,
                                  fontWeight: '700',
                                  color: colors.info,
                                }}>
                                  YOU
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={{
                            fontSize: 13,
                            color: colors.textSecondary,
                            marginTop: 2,
                          }}>
                            {friend.email || 'No email'}
                          </Text>
                        </View>

                        {/* Checkbox */}
                        <Ionicons
                          name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                          size={24}
                          color={isSelected ? colors.primary : colors.textTertiary}
                        />
                      </Pressable>
                    );
                  })}
                  
                  {availableFriends.filter(friend => 
                    friend.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    friend.email?.toLowerCase().includes(searchQuery.toLowerCase())
                  ).length === 0 && (
                    <View style={{
                      padding: 32,
                      alignItems: 'center',
                    }}>
                      <Ionicons name="search-outline" size={48} color={colors.textTertiary} />
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: colors.textSecondary,
                  marginTop: 12,
                        textAlign: 'center',
                      }}>
                        {searchQuery ? 'No friends found' : 'No friends available'}
                      </Text>
                      {searchQuery && (
                        <Text style={{
                          fontSize: 14,
                          color: colors.textTertiary,
                          marginTop: 4,
                          textAlign: 'center',
                        }}>
                          Try a different search term
                        </Text>
                      )}
                    </View>
                  )}
                </View>

                {errors.members && (
                  <Text style={{ color: colors.error, fontSize: 12, marginTop: 8 }}>
                    {errors.members}
                  </Text>
                )}
              </View>
            </BoldCard>
          ) : (
            <BoldCard color={colors.surface} style={{ alignItems: 'center', paddingVertical: 32 }}>
              <View style={{ 
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: colors.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}>
                <Ionicons name="person-add-outline" size={40} color={colors.primary} />
              </View>
                <Text style={{
                fontSize: 20,
                fontWeight: '800',
                  color: colors.textPrimary,
                marginBottom: 8,
                  textAlign: 'center'
                }}>
                  No friends added yet
                </Text>
                <Text style={{
                fontSize: 16,
                  color: colors.textSecondary,
                  textAlign: 'center',
                marginBottom: 24,
                lineHeight: 22,
                }}>
                  Add friends first to create a group
                </Text>
              <BoldActionButton
                title="Add Friends Now"
                icon="person-add"
                variant="primary"
                size="large"
                  onPress={() => navigation.navigate('AddFriend')}
              />
            </BoldCard>
          )}
        </View>

        {/* Quick Settings */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ 
            fontSize: 20, 
            fontWeight: '800', 
            color: colors.textPrimary,
            marginBottom: 16,
            letterSpacing: 0.5,
          }}>
            Quick Settings
          </Text>
          
          <BoldCard color={colors.surface} style={{ padding: 20 }}>
            {/* Currency Selection */}
            <Pressable
              onPress={() => setShowCurrencyModal(true)}
                  style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                marginBottom: 16,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 24, marginRight: 12 }}>
                  {selectedCurrencyData?.flag}
                  </Text>
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                    Currency
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                    {selectedCurrencyData?.name} ({selectedCurrencyData?.symbol})
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
                </Pressable>

            {/* Split Method */}
                <Pressable
              onPress={() => setShowSplitMethodModal(true)}
                  style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                marginBottom: 16,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons 
                  name={selectedSplitMethodData?.icon as keyof typeof Ionicons.glyphMap || 'balance-scale'} 
                  size={24} 
                  color={colors.primary}
                  style={{ marginRight: 12 }}
                />
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                    Split Method
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                    {selectedSplitMethodData?.name}
                  </Text>
              </View>
          </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
                </Pressable>

            {/* Advanced Settings Toggle */}
            <Pressable
              onPress={() => setShowAdvancedSettings(!showAdvancedSettings)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="settings-outline" size={24} color={colors.primary} style={{ marginRight: 12 }} />
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                    Advanced Settings
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                    Notifications, approvals, and more
                  </Text>
                </View>
              </View>
              <Ionicons 
                name={showAdvancedSettings ? "chevron-up" : "chevron-down"} 
                size={20} 
                color={colors.textTertiary} 
              />
            </Pressable>
          </BoldCard>
        </View>

        {/* Advanced Settings */}
        {showAdvancedSettings && (
          <View style={{ marginBottom: 24 }}>
              <Text style={{ 
              fontSize: 18, 
              fontWeight: '700', 
              color: colors.textPrimary,
              marginBottom: 16,
            }}>
              Advanced Settings
              </Text>
            
            <BoldCard color={colors.surface} style={{ padding: 20 }}>
              {/* Allow Member Expenses */}
              <Pressable
                onPress={() => setSettings(prev => ({ 
                  ...prev, 
                  allowMemberExpenses: !prev.allowMemberExpenses 
                }))}
                style={{
                  flexDirection: 'row',
                    alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  marginBottom: 16,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                    Allow Member Expenses
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 2 }}>
                    Let members add expenses to this group
                  </Text>
                </View>
                    <Ionicons 
                  name={settings.allowMemberExpenses ? "checkmark-circle" : "ellipse-outline"} 
                  size={24} 
                  color={settings.allowMemberExpenses ? colors.success : colors.textTertiary} 
                />
              </Pressable>

              {/* Require Approval */}
              <Pressable
                onPress={() => setSettings(prev => ({ 
                  ...prev, 
                  requireApproval: !prev.requireApproval 
                }))}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  marginBottom: 16,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                    Require Approval
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 2 }}>
                    Approve expenses before they're added
                  </Text>
                  </View>
                <Ionicons 
                  name={settings.requireApproval ? "checkmark-circle" : "ellipse-outline"} 
                  size={24} 
                  color={settings.requireApproval ? colors.success : colors.textTertiary} 
                />
              </Pressable>

              {/* Reward Pool */}
              <Pressable
                onPress={() => setSettings(prev => ({ 
                  ...prev, 
                  rewardPoolEnabled: !prev.rewardPoolEnabled 
                }))}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                }}
              >
                  <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                    Chore Reward Pool
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 2 }}>
                    Enable rewards for completing chores
                  </Text>
                </View>
                <Ionicons 
                  name={settings.rewardPoolEnabled ? "checkmark-circle" : "ellipse-outline"} 
                  size={24} 
                  color={settings.rewardPoolEnabled ? colors.success : colors.textTertiary} 
                />
              </Pressable>
            </BoldCard>
          </View>
        )}

          {/* Group Preview */}
        {groupName.trim() && selectedMembers.length > 1 && (
          <View style={{ marginBottom: 24 }}>
                    <Text style={{ 
              fontSize: 20, 
              fontWeight: '800', 
              color: colors.textPrimary,
              marginBottom: 16,
              letterSpacing: 0.5,
              }}>
                Group Preview
              </Text>
            <BoldCard 
              color={colors.surface}
              style={{
                borderWidth: 2,
                borderColor: colors.primary,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 6,
              }}
            >
              <View style={{ padding: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 40, marginRight: 16 }}>
                    {selectedTypeData?.emoji}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 22, 
                      fontWeight: '800', 
                      color: colors.textPrimary,
                      marginBottom: 4,
                    }}>
                      {groupName}
                    </Text>
                    <Text style={{ 
                      fontSize: 16, 
                      color: colors.textSecondary,
                      fontWeight: '600',
                    }}>
                      {selectedTypeData?.name} • {selectedMembers.length} member{selectedMembers.length > 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                
                {description.trim() && (
                  <View style={{
                    backgroundColor: colors.background,
                    borderRadius: 12,
                    padding: 16,
                    borderLeftWidth: 4,
                    borderLeftColor: colors.primary,
                    marginBottom: 16,
                  }}>
                  <Text style={{ 
                      fontSize: 16, 
                      color: colors.textSecondary,
                    fontStyle: 'italic',
                      lineHeight: 22,
                  }}>
                    "{description}"
                  </Text>
            </View>
          )}

                <View style={{ 
                  flexDirection: 'row', 
                  justifyContent: 'space-between',
                  paddingTop: 16,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                }}>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>
                      CURRENCY
                    </Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                      {selectedCurrencyData?.symbol}
                    </Text>
        </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>
                      SPLIT METHOD
                    </Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                      {selectedSplitMethodData?.name}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>
                      MEMBERS
                    </Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                      {selectedMembers.length}
                    </Text>
                  </View>
                </View>
              </View>
            </BoldCard>
            </View>
          )}
      </ScrollView>

      {/* Bottom Action Buttons */}
      <View style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 16),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
      }}>
        {/* Validation Hint */}
        {(!groupName.trim() || selectedMembers.length < 2) && !isCreating && (
          <View style={{
            backgroundColor: colors.warning + '15',
            borderRadius: 8,
        padding: 12,
            marginBottom: 12,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
            <Ionicons name="information-circle" size={20} color={colors.warning} style={{ marginRight: 8 }} />
            <Text style={{ 
              fontSize: 13, 
              color: colors.textPrimary,
              flex: 1,
              fontWeight: '500'
            }}>
              {!groupName.trim() 
                ? 'Enter a group name to continue' 
                : selectedMembers.length < 2 
                  ? 'Select at least one friend to create a group' 
                  : 'Fill in all required fields'}
            </Text>
          </View>
        )}
        
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title="Cancel"
              icon="close"
              variant="secondary"
              size="large"
              onPress={() => navigation.goBack()}
            />
          </View>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title={isCreating ? "Creating..." : "Create Group"}
              icon="add-circle"
              variant="primary"
              size="large"
              onPress={handleCreateGroup}
              disabled={isCreating || !groupName.trim() || selectedMembers.length < 2}
            />
          </View>
        </View>
      </View>
      </View>

      {/* Currency Selection Modal */}
      <Modal
        visible={showCurrencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <Pressable 
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'flex-end',
          }}
          onPress={() => setShowCurrencyModal(false)}
        >
          <View style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '60%',
            paddingBottom: Math.max(insets.bottom, 20),
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 20,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: colors.textPrimary,
              }}>
                Select Currency
              </Text>
              <Pressable
                onPress={() => setShowCurrencyModal(false)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
    </View>

            <ScrollView style={{ padding: 16 }}>
              {currencies.map((curr) => (
                <Pressable
                  key={curr.code}
                  onPress={() => {
                    setCurrency(curr.code);
                    setShowCurrencyModal(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 16,
                    borderRadius: 12,
                    marginBottom: 8,
                    backgroundColor: currency === curr.code ? colors.primary + '15' : colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: currency === curr.code ? colors.primary : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 24, marginRight: 16 }}>
                    {curr.flag}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: colors.textPrimary,
                    }}>
                      {curr.name}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                    }}>
                      {curr.symbol}
                    </Text>
                  </View>
                  {currency === curr.code && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      {/* Split Method Selection Modal */}
      <Modal
        visible={showSplitMethodModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSplitMethodModal(false)}
      >
        <Pressable 
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'flex-end',
          }}
          onPress={() => setShowSplitMethodModal(false)}
        >
          <View style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '60%',
            paddingBottom: Math.max(insets.bottom, 20),
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 20,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: colors.textPrimary,
              }}>
                Select Split Method
              </Text>
              <Pressable
                onPress={() => setShowSplitMethodModal(false)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={{ padding: 16 }}>
              {splitMethods.map((method) => (
                <Pressable
                  key={method.id}
                  onPress={() => {
                    setSettings(prev => ({ ...prev, splitMethod: method.id }));
                    setShowSplitMethodModal(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 16,
                    borderRadius: 12,
                    marginBottom: 8,
                    backgroundColor: settings.splitMethod === method.id ? colors.primary + '15' : colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: settings.splitMethod === method.id ? colors.primary : 'transparent',
                  }}
                >
                  <Ionicons 
                    name={method.icon as keyof typeof Ionicons.glyphMap} 
                    size={24} 
                    color={settings.splitMethod === method.id ? colors.primary : colors.textTertiary}
                    style={{ marginRight: 16 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: colors.textPrimary,
                    }}>
                      {method.name}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                    }}>
                      {method.description}
                    </Text>
                  </View>
                  {settings.splitMethod === method.id && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
});