import React from 'react';
import { Pressable, Text, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cn } from '../utils/cn';

interface StandardButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
}

function StandardButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  disabled = false,
  fullWidth = false,
  className = '',
}: StandardButtonProps) {
  
  const getVariantStyles = (): { container: string; text: string } => {
    switch (variant) {
      case 'primary':
        return {
          container: 'bg-blue-500 active:bg-blue-600',
          text: 'text-white font-semibold'
        };
      case 'secondary':
        return {
          container: 'bg-gray-200 dark:bg-gray-700 active:bg-gray-300 dark:active:bg-gray-600 border border-gray-300 dark:border-gray-600',
          text: 'text-gray-900 dark:text-white font-semibold'
        };
      case 'success':
        return {
          container: 'bg-green-500 active:bg-green-600',
          text: 'text-white font-semibold'
        };
      case 'danger':
        return {
          container: 'bg-red-500 active:bg-red-600',
          text: 'text-white font-semibold'
        };
      case 'ghost':
        return {
          container: 'bg-transparent active:bg-gray-100 dark:active:bg-gray-800',
          text: 'text-blue-500 font-semibold'
        };
      default:
        return {
          container: 'bg-blue-500 active:bg-blue-600',
          text: 'text-white font-semibold'
        };
    }
  };

  const getSizeStyles = (): { container: string; text: string; iconSize: number } => {
    switch (size) {
      case 'sm':
        return {
          container: 'px-3 py-2 rounded-lg',
          text: 'text-sm',
          iconSize: 16
        };
      case 'md':
        return {
          container: 'px-4 py-3 rounded-xl',
          text: 'text-base',
          iconSize: 18
        };
      case 'lg':
        return {
          container: 'px-6 py-4 rounded-xl',
          text: 'text-lg',
          iconSize: 20
        };
      default:
        return {
          container: 'px-4 py-3 rounded-xl',
          text: 'text-base',
          iconSize: 18
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={cn(
        'flex-row items-center justify-center',
        sizeStyles.container,
        variantStyles.container,
        fullWidth && 'w-full',
        disabled && 'opacity-50',
        className
      )}
    >
      {icon && iconPosition === 'left' && (
        <Ionicons 
          name={icon} 
          size={sizeStyles.iconSize} 
          color={variant === 'secondary' ? '#374151' : 'white'} 
          style={{ marginRight: 8 }}
        />
      )}
      
      <Text className={cn(sizeStyles.text, variantStyles.text)}>
        {title}
      </Text>
      
      {icon && iconPosition === 'right' && (
        <Ionicons 
          name={icon} 
          size={sizeStyles.iconSize} 
          color={variant === 'secondary' ? '#374151' : 'white'} 
          style={{ marginLeft: 8 }}
        />
      )}
    </Pressable>
  );
}

StandardButton.displayName = 'StandardButton';

export default StandardButton;