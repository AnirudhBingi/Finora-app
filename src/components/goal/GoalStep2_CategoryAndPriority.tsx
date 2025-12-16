/**
 * GoalStep2_CategoryAndPriority - Second step of Goal Creation Wizard
 * 
 * Captures category selection, priority, and description
 */

import React from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { GoalWizardState } from '../../hooks/useGoalWizard';
import { BoldActionButton } from '../UIComponents';

interface GoalStep2Props {
  state: GoalWizardState;
  onUpdateField: <K extends keyof GoalWizardState>(field: K, value: GoalWizardState[K]) => void;
  onNext: () => void;
  onBack: () => void;
}

const CATEGORIES: Array<{ 
  value: string; 
  label: string; 
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
}> = [
  { value: 'savings', label: 'Emergency Fund', icon: 'shield-checkmark', gradient: ['#EF4444', '#DC2626'] },
  { value: 'travel', label: 'Travel', icon: 'airplane', gradient: ['#3B82F6', '#2563EB'] },
  { value: 'technology', label: 'Technology', icon: 'laptop', gradient: ['#8B5CF6', '#7C3AED'] },
  { value: 'celebration', label: 'Celebration', icon: 'gift', gradient: ['#10B981', '#059669'] },
  { value: 'house', label: 'Home', icon: 'home', gradient: ['#14B8A6', '#0D9488'] },
  { value: 'car', label: 'Vehicle', icon: 'car', gradient: ['#F59E0B', '#D97706'] },
  { value: 'education', label: 'Education', icon: 'school', gradient: ['#EC4899', '#DB2777'] },
  { value: 'investment', label: 'Investment', icon: 'trending-up', gradient: ['#06B6D4', '#0891B2'] },
  { value: 'other', label: 'Other', icon: 'ellipsis-horizontal', gradient: ['#6B7280', '#4B5563'] },
];

const PRIORITIES: Array<{
  value: 'low' | 'medium' | 'high';
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = [
  { value: 'low', label: 'Low', icon: 'remove-circle', color: '#6B7280' },
  { value: 'medium', label: 'Medium', icon: 'alert-circle', color: '#F59E0B' },
  { value: 'high', label: 'High', icon: 'warning', color: '#EF4444' },
];

export function GoalStep2_CategoryAndPriority({ state, onUpdateField, onNext, onBack }: GoalStep2Props) {
  const { colors, isDark } = useTheme();

  return (
    <ScrollView 
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 28, 
          fontWeight: '700', 
          color: colors.textPrimary,
          marginBottom: 8
        }}>
          Goal Details
        </Text>
        <Text style={{ 
          fontSize: 16, 
          color: colors.textSecondary,
          lineHeight: 22
        }}>
          Choose category and set priority for your goal
        </Text>
      </View>

      {/* Category Selection */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Goal Category *
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {CATEGORIES.map((category) => (
            <Pressable
              key={category.value}
              onPress={() => onUpdateField('category', category.value)}
              style={{ width: '47%' }}
            >
              {state.category === category.value ? (
                <LinearGradient
                  colors={category.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    borderRadius: 16,
                    padding: 16,
                    alignItems: 'center',
                    minHeight: 100,
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={category.icon} size={32} color="#FFF" />
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '600', 
                    color: '#FFF',
                    marginTop: 8,
                    textAlign: 'center'
                  }}>
                    {category.label}
                  </Text>
                </LinearGradient>
              ) : (
                <View style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  padding: 16,
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: 'transparent',
                  minHeight: 100,
                  justifyContent: 'center',
                }}>
                  <Ionicons name={category.icon} size={32} color={colors.textSecondary} />
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '600', 
                    color: colors.textPrimary,
                    marginTop: 8,
                    textAlign: 'center'
                  }}>
                    {category.label}
                  </Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      {/* Priority Selection */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Priority Level *
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {PRIORITIES.map((priority) => (
            <Pressable
              key={priority.value}
              onPress={() => onUpdateField('priority', priority.value)}
              style={{
                flex: 1,
                backgroundColor: state.priority === priority.value ? priority.color : colors.surface,
                borderRadius: 16,
                padding: 16,
                alignItems: 'center',
                borderWidth: 2,
                borderColor: state.priority === priority.value ? priority.color : 'transparent',
              }}
            >
              <Ionicons 
                name={priority.icon} 
                size={28} 
                color={state.priority === priority.value ? '#FFF' : priority.color} 
              />
              <Text style={{ 
                fontSize: 14, 
                fontWeight: '600', 
                color: state.priority === priority.value ? '#FFF' : colors.textPrimary,
                marginTop: 8
              }}>
                {priority.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Description */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ 
          fontSize: 14, 
          fontWeight: '600', 
          color: colors.textSecondary,
          marginBottom: 12
        }}>
          Description (Optional)
        </Text>
        <TextInput
          value={state.description}
          onChangeText={(value) => onUpdateField('description', value)}
          placeholder="Add details about this goal, why it's important to you..."
          placeholderTextColor={colors.textTertiary}
          multiline
          numberOfLines={4}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 16,
            fontSize: 15,
            color: colors.textPrimary,
            minHeight: 100,
            textAlignVertical: 'top',
          }}
        />
      </View>

      {/* Info Card */}
      <View style={{
        backgroundColor: isDark ? colors.surface : colors.primary + '15',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 32,
      }}>
        <Ionicons name="bulb" size={24} color={colors.primary} style={{ marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ 
            fontSize: 14, 
            fontWeight: '600', 
            color: colors.textPrimary,
            marginBottom: 4
          }}>
            Pro Tip
          </Text>
          <Text style={{ 
            fontSize: 14, 
            color: colors.textSecondary,
            lineHeight: 20
          }}>
            Higher priority goals will be highlighted in your dashboard to help you stay focused on what matters most.
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={{ gap: 12 }}>
        <BoldActionButton
          onPress={onNext}
          title="Review Goal"
          icon="checkmark-circle"
          disabled={!state.category || !state.priority}
        />
        <Pressable
          onPress={onBack}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
            Back
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

