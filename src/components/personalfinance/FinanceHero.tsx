import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

type FinanceTabKey = 'overview' | 'budget' | 'goals' | 'transactions';

interface FinanceHeroProps {
  mode: 'local' | 'home';
  onSwitchMode: (mode: 'local' | 'home') => void;
  onOpenModeSelector?: () => void;
  netWorth: number;
  currencySymbol: string;
  currencyCode: string;
  changePercentage?: number;
  sharedNet?: number;
  nextIncomeDays?: number | null;
  onAddIncome: () => void;
  onAddExpense: () => void;
  onExport: () => void;
  onManageBills: () => void;
  tabs: Array<{ key: FinanceTabKey; label: string }>;
  selectedTab: FinanceTabKey;
  onSelectTab: (tab: FinanceTabKey) => void;
}

const actionButtons = [
  {
    key: 'income' as const,
    label: 'Add Income',
    icon: 'trending-up',
    colors: ['#34D399', '#10B981'] as const,
  },
  {
    key: 'expense' as const,
    label: 'Add Expense',
    icon: 'trending-down',
    colors: ['#FB7185', '#F43F5E'] as const,
  },
  {
    key: 'bills' as const,
    label: 'Bill Reminders',
    icon: 'notifications',
    colors: ['#FDE68A', '#F59E0B'] as const,
  },
];

export function FinanceHero({
  mode,
  onSwitchMode,
  onOpenModeSelector,
  netWorth,
  currencySymbol,
  currencyCode,
  changePercentage,
  sharedNet,
  nextIncomeDays,
  onAddIncome,
  onAddExpense,
  onExport,
  onManageBills,
  tabs,
  selectedTab,
  onSelectTab,
}: FinanceHeroProps) {
  const { colors, isDark } = useTheme();

  const formattedNetWorth = `${currencySymbol}${Math.abs(netWorth).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
  const isPositiveNet = netWorth >= 0;
  const deltaIsPositive = changePercentage !== undefined ? changePercentage >= 0 : null;

const handleActionPress = (key: 'income' | 'expense' | 'bills') => {
    if (key === 'income') {
      onAddIncome();
    } else if (key === 'expense') {
      onAddExpense();
    } else if (key === 'bills') {
      onManageBills();
    }
  };

  return (
    <LinearGradient
      colors={
        isDark
          ? ['#0B1120', '#1E293B']
          : ['#60A5FA', '#2563EB']
      }
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        padding: 20,
        borderRadius: 24,
        marginHorizontal: 16,
        marginTop: 16,
        marginBottom: 20,
        shadowColor: isDark ? '#0B1120' : '#2563EB',
        shadowOpacity: 0.35,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 12 },
        elevation: 10,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
        <Pressable
          onPress={() => onSwitchMode(mode === 'local' ? 'home' : 'local')}
          onLongPress={onOpenModeSelector}
          delayLongPress={200}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.35)',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Ionicons name={mode === 'local' ? 'earth' : 'home'} size={16} color="white" />
          <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>
            {mode === 'local' ? 'Local finances' : 'Home finances'}
          </Text>
          <View
            style={{
              marginLeft: 2,
              width: 20,
              height: 20,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.18)',
            }}
          >
            <Ionicons name="swap-horizontal" size={14} color="white" />
          </View>
        </Pressable>

        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
          {typeof nextIncomeDays === 'number' && (
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.12)',
              }}
            >
              <Text style={{ color: 'white', fontSize: 12, fontWeight: '500' }}>
                Next income in {nextIncomeDays} day{nextIncomeDays === 1 ? '' : 's'}
              </Text>
            </View>
          )}

          <Pressable
            onPress={onExport}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.16)',
            }}
            accessibilityRole="button"
            accessibilityLabel="Export transactions"
          >
            <Ionicons name="download-outline" size={18} color="white" />
          </Pressable>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 20 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, fontWeight: '600' }}>
            Net Worth
          </Text>
          <Text style={{ color: 'white', fontSize: 32, fontWeight: '800', marginTop: 4 }}>
            {isPositiveNet ? '' : '-'}{formattedNetWorth}
          </Text>
        </View>

        {deltaIsPositive !== null && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: 'rgba(15, 23, 42, 0.45)',
              gap: 4,
            }}
          >
            <Ionicons
              name={deltaIsPositive ? 'arrow-up' : 'arrow-down'}
              size={16}
              color={deltaIsPositive ? '#34D399' : '#F87171'}
            />
            <Text
              style={{
                color: deltaIsPositive ? '#34D399' : '#F87171',
                fontSize: 13,
                fontWeight: '600',
              }}
            >
              {deltaIsPositive ? '+' : ''}{changePercentage?.toFixed(1) ?? '0.0'}%
            </Text>
            <Text
              style={{
                color: 'rgba(255,255,255,0.65)',
                fontSize: 10,
                fontWeight: '500',
              }}
              numberOfLines={1}
            >
              vs last month
            </Text>
          </View>
        )}
      </View>

      {typeof sharedNet === 'number' && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: 16,
            backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.35)',
            marginBottom: 20,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(148, 163, 184, 0.25)',
              }}
            >
              <Ionicons name="people" size={16} color="white" />
            </View>
            <View>
              <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Shared balance</Text>
              <Text style={{ color: 'white', fontSize: 16, fontWeight: '700' }}>
                {sharedNet >= 0 ? '+' : '-'}
                {currencySymbol}{Math.abs(sharedNet).toFixed(2)}
              </Text>
            </View>
          </View>

          <Pressable onPress={() => onSelectTab('transactions')} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600', marginRight: 6 }}>
              View activity
            </Text>
            <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
          </Pressable>
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
        {actionButtons.map((button) => {
          const onPress = () => handleActionPress(button.key);
          return (
            <LinearGradient
              key={button.key}
              colors={button.colors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                flex: 1,
                borderRadius: 18,
                padding: 1,
              }}
            >
              <Pressable
                onPress={onPress}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 17,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor: 'rgba(255,255,255,0.12)',
                }}
              >
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 18,
                    borderTopLeftRadius: 17,
                    borderTopRightRadius: 17,
                    backgroundColor: 'rgba(255,255,255,0.25)',
                  }}
                />
                <Ionicons name={button.icon as any} size={18} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>{button.label}</Text>
              </Pressable>
            </LinearGradient>
          );
        })}
      </View>

      <View style={{
        flexDirection: 'row',
        backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.5)',
        borderRadius: 999,
        padding: 4,
      }}>
        {tabs.map((tab) => {
          const isSelected = tab.key === selectedTab;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelectTab(tab.key)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 999,
                alignItems: 'center',
                backgroundColor: isSelected
                  ? isDark
                    ? 'rgba(255,255,255,0.22)'
                    : 'rgba(37,99,235,0.18)'
                  : 'transparent',
              }}
            >
              <Text
                style={{
                  color: isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.75)',
                  fontSize: 13,
                  fontWeight: isSelected ? '700' : '600',
                }}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={{
        color: 'rgba(255,255,255,0.6)',
        fontSize: 12,
        marginTop: 16,
        textAlign: 'right',
      }}>
        {currencyCode} • Updated from your latest transactions
      </Text>
    </LinearGradient>
  );
}

export type { FinanceTabKey };
