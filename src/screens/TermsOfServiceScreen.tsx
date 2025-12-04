import React, { useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function TermsOfServiceScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy'>('terms');

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    terms: true,
    privacy: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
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

  const renderTermsContent = () => (
    <Animated.View entering={FadeInUp}>
      <CollapsibleSectionHeader
        title="Terms of Service"
        subtitle="User agreement and service terms"
        icon="document-text"
        isExpanded={expandedSections.terms}
        onToggle={() => toggleSection('terms')}
        color="#3B82F6"
      />
      
      {expandedSections.terms && (
        <View style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          marginHorizontal: 16,
          padding: 16,
          marginBottom: 16,
        }}>
          <Text style={{
            fontSize: 14,
            color: colors.textTertiary,
            marginBottom: 24,
            fontStyle: 'italic',
          }}>
            Last updated: {new Date().toLocaleDateString()}
          </Text>

          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              Welcome to BillChop! These terms of service ("Terms") govern your use of the BillChop 
              mobile application and related services provided by BillChop Inc. ("we," "us," or "our").
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            1. Acceptance of Terms
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              By accessing or using BillChop, you agree to be bound by these Terms. If you disagree 
              with any part of these terms, you may not access the service.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            2. Description of Service
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              BillChop is a mobile application that helps users split expenses, manage shared costs, 
              and track personal finances. Our services include:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Expense splitting and calculation
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Receipt scanning and AI analysis
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Group expense management
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Personal finance tracking
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Settlement and payment tracking
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            3. User Accounts
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              To use certain features of BillChop, you must create an account. You are responsible for:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Maintaining the confidentiality of your account
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • All activities that occur under your account
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Providing accurate and current information
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Notifying us of any unauthorized use
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            4. Acceptable Use
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              You agree not to use BillChop to:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Violate any applicable laws or regulations
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Harass, abuse, or harm others
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Upload malicious code or viruses
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Attempt to gain unauthorized access
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Use the service for commercial purposes without permission
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            5. Financial Information
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              BillChop is designed to help track and split expenses, but:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • We do not provide financial advice
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Users are responsible for the accuracy of their data
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • We are not liable for financial decisions made using our service
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Always verify expense calculations independently
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            6. Payment and Fees
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              BillChop may offer both free and premium features. Premium features may require payment 
              of fees. We reserve the right to change our pricing at any time with reasonable notice.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            7. Intellectual Property
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              The BillChop service and its original content, features, and functionality are owned by 
              BillChop Inc. and are protected by international copyright, trademark, patent, trade secret, 
              and other intellectual property laws.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            8. Privacy
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              Your privacy is important to us. Please review our Privacy Policy, which also governs 
              your use of the service, to understand our practices.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            9. Termination
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              We may terminate or suspend your account and access to the service immediately, without 
              prior notice, for conduct that we believe violates these Terms or is harmful to other 
              users, us, or third parties.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            10. Disclaimers
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              The service is provided "as is" without warranties of any kind. We disclaim all warranties, 
              express or implied, including but not limited to warranties of merchantability, fitness for 
              a particular purpose, and non-infringement.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            11. Limitation of Liability
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              In no event shall BillChop Inc. be liable for any indirect, incidental, special, 
              consequential, or punitive damages, including without limitation, loss of profits, data, 
              use, goodwill, or other intangible losses.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            12. Governing Law
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              These Terms shall be governed by and construed in accordance with the laws of the 
              jurisdiction in which BillChop Inc. is incorporated, without regard to its conflict of law provisions.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            13. Changes to Terms
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              We reserve the right to modify or replace these Terms at any time. If a revision is 
              material, we will provide at least 30 days notice prior to any new terms taking effect.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            14. Contact Information
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              If you have any questions about these Terms, please contact us at:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Email: legal@billchop.com
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Website: billchop.com/legal
          </Text>
        </View>
      )}
    </Animated.View>
  );

  const renderPrivacyContent = () => (
    <Animated.View entering={FadeInUp}>
      <CollapsibleSectionHeader
        title="Privacy Policy"
        subtitle="Data collection and privacy practices"
        icon="shield-checkmark"
        isExpanded={expandedSections.privacy}
        onToggle={() => toggleSection('privacy')}
        color="#10B981"
      />
      
      {expandedSections.privacy && (
        <View style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          marginHorizontal: 16,
          padding: 16,
          marginBottom: 16,
        }}>
          <Text style={{
            fontSize: 14,
            color: colors.textTertiary,
            marginBottom: 24,
            fontStyle: 'italic',
          }}>
            Last updated: {new Date().toLocaleDateString()}
          </Text>

          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              At BillChop, we are committed to protecting your privacy and ensuring the security of your personal information. 
              This Privacy Policy explains how we collect, use, and safeguard your data when you use our mobile application.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            1. Information We Collect
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              We collect information you provide directly to us, such as when you create an account, add expenses, 
              or interact with other users. This includes:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Personal information (name, email, phone number)
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Financial information (expenses, budgets, payment methods)
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Usage data (app interactions, features used)
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Device information (device type, operating system)
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            2. How We Use Your Information
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              Your data is used to provide core app functionality like expense splitting, chore management, 
              and community features. We also use it to:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Provide and maintain our services
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Process transactions and manage accounts
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Send important updates and notifications
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Improve our services and user experience
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Ensure security and prevent fraud
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            3. Information Sharing
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              We do not sell your personal information. Data is only shared with other users when you 
              explicitly choose to split expenses or participate in group activities. We may share data with:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Other users (only with your consent)
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Service providers (payment processors, cloud storage)
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Legal authorities (when required by law)
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            4. Data Security
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              We implement industry-standard security measures to protect your data:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • End-to-end encryption for sensitive data
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Secure cloud infrastructure
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Regular security audits and updates
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Two-factor authentication support
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            5. Your Privacy Rights
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              You have control over your data and can:
            </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Access and update your information
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Control profile visibility settings
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Export your data
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 20,
          }}>
            • Delete your account
          </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            6. Data Retention
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              We retain your data for as long as your account is active or as needed to provide services. 
              You can request deletion of your data at any time.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            7. Third-Party Services
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              Our app integrates with third-party services for payments, analytics, and cloud storage. 
              These services have their own privacy policies and security measures.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            8. Children's Privacy
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              BillChop is not intended for children under 13. We do not knowingly collect personal 
              information from children under 13.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            9. International Data Transfers
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              Your data may be transferred to and processed in countries other than your own. 
              We ensure appropriate safeguards are in place for such transfers.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            10. Policy Updates
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              We may update this Privacy Policy from time to time. We will notify you of any material 
              changes via email or in-app notifications.
            </Text>

          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginTop: 24,
            marginBottom: 12,
          }}>
            11. Contact Us
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginBottom: 20,
          }}>
              If you have questions about this Privacy Policy or how we handle your data, please contact us:
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Email: privacy@billchop.com
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Website: billchop.com/privacy
          </Text>
          <Text style={{
            fontSize: 16,
            lineHeight: 24,
            color: colors.textPrimary,
            marginLeft: 20,
            marginBottom: 8,
          }}>
            • Address: [Company Address]
          </Text>
        </View>
      )}
    </Animated.View>
  );

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background
    }}>
      <TopBar
        variant="screen"
        title="Legal Information"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />

      {/* Tab Navigation */}
      <View style={{ 
        marginHorizontal: 16, 
        marginTop: 12, 
        marginBottom: 8,
        flexDirection: 'row', 
        backgroundColor: colors.surface, 
        borderRadius: 8, 
        padding: 4,
        borderWidth: 1,
        borderColor: colors.border
      }}>
        <Pressable
          style={{
            flex: 1,
            paddingVertical: 8,
            alignItems: 'center',
            borderRadius: 6,
            backgroundColor: activeTab === 'terms' ? colors.primary : 'transparent',
          }}
          onPress={() => setActiveTab('terms')}
        >
          <Text style={{ 
            fontSize: 14,
            fontWeight: '600',
            color: activeTab === 'terms' ? 'white' : colors.textSecondary
          }}>
            Terms of Service
          </Text>
        </Pressable>
        <Pressable
          style={{
            flex: 1,
            paddingVertical: 8,
            alignItems: 'center',
            borderRadius: 6,
            backgroundColor: activeTab === 'privacy' ? colors.primary : 'transparent',
          }}
          onPress={() => setActiveTab('privacy')}
        >
          <Text style={{ 
            fontSize: 14,
            fontWeight: '600',
            color: activeTab === 'privacy' ? 'white' : colors.textSecondary
          }}>
            Privacy Policy
          </Text>
        </Pressable>
      </View>

      {/* Content */}
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'terms' ? renderTermsContent() : renderPrivacyContent()}
      </ScrollView>
    </View>
  );
}