/**
 * Accessible Chart Container
 * 
 * Wrapper component that provides accessibility features for charts
 * including VoiceOver/TalkBack support, sharing, and semantic structure
 */

import React, { useCallback } from 'react';
import { View, Text, Pressable, Share, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface AccessibleChartContainerProps {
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

export const AccessibleChartContainer: React.FC<AccessibleChartContainerProps> = ({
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

