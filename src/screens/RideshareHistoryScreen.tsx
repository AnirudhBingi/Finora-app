import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { Expense } from '../types';
import { format } from 'date-fns';
import { cn } from '../utils/cn';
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
      <Animated.View entering={FadeInUp}>
        <GlassCard className="mb-3">
          <View className="flex-row items-start justify-between">
            <View className="flex-1">
              <View className="flex-row items-center justify-between mb-1">
                <Text className={cn(
                  "font-semibold text-base",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  {expense.title}
                </Text>
                {isCurrentUserPayer && (
                  <View className="px-2 py-1 bg-green-500/20 rounded-full">
                    <Text className="text-xs font-medium text-green-500">YOU DROVE</Text>
                  </View>
                )}
              </View>
              
              <View className="flex-row items-center mb-2">
                <Ionicons 
                  name="calendar-outline" 
                  size={14} 
                  color={isDark ? "#9CA3AF" : "#6B7280"} 
                />
                <Text className={cn(
                  "text-sm ml-1 opacity-70",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  {format(new Date(expense.date), 'MMM dd, yyyy • h:mm a')}
                </Text>
              </View>

              {distance && rate && (
                <View className="flex-row items-center mb-2">
                  <Ionicons 
                    name="speedometer-outline" 
                    size={14} 
                    color={isDark ? "#9CA3AF" : "#6B7280"} 
                  />
                  <Text className={cn(
                    "text-sm ml-1 opacity-70",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    {distance} miles @ ${rate}/mile
                  </Text>
                </View>
              )}

              <View className="flex-row items-center">
                <Ionicons 
                  name="people-outline" 
                  size={14} 
                  color={isDark ? "#9CA3AF" : "#6B7280"} 
                />
                <Text className={cn(
                  "text-sm ml-1 opacity-70",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  Split {splitCount} ways • ${perPersonAmount.toFixed(2)} per person
                </Text>
              </View>

              <View className="flex-row items-center mt-2">
                <Ionicons 
                  name="person-outline" 
                  size={14} 
                  color={isDark ? "#9CA3AF" : "#6B7280"} 
                />
                <Text className={cn(
                  "text-sm ml-1 opacity-70",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  Driver: {paidByUser.name}
                </Text>
              </View>
            </View>
            
            <View className="items-end ml-4">
              <Text className={cn(
                "text-lg font-bold",
                isDark ? "text-white" : "text-gray-900"
              )}>
                ${expense.amount.toFixed(2)}
              </Text>
              <Text className={cn(
                "text-xs opacity-60 mt-1",
                isDark ? "text-white" : "text-gray-900"
              )}>
                Total Cost
              </Text>
              {isCurrentUserInSplit && !isCurrentUserPayer && (
                <View className="mt-1 px-2 py-1 bg-red-500/20 rounded-full">
                  <Text className="text-xs font-medium text-red-500">
                    You owe ${perPersonAmount.toFixed(2)}
                  </Text>
                </View>
              )}
              {isCurrentUserPayer && (
                <View className="mt-1 px-2 py-1 bg-green-500/20 rounded-full">
                  <Text className="text-xs font-medium text-green-500">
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
      style={{ 
        flex: 1, 
        backgroundColor: isDark ? '#111827' : THEME_COLORS.background,
        paddingTop: insets.top 
      }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 py-4">
        <Pressable
          onPress={() => navigation.goBack()}
          className="p-2 rounded-lg"
          style={{ backgroundColor: isDark ? '#374151' : THEME_COLORS.surface }}
        >
          <Ionicons name="arrow-back" size={24} color={isDark ? '#FFFFFF' : THEME_COLORS.text} />
        </Pressable>
        
        <Text className={cn(
          "text-xl font-bold",
          isDark ? "text-white" : "text-gray-900"
        )}>
          🚗 Rideshare History
        </Text>
        
        <Pressable
          onPress={() => navigation.navigate('CreateRide', { selectedPassenger: undefined, rideDescription: undefined })}
          className="p-2 rounded-lg"
          style={{ backgroundColor: THEME_COLORS.primary }}
        >
          <Ionicons name="add" size={24} color="white" />
        </Pressable>
      </View>

      {/* Summary Stats */}
      <View className="px-6 mb-4">
        <GlassCard>
          <View className="flex-row justify-around">
            <View className="items-center">
              <Text className={cn(
                "text-2xl font-bold",
                isDark ? "text-white" : "text-gray-900"
              )}>
                {totalRides}
              </Text>
              <Text className={cn(
                "text-sm opacity-70",
                isDark ? "text-white" : "text-gray-900"
              )}>
                Total Rides
              </Text>
            </View>
            <View className="items-center">
              <Text className={cn(
                "text-2xl font-bold",
                isDark ? "text-white" : "text-gray-900"
              )}>
                ${totalRideshareAmount.toFixed(2)}
              </Text>
              <Text className={cn(
                "text-sm opacity-70",
                isDark ? "text-white" : "text-gray-900"
              )}>
                Total Amount
              </Text>
            </View>
            <View className="items-center">
              <Text className={cn(
                "text-2xl font-bold",
                isDark ? "text-white" : "text-gray-900"
              )}>
                ${totalRides > 0 ? (totalRideshareAmount / totalRides).toFixed(2) : '0.00'}
              </Text>
              <Text className={cn(
                "text-sm opacity-70",
                isDark ? "text-white" : "text-gray-900"
              )}>
                Avg per Ride
              </Text>
            </View>
          </View>
        </GlassCard>
      </View>

      {/* Rideshare List */}
      <ScrollView 
        className="flex-1 px-6"
        showsVerticalScrollIndicator={false}
      >
        {rideshareExpenses.length > 0 ? (
          rideshareExpenses.map((expense) => (
            <RideshareItem key={expense.id} expense={expense} />
          ))
        ) : (
          <View className="flex-1 items-center justify-center py-12">
            <Ionicons 
              name="car-outline" 
              size={64} 
              color={isDark ? "#6B7280" : "#9CA3AF"} 
            />
            <Text className={cn(
              "text-xl font-medium mt-4",
              isDark ? "text-white" : "text-gray-900"
            )}>
              No rides yet
            </Text>
            <Text className={cn(
              "text-sm opacity-70 text-center mt-2 mb-6",
              isDark ? "text-white" : "text-gray-900"
            )}>
              Start logging your rideshare expenses to track them here
            </Text>
            
            <Pressable
              onPress={() => navigation.navigate('CreateRide', { selectedPassenger: undefined, rideDescription: undefined })}
              className="px-6 py-3 rounded-lg"
              style={{ backgroundColor: THEME_COLORS.primary }}
            >
              <Text className="text-white font-semibold">
                Log Your First Ride
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}