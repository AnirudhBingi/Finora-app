import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  Pressable, 
  Alert, 
  TextInput,
  Modal,
  // Dimensions,
  KeyboardAvoidingView,
  Platform,
  Image,
  FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useChoreStore } from '../state/useChoreStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { Chore } from '../types';
import { calendarService } from '../services/calendarService';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import * as ImagePicker from 'expo-image-picker';
import { 
  safePickImageFromLibrary, 
  safePickImageFromCamera, 
  requestMediaLibraryPermissions, 
  requestCameraPermissions,
  validateImageUri 
} from "../utils/imageUtils";
import Animated, { 
  FadeInUp,
  FadeOutUp,
  SlideInUp,
  SlideOutUp
} from 'react-native-reanimated';

// NEW: Import Bold Design System
import { useTheme } from '../context/ThemeContext';
import { 
  BoldCard,
  BoldActionButton
} from '../components/UIComponents';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RoutePropType = RouteProp<{ EditChore: { choreId: string } }, 'EditChore'>;

export default function EditChoreScreen() {
  // const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RoutePropType>();
  const { currentUser, settings, friends, loadFriendsFromFirebase } = useUserStore();
  const { chores, updateChore } = useChoreStore();
  const { groups } = useExpenseStore();
  
  // NEW: Use theme context for consistent theming
  const { colors } = useTheme();
  
  // Animation values removed - using v2 preset animations instead
  
  // State management
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ChoreCategoryType>('cleaning');
  const [difficulty, setDifficulty] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringPattern, setRecurringPattern] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  
  // Group member selection states
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [groupMemberModalVisible, setGroupMemberModalVisible] = useState(false);
  const [assigneeModalVisible, setAssigneeModalVisible] = useState(false);
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  
  const isDark = settings.theme === 'dark';
  const { choreId } = route.params;
  
  // Ensure friends are loaded from Firebase
  useEffect(() => {
    if (currentUser && friends.length === 0) {
      loadFriendsFromFirebase();
    }
  }, [currentUser, friends.length, loadFriendsFromFirebase]);
  
  // Find the chore to edit
  const chore = chores.find(c => c.id === choreId);
  
  // Initialize form with existing chore data
  useEffect(() => {
    if (chore) {
      setTitle(chore.title);
      setDescription(chore.description || '');
      setCategory(chore.category as ChoreCategoryType);
      setDifficulty(chore.points.toString());
      setAssignedTo(chore.assignedTo || '');
      setDueDate(chore.dueDate ? new Date(chore.dueDate) : undefined);
      setIsRecurring(chore.isRecurring);
      setRecurringPattern(chore.recurringPattern || 'weekly');
      setPhoto(chore.photo || null);
      
      // Handle group chore data
      if (chore.groupId && chore.groupId !== 'default-group') {
        setSelectedGroup(chore.groupId);
        // Parse assignedTo as comma-separated member IDs for group chores
        if (chore.assignedTo && chore.assignedTo.includes(',')) {
          setSelectedGroupMembers(chore.assignedTo.split(','));
        }
      }
    }
  }, [chore]);

  // Group member selection helpers
  const selectedGroupData = groups.find(g => g.id === selectedGroup);
  const groupMemberIds = selectedGroupData?.members || [];
  const groupMembers = friends.filter(friend => groupMemberIds.includes(friend.id));
  
  const handleSelectAllMembers = () => {
    if (selectedGroupMembers.length === groupMemberIds.length) {
      // If all are selected, deselect all
      setSelectedGroupMembers([]);
    } else {
      // Select all members
      setSelectedGroupMembers(groupMemberIds);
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
    if (selectedGroup === '') {
      // Individual chore
      return friends.find(f => f.id === assignedTo)?.name || currentUser?.name || 'You';
    } else if (selectedGroup === 'select') {
      // Group selected but no specific group chosen yet
      return 'Select Group';
    } else {
      // Group chore
      const groupName = selectedGroupData?.name || 'Select Group';
      if (selectedGroupMembers.length === 0) {
        return `${groupName} (No members selected)`;
      } else if (selectedGroupMembers.length === groupMemberIds.length) {
        return `${groupName} (All members)`;
      } else {
        const selectedNames = groupMembers
          .filter(member => selectedGroupMembers.includes(member.id))
          .map(member => member.name)
          .join(', ');
        return `${groupName} (${selectedNames})`;
      }
    }
  };

  // Animation effects removed - using v2 preset animations instead

  type ChoreCategoryType = 'cleaning' | 'kitchen' | 'bathroom' | 'laundry' | 'maintenance' | 'organization' | 'outdoor' | 'shopping' | 'other';
  
  // Category and difficulty data
  const CHORE_CATEGORIES: Array<{
    id: ChoreCategoryType;
    name: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    keywords: string[];
  }> = [
    { id: 'cleaning', name: 'Cleaning', icon: 'sparkles', color: '#3B82F6', keywords: ['clean', 'dust', 'wipe', 'sweep'] },
    { id: 'kitchen', name: 'Kitchen', icon: 'restaurant', color: '#10B981', keywords: ['cook', 'dishes', 'kitchen', 'food'] },
    { id: 'bathroom', name: 'Bathroom', icon: 'water', color: '#8B5CF6', keywords: ['bathroom', 'toilet', 'shower', 'sink'] },
    { id: 'laundry', name: 'Laundry', icon: 'shirt', color: '#F59E0B', keywords: ['laundry', 'wash', 'clothes', 'fold'] },
    { id: 'maintenance', name: 'Maintenance', icon: 'hammer', color: '#EF4444', keywords: ['fix', 'repair', 'maintenance', 'tool'] },
    { id: 'organization', name: 'Organization', icon: 'file-tray-stacked', color: '#06B6D4', keywords: ['organize', 'sort', 'arrange', 'tidy'] },
    { id: 'outdoor', name: 'Outdoor', icon: 'leaf', color: '#84CC16', keywords: ['garden', 'yard', 'outdoor', 'plant'] },
    { id: 'shopping', name: 'Shopping', icon: 'bag', color: '#EC4899', keywords: ['shop', 'buy', 'grocery', 'store'] },
    { id: 'other', name: 'Other', icon: 'list', color: '#6B7280', keywords: ['other', 'misc', 'general'] }
  ];

  const DIFFICULTY_LEVELS = [
    { id: 'easy', name: 'Easy', points: 10, icon: '😊' },
    { id: 'medium', name: 'Medium', points: 15, icon: '😐' },
    { id: 'hard', name: 'Hard', points: 20, icon: '😰' },
    { id: 'expert', name: 'Expert', points: 25, icon: '😱' }
  ];

  const selectedCategory = CHORE_CATEGORIES.find(c => c.id === category);
  const selectedDifficulty = DIFFICULTY_LEVELS.find(d => d.points.toString() === difficulty);

  const handleSave = async () => {
    if (!currentUser?.id || !chore) {
      Alert.alert('Error', 'Unable to save changes. Please try again.');
      return;
    }

    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a task title.');
      return;
    }

    if (!category) {
      Alert.alert('Error', 'Please select a category.');
      return;
    }

    setLoading(true);

    try {
      const updatedChore: Partial<Chore> = {
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        points: parseInt(difficulty) || 15,
        assignedTo: selectedGroup ? selectedGroupMembers.join(',') : (assignedTo || undefined), // Store selected members for group chores
        dueDate: dueDate || undefined,
        isRecurring,
        recurringPattern: isRecurring ? recurringPattern : undefined,
        status: chore.status, // Keep existing status
        photo: photo || undefined,
        groupId: selectedGroup || chore.groupId // Update group ID if changed
      };

      await updateChore(choreId, updatedChore);

      // Update calendar event if due date is set and chore has calendar event ID
      if (dueDate && chore.calendarEventId) {
        try {
          await calendarService.updateChoreEvent(chore.calendarEventId, { ...chore, ...updatedChore });
        } catch (error) {
          console.warn('Failed to update calendar event:', error);
        }
      } else if (dueDate && !chore.calendarEventId) {
        // Create new calendar event if due date is set but no existing event
        try {
          const calendarEventId = await calendarService.createChoreEvent({ ...chore, ...updatedChore });
          if (calendarEventId) {
            await updateChore(choreId, { calendarEventId });
          }
        } catch (error) {
          console.warn('Failed to create calendar event:', error);
        }
      }
      
      Alert.alert(
        'Success!', 
        'Task updated successfully! 🎉',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch {
      Alert.alert('Error', 'Failed to update task. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Discard Changes',
      'Are you sure you want to discard your changes?',
      [
        { text: 'Keep Editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() }
      ]
    );
  };

  // const handleQuickChore = (quickChore: any) => {
  //   setTitle(quickChore.title);
  //   setCategory(quickChore.category);
  //   setDifficulty(quickChore.points.toString());
  // };

  const handlePhotoPicker = async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library to add task photos.');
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
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const hasPermission = await requestCameraPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your camera to take task photos.');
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
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const handlePhotoAction = () => {
    Alert.alert(
      'Add Task Photo',
      'Choose how you want to add a photo:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: handleTakePhoto },
        { text: 'Choose from Library', onPress: handlePhotoPicker }
      ]
    );
  };

  // const QUICK_CHORES = [
  //   { title: 'Clean Kitchen', category: 'kitchen', points: 15, difficulty: 'medium' },
  //   { title: 'Do Laundry', category: 'laundry', points: 20, difficulty: 'hard' },
  //   { title: 'Vacuum Living Room', category: 'cleaning', points: 10, difficulty: 'easy' },
  //   { title: 'Organize Closet', category: 'organization', points: 25, difficulty: 'expert' },
  //   { title: 'Take Out Trash', category: 'cleaning', points: 5, difficulty: 'easy' },
  //   { title: 'Wash Dishes', category: 'kitchen', points: 10, difficulty: 'easy' }
  // ];

  // Auto-detect category based on title
  useEffect(() => {
    if (title && !category) {
      const titleLower = title.toLowerCase();
      for (const cat of CHORE_CATEGORIES) {
        if (cat.keywords.some(keyword => titleLower.includes(keyword))) {
          setCategory(cat.id);
          break;
        }
      }
    }
  }, [title, category]);

  if (!chore) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: isDark ? '#FFFFFF' : '#111827' }}>
          Task not found
        </Text>
      </View>
    );
  }

  return (
    <Modal
      animationType="slide"
      presentationStyle="pageSheet"
      statusBarTranslucent
    >
      <SafeAreaView style={{ 
        flex: 1, 
        backgroundColor: isDark ? '#111827' : '#F9FAFB' 
      }}>
        <View style={{ flex: 1 }}>
          <Animated.View entering={FadeInUp.duration(300)} exiting={FadeOutUp.duration(200)} style={{ flex: 1 }}>
            <KeyboardAvoidingView 
              style={{ flex: 1 }}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
              <LinearGradient
                colors={isDark ? ['#1F2937', '#111827'] : ['#FFFFFF', '#F9FAFB']}
                style={{ flex: 1 }}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
              >
                {/* Unified TopBar */}
                <TopBar
                  variant="screen"
                  title="✏️ Edit Task"
                  showBack={true}
                  showSettings={false}
                  showProfile={false}
                  showNotifications={false}
                  rightIcon="close"
                  onRightPress={handleCancel}
                />
                
                <ScrollView 
                  style={{ flex: 1 }}
                  contentContainerStyle={{ backgroundColor: 'transparent', paddingBottom: 40 }}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  bounces={true}
                >
                  <View style={{ paddingHorizontal: 20 }}>
                    
                    {/* What's this for? - Bold Design System */}
                    <View style={{ marginBottom: 20 }}>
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

                    {/* How much? - Bold Design System */}
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '500',
                        color: colors.textPrimary,
                        marginBottom: 8,
                      }}>
                        How much?
                      </Text>
                      <BoldCard
                        color={colors.surface}
                        style={{
                          padding: 16,
                          flexDirection: 'row',
                          alignItems: 'center',
                          borderWidth: 1,
                          borderColor: colors.border,
                        }}
                      >
                        <Text style={{
                          fontSize: 18,
                          fontWeight: '600',
                          color: colors.textPrimary,
                          marginRight: 8,
                        }}>
                          {selectedDifficulty?.points || 15}
                        </Text>
                        <Text style={{
                          fontSize: 16,
                          color: colors.textSecondary,
                        }}>
                          points
                        </Text>
                      </BoldCard>
                      
                      {/* Quick Points Buttons - Bold Design System */}
                      <View style={{
                        flexDirection: 'row',
                        marginTop: 12,
                        gap: 8,
                      }}>
                        {[10, 15, 20, 25, 30].map((points) => (
                          <BoldCard
                            key={points}
                            onPress={() => setDifficulty(points.toString())}
                            color={(selectedDifficulty?.points || 15) === points ? colors.primary : colors.surface}
                            style={{
                              paddingVertical: 8,
                              paddingHorizontal: 12,
                              borderWidth: 1,
                              borderColor: (selectedDifficulty?.points || 15) === points ? colors.primary : colors.border,
                            }}
                          >
                            <Text style={{
                              fontSize: 14,
                              fontWeight: '600',
                              color: (selectedDifficulty?.points || 15) === points 
                                ? 'white' 
                                : colors.textSecondary,
                            }}>
                              {points}
                            </Text>
                          </BoldCard>
                        ))}
                      </View>
                    </View>

                    {/* Category - Bold Design System */}
                    <View style={{ marginBottom: 20 }}>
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
                          borderWidth: 1,
                          borderColor: colors.border,
                          padding: 16,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Ionicons name={selectedCategory?.icon || 'list'} size={20} color={selectedCategory?.color} />
                          <Text style={{
                            fontSize: 16,
                            color: colors.textPrimary,
                            marginLeft: 12,
                          }}>
                            {selectedCategory?.name}
                          </Text>
                        </View>
                        <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                      </BoldCard>
                    </View>

                    {/* Chore Type Selection */}
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '500',
                        color: isDark ? '#FFFFFF' : '#111827',
                        marginBottom: 8,
                      }}>
                        Chore Type
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <Pressable
                          onPress={() => {
                            setSelectedGroup('');
                            setAssignedTo(currentUser?.id || '');
                          }}
                          style={{
                            flex: 1,
                            backgroundColor: selectedGroup === '' 
                              ? '#3B82F6' 
                              : (isDark ? '#374151' : '#F3F4F6'),
                            borderRadius: 12,
                            paddingVertical: 12,
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: selectedGroup === '' 
                              ? '#3B82F6' 
                              : (isDark ? '#4B5563' : '#E5E7EB'),
                          }}
                        >
                          <Ionicons 
                            name="person" 
                            size={16} 
                            color={selectedGroup === '' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280')} 
                          />
                          <Text style={{
                            fontSize: 12,
                            fontWeight: '600',
                            color: selectedGroup === '' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                            marginTop: 4,
                          }}>
                            Individual
                          </Text>
                        </Pressable>
                        
                        <Pressable
                          onPress={() => {
                            setSelectedGroup('select');
                            setAssignedTo('');
                          }}
                          style={{
                            flex: 1,
                            backgroundColor: selectedGroup !== '' 
                              ? '#3B82F6' 
                              : (isDark ? '#374151' : '#F3F4F6'),
                            borderRadius: 12,
                            paddingVertical: 12,
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: selectedGroup !== '' 
                              ? '#3B82F6' 
                              : (isDark ? '#4B5563' : '#E5E7EB'),
                          }}
                        >
                          <Ionicons 
                            name="people" 
                            size={16} 
                            color={selectedGroup !== '' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280')} 
                          />
                          <Text style={{
                            fontSize: 12,
                            fontWeight: '600',
                            color: selectedGroup !== '' ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                            marginTop: 4,
                          }}>
                            Group
                          </Text>
                        </Pressable>
                      </View>
                    </View>

                    {/* Assign To */}
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '500',
                        color: isDark ? '#FFFFFF' : '#111827',
                        marginBottom: 8,
                      }}>
                        Assign To
                      </Text>
                      <Pressable
                        style={{
                          backgroundColor: isDark ? '#374151' : '#F3F4F6',
                          borderWidth: 1,
                          borderColor: isDark ? '#4B5563' : '#E5E7EB',
                          borderRadius: 12,
                          padding: 16,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                        onPress={() => {
                          if (selectedGroup === '') {
                            setAssigneeModalVisible(true);
                          } else if (selectedGroup === 'select') {
                            setGroupModalVisible(true);
                          } else {
                            setGroupMemberModalVisible(true);
                          }
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Ionicons 
                            name={selectedGroup === '' ? "person" : "people"} 
                            size={20} 
                            color="#3B82F6" 
                          />
                          <Text style={{
                            fontSize: 16,
                            color: isDark ? '#FFFFFF' : '#111827',
                            marginLeft: 12,
                          }}>
                            {getAssignedToDisplayText()}
                          </Text>
                        </View>
                        <Ionicons name="chevron-down" size={18} color={isDark ? '#9CA3AF' : '#888'} />
                      </Pressable>
                    </View>

                    {/* Notes */}
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '500',
                        color: isDark ? '#FFFFFF' : '#111827',
                        marginBottom: 8,
                      }}>
                        Notes (Optional)
                      </Text>
                      <TextInput
                        value={description}
                        onChangeText={setDescription}
                        placeholder="Add any notes..."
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

                    {/* Task Photo - Optional */}
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '500',
                        color: isDark ? '#FFFFFF' : '#111827',
                        marginBottom: 8,
                      }}>
                        Task Photo (Optional)
                      </Text>
                      {photo ? (
                        <View style={{ position: 'relative' }}>
                          <Image
                            source={{ uri: photo }}
                            style={{
                              width: '100%',
                              height: 200,
                              borderRadius: 12,
                              marginBottom: 8,
                            }}
                            resizeMode="cover"
                          />
                          <Pressable
                            onPress={() => setPhoto(null)}
                            style={{
                              position: 'absolute',
                              top: 8,
                              right: 8,
                              backgroundColor: 'rgba(0, 0, 0, 0.7)',
                              borderRadius: 20,
                              width: 32,
                              height: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Ionicons name="close" size={20} color="white" />
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable
                          onPress={handlePhotoAction}
                          style={{
                            backgroundColor: isDark ? '#374151' : '#F3F4F6',
                            borderWidth: 2,
                            borderColor: isDark ? '#4B5563' : '#E5E7EB',
                            borderStyle: 'dashed',
                            borderRadius: 12,
                            padding: 20,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Ionicons name="camera" size={32} color={isDark ? '#9CA3AF' : '#6B7280'} />
                          <Text style={{
                            fontSize: 16,
                            color: isDark ? '#9CA3AF' : '#6B7280',
                            marginTop: 8,
                            textAlign: 'center',
                          }}>
                            Add photo for task reference
                          </Text>
                          <Text style={{
                            fontSize: 12,
                            color: isDark ? '#6B7280' : '#9CA3AF',
                            marginTop: 4,
                            textAlign: 'center',
                          }}>
                            Tap to take photo or choose from library
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                  
                  {/* Save Button - Bold Design System */}
                  <View style={{
                    paddingHorizontal: 20,
                    paddingVertical: 16,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  }}>
                    <BoldActionButton
                      title={loading ? 'Updating...' : 'Update Task'}
                      onPress={handleSave}
                      disabled={loading}
                      color={colors.success}
                      size="medium"
                      icon="save"
                    />
                  </View>
                </ScrollView>
              </LinearGradient>
            </KeyboardAvoidingView>
          </Animated.View>
        </View>
      </SafeAreaView>

      {/* Category Modal - Bold Design System */}
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'flex-end',
          }}
          onPress={() => setCategoryModalVisible(false)}
        >
          <Pressable
            style={{
              backgroundColor: colors.modal,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              maxHeight: '70%',
            }}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '600',
                color: colors.textPrimary,
              }}>
                Select Category
              </Text>
              <BoldActionButton
                title=""
                onPress={() => setCategoryModalVisible(false)}
                icon="close"
                color={colors.surfaceVariant}
                size="small"
              />
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ gap: 12 }}>
                {CHORE_CATEGORIES.map((cat) => (
                  <BoldCard
                    key={cat.id}
                    onPress={() => {
                      setCategory(cat.id);
                      setCategoryModalVisible(false);
                    }}
                    color={colors.surface}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      padding: 16,
                      borderWidth: 1,
                      borderColor: category === cat.id ? cat.color : colors.border,
                    }}
                  >
                    <View style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: cat.color + '20',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <Ionicons name={cat.icon} size={20} color={cat.color} />
                    </View>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '500',
                      color: colors.textPrimary,
                    }}>
                      {cat.name}
                    </Text>
                  </BoldCard>
                ))}
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Assignee Modal for Individual Chores */}
      <Modal visible={assigneeModalVisible} transparent animationType="slide" onRequestClose={() => setAssigneeModalVisible(false)}>
        <Pressable
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onPress={() => setAssigneeModalVisible(false)}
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
              Assign to Individual
            </Text>
            <FlatList
              data={[
                { id: currentUser?.id || '', name: 'You', isCurrentUser: true },
                ...friends.map(friend => ({ ...friend, isCurrentUser: false }))
              ]}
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
                    setAssignedTo(item.id);
                    setAssigneeModalVisible(false);
                  }}
                >
                  <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                                                backgroundColor: item.isCurrentUser ? '#3B82F6' : '#10B981',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Ionicons 
                      name="person"
                      size={16} 
                      color="white" 
                    />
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
            <Pressable onPress={() => setAssigneeModalVisible(false)}>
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

      {/* Group Modal for Group Chores */}
      <Modal visible={groupModalVisible} transparent animationType="slide" onRequestClose={() => setGroupModalVisible(false)}>
        <Pressable
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onPress={() => setGroupModalVisible(false)}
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
              Select Group
            </Text>
            <FlatList
              data={groups}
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
                    setSelectedGroup(item.id);
                    setGroupModalVisible(false);
                    // After selecting group, show member selection modal
                    setTimeout(() => {
                      setGroupMemberModalVisible(true);
                    }, 300);
                  }}
                >
                  <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: '#8B5CF6',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Ionicons name="people" size={16} color="white" />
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
            <Pressable onPress={() => setGroupModalVisible(false)}>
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

      {/* Group Member Selection Modal */}
      <Modal visible={groupMemberModalVisible} transparent animationType="slide" onRequestClose={() => setGroupMemberModalVisible(false)}>
        <Pressable
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onPress={() => setGroupMemberModalVisible(false)}
        >
          <Pressable
            style={{ 
              backgroundColor: isDark ? '#1F2937' : '#FFFFFF', 
              borderTopLeftRadius: 20, 
              borderTopRightRadius: 20, 
              padding: 20,
              maxHeight: 500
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
              Select Group Members
            </Text>
            
            {/* Select All Button */}
            <Pressable
              onPress={handleSelectAllMembers}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingHorizontal: 16,
                backgroundColor: isDark ? '#374151' : '#F3F4F6',
                borderRadius: 8,
                marginBottom: 16,
              }}
            >
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                borderWidth: 2,
                borderColor: selectedGroupMembers.length === groupMemberIds.length ? '#3B82F6' : (isDark ? '#6B7280' : '#D1D5DB'),
                backgroundColor: selectedGroupMembers.length === groupMemberIds.length ? '#3B82F6' : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                {selectedGroupMembers.length === groupMemberIds.length && (
                  <Ionicons name="checkmark" size={12} color="white" />
                )}
              </View>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
              }}>
                Select All ({groupMemberIds.length} members)
              </Text>
            </Pressable>

            <FlatList
              data={groupMembers}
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
                  onPress={() => handleToggleMember(item.id)}
                >
                  <View style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    borderWidth: 2,
                    borderColor: selectedGroupMembers.includes(item.id) ? '#3B82F6' : (isDark ? '#6B7280' : '#D1D5DB'),
                    backgroundColor: selectedGroupMembers.includes(item.id) ? '#3B82F6' : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    {selectedGroupMembers.includes(item.id) && (
                      <Ionicons name="checkmark" size={12} color="white" />
                    )}
                  </View>
                  <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: '#10B981',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Ionicons name="person" size={16} color="white" />
                  </View>
                  <Text style={{
                    fontSize: 16,
                    color: isDark ? '#FFFFFF' : '#111827',
                    flex: 1,
                  }}>
                    {item.name}
                  </Text>
                </Pressable>
              )}
            />
            <Pressable onPress={() => setGroupMemberModalVisible(false)}>
              <Text style={{
                color: '#007AFF',
                textAlign: 'center',
                marginTop: 16,
                fontWeight: '600',
                fontSize: 16,
              }}>
                Done
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </Modal>
  );
}

EditChoreScreen.displayName = 'EditChoreScreen'; 