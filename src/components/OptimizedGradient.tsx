import React, { memo } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ViewStyle } from 'react-native';

// Pre-defined gradient configurations for better performance
export const GRADIENT_PRESETS = {
  primary: {
    colors: ['#60A5FA', '#818CF8', '#A78BFA'], // Medium brightness gradient - brighter than original but not too light
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 }
  },
  secondary: {
    colors: ['#3B82F6', '#8B5CF6'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 }
  },
  success: {
    colors: ['#10B981', '#34D399'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 }
  },
  warning: {
    colors: ['#F59E0B', '#FBBF24'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 }
  },
  danger: {
    colors: ['#EF4444', '#F87171'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 }
  },
  neutral: {
    colors: ['#6B7280', '#9CA3AF'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 }
  }
} as const;

type GradientPreset = keyof typeof GRADIENT_PRESETS;

interface OptimizedGradientProps {
  preset?: GradientPreset;
  colors?: readonly [string, string, ...string[]];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  style?: ViewStyle;
  children?: React.ReactNode;
}

// Memoized gradient component for better performance
export const OptimizedGradient = memo<OptimizedGradientProps>(({
  preset = 'primary',
  colors,
  start,
  end,
  style,
  children
}) => {
  const gradientConfig = preset ? GRADIENT_PRESETS[preset] : {
    colors: (colors && colors.length >= 2 ? colors : ['#60A5FA', '#A78BFA']) as readonly [string, string, ...string[]],
    start: start || { x: 0, y: 0 },
    end: end || { x: 1, y: 1 }
  };

  const resolvedColors = (colors ?? gradientConfig.colors) as readonly [string, string, ...string[]];

  return (
    <LinearGradient
      colors={resolvedColors}
      start={gradientConfig.start}
      end={gradientConfig.end}
      style={style}
    >
      {children}
    </LinearGradient>
  );
});

OptimizedGradient.displayName = 'OptimizedGradient';

// Export commonly used gradients as named components for even better performance
export const PrimaryGradient = memo<Omit<OptimizedGradientProps, 'preset'>>((props) => (
  <OptimizedGradient preset="primary" {...props} />
));

export const SecondaryGradient = memo<Omit<OptimizedGradientProps, 'preset'>>((props) => (
  <OptimizedGradient preset="secondary" {...props} />
));

export const SuccessGradient = memo<Omit<OptimizedGradientProps, 'preset'>>((props) => (
  <OptimizedGradient preset="success" {...props} />
));

export const WarningGradient = memo<Omit<OptimizedGradientProps, 'preset'>>((props) => (
  <OptimizedGradient preset="warning" {...props} />
));

export const DangerGradient = memo<Omit<OptimizedGradientProps, 'preset'>>((props) => (
  <OptimizedGradient preset="danger" {...props} />
));

export const NeutralGradient = memo<Omit<OptimizedGradientProps, 'preset'>>((props) => (
  <OptimizedGradient preset="neutral" {...props} />
));

PrimaryGradient.displayName = 'PrimaryGradient';
SecondaryGradient.displayName = 'SecondaryGradient';
SuccessGradient.displayName = 'SuccessGradient';
WarningGradient.displayName = 'WarningGradient';
DangerGradient.displayName = 'DangerGradient';
NeutralGradient.displayName = 'NeutralGradient';
