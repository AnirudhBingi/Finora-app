import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';
import { rideshareService } from '../services/facade/rideshareService';

interface GPSTrackingStatusProps {
  rideId?: string;
  onStartTracking?: () => void;
  onStopTracking?: () => void;
  onConfigPress?: () => void;
}

export default function GPSTrackingStatus({ 
  rideId, 
  onStartTracking, 
  onStopTracking, 
  onConfigPress 
}: GPSTrackingStatusProps) {
  const { colors, isDark } = useTheme();
  const [isTracking, setIsTracking] = useState(false);
  const [status, setStatus] = useState({
    waypointsCount: 0,
    totalDistance: 0,
    duration: 0,
    backgroundEnabled: false,
  });
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    // Check initial tracking status
    const currentStatus = rideshareService.gps.getStatus();
    setIsTracking(currentStatus.isTracking);
    setStatus({
      waypointsCount: currentStatus.waypointsCount,
      totalDistance: currentStatus.totalDistance,
      duration: currentStatus.duration,
      backgroundEnabled: currentStatus.backgroundEnabled,
    });

    // Set up interval to update status
    const interval = setInterval(() => {
      const newStatus = rideshareService.gps.getStatus();
      setIsTracking(newStatus.isTracking);
      setStatus({
        waypointsCount: newStatus.waypointsCount,
        totalDistance: newStatus.totalDistance,
        duration: newStatus.duration,
        backgroundEnabled: newStatus.backgroundEnabled,
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isTracking) {
      // Start pulsing animation
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();

      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isTracking]);

  const formatDistance = (meters: number): string => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  };

  const formatDuration = (milliseconds: number): string => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}:${(minutes % 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
    }
    return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`;
  };

  const handleToggleTracking = async () => {
    if (isTracking) {
      if (onStopTracking) {
        onStopTracking();
      }
      await rideshareService.gps.stopRouteTracking();
    } else {
      if (rideId && onStartTracking) {
        onStartTracking();
        await rideshareService.gps.startRouteTracking(rideId);
      }
    }
  };

  return (
    <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <Ionicons 
              name={isTracking ? "location" : "location-outline"} 
              size={20} 
              color={isTracking ? colors.success : colors.textSecondary} 
            />
          </Animated.View>
          <View style={{ flexDirection: 'column', gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                GPS Tracking
              </Text>
              {isTracking && (
                <View style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.success,
                }} />
              )}
            </View>
            {isTracking && status.backgroundEnabled && (
              <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                Background tracking enabled
              </Text>
            )}
          </View>
        </View>
        
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {onConfigPress && (
            <Pressable
              onPress={onConfigPress}
              style={{
                padding: 8,
                borderRadius: 8,
                backgroundColor: colors.surfaceVariant,
              }}
            >
              <Ionicons name="settings-outline" size={16} color={colors.textSecondary} />
            </Pressable>
          )}
          
          <Pressable
            onPress={handleToggleTracking}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 8,
              backgroundColor: isTracking ? colors.error : colors.primary,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
              {isTracking ? 'Stop' : 'Start'}
            </Text>
          </Pressable>
        </View>
      </View>

      {isTracking ? (
        <View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary }}>
                {status.waypointsCount}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Waypoints</Text>
            </View>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary }}>
                {formatDistance(status.totalDistance)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Distance</Text>
            </View>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary }}>
                {formatDuration(status.duration)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Duration</Text>
            </View>
          </View>
          
          <View style={{
            height: 4,
            backgroundColor: colors.surfaceVariant,
            borderRadius: 2,
            overflow: 'hidden',
          }}>
            <View style={{
              height: 4,
              width: '100%',
              backgroundColor: colors.success,
              borderRadius: 2,
            }} />
          </View>
        </View>
      ) : (
        <View style={{ alignItems: 'center', paddingVertical: 12 }}>
          <Ionicons name="location-outline" size={32} color={colors.textSecondary} />
          <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
            GPS tracking is not active
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
            Start tracking to record your route
          </Text>
        </View>
      )}
    </BoldCard>
  );
}
