import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import type { BalanceBreakdown } from '../services/facade/personalFinanceService';
import { useEnhancedCurrencyService } from '../hooks/useEnhancedCurrencyService';
import { useCashFlowAnalytics } from '../hooks/useCashFlowAnalytics';
import AppIcon from './AppIcon';

interface DashboardHeroCardProps {
  balance: BalanceBreakdown | null;
  isLoading: boolean;
  error?: string | null;
  onPress?: () => void;
  onOwesYouPress?: () => void;
  onYouOwePress?: () => void;
  onLocalPress?: () => void;
  onHomePress?: () => void;
  onRetry?: () => void;
  onMoneyFlowPress?: () => void;
}

// Visual expression indicator logic for split balances - creates emoji-like faces with shapes
type ExpressionType = 'very-happy' | 'happy' | 'slightly-happy' | 'neutral' | 'slightly-concerned' | 'worried' | 'stressed';

interface ExpressionIndicator {
  type: ExpressionType;
  faceColor: string;
  eyeColor: string;
  mouthShape: 'big-smile' | 'smile' | 'slight-smile' | 'neutral' | 'slight-frown' | 'frown' | 'worried';
  hasSparkles?: boolean;
  intensity: number;
}

const getOwesYouExpression = (amount: number): ExpressionIndicator => {
  if (amount > 500) return { 
    type: 'very-happy', 
    faceColor: '#FBBF24', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'big-smile',
    hasSparkles: true,
    intensity: 1.0 
  };
  if (amount > 200) return { 
    type: 'happy', 
    faceColor: '#10B981', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'smile',
    hasSparkles: false,
    intensity: 0.8 
  };
  if (amount > 50) return { 
    type: 'slightly-happy', 
    faceColor: '#34D399', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'slight-smile',
    hasSparkles: false,
    intensity: 0.6 
  };
  if (amount > 0) return { 
    type: 'neutral', 
    faceColor: '#9CA3AF', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'neutral',
    hasSparkles: false,
    intensity: 0.4 
  };
  return { 
    type: 'neutral', 
    faceColor: '#9CA3AF', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'neutral',
    hasSparkles: false,
    intensity: 0.3 
  };
};

const getYouOweExpression = (amount: number): ExpressionIndicator => {
  if (amount > 500) return { 
    type: 'stressed', 
    faceColor: '#F87171', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'worried',
    hasSparkles: false,
    intensity: 1.0 
  };
  if (amount > 200) return { 
    type: 'worried', 
    faceColor: '#FB923C', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'frown',
    hasSparkles: false,
    intensity: 0.8 
  };
  if (amount > 50) return { 
    type: 'slightly-concerned', 
    faceColor: '#FCD34D', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'slight-frown',
    hasSparkles: false,
    intensity: 0.6 
  };
  if (amount > 0) return { 
    type: 'neutral', 
    faceColor: '#9CA3AF', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'neutral',
    hasSparkles: false,
    intensity: 0.4 
  };
  return { 
    type: 'neutral', 
    faceColor: '#9CA3AF', 
    eyeColor: '#FFFFFF', 
    mouthShape: 'neutral',
    hasSparkles: false,
    intensity: 0.3 
  };
};

// Component to render expressive face using View components (emoji-like but built with native components)
const ExpressionFace: React.FC<{
  expression: ExpressionIndicator;
  size?: number;
}> = ({ expression, size = 48 }) => {
  const eyeSize = size * 0.12;
  const eyeSpacing = size * 0.3;
  const eyeY = size * 0.35;
  const mouthY = size * 0.65;
  const mouthWidth = size * 0.4;

  const renderMouth = () => {
    const mouthStroke = size * 0.1;
    
    switch (expression.mouthShape) {
      case 'big-smile':
        return (
          <View style={{
            width: mouthWidth * 1.3,
            height: mouthWidth * 0.7,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}>
            <View style={{
              width: mouthWidth * 1.3,
              height: mouthWidth * 0.7,
              borderRadius: mouthWidth * 0.7,
              borderWidth: mouthStroke,
              borderColor: expression.eyeColor,
              borderTopWidth: 0,
              borderLeftWidth: 0,
              borderRightWidth: 0,
            }} />
          </View>
        );
      case 'smile':
        return (
          <View style={{
            width: mouthWidth,
            height: mouthWidth * 0.5,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}>
            <View style={{
              width: mouthWidth,
              height: mouthWidth * 0.5,
              borderRadius: mouthWidth * 0.5,
              borderWidth: mouthStroke * 0.9,
              borderColor: expression.eyeColor,
              borderTopWidth: 0,
              borderLeftWidth: 0,
              borderRightWidth: 0,
            }} />
          </View>
        );
      case 'slight-smile':
        return (
          <View style={{
            width: mouthWidth * 0.75,
            height: mouthWidth * 0.4,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}>
            <View style={{
              width: mouthWidth * 0.75,
              height: mouthWidth * 0.4,
              borderRadius: mouthWidth * 0.4,
              borderWidth: mouthStroke * 0.8,
              borderColor: expression.eyeColor,
              borderTopWidth: 0,
              borderLeftWidth: 0,
              borderRightWidth: 0,
            }} />
          </View>
        );
      case 'slight-frown':
        return (
          <View style={{
            width: mouthWidth * 0.75,
            height: mouthWidth * 0.4,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'flex-start',
          }}>
            <View style={{
              width: mouthWidth * 0.75,
              height: mouthWidth * 0.4,
              borderRadius: mouthWidth * 0.4,
              borderWidth: mouthStroke * 0.8,
              borderColor: expression.eyeColor,
              borderBottomWidth: 0,
              borderLeftWidth: 0,
              borderRightWidth: 0,
            }} />
          </View>
        );
      case 'frown':
        return (
          <View style={{
            width: mouthWidth,
            height: mouthWidth * 0.5,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'flex-start',
          }}>
            <View style={{
              width: mouthWidth,
              height: mouthWidth * 0.5,
              borderRadius: mouthWidth * 0.5,
              borderWidth: mouthStroke * 0.9,
              borderColor: expression.eyeColor,
              borderBottomWidth: 0,
              borderLeftWidth: 0,
              borderRightWidth: 0,
            }} />
          </View>
        );
      case 'worried':
        return (
          <View style={{ 
            flexDirection: 'row', 
            alignItems: 'center', 
            gap: size * 0.03,
            marginTop: size * 0.02,
          }}>
            <View style={{
              width: size * 0.1,
              height: size * 0.1,
              borderRadius: size * 0.05,
              backgroundColor: expression.eyeColor,
            }} />
            <View style={{
              width: size * 0.15,
              height: size * 0.1,
              borderRadius: size * 0.05,
              backgroundColor: expression.eyeColor,
            }} />
            <View style={{
              width: size * 0.1,
              height: size * 0.1,
              borderRadius: size * 0.05,
              backgroundColor: expression.eyeColor,
            }} />
          </View>
        );
      default: // neutral
        return (
          <View style={{
            width: mouthWidth * 0.65,
            height: size * 0.07,
            backgroundColor: expression.eyeColor,
            borderRadius: size * 0.035,
          }} />
        );
    }
  };

  return (
    <View style={{ 
      position: 'relative', 
      width: size, 
      height: size,
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      {/* Face background circle */}
      <View style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: expression.faceColor,
      }} />
      
      {/* Eyes */}
      <View style={{
        position: 'absolute',
        top: eyeY,
        flexDirection: 'row',
        gap: eyeSpacing,
        alignItems: 'center',
      }}>
        <View style={{
          width: eyeSize,
          height: eyeSize,
          borderRadius: eyeSize / 2,
          backgroundColor: expression.eyeColor,
        }} />
        <View style={{
          width: eyeSize,
          height: eyeSize,
          borderRadius: eyeSize / 2,
          backgroundColor: expression.eyeColor,
        }} />
      </View>
      
      {/* Mouth */}
      <View style={{
        position: 'absolute',
        top: mouthY,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {renderMouth()}
      </View>
      
      {/* Sparkles for very happy */}
      {expression.hasSparkles && (
        <>
          <View style={{
            position: 'absolute',
            top: size * 0.1,
            left: size * 0.2,
            width: size * 0.15,
            height: size * 0.15,
            borderRadius: size * 0.075,
            backgroundColor: '#FFFFFF',
            opacity: 0.9,
          }} />
          <View style={{
            position: 'absolute',
            top: size * 0.15,
            right: size * 0.15,
            width: size * 0.12,
            height: size * 0.12,
            borderRadius: size * 0.06,
            backgroundColor: '#FFFFFF',
            opacity: 0.8,
          }} />
          <View style={{
            position: 'absolute',
            bottom: size * 0.2,
            left: size * 0.15,
            width: size * 0.1,
            height: size * 0.1,
            borderRadius: size * 0.05,
            backgroundColor: '#FFFFFF',
            opacity: 0.7,
          }} />
        </>
      )}
    </View>
  );
};

export const DashboardHeroCard: React.FC<DashboardHeroCardProps> = ({
  balance,
  isLoading,
  error,
  onPress,
  onOwesYouPress,
  onYouOwePress,
  onLocalPress,
  onHomePress,
  onRetry,
  onMoneyFlowPress,
}) => {
  const { colors, isDark } = useTheme();
  const [showInfoModal, setShowInfoModal] = useState(false);
  const enhancedCurrencyService = useEnhancedCurrencyService();
  const { cashFlowData, isLoading: cashFlowLoading } = useCashFlowAnalytics();
  const splitBreakdown = balance?.breakdown.split;
  const splitOwed = splitBreakdown?.owed ?? 0;
  const splitOwing = splitBreakdown?.owing ?? 0;

  // Calculate visual expressions based on split balances
  const owesYouExpression = useMemo(() => {
    if (!balance) return { type: 'neutral' as ExpressionType, faceColor: '#9CA3AF', eyeColor: '#FFFFFF', mouthShape: 'neutral' as const, hasSparkles: false, intensity: 0.3 };
    return getOwesYouExpression(splitOwed);
  }, [balance, splitOwed]);

  const youOweExpression = useMemo(() => {
    if (!balance) return { type: 'neutral' as ExpressionType, faceColor: '#9CA3AF', eyeColor: '#FFFFFF', mouthShape: 'neutral' as const, hasSparkles: false, intensity: 0.3 };
    return getYouOweExpression(splitOwing);
  }, [balance, splitOwing]);

  // Loading state
  if (isLoading) {
    return (
      <View style={{ marginHorizontal: 8, marginTop: 8, marginBottom: 16 }}>
        <LinearGradient
          colors={isDark ? ['#1E1B4B', '#312E81'] : ['#8B5CF6', '#6366F1']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 24,
            padding: 24,
            minHeight: 300,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <ActivityIndicator size="large" color="white" />
          <Text style={{ color: 'rgba(255,255,255,0.8)', marginTop: 12, fontSize: 14 }}>
            Loading balance...
          </Text>
        </LinearGradient>
      </View>
    );
  }

  // Error state
  if (error && !isLoading) {
    return (
      <View style={{ marginHorizontal: 8, marginTop: 8, marginBottom: 16 }}>
        <LinearGradient
          colors={isDark ? ['#7F1D1D', '#991B1B'] : ['#F87171', '#EF4444']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 24,
            padding: 24,
            minHeight: 200,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Ionicons name="alert-circle" size={32} color="white" />
          <Text style={{ color: 'white', fontSize: 16, fontWeight: '600', marginTop: 12, textAlign: 'center' }}>
            Failed to load balance
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 8, textAlign: 'center' }}>
            {error}
          </Text>
          {onRetry && (
            <TouchableOpacity
              onPress={onRetry}
              style={{
                marginTop: 16,
                backgroundColor: 'rgba(255,255,255,0.2)',
                paddingVertical: 10,
                paddingHorizontal: 20,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: 'white', fontSize: 14, fontWeight: '600' }}>Retry</Text>
            </TouchableOpacity>
          )}
        </LinearGradient>
      </View>
    );
  }

  // No balance state
  if (!balance) {
    return (
      <View style={{ marginHorizontal: 8, marginTop: 8, marginBottom: 16 }}>
        <LinearGradient
          colors={isDark ? ['#374151', '#4B5563'] : ['#9CA3AF', '#6B7280']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 24,
            padding: 24,
            minHeight: 200,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
            No balance data available
          </Text>
        </LinearGradient>
      </View>
    );
  }

  const totalSymbol = enhancedCurrencyService?.getCurrencySymbol(balance.primaryCurrency) ?? '$';
  const localSymbol = enhancedCurrencyService?.getCurrencySymbol(balance.breakdown.local.currency) ?? balance.breakdown.local.currency;
  const homeSymbol = enhancedCurrencyService?.getCurrencySymbol(balance.breakdown.home.currency) ?? balance.breakdown.home.currency;
  const isPositive = balance.convertedTotal >= 0;

  const formattedTotal = `${totalSymbol}${Math.abs(balance.convertedTotal).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  // Money flow data
  const currencySymbol = enhancedCurrencyService?.getCurrencySymbol(cashFlowData?.currency || balance.primaryCurrency) || totalSymbol;
  const inflow = cashFlowData?.inflow.amount || 0;
  const outflow = cashFlowData?.outflow.amount || 0;
  const netFlow = cashFlowData?.netFlow.amount || 0;
  const inflowTrend = cashFlowData?.inflow.trend || 0;
  const outflowTrend = cashFlowData?.outflow.trend || 0;
  const netFlowTrend = cashFlowData?.netFlow.trend || 0;

  return (
    <>
      <View style={{ marginHorizontal: 8, marginTop: 8, marginBottom: 16 }}>
        <LinearGradient
          colors={isDark ? ['#1E1B4B', '#312E81', '#4C1D95'] : ['#8B5CF6', '#6366F1', '#4F46E5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 20,
            padding: 18,
            shadowColor: isDark ? '#1E1B4B' : '#8B5CF6',
            shadowOpacity: 0.4,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 12 },
            elevation: 10,
          }}
        >
          {/* Enhanced Header with Total Balance */}
          <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.9}
            style={{ marginBottom: 18 }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <View style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Ionicons name="wallet" size={14} color="white" />
                  </View>
                  <Text style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, fontWeight: '700' }}>
                    Total Available Balance
                  </Text>
                </View>
                <Text style={{ color: 'white', fontSize: 36, fontWeight: '900', letterSpacing: -0.8, marginBottom: 6 }}>
                  {isPositive ? '' : '-'}{formattedTotal}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{
                    paddingHorizontal: 6,
                    paddingVertical: 3,
                    borderRadius: 6,
                    backgroundColor: 'rgba(255,255,255,0.15)',
                  }}>
                    <Text style={{ color: 'rgba(255,255,255,0.95)', fontSize: 10, fontWeight: '700' }}>
                      {balance.primaryCurrency}
                    </Text>
                  </View>
                  <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11 }}>
                    All currencies converted
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setShowInfoModal(true)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: 'rgba(255,255,255,0.18)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessible={true}
                accessibilityLabel="Balance information"
                accessibilityRole="button"
              >
                <Ionicons name="information-circle-outline" size={18} color="white" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>

          {/* Subtle Divider */}
          <View style={{
            height: 1,
            backgroundColor: 'rgba(255,255,255,0.15)',
            marginBottom: 16,
            marginHorizontal: -4,
          }} />

          {/* Enhanced Local and Home Finances */}
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
            {/* Local Finances */}
            <TouchableOpacity
              onPress={onLocalPress}
              activeOpacity={0.85}
              style={{ flex: 1 }}
            >
              <View style={{
                padding: 14,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.18)',
                borderWidth: 1.5,
                borderColor: 'rgba(255,255,255,0.25)',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: 'rgba(255,255,255,0.25)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 6,
                  }}>
                    <Ionicons name="location" size={12} color="white" />
                  </View>
                  <Text style={{ color: 'rgba(255,255,255,0.95)', fontSize: 12, fontWeight: '700' }}>
                    Local
                  </Text>
                </View>
                <Text style={{ color: 'white', fontSize: 18, fontWeight: '800', marginBottom: 3 }}>
                  {localSymbol}{balance.breakdown.local.net.toFixed(2)}
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>
                  {balance.breakdown.local.currency}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Home Finances */}
            <TouchableOpacity
              onPress={onHomePress}
              activeOpacity={0.85}
              style={{ flex: 1 }}
            >
              <View style={{
                padding: 14,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.18)',
                borderWidth: 1.5,
                borderColor: 'rgba(255,255,255,0.25)',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: 'rgba(255,255,255,0.25)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 6,
                  }}>
                    <Ionicons name="home" size={12} color="white" />
                  </View>
                  <Text style={{ color: 'rgba(255,255,255,0.95)', fontSize: 12, fontWeight: '700' }}>
                    Home
                  </Text>
                </View>
                <Text style={{ color: 'white', fontSize: 18, fontWeight: '800', marginBottom: 3 }}>
                  {homeSymbol}{balance.breakdown.home.net.toFixed(2)}
                </Text>
              <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11, marginBottom: 2 }}>
                {balance.breakdown.home.currency}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 10 }}>
                ({totalSymbol}{balance.breakdown.home.convertedToPrimary.toFixed(2)} converted)
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Enhanced Money Flow Section - Improved with Mini Visualization */}
          {cashFlowData && (() => {
            // Calculate percentages for visualization
            const total = inflow + Math.abs(outflow);
            const inflowPercentage = total > 0 ? (inflow / total) * 100 : 0;
            const outflowPercentage = total > 0 ? (Math.abs(outflow) / total) * 100 : 0;
            
            // Generate quick insight
            const getQuickInsight = () => {
              if (netFlow < 0) {
                return {
                  text: `Spending ${currencySymbol}${Math.abs(netFlow).toFixed(0)} more than income`,
                  color: '#EF4444',
                  icon: 'warning',
                };
              } else if (netFlow > 0 && netFlowTrend > 10) {
                return {
                  text: `Great! Net flow improved ${netFlowTrend.toFixed(0)}%`,
                  color: '#10B981',
                  icon: 'checkmark-circle',
                };
              } else if (outflowTrend > 20) {
                return {
                  text: `Spending increased ${outflowTrend.toFixed(0)}% vs last month`,
                  color: '#F59E0B',
                  icon: 'trending-up',
                };
              }
              return null;
            };
            
            const quickInsight = getQuickInsight();
            
            return (
              <TouchableOpacity
                onPress={onMoneyFlowPress}
                activeOpacity={0.85}
                style={{ marginBottom: 16 }}
              >
                <View style={{
                  padding: 16,
                  borderRadius: 16,
                  backgroundColor: 'rgba(255,255,255,0.15)',
                  borderWidth: 1.5,
                  borderColor: 'rgba(255,255,255,0.22)',
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <Ionicons name="swap-vertical" size={14} color="white" />
                      </View>
                      <Text style={{ color: 'rgba(255,255,255,0.95)', fontSize: 13, fontWeight: '700' }}>
                        Money Flow
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
                  </View>
                  
                  {/* Mini Flow Visualization */}
                  <View style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
                      {inflowPercentage > 0 && (
                        <View style={{
                          width: `${inflowPercentage}%`,
                          backgroundColor: '#10B981',
                          height: '100%',
                        }} />
                      )}
                      {outflowPercentage > 0 && (
                        <View style={{
                          width: `${outflowPercentage}%`,
                          backgroundColor: '#EF4444',
                          height: '100%',
                        }} />
                      )}
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 10 }}>
                        In: {inflowPercentage.toFixed(0)}%
                      </Text>
                      <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 10 }}>
                        Out: {outflowPercentage.toFixed(0)}%
                      </Text>
                    </View>
                  </View>
                  
                  {/* Quick Insight */}
                  {quickInsight && (
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      padding: 10,
                      borderRadius: 8,
                      backgroundColor: quickInsight.color + '20',
                      marginBottom: 12,
                    }}>
                      <Ionicons name={quickInsight.icon as any} size={16} color={quickInsight.color} />
                      <Text style={{ flex: 1, color: 'white', fontSize: 12, fontWeight: '600' }}>
                        {quickInsight.text}
                      </Text>
                    </View>
                  )}
                  
                  <View style={{ flexDirection: 'row', justifyContent: 'space-around', gap: 8 }}>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <View style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: 'rgba(16, 185, 129, 0.2)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 4,
                      }}>
                        <Ionicons name="arrow-down" size={16} color="#10B981" />
                      </View>
                      <Text style={{ color: '#10B981', fontSize: 14, fontWeight: '800', marginBottom: 2 }}>
                        {currencySymbol}{inflow.toFixed(0)}
                      </Text>
                      <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '600' }}>Inflow</Text>
                    </View>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <View style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: 'rgba(239, 68, 68, 0.2)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 4,
                      }}>
                        <Ionicons name="arrow-up" size={16} color="#EF4444" />
                      </View>
                      <Text style={{ color: '#EF4444', fontSize: 14, fontWeight: '800', marginBottom: 2 }}>
                        {currencySymbol}{outflow.toFixed(0)}
                      </Text>
                      <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '600' }}>Outflow</Text>
                    </View>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <View style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: netFlow >= 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 4,
                      }}>
                        <Ionicons 
                          name={netFlow >= 0 ? 'trending-up' : 'trending-down'} 
                          size={16} 
                          color={netFlow >= 0 ? '#10B981' : '#EF4444'} 
                        />
                      </View>
                      <Text style={{ 
                        color: netFlow >= 0 ? '#10B981' : '#EF4444', 
                        fontSize: 14, 
                        fontWeight: '800', 
                        marginBottom: 2 
                      }}>
                        {netFlow >= 0 ? '+' : ''}{currencySymbol}{netFlow.toFixed(0)}
                      </Text>
                      <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '600' }}>Net</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })()}

          {/* Enhanced Owes You and You Owe with Visual Indicators */}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {/* Owes You - Green with Dynamic Icon */}
            <TouchableOpacity
              onPress={onOwesYouPress}
              activeOpacity={0.85}
              style={{ flex: 1 }}
            >
              <LinearGradient
                colors={['#10B981', '#059669']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  padding: 16,
                  borderRadius: 18,
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: 'rgba(255,255,255,0.25)',
                  shadowColor: '#10B981',
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 4,
                }}
              >
                <View style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: `rgba(255,255,255,${0.18 + owesYouExpression.intensity * 0.12})`,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 10,
                  borderWidth: 2.5,
                  borderColor: `rgba(255,255,255,${0.25 + owesYouExpression.intensity * 0.15})`,
                  shadowColor: owesYouExpression.faceColor,
                  shadowOpacity: 0.3,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: 3,
                }}>
                  <ExpressionFace expression={owesYouExpression} size={48} />
                </View>
                <Text style={{ color: 'white', fontSize: 18, fontWeight: '800', marginBottom: 4 }}>
                  {totalSymbol}{Math.abs(splitOwed).toFixed(2)}
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.95)', fontSize: 12, fontWeight: '700' }}>
                  Owes You
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* You Owe - Red with Dynamic Icon */}
            <TouchableOpacity
              onPress={onYouOwePress}
              activeOpacity={0.85}
              style={{ flex: 1 }}
            >
              <LinearGradient
                colors={['#EF4444', '#DC2626']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  padding: 16,
                  borderRadius: 18,
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: 'rgba(255,255,255,0.25)',
                  shadowColor: '#EF4444',
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 4,
                }}
              >
                <View style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: `rgba(255,255,255,${0.18 + youOweExpression.intensity * 0.12})`,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 10,
                  borderWidth: 2.5,
                  borderColor: `rgba(255,255,255,${0.25 + youOweExpression.intensity * 0.15})`,
                  shadowColor: youOweExpression.faceColor,
                  shadowOpacity: 0.3,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: 3,
                }}>
                  <ExpressionFace expression={youOweExpression} size={48} />
                </View>
                <Text style={{ color: 'white', fontSize: 18, fontWeight: '800', marginBottom: 4 }}>
                  {totalSymbol}{Math.abs(splitOwing).toFixed(2)}
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.95)', fontSize: 12, fontWeight: '700' }}>
                  You Owe
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </LinearGradient>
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
            paddingHorizontal: 20,
          }}
          activeOpacity={1}
          onPress={() => setShowInfoModal(false)}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            <LinearGradient
              colors={isDark ? ['#312E81', '#1E1B4B'] : ['#6366F1', '#8B5CF6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 24,
                padding: 24,
                maxWidth: 320,
                shadowColor: '#000',
                shadowOpacity: 0.3,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 10 },
                elevation: 10,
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
                  marginRight: 12,
                }}>
                  <Ionicons name="information-circle" size={20} color="white" />
                </View>
                <Text style={{
                  fontSize: 18,
                  fontWeight: '700',
                  color: 'white',
                  flex: 1,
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
                    justifyContent: 'center',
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
                fontWeight: '500',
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
                    marginRight: 12,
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
                    marginRight: 12,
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
                    marginRight: 12,
                  }} />
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600' }}>
                    Split Bills - Money owed to/from friends (includes billchop transactions)
                  </Text>
                </View>
              </View>

              <Text style={{
                fontSize: 13,
                color: 'rgba(255,255,255,0.7)',
                lineHeight: 18,
                fontStyle: 'italic',
              }}>
                Exchange rates are updated in real-time to ensure accurate conversions.
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
};
