/**
 * Chart Components Index
 * 
 * Exports all chart components with Victory Native support
 * Falls back to custom implementations if Victory Native is not available
 */

export { VictoryLineChart, type LineChartData, type LineChartProps } from './VictoryLineChart';
export { VictoryPieChart, type PieChartData, type PieChartProps } from './VictoryPieChart';
export { VictoryBarChart, type BarChartSegment, type BarChartProps } from './VictoryBarChart';
export { AccessibleChartContainer, type AccessibleChartContainerProps } from './AccessibleChartContainer';

// Re-export for backward compatibility
export { VictoryLineChart as CustomLineChart } from './VictoryLineChart';
export { VictoryPieChart as CustomPieChart } from './VictoryPieChart';
export { VictoryBarChart as CustomBarChart } from './VictoryBarChart';

// Export MiniDonutChart from CustomCharts (no Victory equivalent needed)
export { MiniDonutChart } from '../CustomCharts';

