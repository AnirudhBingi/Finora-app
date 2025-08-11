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

  const LanguageItem = ({ language }: { language: typeof SUPPORTED_LANGUAGES[0] }) => (
    <Pressable
      onPress={() => setSelectedLanguage(language.code)}
      className="flex-row items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700"
      style={{ borderColor: colors.border }}
    >
      <View className="flex-row items-center">
        <View 
          className="w-12 h-12 rounded-full items-center justify-center mr-4"
          style={{ backgroundColor: colors.primary + '20' }}
        >
          <Text className="text-lg font-bold" style={{ color: colors.primary }}>
            {language.nativeName.charAt(0)}
          </Text>
        </View>
        <View>
          <Text className="font-medium text-lg" style={{ color: colors.textPrimary }}>
            {language.name}
          </Text>
          <Text className="text-sm" style={{ color: colors.textSecondary }}>
            {language.nativeName}
          </Text>
        </View>
      </View>
      
      {selectedLanguage === language.code && (
        <View 
          className="w-6 h-6 rounded-full items-center justify-center"
          style={{ backgroundColor: colors.primary }}
        >
          <Ionicons name="checkmark" size={16} color="white" />
        </View>
      )}
    </Pressable>
  );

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
        <View className="flex-row items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
          <Pressable 
            onPress={handleCancel} 
            className="mr-4 p-2 rounded-full"
            style={{ backgroundColor: colors.surface }}
          >
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
              Select Language
            </Text>
            <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
              Choose your preferred language for the app
            </Text>
          </View>
          <Pressable
            onPress={handleSave}
            disabled={loading || selectedLanguage === currentLanguage}
            className="px-6 py-2 rounded-xl"
            style={{ 
              backgroundColor: (loading || selectedLanguage === currentLanguage) ? colors.border : colors.primary 
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text className="text-white font-semibold">Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView 
          className="flex-1 px-6" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Language List */}
          <Animated.View entering={FadeInUp} className="mb-6">
            <View 
              className="p-6 rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              <View className="flex-row items-center mb-4">
                <View 
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.secondary + '20' }}
                >
                  <Ionicons name="language" size={20} color={colors.secondary} />
                </View>
                <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
                  Available Languages
                </Text>
              </View>
              
              {SUPPORTED_LANGUAGES.map((language) => (
                <LanguageItem key={language.code} language={language} />
              ))}
            </View>
          </Animated.View>

          {/* Current Selection Info */}
          {selectedLanguage !== currentLanguage && (
            <Animated.View entering={FadeInUp.delay(100)} className="mb-6">
              <View 
                className="p-4 rounded-xl"
                style={{ backgroundColor: colors.info + '10', borderWidth: 1, borderColor: colors.info + '30' }}
              >
                <View className="flex-row items-start">
                  <Ionicons name="information-circle" size={20} color={colors.info} style={{ marginRight: 8, marginTop: 2 }} />
                  <View className="flex-1">
                    <Text className="font-medium" style={{ color: colors.info }}>
                      Language Change
                    </Text>
                    <Text className="text-sm mt-1" style={{ color: colors.info }}>
                      You're changing from {SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage)?.name} to {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}. The app will restart to apply the new language.
                    </Text>
                  </View>
                </View>
              </View>
            </Animated.View>
          )}

          {/* Note */}
          <Animated.View entering={FadeInUp.delay(200)} className="mb-6">
            <View 
              className="p-4 rounded-xl"
              style={{ backgroundColor: colors.warning + '10', borderWidth: 1, borderColor: colors.warning + '30' }}
            >
              <View className="flex-row items-start">
                <Ionicons name="alert-circle" size={20} color={colors.warning} style={{ marginRight: 8, marginTop: 2 }} />
                <View className="flex-1">
                  <Text className="font-medium" style={{ color: colors.warning }}>
                    Note
                  </Text>
                  <Text className="text-sm mt-1" style={{ color: colors.warning }}>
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