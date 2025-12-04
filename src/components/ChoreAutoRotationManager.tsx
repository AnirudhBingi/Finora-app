import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Switch, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';
import { choresService, type AutoRotationConfig, type RotationStrategy } from '../services/facade/choresService';

interface ChoreAutoRotationManagerProps {
  groupId: string;
  onClose: () => void;
}

export default function ChoreAutoRotationManager({ groupId, onClose }: ChoreAutoRotationManagerProps) {
  const { colors, isDark } = useTheme();
  const [config, setConfig] = useState<AutoRotationConfig>(choresService.rotation.getDefaultConfig() as AutoRotationConfig);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load existing config for this group
    const groupConfig = choresService.rotation.getGroupConfig(groupId);
    setConfig(groupConfig);
  }, [groupId]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await choresService.rotation.updateGroupConfig(groupId, config);
      Alert.alert('Success', 'Auto-rotation settings saved!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save settings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunNow = async () => {
    setLoading(true);
    try {
      await choresService.rotation.autoRotateGroupChores(groupId, config);
      Alert.alert('Success', 'Auto-rotation completed! Check your chores.');
    } catch (error) {
      Alert.alert('Error', 'Failed to run auto-rotation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const updateStrategyWeight = (strategyType: string, weight: number) => {
    setConfig((prev: AutoRotationConfig) => ({
      ...prev,
      strategies: (prev.strategies || []).map((s: RotationStrategy) => 
        s.type === strategyType ? { ...s, weight } : s
      ),
    }));
  };

  const updateThreshold = (key: keyof AutoRotationConfig, value: number) => {
    setConfig((prev: AutoRotationConfig) => ({
      ...prev,
      [key]: value,
    }));
  };

  return (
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
          Auto-Rotation Settings
        </Text>
        <Pressable onPress={onClose} style={{ padding: 8 }}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
        {/* Enable/Disable */}
        <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                Enable Auto-Rotation
              </Text>
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                Automatically assign chores based on fairness and workload
              </Text>
            </View>
            <Switch
              value={config.enabled}
              onValueChange={(value) => setConfig((prev: AutoRotationConfig) => ({ ...prev, enabled: value }))}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={config.enabled ? '#fff' : colors.textSecondary}
            />
          </View>
        </BoldCard>

        {config.enabled && (
          <>
            {/* Rotation Interval */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Rotation Interval
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(['daily', 'weekly', 'monthly'] as const).map((interval) => (
                  <Pressable
                    key={interval}
                    onPress={() => setConfig((prev: AutoRotationConfig) => ({ ...prev, rotationInterval: interval }))}
                    style={{
                      flex: 1,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 8,
                      backgroundColor: config.rotationInterval === interval ? colors.primary : colors.surfaceVariant,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{
                      color: config.rotationInterval === interval ? '#fff' : colors.textPrimary,
                      fontWeight: '600',
                      textTransform: 'capitalize',
                    }}>
                      {interval}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </BoldCard>

            {/* Strategy Weights */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Rotation Strategies
              </Text>
              {(config.strategies || []).map((strategy: RotationStrategy) => (
                <View key={strategy.type} style={{ marginBottom: 16 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textPrimary, textTransform: 'capitalize' }}>
                      {strategy.type.replace('_', ' ')}
                    </Text>
                    <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                      {Math.round(strategy.weight * 100)}%
                    </Text>
                  </View>
                  <View style={{ height: 4, backgroundColor: colors.surfaceVariant, borderRadius: 2 }}>
                    <View style={{
                      height: 4,
                      width: `${strategy.weight * 100}%`,
                      backgroundColor: colors.primary,
                      borderRadius: 2,
                    }} />
                  </View>
                </View>
              ))}
            </BoldCard>

            {/* Thresholds */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Rotation Thresholds
              </Text>
              
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textPrimary, marginBottom: 8 }}>
                  Fairness Priority: {Math.round((config.fairnessThreshold ?? 0.5) * 100)}%
                </Text>
                <View style={{ height: 4, backgroundColor: colors.surfaceVariant, borderRadius: 2 }}>
                  <View style={{
                    height: 4,
                    width: `${(config.fairnessThreshold ?? 0.5) * 100}%`,
                    backgroundColor: colors.success,
                    borderRadius: 2,
                  }} />
                </View>
              </View>

              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textPrimary, marginBottom: 8 }}>
                  Workload Consideration: {Math.round((config.workloadThreshold ?? 0.5) * 100)}%
                </Text>
                <View style={{ height: 4, backgroundColor: colors.surfaceVariant, borderRadius: 2 }}>
                  <View style={{
                    height: 4,
                    width: `${(config.workloadThreshold ?? 0.5) * 100}%`,
                    backgroundColor: colors.warning,
                    borderRadius: 2,
                  }} />
                </View>
              </View>

              <View>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textPrimary, marginBottom: 8 }}>
                  Preference Weight: {Math.round((config.preferenceWeight ?? 0.3) * 100)}%
                </Text>
                <View style={{ height: 4, backgroundColor: colors.surfaceVariant, borderRadius: 2 }}>
                  <View style={{
                    height: 4,
                    width: `${(config.preferenceWeight ?? 0.3) * 100}%`,
                    backgroundColor: colors.primary,
                    borderRadius: 2,
                  }} />
                </View>
              </View>
            </BoldCard>

            {/* Action Buttons */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={handleRunNow}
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
                  {loading ? 'Running...' : 'Run Now'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSave}
                disabled={loading}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 8,
                  backgroundColor: colors.success,
                  alignItems: 'center',
                  opacity: loading ? 0.6 : 1,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>
                  {loading ? 'Saving...' : 'Save Settings'}
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
