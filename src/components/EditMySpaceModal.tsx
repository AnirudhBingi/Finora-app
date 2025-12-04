import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
  StyleSheet,
  Switch
} from 'react-native';
import AppIcon from './AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { settingsService, ProfileData } from '../utils/settings';
import { User } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useAuthStore } from '../state/useAuthStore';
import * as ImagePicker from 'expo-image-picker';
import { 
  safePickImageFromLibrary, 
  safePickImageFromCamera,
  requestMediaLibraryPermissions,
  requestCameraPermissions,
  validateImageUri 
} from "../utils/imageUtils";
import { getStorage } from '../lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Animated, { FadeInUp } from 'react-native-reanimated';
import TopBar from './TopBar';
import { requireCurrentUserId } from '../utils/authUtils';

const storage = getStorage();
interface EditMySpaceModalProps {
  visible: boolean;
  onClose: () => void;
  user: User | null;
  onProfileUpdated: (updatedUser: User) => void;
}

export default function EditMySpaceModal({
  visible,
  onClose,
  user,
  onProfileUpdated,
}: EditMySpaceModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser: storeUser, updateCurrentUser, updateUser } = useProfileStore();
  
  // Profile data that shows on UserProfileScreen
  const [formData, setFormData] = useState({
    name: user?.name || '',
    bio: user?.preferences?.bio || '',
    location: user?.location || '',
    phone: user?.phone || user?.phoneNumber || '',
    profilePicture: user?.profileImage || user?.profilePicture || '',
    useCase: user?.useCase || 'personal' as 'personal' | 'roommate' | 'group' | 'business',
  });

  // Display preferences (what to show/hide on profile)
  const [displayPreferences, setDisplayPreferences] = useState({
    showLocation: user?.preferences?.privacySettings?.showLocation ?? true,
    showPhone: user?.preferences?.privacySettings?.showPhone ?? false,
    showEmail: user?.preferences?.privacySettings?.showEmail ?? false,
    allowVibeTagsFromFriends: user?.preferences?.privacySettings?.allowVibeTagsFromFriends ?? true,
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});

  // Sync form data when user prop changes
  useEffect(() => {
    console.log('🔄 EditMySpace: useEffect triggered', { 
      visible, 
      hasUser: !!user, 
      userName: user?.name,
      userEmail: user?.email 
    });
    
    if (user) {
      console.log('🔄 EditMySpace: Syncing user data:', {
        name: user.name,
        hasBio: !!user.preferences?.bio,
        location: user.location,
        phone: user.phone || user.phoneNumber,
        profileImage: user.profileImage || user.profilePicture,
        useCase: user.useCase,
      });
      setFormData({
        name: user.name || '',
        bio: user.preferences?.bio || '',
        location: user.location || '',
        phone: user.phone || user.phoneNumber || '',
        profilePicture: user.profileImage || user.profilePicture || '',
        useCase: user.useCase || 'personal',
      });
      setDisplayPreferences({
        showLocation: user.preferences?.privacySettings?.showLocation ?? true,
        showPhone: user.preferences?.privacySettings?.showPhone ?? false,
        showEmail: user.preferences?.privacySettings?.showEmail ?? false,
        allowVibeTagsFromFriends: user.preferences?.privacySettings?.allowVibeTagsFromFriends ?? true,
      });
    } else {
      console.warn('⚠️ EditMySpace: No user provided, modal will be empty');
    }
  }, [user, visible]); // Update when user changes or modal opens

  const validateForm = (): boolean => {
    const newErrors: any = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (formData.phone && !(/^\+?[\d\s\-\(\)]+$/.test(formData.phone))) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    if (formData.bio && formData.bio.length > 500) {
      newErrors.bio = 'Bio must be less than 500 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    // Surface validation/auth issues clearly
    if (!validateForm()) {
      Alert.alert('Fix Required', 'Please correct the highlighted fields before saving.');
      return;
    }
    // Prefer prop user, fallback to store user
    const effectiveUser: User | null = user || (storeUser as unknown as User) || null;

    setLoading(true);
    try {
      const userId = requireCurrentUserId('save my space');
      console.log('[EditMySpace] Saving profile for user:', userId);

      const emailForSave = effectiveUser?.email || '';
      if (!emailForSave) {
        Alert.alert('Missing Email', 'Your account email is missing. Please sign out and sign in again.');
        setLoading(false);
        return;
      }
      // Update user profile
      const profileSuccess = await settingsService.updateProfile(userId, {
        name: formData.name,
        email: emailForSave, // Keep existing email (can't change)
        phone: formData.phone,
        phoneNumber: formData.phone, // Update both for compatibility
        location: formData.location,
        useCase: formData.useCase,
        profilePicture: formData.profilePicture,
        profileImage: formData.profilePicture,
        bio: formData.bio,
      });

      // Update preferences separately
      const existingPrivacy = {
        showInCommunity: effectiveUser?.preferences?.privacySettings?.showInCommunity ?? true,
        showDependencyScore: effectiveUser?.preferences?.privacySettings?.showDependencyScore ?? true,
        showActivityLevel: effectiveUser?.preferences?.privacySettings?.showActivityLevel ?? true,
        showInCommunityDirectory: effectiveUser?.preferences?.privacySettings?.showInCommunityDirectory ?? true,
        allowSearchByEmailName: effectiveUser?.preferences?.privacySettings?.allowSearchByEmailName ?? true,
        profileVisibility: effectiveUser?.preferences?.privacySettings?.profileVisibility ?? 'public',
        expenseVisibility: effectiveUser?.preferences?.privacySettings?.expenseVisibility ?? 'public',
        showLocation: effectiveUser?.preferences?.privacySettings?.showLocation ?? true,
        showPhone: effectiveUser?.preferences?.privacySettings?.showPhone ?? false,
        showEmail: effectiveUser?.preferences?.privacySettings?.showEmail ?? false,
        allowVibeTagsFromFriends:
          effectiveUser?.preferences?.privacySettings?.allowVibeTagsFromFriends ?? true,
      };

      const updatedPreferences = {
        ...effectiveUser?.preferences,
        bio: formData.bio,
        privacySettings: {
          ...existingPrivacy,
          showLocation: displayPreferences.showLocation,
          showPhone: displayPreferences.showPhone,
          showEmail: displayPreferences.showEmail,
          allowVibeTagsFromFriends: displayPreferences.allowVibeTagsFromFriends,
        }
      };

      try {
        const { profileService } = await import('../services/facade/profileService');
        await profileService.preferences.update(userId, updatedPreferences);
        console.log('✅ Preferences updated successfully');
      } catch (prefsError) {
        console.error('⚠️ Failed to update preferences:', prefsError);
        // Non-fatal - continue with profile update
      }

      if (profileSuccess) {
        const updatedUser = { 
          ...(effectiveUser || {} as User), 
          name: formData.name,
          phone: formData.phone,
          phoneNumber: formData.phone,
          location: formData.location,
          useCase: formData.useCase,
          profileImage: formData.profilePicture,
          profilePicture: formData.profilePicture,
          preferences: updatedPreferences,
        };
        
        // ✅ Update Zustand stores directly (avoid double Firebase write)
        const currentUser = useProfileStore.getState().currentUser;
        if (currentUser) {
          useProfileStore.setState({
            currentUser: {
              ...currentUser,
              name: formData.name,
              phone: formData.phone,
              phoneNumber: formData.phone,
              location: formData.location,
              useCase: formData.useCase,
              profileImage: formData.profilePicture,
              profilePicture: formData.profilePicture,
              preferences: updatedPreferences,
            },
            users: useProfileStore.getState().users.map(u =>
              u.id === currentUser.id ? {
                ...u,
                name: formData.name,
                phone: formData.phone,
                phoneNumber: formData.phone,
                location: formData.location,
                useCase: formData.useCase,
                profileImage: formData.profilePicture,
                profilePicture: formData.profilePicture,
                preferences: updatedPreferences,
              } : u
            ),
          });
        }
        
        // ✅ Also update useAuthStore to keep stores in sync
        const authCurrentUser = useAuthStore.getState().currentUser;
        if (authCurrentUser) {
          useAuthStore.setState({
            currentUser: {
              ...authCurrentUser,
              name: formData.name,
              phone: formData.phone,
              phoneNumber: formData.phone,
              location: formData.location,
              useCase: formData.useCase,
              profileImage: formData.profilePicture,
              profilePicture: formData.profilePicture,
              preferences: updatedPreferences,
            },
          });
        }
        
        onProfileUpdated(updatedUser as User);
        Alert.alert('Success', 'Your space has been updated successfully!');
        onClose();
      } else {
        Alert.alert('Error', 'Failed to update profile. Please try again.');
      }
    } catch (error) {
      console.error('Profile update error:', error);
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
      bio: user?.preferences?.bio || '',
      location: user?.location || '',
      phone: user?.phone || user?.phoneNumber || '',
      profilePicture: user?.profileImage || user?.profilePicture || '',
      useCase: user?.useCase || 'personal',
    });
    setDisplayPreferences({
      showLocation: user?.preferences?.privacySettings?.showLocation ?? true,
      showPhone: user?.preferences?.privacySettings?.showPhone ?? false,
      showEmail: user?.preferences?.privacySettings?.showEmail ?? false,
      allowVibeTagsFromFriends: user?.preferences?.privacySettings?.allowVibeTagsFromFriends ?? true,
    });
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

      // For profile pictures, allow optional editing but don't force square
      // Users can crop to any aspect ratio they want
      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ['images'],
        allowsEditing: true, // Allow editing for profile pics but don't force square
        // No aspect restriction - let users choose their preferred crop
        quality: 0.9, // High quality
      });

      if (imageUri && validateImageUri(imageUri)) {
        await handleUploadPhoto(imageUri);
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

      // For profile pictures, allow optional editing but don't force square
      // Users can crop to any aspect ratio they want
      const imageUri = await safePickImageFromCamera({
        allowsEditing: true, // Allow editing for profile pics but don't force square
        // No aspect restriction - let users choose their preferred crop
        quality: 0.9, // High quality
      });

      if (imageUri && validateImageUri(imageUri)) {
        await handleUploadPhoto(imageUri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const handleUploadPhoto = async (imageUri: string) => {
    try {
      setLoading(true);
      console.log('Starting photo upload...', imageUri);
      
      // Get canonical user id (throws if not authenticated)
      const userId = requireCurrentUserId('upload profile photo');
      
      // Fetch the image
      const response = await fetch(imageUri);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
      }
      const blob = await response.blob();
      console.log('Image blob created, size:', blob.size);
      
      // Validate blob size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (blob.size > maxSize) {
        throw new Error('Image is too large. Please use an image smaller than 10MB.');
      }
      
      // Create storage reference with authenticated user's ID
      const fileName = `profile-pictures/${userId}-${Date.now()}.jpg`;
      const storageRef = ref(storage, fileName);
      console.log('Uploading to:', fileName);
      
      // Upload to Firebase Storage with metadata
      await uploadBytes(storageRef, blob, {
        contentType: 'image/jpeg',
        customMetadata: {
          uploadedBy: userId,
          uploadedAt: new Date().toISOString(),
        }
      });
      console.log('Upload complete, getting download URL...');
      
      const downloadURL = await getDownloadURL(storageRef);
      console.log('Download URL obtained:', downloadURL);
      
      setFormData(prev => ({ ...prev, profilePicture: downloadURL }));
      Alert.alert('Success', 'Photo uploaded successfully!');
    } catch (error: any) {
      const code = error?.code || 'unknown';
      const serverResponse = error?.customData?.serverResponse || error?.serverResponse;
      console.error('Photo upload error:', { code, message: error?.message, serverResponse });
      let errorMessage = 'Unknown error occurred';

      if (code === 'storage/unauthorized') {
        errorMessage = 'You do not have permission to upload photos. Please check Firebase Storage rules.';
      } else if (code === 'storage/canceled') {
        errorMessage = 'Upload was canceled.';
      } else if (code === 'storage/unknown') {
        errorMessage = serverResponse || 'An unknown error occurred from Firebase Storage.';
      } else if (error?.message) {
        errorMessage = error.message;
      }

      Alert.alert(
        'Upload Failed',
        `Failed to upload photo: ${errorMessage}`
      );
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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.background
      }}>
        <TopBar
          variant="modal"
          title="Edit My Space"
          subtitle="Update information shown on your space"
          showBack={false}
          showSettings={false}
          showProfile={false}
          showNotifications={false}
          leftIcon="close"
          onLeftPress={handleCancel}
          rightIcon={loading ? undefined : "checkmark"}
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
                      <AppIcon name={'person' as any} size={48} color={colors.primary} />
                    )}
                  </View>
                  
                  {formData.profilePicture && (
                    <Pressable
                      onPress={handleRemovePhoto}
                      style={[styles.removeButton, { backgroundColor: colors.error }]}
                    >
                      <AppIcon name={'close' as any} size={16} color="white" />
                    </Pressable>
                  )}
                </View>
                
                <View style={styles.photoButtonsContainer}>
                  <Pressable
                    onPress={handleChangePhoto}
                    disabled={loading}
                    style={[styles.photoButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <AppIcon name={'images' as any} size={16} color={colors.textPrimary} style={{ marginRight: 8 }} />
                    <Text style={{ color: colors.textPrimary, fontSize: 14 }}>Gallery</Text>
                  </Pressable>
                  
                  <Pressable
                    onPress={handleTakePhoto}
                    disabled={loading}
                    style={[styles.photoButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <AppIcon name={'camera' as any} size={16} color={colors.textPrimary} style={{ marginRight: 8 }} />
                    <Text style={{ color: colors.textPrimary, fontSize: 14 }}>Camera</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Profile Information */}
          <Animated.View entering={FadeInUp.delay(100)} style={styles.sectionContainer}>
            <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionIcon, { backgroundColor: colors.primary + '20' }]}>
                  <AppIcon name={'person' as any} size={20} color={colors.primary} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  My Space Information
                </Text>
              </View>
              
              {/* Name */}
              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}> 
                  Name *
                </Text>
                <TextInput
                  value={formData.name}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                  placeholder="Enter your name"
                  placeholderTextColor={colors.textTertiary}
                  style={[
                    styles.textInput,
                    { 
                      backgroundColor: colors.input,
                      borderColor: errors.name ? colors.error : colors.border,
                      color: colors.textPrimary
                    }
                  ]}
                />
                {errors.name && (
                  <Text style={[styles.errorText, { color: colors.error }]}>
                    {errors.name}
                  </Text>
                )}
              </View>

              {/* Bio/About */}
              <View style={styles.inputContainer}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}> 
                    Bio
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textTertiary }}>
                    {formData.bio.length}/500
                  </Text>
                </View>
                <TextInput
                  value={formData.bio}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, bio: text }))}
                  placeholder="Tell others about yourself..."
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  numberOfLines={4}
                  maxLength={500}
                  style={[
                    styles.textInput,
                    styles.textArea,
                    { 
                      backgroundColor: colors.input,
                      borderColor: errors.bio ? colors.error : colors.border,
                      color: colors.textPrimary,
                      minHeight: 100
                    }
                  ]}
                />
                {errors.bio && (
                  <Text style={[styles.errorText, { color: colors.error }]}>
                    {errors.bio}
                  </Text>
                )}
              </View>

              {/* Location */}
              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}> 
                  Location
                </Text>
                <TextInput
                  value={formData.location}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, location: text }))}
                  placeholder="City, State or Country"
                  placeholderTextColor={colors.textTertiary}
                  style={[
                    styles.textInput,
                    { 
                      backgroundColor: colors.input,
                      borderColor: colors.border,
                      color: colors.textPrimary
                    }
                  ]}
                />
              </View>

              {/* Phone */}
              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}> 
                  Phone Number
                </Text>
                <TextInput
                  value={formData.phone}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, phone: text }))}
                  placeholder="+1 (555) 123-4567"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="phone-pad"
                  style={[
                    styles.textInput,
                    { 
                      backgroundColor: colors.input,
                      borderColor: errors.phone ? colors.error : colors.border,
                      color: colors.textPrimary
                    }
                  ]}
                />
                {errors.phone && (
                  <Text style={[styles.errorText, { color: colors.error }]}>
                    {errors.phone}
                  </Text>
                )}
              </View>
            </View>
          </Animated.View>

          {/* Display Preferences */}
          <Animated.View entering={FadeInUp.delay(200)} style={styles.sectionContainer}>
            <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionIcon, { backgroundColor: colors.info + '20' }]}>
                  <AppIcon name={'eye' as any} size={20} color={colors.info} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}> 
                  Profile Display
                </Text>
              </View>

              <Text style={{ 
                fontSize: 13, 
                color: colors.textSecondary, 
                marginBottom: 16,
                lineHeight: 18
              }}>
                Control what information is visible on your space to others
              </Text>

              {/* Show Location Toggle */}
              <View style={styles.toggleContainer}>
                <View style={styles.toggleLeft}>
                  <AppIcon name={'location' as any} size={20} color={colors.info} style={{ marginRight: 12 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: colors.textPrimary }]}> 
                      Show Location
                    </Text>
                    <Text style={[styles.toggleDescription, { color: colors.textSecondary }]}> 
                      Display your location on your profile
                    </Text>
                  </View>
                </View>
                <Switch
                  value={displayPreferences.showLocation}
                  onValueChange={(value) => setDisplayPreferences(prev => ({ ...prev, showLocation: value }))}
                  trackColor={{ false: colors.border, true: colors.info + '40' }}
                  thumbColor={displayPreferences.showLocation ? colors.info : colors.textTertiary}
                />
              </View>

              {/* Show Phone Toggle */}
              <View style={[styles.toggleContainer, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <View style={styles.toggleLeft}>
                  <AppIcon name={'call' as any} size={20} color={colors.info} style={{ marginRight: 12 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: colors.textPrimary }]}> 
                      Show Phone Number
                    </Text>
                    <Text style={[styles.toggleDescription, { color: colors.textSecondary }]}> 
                      Allow friends to see your phone number
                    </Text>
                  </View>
                </View>
                <Switch
                  value={displayPreferences.showPhone}
                  onValueChange={(value) => setDisplayPreferences(prev => ({ ...prev, showPhone: value }))}
                  trackColor={{ false: colors.border, true: colors.info + '40' }}
                  thumbColor={displayPreferences.showPhone ? colors.info : colors.textTertiary}
                />
              </View>

              {/* Show Email Toggle */}
              <View style={[styles.toggleContainer, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <View style={styles.toggleLeft}>
                  <AppIcon name={'mail' as any} size={20} color={colors.info} style={{ marginRight: 12 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: colors.textPrimary }]}> 
                      Show Email
                    </Text>
                    <Text style={[styles.toggleDescription, { color: colors.textSecondary }]}> 
                      Allow friends to see your email
                    </Text>
                  </View>
                </View>
                <Switch
                  value={displayPreferences.showEmail}
                  onValueChange={(value) => setDisplayPreferences(prev => ({ ...prev, showEmail: value }))}
                  trackColor={{ false: colors.border, true: colors.info + '40' }}
                  thumbColor={displayPreferences.showEmail ? colors.info : colors.textTertiary}
                />
              </View>

              {/* Allow Vibe Tags Toggle */}
              <View style={[styles.toggleContainer, { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <View style={styles.toggleLeft}>
                  <AppIcon name={'pricetag' as any} size={20} color={colors.info} style={{ marginRight: 12 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: colors.textPrimary }]}> 
                      Allow Vibe Tags
                    </Text>
                    <Text style={[styles.toggleDescription, { color: colors.textSecondary }]}> 
                      Let friends add personality tags to your profile
                    </Text>
                  </View>
                </View>
                <Switch
                  value={displayPreferences.allowVibeTagsFromFriends}
                  onValueChange={(value) => setDisplayPreferences(prev => ({ ...prev, allowVibeTagsFromFriends: value }))}
                  trackColor={{ false: colors.border, true: colors.info + '40' }}
                  thumbColor={displayPreferences.allowVibeTagsFromFriends ? colors.info : colors.textTertiary}
                />
              </View>
            </View>
          </Animated.View>

          {/* Use Case */}
          <Animated.View entering={FadeInUp.delay(300)} style={styles.sectionContainer}>
            <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionIcon, { backgroundColor: colors.accent + '20' }]}>
                  <AppIcon name={'briefcase' as any} size={20} color={colors.accent} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}> 
                  Primary Use Case
                </Text>
              </View>

              <Text style={{ 
                fontSize: 13, 
                color: colors.textSecondary, 
                marginBottom: 16 
              }}>
                How are you primarily using Finora?
              </Text>

              <View style={styles.useCaseOptions}>
                {[
                  { value: 'personal', icon: 'person', label: 'Personal', description: 'Track personal expenses' },
                  { value: 'roommate', icon: 'home', label: 'Roommate', description: 'Share with roommates' },
                  { value: 'group', icon: 'people', label: 'Group', description: 'Manage group expenses' },
                  { value: 'business', icon: 'briefcase', label: 'Business', description: 'Business expenses' }
                ].map((useCase) => (
                  <Pressable
                    key={useCase.value}
                    onPress={() => setFormData(prev => ({ ...prev, useCase: useCase.value as any }))}
                    style={[
                      styles.useCaseCard,
                      { 
                        backgroundColor: formData.useCase === useCase.value ? colors.accent + '10' : colors.surfaceVariant,
                        borderColor: formData.useCase === useCase.value ? colors.accent : colors.border,
                        borderWidth: 2
                      }
                    ]}
                  >
                    <AppIcon 
                      name={useCase.icon as any} 
                      size={24} 
                      color={formData.useCase === useCase.value ? colors.accent : colors.textSecondary} 
                    />
                    <Text 
                      style={[
                        styles.useCaseLabel,
                        { color: formData.useCase === useCase.value ? colors.accent : colors.textPrimary }
                      ]}
                    >
                      {useCase.label}
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.textSecondary, textAlign: 'center' }}>
                      {useCase.description}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </Animated.View>

          {/* Info Card */}
          <View style={{
            marginHorizontal: 24,
            marginBottom: 24,
            padding: 16,
            backgroundColor: colors.info + '10',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.info + '30'
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <AppIcon name={'information-circle' as any} size={16} color={colors.info} />
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.info, marginLeft: 6 }}>
                My Space Info
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 16 }}>
              This information appears on your space. For security settings, notifications, and app preferences, visit Account Settings.
            </Text>
          </View>

          {/* Save Button (Bottom) */}
          {loading && (
            <View style={{ alignItems: 'center', paddingVertical: 20 }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ marginTop: 12, color: colors.textSecondary }}>
                Saving changes...
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    marginBottom: 20,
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
    fontWeight: '700',
  },
  profilePictureContainer: {
    alignItems: 'center',
  },
  profileImageWrapper: {
    position: 'relative',
    marginBottom: 20,
  },
  profileImageContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    overflow: 'hidden',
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
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  textInput: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    fontSize: 16,
  },
  textArea: {
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  errorText: {
    fontSize: 13,
    marginTop: 6,
    fontWeight: '500',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  toggleDescription: {
    fontSize: 12,
    marginTop: 2,
  },
  useCaseOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  useCaseCard: {
    flex: 1,
    minWidth: '47%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 6,
  },
  useCaseLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
});


