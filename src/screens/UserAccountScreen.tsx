import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, Switch, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp } from 'react-native-reanimated';

type NavigationProps = {
  navigate: (screen: string, params?: object) => void;
  goBack: () => void;
};

export default function UserAccountScreen() {
  const navigation = useNavigation<NavigationProps>();
  const { colors } = useTheme();
  const { currentUser } = useUserStore();
  
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    account: true,
    security: true,
    notifications: true,
    privacy: true,
    danger: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleChangePassword = () => {
    Alert.alert('Change Password', 'Password change functionality coming soon');
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => Alert.alert('Account Deletion', 'Account deletion functionality coming soon')
        }
      ]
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
    icon: keyof typeof Ionicons.glyphMap;
    isExpanded: boolean;
    onToggle: () => void;
    color?: string;
    style?: object;
  }) => (
    <Pressable onPress={onToggle} style={[{ marginHorizontal: 16, marginBottom: 16 }, style]}>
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
            <Ionicons name={icon} size={18} color="white" />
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
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={20}
          color="white"
        />
      </View>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="Account Settings"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />
      
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Account Information */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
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
                <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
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
                onPress={() => navigation.navigate('UserProfile', { userId: currentUser?.id })}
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
                  <Ionicons name="create" size={18} color="#3B82F6" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.textPrimary
                  }}>
                    Edit Profile
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 2
                  }}>
                    Update your personal information
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
              </Pressable>
            </View>
          )}
        </Animated.View>

        {/* Security Settings */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Security"
            subtitle="Protect your account with security settings"
            icon="shield-checkmark"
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
                    <Ionicons name={item.icon} size={18} color={item.color} />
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
                    <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                  )}
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Notification Preferences */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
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
                    <Ionicons name={item.icon} size={18} color={item.color} />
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
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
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
                    <Ionicons name={item.icon} size={18} color={item.color} />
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
                  <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Danger Zone */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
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
                  <Ionicons name="trash" size={18} color={colors.error} />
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
                <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
              </Pressable>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}