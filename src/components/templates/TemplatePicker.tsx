/**
 * Template Picker Component
 * 
 * Displays templates for quick selection in creation flows.
 * Supports expense, chore, rideshare, and personal finance templates.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { templatesService, type Template } from '../../services/facade/templatesService';
import { getCurrentUserId } from '../../utils/authUtils';

interface TemplatePickerProps {
  type: Template['type'];
  visible: boolean;
  onClose: () => void;
  onSelect: (template: Template) => void;
  groupId?: string;
}

export default function TemplatePicker({
  type,
  visible,
  onClose,
  onSelect,
  groupId,
}: TemplatePickerProps) {
  const { colors, isDark } = useTheme();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const userId = getCurrentUserId();

  useEffect(() => {
    if (visible && userId) {
      loadTemplates();
    }
  }, [visible, userId, type, groupId]);

  const loadTemplates = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const userTemplates = await templatesService.getUserTemplates(userId, type);
      // Filter by groupId if provided
      const filtered = groupId
        ? userTemplates.filter((t) => (t as any).groupId === groupId || !(t as any).groupId)
        : userTemplates;
      setTemplates(filtered);
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (template: Template) => {
    try {
      // Increment usage count
      await templatesService.incrementUsage(template.id);
      onSelect(template);
      onClose();
    } catch (error) {
      console.error('Failed to apply template:', error);
      Alert.alert('Error', 'Failed to apply template');
    }
  };

  const getTemplateIcon = (template: Template): string => {
    switch (template.type) {
      case 'expense':
        return 'receipt';
      case 'chore':
        return 'checkbox';
      case 'rideshare':
        return 'car';
      case 'personal_finance':
        return 'wallet';
      default:
        return 'document-text';
    }
  };

  const getTemplatePreview = (template: Template): string => {
    switch (template.type) {
      case 'expense': {
        const expTemplate = template as any;
        return `$${expTemplate.amount || '0'} • ${expTemplate.participants?.length || 0} people`;
      }
      case 'chore': {
        const choreTemplate = template as any;
        return `${choreTemplate.points || 0} points • ${choreTemplate.category || 'general'}`;
      }
      case 'rideshare': {
        const rideTemplate = template as any;
        return `${rideTemplate.fromLocation || 'From'} → ${rideTemplate.toLocation || 'To'}`;
      }
      case 'personal_finance': {
        const financeTemplate = template as any;
        return `$${financeTemplate.amount || '0'} • ${financeTemplate.category || 'other'}`;
      }
      default:
        return template.description || '';
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContent,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                { color: colors.textPrimary },
              ]}
            >
              Select Template
            </Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </Pressable>
          </View>

          {/* Templates List */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={{ color: colors.textSecondary }}>Loading templates...</Text>
            </View>
          ) : templates.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No templates yet
              </Text>
              <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                Create a template from your next {type} to save time
              </Text>
            </View>
          ) : (
            <ScrollView style={styles.templatesList} showsVerticalScrollIndicator={false}>
              {templates.map((template) => (
                <Pressable
                  key={template.id}
                  onPress={() => handleSelect(template)}
                  style={[
                    styles.templateItem,
                    {
                      backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.templateIconContainer}>
                    <Ionicons
                      name={getTemplateIcon(template) as any}
                      size={24}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.templateContent}>
                    <Text
                      style={[styles.templateName, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {template.name}
                    </Text>
                    <Text
                      style={[styles.templatePreview, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {getTemplatePreview(template)}
                    </Text>
                    {template.description && (
                      <Text
                        style={[styles.templateDescription, { color: colors.textSecondary }]}
                        numberOfLines={2}
                      >
                        {template.description}
                      </Text>
                    )}
                  </View>
                  <View style={styles.templateMeta}>
                    {template.usageCount && template.usageCount > 0 && (
                      <View style={styles.usageBadge}>
                        <Ionicons name="stats-chart" size={12} color={colors.primary} />
                        <Text style={[styles.usageText, { color: colors.primary }]}>
                          {template.usageCount}
                        </Text>
                      </View>
                    )}
                    <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '80%',
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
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
  templatesList: {
    flex: 1,
    padding: 16,
  },
  templateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  templateIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  templateContent: {
    flex: 1,
  },
  templateName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  templatePreview: {
    fontSize: 14,
    marginBottom: 4,
  },
  templateDescription: {
    fontSize: 12,
  },
  templateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  usageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  usageText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

