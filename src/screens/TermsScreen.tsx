import React from 'react';
import { View, Text, ScrollView, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function TermsScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const TermsSection = ({ 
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

  const TermsItem = ({ 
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
            Terms of Service
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            Your agreement with BillChop
          </Text>
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Acceptance of Terms */}
        <TermsSection
          title="Acceptance of Terms"
          icon="checkmark-circle"
          color={colors.success}
        >
          <TermsItem
            title="Agreement to Terms"
            description="By accessing and using BillChop, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service."
          />
          
          <TermsItem
            title="Modifications to Terms"
            description="We reserve the right to modify these terms at any time. We will notify users of any material changes via email or in-app notifications. Continued use constitutes acceptance of modified terms."
          />
          
          <TermsItem
            title="Eligibility"
            description="You must be at least 13 years old to use BillChop. If you are under 18, you must have parental or guardian consent to use our services."
          />
        </TermsSection>

        {/* Service Description */}
        <TermsSection
          title="Service Description"
          icon="apps"
          color={colors.primary}
        >
          <TermsItem
            title="What We Provide"
            description="BillChop is a financial management and social platform that helps users split expenses, manage chores, and build community connections. Our services include expense tracking, group management, and social features."
          />
          
          <TermsItem
            title="Service Availability"
            description="We strive to maintain high service availability but cannot guarantee uninterrupted access. We may temporarily suspend services for maintenance, updates, or other operational reasons."
          />
          
          <TermsItem
            title="Third-Party Services"
            description="Our app may integrate with third-party services for payments, analytics, and other functionality. These services are subject to their own terms and privacy policies."
          />
        </TermsSection>

        {/* User Responsibilities */}
        <TermsSection
          title="User Responsibilities"
          icon="person"
          color={colors.secondary}
        >
          <TermsItem
            title="Account Security"
            description="You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. Notify us immediately of any unauthorized use."
          />
          
          <TermsItem
            title="Acceptable Use"
            description="You agree to use BillChop only for lawful purposes and in accordance with these terms. You must not use the service to violate any laws, infringe on others' rights, or engage in harmful activities."
          />
          
          <TermsItem
            title="Content Standards"
            description="You are responsible for all content you post, share, or transmit through our platform. Content must be accurate, appropriate, and not violate community guidelines or applicable laws."
          />
          
          <TermsItem
            title="Financial Responsibility"
            description="While we provide tools for expense tracking and splitting, we are not responsible for financial decisions made by users. Users are responsible for their own financial obligations and disputes."
          />
        </TermsSection>

        {/* Prohibited Activities */}
        <TermsSection
          title="Prohibited Activities"
          icon="close-circle"
          color={colors.error}
        >
          <TermsItem
            title="Illegal Activities"
            description="You may not use our service for any illegal purposes, including but not limited to fraud, money laundering, or other criminal activities."
          />
          
          <TermsItem
            title="Harassment & Abuse"
            description="Harassment, bullying, or abusive behavior towards other users is strictly prohibited. This includes threats, hate speech, and discriminatory content."
          />
          
          <TermsItem
            title="Spam & Misuse"
            description="You may not send spam, unsolicited messages, or use automated systems to access our services. Commercial use without permission is not allowed."
          />
          
          <TermsItem
            title="System Interference"
            description="Attempting to interfere with, disrupt, or gain unauthorized access to our systems, servers, or networks is strictly prohibited."
          />
        </TermsSection>

        {/* Intellectual Property */}
        <TermsSection
          title="Intellectual Property"
          icon="document-text"
          color={colors.accent}
        >
          <TermsItem
            title="Our Rights"
            description="BillChop and its original content, features, and functionality are owned by us and are protected by international copyright, trademark, patent, trade secret, and other intellectual property laws."
          />
          
          <TermsItem
            title="Your Content"
            description="You retain ownership of content you create and share. By using our service, you grant us a license to use, store, and display your content as necessary to provide our services."
          />
          
          <TermsItem
            title="License to Use"
            description="We grant you a limited, non-exclusive, non-transferable license to use BillChop for personal, non-commercial purposes in accordance with these terms."
          />
        </TermsSection>

        {/* Privacy & Data */}
        <TermsSection
          title="Privacy & Data"
          icon="shield"
          color={colors.info}
        >
          <TermsItem
            title="Data Collection"
            description="We collect and process personal data as described in our Privacy Policy. By using our service, you consent to such collection and processing."
          />
          
          <TermsItem
            title="Data Sharing"
            description="We may share your information with other users when you participate in group activities, or with third parties as described in our Privacy Policy."
          />
          
          <TermsItem
            title="Data Retention"
            description="We retain your data for as long as necessary to provide our services and comply with legal obligations. You may request deletion of your data at any time."
          />
        </TermsSection>

        {/* Limitation of Liability */}
        <TermsSection
          title="Limitation of Liability"
          icon="warning"
          color={colors.warning}
        >
          <TermsItem
            title="Service Limitations"
            description="BillChop is provided 'as is' without warranties of any kind. We are not liable for any damages arising from your use of our services, including but not limited to financial losses."
          />
          
          <TermsItem
            title="Maximum Liability"
            description="Our total liability to you for any claims arising from these terms or your use of our services shall not exceed the amount you paid us in the 12 months preceding the claim."
          />
          
          <TermsItem
            title="Force Majeure"
            description="We are not liable for any failure to perform due to circumstances beyond our reasonable control, including natural disasters, government actions, or technical failures."
          />
        </TermsSection>

        {/* Termination */}
        <TermsSection
          title="Termination"
          icon="close"
          color={colors.textSecondary}
        >
          <TermsItem
            title="Your Right to Terminate"
            description="You may terminate your account at any time by deleting it through the app settings or contacting our support team."
          />
          
          <TermsItem
            title="Our Right to Terminate"
            description="We may terminate or suspend your account if you violate these terms, engage in fraudulent activity, or for other legitimate business reasons."
          />
          
          <TermsItem
            title="Effect of Termination"
            description="Upon termination, your right to use our services ceases immediately. We may retain certain information as required by law or for legitimate business purposes."
          />
        </TermsSection>

        {/* Contact Information */}
        <TermsSection
          title="Contact Information"
          icon="mail"
          color={colors.success}
        >
          <View className="py-3">
            <Text className="font-medium mb-2" style={{ color: colors.textPrimary }}>
              Legal Team
            </Text>
            <Text className="text-sm leading-5 mb-3" style={{ color: colors.textSecondary }}>
              If you have questions about these terms of service, please contact us:
            </Text>
            
            <Pressable
              onPress={() => Linking.openURL('mailto:legal@billchop.com')}
              className="flex-row items-center py-2"
            >
              <Ionicons name="mail" size={16} color={colors.success} style={{ marginRight: 8 }} />
              <Text className="text-sm" style={{ color: colors.success }}>
                legal@billchop.com
              </Text>
            </Pressable>
            
            <Pressable
              onPress={() => Linking.openURL('https://billchop.com/terms')}
              className="flex-row items-center py-2"
            >
              <Ionicons name="globe" size={16} color={colors.success} style={{ marginRight: 8 }} />
              <Text className="text-sm" style={{ color: colors.success }}>
                billchop.com/terms
              </Text>
            </Pressable>
          </View>
        </TermsSection>

        {/* Effective Date */}
        <TermsSection
          title="Effective Date"
          icon="calendar"
          color={colors.textTertiary}
        >
          <View className="py-3">
            <Text className="text-sm leading-5" style={{ color: colors.textSecondary }}>
              These terms of service are effective as of the date shown below and will remain in effect until modified or terminated.
            </Text>
            
            <Text className="text-sm mt-3" style={{ color: colors.textTertiary }}>
              Effective date: {new Date().toLocaleDateString()}
            </Text>
          </View>
        </TermsSection>
      </ScrollView>
    </View>
  );
}


