/**
 * Victory Native Pie Chart Wrapper
 * 
 * Provides accessible, theme-aware pie charts using Victory Native
 * with automatic fallback to custom implementation if Victory is unavailable
 */

import React, { useMemo } from 'react';
import { View, Text, StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { AccessibleChartContainer } from './AccessibleChartContainer';

export interface PieChartData {
  name: string;
  amount: number;
  color: string;
}

export interface PieChartProps {
  data: PieChartData[];
  width: number;
  height: number;
  isDark?: boolean;
  title?: string;
  description?: string;
}

export const VictoryPieChart: React.FC<PieChartProps> = ({
  data,
  width,
  height,
  isDark,
  title = 'Category Breakdown',
  description = 'Pie chart summarising category distribution.',
}) => {
  const { isDark: themeIsDark } = useTheme();
  const darkMode = isDark ?? themeIsDark;

  // Try to use Victory Native, fallback to custom implementation
  const VictoryComponents = useMemo(() => {
    try {
      const victory = require('victory-native');
      return {
        VictoryPie: victory.VictoryPie,
        VictoryTheme: victory.VictoryTheme,
      };
    } catch {
      return null;
    }
  }, []);

  const total = useMemo(() => data.reduce((sum, item) => sum + item.amount, 0), [data]);

  // Prepare data for Victory
  const victoryData = useMemo(() => {
    return data.map((item) => ({
      x: item.name,
      y: item.amount,
      color: item.color,
    }));
  }, [data]);

  const summary = total > 0
    ? data
        .map((item) => `${item.name}: ${((item.amount / total) * 100).toFixed(1)}%`)
        .join(', ')
    : 'No category spending recorded.';

  // Fallback to custom implementation if Victory not available
  if (!VictoryComponents) {
    const { CustomPieChart } = require('../CustomCharts');
    return (
      <CustomPieChart
        data={data}
        width={width}
        height={height}
        isDark={darkMode}
        title={title}
        description={description}
      />
    );
  }

  const { VictoryPie, VictoryTheme } = VictoryComponents;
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
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {/* Pie Chart */}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <VictoryPie
            data={victoryData}
            width={width * 0.6}
            height={height}
            colorScale={data.map((item) => item.color)}
            innerRadius={20}
            labelRadius={({ innerRadius }: { innerRadius?: number }) => (innerRadius || 0) + 30}
            style={{
              labels: {
                fill: darkMode ? '#FFFFFF' : '#111827',
                fontSize: 10,
                fontWeight: '600',
              },
            }}
            animate={{
              duration: 1000,
              onLoad: { duration: 500 },
            }}
            accessibilityLabel={title}
            accessibilityHint={summary}
          />
        </View>

        {/* Legend */}
        <View style={{ flex: 1, paddingLeft: 16 }}>
          {data.map((item, index) => (
            <Animated.View
              key={index}
              entering={FadeInRight.delay(index * 100)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: item.color,
                  marginRight: 8,
                }}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: darkMode ? '#FFFFFF' : '#111827',
                  }}
                >
                  {item.name}
                </Text>
                <Text
                  style={{
                    fontSize: 10,
                    color: darkMode ? '#9CA3AF' : '#6B7280',
                  }}
                >
                  ${item.amount.toFixed(2)} • {((item.amount / total) * 100).toFixed(1)}%
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </View>
    </AccessibleChartContainer>
  );
};

