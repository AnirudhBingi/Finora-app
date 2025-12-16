import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { RouteProps, RootStackParamList } from '../types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from '../components/UIComponents';
import { useRideLoggerStore } from '../state/useRideLoggerStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { formatSafe } from '../utils/dateSafe';
import TopBar from '../components/TopBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function RideDetailsScreen() {
  const route = useRoute<RouteProps<'RideDetails'>>();
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { rideHistory, activeRides, favoriteRiders } = useRideLoggerStore();
  const { expenses } = useSharedExpenseStore();
  const { friends } = useFriendsStore();
  const insets = useSafeAreaInsets();

  // First check expenses (rides stored as expenses with isRideShare flag)
  const expenseRide = expenses.find((e) => e.id === route.params.rideId && e.isRideShare);
  
  // Fallback to rideHistory/activeRides for active tracking rides
  const historyRide = rideHistory.find((r) => r.id === route.params.rideId);
  const activeRide = activeRides.find((r) => r.id === route.params.rideId);
  
  // Use expense if found, otherwise use tracked ride
  const ride = expenseRide || historyRide || activeRide;

  if (!ride) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar variant="screen" title="Ride Details" />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
          <Text style={{ color: colors.textSecondary, fontSize: 16, marginBottom: 8 }}>Ride not found</Text>
          <Text style={{ color: colors.textTertiary, fontSize: 14, textAlign: 'center' }}>
            This ride may have been deleted or doesn't exist.
          </Text>
        </View>
      </View>
    );
  }

  // Handle expense-based ride
  if (expenseRide) {
    const rideDetails = expenseRide.rideDetails;
    const passengerIds = expenseRide.splitBetween || [];
    const passengers = friends.filter(f => passengerIds.includes(f.id));
    
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar variant="screen" title="Ride Details" />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 24,
            paddingBottom: Math.max(140, (insets?.bottom || 0) + 120),
          }}
          showsVerticalScrollIndicator={false}
        >
          <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 16 }}>
              Ride Summary
            </Text>
            
            <View style={{ marginBottom: 12 }}>
              <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 24, marginBottom: 4 }}>
                {expenseRide.title}
              </Text>
              {expenseRide.description && (
                <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
                  {expenseRide.description}
                </Text>
              )}
            </View>

            {rideDetails?.fromLocation && rideDetails?.toLocation && (
              <View style={{ marginBottom: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                  <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, fontSize: 14, marginLeft: 8 }}>
                    {rideDetails.fromLocation} → {rideDetails.toLocation}
                  </Text>
                </View>
              </View>
            )}

            <View style={{ marginBottom: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 4 }}>Date</Text>
              <Text style={{ color: colors.textPrimary, fontSize: 16 }}>
                {formatSafe(expenseRide.date, 'MMM dd, yyyy h:mm a')}
              </Text>
            </View>

            {rideDetails?.distance && (
              <View style={{ marginBottom: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 4 }}>Distance</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 16 }}>
                  {rideDetails.distance.toFixed(1)} miles
                </Text>
              </View>
            )}

            {rideDetails?.rate && (
              <View style={{ marginBottom: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 4 }}>Rate</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 16 }}>
                  ${rideDetails.rate.toFixed(2)}
                  {rideDetails.type === 'per_mile' ? '/mile' : ' fixed'}
                </Text>
              </View>
            )}

            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 4 }}>Total Amount</Text>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 24 }}>
                ${expenseRide.amount.toFixed(2)}
              </Text>
            </View>

            {passengers.length > 0 && (
              <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 8 }}>Passengers</Text>
                {passengers.map(passenger => (
                  <Text key={passenger.id} style={{ color: colors.textPrimary, fontSize: 16, marginBottom: 4 }}>
                    • {passenger.name}
                  </Text>
                ))}
              </View>
            )}
          </BoldCard>

          <BoldCard color={colors.surface}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
              Actions
            </Text>
            <Pressable
              onPress={() => navigation.navigate('ExpenseDetail', { expenseId: expenseRide.id })}
              style={{
                padding: 12,
                borderRadius: 8,
                backgroundColor: colors.primary,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '600' }}>
                View Full Details
              </Text>
            </Pressable>
          </BoldCard>
        </ScrollView>
      </View>
    );
  }

  // Handle tracked ride (from activeRides/rideHistory)
  const rider = favoriteRiders.find((r) => r.id === (ride as any).riderId);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar variant="screen" title="Ride Details" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120),
        }}
        showsVerticalScrollIndicator={false}
      >
        <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 }}>
            Ride Summary
          </Text>
          <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{rider?.name || 'Unknown Rider'}</Text>
          <Text style={{ color: colors.textSecondary, marginTop: 4 }}>
            Started: {formatSafe((ride as any).startTime, 'MMM dd, h:mm a')}
          </Text>
          {historyRide && (
            <>
              <Text style={{ color: colors.textSecondary }}>
                Ended: {formatSafe(historyRide.endTime, 'MMM dd, h:mm a')}
              </Text>
              <Text style={{ color: colors.textSecondary, marginTop: 4 }}>
                Distance: {historyRide.distance.toFixed(1)} miles
              </Text>
              <Text style={{ color: colors.textSecondary }}>
                Rate: ${historyRide.rate.toFixed(2)}
                {historyRide.rateType === 'per_mile' ? '/mile' : ''}
              </Text>
              <Text style={{ color: colors.textPrimary, fontWeight: '700', marginTop: 8 }}>
                ${historyRide.amount.toFixed(2)}
              </Text>
            </>
          )}
        </BoldCard>
      </ScrollView>
    </View>
  );
}
