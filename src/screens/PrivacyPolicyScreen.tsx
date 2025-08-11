import React from 'react';
import { View, Text, ScrollView, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function PrivacyPolicyScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const PrivacySection = ({ 
    title, 
    icon, 
    children, 
    color = colors.primary 
  }: {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    children: React.ReactNode;
    color?: string;
  }) => (
    <Animated.View 
      entering={FadeInUp}
      className="mb-4"
      style={{ backgroundColor: colors.surface, borderRadius: 16 }}
    >
      <View className="p-4 flex-row items-center">
        <View 
          className="w-10 h-10 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: color + '20' }}
        >
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
          {title}
        </Text>
      </View>
      
      <View className="px-4 pb-4">
        {children}
      </View>
    </Animated.View>
  );

  const PolicyItem = ({ 
    title, 
    description 
  }: {
    title: string;
    description: string;
  }) => (
    <View className="py-3 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
      <Text className="font-medium mb-2" style={{ color: colors.textPrimary }}>
        {title}
      </Text>
      <Text className="text-sm leading-5" style={{ color: colors.textSecondary }}>
        {description}
      </Text>
    </View>
  );

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background,
      paddingTop: insets.top 
    }}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <Pressable 
          onPress={() => {/* navigation.goBack() */}} 
          className="mr-4 p-2 rounded-full"
          style={{ backgroundColor: colors.surface }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
            Privacy Policy
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            How we handle your data
          </Text>
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Data Collection */}
        <PrivacySection
          title="Data Collection"
          icon="shield-checkmark"
          color={colors.success}
        >
          <PolicyItem
            title="What We Collect"
            description="We collect information you provide directly to us, such as when you create an account, add expenses, or interact with other users. This includes your name, email, phone number, and financial information."
          />
          
          <PolicyItem
            title="How We Use It"
            description="Your data is used to provide core app functionality like expense splitting, chore management, and community features. We also use it to improve our services and ensure security."
          />
          
          <PolicyItem
            title="Data Sharing"
            description="We do not sell your personal information. Data is only shared with other users when you explicitly choose to split expenses or participate in group activities."
          />
        </PrivacySection>

        {/* Privacy Controls */}
        <PrivacySection
          title="Privacy Controls"
          icon="settings"
          color={colors.primary}
        >
          <PolicyItem
            title="Profile Visibility"
            description="You control who can see your profile information, expenses, and activity. Use Privacy Settings to customize your visibility preferences."
          />
          
          <PolicyItem
            title="Data Export"
            description="You can export your data at any time through the Settings menu. This includes all your expenses, chores, and account information."
          />
          
          <PolicyItem
            title="Account Deletion"
            description="You can delete your account at any time. This will permanently remove all your data from our systems."
          />
        </PrivacySection>

        {/* Security Measures */}
        <PrivacySection
          title="Security Measures"
          icon="lock-closed"
          color={colors.secondary}
        >
          <PolicyItem
            title="Encryption"
            description="All data is encrypted in transit and at rest using industry-standard encryption protocols. Your financial information is never stored in plain text."
          />
          
          <PolicyItem
            title="Access Controls"
            description="We implement strict access controls and regularly audit our systems to ensure only authorized personnel can access user data."
          />
          
          <PolicyItem
            title="Two-Factor Authentication"
            description="We support 2FA to add an extra layer of security to your account. Enable this feature in your Security Settings."
          />
        </PrivacySection>

        {/* Third-Party Services */}
        <PrivacySection
          title="Third-Party Services"
          icon="globe"
          color={colors.accent}
        >
          <PolicyItem
            title="Payment Processors"
            description="When you make payments, we use secure third-party payment processors. These services have their own privacy policies and security measures."
          />
          
          <PolicyItem
            title="Analytics"
            description="We use analytics services to understand how our app is used and improve user experience. This data is anonymized and cannot identify individual users."
          />
          
          <PolicyItem
            title="Cloud Storage"
            description="Your data is stored on secure cloud infrastructure provided by trusted providers with robust security measures."
          />
        </PrivacySection>

        {/* Your Rights */}
        <PrivacySection
          title="Your Rights"
          icon="person"
          color={colors.warning}
        >
          <PolicyItem
            title="Access & Correction"
            description="You have the right to access, correct, or update your personal information at any time through your account settings."
          />
          
          <PolicyItem
            title="Data Portability"
            description="You can request a copy of your data in a portable format. This allows you to transfer your information to other services."
          />
          
          <PolicyItem
            title="Complaints"
            description="If you have concerns about how we handle your data, you can contact our privacy team or file a complaint with relevant authorities."
          />
        </PrivacySection>

        {/* Contact Information */}
        <PrivacySection
          title="Contact Information"
          icon="mail"
          color={colors.info}
        >
          <View className="py-3">
            <Text className="font-medium mb-2" style={{ color: colors.textPrimary }}>
              Privacy Team
            </Text>
            <Text className="text-sm leading-5 mb-3" style={{ color: colors.textSecondary }}>
              If you have questions about this privacy policy or how we handle your data, please contact us:
            </Text>
            
            <Pressable
              onPress={() => Linking.openURL('mailto:privacy@billchop.com')}
              className="flex-row items-center py-2"
            >
              <Ionicons name="mail" size={16} color={colors.info} style={{ marginRight: 8 }} />
              <Text className="text-sm" style={{ color: colors.info }}>
                privacy@billchop.com
              </Text>
            </Pressable>
            
            <Pressable
              onPress={() => Linking.openURL('https://billchop.com/privacy')}
              className="flex-row items-center py-2"
            >
              <Ionicons name="globe" size={16} color={colors.info} style={{ marginRight: 8 }} />
              <Text className="text-sm" style={{ color: colors.info }}>
                billchop.com/privacy
              </Text>
            </Pressable>
          </View>
        </PrivacySection>

        {/* Policy Updates */}
        <PrivacySection
          title="Policy Updates"
          icon="refresh"
          color={colors.textSecondary}
        >
          <View className="py-3">
            <Text className="text-sm leading-5" style={{ color: colors.textSecondary }}>
              We may update this privacy policy from time to time. We will notify you of any material changes via email or in-app notifications. Your continued use of the app after such changes constitutes acceptance of the updated policy.
            </Text>
            
            <Text className="text-sm mt-3" style={{ color: colors.textTertiary }}>
              Last updated: {new Date().toLocaleDateString()}
            </Text>
          </View>
        </PrivacySection>
      </ScrollView>
    </View>
  );
}