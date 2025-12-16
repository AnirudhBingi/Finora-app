/**
 * Location Message Bubble
 * 
 * Rich preview bubble for shared locations in chat messages.
 * Shows location icon, coordinates, and "Open Maps" button.
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export interface LocationData {
  latitude: number;
  longitude: number;
  url: string;
}

interface LocationMessageBubbleProps {
  location: LocationData;
  isOwnMessage?: boolean;
  onPress?: () => void;
}

export default function LocationMessageBubble({
  location,
  isOwnMessage = false,
  onPress,
}: LocationMessageBubbleProps) {
  const { colors, isDark } = useTheme();

  const handleOpenMaps = async () => {
    try {
      const canOpen = await Linking.canOpenURL(location.url);
      if (canOpen) {
        await Linking.openURL(location.url);
      } else {
        // Fallback: try with different map apps
        const appleMapsUrl = `http://maps.apple.com/?ll=${location.latitude},${location.longitude}`;
        const canOpenApple = await Linking.canOpenURL(appleMapsUrl);
        if (canOpenApple) {
          await Linking.openURL(appleMapsUrl);
        } else {
          Alert.alert(
            'Unable to Open Maps',
            'Please install Google Maps or Apple Maps to view this location.'
          );
        }
      }
    } catch (error) {
      console.error('Failed to open maps:', error);
      Alert.alert('Error', 'Unable to open maps. Please try again.');
    }
  };

  // Format coordinates for display
  const formatCoordinates = () => {
    return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: isOwnMessage
            ? 'rgba(255,255,255,0.15)'
            : isDark
            ? 'rgba(255,255,255,0.1)'
            : 'rgba(0,0,0,0.05)',
          borderColor: isOwnMessage
            ? 'rgba(255,255,255,0.3)'
            : colors.border,
        },
      ]}
      onPress={onPress || handleOpenMaps}
      activeOpacity={0.7}
    >
      {/* Location Icon */}
      <View
        style={[
          styles.iconContainer,
          {
            backgroundColor: isOwnMessage
              ? 'rgba(255,255,255,0.2)'
              : colors.primary + '20',
          },
        ]}
      >
        <Ionicons
          name="location"
          size={32}
          color={isOwnMessage ? '#FFFFFF' : colors.primary}
        />
      </View>

      {/* Location Info */}
      <View style={styles.infoContainer}>
        <Text
          style={[
            styles.locationLabel,
            {
              color: isOwnMessage
                ? '#FFFFFF'
                : isDark
                ? '#F9FAFB'
                : '#111827',
            },
          ]}
        >
          📍 My Location
        </Text>
        <Text
          style={[
            styles.coordinates,
            {
              color: isOwnMessage
                ? 'rgba(255,255,255,0.8)'
                : isDark
                ? '#9CA3AF'
                : '#6B7280',
            },
          ]}
          numberOfLines={1}
        >
          {formatCoordinates()}
        </Text>
      </View>

      {/* Open Maps Button */}
      <TouchableOpacity
        style={[
          styles.openButton,
          {
            backgroundColor: isOwnMessage
              ? 'rgba(255,255,255,0.25)'
              : colors.primary,
          },
        ]}
        onPress={handleOpenMaps}
        activeOpacity={0.8}
      >
        <Ionicons
          name="map-outline"
          size={18}
          color={isOwnMessage ? '#FFFFFF' : colors.textInverse}
          style={{ marginRight: 6 }}
        />
        <Text
          style={[
            styles.openButtonText,
            {
              color: isOwnMessage ? '#FFFFFF' : colors.textInverse,
            },
          ]}
        >
          Open Maps
        </Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 6,
    borderWidth: 1,
    minWidth: 280,
    maxWidth: '85%',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContainer: {
    flex: 1,
    marginRight: 8,
  },
  locationLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  coordinates: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  openButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  openButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

