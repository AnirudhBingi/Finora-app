import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { settingsService } from '../services/SettingsService';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface LanguageSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
  currentLanguage: string;
  onLanguageUpdated: (language: string) => void;
}

const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'zh', name: 'Chinese (Simplified)', nativeName: '中文 (简体)' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '中文 (繁體)' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi' },
];

export default function LanguageSelectionModal({
  visible,
  onClose,
  userId,
  currentLanguage,
  onLanguageUpdated,
}: LanguageSelectionModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  
  const [selectedLanguage, setSelectedLanguage] = useState(currentLanguage);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (selectedLanguage === currentLanguage) {
      onClose();
      return;
    }

    setLoading(true);
    try {
      const success = await settingsService.updateLanguage(userId, selectedLanguage);
      
      if (success) {
        onLanguageUpdated(selectedLanguage);
        Alert.alert('Success', 'Language updated successfully!');
        onClose();
      } else {
        Alert.alert('Error', 'Failed to update language. Please try again.');
      }
    } catch (error) {
      console.error('Error updating language:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (loading) return;
    setSelectedLanguage(currentLanguage);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.background,
        paddingTop: insets.top 
      }}>
        {/* Header */}
        <View style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          paddingHorizontal: 16, 
          paddingVertical: 12, 
          borderBottomWidth: 1, 
          borderBottomColor: colors.border 
        }}>
          <Pressable 
            onPress={handleCancel} 
            style={{ 
              marginRight: 16, 
              padding: 8, 
              borderRadius: 20,
              backgroundColor: colors.surface 
            }}
          >
            <Ionicons name="close" size={20} color={colors.textPrimary} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ 
              fontSize: 18, 
              fontWeight: '600', 
              color: colors.textPrimary 
            }}>
              Select Language
            </Text>
            <Text style={{ 
              fontSize: 14, 
              marginTop: 2, 
              color: colors.textSecondary 
            }}>
              Choose your preferred language for the app
            </Text>
          </View>
          <Pressable
            onPress={handleSave}
            disabled={loading || !selectedLanguage}
            style={{ 
              paddingHorizontal: 16, 
              paddingVertical: 8, 
              borderRadius: 12,
              backgroundColor: (loading || !selectedLanguage) ? colors.border : colors.primary 
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={{ color: 'white', fontWeight: '600' }}>Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView 
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Language List */}
          <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name="language" size={18} color="#8B5CF6" />
                </View>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '600', 
                  color: colors.textPrimary 
                }}>
                  Available Languages
                </Text>
              </View>
              
              {SUPPORTED_LANGUAGES.map((language, index) => (
                <Pressable
                  key={language.code}
                  onPress={() => setSelectedLanguage(language.code)}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                  })}
                >
                  <View style={[
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                    },
                    index < SUPPORTED_LANGUAGES.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }
                  ]}>
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Text style={{ 
                      fontSize: 16, 
                      fontWeight: 'bold', 
                      color: "#8B5CF6" 
                    }}>
                      {language.nativeName.charAt(0)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600', 
                      color: colors.textPrimary 
                    }}>
                      {language.name}
                    </Text>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textSecondary,
                      marginTop: 2
                    }}>
                      {language.nativeName}
                    </Text>
                  </View>
                  
                  {selectedLanguage === language.code && (
                    <View style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <Ionicons name="checkmark" size={14} color="white" />
                    </View>
                  )}
                  </View>
                </Pressable>
              ))}
            </View>
          </Animated.View>

          {/* Current Selection Info */}
          {selectedLanguage !== currentLanguage && (
            <Animated.View entering={FadeInUp.delay(100)} style={{ marginTop: 32 }}>
              <View style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.info + '30'
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Ionicons name="information-circle" size={18} color={colors.info} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontWeight: '600', 
                      color: colors.textPrimary,
                      fontSize: 14
                    }}>
                      Language Change
                    </Text>
                    <Text style={{ 
                      fontSize: 12, 
                      marginTop: 4, 
                      color: colors.textSecondary,
                      lineHeight: 16
                    }}>
                      You're changing from {SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage)?.name} to {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}. The app will restart to apply the new language.
                    </Text>
                  </View>
                </View>
              </View>
            </Animated.View>
          )}

          {/* Note */}
          <Animated.View entering={FadeInUp.delay(200)} style={{ marginTop: 32 }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: colors.warning + '30'
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name="alert-circle" size={18} color={colors.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ 
                    fontWeight: '600', 
                    color: colors.textPrimary,
                    fontSize: 14
                  }}>
                    Note
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    marginTop: 4, 
                    color: colors.textSecondary,
                    lineHeight: 16
                  }}>
                    Some content may still appear in English if translations are not yet available for your selected language.
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    </Modal>
  );
}