import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useRideLoggerStore } from '../state/useRideLoggerStore';
import { cn } from '../utils/cn';
import { useUIStore } from '../state/useUIStore';
import Animated, { FadeInUp } from 'react-native-reanimated';
import * as Location from 'expo-location';
import AddFavoriteRiderModal from '../components/AddFavoriteRiderModal';
import { User } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const getThemeColors = (isDark: boolean) => ({
  primary: '#6366F1',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  background: isDark ? '#111827' : '#FFFFFF',
  surface: isDark ? '#1F2937' : '#F8FAFC',
  text: isDark ? '#F9FAFB' : '#111827',
  textSecondary: isDark ? '#D1D5DB' : '#6B7280',
  border: isDark ? '#374151' : '#E5E7EB',
});

export default function RideLoggerScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, friends, settings } = useUserStore();
  const isDark = settings.theme === 'dark';
  const THEME_COLORS = getThemeColors(isDark);
  const { addExpense } = useExpenseStore();
  const { 
    activeRides, 
    rideHistory, 
    favoriteRiders, 
    riderSettings,
    startRide, 
    stopRide, 
    addFavoriteRider,
    removeFavoriteRider,
    updateRiderSettings,
    getRideStats
  } = useRideLoggerStore();
  
  const [selectedTab, setSelectedTab] = useState<'logger' | 'shareride'>('logger');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAddFavoriteModal, setShowAddFavoriteModal] = useState(false);
  
  const userId = currentUser?.id || '';
  const rideStats = getRideStats(userId);

  const { showBanner } = useUIStore();
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showBanner({ type: "warning", message: "Location permission is needed for ride tracking" });
      }
    })();
  }, []);

  const handleQuickRideLog = async (riderId: string, isFixedRate: boolean) => {
    if (isFixedRate) {
      // Fixed rate - directly add expense
      const rider = favoriteRiders.find(r => r.id === riderId);
      if (!rider) return;

      const expense = {
        id: Date.now().toString(),
        title: `🚗 Daily Ride - ${rider.name}`,
        description: `Fixed rate ride service to ${rider.commonDestination || 'destination'}`,
        amount: rider.rate,
        currency: 'USD',
        category: 'transportation',
        paidBy: userId,
        splitBetween: [riderId],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        isRideShare: true,
        rideDetails: {
          type: 'fixed' as const,
          distance: 0,
          duration: 0,
          rate: rider.rate
        }
      };

      addExpense(expense);
      showBanner({ type: "success", message: `Added ${rider.rate.toFixed(2)} ride for ${rider.name}` });
    } else {
      // Per-mile rate - start GPS tracking
      try {
        const location = await Location.getCurrentPositionAsync({});
        startRide(riderId, {
          startLocation: location.coords,
          startTime: new Date(),
          rate: favoriteRiders.find(r => r.id === riderId)?.rate || 0.5,
          rateType: 'per_mile'
        });
        showBanner({ type: "info", message: "GPS tracking enabled. Tap stop when you reach destination." });
      } catch (error) {
        showBanner({ type: "error", message: "Could not start GPS tracking" });
      }
    }
  };

  const handleStopRide = async (rideId: string) => {
    try {
      const location = await Location.getCurrentPositionAsync({});
      const ride = activeRides.find(r => r.id === rideId);
      if (!ride) return;

      // Calculate distance (simplified - in real app would use proper distance calculation)
      const distance = calculateDistance(
        ride.startLocation.latitude,
        ride.startLocation.longitude,
        location.coords.latitude,
        location.coords.longitude
      );

      const totalAmount = distance * ride.rate;
      const rider = favoriteRiders.find(r => r.id === ride.riderId);

      // Stop ride and create expense
      stopRide(rideId, {
        endLocation: location.coords,
        endTime: new Date(),
        distance,
        totalAmount
      });

      const expense = {
        id: Date.now().toString(),
        title: `🚗 Ride - ${rider?.name || 'Unknown'}`,
        description: `${distance.toFixed(1)} miles @ $${ride.rate.toFixed(2)}/mile`,
        amount: totalAmount,
        currency: 'USD',
        category: 'transportation',
        paidBy: userId,
        splitBetween: [ride.riderId],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        isRideShare: true,
        rideDetails: {
          type: 'per_mile' as const,
          distance,
          duration: (new Date().getTime() - ride.startTime.getTime()) / 1000 / 60, // minutes
          rate: ride.rate,
          startLocation: ride.startLocation,
          endLocation: location.coords
        }
      };

      addExpense(expense);
      showBanner({ type: "success", message: `${rider?.name || 'Rider'} owes you ${totalAmount.toFixed(2)} for ${distance.toFixed(1)} miles` });
    } catch (error) {
      showBanner({ type: "error", message: "Could not complete ride tracking" });
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    // Haversine formula for distance calculation
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  function handleQuickAddFavorite(user: User) {
    const alreadyFavorite = favoriteRiders.some(r => r.id === user.id);
    if (alreadyFavorite) {
      showBanner({ type: "info", message: `${user.name} is already a favorite rider.` });
      return;
    }
    addFavoriteRider({
      id: user.id,
      name: user.name,
      rate: riderSettings.defaultRate,
      rateType: riderSettings.defaultRateType,
      isActive: true,
      commonDestination: '',
      totalRides: 0,
      totalEarnings: 0,
      createdAt: new Date()
    });
    showBanner({ type: "success", message: `${user.name} added as favorite rider!` });
  }

  return (
    <View 
      style={{ 
        flex: 1, 
        backgroundColor: isDark ? '#111827' : THEME_COLORS.background,
        paddingTop: insets.top 
      }}
    >
      {/* Header */}
      <View className={cn(
        "flex-row items-center justify-between px-6 py-4 border-b",
        isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
      )}>
        <Pressable
          onPress={() => navigation.goBack()}
          className="p-2 rounded-lg"
          style={{ backgroundColor: isDark ? '#374151' : THEME_COLORS.surface }}
        >
          <Ionicons name="arrow-back" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
        </Pressable>
        
        <Text className={cn(
          "text-xl font-bold",
          isDark ? "text-white" : "text-gray-900"
        )}>
          🚗 RideLogger Pro
        </Text>
        
        <Pressable
          onPress={() => setShowSettingsModal(true)}
          className="p-2 rounded-lg"
          style={{ backgroundColor: isDark ? '#374151' : THEME_COLORS.surface }}
        >
          <Ionicons name="settings" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
        </Pressable>
      </View>

      {/* Tab Selector */}
      <View className="px-6 py-4">
        <View className={cn(
          "flex-row p-2 rounded-xl",
          isDark ? "bg-gray-800" : "bg-gray-100"
        )}>
          <Pressable
            onPress={() => setSelectedTab('logger')}
            className={cn(
              "flex-1 py-3 rounded-lg items-center",
              selectedTab === 'logger' 
                ? "bg-blue-500" 
                : "bg-transparent"
            )}
          >
            <Text className={cn(
              "font-semibold",
              selectedTab === 'logger' ? "text-white" : isDark ? "text-white" : "text-gray-700"
            )}>
              RideLogger
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSelectedTab('shareride')}
            className={cn(
              "flex-1 py-3 rounded-lg items-center",
              selectedTab === 'shareride' 
                ? "bg-blue-500" 
                : "bg-transparent"
            )}
          >
            <Text className={cn(
              "font-semibold",
              selectedTab === 'shareride' ? "text-white" : isDark ? "text-white" : "text-gray-700"
            )}>
              ShareRide
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView className="flex-1 px-6">
        {selectedTab === 'logger' ? (
          <>
            {/* Stats Cards */}
            <View className="flex-row justify-between mb-6">
              <Animated.View entering={FadeInUp} className={cn(
                "flex-1 mr-2 p-4 rounded-xl",
                isDark ? "bg-gray-800" : "bg-white"
              )}>
                <Text className="text-2xl font-bold text-green-500">
                  ${rideStats.totalEarnings.toFixed(2)}
                </Text>
                <Text className={cn(
                  "text-sm opacity-70",
                  isDark ? "text-white" : "text-gray-600"
                )}>
                  Total Earnings
                </Text>
              </Animated.View>
              
              <Animated.View entering={FadeInUp.delay(100)} className={cn(
                "flex-1 mx-1 p-4 rounded-xl",
                isDark ? "bg-gray-800" : "bg-white"
              )}>
                <Text className="text-2xl font-bold text-blue-500">
                  {rideStats.totalRides}
                </Text>
                <Text className={cn(
                  "text-sm opacity-70",
                  isDark ? "text-white" : "text-gray-600"
                )}>
                  Total Rides
                </Text>
              </Animated.View>
              
              <Animated.View entering={FadeInUp.delay(200)} className={cn(
                "flex-1 ml-2 p-4 rounded-xl",
                isDark ? "bg-gray-800" : "bg-white"
              )}>
                <Text className="text-2xl font-bold text-purple-500">
                  {rideStats.totalMiles.toFixed(1)}
                </Text>
                <Text className={cn(
                  "text-sm opacity-70",
                  isDark ? "text-white" : "text-gray-600"
                )}>
                  Miles Driven
                </Text>
              </Animated.View>
            </View>

            {/* Active Rides */}
            {activeRides.length > 0 && (
              <Animated.View entering={FadeInUp.delay(300)} className="mb-6">
                <Text className={cn(
                  "text-lg font-bold mb-3",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  🔴 Active Rides
                </Text>
                {activeRides.map((ride) => {
                  const rider = favoriteRiders.find(r => r.id === ride.riderId);
                  return (
                    <View key={ride.id} className={cn(
                      "p-4 rounded-xl mb-3 border-l-4 border-red-500",
                      isDark ? "bg-gray-800" : "bg-white"
                    )}>
                      <View className="flex-row items-center justify-between">
                        <View>
                          <Text className={cn(
                            "font-bold text-lg",
                            isDark ? "text-white" : "text-gray-900"
                          )}>
                            {rider?.name || 'Unknown Rider'}
                          </Text>
                          <Text className={cn(
                            "text-sm opacity-70",
                            isDark ? "text-white" : "text-gray-600"
                          )}>
                            Started: {ride.startTime.toLocaleTimeString()}
                          </Text>
                          <Text className={cn(
                            "text-sm opacity-70",
                            isDark ? "text-white" : "text-gray-600"
                          )}>
                            Rate: ${ride.rate.toFixed(2)}/mile
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => handleStopRide(ride.id)}
                          className="bg-red-500 px-6 py-3 rounded-lg"
                        >
                          <Text className="text-white font-bold">STOP</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </Animated.View>
            )}

            {/* Favorite Riders */}
            <Animated.View entering={FadeInUp.delay(400)} className="mb-6">
              <View className="flex-row items-center justify-between mb-3">
                <Text className={cn(
                  "text-lg font-bold",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  ⭐ Favorite Riders
                </Text>
                <Pressable
                  onPress={() => setShowAddFavoriteModal(true)}
                  className="bg-blue-500 px-4 py-2 rounded-lg"
                >
                  <Text className="text-white font-semibold">Add Rider</Text>
                </Pressable>
              </View>
              
              {favoriteRiders.length > 0 ? (
                favoriteRiders.map((rider) => (
                  <View key={rider.id} className={cn(
                    "p-4 rounded-xl mb-3",
                    isDark ? "bg-gray-800" : "bg-white"
                  )}>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1">
                        <Text className={cn(
                          "font-bold text-lg",
                          isDark ? "text-white" : "text-gray-900"
                        )}>
                          {rider.name}
                        </Text>
                        <Text className={cn(
                          "text-sm opacity-70",
                          isDark ? "text-white" : "text-gray-600"
                        )}>
                          {rider.rateType === 'fixed' 
                            ? `$${rider.rate.toFixed(2)} per ride`
                            : `$${rider.rate.toFixed(2)} per mile`
                          }
                        </Text>
                        <Text className={cn(
                          "text-xs opacity-60",
                          isDark ? "text-white" : "text-gray-600"
                        )}>
                          {rider.totalRides} rides • ${rider.totalEarnings.toFixed(2)} earned
                        </Text>
                      </View>
                      
                      <Pressable
                        onPress={() => handleQuickRideLog(rider.id, rider.rateType === 'fixed')}
                        className={cn(
                          "w-12 h-12 rounded-full items-center justify-center",
                          rider.rateType === 'fixed' ? "bg-green-500" : "bg-blue-500"
                        )}
                      >
                        <Ionicons 
                          name={rider.rateType === 'fixed' ? 'add' : 'play'} 
                          size={24} 
                          color="white" 
                        />
                      </Pressable>
                    </View>
                  </View>
                ))
              ) : (
                <View className={cn(
                  "p-8 rounded-xl items-center",
                  isDark ? "bg-gray-800" : "bg-gray-50"
                )}>
                  <Ionicons name="car-outline" size={48} color="#9CA3AF" />
                  <Text className={cn(
                    "text-center mt-4 font-medium",
                    isDark ? "text-white" : "text-gray-600"
                  )}>
                    No favorite riders yet
                  </Text>
                  <Text className={cn(
                    "text-center text-sm opacity-70 mt-2",
                    isDark ? "text-white" : "text-gray-600"
                  )}>
                    Add your regular passengers for quick ride logging
                  </Text>
                </View>
              )}
            </Animated.View>

            {/* Suggested Riders (friends not yet favorites) */}
            {friends.length > 0 && (
              <Animated.View entering={FadeInUp.delay(450)} className="mb-6">
                <Text className={cn(
                  "text-lg font-bold mb-3",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  💡 Suggested Riders
                </Text>
                {friends
                  .filter(f => !favoriteRiders.some(fr => fr.id === f.id))
                  .slice(0, 5)
                  .map((f) => (
                    <View key={f.id} className={cn(
                      "p-4 rounded-xl mb-3 flex-row items-center justify-between",
                      isDark ? "bg-gray-800" : "bg-white"
                    )}>
                      <View>
                        <Text className={cn("font-semibold", isDark ? "text-white" : "text-gray-900")}>{f.name}</Text>
                        <Text className={cn("text-xs opacity-70", isDark ? "text-white" : "text-gray-600")}>{f.email}</Text>
                      </View>
                      <Pressable
                        onPress={() => handleQuickAddFavorite(f)}
                        className="bg-green-500 px-4 py-2 rounded-lg"
                      >
                        <Text className="text-white font-semibold">Add</Text>
                      </Pressable>
                    </View>
                  ))}
              </Animated.View>
            )}

            {/* Recent Rides */}
            <Animated.View entering={FadeInUp.delay(500)} className="mb-6">
              <Text className={cn(
                "text-lg font-bold mb-3",
                isDark ? "text-white" : "text-gray-900"
              )}>
                📊 Recent Rides
              </Text>
              
              {rideHistory.slice(0, 5).map((ride) => (
                <View key={ride.id} className={cn(
                  "p-4 rounded-xl mb-3",
                  isDark ? "bg-gray-800" : "bg-white"
                )}>
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1">
                      <Text className={cn(
                        "font-medium",
                        isDark ? "text-white" : "text-gray-900"
                      )}>
                        {ride.riderName}
                      </Text>
                      <Text className={cn(
                        "text-sm opacity-70",
                        isDark ? "text-white" : "text-gray-600"
                      )}>
                        {ride.date.toLocaleDateString()} • {ride.distance.toFixed(1)} miles
                      </Text>
                    </View>
                    <Text className="text-green-500 font-bold">
                      +${ride.amount.toFixed(2)}
                    </Text>
                  </View>
                </View>
              ))}
            </Animated.View>
          </>
        ) : (
          /* ShareRide Tab Content */
          <View className="items-center justify-center py-20">
            <Ionicons name="people-outline" size={64} color="#9CA3AF" />
            <Text className={cn(
              "text-xl font-medium mt-4",
              isDark ? "text-white" : "text-gray-900"
            )}>
              ShareRide Coming Soon!
            </Text>
            <Text className={cn(
              "text-center text-sm opacity-70 mt-2",
              isDark ? "text-white" : "text-gray-600"
            )}>
              Split ride costs with friends when you travel together
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Favorite Rider via friends/search */}
      <AddFavoriteRiderModal
        visible={showAddFavoriteModal}
        onClose={() => setShowAddFavoriteModal(false)}
        isDark={isDark}
        onAddFavorite={(user: User) => {
          handleQuickAddFavorite(user);
          setShowAddFavoriteModal(false);
        }}
      />
    </View>
  );
}