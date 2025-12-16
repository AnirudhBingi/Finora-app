/**
 * PersonalFinanceTemplatesScreen
 * 
 * Manages personal finance templates - view, edit, delete user templates
 * Shows both user templates and default templates (expenses and income)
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
import { templatesService, PersonalFinanceTemplate } from '../services/facade/templatesService';
import { getCurrentUserId } from '../utils/authUtils';
import AppIcon from '../components/AppIcon';
import { RootStackParamList } from '../types';
import { SectionHeader } from '../components/UIComponents';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Get category icon
const getCategoryIcon = (category: string): string => {
  const iconMap: Record<string, string> = {
    food: '🍽️',
    groceries: '🥬',
    transportation: '🚗',
    entertainment: '🎬',
    healthcare: '🏥',
    education: '📚',
    utilities: '💡',
    rent: '🏠',
    subscriptions: '📱',
    coffee: '☕',
    gifts: '🎁',
    travel: '✈️',
    personal_care: '💄',
    fitness: '💪',
    salary: '💼',
    freelance: '💻',
    part_time: '⏰',
    family_support: '👨‍👩‍👧',
    scholarship: '🎓',
    investment: '📈',
    bonus: '🎯',
    refund: '💰',
    side_hustle: '🚀',
    rental_income: '🏘️',
    online_sales: '🛍️',
    tutoring: '📝',
    gig_work: '🚗',
    other: '📦',
  };
  return iconMap[category] || '📦';
};

// Format category name
const formatCategoryName = (category: string): string => {
  return category
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default function PersonalFinanceTemplatesScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const userId = getCurrentUserId();

  const [allTemplates, setAllTemplates] = useState<PersonalFinanceTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState<'user' | 'default'>('user');
  const [selectedType, setSelectedType] = useState<'expense' | 'income' | 'all'>('all');

  useEffect(() => {
    loadTemplates();
  }, [userId]);

  const loadTemplates = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      // Load all personal finance templates
      const templates = await templatesService.getSuggestedTemplates(userId, 'personal_finance', 100);
      const pfTemplates = templates.filter((t): t is PersonalFinanceTemplate => 
        t.type === 'personal_finance'
      );
      setAllTemplates(pfTemplates);
    } catch (error) {
      console.error('Failed to load templates:', error);
      Alert.alert('Error', 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  // Filter templates by user/default and type
  const filteredTemplates = useMemo(() => {
    let filtered = allTemplates.filter(t => {
      const isUserTemplate = t.userId === userId;
      const matchesTab = selectedTab === 'user' ? isUserTemplate : (t.isDefault || false);
      const matchesType = selectedType === 'all' || t.transactionType === selectedType;
      return matchesTab && matchesType;
    });
    
    // Sort by usage count and recency
    return filtered.sort((a, b) => {
      if (b.usageCount !== a.usageCount) {
        return (b.usageCount || 0) - (a.usageCount || 0);
      }
      return (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0);
    });
  }, [allTemplates, selectedTab, selectedType, userId]);

  const userTemplates = useMemo(() => 
    allTemplates.filter(t => t.userId === userId),
    [allTemplates, userId]
  );
  const defaultTemplates = useMemo(() => 
    allTemplates.filter(t => t.isDefault || false),
    [allTemplates]
  );

  const handleDeleteTemplate = (template: PersonalFinanceTemplate) => {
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

  const handleUseTemplate = (template: PersonalFinanceTemplate) => {
    // Navigate to PersonalFinance screen with template pre-filled
    navigation.navigate('PersonalFinance', {
      initialType: template.transactionType,
    });
    // Note: Template pre-filling would need to be handled in PersonalScreen
    // This can be enhanced later to pass template data
  };

  const renderTemplate = (template: PersonalFinanceTemplate, isDefault: boolean) => {
    const isExpense = template.transactionType === 'expense';
    const currencySymbol = template.currency === 'USD' ? '$' : '₹';
    
    return (
      <Animated.View key={template.id} entering={FadeInUp.duration(200)}>
        <BoldCard
          color={colors.surface}
          style={{
            marginBottom: 16,
            padding: 16,
            borderLeftWidth: 4,
            borderLeftColor: isExpense ? colors.error : colors.success,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: (isExpense ? colors.error : colors.success) + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}>
              <Text style={{ fontSize: 24 }}>
                {getCategoryIcon(template.category || 'other')}
              </Text>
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
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                  <AppIcon name={isExpense ? 'trending-down' : 'trending-up' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {isExpense ? 'Expense' : 'Income'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                  <AppIcon name={'pricetag' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {formatCategoryName(template.category || 'other')}
                  </Text>
                </View>
                {template.amount && template.amount > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <AppIcon name={'cash' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {currencySymbol}{template.amount.toFixed(2)}
                    </Text>
                  </View>
                )}
                {template.isRecurring && template.recurringPattern && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <AppIcon name={'repeat' as any} size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      Recurring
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
        title="Personal Finance Templates"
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

      {/* Type Filter */}
      <View style={{
        flexDirection: 'row',
        padding: 16,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        gap: 8,
      }}>
        {(['all', 'expense', 'income'] as const).map((type) => (
          <Pressable
            key={type}
            onPress={() => setSelectedType(type)}
            style={{
              flex: 1,
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 8,
              backgroundColor: selectedType === type ? colors.primary : colors.surfaceVariant,
              alignItems: 'center',
            }}
          >
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: selectedType === type ? 'white' : colors.textSecondary,
            }}>
              {type === 'all' ? 'All' : type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
          </Pressable>
        ))}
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
                  ? 'Save a transaction as a template to reuse it later'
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

