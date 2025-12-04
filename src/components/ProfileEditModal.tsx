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
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { settingsService, ProfileData } from '../services/SettingsService';
import { User } from '../types';
import * as ImagePicker from 'expo-image-picker';
import { 
  safePickImageFromLibrary, 
  safePickImageFromCamera,
  requestMediaLibraryPermissions,
  requestCameraPermissions,
  validateImageUri 
} from "../utils/imageUtils";
import { storage } from '../lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Animated, { FadeInUp } from 'react-native-reanimated';
import TopBar from './TopBar';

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
    // Enhanced fields
    phone: user?.phone || '',
    location: user?.location || '',
    useCase: user?.useCase || 'personal',
    profileImage: user?.profileImage || null,
  });
  const [selectedCurrency, setSelectedCurrency] = useState(user?.preferences?.currency || 'USD');
  const [selectedLanguage, setSelectedLanguage] = useState(user?.preferences?.language || 'en');
  const [notifications, setNotifications] = useState({
    email: user?.preferences?.notifications?.email ?? true,
    sms: user?.preferences?.notifications?.sms ?? true,
    push: user?.preferences?.notifications?.push ?? true,
  });
  const [privacySettings, setPrivacySettings] = useState({
    profileVisibility: user?.preferences?.privacySettings?.profileVisibility || 'friends',
    expenseVisibility: user?.preferences?.privacySettings?.expenseVisibility || 'friends',
    showInCommunity: user?.preferences?.privacySettings?.showInCommunity ?? true,
  });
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
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library.');
        return;
      }

      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (imageUri && validateImageUri(imageUri)) {
        await handleUploadPhoto(imageUri);
      } else {
        Alert.alert('Error', 'Failed to select image. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const hasPermission = await requestCameraPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Camera permission is required to take photos.');
        return;
      }

      const imageUri = await safePickImageFromCamera({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (imageUri && validateImageUri(imageUri)) {
        await handleUploadPhoto(imageUri);
      } else {
        Alert.alert('Error', 'Failed to take photo. Please try again.');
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
    <View style={styles.profilePictureContainer}>
      <View style={styles.profileImageWrapper}>
        <View style={[
          styles.profileImageContainer,
          { 
            backgroundColor: formData.profilePicture ? 'transparent' : colors.primary + '20',
            borderColor: colors.primary
          }
        ]}>
          {formData.profilePicture ? (
            <Image 
              source={{ uri: formData.profilePicture }} 
              style={styles.profileImage}
            />
          ) : (
            <Ionicons name="person" size={48} color={colors.primary} />
          )}
        </View>
        
        <Pressable
          onPress={handleRemovePhoto}
          style={[styles.removeButton, { backgroundColor: colors.error }]}
        >
          <Ionicons name="close" size={16} color="white" />
        </Pressable>
      </View>
      
      <View style={styles.photoButtonsContainer}>
        <Pressable
          onPress={handleChangePhoto}
          style={[styles.photoButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Ionicons name="images" size={16} color={colors.textPrimary} style={{ marginRight: 8 }} />
          <Text style={{ color: colors.textPrimary }}>Gallery</Text>
        </Pressable>
        
        <Pressable
          onPress={handleTakePhoto}
          style={[styles.photoButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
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
    <View style={styles.inputContainer}>
      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        keyboardType={keyboardType}
        style={[
          styles.textInput,
          { 
            backgroundColor: colors.input,
            borderColor: error ? colors.error : colors.border,
            color: colors.textPrimary
          }
        ]}
      />
      {error && (
        <Text style={[styles.errorText, { color: colors.error }]}>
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
      style={[styles.preferenceItem, { borderBottomColor: colors.border }]}
    >
      <View style={styles.preferenceLeft}>
        <View style={[styles.preferenceIcon, { backgroundColor: colors.primary + '20' }]}>
          <Ionicons name={icon} size={16} color={colors.primary} />
        </View>
        <View style={styles.preferenceContent}>
          <Text style={[styles.preferenceTitle, { color: colors.textPrimary }]}>
            {title}
          </Text>
          <Text style={[styles.preferenceDescription, { color: colors.textSecondary }]}>
            {description}
          </Text>
        </View>
      </View>
      
      <View style={styles.preferenceRight}>
        {value && (
          <Text style={[styles.preferenceValue, { color: colors.textSecondary }]}>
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
        <TopBar
          variant="modal"
          title="Edit Profile"
          subtitle="Update your personal information"
          showBack={false}
          showSettings={false}
          showProfile={false}
          showNotifications={false}
          leftIcon="close"
          onLeftPress={handleCancel}
          rightIcon="checkmark"
          onRightPress={!loading ? handleSave : undefined}
        />

        <ScrollView 
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Profile Picture */}
          <Animated.View entering={FadeInUp} style={styles.sectionContainer}>
            <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
              {renderProfilePicture()}
            </View>
          </Animated.View>

          {/* Basic Information */}
          <Animated.View entering={FadeInUp.delay(100)} style={styles.sectionContainer}>
            <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionIcon, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="person" size={20} color={colors.primary} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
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

              {/* Enhanced Phone Field */}
              {renderInputField(
                'Phone (Enhanced)',
                formData.phone,
                (text) => setFormData(prev => ({ ...prev, phone: text })),
                'Enter your phone number',
                undefined,
                'phone-pad'
              )}

              {/* Location Field */}
              {renderInputField(
                'Location/City',
                formData.location,
                (text) => setFormData(prev => ({ ...prev, location: text })),
                'Enter your city or location',
                undefined
              )}

              {/* Use Case Field */}
              <View style={styles.useCaseContainer}>
                <Text style={[styles.useCaseLabel, { color: colors.textSecondary }]}>
                  Primary Use Case
                </Text>
                <View style={styles.useCaseOptions}>
                  {['personal', 'roommate', 'group', 'business'].map((useCase) => (
                    <Pressable
                      key={useCase}
                      onPress={() => setFormData(prev => ({ ...prev, useCase }))}
                      style={[
                        styles.useCaseOption,
                        { 
                          backgroundColor: formData.useCase === useCase ? colors.primary + '20' : colors.surface,
                          borderColor: formData.useCase === useCase ? colors.primary : colors.border
                        }
                      ]}
                    >
                      <Text 
                        style={[
                          styles.useCaseText,
                          { 
                            color: formData.useCase === useCase ? colors.primary : colors.textSecondary 
                          }
                        ]}
                      >
                        {useCase}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Preferences */}
          <Animated.View entering={FadeInUp.delay(200)} style={styles.sectionContainer}>
            <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionIcon, { backgroundColor: colors.secondary + '20' }]}>
                  <Ionicons name="settings" size={20} color={colors.secondary} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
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
              
              <View style={styles.notificationToggleContainer}>
                <View style={styles.notificationToggleLeft}>
                  <View style={[styles.notificationIcon, { backgroundColor: colors.success + '20' }]}>
                    <Ionicons name="notifications" size={16} color={colors.success} />
                  </View>
                  <View style={styles.notificationContent}>
                    <Text style={[styles.notificationTitle, { color: colors.textPrimary }]}>
                      Notifications
                    </Text>
                    <Text style={[styles.notificationDescription, { color: colors.textSecondary }]}>
                      Receive app notifications
                    </Text>
                  </View>
                </View>
                
                <View style={[
                  styles.notificationToggle,
                  { backgroundColor: notifications ? colors.success : colors.border }
                ]}>
                  <View style={[
                    styles.notificationToggleThumb,
                    { 
                      backgroundColor: 'white',
                      transform: [{ translateX: notifications ? 14 : 0 }]
                    }
                  ]} />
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
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Pressable 
                onPress={() => setShowCurrencyPicker(false)} 
                style={[styles.modalCloseButton, { backgroundColor: colors.surface }]}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Select Currency
              </Text>
            </View>
            
            <ScrollView style={styles.modalScrollView}>
              {CURRENCIES.map((currency) => (
                <Pressable
                  key={currency.code}
                  onPress={() => {
                    setSelectedCurrency(currency.code);
                    setShowCurrencyPicker(false);
                  }}
                  style={[styles.currencyItem, { borderBottomColor: colors.border }]}
                >
                  <View style={styles.currencyItemLeft}>
                    <Text style={styles.currencySymbol}>{currency.symbol}</Text>
                    <View>
                      <Text style={[styles.currencyName, { color: colors.textPrimary }]}>
                        {currency.name}
                      </Text>
                      <Text style={[styles.currencyCode, { color: colors.textSecondary }]}>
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
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Pressable 
                onPress={() => setShowLanguagePicker(false)} 
                style={[styles.modalCloseButton, { backgroundColor: colors.surface }]}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Select Language
              </Text>
            </View>
            
            <ScrollView style={styles.modalScrollView}>
              {LANGUAGES.map((language) => (
                <Pressable
                  key={language.code}
                  onPress={() => {
                    setSelectedLanguage(language.code);
                    setShowLanguagePicker(false);
                  }}
                  style={[styles.languageItem, { borderBottomColor: colors.border }]}
                >
                  <Text style={[styles.languageName, { color: colors.textPrimary }]}>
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

const styles = StyleSheet.create({
  profilePictureContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  profileImageWrapper: {
    position: 'relative',
  },
  profileImageContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
  },
  profileImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  textInput: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
  },
  errorText: {
    fontSize: 14,
    marginTop: 4,
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  preferenceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  preferenceIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  preferenceContent: {
    flex: 1,
  },
  preferenceTitle: {
    fontWeight: '500',
    fontSize: 16,
  },
  preferenceDescription: {
    fontSize: 14,
    marginTop: 2,
  },
  preferenceRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  preferenceValue: {
    fontSize: 14,
    marginRight: 8,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 24,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionCard: {
    padding: 24,
    borderRadius: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  useCaseContainer: {
    marginBottom: 16,
  },
  useCaseLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  useCaseOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  useCaseOption: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  useCaseText: {
    textTransform: 'capitalize',
    fontWeight: '500',
  },
  notificationToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  notificationToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  notificationIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontWeight: '500',
    fontSize: 16,
  },
  notificationDescription: {
    fontSize: 14,
    marginTop: 2,
  },
  notificationToggle: {
    width: 48,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  notificationToggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalCloseButton: {
    marginRight: 16,
    padding: 8,
    borderRadius: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalScrollView: {
    flex: 1,
    paddingHorizontal: 24,
  },
  currencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  currencyItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: 24,
    marginRight: 12,
  },
  currencyName: {
    fontWeight: '500',
    fontSize: 16,
  },
  currencyCode: {
    fontSize: 14,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  languageName: {
    fontWeight: '500',
    fontSize: 16,
  },
}); 