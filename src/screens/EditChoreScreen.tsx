import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useChoreStore } from '../state/useChoreStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { Chore } from '../types';
import { createChoreEvent, updateChoreEvent } from '../utils/calendar';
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
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import { choresService } from '../services/facade/choresService';

type ChoreCategoryType = 'cleaning' | 'cooking' | 'shopping' | 'general';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RoutePropType = RouteProp<{ EditChore: { choreId: string } }, 'EditChore'>;

function EditChoreScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RoutePropType>();
  const { currentUser, settings } = useProfileStore();
  const { friends, loadFriendsFromFirebase } = useFriendsStore();
  const { chores, updateChore } = useChoreStore();
  const { groups } = useGroupStore();
  
  // NEW: Use theme context for consistent theming
  const { colors, isDark } = useTheme();
  const safeBottom = insets?.bottom || 0;
  
  // Prevent white screen flash by ensuring theme is ready
  if (!colors || !colors.background) {
    return (
      <Modal
        animationType="slide"
        presentationStyle="pageSheet"
        statusBarTranslucent
        visible={true}
      >
        <View style={{ 
          flex: 1, 
          backgroundColor: '#111827', // Fallback dark color
          justifyContent: 'center', 
          alignItems: 'center' 
        }}>
          <Text style={{ 
            color: '#FFFFFF',
            fontSize: 16,
            fontWeight: '500'
          }}>
            Loading...
          </Text>
        </View>
      </Modal>
    );
  }
  
  // Animation values removed - using v2 preset animations instead
  
  // State management
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ChoreCategoryType>('cleaning');
  const [points, setPoints] = useState(0);
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringPattern, setRecurringPattern] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [choreNotFound, setChoreNotFound] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  
  // Group member selection states
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [groupMemberModalVisible, setGroupMemberModalVisible] = useState(false);
  const [assigneeModalVisible, setAssigneeModalVisible] = useState(false);
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  
  const { choreId } = route.params;
  
  // Ensure friends are loaded from Firebase
  useEffect(() => {
    if (currentUser && friends.length === 0) {
      loadFriendsFromFirebase();
    }
  }, [currentUser, friends.length, loadFriendsFromFirebase]);
  
  // Find the chore to edit
  const chore = chores.find(c => c.id === choreId);
  
  // Set timeout for chore not found
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!chore) {
        setChoreNotFound(true);
      }
    }, 2000); // 2 second timeout
    
    return () => clearTimeout(timer);
  }, [chore]);
  
  // Initialize form with existing chore data
  useEffect(() => {
         if (chore) {
           setTitle(chore.title);
           setCategory(chore.category as ChoreCategoryType);
           setPoints(chore.points || 0);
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

  // ✅ Back navigation warning for unsaved changes
  // Track initial values to detect changes
  const [initialValues, setInitialValues] = useState({
    title: '',
    category: 'cleaning' as ChoreCategoryType,
    points: 0,
    assignedTo: '',
    dueDate: undefined as Date | undefined,
    isRecurring: false,
    recurringPattern: 'weekly' as 'daily' | 'weekly' | 'monthly',
    photo: null as string | null,
    selectedGroup: '',
    selectedGroupMembers: [] as string[],
  });

  useEffect(() => {
    if (chore) {
      setInitialValues({
        title: chore.title,
        category: chore.category as ChoreCategoryType,
        points: chore.points || 0,
        assignedTo: chore.assignedTo || '',
        dueDate: chore.dueDate ? new Date(chore.dueDate) : undefined,
        isRecurring: chore.isRecurring,
        recurringPattern: chore.recurringPattern || 'weekly',
        photo: chore.photo || null,
        selectedGroup: chore.groupId && chore.groupId !== 'default-group' ? chore.groupId : '',
        selectedGroupMembers: chore.assignedTo && chore.assignedTo.includes(',') 
          ? chore.assignedTo.split(',') 
          : [],
      });
    }
  }, [chore]);

  useEffect(() => {
    const hasUnsavedChanges = 
      title !== initialValues.title ||
      category !== initialValues.category ||
      points !== initialValues.points ||
      assignedTo !== initialValues.assignedTo ||
      (dueDate?.getTime() !== initialValues.dueDate?.getTime()) ||
      isRecurring !== initialValues.isRecurring ||
      recurringPattern !== initialValues.recurringPattern ||
      photo !== initialValues.photo ||
      selectedGroup !== initialValues.selectedGroup ||
      JSON.stringify(selectedGroupMembers) !== JSON.stringify(initialValues.selectedGroupMembers);

    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (!hasUnsavedChanges || loading) {
        // No unsaved changes or currently saving - allow navigation
        return;
      }

      // Prevent default behavior of leaving the screen
      e.preventDefault();

      // Show confirmation dialog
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
            onPress: () => navigation.dispatch(e.data.action),
          },
        ]
      );
    });

    return unsubscribe;
  }, [navigation, title, category, points, assignedTo, dueDate, isRecurring, recurringPattern, photo, selectedGroup, selectedGroupMembers, initialValues, loading]);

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

  const DIFFICULTY_LEVELS = [
    { id: 'easy', name: 'Easy', points: 10, icon: '😊' },
    { id: 'medium', name: 'Medium', points: 15, icon: '😐' },
    { id: 'hard', name: 'Hard', points: 20, icon: '😰' },
    { id: 'expert', name: 'Expert', points: 25, icon: '😱' }
  ];

  // ✅ OPTIMIZED: Memoize expensive calculations
  const selectedCategory = useMemo(() => 
    choresService.categories.getById(category), 
    [category]
  );
  

  // ✅ OPTIMIZED: Memoize callback functions
  const handleSave = useCallback(async () => {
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
        category,
        points: points || 15,
        assignedTo: selectedGroup ? selectedGroupMembers.join(',') : (assignedTo || undefined), // Store selected members for group chores
        dueDate: dueDate || undefined,
        isRecurring,
        recurringPattern: isRecurring ? recurringPattern : undefined,
        status: chore.status, // Keep existing status
        groupId: selectedGroup || chore.groupId, // Update group ID if changed
        photo: photo || undefined
      };

      await updateChore(choreId, updatedChore);

      // Update calendar event if due date is set and chore has calendar event ID
      if (dueDate && chore.calendarEventId) {
        try {
          await updateChoreEvent(chore.calendarEventId, { ...chore, ...updatedChore });
        } catch (error) {
          console.warn('Failed to update calendar event:', error);
        }
      } else if (dueDate && !chore.calendarEventId) {
        // Create new calendar event if due date is set but no existing event
        try {
          const calendarEventId = await createChoreEvent({ ...chore, ...updatedChore });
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
    } catch (error) {
      // ✅ FIX: Log the actual error for debugging
      console.error('❌ Failed to update task:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Error', `Failed to update task: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }, [currentUser, chore, title, category, points, dueDate, assignedTo, selectedGroup, choreId, updateChore, navigation]);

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

  const handleAddPhoto = () => {
    Alert.alert(
      'Add Task Photo',
      'Choose how you want to add a photo:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: handleTakePhoto },
        { text: 'Choose from Library', onPress: handlePickPhoto }
      ]
    );
  };

  const handleTakePhoto = async () => {
    try {
      const hasPermission = await requestCameraPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your camera to take task photos.');
        return;
      }

      const imageUri = await safePickImageFromCamera({
        // No forced editing or aspect ratio - use native camera directly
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

  const handlePickPhoto = async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library to add task photos.');
        return;
      }

      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ['images'],
        // No forced editing or aspect ratio - use original photo like social media apps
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

  // const handleQuickChore = (quickChore: any) => {
  //   setTitle(quickChore.title);
  //   setCategory(quickChore.category);
  //   setDifficulty(quickChore.points.toString());
  // };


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
      const detectedCategory = choresService.categories.detect(title);
      if (detectedCategory) {
        setCategory(detectedCategory.id as ChoreCategoryType);
      }
    }
  }, [title, category]);

  if (!chore) {
    return (
      <Modal
        animationType="slide"
        presentationStyle="pageSheet"
        statusBarTranslucent
        visible={true}
      >
        <View style={{ 
          flex: 1, 
          backgroundColor: colors.background,
          justifyContent: 'center', 
          alignItems: 'center' 
        }}>
          {choreNotFound ? (
            <View style={{ alignItems: 'center' }}>
              <Text style={{ 
                color: colors.textPrimary,
                fontSize: 18,
                fontWeight: '600',
                marginBottom: 8
              }}>
                Task not found
              </Text>
              <Text style={{ 
                color: colors.textSecondary,
                fontSize: 14,
                textAlign: 'center',
                marginBottom: 20
              }}>
                The task you're trying to edit may have been deleted or moved.
              </Text>
              <Pressable
                onPress={() => navigation.goBack()}
                style={{
                  backgroundColor: colors.primary,
                  paddingHorizontal: 20,
                  paddingVertical: 12,
                  borderRadius: 8
                }}
              >
                <Text style={{ 
                  color: 'white',
                  fontSize: 16,
                  fontWeight: '600'
                }}>
                  Go Back
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text style={{ 
              color: colors.textPrimary,
              fontSize: 16,
              fontWeight: '500'
            }}>
              Loading task...
            </Text>
          )}
        </View>
      </Modal>
    );
  }

  return (
    <>
      <Modal
        animationType="slide"
        presentationStyle="pageSheet"
        statusBarTranslucent
        style={{ backgroundColor: colors.background }}
      >
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.background 
      }}>
        <SafeAreaView style={{ 
          flex: 1, 
          backgroundColor: colors.background
        }}>
        <View style={{ flex: 1 }}>
          <Animated.View entering={FadeInUp.duration(150)} exiting={FadeOutUp.duration(100)} style={{ flex: 1, backgroundColor: colors.background }}>
            <KeyboardAvoidingView 
              style={{ flex: 1, backgroundColor: colors.background }}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
              <LinearGradient
                colors={[colors.background, colors.surface]}
                style={{ flex: 1 }}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
              >
                {/* Unified TopBar */}
                <TopBar
                  variant="screen"
                  title="✏️ Edit Task"
                  rightIcon="close"
                  onRightPress={handleCancel}
                />
                
                <ScrollView 
                  style={{ flex: 1 }}
                  contentContainerStyle={{ 
                    paddingHorizontal: 16,
                    paddingTop: 24,
                    paddingBottom: Math.max(safeBottom + 160, 200),
                  }}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  bounces={true}
                >
                  <View>
                    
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
                        Points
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
                          {points}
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
                        {[10, 15, 20, 25, 30].map((pointValue) => (
                          <BoldCard
                            key={pointValue}
                            onPress={() => setPoints(pointValue)}
                            color={points === pointValue ? colors.primary : colors.surface}
                            style={{
                              paddingVertical: 8,
                              paddingHorizontal: 12,
                              borderWidth: 1,
                              borderColor: points === pointValue ? colors.primary : colors.border,
                            }}
                          >
                            <Text style={{
                              fontSize: 14,
                              fontWeight: '600',
                              color: points === pointValue 
                                ? 'white' 
                                : colors.textSecondary,
                            }}>
                              {pointValue}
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
                          <Ionicons
                            name={(selectedCategory?.icon || 'list') as keyof typeof Ionicons.glyphMap}
                            size={20}
                            color={selectedCategory?.color}
                          />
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

                    {/* Task Photo - Bold Design System */}
                    <View style={{ marginBottom: 20 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '500',
                        color: colors.textPrimary,
                        marginBottom: 8,
                      }}>
                        Task Photo (Optional)
                      </Text>
                      
                      {photo ? (
                        <View style={{ marginBottom: 12 }}>
                          <Image
                            source={{ uri: photo }}
                            style={{
                              width: '100%',
                              height: 120,
                              borderRadius: 12,
                              backgroundColor: colors.surfaceVariant,
                              marginBottom: 8
                            }}
                            resizeMode="cover"
                          />
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <BoldActionButton
                              title="Change Photo"
                              icon="camera"
                              color={colors.info}
                              onPress={handleAddPhoto}
                              size="small"
                              style={{ flex: 1 }}
                            />
                            <BoldActionButton
                              title="Remove"
                              icon="trash"
                              color={colors.error}
                              onPress={() => setPhoto(null)}
                              size="small"
                              style={{ flex: 1 }}
                            />
                          </View>
                        </View>
                      ) : (
                        <BoldCard
                          onPress={handleAddPhoto}
                          color={colors.surface}
                          style={{
                            borderWidth: 2,
                            borderColor: colors.border,
                            borderStyle: 'dashed',
                            padding: 20,
                            alignItems: 'center',
                            justifyContent: 'center',
                            minHeight: 100
                          }}
                        >
                          <Ionicons name="camera" size={32} color={colors.textSecondary} />
                          <Text style={{
                            fontSize: 14,
                            color: colors.textSecondary,
                            marginTop: 8,
                            textAlign: 'center'
                          }}>
                            Add photo for task reference
                          </Text>
                          <Text style={{
                            fontSize: 12,
                            color: colors.textTertiary,
                            marginTop: 4,
                            textAlign: 'center'
                          }}>
                            Tap to take photo or choose from library
                          </Text>
                        </BoldCard>
                      )}
                    </View>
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
      </View>
    </Modal>

    {/* Additional Modals */}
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
                    {choresService.categories.all().map((cat) => (
                  <BoldCard
                    key={cat.id}
                    onPress={() => {
                      setCategory(cat.id as any);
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
                      <Ionicons
                        name={cat.icon as keyof typeof Ionicons.glyphMap}
                        size={20}
                        color={cat.color}
                      />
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
    </>
  );
}

EditChoreScreen.displayName = 'EditChoreScreen';

export default React.memo(EditChoreScreen); 