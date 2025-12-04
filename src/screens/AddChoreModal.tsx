import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  Modal,
  // SafeAreaView removed to avoid double top inset
  TouchableOpacity,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useChoreStore } from '../state/useChoreStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { Chore } from '../types';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import PeoplePicker from '../components/PeoplePicker';
import { calendarService } from '../services/calendarService';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';

// NEW: Import Bold Design System
import { useTheme } from '../context/ThemeContext';
import { 
  BoldCard,
  BoldActionButton
} from '../components/UIComponents';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface AddChoreModalProps {
  visible: boolean;
  onClose: () => void;
  groupId?: string;
}

// Enhanced Chore Categories with AI-powered smart suggestions
const CHORE_CATEGORIES = [
  { id: 'cleaning', name: '🧹 Cleaning', icon: 'sparkles', color: '#3B82F6', keywords: ['clean', 'dust', 'vacuum', 'sweep', 'wipe'] },
  { id: 'shopping', name: '🛒 Shopping', icon: 'bag', color: '#10B981', keywords: ['shop', 'buy', 'grocery', 'store', 'purchase'] },
  { id: 'maintenance', name: '🔧 Maintenance', icon: 'hammer', color: '#F59E0B', keywords: ['fix', 'repair', 'maintain', 'install', 'assemble'] },
  { id: 'kitchen', name: '🍳 Kitchen', icon: 'restaurant', color: '#8B5CF6', keywords: ['cook', 'dishes', 'kitchen', 'food', 'meal'] },
  { id: 'bathroom', name: '🚿 Bathroom', icon: 'water', color: '#059669', keywords: ['bathroom', 'toilet', 'shower', 'sink', 'clean'] },
  { id: 'laundry', name: '👕 Laundry', icon: 'shirt', color: '#EC4899', keywords: ['laundry', 'wash', 'clothes', 'dry', 'fold'] },
  { id: 'grocery', name: '🥬 Grocery', icon: 'basket', color: '#84CC16', keywords: ['grocery', 'food', 'vegetables', 'fruits', 'market'] },
  { id: 'trash', name: '🗑️ Trash', icon: 'trash', color: '#F97316', keywords: ['trash', 'garbage', 'waste', 'dispose', 'throw'] },
  { id: 'pet_care', name: '🐕 Pet Care', icon: 'paw', color: '#A855F7', keywords: ['pet', 'dog', 'cat', 'feed', 'walk'] },
  { id: 'gardening', name: '🌱 Gardening', icon: 'leaf', color: '#22C55E', keywords: ['garden', 'plants', 'water', 'prune', 'fertilize'] },
  { id: 'organization', name: '📦 Organization', icon: 'cube', color: '#6366F1', keywords: ['organize', 'sort', 'arrange', 'declutter', 'tidy'] },
  { id: 'cooking', name: '👨‍🍳 Cooking', icon: 'restaurant', color: '#F59E0B', keywords: ['cook', 'prepare', 'meal', 'dinner', 'lunch'] },
  { id: 'dishes', name: '🍽️ Dishes', icon: 'water', color: '#3B82F6', keywords: ['dishes', 'wash', 'sink', 'plate', 'utensils'] },
  { id: 'mopping', name: '🧽 Mopping', icon: 'water', color: '#10B981', keywords: ['mop', 'floor', 'clean', 'wash', 'sweep'] },
  { id: 'dusting', name: '🪶 Dusting', icon: 'sparkles', color: '#8B5CF6', keywords: ['dust', 'wipe', 'clean', 'surface', 'furniture'] },
  { id: 'other', name: '📋 Other', icon: 'list', color: '#6B7280', keywords: [] },
];

const DIFFICULTY_LEVELS = [
  { id: 'easy', name: 'Easy', points: 10, color: '#10B981', icon: '😊' },
  { id: 'medium', name: 'Medium', points: 15, color: '#F59E0B', icon: '😐' },
  { id: 'hard', name: 'Hard', points: 25, color: '#EF4444', icon: '😰' }
];

// Quick chore suggestions
const QUICK_CHORES = [
  { title: 'Clean Kitchen', category: 'kitchen', difficulty: 'medium', points: 15 },
  { title: 'Do Laundry', category: 'laundry', difficulty: 'easy', points: 10 },
  { title: 'Take Out Trash', category: 'trash', difficulty: 'easy', points: 10 },
  { title: 'Wash Dishes', category: 'dishes', difficulty: 'easy', points: 10 },
  { title: 'Vacuum Floor', category: 'cleaning', difficulty: 'medium', points: 15 },
  { title: 'Organize Room', category: 'organization', difficulty: 'hard', points: 25 },
];

const AddChoreModal: React.FC<AddChoreModalProps> = ({ visible, onClose, groupId }) => {
  const { currentUser, settings, friends, loadFriendsFromFirebase } = useUserStore();
  const { groups, loadGroupsFromFirebase } = useExpenseStore();
  const { addChore, updateChore, validateChoreAssignment } = useChoreStore();
  
  // NEW: Use theme context for consistent theming
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  // Ensure friends and groups are loaded from Firebase
  useEffect(() => {
    if (currentUser) {
      if (friends.length === 0) {
        loadFriendsFromFirebase();
      }
      if (groups.length === 0) {
        loadGroupsFromFirebase(currentUser.id);
      }
    }
  }, [currentUser, friends.length, groups.length, loadFriendsFromFirebase, loadGroupsFromFirebase]);

  // Enhanced states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('cleaning');
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [difficulty, setDifficulty] = useState('medium');
  const [assignedTo, setAssignedTo] = useState(currentUser?.id || '');
  const [selectedGroup, setSelectedGroup] = useState<string>(groupId || '');
  const [loading, setLoading] = useState(false);
  // const [showQuickSuggestions, setShowQuickSuggestions] = useState(false);
  const [choreType, setChoreType] = useState<'individual' | 'group' | 'grab'>('individual');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [showPeoplePicker, setShowPeoplePicker] = useState(false);
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringPattern, setRecurringPattern] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [priorityLevel, setPriorityLevel] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

  // Auto-suggest category based on title
  React.useEffect(() => {
    if (title.trim() && !categoryManuallySet) {
      const suggestedCategory = detectCategory(title);
      if (suggestedCategory !== category) {
        setCategory(suggestedCategory);
      }
    }
  }, [title, categoryManuallySet]);

  function detectCategory(text: string) {
    const lower = text.toLowerCase();
    for (const cat of CHORE_CATEGORIES) {
      if (cat.keywords.some(keyword => lower.includes(keyword))) {
        return cat.id;
      }
    }
    return 'other';
  }

  const handleQuickChore = (quickChore: typeof QUICK_CHORES[0]) => {
    setTitle(quickChore.title);
    setCategory(quickChore.category);
    setDifficulty(quickChore.difficulty);
    setCategoryManuallySet(true);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a chore title');
      return;
    }

    if (choreType === 'group' && !selectedGroup) {
      Alert.alert('Error', 'Please select a group');
      return;
    }

    if (choreType === 'group' && selectedGroupMembers.length === 0) {
      Alert.alert('Error', 'Please select at least one group member');
      return;
    }

    if (choreType === 'grab' && !selectedGroup) {
      Alert.alert('Error', 'Please select a group for grab task');
      return;
    }

    setLoading(true);
    try {
      const now = new Date();
      const selectedCategory = CHORE_CATEGORIES.find(c => c.id === category);
      const selectedDifficulty = DIFFICULTY_LEVELS.find(d => d.id === difficulty);

      if (!selectedCategory || !selectedDifficulty) {
        throw new Error('Invalid category or difficulty');
      }

      const newChore: Chore = {
        id: Date.now().toString(),
        title: title.trim(),
        description: description.trim(),
        category: category,

        points: selectedDifficulty.points,
        assignedTo: choreType === 'individual' ? assignedTo : selectedGroupMembers.join(','),
        createdBy: currentUser?.id || '1',
        createdAt: now,
        dueDate: dueDate || undefined,
        completedAt: undefined,
        completedBy: undefined,
        groupId: (choreType === 'group' || choreType === 'grab') ? selectedGroup : 'default',
        photo: photo || undefined,
        choreType: choreType,
        grabStatus: choreType === 'grab' ? 'available' : undefined,
        claimedBy: undefined,
        groupMembersNotified: choreType === 'grab' ? selectedGroupMembers : undefined,
        isRecurring,
        recurringPattern: isRecurring ? recurringPattern : undefined,
        priorityLevel,
        tags: tags.length > 0 ? tags : undefined,
        status: 'pending'
      };

      // Validate chore assignment
      if (newChore.assignedTo) {
        const isValid = await validateChoreAssignment(newChore.assignedTo, currentUser?.id || '');
        if (!isValid) {
          Alert.alert('Validation Error', 'Invalid chore assignment. Please check the assigned user or group.');
          return;
        }
      }

      await addChore(newChore);

      // Add to calendar if due date is set
      if (dueDate) {
        try {
          const calendarEventId = await calendarService.createChoreEvent(newChore);
          if (calendarEventId) {
            // Update the chore with the calendar event ID
            await updateChore(newChore.id, { calendarEventId });
          }
        } catch (error) {
          console.warn('Failed to add to calendar:', error);
        }
      }

      // Schedule notifications for the chore
      try {
        await calendarService.scheduleChoreNotification(newChore);
      } catch (error) {
        console.warn('Failed to schedule notifications:', error);
      }

      Alert.alert(
        'Success! 🎉',
        'Chore created successfully!',
        [{ text: 'Great!', onPress: onClose }]
      );
    } catch {
      // console.error('Error creating chore:', error);
      Alert.alert('Error', 'Failed to create chore. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (title.trim() || description.trim()) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: onClose }
        ]
      );
    } else {
      onClose();
    }
  };

  const handlePhotoAction = () => {
    Alert.alert(
      'Add Photo',
      'Choose how to add a photo',
      [
        { text: 'Take Photo', onPress: handleTakePhoto },
        { text: 'Choose from Gallery', onPress: handlePhotoPicker },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handlePhotoPicker = async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library.');
        return;
      }

      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (imageUri && validateImageUri(imageUri)) {
        setPhoto(imageUri);
      } else {
        Alert.alert('Error', 'Failed to select image. Please try again.');
      }
    } catch {
      // console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const hasPermission = await requestCameraPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Camera permission is required to take photos');
        return;
      }

      const imageUri = await safePickImageFromCamera({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (imageUri && validateImageUri(imageUri)) {
        setPhoto(imageUri);
      } else {
        Alert.alert('Error', 'Failed to take photo. Please try again.');
      }
    } catch {
      // console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  // const handleSelectAllMembers = () => {
  //   const group = groups.find(g => g.id === selectedGroup);
  //   if (group) {
  //     const allMemberIds = group.members.map(member => member.id);
  //     setSelectedGroupMembers(allMemberIds);
  //   }
  // };

  // const handleToggleMember = (memberId: string) => {
  //   setSelectedGroupMembers(prev => 
  //     prev.includes(memberId) 
  //       ? prev.filter(id => id !== memberId)
  //       : [...prev, memberId]
  //   );
  // };

  const getAssignedToDisplayText = () => {
    if (choreType === 'individual') {
      if (assignedTo === currentUser?.id) {
        return 'You';
      }
      const friend = friends.find(f => f.id === assignedTo);
      return friend ? friend.name : 'Select Person';
    } else {
      const group = groups.find(g => g.id === selectedGroup);
      if (!group) return 'Select Group';
      
      const groupName = group.name;
      const groupMemberIds = group.members.map((member: any) => member.id || member);
      
      if (selectedGroupMembers.length === 0) {
        return `${groupName} (No members selected)`;
      } else if (selectedGroupMembers.length === groupMemberIds.length) {
        return `${groupName} (All members)`;
      } else {
        const selectedNames = group.members
          .filter((member: any) => selectedGroupMembers.includes(member.id || member))
          .map((member: any) => member.name || member)
          .join(', ');
        return `${groupName} (${selectedNames})`;
      }
    }
  };

  // Defensive: Don't show modal if currentUser is not loaded
  if (!currentUser) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={{
        flex: 1,
        backgroundColor: isDark ? '#111827' : '#FFFFFF'
      }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <LinearGradient
            colors={isDark ? ['#1F2937', '#111827'] : ['#FFFFFF', '#F9FAFB']}
            style={{
              flex: 1,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 24,
              backgroundColor: isDark ? '#111827' : '#FFFFFF',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 8,
            }}
          >
            {/* Header */}
            <TopBar
              variant="modal"
              title="Add Chore"
              showBack={false}
              showSettings={false}
              showProfile={false}
              showNotifications={false}
              leftIcon="close"
              onLeftPress={handleCancel}
              rightIcon="checkmark"
              onRightPress={!loading && title.trim() ? handleSubmit : undefined}
            />

            {/* Pull to close indicator */}
            <View style={{
              alignItems: 'center',
              marginTop: 8,
            }}>
              <View style={{
                width: 40,
                height: 4,
                backgroundColor: isDark ? '#4B5563' : '#D1D5DB',
                borderRadius: 2,
              }} />
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{
                backgroundColor: 'transparent',
                paddingBottom: 50,
              }}
              showsVerticalScrollIndicator={false}
              bounces={true}
              alwaysBounceVertical={true}
            >
              {/* Quick Suggestions - Bold Design System */}
              {!title.trim() && (
                <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '500',
                    color: colors.textPrimary,
                    marginBottom: 8,
                  }}>
                    Quick Suggestions
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {QUICK_CHORES.map((chore, index) => (
                        <BoldCard
                          key={index}
                          onPress={() => handleQuickChore(chore)}
                          color={colors.surface}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderWidth: 1,
                            borderColor: colors.border,
                          }}
                        >
                          <Text style={{
                            fontSize: 14,
                            color: colors.textPrimary,
                          }}>
                            {chore.title}
                          </Text>
                        </BoldCard>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              )}

              {/* Title Input - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  What's this for?
                </Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g., Clean Kitchen, Take out trash"
                  style={{
                    backgroundColor: colors.input,
                    borderRadius: 12,
                    padding: 16,
                    fontSize: 16,
                    color: colors.textPrimary,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              {/* Assignment Type - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Assignment Type
                </Text>
                <View style={{
                  flexDirection: 'row',
                  gap: 8,
                }}>
                  <BoldCard
                    onPress={() => {
                      setChoreType('individual');
                      setSelectedGroup('');
                      setAssignedTo(currentUser?.id || '');
                    }}
                    color={choreType === 'individual' ? colors.primary : colors.surface}
                    style={{
                      flex: 1,
                      paddingVertical: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: choreType === 'individual' ? colors.primary : colors.border,
                    }}
                  >
                    <Ionicons 
                      name="person" 
                      size={20} 
                      color={choreType === 'individual' ? 'white' : colors.textSecondary} 
                    />
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: choreType === 'individual' ? 'white' : colors.textSecondary,
                      marginTop: 4,
                    }}>
                      Individual Task
                    </Text>
                  </BoldCard>
                  
                  <BoldCard
                    onPress={() => {
                      setChoreType('group');
                      setAssignedTo('');
                    }}
                    color={choreType === 'group' ? colors.primary : colors.surface}
                    style={{
                      flex: 1,
                      paddingVertical: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: choreType === 'group' ? colors.primary : colors.border,
                    }}
                  >
                    <Ionicons 
                      name="people" 
                      size={20} 
                      color={choreType === 'group' ? 'white' : colors.textSecondary} 
                    />
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: choreType === 'group' ? 'white' : colors.textSecondary,
                      marginTop: 4,
                    }}>
                      Group Task
                    </Text>
                  </BoldCard>

                  <BoldCard
                    onPress={() => {
                      setChoreType('grab');
                      setAssignedTo('');
                    }}
                    color={choreType === 'grab' ? colors.success : colors.surface}
                    style={{
                      flex: 1,
                      paddingVertical: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: choreType === 'grab' ? colors.success : colors.border,
                    }}
                  >
                    <Ionicons 
                      name="hand-left" 
                      size={20} 
                      color={choreType === 'grab' ? 'white' : colors.textSecondary} 
                    />
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: choreType === 'grab' ? 'white' : colors.textSecondary,
                      marginTop: 4,
                    }}>
                      Grab Task
                    </Text>
                  </BoldCard>
                </View>
              </View>

              {/* Assignment Selection - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  {choreType === 'individual' ? 'Assign To' : choreType === 'grab' ? 'Select Group for Grab Task' : 'Select Group'}
                </Text>
                <BoldCard
                  onPress={() => setShowPeoplePicker(true)}
                  color={colors.surface}
                  style={{
                    padding: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons 
                      name={choreType === 'individual' ? 'person' : 'people'} 
                      size={20} 
                      color={colors.primary} 
                    />
                    <Text style={{
                      fontSize: 16,
                      color: colors.textPrimary,
                      marginLeft: 10,
                    }}>
                      {getAssignedToDisplayText()}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </BoldCard>
              </View>

              {/* Category Selection - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Category
                </Text>
                <BoldCard
                  onPress={() => setCategoryModalVisible(true)}
                  color={colors.surface}
                  style={{
                    padding: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: CHORE_CATEGORIES.find(c => c.id === category)?.color || colors.textTertiary,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <Text style={{ fontSize: 16 }}>
                        {CHORE_CATEGORIES.find(c => c.id === category)?.name.split(' ')[0] || '📋'}
                      </Text>
                    </View>
                    <Text style={{
                      fontSize: 16,
                      color: colors.textPrimary,
                    }}>
                      {CHORE_CATEGORIES.find(c => c.id === category)?.name || 'Select Category'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </BoldCard>
              </View>

              {/* Difficulty Selection - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Difficulty Level
                </Text>
                <View style={{
                  flexDirection: 'row',
                  gap: 8,
                }}>
                  {DIFFICULTY_LEVELS.map((level) => (
                    <BoldCard
                      key={level.id}
                      onPress={() => setDifficulty(level.id)}
                      color={difficulty === level.id ? level.color : colors.surface}
                      style={{
                        flex: 1,
                        paddingVertical: 12,
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: difficulty === level.id ? level.color : colors.border,
                      }}
                    >
                      <Text style={{
                        fontSize: 16,
                        marginBottom: 4,
                      }}>
                        {level.icon}
                      </Text>
                      <Text style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: difficulty === level.id ? 'white' : colors.textSecondary,
                      }}>
                        {level.name}
                      </Text>
                      <Text style={{
                        fontSize: 10,
                        color: difficulty === level.id ? 'white' : colors.textTertiary,
                      }}>
                        {level.points} pts
                      </Text>
                    </BoldCard>
                  ))}
                </View>
              </View>

              {/* Description Input - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Description (Optional)
                </Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add details about this chore..."
                  multiline
                  numberOfLines={3}
                  style={{
                    backgroundColor: colors.input,
                    borderRadius: 12,
                    padding: 16,
                    fontSize: 16,
                    color: colors.textPrimary,
                    borderWidth: 1,
                    borderColor: colors.border,
                    textAlignVertical: 'top',
                    minHeight: 80,
                  }}
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              {/* Due Date - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Due Date (Optional)
                </Text>
                <BoldCard
                  onPress={() => setShowDatePicker(true)}
                  color={colors.surface}
                  style={{
                    padding: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="calendar" size={20} color={colors.primary} />
                    <Text style={{
                      fontSize: 16,
                      color: colors.textPrimary,
                      marginLeft: 10,
                    }}>
                      {dueDate ? dueDate.toLocaleDateString() : 'Set due date'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </BoldCard>
              </View>

              {/* Recurring Task - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Recurring Task
                </Text>
                <BoldCard
                  onPress={() => setIsRecurring(!isRecurring)}
                  color={colors.surface}
                  style={{
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isRecurring ? colors.primary : colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons 
                      name={isRecurring ? "checkmark-circle" : "ellipse-outline"} 
                      size={20} 
                      color={isRecurring ? colors.primary : colors.textSecondary} 
                    />
                    <Text style={{
                      fontSize: 16,
                      color: colors.textPrimary,
                      marginLeft: 10,
                    }}>
                      Make this a recurring task
                    </Text>
                  </View>
                </BoldCard>
                
                {isRecurring && (
                  <View style={{ marginTop: 12 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '500',
                      color: colors.textPrimary,
                      marginBottom: 8,
                    }}>
                      Repeat every
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {['daily', 'weekly', 'monthly'].map((pattern) => (
                        <BoldCard
                          key={pattern}
                          onPress={() => setRecurringPattern(pattern as 'daily' | 'weekly' | 'monthly')}
                          color={recurringPattern === pattern ? colors.primary : colors.surface}
                          style={{
                            flex: 1,
                            padding: 12,
                            borderWidth: 1,
                            borderColor: recurringPattern === pattern ? colors.primary : colors.border,
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{
                            fontSize: 14,
                            fontWeight: '600',
                            color: recurringPattern === pattern ? colors.surface : colors.textPrimary,
                            textTransform: 'capitalize',
                          }}>
                            {pattern}
                          </Text>
                        </BoldCard>
                      ))}
                    </View>
                  </View>
                )}
              </View>

              {/* Priority Level - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Priority Level
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {[
                    { id: 'low', name: 'Low', color: '#10B981', icon: '🔵' },
                    { id: 'medium', name: 'Medium', color: '#F59E0B', icon: '🟡' },
                    { id: 'high', name: 'High', color: '#EF4444', icon: '🔴' },
                    { id: 'urgent', name: 'Urgent', color: '#DC2626', icon: '🚨' }
                  ].map((priority) => (
                    <BoldCard
                      key={priority.id}
                      onPress={() => setPriorityLevel(priority.id as 'low' | 'medium' | 'high' | 'urgent')}
                      color={priorityLevel === priority.id ? priority.color : colors.surface}
                      style={{
                        flex: 1,
                        padding: 12,
                        borderWidth: 1,
                        borderColor: priorityLevel === priority.id ? priority.color : colors.border,
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 16, marginBottom: 4 }}>{priority.icon}</Text>
                      <Text style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: priorityLevel === priority.id ? colors.surface : colors.textPrimary,
                        textAlign: 'center',
                      }}>
                        {priority.name}
                      </Text>
                    </BoldCard>
                  ))}
                </View>
              </View>

              {/* Tags - Bold Design System */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Tags (Optional)
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                  <TextInput
                    value={newTag}
                    onChangeText={setNewTag}
                    placeholder="Add a tag..."
                    style={{
                      flex: 1,
                      backgroundColor: colors.input,
                      borderRadius: 8,
                      padding: 12,
                      fontSize: 14,
                      color: colors.textPrimary,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    placeholderTextColor={colors.textTertiary}
                    onSubmitEditing={() => {
                      if (newTag.trim() && !tags.includes(newTag.trim())) {
                        setTags([...tags, newTag.trim()]);
                        setNewTag('');
                      }
                    }}
                  />
                  <BoldCard
                    onPress={() => {
                      if (newTag.trim() && !tags.includes(newTag.trim())) {
                        setTags([...tags, newTag.trim()]);
                        setNewTag('');
                      }
                    }}
                    color={colors.primary}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="add" size={20} color={colors.surface} />
                  </BoldCard>
                </View>
                {tags.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {tags.map((tag, index) => (
                      <BoldCard
                        key={index}
                        color={colors.accent}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 16,
                          flexDirection: 'row',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{
                          fontSize: 12,
                          color: colors.surface,
                          marginRight: 6,
                        }}>
                          {tag}
                        </Text>
                        <Pressable
                          onPress={() => setTags(tags.filter((_, i) => i !== index))}
                        >
                          <Ionicons name="close" size={14} color={colors.surface} />
                        </Pressable>
                      </BoldCard>
                    ))}
                  </View>
                )}
              </View>

              {/* Photo - Bold Design System */}
              <View style={{ marginBottom: 24, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: colors.textPrimary,
                  marginBottom: 8,
                }}>
                  Photo (Optional)
                </Text>
                <BoldCard
                  onPress={handlePhotoAction}
                  color={colors.surface}
                  style={{
                    padding: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                  }}
                >
                  {photo ? (
                    <Image source={{ uri: photo }} style={{ width: 100, height: 100, borderRadius: 8 }} />
                  ) : (
                    <View style={{ alignItems: 'center' }}>
                      <Ionicons name="camera" size={32} color={colors.primary} />
                      <Text style={{
                        fontSize: 14,
                        color: colors.textSecondary,
                        marginTop: 8,
                      }}>
                        Add Photo
                      </Text>
                    </View>
                  )}
                </BoldCard>
              </View>
            </ScrollView>
          </LinearGradient>
        </KeyboardAvoidingView>
      </View>

      {/* Category Modal - Bold Design System */}
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <Pressable
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onPress={() => setCategoryModalVisible(false)}
        >
          <Pressable
            style={{ 
              backgroundColor: colors.modal, 
              borderTopLeftRadius: 20, 
              borderTopRightRadius: 20, 
              padding: 20,
              maxHeight: 400
            }}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16,
              textAlign: 'center',
            }}>
              Select Category
            </Text>
            <FlatList
              data={CHORE_CATEGORIES}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <BoldCard
                  onPress={() => {
                    setCategory(item.id);
                    setCategoryManuallySet(true);
                    setCategoryModalVisible(false);
                  }}
                  color={colors.surface}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                    paddingHorizontal: 4,
                    marginBottom: 8,
                  }}
                >
                  <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: item.color,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Text style={{ fontSize: 16 }}>
                      {item.name.split(' ')[0]}
                    </Text>
                  </View>
                  <Text style={{
                    fontSize: 16,
                    color: colors.textPrimary,
                  }}>
                    {item.name}
                  </Text>
                </BoldCard>
              )}
            />
            <BoldActionButton
              title="Cancel"
              onPress={() => setCategoryModalVisible(false)}
              color={colors.textSecondary}
              size="medium"
              fullWidth
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Unified People Picker */}
      <PeoplePicker
        visible={showPeoplePicker}
        mode={choreType === 'individual' ? 'friends' : 'groups'}
        multi={choreType === 'individual'}
        title={choreType === 'individual' ? 'Assign To' : 'Select Group'}
        onClose={() => setShowPeoplePicker(false)}
        onSelect={({ selectedFriendIds, selectedGroupId }) => {
          if (selectedFriendIds && choreType === 'individual') {
            setAssignedTo(selectedFriendIds[0] || currentUser?.id || '');
          }
          if (selectedGroupId && (choreType === 'group' || choreType === 'grab')) {
            setSelectedGroup(selectedGroupId);
            const g = groups.find(g => g.id === selectedGroupId);
            if (g && choreType === 'group') setSelectedGroupMembers(g.members.map((m: any) => m.id || m));
          }
        }}
      />

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={dueDate || new Date()}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) {
              setDueDate(selectedDate);
            }
          }}
        />
      )}
    </Modal>
  );
};

export default AddChoreModal; 