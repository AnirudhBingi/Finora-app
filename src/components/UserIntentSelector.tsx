import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';

const { width } = Dimensions.get('window');

export type UserIntent =
  | 'roommate-expenses'
  | 'personal-tracking'
  | 'group-finances'
  | 'find-roommates'
  | 'all-features';

interface UserIntentOption {
  id: UserIntent;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  features: string[];
}

interface UserIntentSelectorProps {
  onSelect: (intent: UserIntent) => void;
  selectedIntent?: UserIntent;
}

const intentOptions: UserIntentOption[] = [
  {
    id: 'roommate-expenses',
    title: 'Split Bills with Roommates',
    description: 'Manage rent, utilities, and shared expenses',
    icon: 'home',
    gradient: ['#60A5FA', '#A78BFA'],
    features: ['Group expenses', 'Recurring bills', 'Roommate finder'],
  },
  {
    id: 'personal-tracking',
    title: 'Track Personal Expenses',
    description: 'Monitor your spending and create budgets',
    icon: 'wallet',
    gradient: ['#10B981', '#06B6D4'],
    features: ['Expense tracking', 'Budgets', 'Financial insights'],
  },
  {
    id: 'group-finances',
    title: 'Manage Group Finances',
    description: 'Organize shared expenses with friends',
    icon: 'people',
    gradient: ['#F59E0B', '#EC4899'],
    features: ['Group creation', 'Expense splitting', 'Balance tracking'],
  },
  {
    id: 'find-roommates',
    title: 'Find Roommates & Housing',
    description: 'Connect with compatible roommates',
    icon: 'search',
    gradient: ['#8B5CF6', '#EC4899'],
    features: ['Roommate matching', 'Housing search', 'Reliability scores'],
  },
  {
    id: 'all-features',
    title: 'Explore Everything',
    description: 'I want to use all features',
    icon: 'apps',
    gradient: ['#06B6D4', '#0EA5E9'],
    features: ['All features', 'Full access', 'Complete guide'],
  },
];

export default function UserIntentSelector({
  onSelect,
  selectedIntent,
}: UserIntentSelectorProps) {
  const [selected, setSelected] = useState<UserIntent | undefined>(selectedIntent);
  const { colors } = useTheme();

  const handleSelect = (intent: UserIntent) => {
    setSelected(intent);
    onSelect(intent);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          What brings you here?
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          We'll customize your experience based on your needs
        </Text>
      </View>

      <View style={styles.optionsContainer}>
        {intentOptions.map((option, index) => (
          <Animated.View
            key={option.id}
            entering={FadeInUp.delay(index * 100).duration(400)}
          >
            <TouchableOpacity
              style={[
                styles.optionCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: selected === option.id ? colors.primary : colors.border,
                },
                selected === option.id && styles.selectedCard,
              ]}
              onPress={() => handleSelect(option.id)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={option.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconContainer}
              >
                <Ionicons name={option.icon} size={32} color="white" />
              </LinearGradient>

              <View style={styles.optionContent}>
                <View style={styles.optionHeader}>
                  <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>
                    {option.title}
                  </Text>
                  {selected === option.id && (
                    <View style={[styles.checkmark, { backgroundColor: colors.primary }]}>
                      <Ionicons name="checkmark" size={16} color="white" />
                    </View>
                  )}
                </View>

                <Text style={[styles.optionDescription, { color: colors.textTertiary }]}>
                  {option.description}
                </Text>

                <View style={styles.featuresContainer}>
                  {option.features.map((feature, idx) => (
                    <View key={idx} style={styles.featureItem}>
                      <View style={styles.featureDot}>
                        <Ionicons name="checkmark" size={10} color="#10B981" />
                      </View>
                      <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                        {feature}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>

      <View style={[styles.infoBox, { backgroundColor: colors.surfaceVariant }]}>
        <Ionicons name="information-circle" size={20} color={colors.primary} />
        <Text style={[styles.infoText, { color: colors.textTertiary }]}>
          Don't worry! You can access all features anytime, regardless of your selection.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  optionsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  optionCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  selectedCard: {
    shadowOpacity: 0.15,
    elevation: 4,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  optionContent: {
    flex: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  optionTitle: {
    fontSize: 17,
    fontWeight: '700',
    flex: 1,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  optionDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  featuresContainer: {
    gap: 6,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureText: {
    fontSize: 13,
    lineHeight: 18,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 10,
    marginTop: 12,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
});

export { intentOptions };
export type { UserIntentOption };

