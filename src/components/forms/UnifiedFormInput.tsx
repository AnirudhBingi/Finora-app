import React from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface UnifiedFormInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  characterCount?: { current: number; max: number };
  error?: string;
  required?: boolean;
  icon?: string;
  rightIcon?: string;
  onRightIconPress?: () => void;
  disabled?: boolean;
}

export const UnifiedFormInput: React.FC<UnifiedFormInputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  numberOfLines = 1,
  maxLength,
  characterCount,
  error,
  required = false,
  icon,
  rightIcon,
  onRightIconPress,
  disabled = false,
}) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {/* Label */}
      <View style={styles.labelContainer}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          {label}{required && <Text style={{ color: colors.error }}> *</Text>}
        </Text>
        {characterCount && (
          <Text style={[
            styles.characterCount,
            { 
              color: characterCount.current > characterCount.max * 0.9 
                ? colors.error 
                : colors.textSecondary 
            }
          ]}>
            {characterCount.current}/{characterCount.max}
          </Text>
        )}
      </View>

      {/* Input Container */}
      <View style={[
        styles.inputContainer,
        {
          backgroundColor: disabled ? colors.surfaceVariant : colors.input,
          borderColor: error ? colors.error : (disabled ? colors.border : colors.primary),
          borderWidth: error ? 2 : 1,
        }
      ]}>
        {/* Left Icon */}
        {icon && (
          <View style={styles.leftIconContainer}>
            <Ionicons name={icon as any} size={20} color={colors.textSecondary} />
          </View>
        )}

        {/* Text Input */}
        <TextInput
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              height: multiline ? Math.max(100, numberOfLines * 20) : 48,
            }
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={numberOfLines}
          maxLength={maxLength}
          editable={!disabled}
          textAlignVertical={multiline ? 'top' : 'center'}
        />

        {/* Right Icon */}
        {rightIcon && (
          <TouchableOpacity 
            style={styles.rightIconContainer}
            onPress={onRightIconPress}
            disabled={!onRightIconPress}
          >
            <Ionicons 
              name={rightIcon as any} 
              size={20} 
              color={onRightIconPress ? colors.primary : colors.textSecondary} 
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={16} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>
            {error}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  characterCount: {
    fontSize: 12,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    minHeight: 48,
  },
  leftIconContainer: {
    paddingLeft: 12,
    paddingRight: 8,
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '400',
  },
  rightIconContainer: {
    paddingRight: 12,
    paddingLeft: 8,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
});

export default UnifiedFormInput;
