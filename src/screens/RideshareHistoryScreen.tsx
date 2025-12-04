import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, FlatList, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TopBar from '../components/TopBar';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { Expense } from '../types';
// Optimized import to avoid Metro resolver warnings
import { format } from 'date-fns/format';
import GlassCard from '../components/GlassCard';
import Animated, { FadeInUp } from 'react-native-reanimated';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const THEME_COLORS = {
  background: '#FFFFFF',
  surface: '#F8FAFC',
  primary: '#6366F1',
  secondary: '#06B6D4',
  accent: '#F59E0B',
  success: '#10B981',
  error: '#EF4444',
  text: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
};

export default function RideshareHistoryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings, friends } = useUserStore();
  const { expenses } = useExpenseStore();
  
  const isDark = settings.theme === 'dark';
  
  // Filter for rideshare expenses (transportation category or ride emoji)
  const rideshareExpenses = expenses.filter(expense => 
    !expense.isDraft && 
    (expense.category === 'transportation' || 
     expense.title.includes('🚗') || 
     expense.description?.includes('Ride expense'))
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalRideshareAmount = rideshareExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const totalRides = rideshareExpenses.length;

  const RideshareItem = ({ expense }: { expense: Expense }) => {
    const paidByUser = friends.find(f => f.id === expense.paidBy) || 
                      (currentUser && currentUser.id === expense.paidBy ? currentUser : null) ||
                      { id: expense.paidBy, name: 'Unknown User', email: '', createdAt: new Date() };
    
    const splitCount = expense.splitBetween.length;
    const perPersonAmount = expense.amount / splitCount;
    const isCurrentUserPayer = currentUser?.id === expense.paidBy;
    const isCurrentUserInSplit = currentUser ? expense.splitBetween.includes(currentUser.id) : false;

    // Extract ride details from description
    const rideDetails = expense.description?.match(/(\d+(?:\.\d+)?)\s*miles?\s*@\s*\$(\d+(?:\.\d+)?)/);
    const distance = rideDetails ? rideDetails[1] : null;
    const rate = rideDetails ? rideDetails[2] : null;

    return (
      <Animated.View entering={FadeInUp} style={styles.itemContainer}>
        <GlassCard>
          <View style={styles.itemContent}>
            <View style={styles.itemLeft}>
              <View style={styles.headerRow}>
                <Text style={[
                  styles.itemTitle,
                  { color: isDark ? '#FFFFFF' : '#111827' }
                ]}>
                  {expense.title}
                </Text>
                {isCurrentUserPayer && (
                  <View style={styles.youDroveBadge}>
                    <Text style={styles.youDroveText}>YOU DROVE</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.infoRow}>
                <Ionicons 
                  name="calendar-outline" 
                  size={14} 
                  color={isDark ? "#9CA3AF" : "#6B7280"} 
                />
                <Text style={[
                  styles.infoText,
                  { color: isDark ? '#FFFFFF' : '#111827' }
                ]}>
                  {format(new Date(expense.date), 'MMM dd, yyyy • h:mm a')}
                </Text>
              </View>

              {distance && rate && (
                <View style={styles.infoRow}>
                  <Ionicons 
                    name="speedometer-outline" 
                    size={14} 
                    color={isDark ? "#9CA3AF" : "#6B7280"} 
                  />
                  <Text style={[
                    styles.infoText,
                    { color: isDark ? '#FFFFFF' : '#111827' }
                  ]}>
                    {distance} miles @ ${rate}/mile
                  </Text>
                </View>
              )}

              <View style={styles.infoRow}>
                <Ionicons 
                  name="people-outline" 
                  size={14} 
                  color={isDark ? "#9CA3AF" : "#6B7280"} 
                />
                <Text style={[
                  styles.infoText,
                  { color: isDark ? '#FFFFFF' : '#111827' }
                ]}>
                  Split {splitCount} ways • ${perPersonAmount.toFixed(2)} per person
                </Text>
              </View>

              <View style={[styles.infoRow, { marginTop: 8 }]}>
                <Ionicons 
                  name="person-outline" 
                  size={14} 
                  color={isDark ? "#9CA3AF" : "#6B7280"} 
                />
                <Text style={[
                  styles.infoText,
                  { color: isDark ? '#FFFFFF' : '#111827' }
                ]}>
                  Driver: {paidByUser.name}
                </Text>
              </View>
            </View>
            
            <View style={styles.itemRight}>
              <Text style={[
                styles.totalAmount,
                { color: isDark ? '#FFFFFF' : '#111827' }
              ]}>
                ${expense.amount.toFixed(2)}
              </Text>
              <Text style={[
                styles.totalLabel,
                { color: isDark ? '#FFFFFF' : '#111827' }
              ]}>
                Total Cost
              </Text>
              {isCurrentUserInSplit && !isCurrentUserPayer && (
                <View style={styles.youOweBadge}>
                  <Text style={styles.youOweText}>
                    You owe ${perPersonAmount.toFixed(2)}
                  </Text>
                </View>
              )}
              {isCurrentUserPayer && (
                <View style={styles.youreOwedBadge}>
                  <Text style={styles.youreOwedText}>
                    You're owed ${((splitCount - 1) * perPersonAmount).toFixed(2)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </GlassCard>
      </Animated.View>
    );
  };

  return (
    <View 
      style={[
        styles.container,
        { backgroundColor: isDark ? '#111827' : THEME_COLORS.background }
      ]}
    >
      <TopBar
        variant="finance"
        title="Rideshare History"
        subtitle="Your past rides"
        showBack={true}
        showSettings={false}
        showProfile={false}
        showNotifications={false}
        rightIcon="add"
        onRightPress={() => navigation.navigate('CreateRide')}
      />

      {/* Summary Stats */}
      <View style={styles.summaryContainer}>
        <GlassCard>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[
                styles.statValue,
                { color: isDark ? '#FFFFFF' : '#111827' }
              ]}>
                {totalRides}
              </Text>
              <Text style={[
                styles.statLabel,
                { color: isDark ? '#FFFFFF' : '#111827' }
              ]}>
                Total Rides
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[
                styles.statValue,
                { color: isDark ? '#FFFFFF' : '#111827' }
              ]}>
                ${totalRideshareAmount.toFixed(2)}
              </Text>
              <Text style={[
                styles.statLabel,
                { color: isDark ? '#FFFFFF' : '#111827' }
              ]}>
                Total Amount
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[
                styles.statValue,
                { color: isDark ? '#FFFFFF' : '#111827' }
              ]}>
                ${totalRides > 0 ? (totalRideshareAmount / totalRides).toFixed(2) : '0.00'}
              </Text>
              <Text style={[
                styles.statLabel,
                { color: isDark ? '#FFFFFF' : '#111827' }
              ]}>
                Avg per Ride
              </Text>
            </View>
          </View>
        </GlassCard>
      </View>

      {/* Rideshare List */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {rideshareExpenses.length > 0 ? (
          rideshareExpenses.map((expense) => (
            <RideshareItem key={expense.id} expense={expense} />
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons 
              name="car-outline" 
              size={64} 
              color={isDark ? "#6B7280" : "#9CA3AF"} 
            />
            <Text style={[
              styles.emptyTitle,
              { color: isDark ? '#FFFFFF' : '#111827' }
            ]}>
              No rides yet
            </Text>
            <Text style={[
              styles.emptyDescription,
              { color: isDark ? '#FFFFFF' : '#111827' }
            ]}>
              Start logging your rideshare expenses to track them here
            </Text>
            
            <Pressable
              onPress={() => navigation.navigate('CreateRide')}
              style={[styles.createButton, { backgroundColor: THEME_COLORS.primary }]}
            >
              <Text style={styles.createButtonText}>
                Log Your First Ride
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  summaryContainer: {
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 14,
    opacity: 0.7,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  itemContainer: {
    marginBottom: 12,
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  itemLeft: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  itemTitle: {
    fontWeight: '600',
    fontSize: 16,
  },
  youDroveBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderRadius: 999,
  },
  youDroveText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#10B981',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    marginLeft: 4,
    opacity: 0.7,
  },
  itemRight: {
    alignItems: 'flex-end',
    marginLeft: 16,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  totalLabel: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 4,
  },
  youOweBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 999,
  },
  youOweText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#EF4444',
  },
  youreOwedBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderRadius: 999,
  },
  youreOwedText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#10B981',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '500',
    marginTop: 16,
  },
  emptyDescription: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  createButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
