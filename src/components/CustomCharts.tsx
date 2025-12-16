import React, { useCallback } from 'react';
import { View, Text, Pressable, Share, StyleProp, ViewStyle, Dimensions } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

const { width: screenWidth } = Dimensions.get('window');

interface LineChartData {
  labels: string[];
  data: number[];
}

interface PieChartData {
  name: string;
  amount: number;
  color: string;
}

interface AccessibleChartContainerProps {
  title: string;
  titleColor?: string;
  description: string;
  summary: string;
  containerStyle?: StyleProp<ViewStyle>;
  enableShare?: boolean;
  shareIconColor?: string;
  onShareRequest?: () => void;
  children: React.ReactNode;
}

const AccessibleChartContainer: React.FC<AccessibleChartContainerProps> = ({
  title,
  titleColor = '#111827',
  description,
  summary,
  containerStyle,
  enableShare = true,
  shareIconColor,
  onShareRequest,
  children,
}) => {
  const handleShare = useCallback(async () => {
    try {
      if (onShareRequest) {
        onShareRequest();
        return;
      }
      await Share.share({ message: summary });
    } catch (error) {
      console.warn('[AccessibleChartContainer] Share failed:', error);
    }
  }, [onShareRequest, summary]);

  return (
    <View
      accessible
      focusable
      accessibilityRole="image"
      accessibilityLabel={title}
      accessibilityHint={description}
      accessibilityValue={{ text: summary }}
      style={[
        {
          borderRadius: 12,
          padding: 16,
          marginVertical: 8,
        },
        containerStyle,
      ]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: titleColor }}>{title}</Text>
        {enableShare && (
          <Pressable
            onPress={handleShare}
            accessibilityRole="button"
            accessibilityLabel={`Share ${title}`}
            hitSlop={10}
            style={{ padding: 4 }}
          >
            <Ionicons name="share-outline" size={18} color={shareIconColor ?? '#6B7280'} />
          </Pressable>
        )}
      </View>
      <View importantForAccessibility="no-hide-descendants">{children}</View>
      <Text accessible={false} style={{ position: 'absolute', height: 0, width: 0, opacity: 0 }}>
        {summary}
      </Text>
    </View>
  );
};

interface LineChartProps {
  data: LineChartData;
  width: number;
  height: number;
  isDark?: boolean;
  title?: string;
  description?: string;
}

interface PieChartProps {
  data: PieChartData[];
  width: number;
  height: number;
  isDark?: boolean;
  title?: string;
  description?: string;
}

interface BarChartSegment {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarChartSegment[];
  width: number;
  height: number;
  isDark?: boolean;
  title?: string;
  description?: string;
}

// Legacy implementation - kept for fallback
export const CustomLineChart: React.FC<LineChartProps> = ({
  data,
  width,
  height,
  isDark = false,
  title = 'Trend Overview',
  description = 'Line chart visualising values over time.',
}) => {
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  
  const maxValue = Math.max(...data.data, 1);
  const minValue = Math.min(...data.data, 0);
  const valueRange = maxValue - minValue || 1;
  
  // Generate path for line
  const pathData = data.data.map((value, index) => {
    const x = (index / (data.data.length - 1)) * chartWidth + padding;
    const y = height - padding - ((value - minValue) / valueRange) * chartHeight;
    return { x, y };
  });
  
  const pathString = pathData.reduce((acc, point, index) => {
    if (index === 0) {
      return `M ${point.x} ${point.y}`;
    }
    return `${acc} L ${point.x} ${point.y}`;
  }, '');

  const lastValue = data.data[data.data.length - 1];
  const summary = data.labels.length
    ? `Values range between $${minValue.toFixed(0)} and $${maxValue.toFixed(0)} across ${data.labels.length} periods. Latest value ${lastValue?.toFixed(0) ?? '0'} dollars.`
    : 'No time-series data available.';

  return (
    <AccessibleChartContainer
      title={title}
      titleColor={isDark ? '#F9FAFB' : '#111827'}
      description={description}
      summary={summary}
      containerStyle={{
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginVertical: 8,
      }}
      shareIconColor={isDark ? '#E5E7EB' : '#6B7280'}
    >
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
          const y = height - padding - ratio * chartHeight;
          return (
            <Line
              key={index}
              x1={padding}
              y1={y}
              x2={width - padding}
              y2={y}
              stroke={isDark ? '#374151' : '#E5E7EB'}
              strokeWidth={1}
              opacity={0.5}
            />
          );
        })}
        
        {/* Line path */}
        <Path
          d={pathString}
          stroke="#3B82F6"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Data points */}
        {pathData.map((point, index) => (
          <Circle
            key={index}
            cx={point.x}
            cy={point.y}
            r={4}
            fill="#3B82F6"
            stroke="#FFFFFF"
            strokeWidth={2}
          />
        ))}
        
        {/* Y-axis labels */}
        {[0, 0.5, 1].map((ratio, index) => {
          const value = minValue + ratio * valueRange;
          const y = height - padding - ratio * chartHeight;
          return (
            <SvgText
              key={index}
              x={padding - 10}
              y={y + 4}
              fontSize={12}
              fill={isDark ? '#9CA3AF' : '#6B7280'}
              textAnchor="end"
            >
              ${value.toFixed(0)}
            </SvgText>
          );
        })}
      </Svg>
      
      {/* X-axis labels */}
      <View style={{ 
        flexDirection: 'row', 
        justifyContent: 'space-between',
        marginTop: 8,
        paddingHorizontal: padding
      }}>
        {data.labels.map((label, index) => (
          <Text 
            key={index}
            style={{ 
              fontSize: 10,
              color: isDark ? '#9CA3AF' : '#6B7280',
              flex: 1,
              textAlign: index === 0 ? 'left' : index === data.labels.length - 1 ? 'right' : 'center'
            }}
          >
            {label}
          </Text>
        ))}
      </View>
    </AccessibleChartContainer>
  );
};

// Legacy implementation - kept for fallback
export const CustomPieChart: React.FC<PieChartProps> = ({
  data,
  width,
  height,
  isDark = false,
  title = 'Category Breakdown',
  description = 'Pie chart summarising category distribution.',
}) => {
  // Calculate safe dimensions - make chart much larger
  const safeWidth = Math.min(width - 32, screenWidth - 80); // Use most of available width
  const safeHeight = Math.min(height, 280); // Increased height
  const centerX = safeWidth / 2;
  const centerY = safeHeight / 2;
  const radius = Math.min(safeWidth, safeHeight) / 2.5; // Larger radius for bigger chart
  
  const total = data.reduce((sum, item) => sum + item.amount, 0);
  
  let currentAngle = -90; // Start from top
  
  const slices = data.map((item) => {
    const percentage = item.amount / total;
    const angle = percentage * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    
    // Convert to radians
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    
    // Calculate arc path
    const x1 = centerX + radius * Math.cos(startRad);
    const y1 = centerY + radius * Math.sin(startRad);
    const x2 = centerX + radius * Math.cos(endRad);
    const y2 = centerY + radius * Math.sin(endRad);
    
    const largeArc = angle > 180 ? 1 : 0;
    
    const pathData = [
      `M ${centerX} ${centerY}`,
      `L ${x1} ${y1}`,
      `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
      'Z'
    ].join(' ');
    
    currentAngle += angle;
    
    return {
      ...item,
      pathData,
      percentage: percentage * 100,
      midAngle: startAngle + angle / 2
    };
  });

  const summary = total > 0
    ? slices
        .map((slice) => `${slice.name}: ${slice.percentage.toFixed(1)}%`)
        .join(', ')
    : 'No category spending recorded.';

  return (
    <AccessibleChartContainer
      title={title}
      titleColor={isDark ? '#F9FAFB' : '#111827'}
      description={description}
      summary={summary}
      containerStyle={{
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginVertical: 8,
      }}
      shareIconColor={isDark ? '#E5E7EB' : '#6B7280'}
    >
      <View>
        {/* Pie Chart - Large and centered */}
        <View style={{ 
          width: safeWidth, 
          height: safeHeight, 
          alignItems: 'center', 
          justifyContent: 'center',
          marginBottom: 20,
        }}>
          <Svg width={safeWidth} height={safeHeight} viewBox={`0 0 ${safeWidth} ${safeHeight}`}>
            {slices.map((slice, index) => (
              <Path
                key={index}
                d={slice.pathData}
                fill={slice.color}
                stroke="#FFFFFF"
                strokeWidth={3}
              />
            ))}
          </Svg>
        </View>
        
        {/* Legend - Below chart, in a grid layout to prevent text overlay */}
        <View style={{ 
          flexDirection: 'row', 
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 12,
        }}>
          {data.map((item, index) => (
            <Animated.View
              key={index}
              entering={FadeInRight.delay(index * 100)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                width: '48%', // Two columns
                marginBottom: 12,
                paddingVertical: 4,
              }}
            >
              <View
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: item.color,
                  marginRight: 10,
                  flexShrink: 0,
                }}
              />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text 
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: isDark ? '#FFFFFF' : '#111827',
                    marginBottom: 2,
                  }}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.name}
                </Text>
                <Text 
                  style={{
                    fontSize: 11,
                    color: isDark ? '#9CA3AF' : '#6B7280',
                    fontWeight: '500',
                  }}
                  numberOfLines={1}
                >
                  ${item.amount.toLocaleString()} • {((item.amount / total) * 100).toFixed(1)}%
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </View>
    </AccessibleChartContainer>
  );
};

// Legacy implementation - kept for fallback
export const CustomBarChart: React.FC<BarChartProps> = ({
  data,
  width,
  height,
  isDark = false,
  title = 'Spending Comparison',
  description = 'Bar chart comparing category totals.',
}) => {
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const barWidth = chartWidth / data.length * 0.7;

  const highestValue = data.length ? Math.max(...data.map((segment) => segment.value)) : 0;
  const maxValue = Math.max(highestValue, 1);
  const summary = data.length
    ? `Bar chart with ${data.length} categories. Highest value ${highestValue.toFixed(0)}.`
    : 'No bar data available.';
  
  return (
    <AccessibleChartContainer
      title={title}
      titleColor={isDark ? '#F9FAFB' : '#111827'}
      description={description}
      summary={summary}
      containerStyle={{
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginVertical: 8,
      }}
      shareIconColor={isDark ? '#E5E7EB' : '#6B7280'}
    >
      <Svg width={width} height={height}>
        {data.map((item, index) => {
          const barHeight = (item.value / maxValue) * chartHeight;
          const x = padding + (index * chartWidth / data.length) + (chartWidth / data.length - barWidth) / 2;
          const y = height - padding - barHeight;
          
          return (
            <React.Fragment key={index}>
              {/* Bar */}
              <Animated.View>
                <Path
                  d={`M ${x} ${height - padding} L ${x} ${y} L ${x + barWidth} ${y} L ${x + barWidth} ${height - padding} Z`}
                  fill={item.color || '#3B82F6'}
                />
              </Animated.View>
              
              {/* Value label */}
              <SvgText
                x={x + barWidth / 2}
                y={y - 8}
                fontSize={10}
                fill={isDark ? '#9CA3AF' : '#6B7280'}
                textAnchor="middle"
              >
                ${item.value}
              </SvgText>
              
              {/* Category label */}
              <SvgText
                x={x + barWidth / 2}
                y={height - padding + 20}
                fontSize={10}
                fill={isDark ? '#9CA3AF' : '#6B7280'}
                textAnchor="middle"
              >
                {item.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </AccessibleChartContainer>
  );
};

// Minimal donut chart for compact KPI visuals
export const MiniDonutChart: React.FC<{
  size: number;
  value: number; // 0..1
  label: string; // center label (e.g., $1.2k)
  color: string;
  sublabel?: string; // bottom tiny label (e.g., Inflow)
  textColor?: string; // Theme-aware text color
  subtextColor?: string; // Theme-aware subtext color
}> = ({ size, value, label, color, sublabel, textColor = '#111827', subtextColor = '#6B7280' }) => {
  // Defensive defaults to avoid RN text crashes
  const safeSize = typeof size === 'number' && isFinite(size) ? size : 100;
  const labelStr = typeof label === 'string' ? label : String(label ?? '--');
  const subLabelStr = typeof sublabel === 'string' ? sublabel : undefined;
	const radius = safeSize / 2;
  const ringRadius = radius * 0.8;
  const circumference = 2 * Math.PI * ringRadius;
  const normalizedValue = Math.max(0, Math.min(1, isNaN(value) ? 0 : value));
  const strokeDashoffset = circumference * (1 - normalizedValue);
  
  // Responsive font sizing based on chart size and label length
  const labelLength = labelStr.length || 1;
  const baseLabelFont = Math.max(9, radius * 0.38);
  const lengthScale = labelLength <= 4 ? 0.95 : Math.max(0.55, 3.6 / labelLength);
  const labelFontSize = baseLabelFont * lengthScale;
  const subLabelFontSize = Math.max(7, radius * 0.24);

  return (
    <View style={{ width: safeSize, height: safeSize, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={safeSize} height={safeSize}>
        <Circle
          cx={radius}
          cy={radius}
          r={ringRadius}
          stroke={'#E5E7EB'}
          strokeWidth={radius * 0.2}
          fill="none"
        />
        <Circle
          cx={radius}
          cy={radius}
          r={ringRadius}
          stroke={color}
          strokeWidth={radius * 0.2}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${radius} ${radius})`}
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ fontSize: labelFontSize, fontWeight: '700', color: textColor }}>
          {labelStr}
        </Text>
        {subLabelStr ? (
          <Text style={{ fontSize: subLabelFontSize, color: subtextColor }}>{subLabelStr}</Text>
        ) : null}
      </View>
    </View>
  );
};