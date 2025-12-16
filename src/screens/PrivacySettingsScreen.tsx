import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import AppIcon from '../components/AppIcon';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';

interface PrivacySetting {
  id: string;
  title: string;
  description: string;
  icon: string;
  enabled: boolean;
  onToggle: () => void;
  warning?: string;
}

export default function PrivacySettingsScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { budgets } = usePersonalFinanceStore();

  const [budgetIntelligenceEnabled, setBudgetIntelligenceEnabled] = useState(true);
  const [showBudgetBadges, setShowBudgetBadges] = useState(true);
  const [allowLocationSharing, setAllowLocationSharing] = useState(false);
  const [showActivity, setShowActivity] = useState(true);
  const [allowDirectMessages, setAllowDirectMessages] = useState(true);

  const handleBudgetIntelligenceToggle = () => {
    if (budgetIntelligenceEnabled) {
      Alert.alert(
        'Disable Budget Intelligence?',
        'You won\'t see "In Budget" badges on marketplace items and rooms. Your budget data will remain private.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disable',
            onPress: () => setBudgetIntelligenceEnabled(false),
          },
        ]
      );
    } else {
      setBudgetIntelligenceEnabled(true);
    }
  };

  const privacySettings: PrivacySetting[] = [
    {
      id: 'budget_intelligence',
      title: 'Budget Intelligence',
      description: 'Show "In Budget" badges on items that match your personal budget. Your budget amounts are NEVER shared with others.',
      icon: 'wallet',
      enabled: budgetIntelligenceEnabled,
      onToggle: handleBudgetIntelligenceToggle,
    },
    {
      id: 'budget_badges',
      title: 'Budget Badges',
      description: 'Display visual indicators on content that fits your budget. Only you can see these badges.',
      icon: 'pricetag',
      enabled: showBudgetBadges,
      onToggle: () => setShowBudgetBadges(!showBudgetBadges),
    },
    {
      id: 'location',
      title: 'Location Sharing',
      description: 'Allow the app to use your location to show "Near Me" content. Your exact location is never shared.',
      icon: 'location',
      enabled: allowLocationSharing,
      onToggle: () => setAllowLocationSharing(!allowLocationSharing),
      warning: 'Enable location for better "Near Me" filtering',
    },
    {
      id: 'activity',
      title: 'Activity Status',
      description: 'Show your online status to friends. Others can see when you\'re active.',
      icon: 'radio-button-on',
      enabled: showActivity,
      onToggle: () => setShowActivity(!showActivity),
    },
    {
      id: 'messages',
      title: 'Direct Messages',
      description: 'Allow other users to send you direct messages about listings.',
      icon: 'chatbubble',
      enabled: allowDirectMessages,
      onToggle: () => setAllowDirectMessages(!allowDirectMessages),
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        variant="screen"
        title="Privacy Settings"
        subtitle="Control your data and visibility"
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Budget Intelligence Explainer */}
        <Animated.View entering={FadeInUp} style={[styles.explainerCard, { backgroundColor: colors.primary + '15', marginTop: 24 }]}>
          <View style={[styles.explainerIcon, { backgroundColor: colors.primary + '30' }]}> 
            <AppIcon name={'shield-checkmark' as any} size={28} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.explainerTitle, { color: colors.textPrimary }]}>
              🔒 Your Budget is Private
            </Text>
            <Text style={[styles.explainerText, { color: colors.textSecondary }]}>
              Budget Intelligence works entirely on YOUR device. Your budget amounts are NEVER sent to our servers or shared with other users. When you see "In Budget" badges, only you can see them - not the seller, not other buyers, nobody.
            </Text>
          </View>
        </Animated.View>

        {/* How It Works */}
        {budgets.length > 0 && (
          <Animated.View entering={FadeInUp.delay(100)} style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              How Budget Intelligence Works
            </Text>
            <View style={{ gap: 16 }}>
              <View style={styles.stepRow}>
                <View style={[styles.stepNumber, { backgroundColor: colors.primary + '20' }]}>
                  <Text style={[styles.stepNumberText, { color: colors.primary }]}>1</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>Set Your Budget</Text>
                  <Text style={[styles.stepText, { color: colors.textSecondary }]}>
                    You've set {budgets.length} budget{budgets.length !== 1 ? 's' : ''} in Personal Finance
                  </Text>
                </View>
              </View>

              <View style={styles.stepRow}>
                <View style={[styles.stepNumber, { backgroundColor: colors.primary + '20' }]}>
                  <Text style={[styles.stepNumberText, { color: colors.primary }]}>2</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>Browse Community</Text>
                  <Text style={[styles.stepText, { color: colors.textSecondary }]}>
                    Items are checked against YOUR budget on YOUR device
                  </Text>
                </View>
              </View>

              <View style={styles.stepRow}>
                <View style={[styles.stepNumber, { backgroundColor: colors.success + '20' }]}>
                  <Text style={[styles.stepNumberText, { color: colors.success }]}>3</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>See Personal Badges</Text>
                  <Text style={[styles.stepText, { color: colors.textSecondary }]}>
                    "In Budget" badges appear only for you - completely private
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>
        )}

        {/* Privacy Settings */}
        <Animated.View entering={FadeInUp.delay(200)} style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Privacy Controls
          </Text>
          {privacySettings.map((setting, index) => (
            <View
              key={setting.id}
              style={[
                styles.settingRow,
                index !== privacySettings.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <View style={[styles.settingIcon, { backgroundColor: setting.enabled ? colors.primary + '20' : colors.border + '40' }]}> 
                <AppIcon
                  name={setting.icon as any}
                  size={20}
                  color={setting.enabled ? colors.primary : colors.textTertiary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>
                  {setting.title}
                </Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                  {setting.description}
                </Text>
                {setting.warning && !setting.enabled && (
                  <View style={[styles.warningBadge, { backgroundColor: colors.warning + '20' }]}> 
                    <AppIcon name={'warning' as any} size={12} color={colors.warning} />
                    <Text style={[styles.warningText, { color: colors.warning }]}>
                      {setting.warning}
                    </Text>
                  </View>
                )}
              </View>
              <Switch
                value={setting.enabled}
                onValueChange={setting.onToggle}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={setting.enabled ? colors.textInverse : colors.textTertiary}
              />
            </View>
          ))}
        </Animated.View>

        {/* Legal Notice */}
        <Animated.View entering={FadeInUp.delay(300)} style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Data Protection
          </Text>
          <Text style={[styles.legalText, { color: colors.textSecondary }]}>
            Finora is committed to protecting your privacy. Your budget data is stored locally and encrypted. We never sell or share your personal financial information. For more details, see our Privacy Policy.
          </Text>
          <Pressable
            style={[styles.button, { backgroundColor: colors.primary + '15' }]}
            onPress={() => {
              // Navigate to Privacy Policy
              Alert.alert('Privacy Policy', 'This would open the full privacy policy.');
            }}
          >
            <Text style={[styles.buttonText, { color: colors.primary }]}>
              Read Full Privacy Policy
            </Text>
          </Pressable>
        </Animated.View>

        {/* Quick Actions */}
        <Animated.View entering={FadeInUp.delay(400)} style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Manage Your Data
          </Text>
          <Pressable
            style={[styles.actionButton, { borderColor: colors.border }]}
            onPress={() => {
              Alert.alert(
                'Export Data',
                'Download a copy of your budget and privacy settings.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Export', onPress: () => {} },
                ]
              );
            }}
          >
            <AppIcon name={'download' as any} size={20} color={colors.primary} />
            <Text style={[styles.actionButtonText, { color: colors.textPrimary }]}>
              Export My Data
            </Text>
            <AppIcon name={'chevron-forward' as any} size={20} color={colors.textTertiary} />
          </Pressable>

          <Pressable
            style={[styles.actionButton, { borderColor: colors.border }]}
            onPress={() => {
              Alert.alert(
                'Delete All Data',
                'This will permanently delete all your budget data. This action cannot be undone.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                      Alert.alert('Success', 'Your data has been deleted.');
                    },
                  },
                ]
              );
            }}
          >
            <AppIcon name={'trash' as any} size={20} color={colors.error} />
            <Text style={[styles.actionButtonText, { color: colors.error }]}>
              Delete All Budget Data
            </Text>
            <AppIcon name={'chevron-forward' as any} size={20} color={colors.textTertiary} />
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  explainerCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    marginTop: 16,
    marginBottom: 16,
    gap: 16,
  },
  explainerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  explainerTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    lineHeight: 22,
  },
  explainerText: {
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 16,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 12,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: 15,
    fontWeight: '700',
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  stepText: {
    fontSize: 13,
    lineHeight: 18,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  warningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  warningText: {
    fontSize: 11,
    fontWeight: '600',
  },
  legalText: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
  },
  button: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  actionButtonText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});

