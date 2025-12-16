import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface PrimaryActionCardProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  color: string;
}

export const PrimaryActionCard: React.FC<PrimaryActionCardProps> = ({ title, icon, onPress, color }) => {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    card: {
      backgroundColor: color + '20',
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      justifyContent: 'center',
      width: 120,
      height: 100,
      marginRight: 12,
    },
    icon: {
      marginBottom: 8,
    },
    title: {
      color: color,
      fontSize: 14,
      fontWeight: '600',
      textAlign: 'center',
    },
  });

  return (
    <TouchableOpacity onPress={onPress} style={styles.card}>
      <Ionicons name={icon} size={32} color={color} style={styles.icon} />
      <Text style={styles.title}>{title}</Text>
    </TouchableOpacity>
  );
};
