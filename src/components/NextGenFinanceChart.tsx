import React, { useEffect, useRef } from 'react';
import { View, Text, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  withSpring,
  interpolate,
  Easing
} from 'react-native-reanimated';
import { useTheme, getSafeColor, getSafeColorWithAlpha } from '../context/ThemeContext';

const { width: screenWidth } = Dimensions.get('window');

interface FinanceChartData {
  income: number;
  expenses: number;
  balance: number;
  savingsRate: number;
  trend: 'up' | 'down' | 'stable';
  trendValue: number;
}

interface NextGenFinanceChartProps {
  title: string;
  subtitle: string;
  data: FinanceChartData;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  size?: 'small' | 'medium';
}

export const NextGenFinanceChart: React.FC<NextGenFinanceChartProps> = ({
  title,
  subtitle,
  data,
  color,
  icon,
  onPress,
  size = 'medium'
}) => {
  const { colors } = useTheme();
  const chartWidth = size === 'small' ? 140 : 160;
  const chartHeight = size === 'small' ? 100 : 120;
  
  // Animation values
  const progressValue = useSharedValue(0);
  const scaleValue = useSharedValue(0.8);
  const opacityValue = useSharedValue(0);
  
  // Calculate metrics
  const totalFlow = data.income + Math.abs(data.expenses);
  const incomePercentage = totalFlow > 0 ? (data.income / totalFlow) * 100 : 0;
  const expensePercentage = totalFlow > 0 ? (Math.abs(data.expenses) / totalFlow) * 100 : 0;
  const savingsPercentage = Math.max(0, Math.min(100, data.savingsRate));
  
  // Animate on mount
  useEffect(() => {
    progressValue.value = withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) });
    scaleValue.value = withSpring(1, { damping: 15, stiffness: 150 });
    opacityValue.value = withTiming(1, { duration: 800 });
  }, []);
  
  // Animated styles
  const chartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleValue.value }],
    opacity: opacityValue.value,
  }));
  
  const incomeBarStyle = useAnimatedStyle(() => ({
    width: `${interpolate(progressValue.value, [0, 1], [0, incomePercentage])}%`,
  }));
  
  const expenseBarStyle = useAnimatedStyle(() => ({
    width: `${interpolate(progressValue.value, [0, 1], [0, expensePercentage])}%`,
  }));
  
  const savingsRingStyle = useAnimatedStyle(() => ({
    strokeDashoffset: interpolate(progressValue.value, [0, 1], [283, 283 - (savingsPercentage * 2.83)]),
  }));

  return (
    <Animated.View style={[chartStyle]}>
      <LinearGradient
        colors={[color, `${color}DD`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: chartWidth,
          height: chartHeight,
          borderRadius: 16,
          padding: 12,
          shadowColor: color,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <View style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: 'rgba(255,255,255,0.3)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 6
          }}>
            <Ionicons name={icon} size={10} color="white" />
          </View>
          <Text style={{
            fontSize: 11,
            fontWeight: '600',
            color: 'white',
            flex: 1
          }}>
            {title}
          </Text>
        </View>
        
        {/* Balance Display */}
        <View style={{ alignItems: 'center', marginBottom: 8 }}>
          <Text style={{
            fontSize: size === 'small' ? 16 : 18,
            fontWeight: '800',
            color: 'white',
            marginBottom: 2
          }}>
            ${data.balance.toFixed(0)}
          </Text>
          <Text style={{
            fontSize: 9,
            color: 'rgba(255,255,255,0.8)',
            textAlign: 'center'
          }}>
            {subtitle}
          </Text>
        </View>
        
        {/* Flow Visualization */}
        <View style={{ flexDirection: 'row', height: 4, marginBottom: 6 }}>
          <Animated.View style={[{
            height: 4,
            backgroundColor: 'rgba(255,255,255,0.8)',
            borderTopLeftRadius: 2,
            borderBottomLeftRadius: 2,
          }, incomeBarStyle]} />
          <Animated.View style={[{
            height: 4,
            backgroundColor: 'rgba(255,255,255,0.4)',
            borderTopRightRadius: 2,
            borderBottomRightRadius: 2,
          }, expenseBarStyle]} />
        </View>
        
        {/* Savings Ring Indicator */}
        <View style={{ alignItems: 'center' }}>
          <View style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            borderWidth: 2,
            borderColor: 'rgba(255,255,255,0.3)',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative'
          }}>
            <View style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.8)',
              borderTopColor: 'transparent',
              borderRightColor: 'transparent',
              transform: [{ rotate: '-45deg' }]
            }} />
            <Text style={{
              position: 'absolute',
              fontSize: 7,
              fontWeight: '700',
              color: 'white',
              textAlign: 'center'
            }}>
              {savingsPercentage.toFixed(0)}%
            </Text>
          </View>
        </View>
        
        {/* Trend Indicator */}
        {data.trend !== 'stable' && (
          <View style={{
            position: 'absolute',
            top: 8,
            right: 8,
            flexDirection: 'row',
            alignItems: 'center'
          }}>
            <Ionicons 
              name={data.trend === 'up' ? 'trending-up' : 'trending-down'} 
              size={8} 
              color="rgba(255,255,255,0.9)" 
            />
            <Text style={{
              fontSize: 7,
              color: 'rgba(255,255,255,0.9)',
              marginLeft: 2,
              fontWeight: '600'
            }}>
              {data.trendValue.toFixed(0)}%
            </Text>
          </View>
        )}
      </LinearGradient>
    </Animated.View>
  );
};

// Advanced Multi-Metric Chart Component
interface AdvancedFinanceMetricsProps {
  homeData: FinanceChartData;
  localData: FinanceChartData;
  onHomePress?: () => void;
  onLocalPress?: () => void;
}

export const AdvancedFinanceMetrics: React.FC<AdvancedFinanceMetricsProps> = ({
  homeData,
  localData,
  onHomePress,
  onLocalPress
}) => {
  const { colors } = useTheme();
  const containerOpacity = useSharedValue(0);
  const containerScale = useSharedValue(0.9);
  
  useEffect(() => {
    containerOpacity.value = withTiming(1, { duration: 600 });
    containerScale.value = withSpring(1, { damping: 12, stiffness: 100 });
  }, []);
  
  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
    transform: [{ scale: containerScale.value }],
  }));

  return (
    <Animated.View style={[containerStyle, {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 12
    }]}>
      <NextGenFinanceChart
        title="Home"
        subtitle="Home Country"
        data={homeData}
        color="#8B5CF6"
        icon="flag"
        onPress={onHomePress}
        size="medium"
      />
      <NextGenFinanceChart
        title="Local"
        subtitle="Current Location"
        data={localData}
        color="#06B6D4"
        icon="location"
        onPress={onLocalPress}
        size="medium"
      />
    </Animated.View>
  );
};
