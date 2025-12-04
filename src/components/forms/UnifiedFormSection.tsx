import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface UnifiedFormSectionProps {
  title: string;
  subtitle?: string;
  icon?: string;
  children: React.ReactNode;
  isRequired?: boolean;
  isLast?: boolean;
}

export const UnifiedFormSection: React.FC<UnifiedFormSectionProps> = ({
  title,
  subtitle,
  icon,
  children,
  isRequired = false,
  isLast = false,
}) => {
  const { colors } = useTheme();

  return (
    <View style={[
      styles.section,
      { 
        backgroundColor: colors.surface,
        borderColor: colors.border,
        marginBottom: isLast ? 0 : 12,
      }
    ]}>
      {/* Section Header */}
      <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
        <View style={styles.sectionTitleContainer}>
          {icon && (
            <View style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name={icon as any} size={16} color={colors.primary} />
            </View>
          )}
          <View style={styles.titleContainer}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {title}{isRequired ? <Text style={{ color: colors.error }}> *</Text> : null}
            </Text>
            {subtitle ? (
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* Section Content */}
      <View style={styles.sectionContent}>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sectionHeader: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  titleContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  sectionContent: {
    padding: 12,
  },
});

export default UnifiedFormSection;
