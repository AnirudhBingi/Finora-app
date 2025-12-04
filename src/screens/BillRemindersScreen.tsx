import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  Modal,
  TextInput,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { BillReminder, billReminderService } from '../services/billReminderService';
import { format, addDays, isAfter, isBefore } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import Animated, { FadeInUp } from 'react-native-reanimated';
import TopBar from '../components/TopBar';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../state/useAuthStore';
import { RootStackParamList } from '../types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type BillRemindersScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'BillReminders'>;

const BILL_CATEGORIES = [
  { id: 'utilities', name: 'Utilities', icon: 'flash', color: '#F59E0B' },
  { id: 'rent', name: 'Rent', icon: 'home', color: '#3B82F6' },
  { id: 'insurance', name: 'Insurance', icon: 'shield', color: '#10B981' },
  { id: 'subscription', name: 'Subscription', icon: 'card', color: '#8B5CF6' },
  { id: 'loan', name: 'Loan', icon: 'trending-up', color: '#EF4444' },
  { id: 'credit_card', name: 'Credit Card', icon: 'wallet', color: '#F97316' },
  { id: 'other', name: 'Other', icon: 'ellipsis-horizontal', color: '#6B7280' },
];

const FREQUENCY_OPTIONS = [
  { id: 'weekly', name: 'Weekly', icon: 'calendar' },
  { id: 'monthly', name: 'Monthly', icon: 'calendar' },
  { id: 'quarterly', name: 'Quarterly', icon: 'calendar' },
  { id: 'yearly', name: 'Yearly', icon: 'calendar' },
  { id: 'one_time', name: 'One Time', icon: 'time' },
];

const REMINDER_DAYS_OPTIONS = [
  { days: 7, label: '1 Week' },
  { days: 3, label: '3 Days' },
  { days: 1, label: '1 Day' },
];

export default function BillRemindersScreen() {
  const navigation = useNavigation<BillRemindersScreenNavigationProp>();
  const { currentUser } = useAuthStore();
  const { colors, isDark } = useTheme();
  
  const userId = currentUser?.id;
  const [reminders, setReminders] = useState<BillReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingReminder, setEditingReminder] = useState<BillReminder | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    category: 'utilities' as const,
    frequency: 'monthly' as const,
    dueDate: new Date(),
    reminderDays: [3],
    merchant: '',
    description: '',
    isActive: true,
  });

  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    if (userId) {
      loadReminders();
    }
  }, [userId]);

  const loadReminders = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const userReminders = await billReminderService.getUserReminders(userId);
      setReminders(userReminders);
    } catch (error) {
      console.error('Failed to load reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      amount: '',
      category: 'utilities',
      frequency: 'monthly',
      dueDate: new Date(),
      reminderDays: [3],
      merchant: '',
      description: '',
      isActive: true,
    });
  };

  const handleAddReminder = async () => {
    if (!userId || !formData.title || !formData.amount) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      const reminderData = {
        title: formData.title,
        amount: parseFloat(formData.amount),
        currency: 'USD',
        category: formData.category,
        frequency: formData.frequency,
        dueDate: formData.dueDate,
        reminderDays: formData.reminderDays,
        merchant: formData.merchant || undefined,
        description: formData.description || undefined,
        isActive: formData.isActive,
      };

      if (editingReminder) {
        await billReminderService.updateReminder(editingReminder.id, reminderData);
      } else {
        await billReminderService.createReminder(userId, reminderData);
      }

      setShowAddModal(false);
      setEditingReminder(null);
      resetForm();
      loadReminders();
    } catch (error) {
      console.error('Failed to save reminder:', error);
      Alert.alert('Error', 'Failed to save reminder');
    }
  };

  const handleDeleteReminder = async (reminderId: string) => {
    Alert.alert(
      'Delete Reminder',
      'Are you sure you want to delete this reminder?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await billReminderService.deleteReminder(reminderId);
              loadReminders();
            } catch (error) {
              console.error('Failed to delete reminder:', error);
              Alert.alert('Error', 'Failed to delete reminder');
            }
          },
        },
      ]
    );
  };

  const handleEditReminder = (reminder: BillReminder) => {
    setEditingReminder(reminder);
    setFormData({
      title: reminder.title,
      amount: reminder.amount.toString(),
      category: reminder.category,
      frequency: reminder.frequency,
      dueDate: reminder.dueDate,
      reminderDays: reminder.reminderDays,
      merchant: reminder.merchant || '',
      description: reminder.description || '',
      isActive: reminder.isActive,
    });
    setShowAddModal(true);
  };

  const isOverdue = (dueDate: Date) => {
    return isBefore(dueDate, new Date()) && !isAfter(dueDate, addDays(new Date(), 1));
  };

  const isDueSoon = (dueDate: Date) => {
    return isAfter(dueDate, new Date()) && isBefore(dueDate, addDays(new Date(), 3));
  };

  if (loading) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: isDark ? '#111827' : '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <TopBar
          variant="screen"
          title="Bill Reminders"
          showBack={true}
          showSettings={true}
        />
        <Text style={{ color: isDark ? '#FFFFFF' : '#111827', fontSize: 16 }}>Loading reminders...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? '#111827' : '#F3F4F6' }}>
      {/* Consistent TopBar */}
      <TopBar
        variant="screen"
        title="Bill Reminders"
        showBack={true}
        showSettings={true}
        rightIcon="add"
        onRightPress={() => setShowAddModal(true)}
      />

      {/* Reminders List */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
        {reminders.length === 0 ? (
          <View style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingTop: 100,
          }}>
            <Ionicons 
              name="receipt-outline" 
              size={80} 
              color={isDark ? '#6B7280' : '#9CA3AF'} 
            />
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: isDark ? '#FFFFFF' : '#111827',
              marginTop: 16,
              marginBottom: 8,
            }}>
              No Bill Reminders
            </Text>
            <Text style={{
              fontSize: 14,
              color: isDark ? '#9CA3AF' : '#6B7280',
              textAlign: 'center',
              marginBottom: 24,
            }}>
              Add your recurring bills to never miss a payment
            </Text>
            <Pressable
              onPress={() => setShowAddModal(true)}
              style={{
                backgroundColor: colors.primary,
                paddingHorizontal: 24,
                paddingVertical: 12,
                borderRadius: 24,
              }}
            >
              <Text style={{ color: 'white', fontWeight: '600', fontSize: 16 }}>
                Add Your First Bill
              </Text>
            </Pressable>
          </View>
        ) : (
          reminders.map((reminder, index) => (
            <Animated.View
              key={reminder.id}
              entering={FadeInUp.delay(index * 100)}
              style={{
                backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                borderRadius: 12,
                padding: 16,
                marginBottom: 12,
                borderLeftWidth: 4,
                borderLeftColor: isOverdue(reminder.dueDate) 
                  ? '#EF4444' 
                  : isDueSoon(reminder.dueDate) 
                    ? '#F59E0B' 
                    : colors.primary,
              }}
            >
              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 8,
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: 'bold',
                    color: isDark ? '#FFFFFF' : '#111827',
                    marginBottom: 4,
                  }}>
                    {reminder.title}
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: isDark ? '#9CA3AF' : '#6B7280',
                  }}>
                    {reminder.merchant && `${reminder.merchant} • `}
                    {reminder.frequency} • Due {format(reminder.dueDate, 'MMM d, yyyy')}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: 'bold',
                    color: isDark ? '#FFFFFF' : '#111827',
                  }}>
                    ${reminder.amount.toFixed(2)}
                  </Text>
                  <Pressable
                    onPress={() => handleEditReminder(reminder)}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="pencil" size={16} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleDeleteReminder(reminder.id)}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="trash" size={16} color="#EF4444" />
                  </Pressable>
                </View>
              </View>
              
              {isOverdue(reminder.dueDate) && (
                <Text style={{
                  fontSize: 12,
                  color: '#EF4444',
                  fontWeight: '600',
                }}>
                  OVERDUE
                </Text>
              )}
              {isDueSoon(reminder.dueDate) && !isOverdue(reminder.dueDate) && (
                <Text style={{
                  fontSize: 12,
                  color: '#F59E0B',
                  fontWeight: '600',
                }}>
                  DUE SOON
                </Text>
              )}
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal
        visible={showAddModal || !!editingReminder}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={{ flex: 1, backgroundColor: isDark ? '#111827' : '#F3F4F6' }}>
          {/* Consistent TopBar for Modal */}
          <TopBar
            variant="modal"
            title={editingReminder ? 'Edit Bill' : 'Add Bill Reminder'}
            leftIcon="close"
            onLeftPress={() => {
              setShowAddModal(false);
              setEditingReminder(null);
              resetForm();
            }}
          />

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
            {/* Title */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 8,
              }}>
                Bill Title *
              </Text>
              <TextInput
                style={{
                  backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  borderWidth: 1,
                  borderColor: isDark ? '#374151' : '#E5E7EB',
                }}
                placeholder="e.g., Electric Bill"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
              />
            </View>

            {/* Amount */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 8,
              }}>
                Amount *
              </Text>
              <TextInput
                style={{
                  backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  borderWidth: 1,
                  borderColor: isDark ? '#374151' : '#E5E7EB',
                }}
                placeholder="0.00"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                value={formData.amount}
                onChangeText={(text) => setFormData({ ...formData, amount: text })}
                keyboardType="numeric"
              />
            </View>

            {/* Category */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 8,
              }}>
                Category
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {BILL_CATEGORIES.map((category) => (
                    <Pressable
                      key={category.id}
                      onPress={() => setFormData({ ...formData, category: category.id as any })}
                      style={{
                        backgroundColor: formData.category === category.id ? category.color : (isDark ? '#1F2937' : '#FFFFFF'),
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: 20,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        borderWidth: 1,
                        borderColor: isDark ? '#374151' : '#E5E7EB',
                      }}
                    >
                      <Ionicons 
                        name={category.icon as any} 
                        size={16} 
                        color={formData.category === category.id ? 'white' : (isDark ? '#9CA3AF' : '#6B7280')} 
                      />
                      <Text style={{
                        color: formData.category === category.id ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                        fontWeight: '600',
                      }}>
                        {category.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Frequency */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 8,
              }}>
                Frequency
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {FREQUENCY_OPTIONS.map((option) => (
                  <Pressable
                    key={option.id}
                    onPress={() => setFormData({ ...formData, frequency: option.id as any })}
                    style={{
                      backgroundColor: formData.frequency === option.id ? colors.primary : (isDark ? '#1F2937' : '#FFFFFF'),
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: isDark ? '#374151' : '#E5E7EB',
                    }}
                  >
                    <Text style={{
                      color: formData.frequency === option.id ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                      fontWeight: '600',
                    }}>
                      {option.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Due Date */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 8,
              }}>
                Due Date
              </Text>
              <Pressable
                onPress={() => setShowDatePicker(true)}
                style={{
                  backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                  borderRadius: 8,
                  padding: 12,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: isDark ? '#374151' : '#E5E7EB',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                }}>
                  {format(formData.dueDate, 'MMM d, yyyy')}
                </Text>
                <Ionicons name="calendar-outline" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </Pressable>
              
              {showDatePicker && (
                <DateTimePicker
                  value={formData.dueDate}
                  mode="date"
                  display="default"
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (selectedDate) {
                      setFormData({ ...formData, dueDate: selectedDate });
                    }
                  }}
                />
              )}
            </View>

            {/* Remind Me */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 8,
              }}>
                Remind Me
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {REMINDER_DAYS_OPTIONS.map((option) => (
                  <Pressable
                    key={option.days}
                    onPress={() => {
                      const newReminderDays = formData.reminderDays.includes(option.days)
                        ? formData.reminderDays.filter(d => d !== option.days)
                        : [...formData.reminderDays, option.days];
                      setFormData({ ...formData, reminderDays: newReminderDays });
                    }}
                    style={{
                      backgroundColor: formData.reminderDays.includes(option.days) ? colors.primary : (isDark ? '#1F2937' : '#FFFFFF'),
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: isDark ? '#374151' : '#E5E7EB',
                    }}
                  >
                    <Text style={{
                      color: formData.reminderDays.includes(option.days) ? 'white' : (isDark ? '#9CA3AF' : '#6B7280'),
                      fontWeight: '600',
                    }}>
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Merchant (Optional) */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 8,
              }}>
                Merchant (Optional)
              </Text>
              <TextInput
                style={{
                  backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  borderWidth: 1,
                  borderColor: isDark ? '#374151' : '#E5E7EB',
                }}
                placeholder="e.g., Electric Company"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                value={formData.merchant}
                onChangeText={(text) => setFormData({ ...formData, merchant: text })}
              />
            </View>

            {/* Active Toggle */}
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 32,
            }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
              }}>
                Active
              </Text>
              <Switch
                value={formData.isActive}
                onValueChange={(value) => setFormData({ ...formData, isActive: value })}
                trackColor={{ false: '#6B7280', true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Save Button */}
            <Pressable
              onPress={handleAddReminder}
              style={{
                backgroundColor: colors.primary,
                paddingVertical: 16,
                borderRadius: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                {editingReminder ? 'Update Reminder' : 'Save Reminder'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
