import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Switch, Alert, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';
import { rideshareService } from '../services/facade/rideshareService';
import type { TrackingConfig } from '../services/facade/rideshareService';

interface GPSConfigurationModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function GPSConfigurationModal({ visible, onClose }: GPSConfigurationModalProps) {
  const { colors, isDark } = useTheme();
  const [config, setConfig] = useState<TrackingConfig>(rideshareService.gps.getConfig());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      setConfig(rideshareService.gps.getConfig());
    }
  }, [visible]);

  const handleSave = () => {
    setLoading(true);
    try {
      rideshareService.gps.updateConfig(config);
      Alert.alert('Success', 'GPS tracking settings saved!');
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Failed to save settings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const updateConfig = (key: keyof TrackingConfig, value: any) => {
    setConfig((prev: TrackingConfig) => ({
      ...prev,
      [key]: value,
    }));
  };

  const getAccuracyDescription = (enableHighAccuracy: boolean): string => {
    return enableHighAccuracy 
      ? 'Best accuracy, higher battery usage'
      : 'Balanced accuracy and battery usage';
  };

  const getDistanceFilterDescription = (distance: number): string => {
    if (distance <= 1) return 'Very sensitive (1m)';
    if (distance <= 5) return 'Sensitive (5m)';
    if (distance <= 10) return 'Moderate (10m)';
    if (distance <= 25) return 'Less sensitive (25m)';
    return 'Low sensitivity (50m+)';
  };

  const getTimeIntervalDescription = (interval: number): string => {
    if (interval <= 500) return 'Very frequent (0.5s)';
    if (interval <= 1000) return 'Frequent (1s)';
    if (interval <= 2000) return 'Moderate (2s)';
    if (interval <= 5000) return 'Less frequent (5s)';
    return 'Infrequent (10s+)';
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Header */}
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
            GPS Tracking Settings
          </Text>
          <Pressable onPress={onClose} style={{ padding: 8 }}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          {/* Simple setting: High Accuracy */}
          <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                  High Accuracy
                </Text>
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                  {getAccuracyDescription(config.enableHighAccuracy)}
                </Text>
              </View>
              <Switch
                value={config.enableHighAccuracy}
                onValueChange={(value) => updateConfig('enableHighAccuracy', value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={config.enableHighAccuracy ? '#fff' : colors.textSecondary}
              />
            </View>
          </BoldCard>

          {/* Simple setting: Background Tracking */}
          <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                  Background Tracking
                </Text>
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                  Continue tracking when app is backgrounded (requires permission)
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2, fontStyle: 'italic' }}>
                  Note: May pause when app is fully closed. Full background support requires additional setup.
                </Text>
              </View>
              <Switch
                value={config.enableBackgroundTracking}
                onValueChange={(value) => updateConfig('enableBackgroundTracking', value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={config.enableBackgroundTracking ? '#fff' : colors.textSecondary}
              />
            </View>
          </BoldCard>
          {/* Advanced options removed from UI for simplicity */}

          {/* Action Buttons */}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable
              onPress={onClose}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 8,
                backgroundColor: colors.surfaceVariant,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSave}
              disabled={loading}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 8,
                backgroundColor: colors.primary,
                alignItems: 'center',
                opacity: loading ? 0.6 : 1,
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '600' }}>
                {loading ? 'Saving...' : 'Save Settings'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
