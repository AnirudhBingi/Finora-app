import React from 'react';
import { View, Text, Pressable, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { User } from '../types';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface EnhancedContactCardProps {
  userId: string;
  userName: string;
  userEmail?: string;
  userPhone?: string;
  showEmail?: boolean;
  showPhone?: boolean;
  preferredContactMethod?: 'message' | 'email' | 'phone';
}

export default function EnhancedContactCard({
  userId,
  userName,
  userEmail,
  userPhone,
  showEmail = false,
  showPhone = false,
  preferredContactMethod = 'message'
}: EnhancedContactCardProps) {
  const navigation = useNavigation();
  const { colors } = useTheme();

  const handleMessage = () => {
    try {
      (navigation as any).navigate('Chat', { otherUserId: userId });
    } catch (error) {
      Alert.alert('Error', 'Unable to open chat. Please try again.');
    }
  };

  const handleEmail = () => {
    if (!userEmail) {
      Alert.alert('No Email', 'Email address not available');
      return;
    }
    
    const subject = `Inquiry about your listing`;
    const emailUrl = `mailto:${userEmail}?subject=${encodeURIComponent(subject)}`;
    
    Linking.canOpenURL(emailUrl)
      .then(supported => {
        if (supported) {
          Linking.openURL(emailUrl);
        } else {
          Alert.alert('Error', 'Unable to open email client');
        }
      })
      .catch(() => Alert.alert('Error', 'Unable to send email'));
  };

  const handlePhone = () => {
    if (!userPhone) {
      Alert.alert('No Phone', 'Phone number not available');
      return;
    }

    Alert.alert(
      'Contact via Phone',
      `Choose how to contact ${userName}:`,
      [
        {
          text: 'Call',
          onPress: () => {
            const phoneUrl = `tel:${userPhone}`;
            Linking.openURL(phoneUrl).catch(() => 
              Alert.alert('Error', 'Unable to make call')
            );
          }
        },
        {
          text: 'SMS',
          onPress: () => {
            const smsUrl = `sms:${userPhone}`;
            Linking.openURL(smsUrl).catch(() => 
              Alert.alert('Error', 'Unable to send SMS')
            );
          }
        },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  // Determine available contact methods
  const availableMethodsCount = [
    true, // Message always available
    showEmail && userEmail,
    showPhone && userPhone
  ].filter(Boolean).length;

  if (availableMethodsCount === 0) {
    return null; // No contact methods available
  }

  const contactMethods = [
    {
      id: 'message',
      icon: 'chatbubble-ellipses',
      label: 'Message',
      sublabel: 'Instant in-app chat',
      color: colors.accent,
      available: true,
      isPreferred: preferredContactMethod === 'message',
      onPress: handleMessage
    },
    {
      id: 'email',
      icon: 'mail',
      label: 'Email',
      sublabel: userEmail || 'Not available',
      color: '#3B82F6',
      available: showEmail && !!userEmail,
      isPreferred: preferredContactMethod === 'email',
      onPress: handleEmail
    },
    {
      id: 'phone',
      icon: 'call',
      label: 'Phone',
      sublabel: userPhone || 'Not available',
      color: '#10B981',
      available: showPhone && !!userPhone,
      isPreferred: preferredContactMethod === 'phone',
      onPress: handlePhone
    }
  ].filter(method => method.available);

  return (
    <Animated.View entering={FadeInUp.delay(300)}>
      <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
        {/* Section Header */}
        <View style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          gap: 8,
          marginBottom: 12
        }}>
          <Ionicons name="paper-plane" size={18} color={colors.primary} />
          <Text style={{
            fontSize: 16,
            fontWeight: '700',
            color: colors.textPrimary,
          }}>
            Contact Options
          </Text>
        </View>

        {/* Contact Methods */}
        <View style={{ 
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 16,
          gap: 12
        }}>
          {contactMethods.map((method, index) => (
            <Pressable
              key={method.id}
              onPress={method.onPress}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                padding: 14,
                backgroundColor: pressed ? colors.ripple : colors.surfaceVariant,
                borderRadius: 12,
                borderWidth: method.isPreferred ? 2 : 1,
                borderColor: method.isPreferred ? method.color : colors.border,
              })}
            >
              {/* Icon */}
              <View style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: method.color + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12
              }}>
                <Ionicons name={method.icon as any} size={20} color={method.color} />
              </View>

              {/* Info */}
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{
                    fontSize: 15,
                    fontWeight: '600',
                    color: colors.textPrimary
                  }}>
                    {method.label}
                  </Text>
                  {method.isPreferred && (
                    <View style={{
                      backgroundColor: method.color + '20',
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 6
                    }}>
                      <Text style={{
                        fontSize: 9,
                        fontWeight: '600',
                        color: method.color,
                        textTransform: 'uppercase'
                      }}>
                        Preferred
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginTop: 2
                }}>
                  {method.sublabel}
                </Text>
              </View>

              {/* Arrow */}
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            </Pressable>
          ))}

          {/* Privacy Note */}
          <View style={{
            backgroundColor: colors.info + '10',
            padding: 12,
            borderRadius: 10,
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 8,
            marginTop: 4
          }}>
            <Ionicons name="information-circle" size={16} color={colors.info} style={{ marginTop: 2 }} />
            <Text style={{
              fontSize: 11,
              color: colors.info,
              flex: 1,
              lineHeight: 16
            }}>
              We recommend using in-app messaging to protect your privacy. Personal contact details are only shared if the user allows it.
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

