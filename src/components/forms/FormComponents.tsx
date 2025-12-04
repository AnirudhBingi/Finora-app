import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme, getSafeColor, getSafeColorWithAlpha } from '../../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

export const FormSection: React.FC<{ title: string; children: React.ReactNode; subtitle?: string; }> = ({ title, children, subtitle }) => {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.section, { backgroundColor: colors.surfaceVariant }]}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{title}</Text>
      {subtitle && (
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      )}
      {children}
    </View>
  );
};

export const FormInput: React.FC<{
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric';
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  characterCount?: { current: number; max: number }; // Accept character count object
  required?: boolean;
  error?: string;
}> = ({ label, value, onChangeText, placeholder, keyboardType, multiline, numberOfLines, maxLength, characterCount, required, error }) => {
  const { colors } = useTheme();
  
  return (
    <View style={styles.inputContainer}>
      <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>
        {label}{required && <Text style={{ color: colors.error }}> *</Text>}
      </Text>
      <TextInput
        style={[
          styles.input,
          { 
            backgroundColor: colors.input,
            color: colors.textPrimary,
            borderColor: error ? colors.error : colors.border,
            height: multiline ? 100 : 50,
          }
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={numberOfLines}
        maxLength={maxLength}
      />
      {characterCount && (
        <Text style={[styles.characterCount, { color: colors.textSecondary }]}>
          {characterCount.current}/{characterCount.max}
        </Text>
      )}
      {error && (
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      )}
    </View>
  );
};

export const SelectionGrid: React.FC<{
  title?: string;
  options: { id: string; label: string; icon?: string; color?: string }[];
  selectedValue: string;
  onSelect: (value: string) => void;
  columns?: number;
  multiSelect?: boolean;
}> = ({ title, options, selectedValue, onSelect, columns: _columns = 2, multiSelect: _multiSelect = false }) => {
  const { colors } = useTheme();
  
  return (
    <View style={styles.selectionContainer}>
      {title && (
        <Text style={[styles.selectionTitle, { color: colors.textPrimary }]}>{title}</Text>
      )}
      <View style={styles.grid}>
        {options.map((option, index) => (
          <Animated.View
            key={option.id}
            entering={FadeInUp.delay(index * 100)}
            style={{ flex: 1, marginRight: index % _columns === _columns - 1 ? 0 : 8, marginBottom: 8 }}
          >
            <TouchableOpacity
              style={styles.option}
              onPress={() => onSelect(option.id)}
              activeOpacity={0.8}
            >
              {selectedValue === option.id ? (
                <LinearGradient
                  colors={[option.color || colors.primary, option.color || colors.primary]}
                  style={styles.optionGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  {/* Icon */}
                  {option.icon && (
                    <View style={styles.iconContainerSelected}>
                      <Ionicons 
                        name={option.icon as keyof typeof Ionicons.glyphMap} 
                        size={20} 
                        color="white"
                      />
                    </View>
                  )}

                  {/* Content */}
                  <View style={styles.content}>
                    <Text style={styles.labelSelected}>
                      {option.label}
                    </Text>
                  </View>

                  {/* Selection indicator */}
                  <View style={styles.checkmark}>
                    <Ionicons name="checkmark-circle" size={18} color="white" />
                  </View>
                </LinearGradient>
              ) : (
                <View style={[
                  styles.optionUnselected,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  }
                ]}>
                  {/* Icon */}
                  {option.icon && (
                    <View style={[
                      styles.iconContainerUnselected,
                      { backgroundColor: (option.color || colors.primary) + '20' }
                    ]}>
                      <Ionicons 
                        name={option.icon as keyof typeof Ionicons.glyphMap} 
                        size={20} 
                        color={option.color || colors.primary}
                      />
                    </View>
                  )}

                  {/* Content */}
                  <View style={styles.content}>
                    <Text style={[
                      styles.labelUnselected,
                      { color: colors.textPrimary }
                    ]}>
                      {option.label}
                    </Text>
                  </View>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>
    </View>
  );
};

export const ImageGrid: React.FC<{
  images: string[];
  onAddImages?: () => Promise<void>;
  onRemoveImage?: (index: number) => void;
  maxImages?: number;
  addButtonText?: string;
}> = ({ images, onAddImages, onRemoveImage, maxImages = 5, addButtonText = "Add Images" }) => {
  const { colors } = useTheme();
  
  return (
    <View style={styles.imageContainer}>
      {images.length < maxImages && onAddImages && (
        <TouchableOpacity
          style={[styles.addImageButton, { 
            backgroundColor: colors.surfaceVariant,
            borderColor: colors.border
          }]}
          onPress={() => onAddImages()}
        >
          <Ionicons name="camera" size={24} color={colors.textSecondary} />
          <Text style={[styles.addImageText, { color: colors.textSecondary }]}>
            {addButtonText}
          </Text>
        </TouchableOpacity>
      )}
      
      {images.length > 0 && (
        <View style={styles.imageGrid}>
          {images.map((image, _index) => (
            <View key={_index} style={styles.imageItem}>
              <Image source={{ uri: image }} style={styles.image} />
              {onRemoveImage && (
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => onRemoveImage(_index)}
                >
                  <Ionicons name="close-circle" size={24} color="white" />
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

export const FormActions: React.FC<{
  onCancel?: () => void;
  onSubmit?: () => void;
  onSave?: () => void;
  loading?: boolean;
  isLoading?: boolean;
  submitText?: string;
  saveButtonText?: string;
  cancelText?: string;
  cancelButtonText?: string;
  onClear?: () => void;
  onClearDraft?: () => void;
  isSubmitting?: boolean;
  submitDisabled?: boolean;
  clearText?: string;
}> = ({ 
  onCancel, 
  onSubmit, 
  onSave,
  loading, 
  isLoading,
  submitText, 
  saveButtonText,
  cancelText, 
  cancelButtonText,
  onClear, 
  onClearDraft,
  isSubmitting, 
  submitDisabled, 
  clearText 
}) => {
  const { colors } = useTheme();
  const isDisabled = loading || isLoading || isSubmitting || submitDisabled;
  const handleSubmit = onSubmit || onSave;
  const buttonText = submitText || saveButtonText || 'Submit';
  
  return (
    <View style={styles.actions}>
      <View style={styles.actionButtons}>
        {(onCancel || onClear) && (
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, { 
              backgroundColor: colors.surfaceVariant,
              borderColor: colors.border
            }]}
            onPress={onCancel || onClear}
            disabled={isDisabled}
          >
            <Text style={[styles.buttonText, { color: colors.textSecondary }]}>
              {cancelText || cancelButtonText || clearText || 'Cancel'}
            </Text>
          </TouchableOpacity>
        )}
        
        {handleSubmit && (
          <TouchableOpacity
            style={[
              styles.button, 
              styles.primaryButton, 
              { 
                backgroundColor: colors.primary,
                opacity: isDisabled ? 0.6 : 1
              }
            ]}
            onPress={handleSubmit}
            disabled={isDisabled}
          >
            <Text style={[styles.buttonText, { color: 'white' }]}>
              {isDisabled ? 'Processing...' : buttonText}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Clear draft feature removed - automatic draft management implemented */}
    </View>
  );
};

export const DraftStatus: React.FC<{ hasUnsavedChanges: boolean }> = ({ hasUnsavedChanges }) => {
  const { colors } = useTheme();
  
  if (!hasUnsavedChanges) return null;
  
  return (
    <View style={[styles.draftStatus, { backgroundColor: getSafeColorWithAlpha(colors.warning, '20') }]}>
      <Ionicons name="save" size={16} color={colors.warning} />
      <Text style={[styles.draftText, { color: colors.warning }]}>
        Draft saved automatically
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 15,
    opacity: 0.8,
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    borderWidth: 1,
  },
  characterCount: {
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
  },
  selectionContainer: {
    marginBottom: 20,
  },
  selectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  option: {
    borderRadius: 16,
    overflow: 'hidden',
    minHeight: 80,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  // Selected state styles
  optionGradient: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  iconContainerSelected: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  labelSelected: {
    fontSize: 14,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
    marginBottom: 2,
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  // Unselected state styles
  optionUnselected: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  iconContainerUnselected: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  labelUnselected: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 2,
  },
  content: {
    alignItems: 'center',
    flex: 1,
  },
  imageContainer: {
    marginBottom: 20,
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 15,
  },
  addImageText: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '500',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  imageItem: {
    width: '45%',
    aspectRatio: 1.3,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  removeImageButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 15,
    padding: 5,
  },
  actions: {
    marginTop: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  button: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: '#007bff',
  },
  secondaryButton: {
    backgroundColor: '#6c757d',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  draftStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 10,
    marginBottom: 20,
    alignSelf: 'center',
  },
  draftText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  clearDraftButton: {
    marginLeft: 15,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  clearDraftText: {
    fontSize: 12,
    fontWeight: '500',
  },
  clearButton: {
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
