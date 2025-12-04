import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Animated,
  Image
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../state/useAuthStore';
import * as ImagePicker from 'expo-image-picker';
import { 
  safePickImageFromLibrary, 
  requestMediaLibraryPermissions,
  validateImageUri 
} from "../utils/imageUtils";
import { useTheme, getSafeColor, getSafeColorWithAlpha } from '../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  BoldCard,
  BoldActionButton,
  SectionHeader
} from '../components/UIComponents';
import FinoraLoadingCharacter from '../components/FinoraLoadingCharacter';
import FinoraLoginCharacter from '../components/FinoraLoginCharacter';
import PostSignupWelcomeModal from '../components/PostSignupWelcomeModal';
import ProfileCompletionWizard from '../components/ProfileCompletionWizard';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import CountryPickerModal from '../components/CountryPickerModal';
import { Country } from '../utils/countries';
import PhoneAuthModal from '../components/PhoneAuthModal';

// Removed unused dimensions

interface LoginScreenProps {
  onAuthSuccess?: (user: any) => void;
}

type AuthMode = 'signin' | 'signup' | 'forgot' | 'phone' | 'social';

export default function UnifiedLoginScreen({ onAuthSuccess }: LoginScreenProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  // Minimal extra signup fields (kept lightweight)
  const [residenceCountry, setResidenceCountry] = useState('');
  const [hasHomeCountry, setHasHomeCountry] = useState(false);
  const [homeCountry, setHomeCountry] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [showPhoneVerification, setShowPhoneVerification] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [characterState, setCharacterState] = useState<'idle' | 'focus' | 'success' | 'error' | 'loading'>('idle');
  const [rememberEmailOnly, setRememberEmailOnly] = useState(true);
  const [showWelcomeWizard, setShowWelcomeWizard] = useState(false);
  const [showProfileWizard, setShowProfileWizard] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserId, setNewUserId] = useState('');
  const [showResidenceCountryPicker, setShowResidenceCountryPicker] = useState(false);
  const [showHomeCountryPicker, setShowHomeCountryPicker] = useState(false);
  const [showPhoneAuth, setShowPhoneAuth] = useState(false);
  
  // Animation values
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(50))[0];
  const scaleAnim = useState(new Animated.Value(0.9))[0];

  const { signIn, signUp, resetPassword, setAutoLogin, saveCredentials, currentUser } = useAuthStore();
  const { colors, isDark } = useTheme();
  const [staySignedIn, setStaySignedIn] = useState(true);

  // Refs for return-key navigation
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const nameRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  // ✅ Back navigation warning for unsaved changes
  useEffect(() => {
    const hasUnsavedChanges = 
      email.trim().length > 0 ||
      password.trim().length > 0 ||
      (authMode === 'signup' && (name.trim().length > 0 || confirmPassword.trim().length > 0)) ||
      phone.trim().length > 0 ||
      verificationCode.trim().length > 0 ||
      profileImage !== null;

    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (!hasUnsavedChanges || loading) {
        // No unsaved changes or currently loading - allow navigation
        return;
      }

      // Prevent default behavior of leaving the screen
      e.preventDefault();

      // Show confirmation dialog
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to leave?',
        [
          {
            text: "Keep Editing",
            style: 'cancel',
            onPress: () => {},
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
        ]
      );
    });

    return unsubscribe;
  }, [navigation, email, password, name, confirmPassword, phone, verificationCode, profileImage, authMode, loading]);

  // Load remembered email on mount
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('LOGIN_SAVED_EMAIL');
        if (saved) {
          setEmail(saved);
          setRememberEmailOnly(true);
        }
      } catch {}
    })();
  }, []);

  // UnifiedLoginScreen rendering

  useEffect(() => {
    // Animate in when component mounts
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Update character state based on focus and loading
  useEffect(() => {
    if (focusedField) {
      setCharacterState('focus');
    } else if (loading) {
      setCharacterState('loading');
    } else if (Object.keys(errors).length > 0) {
      setCharacterState('error');
    } else {
      setCharacterState('idle');
    }
  }, [focusedField, loading, errors]);

  // Enhanced form validation
  const validateForm = (): boolean => {
    const newErrors: {[key: string]: string} = {};

    if (authMode === 'signup' || authMode === 'signin') {
      if (!email.trim()) {
        newErrors.email = 'Email is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        newErrors.email = 'Invalid email format';
      }

      if (!password.trim()) {
        newErrors.password = 'Password is required';
      } else if (password.length < 6) {
        newErrors.password = 'Password must be at least 6 characters';
      } else if (authMode === 'signup') {
        // Enhanced password validation for signup
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
        if (!passwordRegex.test(password)) {
          newErrors.password = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
        }
      }

      if (authMode === 'signup') {
        if (!name.trim()) {
          newErrors.name = 'Name is required';
        } else if (name.trim().length < 2) {
          newErrors.name = 'Name must be at least 2 characters';
        }
        // Only check password match if confirmPassword has been entered
        if (confirmPassword.trim() && password !== confirmPassword) {
          newErrors.confirmPassword = 'Passwords do not match';
        }
      }
    }

    if (authMode === 'phone') {
      if (!phone.trim()) {
        newErrors.phone = 'Phone number is required';
      } else if (!/^\+?[\d\s\-\(\)]+$/.test(phone)) {
        newErrors.phone = 'Invalid phone number format';
      }
      if (!verificationCode.trim() && showPhoneVerification) {
        newErrors.verificationCode = 'Verification code is required';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Enhanced authentication methods
  const handleEmailAuth = async () => {
    if (!validateForm()) return;
    
    // Only show loading after validation passes and we're about to make API calls
    setLoading(true);
    
    try {
      let result: any;
      if (authMode === 'signin') {
        result = await signIn(email, password);
      } else {
        result = await signUp(email, password, name, {
          profileImage
        });
      }
      
      if (result.success && result.user) {
        // Persist session preference
        try {
          await setAutoLogin(staySignedIn);
          if (staySignedIn) {
            await saveCredentials(email, password, true);
          } else if (rememberEmailOnly) {
            await AsyncStorage.setItem('LOGIN_SAVED_EMAIL', email);
          } else {
            await AsyncStorage.removeItem('LOGIN_SAVED_EMAIL');
          }
        } catch {}
        setCharacterState('success');
        
        // For new signups, show welcome wizard
        if (authMode === 'signup') {
          setNewUserName(result.user.name || name);
          setNewUserId(result.user.id);
          setShowWelcomeWizard(true);
        } else {
          // For existing users signing in, proceed directly
          setTimeout(() => {
            if (onAuthSuccess) {
              onAuthSuccess(result.user);
            }
          }, 1000);
        }
      } else {
        setCharacterState('error');
        Alert.alert('Authentication Error', result.error || 'Authentication failed');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Phone and Social auth handlers
  const handlePhoneAuthSuccess = async (phoneUser: any) => {
    try {
      setLoading(true);
      // PhoneAuthModal already creates the user, so we just need to handle success
      if (onAuthSuccess) {
        onAuthSuccess(phoneUser);
      }
      setShowPhoneAuth(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to complete phone authentication');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      // Note: Google Sign-In requires @react-native-google-signin/google-signin package
      // and proper Firebase configuration. This is a placeholder implementation.
      Alert.alert(
        'Google Sign-In',
        'Google Sign-In requires additional setup:\n\n' +
        '1. Install: @react-native-google-signin/google-signin\n' +
        '2. Configure OAuth credentials in Firebase Console\n' +
        '3. Add iOS/Android client IDs to app config\n\n' +
        'For now, please use email/password or phone authentication.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Google Sign-In is not configured yet');
    } finally {
      setLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    try {
      setLoading(true);
      // Note: Apple Sign-In requires expo-apple-authentication package
      // and proper Apple Developer configuration. This is a placeholder implementation.
      Alert.alert(
        'Apple Sign-In',
        'Apple Sign-In requires additional setup:\n\n' +
        '1. Install: expo-apple-authentication\n' +
        '2. Configure Apple Sign-In in Apple Developer Console\n' +
        '3. Add Service ID to Firebase Authentication\n\n' +
        'For now, please use email/password or phone authentication.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Apple Sign-In is not configured yet');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setErrors({ email: 'Email is required for password reset' });
      return;
    }
    
    setLoading(true);
    try {
      const result = await resetPassword(email);
      if (result.success) {
        Alert.alert('Success', 'Password reset email sent!');
        setAuthMode('signin');
      } else {
        Alert.alert('Error', result.error || 'Failed to send reset email');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to send password reset email');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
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
      setProfileImage(imageUri);
    } else {
      Alert.alert('Error', 'Failed to select image. Please try again.');
    }
  };

  const renderAuthForm = () => {
    switch (authMode) {
      case 'signin':
        return (
          <View style={styles.formContainer}>
            <SectionHeader
              title="Welcome Back"
              subtitle="Sign in to your account"
              icon="person-circle"
              style={{ marginBottom: 24 }}
            />
            
            {/* Email Input */}
            <View style={styles.inputGroup}>
              <View style={[
                styles.inputWrapper,
                { backgroundColor: colors.surface, borderColor: colors.border }
              ]}>
                <Ionicons name="mail" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="Email address"
                  placeholderTextColor={colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  ref={emailRef}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              </View>
              {errors.email && <Text style={[styles.errorText, { color: colors.error }]}>{errors.email}</Text>}
            </View>

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <View style={[
                styles.inputWrapper,
                { backgroundColor: colors.surface, borderColor: colors.border }
              ]}>
                <Ionicons name="lock-closed" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="Password"
                  placeholderTextColor={colors.textTertiary}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  ref={passwordRef}
                  returnKeyType="go"
                  onSubmitEditing={handleEmailAuth}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color={colors.textSecondary} 
                  />
                </TouchableOpacity>
              </View>
              {errors.password && <Text style={[styles.errorText, { color: colors.error }]}>{errors.password}</Text>}
            </View>

            {/* Stay signed in */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
              <TouchableOpacity onPress={() => setStaySignedIn(!staySignedIn)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name={staySignedIn ? 'checkbox' : 'square-outline'} size={18} color={getSafeColor(colors.primary)} />
                <Text style={{ marginLeft: 8, color: colors.textSecondary, fontSize: 13 }}>Stay signed in</Text>
              </TouchableOpacity>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <TouchableOpacity onPress={() => setRememberEmailOnly(!rememberEmailOnly)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name={rememberEmailOnly ? 'checkbox' : 'square-outline'} size={18} color={getSafeColor(colors.primary)} />
                <Text style={{ marginLeft: 6, color: colors.textSecondary, fontSize: 13 }}>Remember email</Text>
              </TouchableOpacity>
            </View>
            </View>

            {/* Action Buttons - Compact & Aligned */}
            <View style={styles.actionButtonsContainer}>
              <BoldActionButton
                title="Sign In"
                icon="log-in"
                variant="primary"
                size="small"
                onPress={handleEmailAuth}
                style={styles.primaryActionButton}
              />
              
              <TouchableOpacity 
                onPress={handleForgotPassword}
                style={styles.forgotPasswordButton}
              >
                <Text style={[styles.forgotPasswordText, { color: getSafeColor(colors.primary) }]}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );

      case 'signup':
        return (
          <View style={styles.formContainer}>
            <SectionHeader
              title="Create Account"
              subtitle="Finances, Split expenses, build communities"
              icon="person-add"
              style={{ marginBottom: 24 }}
            />
            
            {/* Profile Image */}
            <View style={styles.profileImageContainer}>
              <TouchableOpacity onPress={pickImage} style={[
                styles.profileImageButton,
                { borderColor: getSafeColorWithAlpha(colors.primary, '30') }
              ]}>
                {profileImage ? (
                  <Image source={{ uri: profileImage }} style={styles.profileImage} />
                ) : (
                  <View style={[styles.profileImagePlaceholder, { backgroundColor: getSafeColorWithAlpha(colors.primary, '20') }]}>
                    <Ionicons name="camera" size={32} color={getSafeColor(colors.primary)} />
                  </View>
                )}
                {/* Camera overlay only shows when no profile image */}
                {!profileImage && (
                  <View style={[styles.cameraOverlay, { backgroundColor: getSafeColor(colors.primary) }]}>
                    <Ionicons name="camera" size={16} color="white" />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Name Input */}
            <BoldCard
              color={colors.surface}
              style={styles.inputContainer}
            >
              <View style={[
                styles.inputWrapper,
                { 
                  backgroundColor: colors.surfaceVariant,
                  borderColor: colors.border 
                }
              ]}>
                <Ionicons name="person" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="Full name"
                  placeholderTextColor={colors.textTertiary}
                  value={name}
                  onChangeText={setName}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                  ref={nameRef}
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
              </View>
              {errors.name && <Text style={[styles.errorText, { color: colors.error }]}>{errors.name}</Text>}
            </BoldCard>

            {/* Email Input */}
            <BoldCard
              color={colors.surface}
              style={styles.inputContainer}
            >
              <View style={[
                styles.inputWrapper,
                { 
                  backgroundColor: colors.surfaceVariant,
                  borderColor: colors.border 
                }
              ]}>
                <Ionicons name="mail" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="Email address"
                  placeholderTextColor={colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              {errors.email && <Text style={[styles.errorText, { color: colors.error }]}>{errors.email}</Text>}
            </BoldCard>

            {/* Password Inputs */}
            <BoldCard
              color={colors.surface}
              style={styles.inputContainer}
            >
              <View style={[
                styles.inputWrapper,
                { 
                  backgroundColor: colors.surfaceVariant,
                  borderColor: colors.border 
                }
              ]}>
                <Ionicons name="lock-closed" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="Password"
                  placeholderTextColor={colors.textTertiary}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  ref={passwordRef}
                  returnKeyType="next"
                  onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color={colors.textSecondary} 
                  />
                </TouchableOpacity>
              </View>
              {errors.password && <Text style={[styles.errorText, { color: colors.error }]}>{errors.password}</Text>}
            </BoldCard>

            <BoldCard
              color={colors.surface}
              style={styles.inputContainer}
            >
              <View style={[
                styles.inputWrapper,
                { 
                  backgroundColor: colors.surfaceVariant,
                  borderColor: colors.border 
                }
              ]}>
                <Ionicons name="lock-closed" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="Confirm password"
                  placeholderTextColor={colors.textTertiary}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onFocus={() => setFocusedField('confirmPassword')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  ref={confirmPasswordRef}
                  returnKeyType="go"
                  onSubmitEditing={handleEmailAuth}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  <Ionicons 
                    name={showConfirmPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color={colors.textSecondary} 
                  />
                </TouchableOpacity>
              </View>
              {errors.confirmPassword && <Text style={[styles.errorText, { color: colors.error }]}>{errors.confirmPassword}</Text>}
            </BoldCard>

            {/* Money Basics (kept minimal) */}
            <SectionHeader
              title="Money Basics"
              subtitle="Set your local context"
              icon="cash"
              variant="minimal"
              style={{ marginBottom: 8, marginTop: 8 }}
            />

            {/* Residence Country */}
            <View style={styles.inputGroup}>
              <TouchableOpacity
                style={[
                  styles.inputWrapper,
                  { backgroundColor: colors.surface, borderColor: colors.border }
                ]}
                onPress={() => setShowResidenceCountryPicker(true)}
              >
                <Ionicons name="flag" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                <Text style={[styles.input, { 
                  color: residenceCountry ? colors.textPrimary : colors.textTertiary,
                  flex: 1 
                }]}>
                  {residenceCountry || 'Select country of residence'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Home Country Toggle + Optional Field */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <TouchableOpacity onPress={() => setHasHomeCountry(!hasHomeCountry)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name={hasHomeCountry ? 'checkbox' : 'square-outline'} size={18} color={getSafeColor(colors.primary)} />
                <Text style={{ marginLeft: 8, color: colors.textSecondary, fontSize: 13 }}>I also have a different Home country</Text>
              </TouchableOpacity>
            </View>

            {hasHomeCountry && (
              <View style={styles.inputGroup}>
                <TouchableOpacity
                  style={[
                    styles.inputWrapper,
                    { backgroundColor: colors.surface, borderColor: colors.border }
                  ]}
                  onPress={() => setShowHomeCountryPicker(true)}
                >
                  <Ionicons name="earth" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <Text style={[styles.input, { 
                    color: homeCountry ? colors.textPrimary : colors.textTertiary,
                    flex: 1 
                  }]}>
                    {homeCountry || 'Select home country (optional)'}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            {/* Action Button */}
            <View style={styles.createAccountContainer}>
              <BoldActionButton
                title="Create Account"
                icon="rocket"
                variant="success"
                size="small"
                onPress={handleEmailAuth}
                style={styles.createAccountButton}
              />
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  // Social auth UI removed - will be implemented in future releases

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, paddingTop: 0 }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={[
            styles.scrollContainer,
            {
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: Math.max((insets.bottom || 0) + 200, 240),
            }
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header with Animated Finora Character */}
          <View style={styles.header}>
            <FinoraLoginCharacter
              state={characterState}
              size="medium"
              showText={true}
            />
          </View>

          {/* Auth Mode Tabs - Clean & Professional */}
          <View style={styles.tabSection}>
            <View style={[
              styles.tabContainer,
              { 
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.border 
              }
            ]}>
              <TouchableOpacity
                style={[
                  styles.tab,
                  authMode === 'signin' && [
                    styles.activeTab,
                    { backgroundColor: getSafeColor(colors.primary) }
                  ]
                ]}
                onPress={() => setAuthMode('signin')}
              >
                <Text style={[
                  styles.tabText,
                  { color: authMode === 'signin' ? 'white' : colors.textSecondary }
                ]}>
                  Sign In
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.tab,
                  authMode === 'signup' && [
                    styles.activeTab,
                    { backgroundColor: getSafeColor(colors.primary) }
                  ]
                ]}
                onPress={() => setAuthMode('signup')}
              >
                <Text style={[
                  styles.tabText,
                  { color: authMode === 'signup' ? 'white' : colors.textSecondary }
                ]}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>
            
            {/* Alternative Auth Methods */}
            <View style={{ marginTop: 20, gap: 12 }}>
              <TouchableOpacity
                style={[
                  styles.alternativeAuthButton,
                  { 
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1
                  }
                ]}
                onPress={() => setShowPhoneAuth(true)}
              >
                <Ionicons name="call-outline" size={20} color={colors.primary} />
                <Text style={[styles.alternativeAuthText, { color: colors.textPrimary }]}>
                  Continue with Phone
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.alternativeAuthButton,
                  { 
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1
                  }
                ]}
                onPress={handleGoogleSignIn}
              >
                <Ionicons name="logo-google" size={20} color={colors.primary} />
                <Text style={[styles.alternativeAuthText, { color: colors.textPrimary }]}>
                  Continue with Google
                </Text>
              </TouchableOpacity>
              
              {Platform.OS === 'ios' && (
                <TouchableOpacity
                  style={[
                    styles.alternativeAuthButton,
                    { 
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderWidth: 1
                    }
                  ]}
                  onPress={handleAppleSignIn}
                >
                  <Ionicons name="logo-apple" size={20} color={colors.textPrimary} />
                  <Text style={[styles.alternativeAuthText, { color: colors.textPrimary }]}>
                    Continue with Apple
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Auth Forms */}
          {renderAuthForm()}

          {/* Loading Overlay */}
          {loading && (
            <View style={styles.loadingOverlay}>
              <FinoraLoadingCharacter 
                size="medium" 
                showText={false}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Post-Signup Welcome Modal */}
      <PostSignupWelcomeModal
        visible={showWelcomeWizard}
        userName={newUserName}
        onComplete={() => {
          setShowWelcomeWizard(false);
          // Show profile completion wizard after welcome wizard
          setShowProfileWizard(true);
        }}
        onSkip={() => {
          setShowWelcomeWizard(false);
          // Still show profile wizard - currency selection is critical
          setShowProfileWizard(true);
        }}
        onNavigateToUserGuide={() => {
          setShowWelcomeWizard(false);
          navigation.navigate('UserGuide');
        }}
        onNavigateToChecklist={() => {
          setShowWelcomeWizard(false);
          navigation.navigate('OnboardingChecklist');
        }}
        onAddFirstFriend={() => {
          setShowWelcomeWizard(false);
          setShowProfileWizard(true); // Show profile wizard first
        }}
        onCreateFirstExpense={() => {
          setShowWelcomeWizard(false);
          setShowProfileWizard(true); // Show profile wizard first
        }}
      />

      {/* Profile Completion Wizard */}
      <PhoneAuthModal
        visible={showPhoneAuth}
        onClose={() => setShowPhoneAuth(false)}
        onSuccess={handlePhoneAuthSuccess}
      />

      <ProfileCompletionWizard
        visible={showProfileWizard}
        userId={newUserId}
        userName={newUserName}
        onComplete={() => {
          setShowProfileWizard(false);
          // Navigate to main app
          if (onAuthSuccess && currentUser) {
            onAuthSuccess(currentUser);
            // Auto-navigate to onboarding checklist for new users
            try {
              navigation.navigate('OnboardingChecklist');
            } catch {}
          }
        }}
        onSkip={() => {
          setShowProfileWizard(false);
          if (onAuthSuccess && currentUser) {
            onAuthSuccess(currentUser);
            // Auto-navigate to onboarding checklist even when skipped
            try {
              navigation.navigate('OnboardingChecklist');
            } catch {}
          }
        }}
      />

      {/* Country Picker Modals */}
      <CountryPickerModal
        visible={showResidenceCountryPicker}
        onClose={() => setShowResidenceCountryPicker(false)}
        onSelect={(country: Country) => setResidenceCountry(country.name)}
        selectedCountry={residenceCountry}
        title="Select Country of Residence"
        placeholder="Search country of residence..."
      />
      <CountryPickerModal
        visible={showHomeCountryPicker}
        onClose={() => setShowHomeCountryPicker(false)}
        onSelect={(country: Country) => setHomeCountry(country.name)}
        selectedCountry={homeCountry}
        title="Select Home Country"
        placeholder="Search home country..."
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 10,
    paddingTop: 10,
  },
  logoContainer: {
    marginBottom: 10,
  },
  logoGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  appTagline: {
    fontSize: 18,
    textAlign: 'center',
  },
  tabSection: {
    marginBottom: 32,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  activeTab: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  alternativeAuthRow: {
    flexDirection: 'row',
    gap: 12,
  },
  alternativeAuthButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    minHeight: 44,
  },
  alternativeAuthText: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  formContainer: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 0,
    marginBottom: 20,
  },
  actionButtonsContainer: {
    marginTop: 20,
    gap: 12,
  },
  primaryActionButton: {
    marginBottom: 8,
  },
  forgotPasswordButton: {
    alignSelf: 'center',
    paddingVertical: 4,
  },
  forgotPasswordText: {
    fontSize: 13,
    fontWeight: '500',
  },
  createAccountContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  createAccountButton: {
    maxWidth: 280,
    alignSelf: 'center',
  },
  inputContainer: {
    marginBottom: 20, // Increased spacing
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  inputIcon: {
    marginRight: 12, // Increased spacing
  },
  errorText: {
    fontSize: 12,
    marginTop: 6, // Increased spacing
    marginLeft: 4, // Add left margin for alignment
  },
  buttonContainer: {
    marginTop: 32,
    marginBottom: 24,
    marginHorizontal: 16, // Reduced margins to fit buttons properly
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12, // Reduced gap to fit buttons better
  },
  buttonWrapper: {
    flex: 1, // Each button takes equal space
  },
  profileImageContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileImageButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    borderWidth: 3,
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  profileImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  socialContainer: {
    marginTop: 20,
  },
  socialButtons: {
    // Add any specific styles for social buttons if needed
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)', // Dark overlay for dark mode
    zIndex: 1,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 18,
  },
});