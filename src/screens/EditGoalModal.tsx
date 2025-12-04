import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useProfileStore } from '../state/stores/useProfileStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { FinancialGoal } from '../types';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface EditGoalModalProps {
  visible: boolean;
  onClose: () => void;
  goalId: string;
  selectedMode?: 'local' | 'home';
}

type CategoryType = 'emergency' | 'vacation' | 'investment' | 'education' | 'home' | 'car' | 'other';

const CATEGORY_KEYWORDS: Array<{
  value: CategoryType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { value: 'emergency', label: 'Emergency Fund', icon: 'warning' },
  { value: 'vacation', label: 'Vacation', icon: 'airplane' },
  { value: 'investment', label: 'Investment', icon: 'trending-up' },
  { value: 'education', label: 'Education', icon: 'school' },
  { value: 'home', label: 'Home', icon: 'home' },
  { value: 'car', label: 'Car', icon: 'car' },
  { value: 'other', label: 'Other', icon: 'ellipsis-horizontal' },
];

type PriorityType = 'low' | 'medium' | 'high';

const PRIORITIES: Array<{
  value: PriorityType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { value: 'low', label: 'Low Priority', icon: 'ellipse' },
  { value: 'medium', label: 'Medium Priority', icon: 'ellipse' },
  { value: 'high', label: 'High Priority', icon: 'ellipse' },
];

const EditGoalModal: React.FC<EditGoalModalProps> = ({ 
  visible, 
  onClose, 
  goalId,
  selectedMode = 'local'
}) => {
  const { currentUser, settings } = useProfileStore();
  const { financialGoals, updateGoal, deleteGoal } = usePersonalFinanceStore();
  const insets = useSafeAreaInsets();
  
  const goal = financialGoals.find(g => g.id === goalId);
  const isDark = settings.theme === 'dark';

  const normalizeGoalCategory = (raw?: string | null): CategoryType => {
    const value = raw ?? undefined;
    const allowed = CATEGORY_KEYWORDS.map((c) => c.value);
    return allowed.includes(value as CategoryType) ? (value as CategoryType) : 'emergency';
  };
  
  const [title, setTitle] = useState(goal?.title || '');
  const [description, setDescription] = useState(goal?.description || '');
  const [targetAmount, setTargetAmount] = useState(goal?.targetAmount?.toString() || '');
  const [currentAmount, setCurrentAmount] = useState((goal?.currentAmount?.toString() || '0') as string);
  const [category, setCategory] = useState<CategoryType>(normalizeGoalCategory(goal?.category));
  const [priority, setPriority] = useState<PriorityType>(goal?.priority || 'medium');
  const [targetDate, setTargetDate] = useState(goal ? new Date(goal.targetDate) : new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [priorityModalVisible, setPriorityModalVisible] = useState(false);

  useEffect(() => {
    if (goal) {
      setTitle(goal.title);
      setDescription(goal.description || '');
      setTargetAmount(goal.targetAmount?.toString() || '');
      setCurrentAmount(goal.currentAmount?.toString() || '0');
      setCategory(normalizeGoalCategory(goal.category));
      setPriority(goal.priority);
      setTargetDate(new Date(goal.targetDate));
    }
  }, [goal]);

  // ✅ Track initial values to detect changes
  const [initialValues, setInitialValues] = useState({
    title: goal?.title || '',
    description: goal?.description || '',
    targetAmount: goal?.targetAmount?.toString() || '',
    currentAmount: goal?.currentAmount?.toString() || '0',
    category: normalizeGoalCategory(goal?.category),
    priority: goal?.priority || 'medium',
    targetDate: goal ? new Date(goal.targetDate) : new Date(),
  });

  useEffect(() => {
    if (goal) {
      setInitialValues({
        title: goal.title,
        description: goal.description || '',
        targetAmount: goal.targetAmount?.toString() || '',
        currentAmount: goal.currentAmount?.toString() || '0',
        category: normalizeGoalCategory(goal.category),
        priority: goal.priority,
        targetDate: new Date(goal.targetDate),
      });
    }
  }, [goal]);

  // ✅ Handle close with unsaved changes warning
  const handleClose = () => {
    const hasUnsavedChanges = 
      title !== initialValues.title ||
      description !== initialValues.description ||
      targetAmount !== initialValues.targetAmount ||
      currentAmount !== initialValues.currentAmount ||
      category !== initialValues.category ||
      priority !== initialValues.priority ||
      targetDate.getTime() !== initialValues.targetDate.getTime();

    if (hasUnsavedChanges && !loading) {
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
            onPress: () => onClose(),
          },
        ]
      );
    } else {
      onClose();
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a goal title');
      return;
    }

    if (!targetAmount.trim()) {
      Alert.alert('Error', 'Please enter a target amount');
      return;
    }

    const targetAmountNum = parseFloat(targetAmount);
    const currentAmountNum = parseFloat(currentAmount) || 0;

    if (isNaN(targetAmountNum) || targetAmountNum <= 0) {
      Alert.alert('Error', 'Please enter a valid target amount');
      return;
    }

    if (currentAmountNum < 0) {
      Alert.alert('Error', 'Current amount cannot be negative');
      return;
    }

    setLoading(true);

    try {
      const updatedGoal: Partial<FinancialGoal> = {
        title: title.trim(),
        description: description.trim(),
        targetAmount: targetAmountNum,
        currentAmount: currentAmountNum,
        category,
        priority: priority as 'low' | 'medium' | 'high',
        targetDate,
        isCompleted: currentAmountNum >= targetAmountNum,
      };

      await updateGoal(goalId, updatedGoal);
      
      Alert.alert(
        'Success!', 
        'Goal updated successfully',
        [{ text: 'OK', onPress: () => onClose() }]
      );
      
    } catch (error) {
      Alert.alert('Error', 'Failed to update goal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Goal',
      `Are you sure you want to delete "${goal?.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteGoal(goalId);
              Alert.alert('Success!', 'Goal deleted successfully', [
                { text: 'OK', onPress: () => onClose() }
              ]);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete goal. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleCancel = () => {
    onClose();
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setTargetDate(selectedDate);
    }
  };

  if (!goal) {
    return null;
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
            <TopBar
              variant="modal"
              title="Edit Goal"
              onBackPress={handleClose}
              rightIcon="checkmark"
              onRightPress={!loading && title.trim() && targetAmount.trim() ? handleSave : undefined}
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
                paddingHorizontal: 24,
              }}
              showsVerticalScrollIndicator={false}
              bounces={true}
              alwaysBounceVertical={true}
            >
              {/* Goal Title */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Goal Title *</Text>
                <TextInput
                  style={{
                    backgroundColor: isDark ? '#374151' : '#FFFFFF',
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 16,
                    fontSize: 16,
                    color: isDark ? '#FFFFFF' : '#111827',
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                  }}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g., Emergency Fund"
                  placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                />
              </View>

              {/* Target Amount */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Target Amount *</Text>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: isDark ? '#374151' : '#FFFFFF',
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  paddingVertical: 16,
                  borderWidth: 1,
                  borderColor: isDark ? '#4B5563' : '#E5E7EB',
                }}>
                  <Text style={{
                    fontSize: 24,
                    fontWeight: '600',
                    color: isDark ? '#FFFFFF' : '#111827',
                    marginRight: 8,
                  }}>
                    $
                  </Text>
                  <TextInput
                    style={{
                      flex: 1,
                      fontSize: 24,
                      fontWeight: '600',
                      color: isDark ? '#FFFFFF' : '#111827',
                    }}
                    value={targetAmount}
                    onChangeText={setTargetAmount}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                  />
                </View>
              </View>

              {/* Current Amount */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Current Amount</Text>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: isDark ? '#374151' : '#FFFFFF',
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  paddingVertical: 16,
                  borderWidth: 1,
                  borderColor: isDark ? '#4B5563' : '#E5E7EB',
                }}>
                  <Text style={{
                    fontSize: 24,
                    fontWeight: '600',
                    color: isDark ? '#FFFFFF' : '#111827',
                    marginRight: 8,
                  }}>
                    $
                  </Text>
                  <TextInput
                    style={{
                      flex: 1,
                      fontSize: 24,
                      fontWeight: '600',
                      color: isDark ? '#FFFFFF' : '#111827',
                    }}
                    value={currentAmount}
                    onChangeText={setCurrentAmount}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                  />
                </View>
              </View>

              {/* Category Selector */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Category</Text>
                <Pressable
                  onPress={() => setCategoryModalVisible(true)}
                  style={{
                    backgroundColor: isDark ? '#374151' : '#FFFFFF',
                    borderRadius: 16,
                    padding: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons 
                      name={CATEGORY_KEYWORDS.find(c => c.value === category)?.icon || 'warning'} 
                      size={20} 
                      color={isDark ? '#FFFFFF' : '#111827'} 
                    />
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '500',
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginLeft: 12,
                    }}>
                      {CATEGORY_KEYWORDS.find(c => c.value === category)?.label || 'Select Category'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                </Pressable>
                
                <Modal
                  visible={categoryModalVisible}
                  transparent
                  animationType="slide"
                  onRequestClose={() => setCategoryModalVisible(false)}
                >
                  <Pressable 
                    style={{
                      flex: 1,
                      justifyContent: 'flex-end',
                      backgroundColor: 'rgba(0,0,0,0.5)',
                    }}
                    onPress={() => setCategoryModalVisible(false)}
                  >
                    <Pressable 
                      style={{
                        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                        borderTopLeftRadius: 20,
                        borderTopRightRadius: 20,
                        padding: 20,
                        maxHeight: 400,
                      }}
                      onPress={(e) => e.stopPropagation()}
                    >
                      <Text style={{
                        fontSize: 18,
                        fontWeight: '600',
                        marginBottom: 16,
                        color: isDark ? '#FFFFFF' : '#111827',
                      }}>
                        Select Category
                      </Text>
                      <FlatList
                        data={CATEGORY_KEYWORDS}
                        keyExtractor={item => item.value}
                        renderItem={({ item }) => (
                          <Pressable
                            onPress={() => {
                              setCategory(item.value);
                              setCategoryModalVisible(false);
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              paddingVertical: 14,
                              paddingHorizontal: 4,
                              borderBottomWidth: 1,
                              borderBottomColor: isDark ? '#374151' : '#F3F4F6',
                            }}
                          >
                            <Ionicons name={item.icon} size={20} color={isDark ? '#FFFFFF' : '#111827'} />
                            <Text style={{
                              flex: 1,
                              fontSize: 16,
                              fontWeight: '500',
                              color: isDark ? '#FFFFFF' : '#111827',
                              marginLeft: 12,
                            }}>
                              {item.label}
                            </Text>
                          </Pressable>
                        )}
                      />
                      <Pressable
                        onPress={() => setCategoryModalVisible(false)}
                        style={{
                          marginTop: 16,
                          padding: 12,
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '500',
                          color: isDark ? '#9CA3AF' : '#6B7280',
                        }}>
                          Cancel
                        </Text>
                      </Pressable>
                    </Pressable>
                  </Pressable>
                </Modal>
              </View>

              {/* Priority Selector */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Priority</Text>
                <Pressable
                  onPress={() => setPriorityModalVisible(true)}
                  style={{
                    backgroundColor: isDark ? '#374151' : '#FFFFFF',
                    borderRadius: 16,
                    padding: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="ellipse" size={18} color={priority === 'low' ? '#10B981' : priority === 'medium' ? '#F59E0B' : '#EF4444'} style={{ marginRight: 12 }} />
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '500',
                      color: isDark ? '#FFFFFF' : '#111827',
                    }}>
                      {PRIORITIES.find(p => p.value === priority)?.label || 'Select Priority'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                </Pressable>
                
                <Modal
                  visible={priorityModalVisible}
                  transparent
                  animationType="slide"
                  onRequestClose={() => setPriorityModalVisible(false)}
                >
                  <Pressable 
                    style={{
                      flex: 1,
                      justifyContent: 'flex-end',
                      backgroundColor: 'rgba(0,0,0,0.5)',
                    }}
                    onPress={() => setPriorityModalVisible(false)}
                  >
                    <Pressable 
                      style={{
                        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                        borderTopLeftRadius: 20,
                        borderTopRightRadius: 20,
                        padding: 20,
                        maxHeight: 400,
                      }}
                      onPress={(e) => e.stopPropagation()}
                    >
                      <Text style={{
                        fontSize: 18,
                        fontWeight: '600',
                        marginBottom: 16,
                        color: isDark ? '#FFFFFF' : '#111827',
                      }}>
                        Select Priority
                      </Text>
                      <FlatList
                        data={PRIORITIES}
                        keyExtractor={item => item.value}
                        renderItem={({ item }) => (
                          <Pressable
                            onPress={() => {
                              setPriority(item.value as 'low' | 'medium' | 'high');
                              setPriorityModalVisible(false);
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              paddingVertical: 14,
                              paddingHorizontal: 4,
                              borderBottomWidth: 1,
                              borderBottomColor: isDark ? '#374151' : '#F3F4F6',
                            }}
                          >
                            <Ionicons name="ellipse" size={18} color={item.value === 'low' ? '#10B981' : item.value === 'medium' ? '#F59E0B' : '#EF4444'} style={{ marginRight: 12 }} />
                            <Text style={{
                              flex: 1,
                              fontSize: 16,
                              fontWeight: '500',
                              color: isDark ? '#FFFFFF' : '#111827',
                            }}>
                              {item.label}
                            </Text>
                          </Pressable>
                        )}
                      />
                      <Pressable
                        onPress={() => setPriorityModalVisible(false)}
                        style={{
                          marginTop: 16,
                          padding: 12,
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '500',
                          color: isDark ? '#9CA3AF' : '#6B7280',
                        }}>
                          Cancel
                        </Text>
                      </Pressable>
                    </Pressable>
                  </Pressable>
                </Modal>
              </View>

              {/* Target Date */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Target Date</Text>
                <Pressable
                  onPress={() => setShowDatePicker(true)}
                  style={{
                    backgroundColor: isDark ? '#374151' : '#FFFFFF',
                    borderRadius: 16,
                    padding: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 20, marginRight: 12 }}>📅</Text>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '500',
                      color: isDark ? '#FFFFFF' : '#111827',
                    }}>
                      {targetDate.toLocaleDateString()}
                    </Text>
                  </View>
                  <Ionicons name="calendar" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                </Pressable>
                
                {showDatePicker && (
                  <DateTimePicker
                    value={targetDate}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                    minimumDate={new Date()}
                  />
                )}
              </View>

              {/* Description */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Description (Optional)</Text>
                <TextInput
                  style={{
                    backgroundColor: isDark ? '#374151' : '#FFFFFF',
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 16,
                    fontSize: 16,
                    color: isDark ? '#FFFFFF' : '#111827',
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                    height: 80,
                    textAlignVertical: 'top',
                  }}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add notes about this goal..."
                  placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Goal Preview */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Goal Preview</Text>
                <View style={{
                  backgroundColor: isDark ? '#374151' : '#FFFFFF',
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: isDark ? '#4B5563' : '#E5E7EB',
                }}>
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? '#4B5563' : '#F3F4F6',
                  }}>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                      fontWeight: '500',
                    }}>Title:</Text>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#FFFFFF' : '#111827',
                      fontWeight: '600',
                    }}>{title || 'Not set'}</Text>
                  </View>
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? '#4B5563' : '#F3F4F6',
                  }}>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                      fontWeight: '500',
                    }}>Target Amount:</Text>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#FFFFFF' : '#111827',
                      fontWeight: '600',
                    }}>
                      {targetAmount ? `$${parseFloat(targetAmount).toFixed(2)}` : '$0.00'}
                    </Text>
                  </View>
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? '#4B5563' : '#F3F4F6',
                  }}>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                      fontWeight: '500',
                    }}>Current Amount:</Text>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#FFFFFF' : '#111827',
                      fontWeight: '600',
                    }}>
                      {currentAmount ? `$${parseFloat(currentAmount).toFixed(2)}` : '$0.00'}
                    </Text>
                  </View>
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? '#4B5563' : '#F3F4F6',
                  }}>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                      fontWeight: '500',
                    }}>Category:</Text>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#FFFFFF' : '#111827',
                      fontWeight: '600',
                    }}>
                      {CATEGORY_KEYWORDS.find(c => c.value === category)?.label || 'General'}
                    </Text>
                  </View>
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                  }}>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                      fontWeight: '500',
                    }}>Target Date:</Text>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#FFFFFF' : '#111827',
                      fontWeight: '600',
                    }}>
                      {targetDate.toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Footer Buttons */}
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 16, marginBottom: 8 }}>
                <View style={{ flex: 1 }}>
                  <Pressable
                    onPress={handleCancel}
                    style={{
                      backgroundColor: isDark ? '#374151' : '#E5E7EB',
                      paddingVertical: 14,
                      borderRadius: 12,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: isDark ? '#FFFFFF' : '#111827' }}>Cancel</Text>
                  </Pressable>
                </View>
                <View style={{ flex: 1 }}>
                  <Pressable
                    onPress={handleSave}
                    disabled={loading || !title.trim() || !targetAmount.trim()}
                    style={{
                      backgroundColor: (loading || !title.trim() || !targetAmount.trim()) ? (isDark ? '#374151' : '#E5E7EB') : '#3B82F6',
                      opacity: (loading || !title.trim() || !targetAmount.trim()) ? 0.6 : 1,
                      paddingVertical: 14,
                      borderRadius: 12,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: (loading || !title.trim() || !targetAmount.trim()) ? (isDark ? '#9CA3AF' : '#6B7280') : '#FFFFFF' }}>{loading ? 'Saving...' : 'Save'}</Text>
                  </Pressable>
                </View>
              </View>
              <Pressable onPress={handleDelete} style={{ alignSelf: 'center', paddingVertical: 8 }}>
                <Text style={{ color: '#EF4444', fontSize: 13, fontWeight: '600' }}>Delete Goal</Text>
              </Pressable>
            </ScrollView>
          </LinearGradient>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export default EditGoalModal; 