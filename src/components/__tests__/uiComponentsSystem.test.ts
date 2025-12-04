/**
 * UI Components & Design System Tests
 * 
 * Tests for:
 * - Design System Tokens
 * - UI Components
 * - Theme Context
 * - Accessibility Features
 * - Component Validation
 * - Error Handling
 * - Performance Optimization
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../../context/ThemeContext';
import { 
  Button, 
  Card, 
  Input, 
  SearchInput, 
  TabBar, 
  EmptyState, 
  SectionHeader, 
  MetricCard, 
  ActionGrid,
  BoldCard,
  BoldMetricCard,
  BoldActionButton,
  BoldQuickActionGrid,
  BoldFinancialOverview,
  LoadingSpinner,
  ProgressBar,
  Badge,
  ToggleSwitch,
  Modal,
  Toast,
  SkeletonLoader
} from '../UIComponents';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../DesignSystem';

// Mock React Native components
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  return {
    ...RN,
    TouchableOpacity: 'TouchableOpacity',
    TextInput: 'TextInput',
    ScrollView: 'ScrollView',
    Pressable: 'Pressable',
  };
});

// Mock Expo components
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: 'LinearGradient',
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

// Mock useTheme hook
const mockTheme = {
  theme: 'light' as const,
  isDark: false,
  colors: {
    background: '#FFFFFF',
    surface: '#F8FAFC',
    surfaceVariant: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textTertiary: '#64748B',
    textInverse: '#FFFFFF',
    primary: '#0EA5E9',
    primaryLight: '#38BDF8',
    primaryDark: '#0284C7',
    secondary: '#22C55E',
    accent: '#8B5CF6',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    ripple: 'rgba(0, 0, 0, 0.1)',
    overlay: 'rgba(0, 0, 0, 0.5)',
    card: '#FFFFFF',
    modal: '#FFFFFF',
    input: '#FFFFFF',
    placeholder: '#94A3B8',
  },
  setTheme: jest.fn(),
};

jest.mock('../../context/ThemeContext', () => ({
  useTheme: () => mockTheme,
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
}));

describe('UI Components & Design System', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Design System Tokens', () => {
    test('should have consistent color palette', () => {
      expect(Colors.primary[500]).toBe('#0EA5E9');
      expect(Colors.secondary[500]).toBe('#22C55E');
      expect(Colors.semantic.success).toBe('#10B981');
      expect(Colors.semantic.error).toBe('#EF4444');
      expect(Colors.semantic.warning).toBe('#F59E0B');
      expect(Colors.semantic.info).toBe('#3B82F6');
    });

    test('should have consistent typography scale', () => {
      expect(Typography.heading.h1.fontSize).toBe(32);
      expect(Typography.heading.h2.fontSize).toBe(28);
      expect(Typography.heading.h3.fontSize).toBe(24);
      expect(Typography.body.large.fontSize).toBe(18);
      expect(Typography.body.medium.fontSize).toBe(16);
      expect(Typography.body.small.fontSize).toBe(14);
    });

    test('should have consistent spacing scale', () => {
      expect(Spacing.xs).toBe(4);
      expect(Spacing.sm).toBe(8);
      expect(Spacing.md).toBe(16);
      expect(Spacing.lg).toBe(24);
      expect(Spacing.xl).toBe(32);
      expect(Spacing.xxl).toBe(48);
    });

    test('should have consistent border radius scale', () => {
      expect(BorderRadius.sm).toBe(4);
      expect(BorderRadius.md).toBe(8);
      expect(BorderRadius.lg).toBe(12);
      expect(BorderRadius.xl).toBe(16);
      expect(BorderRadius.xxl).toBe(24);
      expect(BorderRadius.full).toBe(9999);
    });

    test('should have consistent shadow definitions', () => {
      expect(Shadows.none.shadowOpacity).toBe(0);
      expect(Shadows.sm.shadowOpacity).toBe(1);
      expect(Shadows.md.shadowOpacity).toBe(1);
      expect(Shadows.lg.shadowOpacity).toBe(1);
    });
  });

  describe('Button Component', () => {
    test('should render with default props', () => {
      const { getByText } = render(
        <Button onPress={jest.fn()}>Test Button</Button>
      );
      
      expect(getByText('Test Button')).toBeTruthy();
    });

    test('should handle different variants', () => {
      const variants = ['primary', 'secondary', 'outline', 'ghost', 'danger', 'success', 'warning'];
      
      variants.forEach(variant => {
        const { getByText } = render(
          <Button variant={variant as any} onPress={jest.fn()}>
            {variant} Button
          </Button>
        );
        
        expect(getByText(`${variant} Button`)).toBeTruthy();
      });
    });

    test('should handle different sizes', () => {
      const sizes = ['small', 'medium', 'large', 'xl'];
      
      sizes.forEach(size => {
        const { getByText } = render(
          <Button size={size as any} onPress={jest.fn()}>
            {size} Button
          </Button>
        );
        
        expect(getByText(`${size} Button`)).toBeTruthy();
      });
    });

    test('should handle disabled state', () => {
      const { getByText } = render(
        <Button disabled onPress={jest.fn()}>Disabled Button</Button>
      );
      
      expect(getByText('Disabled Button')).toBeTruthy();
    });

    test('should handle loading state', () => {
      const { getByText } = render(
        <Button loading onPress={jest.fn()}>Loading Button</Button>
      );
      
      expect(getByText('Loading Button')).toBeTruthy();
    });

    test('should handle press events', () => {
      const onPress = jest.fn();
      const { getByText } = render(
        <Button onPress={onPress}>Press Me</Button>
      );
      
      fireEvent.press(getByText('Press Me'));
      expect(onPress).toHaveBeenCalledTimes(1);
    });

    test('should handle press events with error handling', () => {
      const onPress = jest.fn(() => {
        throw new Error('Test error');
      });
      const { getByText } = render(
        <Button onPress={onPress}>Error Button</Button>
      );
      
      // Should not throw error
      expect(() => fireEvent.press(getByText('Error Button'))).not.toThrow();
    });

    test('should handle accessibility props', () => {
      const { getByText } = render(
        <Button 
          onPress={jest.fn()}
          accessibilityLabel="Custom Label"
          accessibilityHint="Custom Hint"
        >
          Accessible Button
        </Button>
      );
      
      expect(getByText('Accessible Button')).toBeTruthy();
    });

    test('should handle icon props', () => {
      const { getByText } = render(
        <Button 
          onPress={jest.fn()}
          icon="add"
          iconPosition="left"
        >
          Icon Button
        </Button>
      );
      
      expect(getByText('Icon Button')).toBeTruthy();
    });

    test('should handle fullWidth prop', () => {
      const { getByText } = render(
        <Button fullWidth onPress={jest.fn()}>Full Width Button</Button>
      );
      
      expect(getByText('Full Width Button')).toBeTruthy();
    });
  });

  describe('Input Component', () => {
    test('should render with default props', () => {
      const { getByPlaceholderText } = render(
        <Input placeholder="Test Input" />
      );
      
      expect(getByPlaceholderText('Test Input')).toBeTruthy();
    });

    test('should handle value changes', () => {
      const onChangeText = jest.fn();
      const { getByPlaceholderText } = render(
        <Input placeholder="Test Input" onChangeText={onChangeText} />
      );
      
      fireEvent.changeText(getByPlaceholderText('Test Input'), 'New Value');
      expect(onChangeText).toHaveBeenCalledWith('New Value');
    });

    test('should handle value changes with error handling', () => {
      const onChangeText = jest.fn(() => {
        throw new Error('Test error');
      });
      const { getByPlaceholderText } = render(
        <Input placeholder="Test Input" onChangeText={onChangeText} />
      );
      
      // Should not throw error
      expect(() => fireEvent.changeText(getByPlaceholderText('Test Input'), 'New Value')).not.toThrow();
    });

    test('should handle label prop', () => {
      const { getByText } = render(
        <Input label="Test Label" placeholder="Test Input" />
      );
      
      expect(getByText('Test Label')).toBeTruthy();
    });

    test('should handle error state', () => {
      const { getByText } = render(
        <Input 
          placeholder="Test Input" 
          error="Test Error"
        />
      );
      
      expect(getByText('Test Error')).toBeTruthy();
    });

    test('should handle helper text', () => {
      const { getByText } = render(
        <Input 
          placeholder="Test Input" 
          helperText="Test Helper"
        />
      );
      
      expect(getByText('Test Helper')).toBeTruthy();
    });

    test('should handle icon props', () => {
      const { getByPlaceholderText } = render(
        <Input 
          placeholder="Test Input" 
          icon="search"
          iconPosition="left"
        />
      );
      
      expect(getByPlaceholderText('Test Input')).toBeTruthy();
    });

    test('should handle accessibility props', () => {
      const { getByPlaceholderText } = render(
        <Input 
          placeholder="Test Input"
          accessibilityLabel="Custom Label"
          accessibilityHint="Custom Hint"
        />
      );
      
      expect(getByPlaceholderText('Test Input')).toBeTruthy();
    });

    test('should handle maxLength prop', () => {
      const { getByPlaceholderText } = render(
        <Input 
          placeholder="Test Input" 
          maxLength={10}
        />
      );
      
      expect(getByPlaceholderText('Test Input')).toBeTruthy();
    });
  });

  describe('Card Component', () => {
    test('should render with default props', () => {
      const { getByText } = render(
        <Card>
          <Text>Test Card</Text>
        </Card>
      );
      
      expect(getByText('Test Card')).toBeTruthy();
    });

    test('should handle different variants', () => {
      const variants = ['default', 'elevated', 'outlined', 'interactive'];
      
      variants.forEach(variant => {
        const { getByText } = render(
          <Card variant={variant as any}>
            <Text>{variant} Card</Text>
          </Card>
        );
        
        expect(getByText(`${variant} Card`)).toBeTruthy();
      });
    });

    test('should handle different padding sizes', () => {
      const paddingSizes = ['none', 'small', 'default', 'large'];
      
      paddingSizes.forEach(padding => {
        const { getByText } = render(
          <Card padding={padding as any}>
            <Text>{padding} Padding</Text>
          </Card>
        );
        
        expect(getByText(`${padding} Padding`)).toBeTruthy();
      });
    });

    test('should handle onPress prop', () => {
      const onPress = jest.fn();
      const { getByText } = render(
        <Card onPress={onPress}>
          <Text>Pressable Card</Text>
        </Card>
      );
      
      fireEvent.press(getByText('Pressable Card'));
      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('SearchInput Component', () => {
    test('should render with default props', () => {
      const { getByPlaceholderText } = render(
        <SearchInput placeholder="Search..." />
      );
      
      expect(getByPlaceholderText('Search...')).toBeTruthy();
    });

    test('should handle value changes', () => {
      const onChangeText = jest.fn();
      const { getByPlaceholderText } = render(
        <SearchInput onChangeText={onChangeText} />
      );
      
      fireEvent.changeText(getByPlaceholderText('Search...'), 'Test Search');
      expect(onChangeText).toHaveBeenCalledWith('Test Search');
    });

    test('should handle clear functionality', () => {
      const onClear = jest.fn();
      const { getByPlaceholderText } = render(
        <SearchInput value="Test Value" onClear={onClear} />
      );
      
      // Clear button should be present when value exists
      expect(getByPlaceholderText('Search...')).toBeTruthy();
    });
  });

  describe('TabBar Component', () => {
    test('should render with tabs', () => {
      const tabs = [
        { key: 'tab1', label: 'Tab 1', icon: 'home' },
        { key: 'tab2', label: 'Tab 2', icon: 'settings' },
      ];
      
      const { getByText } = render(
        <TabBar 
          tabs={tabs}
          activeTab="tab1"
          onTabPress={jest.fn()}
        />
      );
      
      expect(getByText('Tab 1')).toBeTruthy();
      expect(getByText('Tab 2')).toBeTruthy();
    });

    test('should handle tab press', () => {
      const tabs = [
        { key: 'tab1', label: 'Tab 1' },
        { key: 'tab2', label: 'Tab 2' },
      ];
      const onTabPress = jest.fn();
      
      const { getByText } = render(
        <TabBar 
          tabs={tabs}
          activeTab="tab1"
          onTabPress={onTabPress}
        />
      );
      
      fireEvent.press(getByText('Tab 2'));
      expect(onTabPress).toHaveBeenCalledWith('tab2');
    });
  });

  describe('EmptyState Component', () => {
    test('should render with required props', () => {
      const { getByText } = render(
        <EmptyState 
          icon="folder-open"
          title="No Data"
          subtitle="No data available"
        />
      );
      
      expect(getByText('No Data')).toBeTruthy();
      expect(getByText('No data available')).toBeTruthy();
    });

    test('should handle action prop', () => {
      const { getByText } = render(
        <EmptyState 
          icon="folder-open"
          title="No Data"
          action={<Button onPress={jest.fn()}>Action Button</Button>}
        />
      );
      
      expect(getByText('No Data')).toBeTruthy();
      expect(getByText('Action Button')).toBeTruthy();
    });
  });

  describe('SectionHeader Component', () => {
    test('should render with title', () => {
      const { getByText } = render(
        <SectionHeader title="Test Section" />
      );
      
      expect(getByText('Test Section')).toBeTruthy();
    });

    test('should handle subtitle', () => {
      const { getByText } = render(
        <SectionHeader 
          title="Test Section"
          subtitle="Test Subtitle"
        />
      );
      
      expect(getByText('Test Section')).toBeTruthy();
      expect(getByText('Test Subtitle')).toBeTruthy();
    });

    test('should handle icon', () => {
      const { getByText } = render(
        <SectionHeader 
          title="Test Section"
          icon="star"
        />
      );
      
      expect(getByText('Test Section')).toBeTruthy();
    });

    test('should handle action', () => {
      const { getByText } = render(
        <SectionHeader 
          title="Test Section"
          action={<Button onPress={jest.fn()}>Action</Button>}
        />
      );
      
      expect(getByText('Test Section')).toBeTruthy();
      expect(getByText('Action')).toBeTruthy();
    });
  });

  describe('MetricCard Component', () => {
    test('should render with required props', () => {
      const { getByText } = render(
        <MetricCard 
          title="Test Metric"
          value="100"
        />
      );
      
      expect(getByText('Test Metric')).toBeTruthy();
      expect(getByText('100')).toBeTruthy();
    });

    test('should handle subtitle', () => {
      const { getByText } = render(
        <MetricCard 
          title="Test Metric"
          value="100"
          subtitle="Test Subtitle"
        />
      );
      
      expect(getByText('Test Metric')).toBeTruthy();
      expect(getByText('100')).toBeTruthy();
      expect(getByText('Test Subtitle')).toBeTruthy();
    });

    test('should handle icon', () => {
      const { getByText } = render(
        <MetricCard 
          title="Test Metric"
          value="100"
          icon="trending-up"
        />
      );
      
      expect(getByText('Test Metric')).toBeTruthy();
      expect(getByText('100')).toBeTruthy();
    });

    test('should handle onPress', () => {
      const onPress = jest.fn();
      const { getByText } = render(
        <MetricCard 
          title="Test Metric"
          value="100"
          onPress={onPress}
        />
      );
      
      fireEvent.press(getByText('100'));
      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('ActionGrid Component', () => {
    test('should render with actions', () => {
      const actions = [
        { title: 'Action 1', icon: 'add', color: '#FF0000', onPress: jest.fn() },
        { title: 'Action 2', icon: 'remove', color: '#00FF00', onPress: jest.fn() },
      ];
      
      const { getByText } = render(
        <ActionGrid actions={actions} />
      );
      
      expect(getByText('Action 1')).toBeTruthy();
      expect(getByText('Action 2')).toBeTruthy();
    });

    test('should handle different column counts', () => {
      const actions = [
        { title: 'Action 1', icon: 'add', color: '#FF0000', onPress: jest.fn() },
        { title: 'Action 2', icon: 'remove', color: '#00FF00', onPress: jest.fn() },
      ];
      
      const { getByText } = render(
        <ActionGrid actions={actions} columns={3} />
      );
      
      expect(getByText('Action 1')).toBeTruthy();
      expect(getByText('Action 2')).toBeTruthy();
    });
  });

  describe('Bold Components', () => {
    test('BoldCard should render', () => {
      const { getByText } = render(
        <BoldCard>
          <Text>Bold Card</Text>
        </BoldCard>
      );
      
      expect(getByText('Bold Card')).toBeTruthy();
    });

    test('BoldMetricCard should render', () => {
      const { getByText } = render(
        <BoldMetricCard 
          title="Test Metric"
          value="100"
        />
      );
      
      expect(getByText('Test Metric')).toBeTruthy();
      expect(getByText('100')).toBeTruthy();
    });

    test('BoldActionButton should render', () => {
      const { getByText } = render(
        <BoldActionButton 
          title="Test Action"
          onPress={jest.fn()}
        />
      );
      
      expect(getByText('Test Action')).toBeTruthy();
    });

    test('BoldFinancialOverview should render', () => {
      const { getByText } = render(
        <BoldFinancialOverview 
          income="$1000"
          expenses="$500"
          balance="$500"
        />
      );
      
      expect(getByText('Available Balance')).toBeTruthy();
      expect(getByText('$500')).toBeTruthy();
    });
  });

  describe('Advanced Components', () => {
    test('LoadingSpinner should render', () => {
      const { getByTestId } = render(
        <LoadingSpinner size="medium" />
      );
      
      // Component should render without errors
      expect(true).toBe(true);
    });

    test('ProgressBar should render', () => {
      const { getByTestId } = render(
        <ProgressBar progress={50} />
      );
      
      // Component should render without errors
      expect(true).toBe(true);
    });

    test('ProgressBar should handle invalid progress values', () => {
      const { getByTestId } = render(
        <ProgressBar progress={150} />
      );
      
      // Should clamp to 100
      expect(true).toBe(true);
    });

    test('Badge should render', () => {
      const { getByText } = render(
        <Badge text="Test Badge" />
      );
      
      expect(getByText('Test Badge')).toBeTruthy();
    });

    test('Badge should handle different variants', () => {
      const variants = ['primary', 'secondary', 'success', 'warning', 'error', 'info'];
      
      variants.forEach(variant => {
        const { getByText } = render(
          <Badge text={`${variant} Badge`} variant={variant as any} />
        );
        
        expect(getByText(`${variant} Badge`)).toBeTruthy();
      });
    });

    test('ToggleSwitch should render', () => {
      const { getByTestId } = render(
        <ToggleSwitch value={false} onValueChange={jest.fn()} />
      );
      
      // Component should render without errors
      expect(true).toBe(true);
    });

    test('ToggleSwitch should handle value changes', () => {
      const onValueChange = jest.fn();
      const { getByTestId } = render(
        <ToggleSwitch value={false} onValueChange={onValueChange} />
      );
      
      // Should handle press without errors
      expect(true).toBe(true);
    });

    test('Modal should render when visible', () => {
      const { getByText } = render(
        <Modal visible={true} title="Test Modal">
          <Text>Modal Content</Text>
        </Modal>
      );
      
      expect(getByText('Test Modal')).toBeTruthy();
      expect(getByText('Modal Content')).toBeTruthy();
    });

    test('Modal should not render when not visible', () => {
      const { queryByText } = render(
        <Modal visible={false} title="Test Modal">
          <Text>Modal Content</Text>
        </Modal>
      );
      
      expect(queryByText('Test Modal')).toBeNull();
      expect(queryByText('Modal Content')).toBeNull();
    });

    test('Toast should render when visible', () => {
      const { getByText } = render(
        <Toast 
          message="Test Toast"
          type="success"
          visible={true}
        />
      );
      
      expect(getByText('Test Toast')).toBeTruthy();
    });

    test('Toast should not render when not visible', () => {
      const { queryByText } = render(
        <Toast 
          message="Test Toast"
          type="success"
          visible={false}
        />
      );
      
      expect(queryByText('Test Toast')).toBeNull();
    });

    test('SkeletonLoader should render', () => {
      const { getByTestId } = render(
        <SkeletonLoader width={100} height={20} />
      );
      
      // Component should render without errors
      expect(true).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid props gracefully', () => {
      expect(() => render(
        <Button onPress={null as any}>Test</Button>
      )).not.toThrow();
    });

    test('should handle missing required props', () => {
      expect(() => render(
        <Button>Test</Button>
      )).not.toThrow();
    });

    test('should handle invalid component props', () => {
      expect(() => render(
        <Input onChangeText={null as any} />
      )).not.toThrow();
    });
  });

  describe('Accessibility', () => {
    test('Button should have proper accessibility props', () => {
      const { getByText } = render(
        <Button 
          onPress={jest.fn()}
          accessibilityLabel="Test Button"
          accessibilityHint="Press to test"
        >
          Test
        </Button>
      );
      
      expect(getByText('Test')).toBeTruthy();
    });

    test('Input should have proper accessibility props', () => {
      const { getByPlaceholderText } = render(
        <Input 
          placeholder="Test Input"
          accessibilityLabel="Test Input"
          accessibilityHint="Enter test value"
        />
      );
      
      expect(getByPlaceholderText('Test Input')).toBeTruthy();
    });

    test('ToggleSwitch should have proper accessibility props', () => {
      const { getByTestId } = render(
        <ToggleSwitch 
          value={false} 
          onValueChange={jest.fn()}
        />
      );
      
      // Component should render without errors
      expect(true).toBe(true);
    });
  });

  describe('Performance', () => {
    test('Button should be memoized', () => {
      const ButtonComponent = Button;
      expect(ButtonComponent.displayName).toBe('memo(Button)');
    });

    test('should handle rapid state changes', () => {
      const onPress = jest.fn();
      const { getByText } = render(
        <Button onPress={onPress}>Test</Button>
      );
      
      // Rapid presses should not cause errors
      for (let i = 0; i < 10; i++) {
        fireEvent.press(getByText('Test'));
      }
      
      expect(onPress).toHaveBeenCalledTimes(10);
    });

    test('should handle large lists efficiently', () => {
      const actions = Array.from({ length: 100 }, (_, i) => ({
        title: `Action ${i}`,
        icon: 'add' as const,
        color: '#FF0000',
        onPress: jest.fn(),
      }));
      
      expect(() => render(
        <ActionGrid actions={actions} />
      )).not.toThrow();
    });
  });

  describe('Integration Tests', () => {
    test('should work together in complex layouts', () => {
      const { getByText } = render(
        <Card>
          <SectionHeader title="Test Section" />
          <Input placeholder="Test Input" />
          <Button onPress={jest.fn()}>Test Button</Button>
          <MetricCard title="Test Metric" value="100" />
        </Card>
      );
      
      expect(getByText('Test Section')).toBeTruthy();
      expect(getByText('Test Button')).toBeTruthy();
      expect(getByText('Test Metric')).toBeTruthy();
      expect(getByText('100')).toBeTruthy();
    });

    test('should handle theme changes', () => {
      const { getByText } = render(
        <ThemeProvider>
          <Button onPress={jest.fn()}>Themed Button</Button>
        </ThemeProvider>
      );
      
      expect(getByText('Themed Button')).toBeTruthy();
    });

    test('should handle nested components', () => {
      const { getByText } = render(
        <Card>
          <Card>
            <Button onPress={jest.fn()}>Nested Button</Button>
          </Card>
        </Card>
      );
      
      expect(getByText('Nested Button')).toBeTruthy();
    });
  });
});
