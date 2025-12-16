import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppIcon from './AppIcon';
import { BoldCard } from './UIComponents';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from './DesignSystem';
import { useTheme } from '../context/ThemeContext';
import type { BalanceBreakdown } from '../services/facade/personalFinanceService';
import { useEnhancedCurrencyService } from '../hooks/useEnhancedCurrencyService';

interface ComprehensiveBalanceCardProps {
  balance: BalanceBreakdown | null;
  isLoading: boolean;
  error?: string | null;
  onPress?: () => void;
  onOwesYouPress?: () => void;
  onYouOwePress?: () => void;
  onLocalPress?: () => void;
  onHomePress?: () => void;
  onRetry?: () => void;
}

export const ComprehensiveBalanceCard: React.FC<ComprehensiveBalanceCardProps> = ({
  balance,
  isLoading,
  error,
  onPress,
  onOwesYouPress,
  onYouOwePress,
  onLocalPress,
  onHomePress,
  onRetry,
}) => {
  const { colors, isDark } = useTheme();
  const [showInfoModal, setShowInfoModal] = useState(false);
  const enhancedCurrencyService = useEnhancedCurrencyService();

  if (isLoading) {
    const shimmerColors: [string, string, string] = isDark 
      ? ['#374151', '#4B5563', '#374151'] 
      : ['#F3F4F6', '#E5E7EB', '#F3F4F6'];
    
    return (
      <View style={{ marginHorizontal: 8, marginBottom: 16 }}>
        <BoldCard
          color={Colors.primary[500]}
          style={{
            padding: 20,
            minHeight: 200,
          }}
        >
          {/* Header skeleton */}
          <View style={{ marginBottom: 16 }}>
            <LinearGradient
              colors={shimmerColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: 120, height: 16, borderRadius: 8, marginBottom: 8 }}
            />
            <LinearGradient
              colors={shimmerColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: 80, height: 12, borderRadius: 6 }}
            />
          </View>
          
          {/* Balance amount skeleton */}
          <View style={{ alignItems: 'center', marginBottom: 24 }}>
            <LinearGradient
              colors={shimmerColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: 150, height: 32, borderRadius: 8, marginBottom: 12 }}
            />
            <LinearGradient
              colors={shimmerColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: 100, height: 14, borderRadius: 7 }}
            />
          </View>
          
          {/* Breakdown skeleton */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={{ alignItems: 'center' }}>
                <LinearGradient
                  colors={shimmerColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ width: 50, height: 16, borderRadius: 8, marginBottom: 4 }}
                />
                <LinearGradient
                  colors={shimmerColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ width: 40, height: 10, borderRadius: 5 }}
                />
              </View>
            ))}
          </View>
        </BoldCard>
      </View>
    );
  }

  // Error state with retry button
  if (error && !isLoading) {
    return (
      <View style={{ marginHorizontal: 8, marginBottom: 16 }}>
        <BoldCard
          color={Colors.accent.orange}
          style={{
            padding: 20,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 120,
          }}
        >
          <View style={{ alignItems: 'center' }}>
            <Text style={{ 
              fontSize: 16, 
              color: 'white', 
              fontWeight: '600',
              marginBottom: 8,
              textAlign: 'center',
            }}>
              Failed to load balance
            </Text>
            <Text style={{ 
              fontSize: 12, 
              color: 'rgba(255, 255, 255, 0.8)', 
              marginBottom: 16,
              textAlign: 'center',
            }}>
              {error}
            </Text>
            {onRetry && (
              <TouchableOpacity
                onPress={onRetry}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.3)',
                }}
                accessible={true}
                accessibilityLabel="Retry loading balance"
                accessibilityRole="button"
              >
                <Text style={{ 
                  fontSize: 14, 
                  color: 'white', 
                  fontWeight: '600'
                }}>
                  Retry
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </BoldCard>
      </View>
    );
  }

  if (!balance && !isLoading) {
    return (
      <View style={{ marginHorizontal: 8, marginBottom: 16 }}>
        <BoldCard
          color={Colors.neutral[400]}
          style={{
            padding: 20,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 80,
          }}
        >
          <Text style={{ 
            fontSize: 14, 
            color: 'white', 
            fontWeight: '600'
          }}>
            No balance data available
          </Text>
        </BoldCard>
      </View>
    );
  }

  if (!balance) {
    return null;
  }

  const totalSymbol = enhancedCurrencyService?.getCurrencySymbol(balance.primaryCurrency) ?? '$';
  const localSymbol = enhancedCurrencyService?.getCurrencySymbol(balance.breakdown.local.currency) ?? balance.breakdown.local.currency;
  const homeSymbol = enhancedCurrencyService?.getCurrencySymbol(balance.breakdown.home.currency) ?? balance.breakdown.home.currency;
  const isPositive = balance.convertedTotal >= 0;
  const splitBreakdown = balance.breakdown.split;
  const splitOwed = splitBreakdown.owed;
  const splitOwing = splitBreakdown.owing;

  return (
    <>
      <View style={{ marginHorizontal: 8, marginTop: 8, marginBottom: 0 }}>
        {/* Total Available Balance Card */}
        <BoldCard
          color={isPositive ? Colors.accent.emerald : Colors.accent.orange}
          onPress={onPress}
          style={{
            padding: 20,
            marginBottom: 8,
            minHeight: 80,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700', 
                color: 'white',
                marginBottom: 4
              }}>
                Total Available Balance
              </Text>
              <Text style={{ 
                fontSize: 24, 
                fontWeight: '800', 
                color: 'white'
              }}>
                {totalSymbol}{balance.convertedTotal.toFixed(2)}
              </Text>
              <Text style={{ 
                fontSize: 12, 
                color: 'rgba(255,255,255,0.8)',
                marginTop: 2
              }}>
                All currencies converted to {balance.primaryCurrency}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 8
              }}>
                <AppIcon name={(isPositive ? 'trending-up' : 'trending-down') as any} size={20} color="white" />
              </View>
              <TouchableOpacity 
                onPress={() => setShowInfoModal(true)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                accessible={true}
                accessibilityLabel="Balance information"
                accessibilityRole="button"
                accessibilityHint="Tap to view balance breakdown details"
              >
                <AppIcon name={'information-circle' as any} size={18} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </BoldCard>

        {/* Local Finances Card */}
        <TouchableOpacity 
          activeOpacity={0.9} 
          onPress={onLocalPress}
          accessible={true}
          accessibilityLabel={`Local finances: ${localSymbol}${balance.breakdown.local.net.toFixed(2)}`}
          accessibilityRole="button"
          accessibilityHint="Tap to view local finances details"
        >
        <BoldCard
          color={Colors.primary[500]}
          style={{
            padding: 16,
            marginBottom: 8,
            minHeight: 70,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12
              }}>
                <AppIcon name={'home' as any} size={16} color="white" />
              </View>
              <View>
                <Text style={{ 
                  fontSize: 14, 
                  fontWeight: '600',
                  color: 'white',
                  marginBottom: 2
                }}>
                  Local Finances
                </Text>
                <Text style={{ 
                  fontSize: 12, 
                  color: 'rgba(255,255,255,0.7)'
                }}>
                  {balance.breakdown.local.currency}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppIcon 
                  name={(balance.breakdown.local.net >= 0 ? 'trending-up' : 'trending-down') as any} 
                  size={16} 
                  color={balance.breakdown.local.net >= 0 ? '#10B981' : '#EF4444'} 
                  style={{ marginRight: 6 }}
                />
                <Text style={{ 
                  fontSize: 18, 
                  fontWeight: '700',
                  color: 'white'
                }}>
                  {localSymbol}{balance.breakdown.local.net.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        </BoldCard>
        </TouchableOpacity>

        {/* Home Finances Card */}
        <TouchableOpacity 
          activeOpacity={0.9} 
          onPress={onHomePress}
          accessible={true}
          accessibilityLabel={`Home finances: ${homeSymbol}${balance.breakdown.home.net.toFixed(2)}`}
          accessibilityRole="button"
          accessibilityHint="Tap to view home finances details"
        >
        <BoldCard
          color={Colors.accent.purple}
          style={{
            padding: 16,
            marginBottom: 8,
            minHeight: 70,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12
              }}>
                <AppIcon name={'flag' as any} size={16} color="white" />
              </View>
              <View>
                <Text style={{ 
                  fontSize: 14, 
                  fontWeight: '600',
                  color: 'white',
                  marginBottom: 2
                }}>
                  Home Finances
                </Text>
                <Text style={{ 
                  fontSize: 12, 
                  color: 'rgba(255,255,255,0.7)'
                }}>
                  {balance.breakdown.home.currency}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppIcon 
                  name={(balance.breakdown.home.net >= 0 ? 'trending-up' : 'trending-down') as any} 
                  size={16} 
                  color={balance.breakdown.home.net >= 0 ? '#10B981' : '#EF4444'} 
                  style={{ marginRight: 6 }}
                />
                <Text style={{ 
                  fontSize: 18, 
                  fontWeight: '700',
                  color: 'white'
                }}>
                  {homeSymbol}{balance.breakdown.home.net.toFixed(2)}
                </Text>
              </View>
              <Text style={{ 
                fontSize: 12, 
                color: 'rgba(255,255,255,0.7)',
                marginTop: 2
              }}>
                ({totalSymbol}{balance.breakdown.home.convertedToPrimary.toFixed(2)} converted)
              </Text>
            </View>
          </View>
        </BoldCard>
        </TouchableOpacity>

        {/* Split Balances Row */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {/* Owes You Card - Dynamic Green/Red based on amount */}
          <TouchableOpacity 
            onPress={onOwesYouPress}
            style={{ flex: 1 }}
            activeOpacity={0.9}
            accessible={true}
            accessibilityLabel={`Amount owed to you: ${totalSymbol}${splitOwed.toFixed(2)}`}
            accessibilityRole="button"
            accessibilityHint="Tap to view settlement details"
          >
            <BoldCard
              color={splitOwed >= 0 ? Colors.accent.emerald : Colors.semantic.error}
              style={{
                padding: 16,
                alignItems: 'center',
                minHeight: 70,
              }}
            >
              <View style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8
              }}>
                <AppIcon name={(splitOwed >= 0 ? 'people' : 'people') as any} size={16} color="white" />
              </View>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700',
                color: 'white',
                marginBottom: 2
              }}>
                {totalSymbol}{Math.abs(splitOwed).toFixed(2)}
              </Text>
              <Text style={{ 
                fontSize: 12, 
                fontWeight: '600',
                color: 'rgba(255,255,255,0.9)'
              }}>
                {splitOwed >= 0 ? 'Owes You' : 'You Owe'}
              </Text>
            </BoldCard>
          </TouchableOpacity>

          {/* You Owe Card - Dynamic Red/Green based on amount */}
          <TouchableOpacity 
            onPress={onYouOwePress}
            style={{ flex: 1 }}
            activeOpacity={0.9}
            accessible={true}
            accessibilityLabel={`Amount you owe: ${totalSymbol}${Math.abs(splitOwing).toFixed(2)}`}
            accessibilityRole="button"
            accessibilityHint="Tap to view settlement details"
          >
            <BoldCard
              color={splitOwing >= 0 ? Colors.semantic.error : Colors.accent.emerald}
              style={{
                padding: 16,
                alignItems: 'center',
                minHeight: 70,
              }}
            >
              <View style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8
              }}>
                <AppIcon name={(splitOwing >= 0 ? 'person' : 'person') as any} size={16} color="white" />
              </View>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700',
                color: 'white',
                marginBottom: 2
              }}>
                {totalSymbol}{Math.abs(splitOwing).toFixed(2)}
              </Text>
              <Text style={{ 
                fontSize: 12, 
                fontWeight: '600',
                color: 'rgba(255,255,255,0.9)'
              }}>
                {splitOwing >= 0 ? 'You Owe' : 'Owes You'}
              </Text>
            </BoldCard>
          </TouchableOpacity>
        </View>
      </View>

      {/* Information Modal */}
      <Modal
        visible={showInfoModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowInfoModal(false)}
      >
        <TouchableOpacity 
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 20
          }}
          activeOpacity={1}
          onPress={() => setShowInfoModal(false)}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <BoldCard
              color={Colors.primary[500]}
              style={{
                padding: 24,
                maxWidth: 320,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12
                }}>
                  <AppIcon name={'information-circle' as any} size={20} color="white" />
                </View>
                <Text style={{ 
                  fontSize: 18, 
                  fontWeight: '700', 
                  color: 'white',
                  flex: 1
                }}>
                  Balance Information
                </Text>
                <TouchableOpacity 
                  onPress={() => setShowInfoModal(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <AppIcon name={'close' as any} size={18} color="white" />
                </TouchableOpacity>
              </View>
              
              <Text style={{ 
                fontSize: 15, 
                color: 'rgba(255,255,255,0.9)',
                lineHeight: 22,
                marginBottom: 20,
                fontWeight: '500'
              }}>
                Your total available balance includes income and expenses from:
              </Text>
              
              <View style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: 'white',
                    marginRight: 12
                  }} />
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600' }}>
                    Local Finances - Your primary currency transactions
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: 'white',
                    marginRight: 12
                  }} />
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600' }}>
                    Home Finances - Converted to {balance.primaryCurrency}
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: 'white',
                    marginRight: 12
                  }} />
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600' }}>
                    Split Bills - Money owed to/from friends
                  </Text>
                </View>
              </View>
              
              <Text style={{ 
                fontSize: 13, 
                color: 'rgba(255,255,255,0.7)',
                lineHeight: 18,
                fontStyle: 'italic'
              }}>
                Exchange rates are updated in real-time to ensure accurate conversions.
              </Text>
            </BoldCard>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
};