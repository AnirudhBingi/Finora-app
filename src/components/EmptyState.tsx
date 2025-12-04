/**
 * EmptyState - Engaging empty state component
 * 
 * Shows when there's no data to display, with helpful guidance and clear CTAs
 */

import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SPACING, ICON_SIZES, RADIUS, FONT_SIZES } from '../constants/designTokens';
import { BoldActionButton } from './UIComponents';

interface Benefit {
  icon: string;
  text: string;
}

interface EmptyStateProps {
  // Main icon
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconSize?: number;
  
  // Content
  headline: string;
  subtitle?: string;
  benefits?: Benefit[];
  
  // Actions
  primaryAction?: {
    label: string;
    onPress: () => void;
    icon?: keyof typeof Ionicons.glyphMap;
  };
  secondaryAction?: {
    label: string;
    onPress: () => void;
  };
  
  // Style
  variant?: 'default' | 'compact';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'albums-outline',
  iconColor,
  iconSize = ICON_SIZES['2xl'],
  headline,
  subtitle,
  benefits,
  primaryAction,
  secondaryAction,
  variant = 'default',
}) => {
  const { colors } = useTheme();
  const finalIconColor = iconColor || colors.primary;

  const isCompact = variant === 'compact';

  return (
    <View style={[
      styles.container,
      isCompact && styles.containerCompact
    ]}>
      {/* Icon with sparkle effect */}
      <View style={styles.iconContainer}>
        <View style={[
          styles.iconBackground,
          { backgroundColor: finalIconColor + '15' }
        ]}>
          <Ionicons 
            name={icon} 
            size={iconSize} 
            color={finalIconColor} 
          />
        </View>
        {!isCompact && (
          <View style={styles.sparkle}>
            <Text style={styles.sparkleText}>✨</Text>
          </View>
        )}
      </View>

      {/* Headline */}
      <Text style={[
        styles.headline,
        { color: colors.textPrimary },
        isCompact && styles.headlineCompact
      ]}>
        {headline}
      </Text>

      {/* Subtitle */}
      {subtitle && (
        <Text style={[
          styles.subtitle,
          { color: colors.textSecondary },
          isCompact && styles.subtitleCompact
        ]}>
          {subtitle}
        </Text>
      )}

      {/* Benefits list */}
      {benefits && benefits.length > 0 && !isCompact && (
        <View style={styles.benefits}>
          {benefits.map((benefit, index) => (
            <View key={index} style={styles.benefit}>
              <View style={[
                styles.benefitIcon,
                { backgroundColor: colors.surfaceVariant }
              ]}>
                <Text style={styles.benefitEmoji}>{benefit.icon}</Text>
              </View>
              <Text style={[
                styles.benefitText,
                { color: colors.textPrimary }
              ]}>
                {benefit.text}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Actions */}
      {primaryAction && (
        <View style={styles.actions}>
          <BoldActionButton
            title={primaryAction.label}
            icon={primaryAction.icon}
            variant="primary"
            size={isCompact ? 'medium' : 'large'}
            fullWidth={!isCompact}
            onPress={primaryAction.onPress}
          />
          
          {secondaryAction && (
            <Pressable
              onPress={secondaryAction.onPress}
              style={styles.secondaryAction}
            >
              <Text style={[
                styles.secondaryActionText,
                { color: colors.primary }
              ]}>
                {secondaryAction.label}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING['2xl'],
  },
  containerCompact: {
    paddingVertical: SPACING.xl,
  },
  iconContainer: {
    position: 'relative',
    marginBottom: SPACING.xl,
  },
  iconBackground: {
    width: 96,
    height: 96,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkle: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkleText: {
    fontSize: FONT_SIZES['2xl'],
  },
  headline: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  headlineCompact: {
    fontSize: FONT_SIZES.lg,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
    maxWidth: 320,
  },
  subtitleCompact: {
    fontSize: FONT_SIZES.sm,
    marginBottom: SPACING.lg,
  },
  benefits: {
    width: '100%',
    maxWidth: 320,
    marginBottom: SPACING.xl,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  benefitIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  benefitEmoji: {
    fontSize: FONT_SIZES.xl,
  },
  benefitText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    flex: 1,
  },
  actions: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
  },
  secondaryAction: {
    marginTop: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  secondaryActionText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
});

/**
 * Pre-configured empty states for common scenarios
 */

export const NoFriendsEmptyState: React.FC<{ onAddFriend: () => void }> = ({ onAddFriend }) => (
  <EmptyState
    icon="people"
    headline="Split bills with friends"
    subtitle="Add friends to track expenses and settle up instantly"
    benefits={[
      { icon: '💰', text: 'Track who owes what' },
      { icon: '⚡', text: 'Settle up in 1 tap' },
      { icon: '🎯', text: 'Never forget a payment' },
    ]}
    primaryAction={{
      label: 'Add Your First Friend',
      icon: 'person-add',
      onPress: onAddFriend,
    }}
  />
);

export const NoGroupsEmptyState: React.FC<{ onCreateGroup: () => void }> = ({ onCreateGroup }) => (
  <EmptyState
    icon="people-circle"
    headline="Create a group"
    subtitle="Organize expenses with roommates, trips, or recurring events"
    benefits={[
      { icon: '🏠', text: 'Perfect for roommates' },
      { icon: '✈️', text: 'Track trip expenses' },
      { icon: '📅', text: 'Recurring bills made easy' },
    ]}
    primaryAction={{
      label: 'Create Your First Group',
      icon: 'people',
      onPress: onCreateGroup,
    }}
  />
);

export const NoBalancesEmptyState: React.FC<{ onAddExpense: () => void }> = ({ onAddExpense }) => (
  <EmptyState
    icon="checkmark-circle"
    iconColor="#10B981"
    headline="All settled up!"
    subtitle="You have no outstanding balances. Start a new split when ready."
    variant="compact"
    primaryAction={{
      label: 'Add New Expense',
      icon: 'add-circle',
      onPress: onAddExpense,
    }}
  />
);

export const NoExpensesEmptyState: React.FC<{ onAddExpense: () => void }> = ({ onAddExpense }) => (
  <EmptyState
    icon="receipt"
    headline="No expenses yet"
    subtitle="Start splitting bills with friends and family"
    benefits={[
      { icon: '📸', text: 'Scan receipts with AI' },
      { icon: '🎤', text: 'Use voice input' },
      { icon: '⚡', text: 'Split in seconds' },
    ]}
    primaryAction={{
      label: 'Add First Expense',
      icon: 'add-circle',
      onPress: onAddExpense,
    }}
  />
);

export const NoTemplatesEmptyState: React.FC<{ onLearnMore: () => void }> = ({ onLearnMore }) => (
  <EmptyState
    icon="bookmark-outline"
    headline="No templates yet"
    subtitle="Save common splits as templates for quick reuse"
    variant="compact"
    secondaryAction={{
      label: 'Learn More',
      onPress: onLearnMore,
    }}
  />
);

