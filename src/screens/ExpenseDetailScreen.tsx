import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, Alert, Pressable } from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TopBar from '../components/TopBar';
import { formatSafe } from '../utils/dateSafe';
import { RootStackParamList } from '../types';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useTheme } from '../context/ThemeContext';
// No flashy cards here; keep to simple containers
import { Expense } from '../types';
import { useNavigationChromeStore } from '../state/useNavigationChromeStore';
import { calculateIndividualAmounts } from '../utils/balanceCalculator';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

type ExpenseDetailRouteProp = RouteProp<RootStackParamList, 'ExpenseDetail'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const ExpenseDetailScreen = () => {
  const route = useRoute<ExpenseDetailRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { expenseId } = route.params;
  const { expenses, deleteExpense } = useSharedExpenseStore();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { groups } = useGroupStore();
  const { colors, isDark } = useTheme();
  const registerContextActions = useNavigationChromeStore((state) => state.registerContextActions);
  const [expense, setExpense] = useState<Expense | null>(null);
  const rideAcceptanceChecked = useRef(false);

  // Safely convert Firestore Timestamp | string | number | Date to Date
  const toDateSafe = (value: any): Date | null => {
    if (!value) return null;
    if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
    if (typeof value === 'number') { const d = new Date(value); return isNaN(d.getTime()) ? null : d; }
    if (typeof value === 'string') { const d = new Date(value); return isNaN(d.getTime()) ? null : d; }
    if (typeof value === 'object' && typeof value.toDate === 'function') {
      try { const d = value.toDate(); return d instanceof Date && !isNaN(d.getTime()) ? d : null; } catch { return null; }
    }
    return null;
  };

  useEffect(() => {
    const foundExpense = expenses.find(e => e.id === expenseId);
    setExpense(foundExpense || null);
  }, [expenseId, expenses]);

  // Check for ride acceptance when expense is loaded
  useEffect(() => {
    const checkRideAcceptance = async () => {
      if (!expense || !currentUser || rideAcceptanceChecked.current) return;
      
      // Only process ride expenses where current user is a passenger (not the driver)
      if (expense.isRideShare && 
          expense.paidBy !== currentUser.id && 
          expense.splitBetween.includes(currentUser.id)) {
        
        rideAcceptanceChecked.current = true;
        
        // Check if we've already sent acceptance notification for this expense
        const acceptanceKey = `ride_accepted_${expense.id}_${currentUser.id}`;
        const alreadyAccepted = await AsyncStorage.getItem(acceptanceKey);
        
        if (!alreadyAccepted) {
          // Get driver info
          const driverId = expense.paidBy;
          const driver = friends.find(f => f.id === driverId) || 
                        (driverId === currentUser.id ? currentUser : null);
          const driverName = driver?.name || 'Driver';
          
          // Get ride description
          const rideDescription = expense.title.replace(/^🚗\s*/, '') || expense.description || 'Ride';
          
          try {
            // Send ride accepted notification to driver
            await advancedFeaturesService.notifications.sendRideAcceptedNotification(
              driverId,
              currentUser.name || 'Passenger',
              rideDescription,
              expense.id
            );
            
            // Mark as accepted so we don't send again
            await AsyncStorage.setItem(acceptanceKey, 'true');
            
            console.log(`✅ Ride acceptance notification sent for expense ${expense.id}`);
          } catch (error) {
            console.error('Failed to send ride acceptance notification:', error);
            // Reset flag so we can try again
            rideAcceptanceChecked.current = false;
          }
        }
      }
    };
    
    checkRideAcceptance();
  }, [expense, currentUser, friends]);

  const handleEdit = useCallback(() => {
    if (!expense) {
      return;
    }
    navigation.navigate('BillchopCreate', { editExpense: expense });
  }, [expense, navigation]);

  const handleDelete = useCallback(() => {
    if (!expense) {
      return;
    }

    const amount = `$${expense.amount.toFixed(2)}`;
    const category = expense.category.charAt(0).toUpperCase() + expense.category.slice(1);
    const date = formatSafe(expense.date, 'MMM dd, yyyy');

    Alert.alert(
      'Delete Expense',
      `Are you sure you want to delete this expense?\n\n"${expense.title}"\n${amount} • ${category}\n${date}\n\nThis will update all balances and cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteExpense(expense.id);
              navigation.goBack();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete expense. Please try again.');
            }
          },
        },
      ]
    );
  }, [deleteExpense, expense, navigation]);

  useEffect(() => {
    registerContextActions(route.name, [
      {
        key: 'edit-expense',
        icon: 'create-outline',
        label: 'Edit',
        onPress: handleEdit,
      },
      {
        key: 'delete-expense',
        icon: 'trash-outline',
        label: 'Delete',
        destructive: true,
        onPress: handleDelete,
      },
    ]);

    return () => {
      registerContextActions(route.name, []);
    };
  }, [handleDelete, handleEdit, registerContextActions, route.name]);

  const getCategoryIcon = (category: string) => {
    const categoryIcons: { [key: string]: keyof typeof Ionicons.glyphMap } = {
      food: 'restaurant',
      transportation: 'car',
      entertainment: 'game-controller',
      shopping: 'bag',
      utilities: 'flash',
      rent: 'home',
      healthcare: 'medical',
      education: 'school',
      travel: 'airplane',
      other: 'ellipse',
    };
    return categoryIcons[category] || 'ellipse';
  };

  const getCategoryColor = (category: string) => {
    const categoryColors: { [key: string]: string } = {
      food: '#10B981',
      transportation: '#3B82F6',
      entertainment: '#8B5CF6',
      shopping: '#F59E0B',
      utilities: '#EF4444',
      rent: '#6B7280',
      healthcare: '#EC4899',
      education: '#06B6D4',
      travel: '#84CC16',
      other: '#9CA3AF',
    };
    return categoryColors[category] || '#9CA3AF';
  };

  const getSplitMethodLabel = (expense: Expense) => {
    // For rideshare expenses, show appropriate label based on ride type
    if (expense.isRideShare) {
      const rideType = expense.rideDetails?.rideType;
      if (rideType === 'split_ride') {
        return 'Split Equally (All)';
      } else if (rideType === 'give_ride' || rideType === 'community_post') {
        return 'Charge Per Passenger';
      }
    }
    
    // For regular expenses, use split method
    switch (expense.splitMethod) {
      case 'equal':
        return 'Split Equally';
      case 'percentage':
        return 'By Percentage';
      case 'custom':
        return 'Custom Amounts';
      default:
        return 'Split Equally';
    }
  };

  const getParticipantName = (userId: string) => {
    if (userId === currentUser?.id) return currentUser.name || 'You';
    const friend = friends.find(f => f.id === userId);
    return friend?.name || 'Unknown User';
  };

  const getParticipantEmail = (userId: string) => {
    if (userId === currentUser?.id) return currentUser.email || '';
    const friend = friends.find(f => f.id === userId);
    return friend?.email || '';
  };

  const getPayerName = (payerId: string) => {
    if (payerId === currentUser?.id) return currentUser.name || 'You';
    const friend = friends.find(f => f.id === payerId);
    return friend?.name || 'Unknown User';
  };

  const getGroupName = (groupId?: string) => {
    if (!groupId) return null;
    const list = Array.isArray(groups) ? groups : [];
    const group = list.find(g => g.id === groupId);
    return group?.name || 'Unknown Group';
  };

  const calculateUserAmount = (userId: string) => {
    if (!expense) return 0;
    
    // ✅ FIXED: Use calculateIndividualAmounts for all expenses, including rideshare
    // This ensures rideshare expenses show correct amounts (full amount per passenger for give_ride)
    const individualAmounts = calculateIndividualAmounts(expense);
    return individualAmounts[userId] || 0;
  };

  if (!expense) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: isDark ? "#111827" : "#F3F4F6",
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20
      }}>
        <Ionicons name="alert-circle" size={64} color={colors.error} />
        <Text style={{ 
          fontSize: 18, 
          fontWeight: '600', 
          color: isDark ? "#FFFFFF" : "#111827",
          marginTop: 16,
          textAlign: 'center'
        }}>
          Expense not found
        </Text>
        <Text style={{ 
          fontSize: 14, 
          color: isDark ? "#9CA3AF" : "#6B7280",
          marginTop: 8,
          textAlign: 'center'
        }}>
          The expense you're looking for doesn't exist or has been deleted.
        </Text>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{
            marginTop: 24,
            backgroundColor: '#3B82F6',
            paddingVertical: 12,
            paddingHorizontal: 16,
            borderRadius: 10
          }}
        >
          <Text style={{ color: 'white', fontWeight: '600', textAlign: 'center' }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? '#111827' : '#F3F4F6' }}>
      <TopBar
        variant="screen"
        title="Expense Details"
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
        {/* Summary */}
        <View style={{
          backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
          borderRadius: 12,
          padding: 16,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isDark ? '#374151' : '#E5E7EB'
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: isDark ? '#FFFFFF' : '#111827' }}>{expense.title}</Text>
              <Text style={{ fontSize: 14, color: isDark ? '#9CA3AF' : '#6B7280', marginTop: 4 }}>{expense.category}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: isDark ? '#FFFFFF' : '#111827' }}>${expense.amount.toFixed(2)}</Text>
              <Text style={{ fontSize: 12, color: isDark ? '#9CA3AF' : '#6B7280' }}>{formatSafe(expense.date, 'MMM dd, yyyy')}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
            <Text style={{ fontSize: 12, color: isDark ? '#9CA3AF' : '#6B7280' }}>Paid by</Text>
            <Text style={{ fontSize: 14, fontWeight: '600', color: isDark ? '#FFFFFF' : '#111827' }}>{getPayerName(expense.paidBy)}</Text>
          </View>
          {expense.groupId && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Text style={{ fontSize: 12, color: isDark ? '#9CA3AF' : '#6B7280' }}>Group</Text>
              <Pressable
                onPress={() => {
                  if (!expense.groupId) {
                    return;
                  }
                  navigation.navigate('GroupDetail', {
                    groupId: expense.groupId,
                    initialTab: 'expenses',
                  });
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#3B82F6' }}>
                  {getGroupName(expense.groupId)}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Description */}
        {expense.description ? (
          <View style={{ backgroundColor: isDark ? '#1F2937' : '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: isDark ? '#374151' : '#E5E7EB' }}>
            <Text style={{ fontSize: 14, color: isDark ? '#D1D5DB' : '#374151' }}>{expense.description}</Text>
          </View>
        ) : null}

        {/* Split table */}
        <View style={{ backgroundColor: isDark ? '#1F2937' : '#FFFFFF', borderRadius: 12, paddingVertical: 8, borderWidth: 1, borderColor: isDark ? '#374151' : '#E5E7EB' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 }}>
            <Text style={{ fontSize: 12, color: isDark ? '#9CA3AF' : '#6B7280' }}>Split Between ({expense.splitBetween.length})</Text>
            <Text style={{ fontSize: 12, color: isDark ? '#9CA3AF' : '#6B7280' }}>{getSplitMethodLabel(expense)}</Text>
          </View>
          {expense.splitBetween.map((userId, index) => (
            <View key={userId} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: index === 0 ? 1 : 1, borderTopColor: isDark ? '#374151' : '#F3F4F6' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#3B82F6', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                  <Text style={{ color: 'white', fontWeight: '700' }}>{getParticipantName(userId).charAt(0).toUpperCase()}</Text>
                </View>
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: isDark ? '#FFFFFF' : '#111827' }}>{getParticipantName(userId)}</Text>
                  {!!getParticipantEmail(userId) && (
                    <Text style={{ fontSize: 12, color: isDark ? '#9CA3AF' : '#6B7280' }}>{getParticipantEmail(userId)}</Text>
                  )}
                </View>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: isDark ? '#FFFFFF' : '#111827' }}>${calculateUserAmount(userId).toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
          <Pressable onPress={handleEdit} style={{ flex: 1, backgroundColor: '#3B82F6', paddingVertical: 12, borderRadius: 10, alignItems: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '600' }}>Edit Expense</Text>
          </Pressable>
          <Pressable onPress={handleDelete} style={{ flex: 1, backgroundColor: '#EF4444', paddingVertical: 12, borderRadius: 10, alignItems: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '600' }}>Delete</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
};

export default ExpenseDetailScreen; 