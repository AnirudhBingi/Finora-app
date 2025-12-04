import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppIcon from './AppIcon';
import { useTheme } from '../context/ThemeContext';
import { useCashFlowAnalytics } from '../hooks/useCashFlowAnalytics';
import { getPresetColor } from '../utils/darkModeColors';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ROUTES } from '../constants/routes';
import { useEnhancedCurrencyService } from '../hooks/useEnhancedCurrencyService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface MoneyFlowCardProps {
  onPress: () => void;
  error?: string | null;
  onRetry?: () => void;
}

interface ActionableInsight {
  type: 'warning' | 'tip' | 'achievement';
  message: string;
  action?: {
    label: string;
    route: keyof RootStackParamList;
    params?: any;
  };
}

export const MoneyFlowCard: React.FC<MoneyFlowCardProps> = ({ onPress, error, onRetry }) => {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { cashFlowData, isLoading } = useCashFlowAnalytics();
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const enhancedCurrencyService = useEnhancedCurrencyService();

  const currencySymbol = enhancedCurrencyService?.getCurrencySymbol(cashFlowData?.currency || 'USD') || '$';
  const inflow = cashFlowData?.inflow.amount || 0;
  const outflow = cashFlowData?.outflow.amount || 0;
  const netFlow = cashFlowData?.netFlow.amount || 0;
  const inflowTrend = cashFlowData?.inflow.trend || 0;
  const outflowTrend = cashFlowData?.outflow.trend || 0;
  const netFlowTrend = cashFlowData?.netFlow.trend || 0;

  // Generate actionable insights based on cash flow data
  const actionableInsight = useMemo<ActionableInsight | null>(() => {
    if (!cashFlowData || isLoading) return null;

    // Negative net flow warning
    if (netFlow < 0) {
      const deficit = Math.abs(netFlow);
      return {
        type: 'warning',
        message: `Spending ${currencySymbol}${deficit.toFixed(0)} more than income this month`,
        action: {
          label: 'Review Budget',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialTab: 'budget' },
        },
      };
    }

    // High outflow trend warning
    if (outflowTrend > 20) {
      return {
        type: 'warning',
        message: `Spending increased ${outflowTrend.toFixed(0)}% vs last month`,
        action: {
          label: 'View Analytics',
          route: ROUTES.SMART_INSIGHTS,
        },
      };
    }

    // Positive net flow achievement
    if (netFlow > 0 && netFlowTrend > 10) {
      return {
        type: 'achievement',
        message: `Net flow improved ${netFlowTrend.toFixed(0)}% - great progress!`,
        action: {
          label: 'Set Goal',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialTab: 'goals' },
        },
      };
    }

    // Low spending tip
    if (outflow < inflow * 0.5 && personalExpenses.length > 5) {
      return {
        type: 'tip',
        message: 'You\'re saving well! Consider setting a financial goal',
        action: {
          label: 'Create Goal',
          route: ROUTES.PERSONAL_FINANCE,
          params: { selectedMode: 'local', initialTab: 'goals' },
        },
      };
    }

    return null;
  }, [cashFlowData, isLoading, currencySymbol, netFlow, outflowTrend, netFlowTrend, inflow, personalExpenses.length]);

  const styles = StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 0,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    title: {
      color: colors.textPrimary,
      fontSize: 16,
      fontWeight: '600',
    },
    content: {
      flexDirection: 'row',
      justifyContent: 'space-around',
    },
    metric: {
      alignItems: 'center',
    },
    amount: {
      fontSize: 18,
      fontWeight: 'bold',
      marginBottom: 4,
    },
    label: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    inflowColor: { color: getPresetColor('success', isDark) },
    outflowColor: { color: getPresetColor('error', isDark) },
    netFlowColor: { color: netFlow >= 0 ? getPresetColor('success', isDark) : getPresetColor('error', isDark) },
    trend: {
      fontSize: 10,
      fontWeight: '600',
      marginTop: 2,
    },
    insightContainer: {
      marginTop: 12,
      padding: 12,
      borderRadius: 8,
      borderWidth: 1,
    },
    insightContent: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
    },
    insightText: {
      flex: 1,
      fontSize: 12,
      marginLeft: 8,
      marginRight: 8,
    },
    insightAction: {
      fontSize: 12,
      fontWeight: '600',
    },
  });

  // Error state with retry button
  if (error && !isLoading) {
    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Money Flow</Text>
        </View>
        <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 20 }}>
          <AppIcon name="warning" size={32} color={getPresetColor('error', isDark)} />
          <Text style={[styles.label, { marginTop: 12, marginBottom: 8, textAlign: 'center' }]}>
            Failed to load cash flow data
          </Text>
          <Text style={[styles.label, { fontSize: 11, textAlign: 'center', marginBottom: 16 }]}>
            {error}
          </Text>
          {onRetry && (
            <TouchableOpacity
              onPress={onRetry}
              style={{
                backgroundColor: getPresetColor('error', isDark),
                paddingVertical: 8,
                paddingHorizontal: 16,
                borderRadius: 8,
              }}
              accessible={true}
              accessibilityLabel="Retry loading cash flow data"
              accessibilityRole="button"
            >
              <Text style={{ color: 'white', fontSize: 14, fontWeight: '600' }}>
                Retry
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  if (isLoading) {
    const shimmerColors = (isDark 
      ? ['#374151', '#4B5563', '#374151'] 
      : ['#F3F4F6', '#E5E7EB', '#F3F4F6']) as readonly [string, string, string];
    
    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <LinearGradient
            colors={shimmerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ width: 100, height: 16, borderRadius: 8 }}
          />
        </View>
        <View style={styles.content}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.metric}>
              <LinearGradient
                colors={shimmerColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ width: 60, height: 20, borderRadius: 8, marginBottom: 4 }}
              />
              <LinearGradient
                colors={shimmerColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ width: 40, height: 12, borderRadius: 6 }}
              />
            </View>
          ))}
        </View>
      </View>
    );
  }

  

  const insightColor = actionableInsight?.type === 'warning' 
    ? getPresetColor('error', isDark)
    : actionableInsight?.type === 'achievement'
    ? getPresetColor('success', isDark)
    : getPresetColor('info', isDark);

  return (
    <TouchableOpacity 
      onPress={() => {
        if (actionableInsight?.action) {
          navigation.navigate(
            actionableInsight.action.route as any,
            actionableInsight.action.params as any
          );
        } else {
          onPress();
        }
      }} 
      style={styles.card}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Money Flow</Text>
        <AppIcon name={'arrow-forward' as any} size={20} color={colors.textSecondary} />
      </View>
      <View style={styles.content}>
        <View style={styles.metric}>
          <Text style={[styles.amount, styles.inflowColor]}>{`${currencySymbol}${inflow.toFixed(0)}`}</Text>
          <Text style={styles.label}>Inflow</Text>
          {inflowTrend !== 0 && (
            <Text style={[styles.trend, { color: inflowTrend >= 0 ? getPresetColor('success', isDark) : getPresetColor('error', isDark) }]}>
              {inflowTrend >= 0 ? '↑' : '↓'} {Math.abs(inflowTrend).toFixed(0)}%
            </Text>
          )}
        </View>
        <View style={styles.metric}>
          <Text style={[styles.amount, styles.outflowColor]}>{`${currencySymbol}${outflow.toFixed(0)}`}</Text>
          <Text style={styles.label}>Outflow</Text>
          {outflowTrend !== 0 && (
            <Text style={[styles.trend, { color: outflowTrend <= 0 ? getPresetColor('success', isDark) : getPresetColor('error', isDark) }]}>
              {outflowTrend <= 0 ? '↓' : '↑'} {Math.abs(outflowTrend).toFixed(0)}%
            </Text>
          )}
        </View>
        <View style={styles.metric}>
          <Text style={[styles.amount, styles.netFlowColor]}>{`${netFlow >= 0 ? '+' : ''}${currencySymbol}${netFlow.toFixed(0)}`}</Text>
          <Text style={styles.label}>Net Flow</Text>
          {netFlowTrend !== 0 && (
            <Text style={[styles.trend, { color: netFlowTrend >= 0 ? getPresetColor('success', isDark) : getPresetColor('error', isDark) }]}>
              {netFlowTrend >= 0 ? '↑' : '↓'} {Math.abs(netFlowTrend).toFixed(0)}%
            </Text>
          )}
        </View>
      </View>
      {actionableInsight && (
        <TouchableOpacity
          onPress={() => {
            if (actionableInsight.action) {
              navigation.navigate(
                actionableInsight.action.route as any,
                actionableInsight.action.params as any
              );
            }
          }}
          style={[styles.insightContainer, { backgroundColor: insightColor + '15', borderColor: insightColor + '30' }]}
          accessible={true}
          accessibilityLabel={actionableInsight.message}
          accessibilityRole="button"
          accessibilityHint={actionableInsight.action ? `Tap to ${actionableInsight.action.label.toLowerCase()}` : undefined}
        >
          <View style={styles.insightContent}>
            <AppIcon 
              name={actionableInsight.type === 'warning' ? 'warning' : actionableInsight.type === 'achievement' ? 'checkmark-circle' : 'information-circle'} 
              size={16} 
              color={insightColor} 
            />
            <Text style={[styles.insightText, { color: colors.textPrimary }]} numberOfLines={2}>
              {actionableInsight.message}
            </Text>
            {actionableInsight.action && (
              <Text style={[styles.insightAction, { color: insightColor }]}>
                {actionableInsight.action.label} →
              </Text>
            )}
          </View>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};
