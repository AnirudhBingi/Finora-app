/**
 * ReminderTemplatesScreen
 * 
 * Manages reminder templates - view, edit, delete user templates
 * Shows both user templates and default templates
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';

import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { templatesService, ReminderTemplate } from '../services/facade/templatesService';
import { getCurrentUserId } from '../utils/authUtils';
import AppIcon from '../components/AppIcon';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Get reminder type icon
const getReminderTypeIcon = (type?: string): keyof typeof Ionicons.glyphMap => {
  const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
    bill: 'receipt-outline',
    emi: 'card-outline',
    loan: 'business-outline',
    subscription: 'play-circle-outline',
    insurance: 'shield-checkmark-outline',
    savings: 'cash-outline',
    other: 'sparkles-outline',
  };
  return iconMap[type || 'other'] || 'alarm-outline';
};

// Format frequency
const formatFrequency = (frequency?: string): string => {
  const freqMap: Record<string, string> = {
    one_time: 'One-time',
    weekly: 'Weekly',
    biweekly: 'Bi-weekly',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    half_yearly: 'Semi-annual',
    yearly: 'Yearly',
    custom: 'Custom',
  };
  return freqMap[frequency || 'monthly'] || 'Monthly';
};

export default function ReminderTemplatesScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const userId = getCurrentUserId();

  const [allTemplates, setAllTemplates] = useState<ReminderTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState<'user' | 'default'>('user');

  useEffect(() => {
    loadTemplates();
  }, [userId]);

  const loadTemplates = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      // Load all reminder templates
      const templates = await templatesService.getSuggestedTemplates(userId, 'reminder', 100);
      const reminderTemplates = templates.filter((t): t is ReminderTemplate => 
        t.type === 'reminder'
      );
      setAllTemplates(reminderTemplates);
    } catch (error) {
      console.error('Failed to load templates:', error);
      Alert.alert('Error', 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  // Filter templates by user/default
  const filteredTemplates = useMemo(() => {
    let filtered = allTemplates.filter(t => {
      const isUserTemplate = t.userId === userId;
      return selectedTab === 'user' ? isUserTemplate : (t.isDefault || false);
    });
    
    // Sort by usage count and recency
    return filtered.sort((a, b) => {
      if (b.usageCount !== a.usageCount) {
        return (b.usageCount || 0) - (a.usageCount || 0);
      }
      return (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0);
    });
  }, [allTemplates, selectedTab, userId]);

  const userTemplates = useMemo(() => 
    allTemplates.filter(t => t.userId === userId),
    [allTemplates, userId]
  );
  const defaultTemplates = useMemo(() => 
    allTemplates.filter(t => t.isDefault || false),
    [allTemplates]
  );

  const handleDeleteTemplate = (template: ReminderTemplate) => {
    if (template.isDefault) {
      Alert.alert('Cannot Delete', 'Default templates cannot be deleted');
      return;
    }

    Alert.alert(
      'Delete Template',
      `Are you sure you want to delete "${template.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await templatesService.deleteTemplate(template.id);
              await loadTemplates();
            } catch (error) {
              console.error('Failed to delete template:', error);
              Alert.alert('Error', 'Failed to delete template');
            }
          },
        },
      ]
    );
  };

  const handleUseTemplate = (template: ReminderTemplate) => {
    // Navigate to FinanceWizardModal with reminder template pre-filled
    navigation.navigate('Finance', {
      screen: 'FinanceHome',
      params: {
        openReminderWizard: true,
        reminderTemplate: {
          title: template.name,
          description: template.description,
          amount: template.amount,
          merchant: template.merchant,
          reminderType: template.reminderType,
          frequency: template.frequency,
          reminderDays: template.reminderDays,
          autopayEnabled: template.autopayEnabled,
          linkedBudgetId: template.linkedBudgetId,
        },
      },
    });
  };

  const renderTemplate = (template: ReminderTemplate, isDefault: boolean) => {
    const currencySymbol = template.currency === 'USD' ? '$' : '₹';
    const reminderTypeIcon = getReminderTypeIcon(template.reminderType);
    
    return (
      <Animated.View key={template.id} entering={FadeInUp.duration(200)}>
        <BoldCard
          color={colors.surface}
          style={{
            marginBottom: 16,
            padding: 16,
            borderLeftWidth: 4,
            borderLeftColor: colors.primary,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.primary + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}>
              <Ionicons name={reminderTypeIcon} size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, flexShrink: 1, marginRight: 8 }}>
                  {template.name}
                </Text>
                {isDefault && (
                  <View style={{
                    backgroundColor: colors.info + '20',
                    borderRadius: 6,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                  }}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: colors.info }}>
                      DEFAULT
                    </Text>
                  </View>
                )}
              </View>
              {template.description && (
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                  {template.description}
                </Text>
              )}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, gap: 8 }}>
                {template.reminderType && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <Ionicons name={reminderTypeIcon} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {template.reminderType.charAt(0).toUpperCase() + template.reminderType.slice(1)}
                    </Text>
                  </View>
                )}
                {template.frequency && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <AppIcon name={'repeat' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {formatFrequency(template.frequency)}
                    </Text>
                  </View>
                )}
                {template.amount !== undefined && template.amount > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <AppIcon name={'cash' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {currencySymbol}{template.amount.toFixed(2)}
                    </Text>
                  </View>
                )}
                {template.merchant && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <AppIcon name={'storefront' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }} numberOfLines={1}>
                      {template.merchant}
                    </Text>
                  </View>
                )}
                {template.reminderDays && template.reminderDays.length > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <AppIcon name={'notifications' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {template.reminderDays.length} reminder{template.reminderDays.length > 1 ? 's' : ''}
                    </Text>
                  </View>
                )}
                {template.usageCount && template.usageCount > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <AppIcon name={'analytics' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      Used {template.usageCount} times
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <BoldActionButton
              title="Use Template"
              icon="play"
              color={colors.primary}
              onPress={() => handleUseTemplate(template)}
              size="small"
              fullWidth
            />
            {!isDefault && (
              <BoldActionButton
                title="Delete"
                icon="trash"
                color={colors.error}
                onPress={() => handleDeleteTemplate(template)}
                size="small"
                fullWidth
              />
            )}
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <TopBar
        title="Reminder Templates"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={loadTemplates}
      />

      {/* Tabs */}
      <View style={{
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.surface,
      }}>
        <Pressable
          onPress={() => setSelectedTab('user')}
          style={{
            flex: 1,
            paddingVertical: 16,
            alignItems: 'center',
            borderBottomWidth: selectedTab === 'user' ? 2 : 0,
            borderBottomColor: selectedTab === 'user' ? colors.primary : 'transparent',
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '600',
              color: selectedTab === 'user' ? colors.primary : colors.textSecondary,
            }}
          >
            My Templates ({userTemplates.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSelectedTab('default')}
          style={{
            flex: 1,
            paddingVertical: 16,
            alignItems: 'center',
            borderBottomWidth: selectedTab === 'default' ? 2 : 0,
            borderBottomColor: selectedTab === 'default' ? colors.primary : 'transparent',
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '600',
              color: selectedTab === 'default' ? colors.primary : colors.textSecondary,
            }}
          >
            Default ({defaultTemplates.length})
          </Text>
        </Pressable>
      </View>

      {/* Content */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 12 }}>
            Loading templates...
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
        >
          {filteredTemplates.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 64 }}>
              <AppIcon name="document-text-outline" size={64} color={colors.textSecondary} />
              <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
                No templates found
              </Text>
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
                {selectedTab === 'user' 
                  ? 'Save a reminder as a template to reuse it later'
                  : 'Default templates will appear here once seeded'}
              </Text>
            </View>
          ) : (
            filteredTemplates.map((template) => renderTemplate(template, template.isDefault || false))
          )}
        </ScrollView>
      )}
    </View>
  );
}

