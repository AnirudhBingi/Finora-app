/**
 * Victory Native Line Chart Wrapper
 * 
 * Provides accessible, theme-aware line charts using Victory Native
 * with automatic fallback to custom implementation if Victory is unavailable
 */

import React, { useMemo } from 'react';
import { View, Text, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AccessibleChartContainer } from './AccessibleChartContainer';

export interface LineChartData {
  labels: string[];
  data: number[];
}

export interface LineChartProps {
  data: LineChartData;
  width: number;
  height: number;
  isDark?: boolean;
  title?: string;
  description?: string;
}

export const VictoryLineChart: React.FC<LineChartProps> = ({
  data,
  width,
  height,
  isDark,
  title = 'Trend Overview',
  description = 'Line chart visualising values over time.',
}) => {
  const { isDark: themeIsDark } = useTheme();
  const darkMode = isDark ?? themeIsDark;

  // Try to use Victory Native, fallback to custom implementation
  const VictoryComponents = useMemo(() => {
    try {
      const victory = require('victory-native');
      return {
        VictoryChart: victory.VictoryChart,
        VictoryLine: victory.VictoryLine,
        VictoryAxis: victory.VictoryAxis,
        VictoryTheme: victory.VictoryTheme,
      };
    } catch {
      return null;
    }
  }, []);

  // Prepare data for Victory
  const victoryData = useMemo(() => {
    return data.data.map((value, index) => ({
      x: data.labels[index] || index,
      y: value,
    }));
  }, [data]);

  const maxValue = Math.max(...data.data, 1);
  const minValue = Math.min(...data.data, 0);
  const lastValue = data.data[data.data.length - 1];
  const summary = data.labels.length
    ? `Values range between $${minValue.toFixed(0)} and $${maxValue.toFixed(0)} across ${data.labels.length} periods. Latest value ${lastValue?.toFixed(0) ?? '0'} dollars.`
    : 'No time-series data available.';

  // Fallback to custom implementation if Victory not available
  if (!VictoryComponents) {
    // Import and use custom implementation
    const { CustomLineChart } = require('../CustomCharts');
    return (
      <CustomLineChart
        data={data}
        width={width}
        height={height}
        isDark={darkMode}
        title={title}
        description={description}
      />
    );
  }

  const { VictoryChart, VictoryLine, VictoryAxis, VictoryTheme } = VictoryComponents;
  const theme = darkMode ? VictoryTheme.dark : VictoryTheme.material;

  return (
    <AccessibleChartContainer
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
          padding={{ left: 50, right: 20, top: 20, bottom: 40 }}
          domainPadding={{ x: 10 }}
          accessibilityLabel={title}
          accessibilityHint={description}
        >
          <VictoryAxis
            style={{
              axis: { stroke: darkMode ? '#6B7280' : '#9CA3AF' },
              tickLabels: { fill: darkMode ? '#9CA3AF' : '#6B7280', fontSize: 10 },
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
          <VictoryLine
            data={victoryData}
            style={{
              data: { stroke: '#3B82F6', strokeWidth: 3 },
            }}
            animate={{
              duration: 1000,
              onLoad: { duration: 500 },
            }}
            accessibilityLabel="Spending trend line"
            accessibilityHint={`Shows values from $${minValue.toFixed(0)} to $${maxValue.toFixed(0)}`}
          />
        </VictoryChart>
      </View>
    </AccessibleChartContainer>
  );
};

