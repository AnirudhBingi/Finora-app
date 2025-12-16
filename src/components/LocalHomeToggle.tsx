import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface LocalHomeToggleProps {
  selectedMode: 'local' | 'home';
  onModeChange: (mode: 'local' | 'home') => void;
}

export const LocalHomeToggle: React.FC<LocalHomeToggleProps> = ({ selectedMode, onModeChange }) => {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      padding: 2,
      gap: 2,
    },
    option: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 6,
      minWidth: 60,
      alignItems: 'center',
      justifyContent: 'center',
    },
    activeOption: {
      backgroundColor: colors.primary,
    },
    inactiveOption: {
      backgroundColor: 'transparent',
    },
    optionText: {
      fontSize: 12,
      fontWeight: '600',
    },
    activeText: {
      color: 'white',
    },
    inactiveText: {
      color: colors.textSecondary,
    },
  });

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.option, selectedMode === 'local' ? styles.activeOption : styles.inactiveOption]}
        onPress={() => onModeChange('local')}
        activeOpacity={0.7}
        accessibilityLabel="Local mode"
        accessibilityRole="button"
      >
        <Text style={[styles.optionText, selectedMode === 'local' ? styles.activeText : styles.inactiveText]}>
          Local
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.option, selectedMode === 'home' ? styles.activeOption : styles.inactiveOption]}
        onPress={() => onModeChange('home')}
        activeOpacity={0.7}
        accessibilityLabel="Home mode"
        accessibilityRole="button"
      >
        <Text style={[styles.optionText, selectedMode === 'home' ? styles.activeText : styles.inactiveText]}>
          Home
        </Text>
      </TouchableOpacity>
    </View>
  );
};

