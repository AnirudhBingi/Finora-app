import React, { useState, useEffect } from 'react';
import { View, Text, Alert, Switch, Pressable, ActivityIndicator, TextInput, Modal, ScrollView } from 'react-native';
import AppIcon from '../components/AppIcon';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../state/useAuthStore';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { profileVerificationService } from '../utils/profileVerification';
import { getAuth } from '../lib/firebase';
import { getCurrentUserId } from '../utils/authUtils';
import EditMySpaceModal from '../components/EditMySpaceModal';
import { Ionicons } from '@expo/vector-icons';
import { EnhancedPageLayout } from '../components/EnhancedScreenLayout';
// ✅ FIXED: Use auth facade
import { profileService } from '../services/facade/profileService';
const authService = profileService.auth;

type NavigationProps = {
  navigate: (screen: string, params?: object) => void;
  goBack: () => void;
};

export default function UserAccountScreen() {
  const navigation = useNavigation<NavigationProps>();
  const { colors } = useTheme();
  const { currentUser } = useAuthStore();
  
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  // Verification state
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [checkingEmailVerification, setCheckingEmailVerification] = useState(false);
  const [lastVerificationSentAt, setLastVerificationSentAt] = useState<number | null>(null);

  // Modal state
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showChangeEmailModal, setShowChangeEmailModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  
  // Form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    account: true,
    verification: true,
    security: true,
    notifications: true,
    privacy: true,
    preferences: true,
    danger: true
  });

  // Check email verification status on mount
  useEffect(() => {
    checkEmailVerificationStatus();
  }, []);

  const checkEmailVerificationStatus = async () => {
    const user = getAuth().currentUser;
    if (user && getCurrentUserId()) {
      setEmailVerified(!!user.emailVerified);
      // Check if phone is verified from user data
      if (currentUser?.phone || currentUser?.phoneNumber) {
        setPhoneVerified(true);
      }
    }
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleChangePassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowChangePasswordModal(true);
  };

  const handleChangeEmail = () => {
    setCurrentPassword('');
    setNewEmail(currentUser?.email || '');
    setShowChangeEmailModal(true);
  };

  const handleDeleteAccount = () => {
    setDeletePassword('');
    setShowDeleteAccountModal(true);
  };

  const submitChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    setIsProcessing(true);
    try {
      const result = await authService.changePassword(currentPassword, newPassword);
      if (result.success) {
        Alert.alert('Success', 'Password changed successfully', [
          { text: 'OK', onPress: () => setShowChangePasswordModal(false) }
        ]);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Error', result.error || 'Failed to change password');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to change password');
    } finally {
      setIsProcessing(false);
    }
  };

  const submitChangeEmail = async () => {
    if (!currentPassword || !newEmail) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    if (newEmail === currentUser?.email) {
      Alert.alert('Error', 'New email must be different from current email');
      return;
    }

    setIsProcessing(true);
    try {
      const result = await authService.changeEmail(newEmail, currentPassword);
      if (result.success) {
        Alert.alert(
          'Verification Email Sent',
          result.message || 'Please check your new email address and click the verification link to complete the change.',
          [{ text: 'OK', onPress: () => setShowChangeEmailModal(false) }]
        );
        setCurrentPassword('');
        setNewEmail('');
      } else {
        Alert.alert('Error', result.error || 'Failed to change email');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to change email');
    } finally {
      setIsProcessing(false);
    }
  };

  const submitDeleteAccount = async () => {
    if (!deletePassword) {
      Alert.alert('Error', 'Please enter your password to confirm account deletion');
      return;
    }

    Alert.alert(
      'Final Confirmation',
      'This action cannot be undone. All your data will be permanently deleted. Are you absolutely sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: async () => {
            setIsProcessing(true);
            try {
              const result = await authService.deleteAccount(deletePassword);
              if (result.success) {
                Alert.alert(
                  'Account Deleted',
                  'Your account has been permanently deleted. You will be signed out.',
                  [
                    {
                      text: 'OK',
                      onPress: () => {
                        setShowDeleteAccountModal(false);
                        // Navigation will be handled by auth state change
                      }
                    }
                  ]
                );
              } else {
                Alert.alert('Error', result.error || 'Failed to delete account');
              }
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete account');
            } finally {
              setIsProcessing(false);
            }
          }
        }
      ]
    );
  };

  const handleSendEmailVerification = async () => {
    try {
      const now = Date.now();
      if (lastVerificationSentAt && now - lastVerificationSentAt < 60_000) {
        const waitMs = 60_000 - (now - lastVerificationSentAt);
        Alert.alert('Please wait', `You can request another email in ${Math.ceil(waitMs / 1000)}s.`);
        return;
      }

      const result = await profileVerificationService.sendEmailVerification();
      
      if (result.success) {
        setLastVerificationSentAt(Date.now());
        Alert.alert(
          'Verification Email Sent',
          'Please check your email and click the verification link. After clicking the link, come back here and tap "Check Status".',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to send verification email');
      }
    } catch (error: any) {
      if (error?.code === 'auth/too-many-requests') {
        setLastVerificationSentAt(Date.now());
        Alert.alert('Too many attempts', 'You requested verification too many times. Please wait a minute and try again.');
      } else {
        Alert.alert('Error', 'Failed to send verification email. Please try again.');
      }
    }
  };

  const handleCheckEmailVerification = async () => {
    setCheckingEmailVerification(true);
    try {
      const isVerified = await profileVerificationService.checkEmailVerification();
      
      if (isVerified) {
        setEmailVerified(true);
        Alert.alert('Success', '✅ Email verified successfully! Your trust score has been updated.');
      } else {
        Alert.alert(
          'Not Verified Yet',
          'Email not verified. Please check your email and click the verification link.',
          [
            { text: 'OK' },
            { text: 'Resend Email', onPress: handleSendEmailVerification }
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to check verification status. Please try again.');
    } finally {
      setCheckingEmailVerification(false);
    }
  };

  const handlePhoneVerification = () => {
    Alert.alert(
      'Phone Verification',
      'Phone verification is handled during signup. If you need to update your phone number, please contact support.',
      [{ text: 'OK' }]
    );
  };

  const CollapsibleSectionHeader = ({
    title,
    subtitle,
    icon,
    isExpanded,
    onToggle,
    color = colors.primary,
    style
  }: {
    title: string;
    subtitle: string;
    icon: string;
    isExpanded: boolean;
    onToggle: () => void;
    color?: string;
    style?: object;
  }) => (
    <Pressable onPress={onToggle} accessibilityRole="button" accessibilityLabel={`${title}. ${isExpanded ? 'Collapse' : 'Expand'}`} style={[{ marginHorizontal: 16, marginBottom: 16 }, style]}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: color,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: color,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <AppIcon name={icon as any} size={18} color="white" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontWeight: '600',
              fontSize: 16,
              color: 'white'
            }}>
              {title}
            </Text>
            <Text style={{
              fontSize: 14,
              marginTop: 2,
              color: 'rgba(255,255,255,0.8)'
            }}>
              {subtitle}
            </Text>
          </View>
        </View>
        <AppIcon
          name={(isExpanded ? 'chevron-up' : 'chevron-down') as any}
          size={20}
          color="white"
        />
      </View>
    </Pressable>
  );

  return (
    <EnhancedPageLayout
      title="Account Settings"
      showTopBar={true}
      contentPadding={true}
    >
        {/* Account Information */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <CollapsibleSectionHeader
            title="Account Information"
            subtitle="Manage your profile and personal details"
            icon="person"
            isExpanded={expandedSections.account}
            onToggle={() => toggleSection('account')}
            color="#3B82F6"
          />
          
          {expandedSections.account && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16
                }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 24 }}>
                    {currentUser?.name?.charAt(0) || 'U'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 20,
                    fontWeight: '700',
                    color: colors.textPrimary,
                    marginBottom: 4
                  }}>
                    {currentUser?.name || 'User'}
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    color: colors.textSecondary
                  }}>
                    {currentUser?.email || 'user@example.com'}
                  </Text>
                </View>
                <AppIcon name={'chevron-forward' as any} size={16} color={colors.textTertiary} />
              </View>
              
              <Pressable
                style={({ pressed }) => [
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel="Edit My Space. Update your space and personal information"
                onPress={() => setShowEditProfileModal(true)}
              >
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <AppIcon name={'create' as any} size={18} color="#3B82F6" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.textPrimary
                  }}>
                    Edit My Space
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 2
                  }}>
                    Update your space and personal information
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
              </Pressable>
            </View>
          )}
        </Animated.View>

        {/* Profile Verification */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <CollapsibleSectionHeader
            title="Profile Verification"
            subtitle="Verify your email and phone to build trust"
            icon="shield-checkmark"
            isExpanded={expandedSections.verification}
            onToggle={() => toggleSection('verification')}
            color="#8B5CF6"
          />
          
          {expandedSections.verification && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 12
            }}>
              {/* Email Verification */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.border
              }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: emailVerified ? '#10B981' + '20' : colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons 
                    name={emailVerified ? "checkmark-circle" : "mail-outline"} 
                    size={20} 
                    color={emailVerified ? '#10B981' : '#8B5CF6'} 
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.textPrimary
                  }}>
                    Email Verification
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 2
                  }}>
                    {emailVerified ? 'Verified ✓' : 'Not verified - Verify to increase trust'}
                  </Text>
                </View>
                {!emailVerified && (
                  <Pressable
                    onPress={handleSendEmailVerification}
                    style={{
                      backgroundColor: '#8B5CF6',
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      borderRadius: 8,
                      marginRight: 8
                    }}
                  >
                    <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>
                      Send Email
                    </Text>
                  </Pressable>
                )}
                {!emailVerified && (
                  <Pressable
                    onPress={handleCheckEmailVerification}
                    disabled={checkingEmailVerification}
                    style={{
                      backgroundColor: colors.surfaceVariant,
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      borderRadius: 8
                    }}
                  >
                    {checkingEmailVerification ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '600' }}>
                        Check
                      </Text>
                    )}
                  </Pressable>
                )}
                {emailVerified && (
                  <AppIcon name={'checkmark-circle' as any} size={24} color="#10B981" />
                )}
              </View>

              {/* Phone Verification */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12
              }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: phoneVerified ? '#10B981' + '20' : colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons 
                    name={phoneVerified ? "checkmark-circle" : "call-outline"} 
                    size={20} 
                    color={phoneVerified ? '#10B981' : '#8B5CF6'} 
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.textPrimary
                  }}>
                    Phone Verification
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 2
                  }}>
                    {phoneVerified ? 'Verified ✓' : 'Verify during signup or update phone'}
                  </Text>
                </View>
                {phoneVerified && (
                  <AppIcon name={'checkmark-circle' as any} size={24} color="#10B981" />
                )}
              </View>

              {/* Benefits Info */}
              <View style={{
                marginTop: 12,
                padding: 12,
                backgroundColor: '#8B5CF6' + '10',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#8B5CF6' + '30'
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  <AppIcon name={'information-circle' as any} size={16} color="#8B5CF6" />
                  <Text style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: '#8B5CF6',
                    marginLeft: 6
                  }}>
                    Why verify?
                  </Text>
                </View>
                <View style={{ gap: 4 }}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    • Increase your trust score by +40 points
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    • Build confidence with roommates
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    • Get verified badge on your profile
                  </Text>
                </View>
              </View>
            </View>
          )}
        </Animated.View>

        {/* App Preferences */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <CollapsibleSectionHeader
            title="App Preferences"
            subtitle="Currency, language, and theme settings"
            icon="settings-outline"
            isExpanded={expandedSections.preferences || true}
            onToggle={() => toggleSection('preferences' as any)}
            color="#6366F1"
          />
          
          {(expandedSections.preferences !== false) && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 12
            }}>
              {[
                {
                  title: "Currency",
                  subtitle: `Default: ${currentUser?.preferences?.currency || 'USD'}`,
                  icon: "cash" as keyof typeof Ionicons.glyphMap,
                  color: "#6366F1",
                onPress: () => Alert.alert('Currency', 'Currency selector coming soon - use Edit My Space for now')
                },
                {
                  title: "Language",
                  subtitle: `Current: ${currentUser?.preferences?.language || 'English'}`,
                  icon: "language" as keyof typeof Ionicons.glyphMap,
                  color: "#6366F1",
                  onPress: () => Alert.alert('Language', 'Language selector coming soon')
                },
                {
                  title: "Theme",
                  subtitle: "Light or Dark mode",
                  icon: "contrast" as keyof typeof Ionicons.glyphMap,
                  color: "#6366F1",
                  onPress: () => Alert.alert('Theme', 'Theme selector coming soon - check main Settings')
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                  })}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. ${item.subtitle}`}
                  onPress={item.onPress}
                >
                  <View style={[
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                    },
                    index < array.length - 1 && {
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
                      <AppIcon name={item.icon as any} size={18} color={item.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: colors.textPrimary
                      }}>
                        {item.title}
                      </Text>
                      <Text style={{
                        fontSize: 12,
                        color: colors.textSecondary,
                        marginTop: 2
                      }}>
                        {item.subtitle}
                      </Text>
                    </View>
                    <AppIcon name={'chevron-forward' as any} size={16} color={colors.textTertiary} />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Security Settings */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <CollapsibleSectionHeader
            title="Security"
            subtitle="Protect your account with security settings"
            icon="lock-closed"
            isExpanded={expandedSections.security}
            onToggle={() => toggleSection('security')}
            color="#10B981"
          />
          
          {expandedSections.security && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Change Email",
                  subtitle: "Update your account email",
                  type: "button" as const,
                  icon: "mail" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981",
                  onPress: handleChangeEmail
                },
                {
                  title: "Change Password",
                  subtitle: "Update your account password",
                  type: "button" as const,
                  icon: "key" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981",
                  onPress: handleChangePassword
                },
                {
                  title: "Two-Factor Authentication",
                  subtitle: "Add an extra layer of security to your account",
                  type: "switch" as const,
                  icon: "shield" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981",
                  value: twoFactorEnabled,
                  onToggle: setTwoFactorEnabled
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                  })}
                  onPress={item.type === 'button' ? item.onPress : () => item.onToggle(!item.value)}
                >
                  <View style={[
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                    },
                    index < array.length - 1 && {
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
                    <AppIcon name={item.icon as any} size={18} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  {item.type === 'switch' && (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.border, true: item.color + '40' }}
                      thumbColor={item.value ? item.color : colors.textTertiary}
                    />
                  )}
                  {item.type === 'button' && (
                    <AppIcon name={'chevron-forward' as any} size={16} color={colors.textTertiary} />
                  )}
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Notification Preferences */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <CollapsibleSectionHeader
            title="Notification Preferences"
            subtitle="Control how you receive notifications"
            icon="notifications"
            isExpanded={expandedSections.notifications}
            onToggle={() => toggleSection('notifications')}
            color="#F59E0B"
          />
          
          {expandedSections.notifications && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Email Notifications",
                  subtitle: "Receive notifications via email",
                  type: "switch" as const,
                  icon: "mail" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B",
                  value: emailNotifications,
                  onToggle: setEmailNotifications
                },
                {
                  title: "SMS Notifications",
                  subtitle: "Receive notifications via text message",
                  type: "switch" as const,
                  icon: "phone-portrait" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B",
                  value: smsNotifications,
                  onToggle: setSmsNotifications
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                  })}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. ${item.subtitle}`}
                  onPress={() => item.onToggle(!item.value)}
                >
                  <View style={[
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                    },
                    index < array.length - 1 && {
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
                    <AppIcon name={item.icon as any} size={18} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <Switch
                    value={item.value}
                    onValueChange={item.onToggle}
                    trackColor={{ false: colors.border, true: item.color + '40' }}
                    thumbColor={item.value ? item.color : colors.textTertiary}
                  />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Data & Privacy */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <CollapsibleSectionHeader
            title="Data & Privacy"
            subtitle="Manage your data and privacy settings"
            icon="lock-closed"
            isExpanded={expandedSections.privacy}
            onToggle={() => toggleSection('privacy')}
            color="#8B5CF6"
          />
          
          {expandedSections.privacy && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Export Data",
                  subtitle: "Download a copy of your data",
                  type: "button" as const,
                  icon: "download" as keyof typeof Ionicons.glyphMap,
                  color: "#8B5CF6",
                  onPress: () => Alert.alert('Export Data', 'Data export functionality coming soon')
                },
                {
                  title: "Privacy Settings",
                  subtitle: "Control who can see your information",
                  type: "button" as const,
                  icon: "eye" as keyof typeof Ionicons.glyphMap,
                  color: "#8B5CF6",
                  onPress: () => navigation.navigate('Settings')
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                  })}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. ${item.subtitle}`}
                  onPress={item.onPress}
                >
                  <View style={[
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                    },
                    index < array.length - 1 && {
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
                    <AppIcon name={item.icon as any} size={18} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <AppIcon name={'chevron-forward' as any} size={16} color={colors.textTertiary} />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Danger Zone */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <CollapsibleSectionHeader
            title="Danger Zone"
            subtitle="Irreversible account actions"
            icon="warning"
            isExpanded={expandedSections.danger}
            onToggle={() => toggleSection('danger')}
            color="#EF4444"
          />
          
          {expandedSections.danger && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <Pressable
                style={({ pressed }) => [
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                  }
                ]}
                accessibilityRole="button"
                accessibilityLabel="Delete Account. Permanently delete your account and all associated data"
                onPress={handleDeleteAccount}
              >
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <AppIcon name={'trash' as any} size={18} color={colors.error} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.error
                  }}>
                    Delete Account
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 2
                  }}>
                    Permanently delete your account and all associated data
                  </Text>
                </View>
                <AppIcon name={'chevron-forward' as any} size={16} color={colors.textTertiary} />
              </Pressable>
            </View>
          )}
        </Animated.View>

      {/* Profile Edit Modal */}
      <EditMySpaceModal
        visible={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
        user={currentUser}
        onProfileUpdated={(updatedUser) => {
          console.log('Profile updated:', updatedUser.name);
          setShowEditProfileModal(false);
          Alert.alert('Success', 'Profile updated successfully!');
        }}
      />

      {/* Change Password Modal */}
      <Modal
        visible={showChangePasswordModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowChangePasswordModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}>
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 24,
            width: '100%',
            maxWidth: 400,
          }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: colors.text }}>
              Change Password
            </Text>
            
            <TextInput
              placeholder="Current Password"
              placeholderTextColor={colors.textSecondary}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                padding: 12,
                marginBottom: 12,
                color: colors.text,
              }}
            />
            
            <TextInput
              placeholder="New Password"
              placeholderTextColor={colors.textSecondary}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                padding: 12,
                marginBottom: 12,
                color: colors.text,
              }}
            />
            
            <TextInput
              placeholder="Confirm New Password"
              placeholderTextColor={colors.textSecondary}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                padding: 12,
                marginBottom: 20,
                color: colors.text,
              }}
            />
            
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={() => setShowChangePasswordModal(false)}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: colors.text }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={submitChangePassword}
                disabled={isProcessing}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  opacity: isProcessing ? 0.6 : 1,
                }}
              >
                {isProcessing ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={{ color: 'white', fontWeight: '600' }}>Change Password</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Email Modal */}
      <Modal
        visible={showChangeEmailModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowChangeEmailModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}>
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 24,
            width: '100%',
            maxWidth: 400,
          }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: colors.text }}>
              Change Email
            </Text>
            
            <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 12 }}>
              Current: {currentUser?.email}
            </Text>
            
            <TextInput
              placeholder="New Email Address"
              placeholderTextColor={colors.textSecondary}
              value={newEmail}
              onChangeText={setNewEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                padding: 12,
                marginBottom: 12,
                color: colors.text,
              }}
            />
            
            <TextInput
              placeholder="Current Password"
              placeholderTextColor={colors.textSecondary}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                padding: 12,
                marginBottom: 20,
                color: colors.text,
              }}
            />
            
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={() => setShowChangeEmailModal(false)}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: colors.text }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={submitChangeEmail}
                disabled={isProcessing}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  opacity: isProcessing ? 0.6 : 1,
                }}
              >
                {isProcessing ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={{ color: 'white', fontWeight: '600' }}>Change Email</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        visible={showDeleteAccountModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDeleteAccountModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}>
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 24,
            width: '100%',
            maxWidth: 400,
          }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 12, color: '#EF4444' }}>
              Delete Account
            </Text>
            
            <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 20 }}>
              This action cannot be undone. All your data will be permanently deleted. Please enter your password to confirm.
            </Text>
            
            <TextInput
              placeholder="Enter Password"
              placeholderTextColor={colors.textSecondary}
              value={deletePassword}
              onChangeText={setDeletePassword}
              secureTextEntry
              style={{
                borderWidth: 1,
                borderColor: '#EF4444',
                borderRadius: 8,
                padding: 12,
                marginBottom: 20,
                color: colors.text,
              }}
            />
            
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={() => setShowDeleteAccountModal(false)}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: colors.text }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={submitDeleteAccount}
                disabled={isProcessing}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: '#EF4444',
                  alignItems: 'center',
                  opacity: isProcessing ? 0.6 : 1,
                }}
              >
                {isProcessing ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={{ color: 'white', fontWeight: '600' }}>Delete Account</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </EnhancedPageLayout>
  );
}