import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Line, Rect, Text as SvgText } from 'react-native-svg';
import Animated, { useAnimatedProps, withTiming, useSharedValue } from 'react-native-reanimated';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  progress: number; // 0-100
  size?: number;
  strokeWidth?: number;
  color?: string;
}

/**
 * Circular Progress Ring
 */
export const ProgressRing: React.FC<ProgressRingProps> = ({ 
  progress, 
  size = 50, 
  strokeWidth = 4,
  color = 'white'
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(progress, { duration: 1000 });
  }, [progress]);

  const animatedProps = useAnimatedProps(() => {
    const strokeDashoffset = circumference - (animatedProgress.value / 100) * circumference;
    return {
      strokeDashoffset: strokeDashoffset,
    } as any;
  });

  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      {/* Background circle */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        opacity={0.2}
      />
      {/* Progress circle */}
      <AnimatedCircle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeLinecap="round"
        animatedProps={animatedProps}
      />
    </Svg>
  );
};

interface MiniBarChartProps {
  data: number[]; // Array of values (normalized 0-1)
  color?: string;
  width?: number;
  height?: number;
}

/**
 * Mini Bar Chart
 */
export const MiniBarChart: React.FC<MiniBarChartProps> = ({ 
  data, 
  color = 'white',
  width = 60,
  height = 30
}) => {
  const barWidth = (width - (data.length - 1) * 2) / data.length;
  const maxValue = Math.max(...data, 0.1);

  return (
    <Svg width={width} height={height}>
      {data.map((value, index) => {
        const barHeight = (value / maxValue) * height;
        const x = index * (barWidth + 2);
        return (
          <Rect
            key={index}
            x={x}
            y={height - barHeight}
            width={barWidth}
            height={barHeight}
            fill={color}
            opacity={0.7}
            rx={2}
          />
        );
      })}
    </Svg>
  );
};

interface MiniSparklineProps {
  data: number[]; // Array of values (normalized 0-1)
  color?: string;
  width?: number;
  height?: number;
}

/**
 * Mini Sparkline
 */
export const MiniSparkline: React.FC<MiniSparklineProps> = ({ 
  data, 
  color = 'white',
  width = 60,
  height = 30
}) => {
  if (data.length < 2) return null;

  const stepX = width / (data.length - 1);
  const maxValue = Math.max(...data, 0.1);
  
  const points = data.map((value, index) => {
    const x = index * stepX;
    const y = height - (value / maxValue) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <Svg width={width} height={height}>
      <Path
        d={`M ${points}`}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.8}
      />
      {/* Fill area */}
      <Path
        d={`M ${points} L ${width},${height} L 0,${height} Z`}
        fill={color}
        opacity={0.15}
      />
    </Svg>
  );
};

interface HorizontalProgressBarProps {
  progress: number; // 0-100
  width?: number;
  height?: number;
  color?: string;
}

/**
 * Horizontal Progress Bar
 */
export const HorizontalProgressBar: React.FC<HorizontalProgressBarProps> = ({ 
  progress, 
  width = 60,
  height = 6,
  color = 'white'
}) => {
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(progress, { duration: 800 });
  }, [progress]);

  const animatedProps = useAnimatedProps(() => {
    const widthValue = (animatedProgress.value / 100) * width;
    return {
      width: widthValue,
    };
  });

  return (
    <View style={{ width, height, backgroundColor: `${color}20`, borderRadius: height / 2, overflow: 'hidden' }}>
      <Animated.View
        style={[
          {
            height: '100%',
            backgroundColor: color,
            borderRadius: height / 2,
            opacity: 0.8,
          },
          animatedProps,
        ]}
      />
    </View>
  );
};

