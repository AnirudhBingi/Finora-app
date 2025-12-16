/**
 * Financial Coaching Consent Screen
 * 
 * Displays consent information and allows users to enable/disable Financial Coaching
 */

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface FinancialCoachingConsentScreenProps {
  onConsent: () => void;
  onDismiss?: () => void;
}

export default function FinancialCoachingConsentScreen({
  onConsent,
  onDismiss,
}: FinancialCoachingConsentScreenProps) {
  const { colors, isDark } = useTheme();
  const { setSettings, settings } = useProfileStore();

  const handleEnable = () => {
    const prev = settings.aiAssistant ?? { allowLLM: true, persistConversations: false };
    setSettings({
      aiAssistant: {
        ...prev,
        allowFinancialCoaching: true,
      },
    });
    onConsent();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View entering={FadeInUp} style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: colors.primary + '20' }]}>
            <Ionicons name="shield-checkmark" size={48} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Financial Coaching Consent
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Enable AI-powered financial coaching to get personalized advice
          </Text>
        </Animated.View>

        {/* What We Use */}
        <Animated.View entering={FadeInUp.delay(100)} style={[styles.section, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="information-circle" size={24} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              What Data We Use
            </Text>
          </View>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>Anonymized financial data:</Text> Income, expenses, budgets, and goals (rounded amounts, no personal identifiers)
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>Spending patterns:</Text> Category trends, habits, and forecasts
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>Billchop analytics:</Text> Settlement rates, payment reliability (no friend names)
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Privacy Protection */}
        <Animated.View entering={FadeInUp.delay(200)} style={[styles.section, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="lock-closed" size={24} color={colors.success} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Privacy Protection
            </Text>
          </View>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.success }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>Data anonymization:</Text> Names replaced with "[Name]", amounts rounded
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.success }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>No training data:</Text> OpenAI does NOT use your data for model training
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.success }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>30-day retention:</Text> Data retained only for abuse monitoring, then deleted
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.success }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>GDPR compliant:</Text> User ID included for data deletion requests
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* What You Get */}
        <Animated.View entering={FadeInUp.delay(300)} style={[styles.section, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="sparkles" size={24} color={colors.warning} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              What You Get
            </Text>
          </View>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.warning }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                Personalized financial advice for Local and Home expenses
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.warning }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                Billchop settlement and payment reliability insights
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.warning }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                Budget compliance and goal progress recommendations
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: colors.warning }]} />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                Overall financial health coaching and actionable steps
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Control */}
        <Animated.View entering={FadeInUp.delay(400)} style={[styles.section, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="settings" size={24} color={colors.info} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              You're in Control
            </Text>
          </View>
          <Text style={[styles.controlText, { color: colors.textSecondary }]}>
            You can disable Financial Coaching anytime in <Text style={{ fontWeight: '700', color: colors.primary }}>Settings → Data & Privacy</Text>. 
            When disabled, you'll see rule-based insights instead of AI-powered coaching.
          </Text>
        </Animated.View>
      </ScrollView>

      {/* Action Buttons */}
      <Animated.View entering={FadeInUp.delay(500)} style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
        {onDismiss && (
          <TouchableOpacity
            onPress={onDismiss}
            style={[styles.button, styles.secondaryButton, { borderColor: colors.border }]}
          >
            <Text style={[styles.buttonText, { color: colors.textPrimary }]}>
              Not Now
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={handleEnable}
          style={[styles.button, styles.primaryButton, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="checkmark-circle" size={20} color="white" style={{ marginRight: 8 }} />
          <Text style={[styles.buttonText, styles.primaryButtonText]}>
            Enable Financial Coaching
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    paddingTop: 20,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 12,
  },
  bulletList: {
    gap: 12,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    marginRight: 12,
    flexShrink: 0,
  },
  bulletText: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  controlText: {
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 40,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primaryButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  secondaryButton: {
    borderWidth: 1,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButtonText: {
    color: 'white',
  },
});

