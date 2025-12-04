// Text Rendering Fix Utility
// This utility helps prevent "Text strings must be rendered within a <Text> component" errors

import React from 'react';
import { Text } from 'react-native';

/**
 * Safely renders text content, ensuring it's always wrapped in a Text component
 * @param content - The content to render (string, number, or React element)
 * @param style - Optional style for the Text component
 * @returns Properly wrapped text content
 */
export const SafeText = ({ 
  content, 
  style 
}: { 
  content: string | number | React.ReactNode; 
  style?: any;
}) => {
  // If it's already a React element, return as is
  if (React.isValidElement(content)) {
    return content;
  }
  
  // If it's a string or number, wrap in Text
  if (typeof content === 'string' || typeof content === 'number') {
    return <Text style={style}>{content}</Text>;
  }
  
  // For other cases, return null
  return null;
};

/**
 * Safely renders conditional text content
 * @param condition - The condition to check
 * @param content - The content to render if condition is true
 * @param style - Optional style for the Text component
 * @returns Properly wrapped conditional text content
 */
export const ConditionalText = ({ 
  condition, 
  content, 
  style 
}: { 
  condition: boolean; 
  content: string | number | React.ReactNode; 
  style?: any;
}) => {
  if (!condition) return null;
  
  return <SafeText content={content} style={style} />;
};

/**
 * Safely renders text with optional prefix/suffix
 * @param prefix - Optional prefix text
 * @param content - The main content
 * @param suffix - Optional suffix text
 * @param style - Optional style for the Text component
 * @returns Properly wrapped text with prefix/suffix
 */
export const TextWithPrefixSuffix = ({ 
  prefix, 
  content, 
  suffix, 
  style 
}: { 
  prefix?: string; 
  content: string | number; 
  suffix?: string; 
  style?: any;
}) => {
  return (
    <Text style={style}>
      {prefix || ''}{content}{suffix || ''}
    </Text>
  );
};
