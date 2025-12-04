import React from 'react';
import { View, ScrollView, StatusBar, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore } from '../state/useUserStore';
import { useUIStore } from '../state/useUIStore';
import { cn } from '../utils/cn';
import TopBar from './TopBar';
import ConfirmModal from './ConfirmModal';
import { Colors, Spacing, Shadows } from './DesignSystem';
import { useTheme } from '../context/ThemeContext';

interface EnhancedScreenLayoutProps {
  children: React.ReactNode;
  variant?: 'home' | 'screen' | 'modal';
  title?: string;
  subtitle?: string;
  scrollable?: boolean;
  showTopBar?: boolean;
  topBarProps?: any;
  backgroundColor?: string;
  contentPadding?: boolean;
  fullScreen?: boolean;
  statusBarStyle?: 'light' | 'dark';
  showStatusBar?: boolean;
  pageContext?: string; // NEW: Show current page context
  // Feature-specific TopBar support
  topBarType?: 'default' | 'split' | 'community' | 'chore' | 'finance' | 'social' | 'help' | 'tracking';
  customTopBar?: React.ReactNode;
}

export default function EnhancedScreenLayout({
  children,
  variant = 'screen',
  title,
  subtitle,
  scrollable = true,
  showTopBar = true,
  topBarProps = {},
  backgroundColor,
  contentPadding = true,
  fullScreen = false,
  statusBarStyle = 'dark',
  showStatusBar = true,
  pageContext,
  // Feature-specific TopBar support
  topBarType = 'default',
  customTopBar,
}: EnhancedScreenLayoutProps) {
  const { settings } = useUserStore();
  const isDark = settings.theme === 'dark';
  const { confirm, hideConfirm, setConfirmLoading } = useUIStore();
  const insets = useSafeAreaInsets();

  // Enhanced background color system
  const defaultBgColor = isDark ? Colors.background.dark : Colors.background.primary;
  const bgColor = backgroundColor || defaultBgColor;

  // Status bar configuration
  const statusBarConfig = {
    backgroundColor: fullScreen ? 'transparent' : bgColor,
    barStyle: statusBarStyle === 'light' ? 'light-content' as const : 'dark-content' as const,
    translucent: fullScreen,
  };

  const renderTopBar = () => {
    if (!showTopBar) return null;

    // Custom TopBar takes precedence
    if (customTopBar) {
      return customTopBar;
    }
    
    // Feature-specific TopBars
    // Map topBarType to variant for backward compatibility
    let mappedVariant = variant;
    if (topBarType && topBarType !== 'default') {
      switch (topBarType) {
        case 'community':
          mappedVariant = 'community';
          break;
        case 'finance':
          mappedVariant = 'finance';
          break;
        case 'split':
          mappedVariant = 'screen';
          break;
        case 'chore':
          mappedVariant = 'screen';
          break;
        case 'social':
          mappedVariant = 'screen';
          break;
        case 'help':
          mappedVariant = 'screen';
          break;
        case 'tracking':
          mappedVariant = 'screen';
          break;
        default:
          // Keep the original variant if topBarType is not recognized
          break;
      }
    }
    
    return <TopBar variant={mappedVariant} title={title} subtitle={subtitle} pageContext={pageContext} {...topBarProps} />;
  };

  // Single, consistent padding system - no more conflicts
  const contentStyle = cn(
    "flex-1"
  );
  
  // Use inline styles for guaranteed padding consistency
  const contentPaddingStyle = contentPadding ? { paddingHorizontal: 16 } : {};

  return (
    <View 
      className="flex-1" 
      style={{ 
        backgroundColor: bgColor,
        // Eliminate white space by using full screen
        paddingTop: fullScreen ? 0 : 0,
        paddingBottom: fullScreen ? 0 : 0,
      }}
    >
      {/* Enhanced Status Bar */}
      {showStatusBar && (
        <StatusBar
          backgroundColor={statusBarConfig.backgroundColor}
          barStyle={statusBarConfig.barStyle}
          translucent={statusBarConfig.translucent}
        />
      )}

      {/* Top Bar with proper safe area handling */}
      {renderTopBar()}

      {/* Banner removed - using SuccessAnimation instead */}

      {/* Main Content Area */}
      {scrollable ? (
        <ScrollView 
          className={contentStyle}
          style={contentPaddingStyle}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ 
            paddingBottom: insets.bottom + Spacing.lg, // Proper bottom spacing
            // Removed conflicting top padding - let contentStyle handle horizontal padding
          }}
          // Enhanced scroll behavior
          bounces={true}
          alwaysBounceVertical={false}
          // Performance optimizations
          removeClippedSubviews={true}
        >
          {children}
        </ScrollView>
      ) : (
        <View 
          className={contentStyle}
          style={{
            paddingBottom: insets.bottom + Spacing.lg,
            ...contentPaddingStyle,
            // Removed conflicting top padding - let contentStyle handle horizontal padding
          }}
        >
          {children}
        </View>
      )}

      {/* Global confirm modal */}
      <ConfirmModal
        visible={!!confirm?.visible}
        title={confirm?.title}
        message={confirm?.message}
        confirmText={confirm?.confirmText}
        cancelText={confirm?.cancelText}
        variant={confirm?.variant}
        loading={!!confirm?.loading}
        onClose={hideConfirm}
        onConfirm={confirm?.onConfirm}
      />
    </View>
  );
}

// Enhanced Layout Components with consistent styling
export const EnhancedHomeLayout = ({ children, ...props }: Omit<EnhancedScreenLayoutProps, 'variant'>) => (
  <EnhancedScreenLayout 
    {...props} 
    variant="home"
    fullScreen={false}
    statusBarStyle="light"
  >
    {children}
  </EnhancedScreenLayout>
);

export const EnhancedPageLayout = ({ children, ...props }: Omit<EnhancedScreenLayoutProps, 'variant'>) => (
  <EnhancedScreenLayout 
    {...props} 
    variant="screen"
    fullScreen={false}
    statusBarStyle="dark"
  >
    {children}
  </EnhancedScreenLayout>
);

export const EnhancedModalLayout = ({ children, ...props }: Omit<EnhancedScreenLayoutProps, 'variant'>) => (
  <EnhancedScreenLayout 
    {...props} 
    variant="modal" 
    scrollable={false}
    fullScreen={true}
    statusBarStyle="dark"
  >
    {children}
  </EnhancedScreenLayout>
);

// Specialized layouts for specific use cases
export const DashboardLayout = ({ children, ...props }: Omit<EnhancedScreenLayoutProps, 'variant'>) => {
  const { colors } = useTheme();
  
  return (
    <EnhancedScreenLayout 
      {...props} 
      variant="home"
      backgroundColor={colors.surface}
      contentPadding={true}
    >
      {children}
    </EnhancedScreenLayout>
  );
};

export const ListLayout = ({ children, ...props }: Omit<EnhancedScreenLayoutProps, 'variant'>) => {
  const { colors } = useTheme();
  
  return (
    <EnhancedScreenLayout 
      {...props} 
      variant="screen"
      backgroundColor={colors.background}
      contentPadding={true}
    >
      {children}
    </EnhancedScreenLayout>
  );
};

export const FormLayout = ({ children, ...props }: Omit<EnhancedScreenLayoutProps, 'variant'>) => {
  const { colors } = useTheme();
  
  return (
    <EnhancedScreenLayout 
      {...props} 
      variant="screen"
      backgroundColor={colors.surface}
      contentPadding={true}
    >
      {children}
    </EnhancedScreenLayout>
  );
};

export const OnboardingLayout = ({ children, ...props }: Omit<EnhancedScreenLayoutProps, 'variant'>) => (
  <EnhancedScreenLayout 
    {...props} 
    variant="screen"
    fullScreen={true}
    backgroundColor={Colors.primary[500]}
    statusBarStyle="light"
    contentPadding={true}
  >
    {children}
  </EnhancedScreenLayout>
);
