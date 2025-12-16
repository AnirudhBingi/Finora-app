import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface BarData {
  label: string;
  value: number;
  maxValue: number;
  color: string;
  trend?: 'up' | 'down' | 'stable';
  trendPercentage?: number;
}

interface CompactBarChartProps {
  title: string;
  data: BarData[];
  showTrends?: boolean;
  formatValue?: (value: number, index?: number) => string;
}

export default function CompactBarChart({
  title,
  data,
  showTrends = true,
  formatValue = (value) => value.toFixed(2)
}: CompactBarChartProps) {
  const { colors, isDark } = useTheme();

  const getTrendIcon = (trend?: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return '↗';
      case 'down': return '↘';
      case 'stable': return '→';
      default: return '';
    }
  };

  const getTrendColor = (trend?: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return colors.success;
      case 'down': return colors.error;
      case 'stable': return colors.textSecondary;
      default: return colors.textSecondary;
    }
  };

  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{
        fontSize: 16,
        fontWeight: '600',
        color: colors.textPrimary,
        marginBottom: 12
      }}>
        {title}
      </Text>
      
      <View style={{
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2
      }}>
        {data.map((item, index) => {
          const percentage = item.maxValue > 0 ? (item.value / item.maxValue) * 100 : 0;
          
          return (
            <View key={index} style={{ marginBottom: index < data.length - 1 ? 16 : 0 }}>
              {/* Label and Value */}
              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8
              }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textPrimary
                }}>
                  {item.label}
                </Text>
                
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {showTrends && item.trend && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                      <Text style={{
                        fontSize: 12,
                        color: getTrendColor(item.trend)
                      }}>
                        {getTrendIcon(item.trend)}
                      </Text>
                      {item.trendPercentage !== undefined && (
                        <Text style={{
                          fontSize: 12,
                          color: getTrendColor(item.trend)
                        }}>
                          {item.trendPercentage > 0 ? '+' : ''}{item.trendPercentage.toFixed(1)}%
                        </Text>
                      )}
                    </View>
                  )}
                  
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: colors.textPrimary
                  }}>
                    {formatValue(item.value, index)}
                  </Text>
                </View>
              </View>
              
              {/* Bar */}
              <View style={{
                height: 8,
                backgroundColor: isDark ? '#374151' : '#E5E7EB',
                borderRadius: 4,
                overflow: 'hidden'
              }}>
                <View style={{
                  height: '100%',
                  width: `${Math.min(percentage, 100)}%`,
                  backgroundColor: item.color,
                  borderRadius: 4
                }} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
