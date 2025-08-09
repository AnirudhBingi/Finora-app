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
import { settingsService, ProfileData } from '../services/SettingsService';
import { User } from '../types';
import * as ImagePicker from 'expo-image-picker';
import { storage } from '../services/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface ProfileEditModalProps {
  visible: boolean;
  onClose: () => void;
  user: User | null;
  onProfileUpdated: (updatedUser: User) => void;
}

const THEME_COLORS = {
  background: '#0A0A0B',
  surface: '#1A1A1D',
  primary: '#8B5CF6',
  primaryLight: '#A78BFA',
  secondary: '#06B6D4',
  accent: '#F59E0B',
  success: '#10B981',
  error: '#EF4444',
  white: '#FFFFFF',
  gray: '#6B7280',
  lightGray: '#9CA3AF',
};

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
      // Update profile data
      const profileSuccess = await settingsService.updateProfile(user.id, formData);
      
      if (profileSuccess) {
        // Update user preferences separately
        const updatedUser = { 
          ...user, 
          ...formData,
          preferences: {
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
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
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
      // First, check for permissions
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          'Permission Required', 
          'Please allow access to your photos to change your profile picture.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => ImagePicker.requestMediaLibraryPermissionsAsync() }
          ]
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        
        // Show loading state
        setLoading(true);
        
        try {
          // Convert image to blob
          const response = await fetch(imageUri);
          if (!response.ok) {
            throw new Error('Failed to fetch image');
          }
          
          const blob = await response.blob();
          
          // Create unique filename
          const filename = `profile-pictures/${user?.id}-${Date.now()}.jpg`;
          const storageRef = ref(storage, filename);
          
          // Upload to Firebase Storage with metadata
          const uploadResult = await uploadBytes(storageRef, blob, {
            contentType: 'image/jpeg',
            cacheControl: 'public, max-age=31536000',
          });
          
          // Get download URL
          const downloadURL = await getDownloadURL(uploadResult.ref);
          
          // Update form data
          setFormData(prev => ({ ...prev, profilePicture: downloadURL }));
          
          Alert.alert('Success', 'Profile picture updated successfully!');
          
        } catch (uploadError) {
          console.error('Firebase upload error:', uploadError);
          
          // Provide fallback option
          Alert.alert(
            'Upload Failed',
            'Failed to upload image to cloud storage. Would you like to use the image locally?',
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Use Locally', 
                onPress: () => {
                  // Store image URI locally (temporary solution)
                  setFormData(prev => ({ ...prev, profilePicture: imageUri }));
                  Alert.alert('Success', 'Image saved locally. Note: This image will not sync across devices.');
                }
              }
            ]
          );
        } finally {
          setLoading(false);
        }
      }
    } catch (error) {
      console.error('Error in handleChangePhoto:', error);
      
      // Provide user-friendly error message
      let errorMessage = 'Failed to upload image. Please try again.';
      
      if (error instanceof Error) {
        if (error.message.includes('permission')) {
          errorMessage = 'Permission denied. Please allow access to your photos.';
        } else if (error.message.includes('network')) {
          errorMessage = 'Network error. Please check your internet connection.';
        } else if (error.message.includes('storage')) {
          errorMessage = 'Storage error. Please try again later.';
        }
      }
      
      Alert.alert('Error', errorMessage);
      setLoading(false);
    }
  };

  const handleTakePhoto = async () => {
    try {
      // Check camera permissions
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          'Permission Required', 
          'Please allow access to your camera to take a profile picture.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => ImagePicker.requestCameraPermissionsAsync() }
          ]
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        setFormData(prev => ({ ...prev, profilePicture: imageUri }));
        Alert.alert('Success', 'Profile picture captured successfully!');
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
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
          onPress: () => {
            setFormData(prev => ({ ...prev, profilePicture: '' }));
          }
        }
      ]
    );
  };

  const renderProfilePicture = () => {
    if (formData.profilePicture) {
      return (
        <Image 
          source={{ uri: formData.profilePicture }}
          className="w-20 h-20 rounded-full"
          style={{ borderWidth: 3, borderColor: THEME_COLORS.primary }}
        />
      );
    } else {
      return (
        <View 
          className="w-20 h-20 rounded-full items-center justify-center"
          style={{ backgroundColor: THEME_COLORS.primary }}
        >
          <Text className="text-white text-2xl font-bold">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </Text>
        </View>
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={{ flex: 1, backgroundColor: THEME_COLORS.background }}>
          {/* Header */}
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingVertical: 15,
            borderBottomWidth: 1,
            borderBottomColor: THEME_COLORS.surface,
          }}>
            <Pressable
              onPress={handleCancel}
              style={{
                padding: 8,
                borderRadius: 8,
                backgroundColor: THEME_COLORS.surface,
              }}
            >
              <Ionicons name="close" size={24} color={THEME_COLORS.white} />
            </Pressable>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: THEME_COLORS.white,
            }}>Edit Profile</Text>
            <Pressable
              onPress={handleSave}
              disabled={loading}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: loading ? THEME_COLORS.surface : THEME_COLORS.primary,
                opacity: loading ? 0.5 : 1,
              }}
            >
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: loading ? THEME_COLORS.gray : THEME_COLORS.white,
              }}>
                {loading ? "Saving..." : "Save"}
              </Text>
            </Pressable>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
            {/* Profile Picture Section */}
            <View style={{ alignItems: 'center', marginBottom: 30 }}>
              {renderProfilePicture()}
              <View style={{ flexDirection: 'row', marginTop: 12, gap: 8 }}>
                <Pressable
                  onPress={handleChangePhoto}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 8,
                    backgroundColor: THEME_COLORS.surface,
                  }}
                >
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: THEME_COLORS.primary,
                  }}>
                    Gallery
                  </Text>
                </Pressable>
                
                <Pressable
                  onPress={handleTakePhoto}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 8,
                    backgroundColor: THEME_COLORS.surface,
                  }}
                >
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: THEME_COLORS.primary,
                  }}>
                    Camera
                  </Text>
                </Pressable>
                
                {formData.profilePicture && (
                  <Pressable
                    onPress={handleRemovePhoto}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: THEME_COLORS.error,
                    }}
                  >
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: THEME_COLORS.white,
                    }}>
                      Remove
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>

            {/* Basic Information */}
            <View style={{ marginBottom: 24 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: THEME_COLORS.white,
                marginBottom: 16,
              }}>
                Basic Information
              </Text>
              
              <View style={{ marginBottom: 16 }}>
                <Text style={{
                  fontSize: 14,
                  color: THEME_COLORS.gray,
                  marginBottom: 8,
                }}>
                  Name
                </Text>
                <TextInput
                  value={formData.name}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                  style={{
                    backgroundColor: THEME_COLORS.surface,
                    borderRadius: 8,
                    padding: 12,
                    color: THEME_COLORS.white,
                    borderWidth: errors.name ? 1 : 0,
                    borderColor: errors.name ? THEME_COLORS.error : 'transparent',
                  }}
                  placeholder="Enter your name"
                  placeholderTextColor={THEME_COLORS.gray}
                />
                {errors.name && (
                  <Text style={{
                    fontSize: 12,
                    color: THEME_COLORS.error,
                    marginTop: 4,
                  }}>
                    {errors.name}
                  </Text>
                )}
              </View>

              <View style={{ marginBottom: 16 }}>
                <Text style={{
                  fontSize: 14,
                  color: THEME_COLORS.gray,
                  marginBottom: 8,
                }}>
                  Email
                </Text>
                <TextInput
                  value={formData.email}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
                  style={{
                    backgroundColor: THEME_COLORS.surface,
                    borderRadius: 8,
                    padding: 12,
                    color: THEME_COLORS.white,
                    borderWidth: errors.email ? 1 : 0,
                    borderColor: errors.email ? THEME_COLORS.error : 'transparent',
                  }}
                  placeholder="Enter your email"
                  placeholderTextColor={THEME_COLORS.gray}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {errors.email && (
                  <Text style={{
                    fontSize: 12,
                    color: THEME_COLORS.error,
                    marginTop: 4,
                  }}>
                    {errors.email}
                  </Text>
                )}
              </View>

              <View style={{ marginBottom: 16 }}>
                <Text style={{
                  fontSize: 14,
                  color: THEME_COLORS.gray,
                  marginBottom: 8,
                }}>
                  Phone Number (Optional)
                </Text>
                <TextInput
                  value={formData.phoneNumber}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, phoneNumber: text }))}
                  style={{
                    backgroundColor: THEME_COLORS.surface,
                    borderRadius: 8,
                    padding: 12,
                    color: THEME_COLORS.white,
                    borderWidth: errors.phoneNumber ? 1 : 0,
                    borderColor: errors.phoneNumber ? THEME_COLORS.error : 'transparent',
                  }}
                  placeholder="Enter your phone number"
                  placeholderTextColor={THEME_COLORS.gray}
                  keyboardType="phone-pad"
                />
                {errors.phoneNumber && (
                  <Text style={{
                    fontSize: 12,
                    color: THEME_COLORS.error,
                    marginTop: 4,
                  }}>
                    {errors.phoneNumber}
                  </Text>
                )}
              </View>
            </View>

            {/* Preferences */}
            <View style={{ marginBottom: 24 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: THEME_COLORS.white,
                marginBottom: 16,
              }}>
                Preferences
              </Text>

              {/* Currency Selection */}
              <Pressable
                onPress={() => setShowCurrencyPicker(true)}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: THEME_COLORS.surface,
                  borderRadius: 8,
                  padding: 16,
                  marginBottom: 12,
                }}
              >
                <View>
                  <Text style={{
                    fontSize: 14,
                    color: THEME_COLORS.gray,
                    marginBottom: 4,
                  }}>
                    Currency
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    color: THEME_COLORS.white,
                  }}>
                    {CURRENCIES.find(c => c.code === selectedCurrency)?.name || 'US Dollar'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={THEME_COLORS.gray} />
              </Pressable>

              {/* Language Selection */}
              <Pressable
                onPress={() => setShowLanguagePicker(true)}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: THEME_COLORS.surface,
                  borderRadius: 8,
                  padding: 16,
                  marginBottom: 12,
                }}
              >
                <View>
                  <Text style={{
                    fontSize: 14,
                    color: THEME_COLORS.gray,
                    marginBottom: 4,
                  }}>
                    Language
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    color: THEME_COLORS.white,
                  }}>
                    {LANGUAGES.find(l => l.code === selectedLanguage)?.name || 'English'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={THEME_COLORS.gray} />
              </Pressable>

              {/* Notifications Toggle */}
              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: THEME_COLORS.surface,
                borderRadius: 8,
                padding: 16,
              }}>
                <View>
                  <Text style={{
                    fontSize: 14,
                    color: THEME_COLORS.gray,
                    marginBottom: 4,
                  }}>
                    Notifications
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    color: THEME_COLORS.white,
                  }}>
                    Receive app notifications
                  </Text>
                </View>
                <Pressable
                  onPress={() => setNotifications(!notifications)}
                  style={{
                    width: 50,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: notifications ? THEME_COLORS.primary : THEME_COLORS.surface,
                    justifyContent: 'center',
                    alignItems: notifications ? 'flex-end' : 'flex-start',
                    paddingHorizontal: 2,
                  }}
                >
                  <View style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: THEME_COLORS.white,
                  }} />
                </Pressable>
              </View>
            </View>
          </ScrollView>

          {/* Currency Picker Modal */}
          <Modal
            visible={showCurrencyPicker}
            transparent={true}
            animationType="slide"
          >
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.5)',
              justifyContent: 'flex-end',
            }}>
              <View style={{
                backgroundColor: THEME_COLORS.surface,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                maxHeight: 400,
              }}>
                <Text style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: THEME_COLORS.white,
                  marginBottom: 16,
                  textAlign: 'center',
                }}>
                  Select Currency
                </Text>
                <ScrollView>
                  {CURRENCIES.map((currency) => (
                    <Pressable
                      key={currency.code}
                      onPress={() => {
                        setSelectedCurrency(currency.code);
                        setShowCurrencyPicker(false);
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        borderBottomWidth: 1,
                        borderBottomColor: THEME_COLORS.background,
                      }}
                    >
                      <Text style={{
                        fontSize: 16,
                        color: THEME_COLORS.white,
                        flex: 1,
                      }}>
                        {currency.symbol} {currency.name}
                      </Text>
                      {selectedCurrency === currency.code && (
                        <Ionicons name="checkmark" size={20} color={THEME_COLORS.primary} />
                      )}
                    </Pressable>
                  ))}
                </ScrollView>
                <Pressable
                  onPress={() => setShowCurrencyPicker(false)}
                  style={{
                    marginTop: 16,
                    paddingVertical: 12,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: THEME_COLORS.primary,
                  }}>
                    Cancel
                  </Text>
                </Pressable>
              </View>
            </View>
          </Modal>

          {/* Language Picker Modal */}
          <Modal
            visible={showLanguagePicker}
            transparent={true}
            animationType="slide"
          >
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.5)',
              justifyContent: 'flex-end',
            }}>
              <View style={{
                backgroundColor: THEME_COLORS.surface,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                maxHeight: 400,
              }}>
                <Text style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: THEME_COLORS.white,
                  marginBottom: 16,
                  textAlign: 'center',
                }}>
                  Select Language
                </Text>
                <ScrollView>
                  {LANGUAGES.map((language) => (
                    <Pressable
                      key={language.code}
                      onPress={() => {
                        setSelectedLanguage(language.code);
                        setShowLanguagePicker(false);
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        borderBottomWidth: 1,
                        borderBottomColor: THEME_COLORS.background,
                      }}
                    >
                      <Text style={{
                        fontSize: 16,
                        color: THEME_COLORS.white,
                        flex: 1,
                      }}>
                        {language.name}
                      </Text>
                      {selectedLanguage === language.code && (
                        <Ionicons name="checkmark" size={20} color={THEME_COLORS.primary} />
                      )}
                    </Pressable>
                  ))}
                </ScrollView>
                <Pressable
                  onPress={() => setShowLanguagePicker(false)}
                  style={{
                    marginTop: 16,
                    paddingVertical: 12,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: THEME_COLORS.primary,
                  }}>
                    Cancel
                  </Text>
                </Pressable>
              </View>
            </View>
          </Modal>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
} 