import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  Modal,
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  UIManager,
  TextInput,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { differenceInCalendarDays, format } from 'date-fns';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { loadReminderService } from '../utils/lazyServices';
import type { Reminder, ReminderMode, ReminderType } from '../utils/reminderService';
import FinanceWizardModal, { FinanceWizardConfig } from '../screens/FinanceWizardModal';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { PersonalExpense } from '../types';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import AdvancedFiltersModal from './search/AdvancedFiltersModal';
import { SearchFilters } from '../utils/searchAndFilter';

type FilterKey = 'all' | 'upcoming' | 'overdue' | 'completed' | ReminderType;

interface ReminderManagerProps {
  visible: boolean;
  userId: string;
  mode: ReminderMode;
  currencyCode: string;
  currencySymbol: string;
  onClose: () => void;
}

const typeToExpenseCategory: Record<ReminderType, PersonalExpense['category']> = {
  bill: 'utilities',
  emi: 'other',
  loan: 'other',
  subscription: 'subscriptions',
  insurance: 'healthcare',
  savings: 'other',
  other: 'other',
};

const FILTER_TABS: Array<{ id: FilterKey; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'completed', label: 'Completed' },
  { id: 'bill', label: 'Bills' },
  { id: 'emi', label: 'EMI' },
  { id: 'loan', label: 'Loans' },
  { id: 'subscription', label: 'Subscriptions' },
  { id: 'insurance', label: 'Insurance' },
  { id: 'savings', label: 'Savings' },
  { id: 'other', label: 'Other' },
];

type ReminderServiceInstance = Awaited<ReturnType<typeof loadReminderService>>;

type ReminderManagerNavigationProp = NativeStackNavigationProp<RootStackParamList>;

const ReminderManager: React.FC<ReminderManagerProps> = ({
  visible,
  userId,
  mode,
  currencyCode,
  currencySymbol,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<ReminderManagerNavigationProp>();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [financeWizardVisible, setFinanceWizardVisible] = useState(false);
  const [financeWizardConfig, setFinanceWizardConfig] = useState<FinanceWizardConfig | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<SearchFilters>({});
  const reminderServiceRef = useRef<ReminderServiceInstance | null>(null);

  const getReminderService = useCallback(async () => {
    if (!reminderServiceRef.current) {
      reminderServiceRef.current = await loadReminderService();
    }
    return reminderServiceRef.current;
  }, []);

  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const budgets = usePersonalFinanceStore((state) => state.budgets);

  const filteredReminders = useMemo(() => {
    const now = new Date();
    let filtered: Reminder[] = [];

    // Apply basic filter tabs
    switch (activeFilter) {
      case 'upcoming':
        filtered = reminders.filter((reminder) => reminder.isActive && (reminder.nextDueDate || reminder.dueDate) >= now);
        break;
      case 'overdue':
        filtered = reminders.filter((reminder) => reminder.isActive && (reminder.nextDueDate || reminder.dueDate) < now);
        break;
      case 'completed':
        filtered = reminders.filter((reminder) => !reminder.isActive);
        break;
      case 'bill':
      case 'emi':
      case 'loan':
      case 'subscription':
      case 'insurance':
      case 'savings':
      case 'other':
        filtered = reminders.filter((reminder) => reminder.reminderType === activeFilter);
        break;
      default:
        filtered = reminders;
    }

    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((reminder) =>
        reminder.title.toLowerCase().includes(query) ||
        reminder.description?.toLowerCase().includes(query) ||
        reminder.merchant?.toLowerCase().includes(query) ||
        reminder.reminderType.toLowerCase().includes(query) ||
        reminder.notes?.toLowerCase().includes(query)
      );
    }

    // Apply advanced filters
    // Date range filter
    if (advancedFilters.dateRange) {
      filtered = filtered.filter((reminder) => {
        const dueDate = reminder.nextDueDate || reminder.dueDate;
        return dueDate >= advancedFilters.dateRange!.start && dueDate <= advancedFilters.dateRange!.end;
      });
    }

    // Amount range filter
    if (advancedFilters.amountRange) {
      filtered = filtered.filter((reminder) => {
        if (reminder.amount === undefined) return false;
        return reminder.amount >= advancedFilters.amountRange!.min && reminder.amount <= advancedFilters.amountRange!.max;
      });
    }

    // Status filter (active/inactive)
    if (advancedFilters.status && advancedFilters.status.length > 0) {
      filtered = filtered.filter((reminder) => {
        if (advancedFilters.status!.includes('active')) {
          return reminder.isActive;
        }
        if (advancedFilters.status!.includes('inactive')) {
          return !reminder.isActive;
        }
        return true;
      });
    }

    // Reminder type filter (categories)
    if (advancedFilters.categories && advancedFilters.categories.length > 0) {
      filtered = filtered.filter((reminder) => advancedFilters.categories!.includes(reminder.reminderType));
    }

    return filtered;
  }, [reminders, activeFilter, searchQuery, advancedFilters]);

  const loadReminders = useCallback(async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const service = await getReminderService();
      const data = await service.getUserReminders(userId, mode);
      setReminders(data);
    } catch (error) {
      console.error('Failed to load reminders:', error);
    } finally {
      setLoading(false);
    }
  }, [getReminderService, userId, mode]);

  useEffect(() => {
    if (!visible) {
      setFinanceWizardVisible(false);
      setFinanceWizardConfig(null);
      return;
    }

    loadReminders();
    let isMounted = true;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      try {
        const service = await getReminderService();
        if (!isMounted) {
          return;
        }
        unsubscribe = service.subscribeToReminders(userId, mode, (data) => {
          setReminders(data);
        });
      } catch (error) {
        console.error('Failed to subscribe to reminders:', error);
      }
    })();

    return () => {
      isMounted = false;
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [visible, userId, mode, loadReminders, getReminderService]);

  const openCreateWizard = () => {
    setFinanceWizardConfig({
      flow: 'reminder',
      mode: 'create',
      selectedMode: mode,
    });
    setFinanceWizardVisible(true);
  };

  const openEditWizard = (reminder: Reminder) => {
    setFinanceWizardConfig({
      flow: 'reminder',
      mode: 'edit',
      entity: reminder,
    });
    setFinanceWizardVisible(true);
  };

  const closeWizard = () => {
    setFinanceWizardVisible(false);
    setFinanceWizardConfig(null);
  };

  const logReminderCompletion = useCallback(
    async (reminder: Reminder) => {
      try {
        if (!reminder.amount || reminder.amount <= 0) {
          return;
        }
        const addPersonalExpense = usePersonalFinanceStore.getState().addPersonalExpense;
        const expense: PersonalExpense = {
          id: `reminder-complete-${reminder.id}-${Date.now()}`,
          title: reminder.title,
          amount: reminder.amount,
          currency: reminder.currency || currencyCode,
          category: typeToExpenseCategory[reminder.reminderType] ?? 'other',
          type: 'expense',
          date: new Date(),
          description: reminder.merchant ? `Payment to ${reminder.merchant}` : reminder.notes,
          isHomeCountry: mode === 'home',
          userId,
          createdAt: new Date(),
          lockedExchangeRate: undefined,
          isRecurring: false,
          recurringParentId: reminder.id,
        };

        await addPersonalExpense(expense);
      } catch (error) {
        console.error('❌ Failed to log reminder completion:', error);
      }
    },
    [currencyCode, mode, userId]
  );

  const handleMarkCompleted = async (reminder: Reminder) => {
    const service = await getReminderService();
    const success = await service.markAsCompleted(reminder.id);
    if (!success) {
      Alert.alert('Error', 'Unable to update reminder.');
      return;
    }
    await logReminderCompletion(reminder);
    await loadReminders();
    Alert.alert('Reminder updated', `${reminder.title} has been updated.`);
  };

  const handlePostpone = async (reminder: Reminder, days: number) => {
    const service = await getReminderService();
    const success = await service.postponeReminder(reminder.id, days);
    if (!success) {
      Alert.alert('Error', 'Unable to postpone reminder.');
      return;
    }
    await loadReminders();
    Alert.alert('Reminder snoozed', `We will remind you again in ${days} day${days === 1 ? '' : 's'}.`);
  };

  const handleDelete = (reminder: Reminder) => {
    Alert.alert('Delete reminder', 'This will permanently remove the reminder. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const service = await getReminderService();
          const success = await service.deleteReminder(reminder.id);
          if (!success) {
            Alert.alert('Error', 'Unable to delete reminder.');
            return;
          }
          await loadReminders();
          Alert.alert('Reminder deleted', `${reminder.title} has been removed.`);
        },
      },
    ]);
  };

  const renderHeader = () => (
    <View
      style={{
        paddingTop: insets.top + 12,
        paddingHorizontal: 20,
        paddingBottom: 16,
        gap: 12,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close reminders"
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDark ? 'rgba(17,24,39,0.85)' : 'rgba(229,231,235,0.65)',
          }}
        >
          <Ionicons name="close" size={20} color={isDark ? '#F9FAFB' : '#111827'} />
        </Pressable>

        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>Reminders</Text>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => navigation.navigate('ReminderTemplates')}
            accessibilityRole="button"
            accessibilityLabel="Manage templates"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isDark ? 'rgba(17,24,39,0.85)' : 'rgba(229,231,235,0.65)',
            }}
          >
            <Ionicons name="document-text-outline" size={20} color={isDark ? '#F9FAFB' : '#111827'} />
          </Pressable>
          <Pressable
            onPress={openCreateWizard}
            accessibilityRole="button"
            accessibilityLabel="Create reminder"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isDark ? 'rgba(17,24,39,0.85)' : 'rgba(229,231,235,0.65)',
            }}
          >
            <Ionicons name="add" size={22} color={isDark ? '#F9FAFB' : '#111827'} />
          </Pressable>
        </View>
      </View>

      {/* Search Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: isDark ? 'rgba(17,24,39,0.85)' : 'rgba(229,231,235,0.65)',
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 10,
          }}
        >
          <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search reminders..."
            placeholderTextColor={colors.textTertiary}
            style={{
              flex: 1,
              color: colors.textPrimary,
              fontSize: 15,
            }}
          />
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
        <Pressable
          onPress={() => setShowAdvancedFilters(true)}
          accessibilityRole="button"
          accessibilityLabel="Advanced filters"
          style={{
            width: 48,
            height: 48,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDark ? 'rgba(17,24,39,0.85)' : 'rgba(229,231,235,0.65)',
            borderWidth: (advancedFilters.dateRange || advancedFilters.amountRange || (advancedFilters.categories && advancedFilters.categories.length > 0) || (advancedFilters.status && advancedFilters.status.length > 0)) ? 2 : 0,
            borderColor: colors.primary,
          }}
        >
          <Ionicons
            name="options-outline"
            size={22}
            color={(advancedFilters.dateRange || advancedFilters.amountRange || (advancedFilters.categories && advancedFilters.categories.length > 0) || (advancedFilters.status && advancedFilters.status.length > 0)) ? colors.primary : (isDark ? '#F9FAFB' : '#111827')}
          />
        </Pressable>
      </View>
    </View>
  );

  const renderFilterTabs = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, gap: 12 }}
    >
      {FILTER_TABS.map((tab) => {
        const isSelected = activeFilter === tab.id;
        return (
          <Pressable
            key={tab.id}
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setActiveFilter(tab.id);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Show ${tab.label.toLowerCase()} reminders`}
            style={{
              paddingVertical: 10,
              paddingHorizontal: 18,
              borderRadius: 20,
              borderWidth: isSelected ? 0 : 1,
              borderColor: 'rgba(148,163,184,0.35)',
              backgroundColor: isSelected ? 'transparent' : isDark ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.55)',
              overflow: 'hidden',
            }}
          >
            {isSelected ? (
              <LinearGradient
                colors={(isDark
                  ? [colors.primary, '#2563EB']
                  : [colors.primary, 'rgba(37,99,235,0.75)']) as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ borderRadius: 18, paddingVertical: 10, paddingHorizontal: 18 }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{tab.label}</Text>
              </LinearGradient>
            ) : (
              <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>{tab.label}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );

  const renderReminderCard = (reminder: Reminder, index: number) => {
    const statusColor = getStatusColor(reminder);
    const statusLabel = getStatusLabel(reminder);
    const dueHelper = formatDueHelper(reminder);
    const now = new Date();
    const isOverdue = (reminder.nextDueDate || reminder.dueDate) < now;
    const iconName = getTypeIcon(reminder.reminderType);
    const gradientColors = (isDark
      ? ['rgba(15,23,42,0.95)', 'rgba(30,41,59,0.85)']
      : ['rgba(255,255,255,0.96)', 'rgba(241,245,249,0.92)']) as [string, string];
    const borderColor = isDark ? 'rgba(148,163,184,0.25)' : 'rgba(148,163,184,0.35)';

    return (
      <Animated.View
        key={reminder.id}
        entering={FadeInDown.delay(index * 60)}
        style={{
          borderRadius: 22,
          marginBottom: 20,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor,
          shadowColor: isDark ? '#000' : '#0F172A',
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: isDark ? 0.45 : 0.12,
          shadowRadius: 24,
          elevation: 8,
        }}
      >
        <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={{ padding: 24, gap: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: `${statusColor}20`,
                  }}
                >
                  <Ionicons name={iconName} size={22} color={statusColor} />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '700' }}>{reminder.title}</Text>
                    <View
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: `${statusColor}33`,
                      }}
                    >
                      <Text style={{ color: statusColor, fontSize: 12, fontWeight: '700' }}>{statusLabel}</Text>
                    </View>
                  </View>
                  <Text style={{ color: colors.textSecondary, fontSize: 13, textTransform: 'capitalize' }}>
                    {formatTypeLabel(reminder.reminderType)}
                  </Text>
                  {reminder.merchant ? (
                    <Text style={{ color: colors.textSecondary, fontSize: 13 }} numberOfLines={1}>
                      {reminder.merchant}
                    </Text>
                  ) : null}
                  {reminder.autopayEnabled ? (
                    <View
                      style={{
                        alignSelf: 'flex-start',
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: isDark ? 'rgba(34,197,94,0.2)' : 'rgba(16,185,129,0.15)',
                      }}
                    >
                      <Text style={{ color: '#10B981', fontSize: 11, fontWeight: '700' }}>Autopay</Text>
                    </View>
                  ) : null}
                </View>
              </View>
              {reminder.amount !== undefined ? (
                <Text style={{ color: colors.textPrimary, fontSize: 26, fontWeight: '800', textAlign: 'right' }}>
                  {currencySymbol}
                  {reminder.amount.toFixed(2)}
                </Text>
              ) : null}
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderRadius: 16,
                paddingHorizontal: 18,
                paddingVertical: 14,
                backgroundColor: isDark ? 'rgba(15,23,42,0.65)' : 'rgba(255,255,255,0.85)',
              }}
            >
              <View style={{ gap: 6 }}>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Next payment</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700' }}>
                  {format(reminder.nextDueDate || reminder.dueDate, 'MMM dd, yyyy')}
                </Text>
              </View>
              <Text
                style={{
                  color: isOverdue ? colors.error : colors.textSecondary,
                  fontSize: 12,
                  fontWeight: isOverdue ? '700' : '600',
                }}
              >
                {dueHelper}
              </Text>
            </View>

            {reminder.notes ? (
              <Text style={{ color: colors.textSecondary, fontSize: 13 }} numberOfLines={2}>
                {reminder.notes}
              </Text>
            ) : null}

            {reminder.linkedBudgetName ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: isDark ? 'rgba(59,130,246,0.25)' : 'rgba(59,130,246,0.1)',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 14,
                  alignSelf: 'flex-start',
                }}
              >
                <Ionicons name="wallet-outline" size={14} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                  Linked budget: {reminder.linkedBudgetName}
                </Text>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => handleMarkCompleted(reminder)}
                accessibilityRole="button"
                accessibilityHint="Mark reminder as completed and log expense"
                style={{
                  flex: 1,
                  borderRadius: 16,
                  paddingVertical: 14,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor: colors.primary,
                }}
              >
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Mark done</Text>
              </Pressable>
              <Pressable
                onPress={() => handlePostpone(reminder, 3)}
                accessibilityRole="button"
                accessibilityHint="Snooze reminder for three days"
                style={{
                  flex: 1,
                  borderRadius: 16,
                  paddingVertical: 14,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor: isDark ? 'rgba(59,130,246,0.25)' : 'rgba(59,130,246,0.15)',
                }}
              >
                <Ionicons name="time" size={18} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Snooze 3d</Text>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Pressable
                onPress={() => openEditWizard(reminder)}
                accessibilityRole="button"
                accessibilityLabel="Edit reminder"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}
              >
                <Ionicons name="create-outline" size={16} color={colors.textSecondary} />
                <Text style={{ color: colors.textSecondary, fontWeight: '600', fontSize: 13 }}>Edit</Text>
              </Pressable>
              <Pressable
                onPress={() => handleDelete(reminder)}
                accessibilityRole="button"
                accessibilityLabel="Delete reminder"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}
              >
                <Ionicons name="trash-outline" size={16} color={colors.error} />
                <Text style={{ color: colors.error, fontWeight: '600', fontSize: 13 }}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    );
  };

  if (!visible) {
    return null;
  }

  return (
    <>
      <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
        <LinearGradient
          colors={(isDark ? ['#020617', '#0B1120'] : ['#F8FAFC', '#E2E8F0']) as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        >
          {renderHeader()}
          <View
            style={{
              flex: 1,
              backgroundColor: isDark ? 'rgba(2,6,23,0.7)' : 'rgba(255,255,255,0.85)',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingTop: 18,
            }}
          >
            {renderFilterTabs()}

            {loading ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : (
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
                scrollEnabled={!financeWizardVisible}
                contentInsetAdjustmentBehavior="automatic"
              >
                {filteredReminders.length === 0 ? (
                  <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 64, gap: 18 }}>
                    <LinearGradient
                      colors={(isDark
                        ? ['rgba(59,130,246,0.45)', 'rgba(59,130,246,0.15)']
                        : ['rgba(59,130,246,0.25)', 'rgba(59,130,246,0.05)']) as [string, string]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{ width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Ionicons name="notifications-outline" size={42} color={colors.primary} />
                    </LinearGradient>
                    <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '700' }}>
                      No reminders {activeFilter !== 'all' ? 'here yet' : 'just yet'}
                    </Text>
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontSize: 14,
                        textAlign: 'center',
                        paddingHorizontal: 32,
                      }}
                    >
                      Track bills, EMIs, subscriptions, loans, and more across both local and home finances.
                    </Text>
                    <Pressable
                      onPress={openCreateWizard}
                      accessibilityRole="button"
                      accessibilityLabel="Create your first reminder"
                      style={{
                        paddingHorizontal: 32,
                        paddingVertical: 14,
                        borderRadius: 14,
                        backgroundColor: colors.primary,
                      }}
                    >
                      <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Create reminder</Text>
                    </Pressable>
                  </View>
                ) : (
                  filteredReminders.map(renderReminderCard)
                )}
              </ScrollView>
            )}
          </View>
        </LinearGradient>
      </Modal>

      {financeWizardVisible && financeWizardConfig && (
        <FinanceWizardModal
          visible={financeWizardVisible}
          onClose={closeWizard}
          config={financeWizardConfig}
          selectedMode={mode}
          onCompleted={() => {
            loadReminders();
            closeWizard();
          }}
        />
      )}

      <AdvancedFiltersModal
        visible={showAdvancedFilters}
        onClose={() => setShowAdvancedFilters(false)}
        onApply={(filters) => {
          setAdvancedFilters(filters);
          setShowAdvancedFilters(false);
        }}
        initialFilters={advancedFilters}
        availableCategories={['bill', 'emi', 'loan', 'subscription', 'insurance', 'savings', 'other']}
        availableStatuses={['active', 'inactive']}
        showDateRange={true}
        showAmountRange={true}
        showCategoryFilter={true}
        showStatusFilter={true}
        amountRangeLabel="Amount Range"
      />
    </>
  );
};

function getStatusColor(reminder: Reminder) {
  const now = new Date();
  const dueDate = reminder.nextDueDate || reminder.dueDate;

  if (!reminder.isActive) return '#6B7280';
  if (dueDate.getTime() < now.getTime()) return '#EF4444';
  if (differenceInCalendarDays(dueDate, now) <= 3) return '#F59E0B';
  return '#10B981';
}

function getStatusLabel(reminder: Reminder) {
  const now = new Date();
  const dueDate = reminder.nextDueDate || reminder.dueDate;

  if (!reminder.isActive) return 'Inactive';
  if (dueDate.getTime() < now.getTime()) return 'Overdue';
  if (differenceInCalendarDays(dueDate, now) <= 3) return 'Due soon';
  return 'On track';
}

function formatDueHelper(reminder: Reminder) {
  const now = new Date();
  const dueDate = reminder.nextDueDate || reminder.dueDate;
  const diff = differenceInCalendarDays(dueDate, now);

  if (!reminder.isActive) return 'Paused';
  if (diff < 0) return `${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} overdue`;
  if (diff === 0) return 'Due today';
  return `Due in ${diff} day${diff === 1 ? '' : 's'}`;
}

function formatTypeLabel(type: ReminderType) {
  switch (type) {
    case 'bill':
      return 'Bill';
    case 'emi':
      return 'EMI';
    case 'loan':
      return 'Loan';
    case 'subscription':
      return 'Subscription';
    case 'insurance':
      return 'Insurance';
    case 'savings':
      return 'Savings';
    default:
      return 'Other';
  }
}

function getTypeIcon(type: ReminderType) {
  switch (type) {
    case 'bill':
      return 'receipt-outline';
    case 'emi':
      return 'business-outline';
    case 'loan':
      return 'cash-outline';
    case 'subscription':
      return 'repeat-outline';
    case 'insurance':
      return 'shield-checkmark-outline';
    case 'savings':
      return 'wallet-outline';
    default:
      return 'notifications-outline';
  }
}

export default ReminderManager;

