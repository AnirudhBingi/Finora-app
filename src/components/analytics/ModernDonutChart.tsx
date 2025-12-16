/**
 * Modern Donut Chart Component
 * Professional-grade data visualization with animations and gradients
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import Svg, { Path, Circle, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import Animated, { 
  useSharedValue, 
  withTiming, 
  withSpring,
  Easing,
  FadeInRight,
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';

const { width: screenWidth } = Dimensions.get('window');

interface DonutChartData {
  name: string;
  amount: number;
  color: string;
}

interface ModernDonutChartProps {
  data: DonutChartData[];
  width?: number;
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  showCenterStats?: boolean;
  totalLabel?: string;
}

export const ModernDonutChart: React.FC<ModernDonutChartProps> = ({
  data,
  width = screenWidth - 80,
  height = 320,
  innerRadius = 0.65,
  outerRadius = 0.95,
  showCenterStats = true,
  totalLabel = 'Total',
}) => {
  const { colors, isDark } = useTheme();
  const total = data.reduce((sum, item) => sum + item.amount, 0);
  
  // Calculate dimensions - reduced height, increased width
  const chartHeight = Math.min(height, 220); // Reduced height
  const chartWidth = Math.max(width, screenWidth - 32); // Use more width
  
  const centerX = chartWidth / 2;
  const centerY = chartHeight / 2;
  const radius = Math.min(chartWidth, chartHeight) / 2.8; // Slightly smaller to fit better
  const innerR = radius * innerRadius;
  const outerR = radius * outerRadius;
  
  // Animation values
  const progress = useSharedValue(0);
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);
  
  useEffect(() => {
    // Entrance animation
    scale.value = withSpring(1, { damping: 12, stiffness: 100 });
    opacity.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
    progress.value = withTiming(1, { duration: 1200, easing: Easing.out(Easing.cubic) });
  }, []);
  
  // Calculate slices with animations
  let currentAngle = -90;
  const slices = data.map((item, index) => {
    const percentage = item.amount / total;
    const angle = percentage * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    
    // Convert to radians
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    
    // Calculate arc path for donut
    const x1 = centerX + outerR * Math.cos(startRad);
    const y1 = centerY + outerR * Math.sin(startRad);
    const x2 = centerX + outerR * Math.cos(endRad);
    const y2 = centerY + outerR * Math.sin(endRad);
    
    const x3 = centerX + innerR * Math.cos(endRad);
    const y3 = centerY + innerR * Math.sin(endRad);
    const x4 = centerX + innerR * Math.cos(startRad);
    const y4 = centerY + innerR * Math.sin(startRad);
    
    const largeArc = angle > 180 ? 1 : 0;
    
    const pathData = `
      M ${x1} ${y1}
      A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2}
      L ${x3} ${y3}
      A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4}
      Z
    `;
    
    currentAngle += angle;
    
    return {
      ...item,
      pathData,
      percentage: percentage * 100,
      startAngle,
      endAngle,
      midAngle: startAngle + angle / 2,
      index,
    };
  });
  
  // Generate gradient colors
  const getGradientId = (index: number) => `gradient-${index}`;
  const getGradientColors = (baseColor: string) => {
    // Create lighter and darker variants for gradient
    return {
      start: baseColor + 'FF',
      end: baseColor + 'CC',
    };
  };
  
  return (
    <View style={styles.container}>
      <ScrollView 
        horizontal={false}
        showsVerticalScrollIndicator={false}
        style={{ maxHeight: 400 }}
      >
        <Animated.View
          style={[
            styles.chartContainer,
            {
              width: chartWidth,
              height: chartHeight,
              opacity,
              transform: [{ scale }],
            },
          ]}
        >
          <Svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          <Defs>
            {slices.map((slice, index) => {
              const gradient = getGradientColors(slice.color);
              return (
                <LinearGradient
                  key={getGradientId(index)}
                  id={getGradientId(index)}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <Stop offset="0%" stopColor={gradient.start} stopOpacity="1" />
                  <Stop offset="100%" stopColor={gradient.end} stopOpacity="1" />
                </LinearGradient>
              );
            })}
          </Defs>
          
          {/* Animated slices */}
          {slices.map((slice, index) => {
            return (
              <Path
                key={index}
                d={slice.pathData}
                fill={`url(#${getGradientId(index)})`}
                stroke={isDark ? '#1F2937' : '#FFFFFF'}
                strokeWidth={3}
                strokeLinejoin="round"
                opacity={0.95}
              />
            );
          })}
          
          {/* Center circle for donut effect */}
          <Circle
            cx={centerX}
            cy={centerY}
            r={innerR}
            fill={isDark ? '#1F2937' : '#FFFFFF'}
          />
        </Svg>
        
        {/* Center stats */}
        {showCenterStats && (
          <View style={styles.centerStats}>
            <Text style={[styles.centerLabel, { color: colors.textSecondary }]}>
              {totalLabel}
            </Text>
            <Text style={[styles.centerValue, { color: colors.textPrimary }]}>
              ${total.toLocaleString()}
            </Text>
            <Text style={[styles.centerSubtext, { color: colors.textSecondary }]}>
              {data.length} categories
            </Text>
          </View>
        )}
      </Animated.View>
      
      {/* Enhanced Legend */}
      <View style={styles.legendContainer}>
        {slices.map((slice, index) => {
          return (
            <Animated.View
              key={index}
              entering={FadeInRight.delay(index * 100)}
              style={styles.legendItem}
            >
              <View style={styles.legendIndicator}>
                <View
                  style={[
                    styles.legendDot,
                    {
                      backgroundColor: slice.color,
                      shadowColor: slice.color,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.3,
                      shadowRadius: 4,
                      elevation: 3,
                    },
                  ]}
                />
              </View>
              <View style={styles.legendContent}>
                <Text
                  style={[styles.legendName, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {slice.name}
                </Text>
                <View style={styles.legendDetails}>
                  <Text
                    style={[styles.legendAmount, { color: colors.textPrimary }]}
                  >
                    ${slice.amount.toLocaleString()}
                  </Text>
                  <Text
                    style={[styles.legendPercentage, { color: colors.textSecondary }]}
                  >
                    {slice.percentage.toFixed(1)}%
                  </Text>
                </View>
              </View>
            </Animated.View>
          );
        })}
      </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 12,
  },
  centerStats: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -50 }, { translateY: -50 }],
  },
  centerLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  centerValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 2,
    letterSpacing: -0.5,
  },
  centerSubtext: {
    fontSize: 11,
    fontWeight: '500',
  },
  legendContainer: {
    width: '100%',
    marginTop: 16,
    gap: 10,
    paddingBottom: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  legendIndicator: {
    marginRight: 12,
  },
  legendDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  legendContent: {
    flex: 1,
  },
  legendName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  legendDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendAmount: {
    fontSize: 13,
    fontWeight: '600',
  },
  legendPercentage: {
    fontSize: 12,
    fontWeight: '500',
  },
});

// Note: withDelay is available from react-native-reanimated

