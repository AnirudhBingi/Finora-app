import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { RouteProps } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from '../components/UIComponents';
import { useRideLoggerStore } from '../state/useRideLoggerStore';
import { formatSafe } from '../utils/dateSafe';
import TopBar from '../components/TopBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function RideDetailsScreen() {
  const route = useRoute<RouteProps<'RideDetails'>>();
  const { colors } = useTheme();
  const { rideHistory, activeRides, favoriteRiders } = useRideLoggerStore();
  const insets = useSafeAreaInsets();

  const historyRide = rideHistory.find((r) => r.id === route.params.rideId);
  const activeRide = activeRides.find((r) => r.id === route.params.rideId);
  const ride = historyRide ?? activeRide;

  if (!ride) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar variant="screen" title="Ride Details" />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
          <Text style={{ color: colors.textSecondary }}>Ride not found</Text>
        </View>
      </View>
    );
  }

  const rider = favoriteRiders.find((r) => r.id === ride.riderId);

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
            Started: {formatSafe(ride.startTime, 'MMM dd, h:mm a')}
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
