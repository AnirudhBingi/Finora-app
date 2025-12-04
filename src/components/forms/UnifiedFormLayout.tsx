import React from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { FormSection, FormInput, SelectionGrid, ImageGrid, FormActions, DraftStatus } from './FormComponents';

const { width } = Dimensions.get('window');

interface UnifiedFormLayoutProps {
  // Header
  title: string;
  subtitle: string;
  icon: string;
  
  // Content
  children: React.ReactNode;
  
  // Draft status
  hasUnsavedChanges: boolean;
  
  // Actions
  onSave: () => void;
  onCancel: () => void;
  onClearDraft?: () => void;
  
  // Loading state
  isLoading?: boolean;
  
  // Save button text
  saveButtonText?: string;
  cancelButtonText?: string;
}

export const UnifiedFormLayout: React.FC<UnifiedFormLayoutProps> = ({
  title,
  subtitle,
  icon,
  children,
  hasUnsavedChanges,
  onSave,
  onCancel,
  onClearDraft,
  isLoading = false,
  saveButtonText = 'Create',
  cancelButtonText = 'Cancel',
}) => {
  const { colors } = useTheme();

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Form Content */}
        <View style={[styles.content, { backgroundColor: colors.background }]}>
          {children}
        </View>

        {/* Unified Actions */}
        <View style={[styles.actions, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
          <FormActions
            onSave={onSave}
            onCancel={onCancel}
            onClearDraft={onClearDraft}
            isLoading={isLoading}
            saveButtonText={saveButtonText}
            cancelButtonText={cancelButtonText}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  actions: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
});

export default UnifiedFormLayout;
