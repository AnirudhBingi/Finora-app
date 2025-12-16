import React from 'react';
import { View, Text, Modal, Pressable, ScrollView, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { BoldActionButton } from './UIComponents';

interface BoldModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  showCloseButton?: boolean;
  showHeader?: boolean;
  headerIcon?: keyof typeof Ionicons.glyphMap;
  headerGradient?: string[];
  maxHeight?: number | string;
  scrollable?: boolean;
  keyboardAvoidingView?: boolean;
}

export const BoldModal: React.FC<BoldModalProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  children,
  showCloseButton = true,
  showHeader = true,
  headerIcon,
  headerGradient = ['#60A5FA', '#A78BFA'] as [string, string],
  maxHeight = '90%',
  scrollable = true,
  keyboardAvoidingView = true,
}) => {
  const { colors } = useTheme();

  const ModalContent = () => {
    const heightStyle = typeof maxHeight === 'string' 
      ? { maxHeight: maxHeight as any }
      : { maxHeight };
    
    return (
      <View style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        width: '100%',
        maxWidth: 400,
        ...heightStyle,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
      }}>
      {/* Header */}
      {showHeader && (
        <LinearGradient
          colors={headerGradient as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingHorizontal: 20,
            paddingVertical: 16,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
              {headerIcon && (
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name={headerIcon} size={18} color="#FFFFFF" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: '#FFFFFF',
                  marginBottom: subtitle ? 2 : 0,
                }}>
                  {title}
                </Text>
                {subtitle && (
                  <Text style={{
                    fontSize: 14,
                    color: 'rgba(255,255,255,0.9)',
                  }}>
                    {subtitle}
                  </Text>
                )}
              </View>
            </View>
            {showCloseButton && (
              <Pressable
                onPress={onClose}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </Pressable>
            )}
          </View>
        </LinearGradient>
      )}

      {/* Content */}
      <View style={{ flex: 1 }}>
        {scrollable ? (
          <ScrollView 
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 20 }}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={{ padding: 20 }}>
            {children}
          </View>
        )}
      </View>
    </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* ✅ FIXED: Tappable backdrop to dismiss modal */}
      <Pressable 
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}
        onPress={onClose}
      >
        {/* ✅ FIXED: Prevent tap propagation to backdrop */}
        <Pressable 
          onPress={(e) => e.stopPropagation()}
          style={{ width: '100%', alignItems: 'center' }}
        >
          {keyboardAvoidingView ? (
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={{ width: '100%', alignItems: 'center' }}
            >
              <ModalContent />
            </KeyboardAvoidingView>
          ) : (
            <ModalContent />
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

interface BoldFormFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numberOfLines?: number;
  keyboardType?: 'default' | 'numeric' | 'email-address';
  required?: boolean;
  error?: string;
}

export const BoldFormField: React.FC<BoldFormFieldProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  numberOfLines = 1,
  keyboardType = 'default',
  required = false,
  error,
}) => {
  const { colors } = useTheme();

  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{
        fontSize: 16,
        fontWeight: '600',
        color: colors.textPrimary,
        marginBottom: 8,
      }}>
        {label}{required && <Text style={{ color: colors.error }}> *</Text>}
      </Text>
      <View style={{
        backgroundColor: colors.surfaceVariant,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: error ? colors.error : colors.border,
        padding: 16,
      }}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          style={{
            fontSize: 16,
            color: colors.textPrimary,
            textAlignVertical: multiline ? 'top' : 'center',
            minHeight: multiline ? 80 : 20,
          }}
        />
      </View>
      {error && (
        <Text style={{
          fontSize: 12,
          color: colors.error,
          marginTop: 4,
        }}>
          {error}
        </Text>
      )}
    </View>
  );
};

interface BoldActionButtonsProps {
  onCancel: () => void;
  onConfirm: () => void;
  cancelText?: string;
  confirmText?: string;
  confirmVariant?: 'primary' | 'success' | 'warning' | 'error';
  loading?: boolean;
  disabled?: boolean;
}

export const BoldActionButtons: React.FC<BoldActionButtonsProps> = ({
  onCancel,
  onConfirm,
  cancelText = 'Cancel',
  confirmText = 'Save',
  confirmVariant = 'primary',
  loading = false,
  disabled = false,
}) => {
  const { colors } = useTheme();

  const getConfirmButtonColor = () => {
    switch (confirmVariant) {
      case 'success': return colors.success;
      case 'warning': return colors.warning;
      case 'error': return colors.error;
      default: return colors.primary;
    }
  };

  return (
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
      <Pressable
        onPress={onCancel}
        disabled={loading}
        style={{
          flex: 1,
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 12,
          backgroundColor: colors.surfaceVariant,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.border,
          opacity: loading ? 0.6 : 1,
        }}
      >
        <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>
          {cancelText}
        </Text>
      </Pressable>
      <Pressable
        onPress={onConfirm}
        disabled={loading || disabled}
        style={{
          flex: 1,
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 12,
          backgroundColor: getConfirmButtonColor(),
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: getConfirmButtonColor(),
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 4,
          elevation: 3,
          opacity: (loading || disabled) ? 0.6 : 1,
        }}
      >
        <Text style={{ color: 'white', fontWeight: '600' }}>
          {confirmText}
        </Text>
      </Pressable>
    </View>
  );
};
