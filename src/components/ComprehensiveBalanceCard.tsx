import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BoldCard } from './UIComponents';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from './DesignSystem';
import { useTheme } from '../context/ThemeContext';
import { BalanceBreakdown } from '../services/EnhancedCurrencyService';
import { enhancedCurrencyService } from '../services/EnhancedCurrencyService';

interface ComprehensiveBalanceCardProps {
  balance: BalanceBreakdown | null;
  isLoading: boolean;
  onPress?: () => void;
  onOwesYouPress?: () => void;
  onYouOwePress?: () => void;
}

export const ComprehensiveBalanceCard: React.FC<ComprehensiveBalanceCardProps> = ({
  balance,
  isLoading,
  onPress,
  onOwesYouPress,
  onYouOwePress
}) => {
  const { colors, isDark } = useTheme();
  const [showInfoModal, setShowInfoModal] = useState(false);

  if (isLoading) {
    return (
      <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
        <BoldCard
          color={Colors.primary[500]}
          style={{
            padding: 20,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 80,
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
            <Ionicons name="refresh" size={18} color="white" />
          </View>
          <Text style={{ 
            fontSize: 14, 
            color: 'white', 
            fontWeight: '600'
          }}>
            Loading balances...
          </Text>
        </BoldCard>
      </View>
    );
  }

  if (!balance) {
    return (
      <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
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

  const totalSymbol = enhancedCurrencyService.getCurrencySymbol(balance.primaryCurrency);
  const homeSymbol = enhancedCurrencyService.getCurrencySymbol(balance.breakdown.home.currency);
  const isPositive = balance.convertedTotal >= 0;

  return (
    <>
      <View style={{ marginHorizontal: 16, marginTop: 8, marginBottom: 16 }}>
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
                <Ionicons name={isPositive ? "trending-up" : "trending-down"} size={20} color="white" />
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
              >
                <Ionicons name="information-circle" size={18} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </BoldCard>

        {/* Local Finances Card */}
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
                <Ionicons name="home" size={16} color="white" />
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
                <Ionicons 
                  name={balance.breakdown.local.net >= 0 ? "trending-up" : "trending-down"} 
                  size={16} 
                  color={balance.breakdown.local.net >= 0 ? '#10B981' : '#EF4444'} 
                  style={{ marginRight: 6 }}
                />
                <Text style={{ 
                  fontSize: 18, 
                  fontWeight: '700',
                  color: 'white'
                }}>
                  {totalSymbol}{balance.breakdown.local.net.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        </BoldCard>

        {/* Home Finances Card */}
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
                <Ionicons name="flag" size={16} color="white" />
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
                  {balance.breakdown.home.currency} → {balance.primaryCurrency}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons 
                  name={balance.breakdown.home.convertedToPrimary >= 0 ? "trending-up" : "trending-down"} 
                  size={16} 
                  color={balance.breakdown.home.convertedToPrimary >= 0 ? '#10B981' : '#EF4444'} 
                  style={{ marginRight: 6 }}
                />
                <Text style={{ 
                  fontSize: 18, 
                  fontWeight: '700',
                  color: 'white'
                }}>
                  {totalSymbol}{balance.breakdown.home.convertedToPrimary.toFixed(2)}
                </Text>
              </View>
              <Text style={{ 
                fontSize: 12, 
                color: 'rgba(255,255,255,0.7)',
                marginTop: 2
              }}>
                ({homeSymbol}{balance.breakdown.home.net.toFixed(2)})
              </Text>
            </View>
          </View>
        </BoldCard>

        {/* Split Balances Row */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {/* Owes You Card - Dynamic Green/Red based on amount */}
          <TouchableOpacity 
            onPress={onOwesYouPress}
            style={{ flex: 1 }}
            activeOpacity={0.9}
          >
            <BoldCard
              color={balance.splitOwed >= 0 ? Colors.accent.emerald : Colors.semantic.error}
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
                <Ionicons name={balance.splitOwed >= 0 ? "people" : "people-outline"} size={16} color="white" />
              </View>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700',
                color: 'white',
                marginBottom: 2
              }}>
                {totalSymbol}{Math.abs(balance.splitOwed).toFixed(2)}
              </Text>
              <Text style={{ 
                fontSize: 12, 
                fontWeight: '600',
                color: 'rgba(255,255,255,0.9)'
              }}>
                {balance.splitOwed >= 0 ? 'Owes You' : 'You Owe'}
              </Text>
            </BoldCard>
          </TouchableOpacity>

          {/* You Owe Card - Dynamic Red/Green based on amount */}
          <TouchableOpacity 
            onPress={onYouOwePress}
            style={{ flex: 1 }}
            activeOpacity={0.9}
          >
            <BoldCard
              color={balance.splitOwing >= 0 ? Colors.semantic.error : Colors.accent.emerald}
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
                <Ionicons name={balance.splitOwing >= 0 ? "person" : "person-outline"} size={16} color="white" />
              </View>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700',
                color: 'white',
                marginBottom: 2
              }}>
                {totalSymbol}{Math.abs(balance.splitOwing).toFixed(2)}
              </Text>
              <Text style={{ 
                fontSize: 12, 
                fontWeight: '600',
                color: 'rgba(255,255,255,0.9)'
              }}>
                {balance.splitOwing >= 0 ? 'You Owe' : 'Owes You'}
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
                  <Ionicons name="information-circle" size={20} color="white" />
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
                  <Ionicons name="close" size={18} color="white" />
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