import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AppIcon from './AppIcon';
import { useTheme } from '../context/ThemeContext';

interface QuickActionButtonProps {
  title: string;
  icon?: string;
  customIcon?: React.ReactNode;
  onPress: () => void;
  color: string;
}

export const QuickActionButton: React.FC<QuickActionButtonProps> = ({ title, icon, customIcon, onPress, color }) => {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    container: {
      marginRight: 12,
    },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 24,
      backgroundColor: color + '20',
      borderWidth: 1,
      borderColor: color + '30',
      minHeight: 44,
    },
    iconContainer: {
      marginRight: 8,
    },
    title: {
      color: color,
      fontSize: 14,
      fontWeight: '600',
      flexShrink: 1,
    },
  });

  return (
    <TouchableOpacity 
      onPress={onPress} 
      style={styles.container} 
      activeOpacity={0.7}
      accessible={true}
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityHint={`Tap to ${title.toLowerCase()}`}
    >
      <View style={styles.button}>
        <View style={styles.iconContainer}>
          {customIcon || (icon && <AppIcon name={icon as any} size={18} color={color} />)}
        </View>
        <Text style={styles.title}>{title}</Text>
      </View>
    </TouchableOpacity>
  );
};
