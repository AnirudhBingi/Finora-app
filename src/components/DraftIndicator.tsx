/**
 * DraftIndicator - Instagram-style Draft Badge
 * 
 * Shows draft count and allows navigation to drafts list.
 * Similar to Instagram's "Drafts" button in creation screens.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { RootStackParamList } from '../types';
import { draftsService, type DraftType } from '../services/draftsService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface DraftIndicatorProps {
  draftType: DraftType;
  showCount?: boolean;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  onPress?: () => void;
}

export const DraftIndicator: React.FC<DraftIndicatorProps> = ({
  draftType,
  showCount = true,
  position = 'top-right',
  onPress,
}) => {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const [draftCount, setDraftCount] = useState(0);

  useEffect(() => {
    const loadCount = async () => {
      const count = await draftsService.getDraftCount(draftType);
      setDraftCount(count);
    };
    loadCount();

    // Refresh count periodically
    const interval = setInterval(loadCount, 5000);
    return () => clearInterval(interval);
  }, [draftType]);

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      navigation.navigate('DraftsList' as any, { filterType: draftType });
    }
  };

  if (draftCount === 0 && !showCount) {
    return null;
  }

  const positionStyles = {
    'top-right': { top: 12, right: 12 },
    'top-left': { top: 12, left: 12 },
    'bottom-right': { bottom: 12, right: 12 },
    'bottom-left': { bottom: 12, left: 12 },
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        positionStyles[position],
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Ionicons name="document-text" size={16} color={colors.primary} />
      {showCount && draftCount > 0 && (
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.badgeText, { color: colors.textInverse }]}>
            {draftCount > 99 ? '99+' : draftCount}
          </Text>
        </View>
      )}
      <Text style={[styles.label, { color: colors.textPrimary }]}>Drafts</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});

