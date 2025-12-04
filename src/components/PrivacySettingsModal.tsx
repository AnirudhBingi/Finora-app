import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { settingsService, PrivacySettings } from '../services/SettingsService';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BoldCard, BoldActionButton, BoldMetricCard } from './UIComponents';

interface PrivacySettingsModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
}

export default function PrivacySettingsModal({
  visible,
  onClose,
  userId,
}: PrivacySettingsModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  
  const [settings, setSettings] = useState<PrivacySettings>({
    shareExpenses: true,
    shareChores: true,
    shareBudgets: false,
    allowFriendRequests: true,
    showOnlineStatus: true,
    showInCommunityDirectory: true,
    allowSearchByEmailName: true,
  });
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      loadPrivacySettings();
    }
  }, [visible]);

  const loadPrivacySettings = async () => {
    try {
      const privacySettings = await settingsService.getPrivacySettings(userId);
      setSettings(privacySettings);
    } catch (error) {
      console.error('Error loading privacy settings:', error);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const success = await settingsService.updatePrivacySettings(userId, settings);
      
      if (success) {
        Alert.alert('Success', 'Privacy settings updated successfully!');
        onClose();
      } else {
        Alert.alert('Error', 'Failed to update privacy settings. Please try again.');
      }
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (loading) return;
    loadPrivacySettings(); // Reset to original values
    onClose();
  };

  if (initialLoading) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
        <View style={{ 
          flex: 1, 
          backgroundColor: colors.background,
          paddingTop: insets.top 
        }}>
          <View style={{ 
            flex: 1, 
            justifyContent: 'center', 
            alignItems: 'center' 
          }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ 
              marginTop: 16, 
              color: colors.textSecondary 
            }}>
              Loading privacy settings...
            </Text>
          </View>
        </View>
      </Modal>
    );
  }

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
              Privacy Settings
            </Text>
            <Text style={{ 
              fontSize: 14, 
              marginTop: 2, 
              color: colors.textSecondary 
            }}>
              Control who can see your information
            </Text>
          </View>
          <BoldActionButton
            title={loading ? "Saving..." : "Save"}
            icon="checkmark"
            variant="primary"
            size="small"
            onPress={handleSave}
            disabled={loading}
          />
        </View>

        <ScrollView 
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Sharing Preferences */}
          <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View 
                  style={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: 20, 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    marginRight: 12,
                    backgroundColor: colors.surfaceVariant
                  }}
                >
                  <Ionicons name="share-social" size={20} color="#3B82F6" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ 
                    fontSize: 16, 
                    fontWeight: '600', 
                    color: colors.textPrimary 
                  }}>
                    Sharing Preferences
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    marginTop: 2, 
                    color: colors.textSecondary 
                  }}>
                    Control what information you share
                  </Text>
                </View>
              </View>
              
              {[
                {
                  title: "Share Expenses",
                  description: "Allow friends to see your expenses",
                  value: settings.shareExpenses,
                  onToggle: (value: boolean) => setSettings(prev => ({ ...prev, shareExpenses: value })),
                  icon: "receipt" as keyof typeof Ionicons.glyphMap,
                  color: "#3B82F6"
                },
                {
                  title: "Share Chores",
                  description: "Show your chores to group members",
                  value: settings.shareChores,
                  onToggle: (value: boolean) => setSettings(prev => ({ ...prev, shareChores: value })),
                  icon: "checkmark-circle" as keyof typeof Ionicons.glyphMap,
                  color: "#3B82F6"
                },
                {
                  title: "Share Budgets",
                  description: "Display your budget information",
                  value: settings.shareBudgets,
                  onToggle: (value: boolean) => setSettings(prev => ({ ...prev, shareBudgets: value })),
                  icon: "wallet" as keyof typeof Ionicons.glyphMap,
                  color: "#3B82F6"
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
                      {item.description}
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
          </Animated.View>

          {/* Social Preferences */}
          <Animated.View entering={FadeInUp.delay(100)} style={{ marginTop: 32 }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View 
                  style={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: 20, 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    marginRight: 12,
                    backgroundColor: colors.surfaceVariant
                  }}
                >
                  <Ionicons name="people" size={20} color="#10B981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ 
                    fontSize: 16, 
                    fontWeight: '600', 
                    color: colors.textPrimary 
                  }}>
                    Social Preferences
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    marginTop: 2, 
                    color: colors.textSecondary 
                  }}>
                    Control your social visibility
                  </Text>
                </View>
              </View>
              
              {[
                {
                  title: "Allow Friend Requests",
                  description: "Let others send you friend requests",
                  value: settings.allowFriendRequests,
                  onToggle: (value: boolean) => setSettings(prev => ({ ...prev, allowFriendRequests: value })),
                  icon: "person-add" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
                },
                {
                  title: "Show Online Status",
                  description: "Display when you're active",
                  value: settings.showOnlineStatus,
                  onToggle: (value: boolean) => setSettings(prev => ({ ...prev, showOnlineStatus: value })),
                  icon: "radio-button-on" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
                },
                {
                  title: "Show in Community Directory",
                  description: "Appear in community searches",
                  value: settings.showInCommunityDirectory,
                  onToggle: (value: boolean) => setSettings(prev => ({ ...prev, showInCommunityDirectory: value })),
                  icon: "search" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
                },
                {
                  title: "Search by Email/Name",
                  description: "Allow others to find you",
                  value: settings.allowSearchByEmailName,
                  onToggle: (value: boolean) => setSettings(prev => ({ ...prev, allowSearchByEmailName: value })),
                  icon: "at" as keyof typeof Ionicons.glyphMap,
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
                      {item.description}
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
          </Animated.View>

          {/* Information */}
          <Animated.View entering={FadeInUp.delay(200)} style={{ marginTop: 32 }}>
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
                  <Ionicons 
                    name="information-circle" 
                    size={18} 
                    color={colors.info} 
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ 
                    fontWeight: '600', 
                    color: colors.textPrimary,
                    fontSize: 14
                  }}>
                    Privacy Note
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    marginTop: 4, 
                    color: colors.textSecondary,
                    lineHeight: 16
                  }}>
                    These settings control how much information is visible to other users. You can change these at any time.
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