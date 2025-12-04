import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, getSafeColor, getSafeColorWithAlpha } from '../../context/ThemeContext';

interface UnifiedToggleProps {
  label: string;
  description?: string;
  value: boolean;
  onToggle: (value: boolean) => void;
  icon?: string;
  disabled?: boolean;
}

export const UnifiedToggle: React.FC<UnifiedToggleProps> = ({
  label,
  description,
  value,
  onToggle,
  icon,
  disabled = false,
}) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceVariant,
          borderColor: value ? colors.primary : colors.border,
          opacity: disabled ? 0.6 : 1,
        }
      ]}
      onPress={() => !disabled && onToggle(!value)}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        {/* Icon */}
        {icon && (
          <View style={[
            styles.iconContainer,
            { backgroundColor: value ? getSafeColorWithAlpha(colors.primary, '15') : colors.surface }
          ]}>
            <Ionicons 
              name={icon as any} 
              size={18} 
              color={value ? colors.primary : colors.textSecondary} 
            />
          </View>
        )}

        {/* Text Content */}
        <View style={styles.textContainer}>
          <Text style={[
            styles.label,
            { 
              color: value ? colors.textPrimary : colors.textSecondary,
              fontWeight: value ? '600' : '500',
            }
          ]}>
            {label}
          </Text>
          {description && (
            <Text style={[
              styles.description,
              { color: colors.textSecondary }
            ]}>
              {description}
            </Text>
          )}
        </View>

        {/* Toggle Switch */}
        <View style={[
          styles.toggle,
          {
            backgroundColor: value ? colors.primary : colors.border,
          }
        ]}>
          <View style={[
            styles.toggleThumb,
            {
              backgroundColor: 'white',
              transform: [{ translateX: value ? 20 : 2 }],
            }
          ]} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 10,
    borderWidth: 1.5,
    padding: 12,
    marginBottom: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    marginBottom: 2,
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
});

export default UnifiedToggle;
