import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';

interface EmptyBalanceStateProps {
  type: 'owed' | 'owing' | 'settled';
  onCreateExpense?: () => void;
  onAddFriend?: () => void;
}

export default function EmptyBalanceState({
  type,
  onCreateExpense,
  onAddFriend,
}: EmptyBalanceStateProps) {
  const { colors } = useTheme();

  const getContent = () => {
    switch (type) {
      case 'owed':
        return {
          icon: 'cash' as keyof typeof Ionicons.glyphMap,
          gradient: ['#10B981', '#06B6D4'],
          title: 'No One Owes You',
          description: 'When you pay for shared expenses, they\'ll show up here.',
          actionText: 'Create Expense',
          onAction: onCreateExpense,
        };
      case 'owing':
        return {
          icon: 'card' as keyof typeof Ionicons.glyphMap,
          gradient: ['#F59E0B', '#EC4899'],
          title: 'You\'re All Clear!',
          description: 'You don\'t owe anyone. Great job staying on top of your expenses!',
          actionText: 'View History',
          onAction: onCreateExpense,
        };
      case 'settled':
        return {
          icon: 'checkmark-circle' as keyof typeof Ionicons.glyphMap,
          gradient: ['#10B981', '#06B6D4'],
          title: 'All Settled Up! 🎉',
          description: 'No outstanding balances. You\'re in perfect harmony with your friends.',
          actionText: 'Create New Expense',
          onAction: onCreateExpense,
        };
    }
  };

  const content = getContent();

  return (
    <Animated.View 
      entering={FadeInUp.duration(600)}
      style={[styles.container, { backgroundColor: colors.surface }]}
    >
      <LinearGradient
        colors={content.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconContainer}
      >
        <Ionicons name={content.icon} size={40} color="white" />
      </LinearGradient>

      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {content.title}
      </Text>
      
      <Text style={[styles.description, { color: colors.textTertiary }]}>
        {content.description}
      </Text>

      {content.onAction && (
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
          onPress={content.onAction}
        >
          <Text style={styles.actionButtonText}>{content.actionText}</Text>
          <Ionicons name="arrow-forward" size={16} color="white" />
        </TouchableOpacity>
      )}

      {type === 'owed' && onAddFriend && (
        <TouchableOpacity
          style={[
            styles.secondaryButton,
            { 
              backgroundColor: colors.surfaceVariant,
              borderColor: colors.border 
            }
          ]}
          onPress={onAddFriend}
        >
          <Ionicons name="person-add" size={16} color={colors.primary} />
          <Text style={[styles.secondaryButtonText, { color: colors.primary }]}>
            Add Friend First
          </Text>
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: 'white',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 6,
    marginTop: 12,
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

