import React, { useState } from 'react';
import { View, Text, Pressable, Alert, ScrollView, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import { BoldActionButton, BoldMetricCard } from '../components/UIComponents';
import { useNavigation } from '@react-navigation/native';

export default function SecuritySettingsScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [twoFA, setTwoFA] = useState(true);
  const [biometricAuth, setBiometricAuth] = useState(false);
  const [loginNotifications, setLoginNotifications] = useState(true);
  
  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    authentication: true,
    sessions: true,
    privacy: true,
    data: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };
  
  const sessions = [
    { 
      id: 'this', 
      device: 'This device', 
      lastActive: 'Just now',
      icon: 'phone-portrait' as keyof typeof Ionicons.glyphMap,
      isCurrent: true
    }, 
    { 
      id: 'other', 
      device: 'Pixel 7', 
      lastActive: '2 days ago',
      icon: 'phone-portrait' as keyof typeof Ionicons.glyphMap,
      isCurrent: false
    }
  ];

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
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background
    }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="Security"
        subtitle="Protect your account and data"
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
        {/* Authentication Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
          title="Authentication"
            subtitle="Secure your account with additional verification"
          icon="shield-checkmark"
            isExpanded={expandedSections.authentication}
            onToggle={() => toggleSection('authentication')}
            color="#10B981"
          />
          
          {expandedSections.authentication && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Two-Factor Authentication",
                  subtitle: "Add an extra layer of security to your account",
                  value: twoFA,
                  onToggle: setTwoFA,
                  type: "switch" as const,
                  icon: "key" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
                },
                {
                  title: "Biometric Authentication",
                  subtitle: "Use fingerprint or face ID to sign in",
                  value: biometricAuth,
                  onToggle: setBiometricAuth,
                  type: "switch" as const,
                  icon: "finger-print" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
                },
                {
                  title: "Login Notifications",
                  subtitle: "Get notified of new sign-ins to your account",
                  value: loginNotifications,
                  onToggle: setLoginNotifications,
                  type: "switch" as const,
                  icon: "notifications" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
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
                  {item.type === 'switch' && (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.border, true: item.color + '40' }}
                      thumbColor={item.value ? item.color : colors.textTertiary}
                    />
                  )}
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Active Sessions Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Active Sessions"
            subtitle="Manage your active device sessions"
            icon="phone-portrait"
            isExpanded={expandedSections.sessions}
            onToggle={() => toggleSection('sessions')}
            color="#3B82F6"
          />
          
          {expandedSections.sessions && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
          {sessions.map((session, index) => (
                <View
                  key={session.id}
                  style={[
                    {
              flexDirection: 'row', 
              alignItems: 'center', 
              paddingVertical: 12, 
                    },
                    index < sessions.length - 1 && {
              borderBottomWidth: 1, 
                      borderBottomColor: colors.border,
                    }
                  ]}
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
                    <Ionicons name={session.icon} size={18} color="#3B82F6" />
                </View>
                <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ 
                        fontSize: 14,
                        fontWeight: '600',
                    color: colors.textPrimary 
                  }}>
                    {session.device}
                      </Text>
                    {session.isCurrent && (
                        <View style={{
                        marginLeft: 8, 
                        paddingHorizontal: 8, 
                          paddingVertical: 2,
                        borderRadius: 12,
                          backgroundColor: '#3B82F6' + '20',
                        }}>
                          <Text style={{
                            fontSize: 10,
                            fontWeight: '500',
                            color: '#3B82F6'
                      }}>
                        Current
                      </Text>
                        </View>
                    )}
                    </View>
                  <Text style={{ 
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2
                  }}>
                    Last active: {session.lastActive}
                  </Text>
                </View>
              {!session.isCurrent && (
                <Pressable
                  onPress={() => Alert.alert(
                    'Sign out session', 
                    `Are you sure you want to sign out from ${session.device}?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { 
                        text: 'Sign out', 
                        style: 'destructive',
                        onPress: () => Alert.alert('Success', `Signed out from ${session.device}`)
                      }
                    ]
                  )}
                  style={{ 
                    paddingHorizontal: 12, 
                        paddingVertical: 6, 
                    borderRadius: 12,
                    backgroundColor: colors.error + '20' 
                  }}
                >
                  <Text style={{ 
                    fontSize: 12, 
                    fontWeight: '500', 
                    color: colors.error 
                  }}>
                    Sign out
                  </Text>
                </Pressable>
              )}
            </View>
          ))}
            </View>
          )}
        </Animated.View>

        {/* Security Options Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
          title="Security Options"
            subtitle="Additional security settings and preferences"
          icon="settings"
            isExpanded={expandedSections.privacy}
            onToggle={() => toggleSection('privacy')}
            color="#F59E0B"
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
                  title: "Change Password",
                  subtitle: "Update your account password",
                  type: "button" as const,
                  icon: "key-outline" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B"
                },
                {
                  title: "Security Questions",
                  subtitle: "Set up security questions for account recovery",
                  type: "button" as const,
                  icon: "help-circle-outline" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B"
                },
                {
                  title: "Trusted Devices",
                  subtitle: "Manage devices that can access your account",
                  type: "button" as const,
                  icon: "phone-portrait-outline" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B"
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                  })}
                  onPress={() => Alert.alert('Coming Soon', `${item.title} feature will be available soon.`)}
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

        {/* Data & Privacy Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Data & Privacy"
            subtitle="Control your data and privacy settings"
            icon="shield-outline"
            isExpanded={expandedSections.data}
            onToggle={() => toggleSection('data')}
            color="#EF4444"
          />
          
          {expandedSections.data && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Download My Data",
                  subtitle: "Export all your data in a portable format",
                  type: "button" as const,
                  icon: "download-outline" as keyof typeof Ionicons.glyphMap,
                  color: "#EF4444"
                },
                {
                  title: "Delete Account",
                  subtitle: "Permanently delete your account and all data",
                  type: "button" as const,
                  icon: "trash-outline" as keyof typeof Ionicons.glyphMap,
                  color: colors.error,
                  isDestructive: true
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? colors.ripple : 'transparent',
                  })}
                  onPress={() => Alert.alert('Coming Soon', `${item.title} feature will be available soon.`)}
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
                      color: item.isDestructive ? colors.error : colors.textPrimary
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
      </ScrollView>
    </View>
  );
}