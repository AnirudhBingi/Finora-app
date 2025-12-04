import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import FinoraLoginCharacter from './FinoraLoginCharacter';

const { width } = Dimensions.get('window');

interface EmptyDashboardStateProps {
  userName?: string;
  onAddFriend: () => void;
  onCreateExpense: () => void;
  onViewGuide: () => void;
  onViewChecklist: () => void;
}

export default function EmptyDashboardState({
  userName,
  onAddFriend,
  onCreateExpense,
  onViewGuide,
  onViewChecklist,
}: EmptyDashboardStateProps) {
  const { colors } = useTheme();

  return (
    <Animated.View 
      entering={FadeInUp.duration(800)}
      style={styles.container}
    >
      {/* Character */}
      <View style={styles.characterContainer}>
        <FinoraLoginCharacter
          state="idle"
          size="large"
          showText={false}
        />
      </View>

      {/* Welcome Message */}
      <View style={styles.messageContainer}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Welcome{userName ? `, ${userName}` : ''}! 🎉
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Let's get you started with your financial journey
        </Text>
        <Text style={[styles.description, { color: colors.textTertiary }]}>
          You're all set up! Now it's time to take your first steps toward smarter expense management.
        </Text>
      </View>

      {/* Quick Actions */}
      <View style={styles.actionsContainer}>
        <Text style={[styles.actionsTitle, { color: colors.textPrimary }]}>
          Quick Start Actions
        </Text>

        {/* Primary Actions */}
        <View style={styles.primaryActions}>
          <TouchableOpacity
            style={[styles.primaryActionCard, { backgroundColor: colors.surface }]}
            onPress={onAddFriend}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#60A5FA', '#A78BFA']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionIconContainer}
            >
              <Ionicons name="person-add" size={28} color="white" />
            </LinearGradient>
            <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
              Add Your First Friend
            </Text>
            <Text style={[styles.actionDescription, { color: colors.textTertiary }]}>
              Start splitting expenses with friends
            </Text>
            <View style={[styles.actionButton, { backgroundColor: colors.primary }]}>
              <Text style={styles.actionButtonText}>Add Friend</Text>
              <Ionicons name="arrow-forward" size={16} color="white" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primaryActionCard, { backgroundColor: colors.surface }]}
            onPress={onCreateExpense}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#10B981', '#06B6D4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionIconContainer}
            >
              <Ionicons name="add-circle" size={28} color="white" />
            </LinearGradient>
            <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
              Create First Expense
            </Text>
            <Text style={[styles.actionDescription, { color: colors.textTertiary }]}>
              Track and split your expenses
            </Text>
            <View style={[styles.actionButton, { backgroundColor: '#10B981' }]}>
              <Text style={styles.actionButtonText}>Add Expense</Text>
              <Ionicons name="arrow-forward" size={16} color="white" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Secondary Actions */}
        <View style={styles.secondaryActions}>
          <TouchableOpacity
            style={[
              styles.secondaryActionCard,
              { backgroundColor: colors.surfaceVariant, borderColor: colors.border }
            ]}
            onPress={onViewGuide}
          >
            <View style={[styles.secondaryIconContainer, { backgroundColor: colors.primary + '20' }]}>
              <Ionicons name="book" size={20} color={colors.primary} />
            </View>
            <View style={styles.secondaryTextContainer}>
              <Text style={[styles.secondaryTitle, { color: colors.textPrimary }]}>
                View User Guide
              </Text>
              <Text style={[styles.secondaryDescription, { color: colors.textTertiary }]}>
                Learn all features step by step
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryActionCard,
              { backgroundColor: colors.surfaceVariant, borderColor: colors.border }
            ]}
            onPress={onViewChecklist}
          >
            <View style={[styles.secondaryIconContainer, { backgroundColor: '#F59E0B20' }]}>
              <Ionicons name="checkmark-done" size={20} color="#F59E0B" />
            </View>
            <View style={styles.secondaryTextContainer}>
              <Text style={[styles.secondaryTitle, { color: colors.textPrimary }]}>
                Onboarding Checklist
              </Text>
              <Text style={[styles.secondaryDescription, { color: colors.textTertiary }]}>
                Complete essential setup tasks
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tips */}
      <View style={[styles.tipsContainer, { backgroundColor: colors.surfaceVariant }]}>
        <View style={styles.tipIconContainer}>
          <Ionicons name="bulb" size={20} color="#F59E0B" />
        </View>
        <View style={styles.tipTextContainer}>
          <Text style={[styles.tipTitle, { color: colors.textPrimary }]}>
            Pro Tip
          </Text>
          <Text style={[styles.tipDescription, { color: colors.textTertiary }]}>
            Add friends first, then you can easily create and split expenses together!
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
  },
  characterContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  messageContainer: {
    alignItems: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
  },
  actionsContainer: {
    width: '100%',
    maxWidth: 500,
  },
  actionsTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  primaryActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  primaryActionCard: {
    flex: 1,
    minWidth: width < 400 ? '100%' : 160,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  actionIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  actionDescription: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 6,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  secondaryActions: {
    gap: 12,
    marginBottom: 20,
  },
  secondaryActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  secondaryIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryTextContainer: {
    flex: 1,
  },
  secondaryTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  secondaryDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  tipsContainer: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    width: '100%',
    maxWidth: 500,
  },
  tipIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipTextContainer: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  tipDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
});

