// Template Quick Access Component
import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { BillchopTemplate } from '../services/billchopTemplateService';

interface TemplateQuickAccessProps {
  templates: BillchopTemplate[];
  onApply: (template: BillchopTemplate) => void;
  onManage?: () => void;
}

export default function TemplateQuickAccess({
  templates,
  onApply,
  onManage,
}: TemplateQuickAccessProps) {
  const { colors, isDark } = useTheme();

  if (templates.length === 0) {
    return null;
  }

  const getSplitMethodIcon = (method: string) => {
    switch (method) {
      case 'equal':
        return 'pie-chart';
      case 'percentage':
        return 'stats-chart';
      case 'custom':
        return 'calculator';
      case 'item-based':
        return 'list';
      default:
        return 'document-text';
    }
  };

  const getFrequencyIcon = (frequency: string) => {
    return frequency === 'recurring' ? 'repeat' : 'time';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="flash" size={20} color={colors.primary} />
          <Text
            style={[
              styles.title,
              { color: isDark ? '#FFFFFF' : '#111827' },
            ]}
          >
            Quick Templates
          </Text>
        </View>
        {onManage && (
          <Pressable onPress={onManage} style={styles.manageButton}>
            <Text style={[styles.manageText, { color: colors.primary }]}>
              Manage
            </Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {templates.map((template) => (
          <Pressable
            key={template.id}
            onPress={() => onApply(template)}
            style={[
              styles.templateCard,
              {
                backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
                borderColor: isDark ? '#374151' : '#D1D5DB',
              },
            ]}
          >
            {/* Template Header */}
            <View style={styles.templateHeader}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: `${colors.primary}20` },
                ]}
              >
                <Ionicons
                  name={getSplitMethodIcon(template.splitMethod)}
                  size={20}
                  color={colors.primary}
                />
              </View>
              {template.frequency === 'recurring' && (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: colors.success },
                  ]}
                >
                  <Ionicons name="repeat" size={12} color="white" />
                </View>
              )}
            </View>

            {/* Template Name */}
            <Text
              style={[
                styles.templateName,
                { color: isDark ? '#FFFFFF' : '#111827' },
              ]}
              numberOfLines={2}
            >
              {template.name}
            </Text>

            {/* Template Info */}
            <View style={styles.templateInfo}>
              <View style={styles.infoRow}>
                <Ionicons
                  name="people"
                  size={14}
                  color={isDark ? '#9CA3AF' : '#6B7280'}
                />
                <Text
                  style={[
                    styles.infoText,
                    { color: isDark ? '#9CA3AF' : '#6B7280' },
                  ]}
                >
                  {template.participants.length} people
                </Text>
              </View>
              {template.usageCount > 0 && (
                <View style={styles.infoRow}>
                  <Ionicons
                    name="bar-chart"
                    size={14}
                    color={isDark ? '#9CA3AF' : '#6B7280'}
                  />
                  <Text
                    style={[
                      styles.infoText,
                      { color: isDark ? '#9CA3AF' : '#6B7280' },
                    ]}
                  >
                    Used {template.usageCount}x
                  </Text>
                </View>
              )}
            </View>

            {/* Apply Indicator */}
            <View
              style={[
                styles.applyIndicator,
                { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons name="arrow-forward" size={16} color="white" />
            </View>
          </Pressable>
        ))}

        {/* Create New Template Card */}
        {onManage && (
          <Pressable
            onPress={onManage}
            style={[
              styles.templateCard,
              styles.newTemplateCard,
              {
                backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
                borderColor: colors.primary,
                borderStyle: 'dashed',
              },
            ]}
          >
            <View style={styles.newTemplateContent}>
              <View
                style={[
                  styles.newTemplateIcon,
                  { backgroundColor: `${colors.primary}20` },
                ]}
              >
                <Ionicons name="add" size={32} color={colors.primary} />
              </View>
              <Text
                style={[
                  styles.newTemplateText,
                  { color: colors.primary },
                ]}
              >
                Create
              </Text>
              <Text
                style={[
                  styles.newTemplateSubtext,
                  { color: isDark ? '#9CA3AF' : '#6B7280' },
                ]}
              >
                New Template
              </Text>
            </View>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  manageButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  manageText: {
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 4,
    gap: 12,
  },
  templateCard: {
    width: 160,
    borderRadius: 16,
    borderWidth: 2,
    padding: 12,
    position: 'relative',
  },
  templateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateName: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
    minHeight: 40,
  },
  templateInfo: {
    gap: 6,
    marginBottom: 32,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 12,
  },
  applyIndicator: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newTemplateCard: {
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newTemplateContent: {
    alignItems: 'center',
    gap: 8,
  },
  newTemplateIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  newTemplateText: {
    fontSize: 15,
    fontWeight: '700',
  },
  newTemplateSubtext: {
    fontSize: 12,
  },
});

