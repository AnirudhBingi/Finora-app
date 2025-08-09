import React from 'react';
import { View, ScrollView } from 'react-native';
import { useUserStore } from '../state/useUserStore';
import { cn } from '../utils/cn';
import TopBar, { HomeTopBar, ScreenTopBar, ModalTopBar } from './TopBar';

interface ScreenLayoutProps {
  children: React.ReactNode;
  variant?: 'home' | 'screen' | 'modal';
  title?: string;
  subtitle?: string;
  scrollable?: boolean;
  showTopBar?: boolean;
  topBarProps?: any;
  backgroundColor?: string;
  contentPadding?: boolean;
}

export default function ScreenLayout({
  children,
  variant = 'screen',
  title,
  subtitle,
  scrollable = true,
  showTopBar = true,
  topBarProps = {},
  backgroundColor,
  contentPadding = true
}: ScreenLayoutProps) {
  const { settings } = useUserStore();
  const isDark = settings.theme === 'dark';

  const defaultBgColor = isDark ? '#111827' : '#F3F4F6';
  const bgColor = backgroundColor || defaultBgColor;

  const renderTopBar = () => {
    if (!showTopBar) return null;

    switch (variant) {
      case 'home':
        return <HomeTopBar subtitle={subtitle} {...topBarProps} />;
      case 'screen':
        return <ScreenTopBar title={title} subtitle={subtitle} {...topBarProps} />;
      case 'modal':
        return <ModalTopBar title={title} {...topBarProps} />;
      default:
        return <TopBar {...topBarProps} />;
    }
  };

  const contentStyle = cn(
    "flex-1",
    contentPadding && "px-4"
  );

  return (
    <View className="flex-1" style={{ backgroundColor: bgColor }}>
      {renderTopBar()}
      
      {scrollable ? (
        <ScrollView 
          className={contentStyle}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          {children}
        </ScrollView>
      ) : (
        <View className={contentStyle}>
          {children}
        </View>
      )}
    </View>
  );
}

// Specialized Layout Components
export const HomeLayout = ({ children, ...props }: Omit<ScreenLayoutProps, 'variant'>) => (
  <ScreenLayout {...props} variant="home">
    {children}
  </ScreenLayout>
);

export const PageLayout = ({ children, ...props }: Omit<ScreenLayoutProps, 'variant'>) => (
  <ScreenLayout {...props} variant="screen">
    {children}
  </ScreenLayout>
);

export const ModalLayout = ({ children, ...props }: Omit<ScreenLayoutProps, 'variant'>) => (
  <ScreenLayout {...props} variant="modal" scrollable={false}>
    {children}
  </ScreenLayout>
);