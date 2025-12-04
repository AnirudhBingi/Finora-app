import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';

interface EmptyExpenseStateProps {
  onCreateExpense: () => void;
  onScanReceipt?: () => void;
  variant?: 'personal' | 'shared' | 'group';
}

export default function EmptyExpenseState({
  onCreateExpense,
  onScanReceipt,
  variant = 'shared',
}: EmptyExpenseStateProps) {
  const { colors } = useTheme();

  const getContent = () => {
    switch (variant) {
      case 'personal':
        return {
          icon: 'wallet' as keyof typeof Ionicons.glyphMap,
          gradient: ['#8B5CF6', '#EC4899'],
          title: 'Track Your Spending',
          description: 'Start recording your personal expenses to understand your spending habits.',
          tip: 'You can also scan receipts for quick entry!',
        };
      case 'shared':
        return {
          icon: 'people' as keyof typeof Ionicons.glyphMap,
          gradient: ['#06B6D4', '#0EA5E9'],
          title: 'No Shared Expenses Yet',
          description: 'Create your first expense to split with friends and keep track of who owes what.',
          tip: 'Pro tip: Add friends first for easier expense splitting!',
        };
      case 'group':
        return {
          icon: 'people-circle' as keyof typeof Ionicons.glyphMap,
          gradient: ['#10B981', '#06B6D4'],
          title: 'No Group Expenses',
          description: 'This group doesn\'t have any expenses yet. Add one to start tracking shared costs.',
          tip: 'Group expenses are perfect for recurring costs like rent or utilities.',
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
        <Ionicons name={content.icon} size={48} color="white" />
      </LinearGradient>

      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {content.title}
      </Text>
      
      <Text style={[styles.description, { color: colors.textTertiary }]}>
        {content.description}
      </Text>

      {/* Action Buttons */}
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: colors.primary }]}
          onPress={onCreateExpense}
        >
          <Ionicons name="add-circle" size={20} color="white" />
          <Text style={styles.primaryButtonText}>Create Expense</Text>
        </TouchableOpacity>

        {onScanReceipt && (
          <TouchableOpacity
            style={[
              styles.secondaryButton,
              { 
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.border 
              }
            ]}
            onPress={onScanReceipt}
          >
            <Ionicons name="scan" size={20} color={colors.primary} />
            <Text style={[styles.secondaryButtonText, { color: colors.primary }]}>
              Scan Receipt
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tip */}
      <View style={[styles.tipContainer, { backgroundColor: colors.surfaceVariant }]}>
        <View style={styles.tipIconContainer}>
          <Ionicons name="information-circle" size={18} color="#3B82F6" />
        </View>
        <Text style={[styles.tipText, { color: colors.textTertiary }]}>
          {content.tip}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    margin: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 8,
    maxWidth: 320,
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
    borderWidth: 2,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  tipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    gap: 10,
    maxWidth: 320,
  },
  tipIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipText: {
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
});

