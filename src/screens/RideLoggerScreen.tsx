import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, Alert, Modal, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useRideLoggerStore } from '../state/useRideLoggerStore';
import { useUIStore } from '../state/useUIStore';
import Animated, { FadeInUp } from 'react-native-reanimated';
import * as Location from 'expo-location';
import { User } from '../types';
import type { FavoriteRider } from '../state/useRideLoggerStore';
import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import GPSTrackingStatus from '../components/GPSTrackingStatus';
import GPSConfigurationModal from '../components/GPSConfigurationModal';
import { format } from 'date-fns/format';
import { formatSafe } from '../utils/dateSafe';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function RideLoggerScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { colors, isDark } = useTheme();
  const { addExpense } = useSharedExpenseStore();
  const { 
    activeRides, 
    rideHistory, 
    favoriteRiders, 
    startRide, 
    stopRide, 
    addFavoriteRider,
    removeFavoriteRider,
    getRideStats,
    syncError,
    clearSyncError,
  } = useRideLoggerStore();
  
  const [showAddRiderModal, setShowAddRiderModal] = useState(false);
  const [showGPSConfigModal, setShowGPSConfigModal] = useState(false);
  const [newRider, setNewRider] = useState({
    name: '',
    rate: '',
    rateType: 'fixed' as 'fixed' | 'per_mile',
    commonDestination: ''
  });
  
  const userId = currentUser?.id || '';
  const rideStats = getRideStats(userId);
  const { showBanner } = useUIStore();

  useEffect(() => {
    if (syncError) {
      const contextPrefix = syncError.context ? `${syncError.context.replace(/([A-Z])/g, ' $1').trim()}: ` : '';
      showBanner({
        type: 'error',
        message: `${contextPrefix}${syncError.message}`,
      });
      clearSyncError();
    }
  }, [syncError, showBanner, clearSyncError]);

  // Request location permissions on mount
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          showBanner({ type: "warning", message: "Location permission needed for ride tracking" });
        }
      } catch (error) {
        console.error('Location permission error:', error);
      }
    })();
  }, []);

  // Subscribe to realtime rides only while this screen is focused
  useFocusEffect(
    React.useCallback(() => {
      if (!userId) return () => {};
      const unsub = useRideLoggerStore.getState().subscribeToRealtimeRides(userId);
      return () => {
        try { unsub?.(); } catch {}
        try { useRideLoggerStore.getState().stopRealtimeRides(); } catch {}
      };
    }, [userId])
  );

  // Calculate distance using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const handleQuickRideLog = async (riderId: string, isFixedRate: boolean) => {
    if (isFixedRate) {
      const rider = favoriteRiders.find(r => r.id === riderId);
      if (!rider) return;

      // ✅ FIXED: For rideshare, driver should NOT be in splitBetween
      // The full amount is owed to the driver by the passenger
      const expense = {
        id: Date.now().toString(),
        createdBy: userId,
        title: `🚗 Ride - ${rider.name}`,
        description: `Fixed rate to ${rider.commonDestination || 'destination'}`,
        amount: rider.rate,
        currency: 'USD',
        category: 'transportation' as const,
        paidBy: userId,
        splitBetween: [riderId], // Only passenger, not driver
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
      
      // ✅ REMOVED: No separate income entry needed - the balance system handles driver's earnings
      // When passenger pays, the balance will reflect the payment
      
      const riderUser = friends.find(f => f.id === riderId);
      if (riderUser) {
        try {
          await advancedFeaturesService.notifications.sendSplitRequestNotification(
            riderId,
            currentUser?.name || 'Someone',
            expense.title,
            expense.amount,
            expense.amount,
            expense.id
          );
        } catch (error) {
          console.warn('Notification error:', error);
        }
      }
      
      showBanner({ 
        type: "success", 
        message: `Ride logged! ${rider.name} owes you $${rider.rate.toFixed(2)}. Balance tracked in Billchop.` 
      });
    } else {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          showBanner({ type: "error", message: "Location permission required" });
          return;
        }
        const location = await Location.getCurrentPositionAsync({});
        startRide(riderId, {
          startLocation: location.coords,
          startTime: new Date(),
          rate: favoriteRiders.find(r => r.id === riderId)?.rate || 0.5,
          rateType: 'per_mile'
        });
        showBanner({ type: "info", message: "GPS tracking started" });
      } catch (error) {
        showBanner({ type: "error", message: "Could not start GPS tracking" });
      }
    }
  };

  const handleStopRide = async (rideId: string) => {
    try {
      const ride = activeRides.find(r => r.id === rideId);
      if (!ride) return;

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const distance = calculateDistance(
        ride.startLocation.latitude,
        ride.startLocation.longitude,
        location.coords.latitude,
        location.coords.longitude
      );

      if (distance < 0.1) {
        showBanner({ type: "warning", message: "Distance too short for ride" });
        return;
      }

      const totalAmount = distance * ride.rate;
      const rider = favoriteRiders.find(r => r.id === ride.riderId);

      stopRide(rideId, {
        endLocation: location.coords,
        endTime: new Date(),
        distance,
        totalAmount
      });

      // ✅ FIXED: For rideshare, driver should NOT be in splitBetween
      // The full amount is owed to the driver by the passenger
      const expense = {
        id: Date.now().toString(),
        createdBy: userId,
        title: `🚗 Ride - ${rider?.name || 'Unknown'}`,
        description: `${distance.toFixed(1)} miles @ $${ride.rate.toFixed(2)}/mile`,
        amount: totalAmount,
        currency: 'USD',
        category: 'transportation' as const,
        paidBy: userId,
        splitBetween: [ride.riderId], // Only passenger, not driver
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        isRideShare: true,
        rideDetails: {
          type: 'per_mile' as const,
          distance,
          duration: (new Date().getTime() - ride.startTime.getTime()) / 1000 / 60,
          rate: ride.rate,
          startLocation: ride.startLocation,
          endLocation: location.coords
        }
      };

      addExpense(expense);
      
      // ✅ REMOVED: No separate income entry needed - the balance system handles driver's earnings
      // When passenger pays, the balance will reflect the payment
      
      const riderUser = friends.find(f => f.id === ride.riderId);
      if (riderUser) {
        try {
          await advancedFeaturesService.notifications.sendSplitRequestNotification(
            ride.riderId,
            currentUser?.name || 'Someone',
            expense.title,
            totalAmount,
            totalAmount,
            expense.id
          );
        } catch (error) {
          console.warn('Notification error:', error);
        }
      }
      
      showBanner({ 
        type: "success", 
        message: `Ride completed! ${rider?.name || 'Rider'} owes you $${totalAmount.toFixed(2)}. Balance tracked in Billchop.` 
      });
    } catch (error) {
      showBanner({ type: "error", message: "Could not complete ride" });
    }
  };

  const handleAddRider = () => {
    if (!newRider.name || !newRider.rate) {
      Alert.alert('Missing Info', 'Please enter rider name and rate');
      return;
    }

    const rider: FavoriteRider = {
      id: Date.now().toString(),
      name: newRider.name,
      rate: parseFloat(newRider.rate),
      rateType: newRider.rateType,
      isActive: true,
      commonDestination: newRider.commonDestination,
      totalRides: 0,
      totalEarnings: 0,
      createdAt: new Date(),
      ownerId: currentUser?.id,
      avatar: undefined,
    };

    addFavoriteRider(rider);
    setNewRider({ name: '', rate: '', rateType: 'fixed', commonDestination: '' });
    setShowAddRiderModal(false);
    showBanner({ type: "success", message: "Rider added successfully!" });
  };

  const handleRemoveRider = (riderId: string) => {
    Alert.alert(
      'Remove Rider',
      'Are you sure you want to remove this rider?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            removeFavoriteRider(riderId);
            showBanner({ type: "success", message: "Rider removed" });
          }
        }
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Ride Logger"
        subtitle="Track rides & split costs"
      />

      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ 
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120)
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Overview */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          <Animated.View entering={FadeInUp} style={{ flex: 1 }}>
            <BoldCard color={colors.surface}>
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.success }}>
                  ${rideStats.totalEarnings.toFixed(2)}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                  Total Earnings
                </Text>
              </View>
            </BoldCard>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(100)} style={{ flex: 1 }}>
            <BoldCard color={colors.surface}>
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.primary }}>
                  {rideStats.totalRides}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                  Total Rides
                </Text>
              </View>
            </BoldCard>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(200)} style={{ flex: 1 }}>
            <BoldCard color={colors.surface}>
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.warning }}>
                  {rideStats.totalMiles.toFixed(1)}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                  Miles
                </Text>
              </View>
            </BoldCard>
          </Animated.View>
        </View>

        {/* GPS Tracking Status */}
        <GPSTrackingStatus
          rideId={activeRides[0]?.id}
          onStartTracking={() => {}}
          onStopTracking={() => {}}
          onConfigPress={() => setShowGPSConfigModal(true)}
        />

        {/* Active Rides */}
        {activeRides.length > 0 && (
          <Animated.View entering={FadeInUp.delay(300)} style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="navigate" size={20} color={colors.primary} />
              <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginLeft: 8 }}>
                Active Rides
              </Text>
            </View>
            {activeRides.map((ride, index) => {
              const rider = favoriteRiders.find(r => r.id === ride.riderId);
              return (
                <BoldCard key={ride.id} color={colors.surface} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                        {rider?.name || 'Unknown Rider'}
                      </Text>
                      <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                        Started: {formatSafe(ride.startTime, 'h:mm a')}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                        Rate: ${ride.rate.toFixed(2)}/mile
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleStopRide(ride.id)}
                      style={{
                        paddingHorizontal: 20,
                        paddingVertical: 10,
                        borderRadius: 8,
                        backgroundColor: colors.error,
                      }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '600' }}>Stop</Text>
                    </Pressable>
                  </View>
                </BoldCard>
              );
            })}
          </Animated.View>
        )}

        {/* Quick Actions */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title="Add Rider"
              icon="person-add"
              variant="primary"
              size="medium"
              fullWidth
              onPress={() => setShowAddRiderModal(true)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title="History"
              icon="time"
              variant="secondary"
              size="medium"
              fullWidth
              onPress={() => {
                // Navigate to history or show history modal
                Alert.alert('History', `Total rides: ${rideHistory.length}`);
              }}
            />
          </View>
        </View>

        {/* Favorite Riders */}
        <View style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="people" size={20} color={colors.primary} />
              <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginLeft: 8 }}>
                Favorite Riders
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                onPress={() => navigation.navigate('AddFriend', { addAsFavoriteRider: true })}
                style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: colors.primary + '20' }}
              >
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Add Friend</Text>
              </Pressable>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                {favoriteRiders.length} riders
              </Text>
            </View>
          </View>

          {favoriteRiders.length === 0 ? (
            <BoldCard color={colors.surface}>
              <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                <Ionicons name="car-outline" size={48} color={colors.textSecondary} />
                <Text style={{ fontSize: 16, fontWeight: '500', color: colors.textPrimary, marginTop: 12 }}>
                  No Favorite Riders
                </Text>
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
                  Add riders from your friends list
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('AddFriend', { addAsFavoriteRider: true })}
                  style={{ marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.primary }}
                >
                  <Text style={{ color: '#fff', fontWeight: '600' }}>Add Friend</Text>
                </Pressable>
              </View>
            </BoldCard>
          ) : (
            // If no favorites, suggest from friends list
            (favoriteRiders.length === 0 && friends.length > 0 ? friends.map((friend, index) => ({
              id: friend.id,
              name: friend.name,
              rate: 0.5,
              rateType: 'per_mile' as const,
              commonDestination: ''
            })) : favoriteRiders).map((rider, index) => (
              <Animated.View key={rider.id} entering={FadeInUp.delay(index * 50)}>
                <BoldCard color={colors.surface} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                        {rider.name}
                      </Text>
                      <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                        ${rider.rate.toFixed(2)}{rider.rateType === 'fixed' ? ' fixed' : ' per mile'}
                      </Text>
                      {rider.commonDestination && (
                        <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                          📍 {rider.commonDestination}
                        </Text>
                      )}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {favoriteRiders.find(fr => fr.id === rider.id) ? null : (
                        <Pressable
                          onPress={() => addFavoriteRider(rider as any)}
                          style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.success }}
                        >
                          <Text style={{ color: '#fff', fontWeight: '600', fontSize: 12 }}>Add</Text>
                        </Pressable>
                      )}
                      <Pressable
                        onPress={() => handleQuickRideLog(rider.id, rider.rateType === 'fixed')}
                        style={{
                          paddingHorizontal: 16,
                          paddingVertical: 8,
                          borderRadius: 8,
                          backgroundColor: colors.primary,
                        }}
                      >
                        <Text style={{ color: '#fff', fontWeight: '600', fontSize: 12 }}>
                          Log Ride
                        </Text>
                      </Pressable>
                      {favoriteRiders.find(fr => fr.id === rider.id) && (
                        <Pressable
                          onPress={() => handleRemoveRider(rider.id)}
                          style={{ padding: 8, borderRadius: 8, backgroundColor: colors.error + '20' }}
                        >
                          <Ionicons name="trash-outline" size={16} color={colors.error} />
                        </Pressable>
                      )}
                    </View>
                  </View>
                </BoldCard>
              </Animated.View>
            ))
          )}
        </View>

        {/* Recent History */}
        {rideHistory.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="time" size={20} color={colors.primary} />
              <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginLeft: 8 }}>
                Recent Rides
              </Text>
            </View>
            {rideHistory.slice(0, 5).map((ride, index) => (
              <BoldCard key={ride.id} color={colors.surface} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                      {favoriteRiders.find(r => r.id === ride.riderId)?.name || 'Unknown'}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                      {formatSafe(ride.endTime, 'MMM dd, h:mm a')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                      {ride.distance.toFixed(1)} miles
                    </Text>
                  </View>
                  <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.success }}>
                    ${ride.amount.toFixed(2)}
                  </Text>
                </View>
              </BoldCard>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add Rider Modal */}
      <Modal
        visible={showAddRiderModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary }}>
              Add Favorite Rider
            </Text>
            <Pressable onPress={() => setShowAddRiderModal(false)} style={{ padding: 8 }}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                Rider Name
              </Text>
              <TextInput
                value={newRider.name}
                onChangeText={(text) => setNewRider({ ...newRider, name: text })}
                placeholder="Enter rider name"
                placeholderTextColor={colors.textSecondary}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceVariant,
                  color: colors.textPrimary,
                  fontSize: 16,
                }}
              />
            </BoldCard>

            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                Rate Type
              </Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable
                  onPress={() => setNewRider({ ...newRider, rateType: 'fixed' })}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 8,
                    backgroundColor: newRider.rateType === 'fixed' ? colors.primary : colors.surfaceVariant,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ 
                    color: newRider.rateType === 'fixed' ? '#fff' : colors.textPrimary, 
                    fontWeight: '600' 
                  }}>
                    Fixed Rate
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setNewRider({ ...newRider, rateType: 'per_mile' })}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 8,
                    backgroundColor: newRider.rateType === 'per_mile' ? colors.primary : colors.surfaceVariant,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ 
                    color: newRider.rateType === 'per_mile' ? '#fff' : colors.textPrimary, 
                    fontWeight: '600' 
                  }}>
                    Per Mile
                  </Text>
                </Pressable>
              </View>
            </BoldCard>

            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                Rate Amount ($)
              </Text>
              <TextInput
                value={newRider.rate}
                onChangeText={(text) => setNewRider({ ...newRider, rate: text })}
                placeholder="0.00"
                placeholderTextColor={colors.textSecondary}
                keyboardType="decimal-pad"
                style={{
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceVariant,
                  color: colors.textPrimary,
                  fontSize: 16,
                }}
              />
            </BoldCard>

            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                Common Destination (Optional)
              </Text>
              <TextInput
                value={newRider.commonDestination}
                onChangeText={(text) => setNewRider({ ...newRider, commonDestination: text })}
                placeholder="e.g., Downtown, Office"
                placeholderTextColor={colors.textSecondary}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceVariant,
                  color: colors.textPrimary,
                  fontSize: 16,
                }}
              />
            </BoldCard>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={() => setShowAddRiderModal(false)}
                style={{
                  flex: 1,
                  padding: 16,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleAddRider}
                style={{
                  flex: 1,
                  padding: 16,
                  borderRadius: 8,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Add Rider</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* GPS Configuration Modal */}
      <GPSConfigurationModal
        visible={showGPSConfigModal}
        onClose={() => setShowGPSConfigModal(false)}
      />

      {/* No local Add Friend modal; direct navigation used */}
    </View>
  );
}
