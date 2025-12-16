/**
 * Offline Indicator Component
 * 
 * Displays a banner when the app is offline.
 * 
 * @module components/OfflineIndicator
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNetworkStatus } from '../utils/networkStatus';
import { useTheme } from '../context/ThemeContext';

export function OfflineIndicator() {
  const { isOnline } = useNetworkStatus();
  const { colors, isDark } = useTheme();

  if (isOnline) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.error || '#EF4444',
        },
      ]}
    >
      <Ionicons name="cloud-offline" size={16} color="#FFFFFF" />
      <Text style={styles.text}>No internet connection</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 8,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

