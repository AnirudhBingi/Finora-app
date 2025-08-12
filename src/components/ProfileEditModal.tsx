import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { settingsService, ProfileData } from '../services/SettingsService';
import { User } from '../types';
import * as ImagePicker from 'expo-image-picker';
import { storage } from '../services/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface ProfileEditModalProps {
  visible: boolean;
  onClose: () => void;
  user: User | null;
  onProfileUpdated: (updatedUser: User) => void;
}

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' }
];

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'it', name: 'Italiano' },
  { code: 'pt', name: 'Português' },
  { code: 'ru', name: 'Русский' },
  { code: 'zh', name: '中文' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' }
];

export default function ProfileEditModal({
  visible,
  onClose,
  user,
  onProfileUpdated,
}: ProfileEditModalProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  
  const [formData, setFormData] = useState<ProfileData>({
    name: user?.name || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    profilePicture: user?.profilePicture || '',
  });
  const [selectedCurrency, setSelectedCurrency] = useState(user?.preferences?.currency || 'USD');
  const [selectedLanguage, setSelectedLanguage] = useState(user?.preferences?.language || 'en');
  const [notifications, setNotifications] = useState(user?.preferences?.notifications ?? true);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<ProfileData>>({});
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Partial<ProfileData> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (formData.phoneNumber && !/^\+?[\d\s\-\(\)]+$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Please enter a valid phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm() || !user) return;

    setLoading(true);
    try {
      const success = await settingsService.updateProfile(user.id, {
        name: formData.name,
        email: formData.email,
        ...(formData.phoneNumber && { phoneNumber: formData.phoneNumber }),
        ...(formData.profilePicture && { profilePicture: formData.profilePicture })
      });
      if (success) {
        const updatedUser = { 
          ...user, 
          ...formData,
          preferences: {
            ...user.preferences,
            currency: selectedCurrency,
            language: selectedLanguage,
            notifications
          }
        };
        onProfileUpdated(updatedUser);
        Alert.alert('Success', 'Profile updated successfully!');
        onClose();
      } else {
        Alert.alert('Error', 'Failed to update profile. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (loading) return;
    
    // Reset form data to original values
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      phoneNumber: user?.phoneNumber || '',
      profilePicture: user?.profilePicture || '',
    });
    setSelectedCurrency(user?.preferences?.currency || 'USD');
    setSelectedLanguage(user?.preferences?.language || 'en');
    setNotifications(user?.preferences?.notifications ?? true);
    setErrors({});
    onClose();
  };

  const handleChangePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        await handleUploadPhoto(imageUri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is required to take photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        await handleUploadPhoto(imageUri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const handleUploadPhoto = async (imageUri: string) => {
    try {
      setLoading(true);
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      const fileName = `profile-pictures/${user?.id || 'user'}-${Date.now()}.jpg`;
      const storageRef = ref(storage, fileName);
      
      await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(storageRef);
      
      setFormData(prev => ({ ...prev, profilePicture: downloadURL }));
      Alert.alert('Success', 'Profile picture updated successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to upload photo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemovePhoto = () => {
    Alert.alert(
      'Remove Photo',
      'Are you sure you want to remove your profile picture?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => setFormData(prev => ({ ...prev, profilePicture: '' }))
        }
      ]
    );
  };

  const renderProfilePicture = () => (
    <View className="items-center mb-6">
      <View className="relative">
        <View 
          className="w-24 h-24 rounded-full items-center justify-center mb-4"
          style={{ 
            backgroundColor: formData.profilePicture ? 'transparent' : colors.primary + '20',
            borderWidth: 2,
            borderColor: colors.primary
          }}
        >
          {formData.profilePicture ? (
            <Image 
              source={{ uri: formData.profilePicture }} 
              className="w-24 h-24 rounded-full"
            />
          ) : (
            <Ionicons name="person" size={48} color={colors.primary} />
          )}
        </View>
        
        <Pressable
          onPress={handleRemovePhoto}
          className="absolute -top-2 -right-2 w-8 h-8 rounded-full items-center justify-center"
          style={{ backgroundColor: colors.error }}
        >
          <Ionicons name="close" size={16} color="white" />
        </Pressable>
      </View>
      
      <View className="flex-row gap-3">
        <Pressable
          onPress={handleChangePhoto}
          className="flex-row items-center py-2 px-4 rounded-xl"
          style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
        >
          <Ionicons name="images" size={16} color={colors.textPrimary} style={{ marginRight: 8 }} />
          <Text style={{ color: colors.textPrimary }}>Gallery</Text>
        </Pressable>
        
        <Pressable
          onPress={handleTakePhoto}
          className="flex-row items-center py-2 px-4 rounded-xl"
          style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
        >
          <Ionicons name="camera" size={16} color={colors.textPrimary} style={{ marginRight: 8 }} />
          <Text style={{ color: colors.textPrimary }}>Camera</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderInputField = (
    label: string,
    value: string,
    onChangeText: (text: string) => void,
    placeholder: string,
    error?: string,
    keyboardType: 'default' | 'email-address' | 'phone-pad' = 'default'
  ) => (
    <View className="mb-4">
      <Text className="text-sm font-medium mb-2" style={{ color: colors.textSecondary }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        keyboardType={keyboardType}
        className="py-3 px-4 rounded-xl"
        style={{ 
          backgroundColor: colors.input,
          borderWidth: 1,
          borderColor: error ? colors.error : colors.border,
          color: colors.textPrimary
        }}
      />
      {error && (
        <Text className="text-sm mt-1" style={{ color: colors.error }}>
          {error}
        </Text>
      )}
    </View>
  );

  const renderPreferenceItem = (
    title: string,
    description: string,
    icon: keyof typeof Ionicons.glyphMap,
    onPress: () => void,
    value?: string
  ) => (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700"
      style={{ borderColor: colors.border }}
    >
      <View className="flex-row items-center flex-1">
        <View 
          className="w-8 h-8 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: colors.primary + '20' }}
        >
          <Ionicons name={icon} size={16} color={colors.primary} />
        </View>
        <View className="flex-1">
          <Text className="font-medium" style={{ color: colors.textPrimary }}>
            {title}
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            {description}
          </Text>
        </View>
      </View>
      
      <View className="flex-row items-center">
        {value && (
          <Text className="text-sm mr-2" style={{ color: colors.textSecondary }}>
            {value}
          </Text>
        )}
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </View>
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
              Edit Profile
            </Text>
            <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
              Update your personal information
            </Text>
          </View>
          <Pressable
            onPress={handleSave}
            disabled={loading}
            className="px-6 py-2 rounded-xl"
            style={{ backgroundColor: colors.primary }}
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
          {/* Profile Picture */}
          <Animated.View entering={FadeInUp} className="mb-6">
            <View 
              className="p-6 rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              {renderProfilePicture()}
            </View>
          </Animated.View>

          {/* Basic Information */}
          <Animated.View entering={FadeInUp.delay(100)} className="mb-6">
            <View 
              className="p-6 rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              <View className="flex-row items-center mb-4">
                <View 
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.primary + '20' }}
                >
                  <Ionicons name="person" size={20} color={colors.primary} />
                </View>
                <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
                  Basic Information
                </Text>
              </View>
              
              {renderInputField(
                'Name',
                formData.name,
                (text) => setFormData(prev => ({ ...prev, name: text })),
                'Enter your name',
                errors.name
              )}
              
              {renderInputField(
                'Email',
                formData.email,
                (text) => setFormData(prev => ({ ...prev, email: text })),
                'Enter your email',
                errors.email,
                'email-address'
              )}
              
              {renderInputField(
                'Phone Number (Optional)',
                formData.phoneNumber,
                (text) => setFormData(prev => ({ ...prev, phoneNumber: text })),
                'Enter your phone number',
                errors.phoneNumber,
                'phone-pad'
              )}
            </View>
          </Animated.View>

          {/* Preferences */}
          <Animated.View entering={FadeInUp.delay(200)} className="mb-6">
            <View 
              className="p-6 rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              <View className="flex-row items-center mb-4">
                <View 
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.secondary + '20' }}
                >
                  <Ionicons name="settings" size={20} color={colors.secondary} />
                </View>
                <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
                  Preferences
                </Text>
              </View>
              
              {renderPreferenceItem(
                'Currency',
                'Select your preferred currency',
                'wallet',
                () => setShowCurrencyPicker(true),
                CURRENCIES.find(c => c.code === selectedCurrency)?.name
              )}
              
              {renderPreferenceItem(
                'Language',
                'Choose your language',
                'language',
                () => setShowLanguagePicker(true),
                LANGUAGES.find(l => l.code === selectedLanguage)?.name
              )}
              
              <View className="flex-row items-center justify-between py-3">
                <View className="flex-row items-center flex-1">
                  <View 
                    className="w-8 h-8 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: colors.success + '20' }}
                  >
                    <Ionicons name="notifications" size={16} color={colors.success} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-medium" style={{ color: colors.textPrimary }}>
                      Notifications
                    </Text>
                    <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                      Receive app notifications
                    </Text>
                  </View>
                </View>
                
                <View 
                  className="w-12 h-6 rounded-full items-center justify-center"
                  style={{ 
                    backgroundColor: notifications ? colors.success : colors.border,
                    paddingHorizontal: 2
                  }}
                >
                  <View 
                    className="w-5 h-5 rounded-full"
                    style={{ 
                      backgroundColor: 'white',
                      transform: [{ translateX: notifications ? 14 : 0 }]
                    }}
                  />
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Currency Picker Modal */}
        <Modal
          visible={showCurrencyPicker}
          animationType="slide"
          presentationStyle="formSheet"
        >
          <View style={{ 
            flex: 1, 
            backgroundColor: colors.background,
            paddingTop: insets.top 
          }}>
            <View className="flex-row items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
              <Pressable 
                onPress={() => setShowCurrencyPicker(false)} 
                className="mr-4 p-2 rounded-full"
                style={{ backgroundColor: colors.surface }}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
              <Text className="text-xl font-bold" style={{ color: colors.textPrimary }}>
                Select Currency
              </Text>
            </View>
            
            <ScrollView className="flex-1 px-6">
              {CURRENCIES.map((currency) => (
                <Pressable
                  key={currency.code}
                  onPress={() => {
                    setSelectedCurrency(currency.code);
                    setShowCurrencyPicker(false);
                  }}
                  className="flex-row items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700"
                  style={{ borderColor: colors.border }}
                >
                  <View className="flex-row items-center">
                    <Text className="text-2xl mr-3">{currency.symbol}</Text>
                    <View>
                      <Text className="font-medium" style={{ color: colors.textPrimary }}>
                        {currency.name}
                      </Text>
                      <Text className="text-sm" style={{ color: colors.textSecondary }}>
                        {currency.code}
                      </Text>
                    </View>
                  </View>
                  
                  {selectedCurrency === currency.code && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Modal>

        {/* Language Picker Modal */}
        <Modal
          visible={showLanguagePicker}
          animationType="slide"
          presentationStyle="formSheet"
        >
          <View style={{ 
            flex: 1, 
            backgroundColor: colors.background,
            paddingTop: insets.top 
          }}>
            <View className="flex-row items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
              <Pressable 
                onPress={() => setShowLanguagePicker(false)} 
                className="mr-4 p-2 rounded-full"
                style={{ backgroundColor: colors.surface }}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
              <Text className="text-xl font-bold" style={{ color: colors.textPrimary }}>
                Select Language
              </Text>
            </View>
            
            <ScrollView className="flex-1 px-6">
              {LANGUAGES.map((language) => (
                <Pressable
                  key={language.code}
                  onPress={() => {
                    setSelectedLanguage(language.code);
                    setShowLanguagePicker(false);
                  }}
                  className="flex-row items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700"
                  style={{ borderColor: colors.border }}
                >
                  <Text className="font-medium" style={{ color: colors.textPrimary }}>
                    {language.name}
                  </Text>
                  
                  {selectedLanguage === language.code && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Modal>
      </View>
    </Modal>
  );
} 