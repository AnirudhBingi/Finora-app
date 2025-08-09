import React from 'react';
import { View, Text, TextInput, TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cn } from '../utils/cn';

interface StandardInputProps extends TextInputProps {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  error?: string;
  required?: boolean;
  variant?: 'default' | 'filled' | 'outlined';
  size?: 'sm' | 'md' | 'lg';
  isDark?: boolean;
}

function StandardInput({
  label,
  icon,
  iconPosition = 'left',
  error,
  required = false,
  variant = 'default',
  size = 'md',
  isDark = false,
  className,
  ...props
}: StandardInputProps) {

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          container: 'px-3 py-2',
          text: 'text-sm',
          iconSize: 16
        };
      case 'md':
        return {
          container: 'px-4 py-3',
          text: 'text-base',
          iconSize: 18
        };
      case 'lg':
        return {
          container: 'px-5 py-4',
          text: 'text-lg',
          iconSize: 20
        };
      default:
        return {
          container: 'px-4 py-3',
          text: 'text-base',
          iconSize: 18
        };
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'filled':
        return {
          container: cn(
            'rounded-xl border-0',
            isDark ? 'bg-gray-700' : 'bg-gray-100'
          ),
          text: cn(isDark ? 'text-white' : 'text-gray-900')
        };
      case 'outlined':
        return {
          container: cn(
            'rounded-xl border-2',
            isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200',
            error && 'border-red-500'
          ),
          text: cn(isDark ? 'text-white' : 'text-gray-900')
        };
      default:
        return {
          container: cn(
            'rounded-xl border',
            isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200',
            error && 'border-red-500'
          ),
          text: cn(isDark ? 'text-white' : 'text-gray-900')
        };
    }
  };

  const sizeStyles = getSizeStyles();
  const variantStyles = getVariantStyles();

  return (
    <View className="mb-4">
      {label && (
        <Text className={cn(
          'font-medium mb-2',
          isDark ? 'text-white' : 'text-gray-900'
        )}>
          {label}
          {required && <Text className="text-red-500 ml-1">*</Text>}
        </Text>
      )}
      
      <View className={cn(
        'flex-row items-center',
        sizeStyles.container,
        variantStyles.container
      )}>
        {icon && iconPosition === 'left' && (
          <Ionicons 
            name={icon} 
            size={sizeStyles.iconSize} 
            color={isDark ? '#9CA3AF' : '#6B7280'} 
            style={{ marginRight: 12 }}
          />
        )}
        
        <TextInput
          className={cn(
            'flex-1',
            sizeStyles.text,
            variantStyles.text
          )}
          placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
          {...props}
        />
        
        {icon && iconPosition === 'right' && (
          <Ionicons 
            name={icon} 
            size={sizeStyles.iconSize} 
            color={isDark ? '#9CA3AF' : '#6B7280'} 
            style={{ marginLeft: 12 }}
          />
        )}
      </View>
      
      {error && (
        <Text className="text-red-500 text-sm mt-1 ml-1">
          {error}
        </Text>
      )}
    </View>
  );
}

StandardInput.displayName = 'StandardInput';

export default StandardInput;