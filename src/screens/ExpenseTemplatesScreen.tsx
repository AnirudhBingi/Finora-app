/**
 * ExpenseTemplatesScreen
 * 
 * Manages expense templates - view, edit, delete user templates
 * Shows both user templates and default templates
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { templatesService, ExpenseTemplate } from '../services/facade/templatesService';
import { getCurrentUserId } from '../utils/authUtils';
import { getCategoryIcon } from '../utils/iconHelpers';
import AppIcon from '../components/AppIcon';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ExpenseTemplatesScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const userId = getCurrentUserId();

  const [userTemplates, setUserTemplates] = useState<ExpenseTemplate[]>([]);
  const [defaultTemplates, setDefaultTemplates] = useState<ExpenseTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState<'user' | 'default'>('user');

  useEffect(() => {
    loadTemplates();
  }, [userId]);

  const loadTemplates = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      // Load user templates
      const user = await templatesService.getUserTemplates(userId, 'expense');
      setUserTemplates(user);

      // Load default templates
      const defaults = await templatesService.getDefaultTemplates('expense');
      setDefaultTemplates(defaults);
    } catch (error) {
      console.error('Failed to load templates:', error);
      Alert.alert('Error', 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTemplate = (template: ExpenseTemplate) => {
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

  const handleUseTemplate = (template: ExpenseTemplate) => {
    // Navigate to BillchopCreate with template data
    navigation.navigate('BillchopCreate', {
      // Pre-fill with template data
      // Note: This would need to be handled in BillchopCreateScreen
    });
  };

  const renderTemplate = (template: ExpenseTemplate, isDefault: boolean) => (
    <BoldCard
      key={template.id}
      color={colors.surface}
      style={styles.templateCard}
    >
      <View style={styles.templateHeader}>
        <View style={[styles.iconContainer, { backgroundColor: colors.primary + '20' }]}>
          <AppIcon
            name={getCategoryIcon(template.category || 'other') as any}
            size={24}
            color={colors.primary}
          />
        </View>
        <View style={styles.templateInfo}>
          <Text style={[styles.templateName, { color: colors.textPrimary }]}>
            {template.name}
          </Text>
          {template.description && (
            <Text style={[styles.templateDescription, { color: colors.textSecondary }]}>
              {template.description}
            </Text>
          )}
          <View style={styles.templateMeta}>
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {template.participants?.length || 0} people • {template.splitMethod}
            </Text>
            {template.usageCount && template.usageCount > 0 && (
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                • Used {template.usageCount} times
              </Text>
            )}
          </View>
        </View>
      </View>

      <View style={styles.templateActions}>
        <Pressable
          onPress={() => handleUseTemplate(template)}
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="play" size={16} color="white" />
          <Text style={styles.actionButtonText}>Use</Text>
        </Pressable>
        {!isDefault && (
          <Pressable
            onPress={() => handleDeleteTemplate(template)}
            style={[styles.actionButton, { backgroundColor: colors.error }]}
          >
            <Ionicons name="trash" size={16} color="white" />
            <Text style={styles.actionButtonText}>Delete</Text>
          </Pressable>
        )}
      </View>
    </BoldCard>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <TopBar
        title="Expense Templates"
        onBack={() => navigation.goBack()}
        rightAction={
          <Pressable onPress={loadTemplates}>
            <Ionicons name="refresh" size={24} color={colors.textPrimary} />
          </Pressable>
        }
      />

      {/* Tabs */}
      <View style={styles.tabs}>
        <Pressable
          onPress={() => setSelectedTab('user')}
          style={[
            styles.tab,
            selectedTab === 'user' && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: selectedTab === 'user' ? colors.primary : colors.textSecondary },
            ]}
          >
            My Templates ({userTemplates.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSelectedTab('default')}
          style={[
            styles.tab,
            selectedTab === 'default' && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: selectedTab === 'default' ? colors.primary : colors.textSecondary },
            ]}
          >
            Default ({defaultTemplates.length})
          </Text>
        </Pressable>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading templates...
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {selectedTab === 'user' ? (
            userTemplates.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="document-text-outline" size={64} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
                  No templates yet
                </Text>
                <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                  Save an expense as a template to reuse it later
                </Text>
              </View>
            ) : (
              userTemplates.map((template) => renderTemplate(template, false))
            )
          ) : (
            defaultTemplates.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="document-text-outline" size={64} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
                  No default templates
                </Text>
              </View>
            ) : (
              defaultTemplates.map((template) => renderTemplate(template, true))
            )
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: 'white',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  templateCard: {
    marginBottom: 12,
    padding: 16,
  },
  templateHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  templateInfo: {
    flex: 1,
  },
  templateName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  templateDescription: {
    fontSize: 14,
    marginBottom: 8,
  },
  templateMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 12,
  },
  templateActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});

