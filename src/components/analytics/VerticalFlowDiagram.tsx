/**
 * Vertical Flow Diagram Component
 * Mobile-optimized money flow visualization that fits within screen bounds
 * Uses vertical layout instead of horizontal to prevent overflow
 */

import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import Svg, { 
  Path, 
  Rect, 
  Text as SvgText, 
  Defs, 
  LinearGradient, 
  Stop,
  Circle,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import type { SankeyCashFlowData } from '../../types/analytics';

const { width: screenWidth } = Dimensions.get('window');

interface VerticalFlowDiagramProps {
  data: SankeyCashFlowData;
  width?: number;
}

export const VerticalFlowDiagram: React.FC<VerticalFlowDiagramProps> = ({
  data,
  width = screenWidth - 80,
}) => {
  const { colors, isDark } = useTheme();
  
  // Validate data
  if (!data || !data.nodes || !Array.isArray(data.nodes) || data.nodes.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={{ color: colors.textSecondary, textAlign: 'center', padding: 20 }}>
          No money flow data available
        </Text>
      </View>
    );
  }
  
  // Animation values
  const animationProgress = useSharedValue(0);
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);
  
  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 100 });
    opacity.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
    animationProgress.value = withTiming(1, { 
      duration: 1500, 
      easing: Easing.out(Easing.cubic) 
    });
  }, []);
  
  // Group nodes by type - with safety checks
  const sourceNodes = (data.nodes || []).filter(n => n && n.type === 'source');
  const categoryNodes = (data.nodes || []).filter(n => n && n.type === 'category');
  const goalNodes = (data.nodes || []).filter(n => n && (n.type === 'goal' || n.type === 'savings'));
  
  // Calculate vertical layout - use full width, reduce height
  const safeWidth = Math.min(width, screenWidth - 32); // Use more width (less padding)
  const safeNodeWidth = safeWidth - 32; // Full width minus minimal padding
  const nodeHeight = 44; // Reduced to prevent text overlap
  const verticalSpacing = 16; // Reduced from 20
  const horizontalPadding = 16; // Reduced from 20
  
  // Calculate positions - vertical flow
  const nodePositions = useMemo(() => {
    const positions: Record<string, { 
      x: number; 
      y: number; 
      width: number; 
      height: number;
      level: number;
    }> = {};
    
    let currentY = 20;
    
    // Level 0: Source nodes (Income)
    sourceNodes.forEach((node) => {
      positions[node.id] = {
        x: horizontalPadding,
        y: currentY,
        width: safeNodeWidth,
        height: nodeHeight,
        level: 0,
      };
      currentY += nodeHeight + verticalSpacing;
    });
    
    // Level 1: Category nodes
    categoryNodes.forEach((node) => {
      positions[node.id] = {
        x: horizontalPadding,
        y: currentY,
        width: safeNodeWidth,
        height: nodeHeight,
        level: 1,
      };
      currentY += nodeHeight + verticalSpacing;
    });
    
    // Level 2: Goal/Savings nodes
    goalNodes.forEach((node) => {
      positions[node.id] = {
        x: horizontalPadding,
        y: currentY,
        width: safeNodeWidth,
        height: nodeHeight,
        level: 2,
      };
      currentY += nodeHeight + verticalSpacing;
      });
    
    return { positions, totalHeight: currentY + 20 };
  }, [sourceNodes, categoryNodes, goalNodes, safeNodeWidth, nodeHeight, verticalSpacing, horizontalPadding]);
  
  // Calculate flow paths - vertical connections
  const flowPaths = useMemo(() => {
    if (!data.links || !Array.isArray(data.links)) return [];
    return data.links.map((link, index) => {
      const source = nodePositions.positions[link.source];
      const target = nodePositions.positions[link.target];
      
      if (!source || !target) return null;
      
      // Vertical flow: from bottom of source to top of target
      const startX = source.x + source.width / 2;
      const startY = source.y + source.height;
      const endX = target.x + target.width / 2;
      const endY = target.y;
      
      // Create smooth vertical curve
      const midY = (startY + endY) / 2;
      const controlX1 = startX;
      const controlY1 = startY + (endY - startY) * 0.3;
      const controlX2 = endX;
      const controlY2 = startY + (endY - startY) * 0.7;
      
      // Path width based on value
      const linkValues = (data.links || []).map(l => l?.value || 0).filter(v => v > 0);
      const maxValue = linkValues.length > 0 ? Math.max(...linkValues) : 1;
      const pathWidth = Math.max(3, ((link.value || 0) / maxValue) * 20);
      
      return {
        path: `M ${startX} ${startY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${endX} ${endY}`,
        width: pathWidth,
        value: link.value,
        percentage: link.percentage,
        index,
      };
    }).filter(Boolean);
  }, [data.links, nodePositions]);
  
  // Color scheme
  const getNodeColor = (type: string) => {
    const colorMap: Record<string, { base: string; gradient: string[] }> = {
      source: { base: '#10B981', gradient: ['#10B981', '#059669'] },
      category: { base: '#3B82F6', gradient: ['#3B82F6', '#2563EB'] },
      goal: { base: '#8B5CF6', gradient: ['#8B5CF6', '#7C3AED'] },
      savings: { base: '#F59E0B', gradient: ['#F59E0B', '#D97706'] },
    };
    return colorMap[type] || { base: colors.primary, gradient: [colors.primary, colors.primary] };
  };
  
  // Generate gradient IDs
  const getGradientId = (nodeId: string) => `node-gradient-${nodeId}`;
  const getFlowGradientId = (index: number) => `flow-gradient-${index}`;
  
  const totalHeight = nodePositions.totalHeight || 400;
  // Ensure safeWidth is available for use - use more of the screen
  const diagramWidth = Math.min(width, screenWidth - 32);
  
  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.diagramContainer,
          {
            width: diagramWidth,
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        <ScrollView 
          horizontal={false}
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: 350 }}
        >
          <Svg width={diagramWidth} height={Math.max(totalHeight, 400)} viewBox={`0 0 ${diagramWidth} ${Math.max(totalHeight, 400)}`}>
            <Defs>
              {/* Node gradients */}
              {data.nodes.map(node => {
                const colorInfo = getNodeColor(node.type);
                return (
                  <LinearGradient
                    key={getGradientId(node.id)}
                    id={getGradientId(node.id)}
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <Stop offset="0%" stopColor={colorInfo.gradient[0]} stopOpacity="1" />
                    <Stop offset="100%" stopColor={colorInfo.gradient[1]} stopOpacity="1" />
                  </LinearGradient>
                );
              })}
              
              {/* Flow path gradients */}
              {flowPaths.map((flow, index) => {
                const colorInfo = getNodeColor('category');
                return (
                  <LinearGradient
                    key={getFlowGradientId(index)}
                    id={getFlowGradientId(index)}
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <Stop offset="0%" stopColor={colorInfo.gradient[0]} stopOpacity="0.7" />
                    <Stop offset="100%" stopColor={colorInfo.gradient[1]} stopOpacity="0.4" />
                  </LinearGradient>
                );
              })}
            </Defs>
            
            {/* Flow paths - vertical connections */}
            {flowPaths.map((flow, index) => (
              <Path
                key={`flow-${index}`}
                d={flow.path}
                fill="none"
                stroke={`url(#${getFlowGradientId(index)})`}
                strokeWidth={flow.width}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.75}
              />
            ))}
            
            {/* Nodes - full width cards */}
            {(data.nodes || []).map((node) => {
              if (!node || !node.id) return null;
              const pos = nodePositions.positions[node.id];
              if (!pos) return null;
              
              const colorInfo = getNodeColor(node.type);
              const cornerRadius = 12;
              
              return (
                <React.Fragment key={node.id}>
                  {/* Shadow */}
                  <Rect
                    x={pos.x + 2}
                    y={pos.y + 2}
                    width={pos.width}
                    height={pos.height}
                    rx={cornerRadius}
                    fill="rgba(0,0,0,0.1)"
                  />
                  
                  {/* Main node with gradient */}
                  <Rect
                    x={pos.x}
                    y={pos.y}
                    width={pos.width}
                    height={pos.height}
                    rx={cornerRadius}
                    fill={`url(#${getGradientId(node.id)})`}
                    opacity={0.98}
                  />
                  
                  {/* Flow indicator circle */}
                  <Circle
                    cx={pos.x + pos.width / 2}
                    cy={pos.level === 0 ? pos.y + pos.height : pos.y}
                    r={6}
                    fill={colorInfo.gradient[0]}
                    opacity={0.8}
                  />
                  
                  {/* Node label - left side, with proper spacing */}
                  <SvgText
                    x={pos.x + 12}
                    y={pos.y + 22}
                    fontSize={13}
                    fill="white"
                    fontWeight="700"
                    fontFamily="System"
                  >
                    {node.label.length > 16 ? node.label.substring(0, 14) + '...' : node.label}
                  </SvgText>
                  
                  {/* Node value - right side, formatted as clean string */}
                  <SvgText
                    x={pos.x + pos.width - 12}
                    y={pos.y + 22}
                    fontSize={12}
                    fill="rgba(255,255,255,0.95)"
                    fontWeight="600"
                    fontFamily="System"
                    textAnchor="end"
                  >
                    {(() => {
                      const value = node.value || 0;
                      if (value >= 1000000) {
                        return `$${(value / 1000000).toFixed(1)}M`;
                      } else if (value >= 1000) {
                        return `$${(value / 1000).toFixed(1)}k`;
                      } else if (value >= 1) {
                        return `$${Math.round(value)}`;
                      } else {
                        return `$${value.toFixed(2)}`;
                      }
                    })()}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </ScrollView>
      </Animated.View>
      
      {/* Summary Cards - Horizontal scrollable if needed */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.summaryScroll}
        contentContainerStyle={styles.summaryScrollContent}
      >
        <View style={[styles.summaryCard, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
            Total Income
          </Text>
          <Text style={[styles.summaryValue, { color: '#10B981' }]}>
            ${(data.totalIncome || 0).toLocaleString()}
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
            Total Expenses
          </Text>
          <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
            ${(data.totalExpenses || 0).toLocaleString()}
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
            Total Savings
          </Text>
          <Text style={[styles.summaryValue, { color: '#F59E0B' }]}>
            ${(data.totalSavings || 0).toLocaleString()}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
  },
  diagramContainer: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginVertical: 16,
    width: '100%',
  },
  summaryScroll: {
    marginTop: 16,
    width: '100%',
  },
  summaryScrollContent: {
    paddingHorizontal: 0,
    gap: 8,
  },
  summaryCard: {
    minWidth: 120,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 8,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
});

