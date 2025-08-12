import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  Modal,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useChoreStore } from '../state/useChoreStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { Chore } from '../types';
import { LinearGradient } from 'expo-linear-gradient';
import PeoplePicker from '../components/PeoplePicker';
import { calendarService } from '../services/calendarService';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';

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
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { currentUser, settings, friends, validateFriend, loadFriendsFromFirebase } = useUserStore();
  const { groups, loadGroupsFromFirebase } = useExpenseStore();
  const { addChore, validateChoreAssignment } = useChoreStore();
  
  const isDark = settings.theme === 'dark';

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
  const [showQuickSuggestions, setShowQuickSuggestions] = useState(false);
  const [choreType, setChoreType] = useState<'individual' | 'group' | 'grab'>('individual');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [showPeoplePicker, setShowPeoplePicker] = useState(false);
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);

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
        isRecurring: false,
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
          await calendarService.addEvent({
            title: `Chore: ${title}`,
            description: description || 'Chore task',
            startDate: dueDate,
            endDate: new Date(dueDate.getTime() + 60 * 60 * 1000), // 1 hour duration
            location: choreType === 'group' ? 
              groups.find(g => g.id === selectedGroup)?.name || 'Group Chore' : 
              'Personal Chore',
          });
        } catch (calendarError) {
          console.warn('Failed to add to calendar:', calendarError);
        }
      }

      Alert.alert(
        'Success! 🎉',
        'Chore created successfully!',
        [{ text: 'Great!', onPress: onClose }]
      );
    } catch (error) {
      console.error('Error creating chore:', error);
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
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is required to take photos');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const handleSelectAllMembers = () => {
    const group = groups.find(g => g.id === selectedGroup);
    if (group) {
      const allMemberIds = group.members.map(member => member.id);
      setSelectedGroupMembers(allMemberIds);
    }
  };

  const handleToggleMember = (memberId: string) => {
    setSelectedGroupMembers(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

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
      const groupMemberIds = group.members.map(member => member.id);
      
      if (selectedGroupMembers.length === 0) {
        return `${groupName} (No members selected)`;
      } else if (selectedGroupMembers.length === groupMemberIds.length) {
        return `${groupName} (All members)`;
      } else {
        const selectedNames = group.members
          .filter(member => selectedGroupMembers.includes(member.id))
          .map(member => member.name)
          .join(', ');
        return `${groupName} (${selectedNames})`;
      }
    }
  };

  // Defensive: Show loading spinner if currentUser is not loaded
  if (!currentUser) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{
          flex: 1,
          backgroundColor: isDark ? '#111827' : '#FFFFFF',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <Text style={{
            fontSize: 16,
            color: isDark ? '#FFFFFF' : '#111827',
          }}>Loading user...</Text>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={{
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
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 20,
              paddingVertical: 15,
              borderBottomWidth: 1,
              borderBottomColor: isDark ? '#374151' : '#E5E7EB',
            }}>
              <TouchableOpacity
                onPress={handleCancel}
                style={{
                  padding: 8,
                  borderRadius: 8,
                  backgroundColor: isDark ? '#374151' : '#F3F4F6',
                }}
              >
                <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
              </TouchableOpacity>
              <Text style={{
                fontSize: 18,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
              }}>Add Chore</Text>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={loading || !title.trim()}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: (loading || !title.trim())
                    ? (isDark ? '#374151' : '#E5E7EB')
                    : '#3B82F6',
                  opacity: (loading || !title.trim()) ? 0.5 : 1,
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: (loading || !title.trim())
                    ? (isDark ? '#9CA3AF' : '#6B7280')
                    : 'white',
                }}>
                  {loading ? "Creating..." : "Create"}
                </Text>
              </TouchableOpacity>
            </View>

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
              {/* Quick Suggestions */}
              {!title.trim() && (
                <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '500',
                    color: isDark ? '#FFFFFF' : '#111827',
                    marginBottom: 8,
                  }}>
                    Quick Suggestions
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {QUICK_CHORES.map((chore, index) => (
                        <TouchableOpacity
                          key={index}
                          onPress={() => handleQuickChore(chore)}
                          style={{
                            backgroundColor: isDark ? '#374151' : '#F3F4F6',
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: isDark ? '#4B5563' : '#E5E7EB',
                          }}
                        >
                          <Text style={{
                            fontSize: 14,
                            color: isDark ? '#FFFFFF' : '#111827',
                          }}>
                            {chore.title}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              )}

              {/* Title Input */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>
                  What's this for?
                </Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g., Clean Kitchen, Take out trash"
                  style={{
                    backgroundColor: isDark ? '#374151' : '#F3F4F6',
                    borderRadius: 12,
                    padding: 16,
                    fontSize: 16,
                    color: isDark ? '#FFFFFF' : '#111827',
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                  }}
                  placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                />
              </View>

              {/* Assignment Type */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>
                  Assignment Type
                </Text>
                <View style={{
                  flexDirection: 'row',
                  gap: 8,
                }}>
                  <TouchableOpacity
                    onPress={() => {
                      setChoreType('individual');
                      setSelectedGroup('');
                      setAssignedTo(currentUser?.id || '');
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: choreType === 'individual' ? '#3B82F6' : (isDark ? '#374151' : '#F3F4F6'),
                      borderRadius: 8,
                      paddingVertical: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: choreType === 'individual' ? '#3B82F6' : (isDark ? '#4B5563' : '#E5E7EB'),
                    }}
                  >
                    <Ionicons 
                      name="person" 
                      size={20} 
                      color={choreType === 'individual' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280')} 
                    />
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: choreType === 'individual' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                      marginTop: 4,
                    }}>
                      Individual Task
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    onPress={() => {
                      setChoreType('group');
                      setAssignedTo('');
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: choreType === 'group' ? '#3B82F6' : (isDark ? '#374151' : '#F3F4F6'),
                      borderRadius: 8,
                      paddingVertical: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: choreType === 'group' ? '#3B82F6' : (isDark ? '#4B5563' : '#E5E7EB'),
                    }}
                  >
                    <Ionicons 
                      name="people" 
                      size={20} 
                      color={choreType === 'group' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280')} 
                    />
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: choreType === 'group' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                      marginTop: 4,
                    }}>
                      Group Task
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      setChoreType('grab');
                      setAssignedTo('');
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: choreType === 'grab' ? '#10B981' : (isDark ? '#374151' : '#F3F4F6'),
                      borderRadius: 8,
                      paddingVertical: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: choreType === 'grab' ? '#10B981' : (isDark ? '#4B5563' : '#E5E7EB'),
                    }}
                  >
                    <Ionicons 
                      name="hand-left" 
                      size={20} 
                      color={choreType === 'grab' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280')} 
                    />
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: choreType === 'grab' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                      marginTop: 4,
                    }}>
                      Grab Task
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Assignment Selection */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>
                  {choreType === 'individual' ? 'Assign To' : choreType === 'grab' ? 'Select Group for Grab Task' : 'Select Group'}
                </Text>
                <TouchableOpacity
                  onPress={() => setShowPeoplePicker(true)}
                  style={{
                    backgroundColor: isDark ? '#374151' : '#F3F4F6',
                    borderRadius: 12,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons 
                      name={choreType === 'individual' ? 'person' : 'people'} 
                      size={20} 
                      color="#3B82F6" 
                    />
                    <Text style={{
                      fontSize: 16,
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginLeft: 10,
                    }}>
                      {getAssignedToDisplayText()}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color={isDark ? '#9CA3AF' : '#888'} />
                </TouchableOpacity>
              </View>

              {/* Category Selection */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>
                  Category
                </Text>
                <TouchableOpacity
                  onPress={() => setCategoryModalVisible(true)}
                  style={{
                    backgroundColor: isDark ? '#374151' : '#F3F4F6',
                    borderRadius: 12,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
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
                      backgroundColor: CHORE_CATEGORIES.find(c => c.id === category)?.color || '#6B7280',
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
                      color: isDark ? '#FFFFFF' : '#111827',
                    }}>
                      {CHORE_CATEGORIES.find(c => c.id === category)?.name || 'Select Category'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color={isDark ? '#9CA3AF' : '#888'} />
                </TouchableOpacity>
              </View>

              {/* Difficulty Selection */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>
                  Difficulty Level
                </Text>
                <View style={{
                  flexDirection: 'row',
                  gap: 8,
                }}>
                  {DIFFICULTY_LEVELS.map((level) => (
                    <TouchableOpacity
                      key={level.id}
                      onPress={() => setDifficulty(level.id)}
                      style={{
                        flex: 1,
                        backgroundColor: difficulty === level.id ? level.color : (isDark ? '#374151' : '#F3F4F6'),
                        borderRadius: 8,
                        paddingVertical: 12,
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: difficulty === level.id ? level.color : (isDark ? '#4B5563' : '#E5E7EB'),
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
                        color: difficulty === level.id ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                      }}>
                        {level.name}
                      </Text>
                      <Text style={{
                        fontSize: 10,
                        color: difficulty === level.id ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                      }}>
                        {level.points} pts
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Description Input */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: isDark ? '#FFFFFF' : '#111827',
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
                    backgroundColor: isDark ? '#374151' : '#F3F4F6',
                    borderRadius: 12,
                    padding: 16,
                    fontSize: 16,
                    color: isDark ? '#FFFFFF' : '#111827',
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                    textAlignVertical: 'top',
                    minHeight: 80,
                  }}
                  placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                />
              </View>

              {/* Due Date */}
              <View style={{ marginBottom: 16, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>
                  Due Date (Optional)
                </Text>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  style={{
                    backgroundColor: isDark ? '#374151' : '#F3F4F6',
                    borderRadius: 12,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="calendar" size={20} color="#3B82F6" />
                    <Text style={{
                      fontSize: 16,
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginLeft: 10,
                    }}>
                      {dueDate ? dueDate.toLocaleDateString() : 'Set due date'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color={isDark ? '#9CA3AF' : '#888'} />
                </TouchableOpacity>
              </View>

              {/* Photo */}
              <View style={{ marginBottom: 24, paddingHorizontal: 20 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>
                  Photo (Optional)
                </Text>
                <TouchableOpacity
                  onPress={handlePhotoAction}
                  style={{
                    backgroundColor: isDark ? '#374151' : '#F3F4F6',
                    borderRadius: 12,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                    alignItems: 'center',
                  }}
                >
                  {photo ? (
                    <Image source={{ uri: photo }} style={{ width: 100, height: 100, borderRadius: 8 }} />
                  ) : (
                    <View style={{ alignItems: 'center' }}>
                      <Ionicons name="camera" size={32} color="#3B82F6" />
                      <Text style={{
                        fontSize: 14,
                        color: isDark ? '#9CA3AF' : '#6B7280',
                        marginTop: 8,
                      }}>
                        Add Photo
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </LinearGradient>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Category Modal */}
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
              backgroundColor: isDark ? '#1F2937' : '#FFFFFF', 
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
              color: isDark ? '#FFFFFF' : '#111827',
              marginBottom: 16,
              textAlign: 'center',
            }}>
              Select Category
            </Text>
            <FlatList
              data={CHORE_CATEGORIES}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <Pressable
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? '#374151' : '#eee',
                    paddingHorizontal: 4,
                  }}
                  onPress={() => {
                    setCategory(item.id);
                    setCategoryManuallySet(true);
                    setCategoryModalVisible(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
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
                    color: isDark ? '#FFFFFF' : '#111827',
                  }}>
                    {item.name}
                  </Text>
                </Pressable>
              )}
            />
            <Pressable onPress={() => setCategoryModalVisible(false)}>
              <Text style={{
                color: '#007AFF',
                textAlign: 'center',
                marginTop: 16,
                fontWeight: '600',
                fontSize: 16,
              }}>
                Cancel
              </Text>
            </Pressable>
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