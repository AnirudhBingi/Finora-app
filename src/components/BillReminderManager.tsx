// Bill Reminder Management Component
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
import TopBar from './TopBar';

interface BillReminderManagerProps {
  userId: string;
  onClose: () => void;
}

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

export default function BillReminderManager({ userId, onClose }: BillReminderManagerProps) {
  const { colors, isDark } = useTheme();
  const [reminders, setReminders] = useState<BillReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingReminder, setEditingReminder] = useState<BillReminder | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('utilities');
  const [frequency, setFrequency] = useState('monthly');
  const [dueDate, setDueDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [merchant, setMerchant] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedReminderDays, setSelectedReminderDays] = useState<number[]>([7, 3, 1]);

  useEffect(() => {
    loadReminders();
  }, [userId]);

  const loadReminders = async () => {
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

  const handleAddReminder = async () => {
    if (!title.trim() || !amount.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      const reminderData = {
        title: title.trim(),
        description: description.trim() || undefined,
        amount: parseFloat(amount),
        currency: 'USD',
        category: category as any,
        dueDate,
        frequency: frequency as any,
        isActive,
        reminderDays: selectedReminderDays,
        merchant: merchant.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      const reminderId = await billReminderService.createReminder(userId, reminderData);
      
      if (reminderId) {
        Alert.alert('Success', 'Bill reminder created successfully!');
        resetForm();
        setShowAddModal(false);
        loadReminders();
      } else {
        Alert.alert('Error', 'Failed to create reminder');
      }
    } catch (error) {
      console.error('Failed to create reminder:', error);
      Alert.alert('Error', 'Failed to create reminder');
    }
  };

  const handleMarkAsPaid = async (reminderId: string) => {
    Alert.alert(
      'Mark as Paid',
      'Mark this bill as paid?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Paid',
          onPress: async () => {
            const success = await billReminderService.markAsPaid(reminderId);
            if (success) {
              Alert.alert('Success', 'Bill marked as paid!');
              loadReminders();
            } else {
              Alert.alert('Error', 'Failed to mark as paid');
            }
          },
        },
      ]
    );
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
            const success = await billReminderService.deleteReminder(reminderId);
            if (success) {
              Alert.alert('Success', 'Reminder deleted successfully!');
              loadReminders();
            } else {
              Alert.alert('Error', 'Failed to delete reminder');
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setAmount('');
    setCategory('utilities');
    setFrequency('monthly');
    setDueDate(new Date());
    setIsActive(true);
    setMerchant('');
    setNotes('');
    setSelectedReminderDays([7, 3, 1]);
  };

  const toggleReminderDay = (days: number) => {
    setSelectedReminderDays(prev => 
      prev.includes(days) 
        ? prev.filter(d => d !== days)
        : [...prev, days].sort((a, b) => b - a)
    );
  };

  const getStatusColor = (reminder: BillReminder) => {
    const now = new Date();
    const dueDate = new Date(reminder.nextDueDate);
    
    if (!reminder.isActive) return '#6B7280';
    if (isBefore(dueDate, now)) return '#EF4444'; // Overdue
    if (isBefore(dueDate, addDays(now, 3))) return '#F59E0B'; // Due soon
    return '#10B981'; // On track
  };

  const getStatusText = (reminder: BillReminder) => {
    const now = new Date();
    const dueDate = new Date(reminder.nextDueDate);
    
    if (!reminder.isActive) return 'Inactive';
    if (isBefore(dueDate, now)) return 'Overdue';
    if (isBefore(dueDate, addDays(now, 3))) return 'Due Soon';
    return 'On Track';
  };

  const getCategoryIcon = (categoryId: string) => {
    const category = BILL_CATEGORIES.find(c => c.id === categoryId);
    return category?.icon || 'ellipsis-horizontal';
  };

  const getCategoryColor = (categoryId: string) => {
    const category = BILL_CATEGORIES.find(c => c.id === categoryId);
    return category?.color || '#6B7280';
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: isDark ? '#111827' : '#F3F4F6' }}>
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
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 60,
          }}>
            <Ionicons name="receipt-outline" size={64} color={isDark ? '#6B7280' : '#9CA3AF'} />
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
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
                borderRadius: 12,
              }}
            >
              <Text style={{ color: 'white', fontWeight: '600' }}>Add Your First Bill</Text>
            </Pressable>
          </View>
        ) : (
          reminders.map((reminder, index) => (
            <Animated.View
              key={reminder.id}
              entering={FadeInUp.delay(index * 100)}
              style={{
                backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                borderRadius: 16,
                padding: 20,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: getStatusColor(reminder),
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              {/* Header */}
              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 12,
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 18,
                    fontWeight: '700',
                    color: isDark ? '#FFFFFF' : '#111827',
                    marginBottom: 4,
                  }}>
                    {reminder.title}
                  </Text>
                  {reminder.merchant && (
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                    }}>
                      {reminder.merchant}
                    </Text>
                  )}
                </View>
                <View style={{
                  backgroundColor: `${getStatusColor(reminder)}20`,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                }}>
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: getStatusColor(reminder),
                  }}>
                    {getStatusText(reminder)}
                  </Text>
                </View>
              </View>

              {/* Amount and Category */}
              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}>
                <Text style={{
                  fontSize: 24,
                  fontWeight: 'bold',
                  color: colors.primary,
                }}>
                  ${reminder.amount.toFixed(2)}
                </Text>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}>
                  <Ionicons
                    name={getCategoryIcon(reminder.category) as any}
                    size={16}
                    color={getCategoryColor(reminder.category)}
                  />
                  <Text style={{
                    fontSize: 14,
                    color: isDark ? '#9CA3AF' : '#6B7280',
                  }}>
                    {BILL_CATEGORIES.find(c => c.id === reminder.category)?.name}
                  </Text>
                </View>
              </View>

              {/* Due Date */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginBottom: 16,
              }}>
                <Ionicons name="calendar" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text style={{
                  fontSize: 14,
                  color: isDark ? '#9CA3AF' : '#6B7280',
                }}>
                  Due: {format(new Date(reminder.nextDueDate), 'MMM dd, yyyy')}
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: isDark ? '#9CA3AF' : '#6B7280',
                  textTransform: 'capitalize',
                }}>
                  ({reminder.frequency.replace('_', ' ')})
                </Text>
              </View>

              {/* Actions */}
              <View style={{
                flexDirection: 'row',
                gap: 12,
              }}>
                <Pressable
                  onPress={() => handleMarkAsPaid(reminder.id)}
                  style={{
                    flex: 1,
                    backgroundColor: '#10B981',
                    paddingVertical: 12,
                    borderRadius: 12,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: '600' }}>Mark Paid</Text>
                </Pressable>
                <Pressable
                  onPress={() => setEditingReminder(reminder)}
                  style={{
                    backgroundColor: isDark ? '#374151' : '#F3F4F6',
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="create-outline" size={16} color={isDark ? '#FFFFFF' : '#111827'} />
                </Pressable>
                <Pressable
                  onPress={() => handleDeleteReminder(reminder.id)}
                  style={{
                    backgroundColor: '#EF4444',
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="trash-outline" size={16} color="white" />
                </Pressable>
              </View>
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
                value={title}
                onChangeText={setTitle}
                placeholder="e.g., Rent Payment"
                placeholderTextColor="#9CA3AF"
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                }}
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
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                keyboardType="decimal-pad"
                placeholderTextColor="#9CA3AF"
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                }}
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
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {BILL_CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategory(cat.id)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: category === cat.id ? cat.color : (isDark ? '#374151' : '#F9FAFB'),
                      borderWidth: 1,
                      borderColor: category === cat.id ? cat.color : '#E5E7EB',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Ionicons
                      name={cat.icon as any}
                      size={16}
                      color={category === cat.id ? 'white' : cat.color}
                    />
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: category === cat.id ? 'white' : (isDark ? '#FFFFFF' : '#111827'),
                    }}>
                      {cat.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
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
                {FREQUENCY_OPTIONS.map((freq) => (
                  <Pressable
                    key={freq.id}
                    onPress={() => setFrequency(freq.id)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: frequency === freq.id ? colors.primary : (isDark ? '#374151' : '#F9FAFB'),
                      borderWidth: 1,
                      borderColor: frequency === freq.id ? colors.primary : '#E5E7EB',
                    }}
                  >
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: frequency === freq.id ? 'white' : (isDark ? '#FFFFFF' : '#111827'),
                    }}>
                      {freq.name}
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
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                }}>
                  {format(dueDate, 'MMM dd, yyyy')}
                </Text>
                <Ionicons name="calendar-outline" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </Pressable>
            </View>

            {/* Reminder Days */}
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
                    onPress={() => toggleReminderDay(option.days)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: selectedReminderDays.includes(option.days) ? colors.primary : (isDark ? '#374151' : '#F9FAFB'),
                      borderWidth: 1,
                      borderColor: selectedReminderDays.includes(option.days) ? colors.primary : '#E5E7EB',
                    }}
                  >
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: selectedReminderDays.includes(option.days) ? 'white' : (isDark ? '#FFFFFF' : '#111827'),
                    }}>
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Merchant */}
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
                value={merchant}
                onChangeText={setMerchant}
                placeholder="e.g., Electric Company"
                placeholderTextColor="#9CA3AF"
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                }}
              />
            </View>

            {/* Notes */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 8,
              }}>
                Notes (Optional)
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Additional notes..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  textAlignVertical: 'top',
                }}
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
                Active Reminder
              </Text>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: '#767577', true: colors.primary }}
                thumbColor={isActive ? '#FFFFFF' : '#f4f3f4'}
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
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontWeight: '600',
              }}>
                {editingReminder ? 'Update Bill' : 'Create Bill Reminder'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>

        {/* Date Picker */}
        {showDatePicker && (
          <DateTimePicker
            value={dueDate}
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
    </View>
  );
}
