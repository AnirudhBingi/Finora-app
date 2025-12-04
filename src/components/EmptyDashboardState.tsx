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
  onCreateGroup?: () => void;
  onExploreChores?: () => void;
  onExploreCommunity?: () => void;
  onSetupBudget?: () => void;
}

export default function EmptyDashboardState({
  userName,
  onAddFriend,
  onCreateExpense,
  onViewGuide,
  onViewChecklist,
  onCreateGroup,
  onExploreChores,
  onExploreCommunity,
  onSetupBudget,
}: EmptyDashboardStateProps) {
  const { colors, isDark } = useTheme();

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

      {/* Welcome Message with Enhanced Visual Design */}
      <View style={styles.messageContainer}>
        <LinearGradient
          colors={isDark ? ['#6366F1', '#8B5CF6'] : ['#4F46E5', '#7C3AED']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.welcomeBadge}
        >
          <Ionicons name="sparkles" size={20} color="white" />
          <Text style={styles.welcomeBadgeText}>New User</Text>
        </LinearGradient>
        
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Welcome{userName ? `, ${userName}` : ''}! 🎉
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Let's get you started with your financial journey
        </Text>
        <Text style={[styles.description, { color: colors.textTertiary }]}>
          You're all set up! Now it's time to take your first steps toward smarter expense management.
        </Text>
        
        {/* Progress Indicator */}
        <View style={[styles.progressContainer, { backgroundColor: colors.surfaceVariant }]}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { backgroundColor: colors.primary, width: '25%' }]} />
          </View>
          <Text style={[styles.progressText, { color: colors.textTertiary }]}>
            Complete your setup to unlock all features
          </Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.actionsContainer}>
        <Text style={[styles.actionsTitle, { color: colors.textPrimary }]}>
          Quick Start Actions
        </Text>

        {/* Row 1: Main Card - Finora Community */}
        {onExploreCommunity && (
          <TouchableOpacity
            style={[styles.mainCard, { backgroundColor: colors.surface }]}
            onPress={onExploreCommunity}
            activeOpacity={0.8}
            accessible={true}
            accessibilityLabel="Explore Finora Community"
            accessibilityRole="button"
            accessibilityHint="Connect with others nearby and discover shared interests"
          >
            <LinearGradient
              colors={['#EC4899', '#8B5CF6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionIconContainer}
            >
              <Ionicons name="people-circle" size={32} color="white" />
            </LinearGradient>
            <Text style={[styles.mainCardTitle, { color: colors.textPrimary }]}>
              Finora Community
            </Text>
            <Text style={[styles.mainCardDescription, { color: colors.textTertiary }]}>
              Connect with others nearby and discover shared interests
            </Text>
            <View style={[styles.actionButton, { backgroundColor: '#EC4899' }]}>
              <Text style={styles.actionButtonText}>Explore Community</Text>
              <Ionicons name="arrow-forward" size={16} color="white" />
            </View>
          </TouchableOpacity>
        )}

        {/* Row 2: Add Friends | Create Groups */}
        <View style={styles.primaryActions}>
          <TouchableOpacity
            style={[styles.primaryActionCard, { backgroundColor: colors.surface }]}
            onPress={onAddFriend}
            activeOpacity={0.8}
            accessible={true}
            accessibilityLabel="Add Your First Friend"
            accessibilityRole="button"
            accessibilityHint="Start splitting expenses with friends"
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

          {onCreateGroup && (
            <TouchableOpacity
              style={[styles.primaryActionCard, { backgroundColor: colors.surface }]}
              onPress={onCreateGroup}
              activeOpacity={0.8}
              accessible={true}
              accessibilityLabel="Create Groups"
              accessibilityRole="button"
              accessibilityHint="Organize expenses for chores, billchop and more"
            >
              <LinearGradient
                colors={['#F59E0B', '#EF4444']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.actionIconContainer}
              >
                <Ionicons name="people" size={28} color="white" />
              </LinearGradient>
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                Create Groups
              </Text>
              <Text style={[styles.actionDescription, { color: colors.textTertiary }]}>
                Organize expenses for chores, billchop & more
              </Text>
              <View style={[styles.actionButton, { backgroundColor: '#F59E0B' }]}>
                <Text style={styles.actionButtonText}>Create Group</Text>
                <Ionicons name="arrow-forward" size={16} color="white" />
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Row 3: Personal Finance | Chop Bills */}
        <View style={styles.primaryActions}>
          {onSetupBudget && (
            <TouchableOpacity
              style={[styles.primaryActionCard, { backgroundColor: colors.surface }]}
              onPress={onSetupBudget}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#10B981', '#06B6D4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.actionIconContainer}
              >
                <Ionicons name="wallet" size={28} color="white" />
              </LinearGradient>
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                Personal Finance
              </Text>
              <Text style={[styles.actionDescription, { color: colors.textTertiary }]}>
                Manage finances across local and home
              </Text>
              <View style={[styles.actionButton, { backgroundColor: '#10B981' }]}>
                <Text style={styles.actionButtonText}>View Finance</Text>
                <Ionicons name="arrow-forward" size={16} color="white" />
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.primaryActionCard, { backgroundColor: colors.surface }]}
            onPress={onCreateExpense}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#6366F1', '#8B5CF6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionIconContainer}
            >
              <Ionicons name="receipt" size={28} color="white" />
            </LinearGradient>
            <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
              Chop Bills Like a Pro
            </Text>
            <Text style={[styles.actionDescription, { color: colors.textTertiary }]}>
              Split expenses smartly & fairly
            </Text>
            <View style={[styles.actionButton, { backgroundColor: '#6366F1' }]}>
              <Text style={styles.actionButtonText}>Chop Bills</Text>
              <Ionicons name="arrow-forward" size={16} color="white" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Row 4: Manage Chores */}
        {onExploreChores && (
          <TouchableOpacity
            style={[styles.primaryActionCard, { backgroundColor: colors.surface, alignSelf: 'center', maxWidth: '48%' }]}
            onPress={onExploreChores}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#8B5CF6', '#6366F1']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionIconContainer}
            >
              <Ionicons name="checkbox" size={28} color="white" />
            </LinearGradient>
            <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
              Manage Chores
            </Text>
            <Text style={[styles.actionDescription, { color: colors.textTertiary }]}>
              Track tasks with roommates
            </Text>
            <View style={[styles.actionButton, { backgroundColor: '#8B5CF6' }]}>
              <Text style={styles.actionButtonText}>View Chores</Text>
              <Ionicons name="arrow-forward" size={16} color="white" />
            </View>
          </TouchableOpacity>
        )}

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

      {/* Enhanced Tips Section with Multiple Tips */}
      <View style={[styles.tipsContainer, { backgroundColor: colors.surfaceVariant }]}>
        <View style={styles.tipHeader}>
          <Ionicons name="bulb" size={24} color="#F59E0B" />
          <Text style={[styles.tipHeaderTitle, { color: colors.textPrimary }]}>
            Quick Tips
          </Text>
        </View>
        
        <View style={styles.tipsList}>
          <View style={styles.tipItem}>
            <View style={[styles.tipNumberBadge, { backgroundColor: colors.primary + '20' }]}>
              <Text style={[styles.tipNumber, { color: colors.primary }]}>1</Text>
            </View>
            <Text style={[styles.tipItemText, { color: colors.textSecondary }]}>
              Add friends first, then you can easily create and split expenses together!
            </Text>
          </View>
          
          <View style={styles.tipItem}>
            <View style={[styles.tipNumberBadge, { backgroundColor: '#10B98120' }]}>
              <Text style={[styles.tipNumber, { color: '#10B981' }]}>2</Text>
            </View>
            <Text style={[styles.tipItemText, { color: colors.textSecondary }]}>
              Set up budgets to track your spending and stay on top of your finances
            </Text>
          </View>
          
          <View style={styles.tipItem}>
            <View style={[styles.tipNumberBadge, { backgroundColor: '#8B5CF620' }]}>
              <Text style={[styles.tipNumber, { color: '#8B5CF6' }]}>3</Text>
            </View>
            <Text style={[styles.tipItemText, { color: colors.textSecondary }]}>
              Join the community to connect with others and discover shared interests
            </Text>
          </View>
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
    width: '100%',
  },
  welcomeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 16,
    gap: 6,
  },
  welcomeBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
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
    marginBottom: 20,
  },
  progressContainer: {
    width: '100%',
    maxWidth: 320,
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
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
  mainCard: {
    width: '100%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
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
  mainCardTitle: {
    fontSize: 22,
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
  mainCardDescription: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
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
    padding: 20,
    borderRadius: 16,
    width: '100%',
    maxWidth: 500,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  tipHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  tipsList: {
    gap: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  tipNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  tipNumber: {
    fontSize: 12,
    fontWeight: '700',
  },
  tipItemText: {
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
});
