import React from 'react';
import { View, Text } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { RouteProps } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from '../components/UIComponents';
import { useRideLoggerStore } from '../state/useRideLoggerStore';
import { format } from 'date-fns/format';

export default function RideDetailsScreen() {
  const route = useRoute<RouteProps<'RideDetails'>>();
  const { colors } = useTheme();
  const { rideHistory, activeRides, favoriteRiders } = useRideLoggerStore();
  const ride = [...activeRides, ...rideHistory].find(r => r.id === route.params.rideId);

  if (!ride) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <Text style={{ color: colors.textSecondary }}>Ride not found</Text>
      </View>
    );
  }

  const rider = favoriteRiders.find(r => r.id === ride.riderId);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: 16 }}>
      <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 }}>Ride Summary</Text>
        <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{rider?.name || 'Unknown Rider'}</Text>
        <Text style={{ color: colors.textSecondary, marginTop: 4 }}>Started: {format(new Date(ride.startTime), 'MMM dd, h:mm a')}</Text>
        {ride.endTime ? (
          <Text style={{ color: colors.textSecondary }}>Ended: {format(new Date(ride.endTime), 'MMM dd, h:mm a')}</Text>
        ) : null}
        <Text style={{ color: colors.textSecondary, marginTop: 4 }}>Distance: {ride.distance?.toFixed(1) ?? 0} miles</Text>
        <Text style={{ color: colors.textSecondary }}>Rate: ${ride.rate.toFixed(2)}{ride.rateType === 'per_mile' ? '/mile' : ''}</Text>
        {ride.totalAmount ? (
          <Text style={{ color: colors.textPrimary, fontWeight: '700', marginTop: 8 }}>${ride.totalAmount.toFixed(2)}</Text>
        ) : null}
      </BoldCard>
    </View>
  );
}
