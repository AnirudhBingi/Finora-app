/**
 * Victory Native Bar Chart Wrapper
 * 
 * Provides accessible, theme-aware bar charts using Victory Native
 * with automatic fallback to custom implementation if Victory is unavailable
 */

import React, { useMemo } from 'react';
import { View, Text, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AccessibleChartContainer } from './AccessibleChartContainer';

export interface BarChartSegment {
  label: string;
  value: number;
  color?: string;
}

export interface BarChartProps {
  data: BarChartSegment[];
  width: number;
  height: number;
  isDark?: boolean;
  title?: string;
  description?: string;
  enableShare?: boolean;
}

export const VictoryBarChart: React.FC<BarChartProps> = ({
  data,
  width,
  height,
  isDark,
  title = 'Spending Comparison',
  description = 'Bar chart comparing category totals.',
  enableShare = true,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const darkMode = isDark ?? themeIsDark;

  // Try to use Victory Native, fallback to custom implementation
  const VictoryComponents = useMemo(() => {
    try {
      const victory = require('victory-native');
      return {
        VictoryChart: victory.VictoryChart,
        VictoryBar: victory.VictoryBar,
        VictoryAxis: victory.VictoryAxis,
        VictoryTheme: victory.VictoryTheme,
      };
    } catch {
      return null;
    }
  }, []);

  // Prepare data for Victory
  const victoryData = useMemo(() => {
    return data.map((item, index) => ({
      x: item.label,
      y: item.value,
      fill: item.color || '#3B82F6',
    }));
  }, [data]);

  const highestValue = data.length ? Math.max(...data.map((segment) => segment.value)) : 0;
  const summary = data.length
    ? `Bar chart with ${data.length} categories. Highest value ${highestValue.toFixed(0)}.`
    : 'No bar data available.';

  // Fallback to custom implementation if Victory not available
  if (!VictoryComponents) {
    const { CustomBarChart } = require('../CustomCharts');
    return (
      <CustomBarChart
        data={data}
        width={width}
        height={height}
        isDark={darkMode}
        title={title}
        description={description}
      />
    );
  }

  const { VictoryChart, VictoryBar, VictoryAxis, VictoryTheme } = VictoryComponents;
  const theme = darkMode ? VictoryTheme.dark : VictoryTheme.material;

  return (
    <AccessibleChartContainer
      enableShare={enableShare}
      title={title}
      titleColor={darkMode ? '#F9FAFB' : '#111827'}
      description={description}
      summary={summary}
      containerStyle={{
        backgroundColor: darkMode ? '#1F2937' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginVertical: 8,
      }}
      shareIconColor={darkMode ? '#E5E7EB' : '#6B7280'}
    >
      <View style={{ width, height }}>
        <VictoryChart
          width={width}
          height={height}
          theme={theme}
          padding={{ left: 50, right: 20, top: 20, bottom: 60 }}
          domainPadding={{ x: 20 }}
          accessibilityLabel={title}
          accessibilityHint={description}
        >
          <VictoryAxis
            style={{
              axis: { stroke: darkMode ? '#6B7280' : '#9CA3AF' },
              tickLabels: {
                fill: darkMode ? '#9CA3AF' : '#6B7280',
                fontSize: 10,
                angle: -45,
                textAnchor: 'end',
              },
              grid: { stroke: darkMode ? '#374151' : '#E5E7EB', strokeDasharray: '4,4' },
            }}
          />
          <VictoryAxis
            dependentAxis
            style={{
              axis: { stroke: darkMode ? '#6B7280' : '#9CA3AF' },
              tickLabels: { fill: darkMode ? '#9CA3AF' : '#6B7280', fontSize: 10 },
              grid: { stroke: darkMode ? '#374151' : '#E5E7EB', strokeDasharray: '4,4' },
            }}
            tickFormat={(t: number) => `$${t}`}
          />
          <VictoryBar
            data={victoryData}
            style={{
              data: {
                fill: ({ datum }: { datum: { fill: string } }) => datum.fill,
              },
            }}
            animate={{
              duration: 1000,
              onLoad: { duration: 500 },
            }}
            accessibilityLabel={(datum: { x: string; y: number }) => `${datum.x}: $${datum.y}`}
            accessibilityHint="Bar chart showing category spending"
          />
        </VictoryChart>
      </View>
    </AccessibleChartContainer>
  );
};

