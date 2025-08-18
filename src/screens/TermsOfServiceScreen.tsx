import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

export default function TermsOfServiceScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy'>('terms');

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Legal Information</Text>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'terms' && styles.activeTab]} 
          onPress={() => setActiveTab('terms')}
        >
          <Text style={[styles.tabText, activeTab === 'terms' && styles.activeTabText]}>
            Terms of Service
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'privacy' && styles.activeTab]} 
          onPress={() => setActiveTab('privacy')}
        >
          <Text style={[styles.tabText, activeTab === 'privacy' && styles.activeTabText]}>
            Privacy Policy
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'terms' ? (
          // Terms of Service Content
          <>
            <Text style={styles.lastUpdated}>Last updated: {new Date().toLocaleDateString()}</Text>

            <Text style={styles.paragraph}>
              Welcome to BillChop! These terms of service ("Terms") govern your use of the BillChop 
              mobile application and related services provided by BillChop Inc. ("we," "us," or "our").
            </Text>

            <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
            <Text style={styles.paragraph}>
              By accessing or using BillChop, you agree to be bound by these Terms. If you disagree 
              with any part of these terms, you may not access the service.
            </Text>

            <Text style={styles.sectionTitle}>2. Description of Service</Text>
            <Text style={styles.paragraph}>
              BillChop is a mobile application that helps users split expenses, manage shared costs, 
              and track personal finances. Our services include:
            </Text>
            <Text style={styles.bulletPoint}>• Expense splitting and calculation</Text>
            <Text style={styles.bulletPoint}>• Receipt scanning and AI analysis</Text>
            <Text style={styles.bulletPoint}>• Group expense management</Text>
            <Text style={styles.bulletPoint}>• Personal finance tracking</Text>
            <Text style={styles.bulletPoint}>• Settlement and payment tracking</Text>

            <Text style={styles.sectionTitle}>3. User Accounts</Text>
            <Text style={styles.paragraph}>
              To use certain features of BillChop, you must create an account. You are responsible for:
            </Text>
            <Text style={styles.bulletPoint}>• Maintaining the confidentiality of your account</Text>
            <Text style={styles.bulletPoint}>• All activities that occur under your account</Text>
            <Text style={styles.bulletPoint}>• Providing accurate and current information</Text>
            <Text style={styles.bulletPoint}>• Notifying us of any unauthorized use</Text>

            <Text style={styles.sectionTitle}>4. Acceptable Use</Text>
            <Text style={styles.paragraph}>
              You agree not to use BillChop to:
            </Text>
            <Text style={styles.bulletPoint}>• Violate any applicable laws or regulations</Text>
            <Text style={styles.bulletPoint}>• Harass, abuse, or harm others</Text>
            <Text style={styles.bulletPoint}>• Upload malicious code or viruses</Text>
            <Text style={styles.bulletPoint}>• Attempt to gain unauthorized access</Text>
            <Text style={styles.bulletPoint}>• Use the service for commercial purposes without permission</Text>

            <Text style={styles.sectionTitle}>5. Financial Information</Text>
            <Text style={styles.paragraph}>
              BillChop is designed to help track and split expenses, but:
            </Text>
            <Text style={styles.bulletPoint}>• We do not provide financial advice</Text>
            <Text style={styles.bulletPoint}>• Users are responsible for the accuracy of their data</Text>
            <Text style={styles.bulletPoint}>• We are not liable for financial decisions made using our service</Text>
            <Text style={styles.bulletPoint}>• Always verify expense calculations independently</Text>

            <Text style={styles.sectionTitle}>6. Payment and Fees</Text>
            <Text style={styles.paragraph}>
              BillChop may offer both free and premium features. Premium features may require payment 
              of fees. We reserve the right to change our pricing at any time with reasonable notice.
            </Text>

            <Text style={styles.sectionTitle}>7. Intellectual Property</Text>
            <Text style={styles.paragraph}>
              The BillChop service and its original content, features, and functionality are owned by 
              BillChop Inc. and are protected by international copyright, trademark, patent, trade secret, 
              and other intellectual property laws.
            </Text>

            <Text style={styles.sectionTitle}>8. Privacy</Text>
            <Text style={styles.paragraph}>
              Your privacy is important to us. Please review our Privacy Policy, which also governs 
              your use of the service, to understand our practices.
            </Text>

            <Text style={styles.sectionTitle}>9. Termination</Text>
            <Text style={styles.paragraph}>
              We may terminate or suspend your account and access to the service immediately, without 
              prior notice, for conduct that we believe violates these Terms or is harmful to other 
              users, us, or third parties.
            </Text>

            <Text style={styles.sectionTitle}>10. Disclaimers</Text>
            <Text style={styles.paragraph}>
              The service is provided "as is" without warranties of any kind. We disclaim all warranties, 
              express or implied, including but not limited to warranties of merchantability, fitness for 
              a particular purpose, and non-infringement.
            </Text>

            <Text style={styles.sectionTitle}>11. Limitation of Liability</Text>
            <Text style={styles.paragraph}>
              In no event shall BillChop Inc. be liable for any indirect, incidental, special, 
              consequential, or punitive damages, including without limitation, loss of profits, data, 
              use, goodwill, or other intangible losses.
            </Text>

            <Text style={styles.sectionTitle}>12. Governing Law</Text>
            <Text style={styles.paragraph}>
              These Terms shall be governed by and construed in accordance with the laws of the 
              jurisdiction in which BillChop Inc. is incorporated, without regard to its conflict of law provisions.
            </Text>

            <Text style={styles.sectionTitle}>13. Changes to Terms</Text>
            <Text style={styles.paragraph}>
              We reserve the right to modify or replace these Terms at any time. If a revision is 
              material, we will provide at least 30 days notice prior to any new terms taking effect.
            </Text>

            <Text style={styles.sectionTitle}>14. Contact Information</Text>
            <Text style={styles.paragraph}>
              If you have any questions about these Terms, please contact us at:
            </Text>
            <Text style={styles.bulletPoint}>• Email: legal@billchop.com</Text>
            <Text style={styles.bulletPoint}>• Website: billchop.com/legal</Text>
          </>
        ) : (
          // Privacy Policy Content
          <>
            <Text style={styles.lastUpdated}>Last updated: {new Date().toLocaleDateString()}</Text>

            <Text style={styles.paragraph}>
              At BillChop, we are committed to protecting your privacy and ensuring the security of your personal information. 
              This Privacy Policy explains how we collect, use, and safeguard your data when you use our mobile application.
            </Text>

            <Text style={styles.sectionTitle}>1. Information We Collect</Text>
            <Text style={styles.paragraph}>
              We collect information you provide directly to us, such as when you create an account, add expenses, 
              or interact with other users. This includes:
            </Text>
            <Text style={styles.bulletPoint}>• Personal information (name, email, phone number)</Text>
            <Text style={styles.bulletPoint}>• Financial information (expenses, budgets, payment methods)</Text>
            <Text style={styles.bulletPoint}>• Usage data (app interactions, features used)</Text>
            <Text style={styles.bulletPoint}>• Device information (device type, operating system)</Text>

            <Text style={styles.sectionTitle}>2. How We Use Your Information</Text>
            <Text style={styles.paragraph}>
              Your data is used to provide core app functionality like expense splitting, chore management, 
              and community features. We also use it to:
            </Text>
            <Text style={styles.bulletPoint}>• Provide and maintain our services</Text>
            <Text style={styles.bulletPoint}>• Process transactions and manage accounts</Text>
            <Text style={styles.bulletPoint}>• Send important updates and notifications</Text>
            <Text style={styles.bulletPoint}>• Improve our services and user experience</Text>
            <Text style={styles.bulletPoint}>• Ensure security and prevent fraud</Text>

            <Text style={styles.sectionTitle}>3. Information Sharing</Text>
            <Text style={styles.paragraph}>
              We do not sell your personal information. Data is only shared with other users when you 
              explicitly choose to split expenses or participate in group activities. We may share data with:
            </Text>
            <Text style={styles.bulletPoint}>• Other users (only with your consent)</Text>
            <Text style={styles.bulletPoint}>• Service providers (payment processors, cloud storage)</Text>
            <Text style={styles.bulletPoint}>• Legal authorities (when required by law)</Text>

            <Text style={styles.sectionTitle}>4. Data Security</Text>
            <Text style={styles.paragraph}>
              We implement industry-standard security measures to protect your data:
            </Text>
            <Text style={styles.bulletPoint}>• End-to-end encryption for sensitive data</Text>
            <Text style={styles.bulletPoint}>• Secure cloud infrastructure</Text>
            <Text style={styles.bulletPoint}>• Regular security audits and updates</Text>
            <Text style={styles.bulletPoint}>• Two-factor authentication support</Text>

            <Text style={styles.sectionTitle}>5. Your Privacy Rights</Text>
            <Text style={styles.paragraph}>
              You have control over your data and can:
            </Text>
            <Text style={styles.bulletPoint}>• Access and update your information</Text>
            <Text style={styles.bulletPoint}>• Control profile visibility settings</Text>
            <Text style={styles.bulletPoint}>• Export your data</Text>
            <Text style={styles.bulletPoint}>• Delete your account</Text>

            <Text style={styles.sectionTitle}>6. Data Retention</Text>
            <Text style={styles.paragraph}>
              We retain your data for as long as your account is active or as needed to provide services. 
              You can request deletion of your data at any time.
            </Text>

            <Text style={styles.sectionTitle}>7. Third-Party Services</Text>
            <Text style={styles.paragraph}>
              Our app integrates with third-party services for payments, analytics, and cloud storage. 
              These services have their own privacy policies and security measures.
            </Text>

            <Text style={styles.sectionTitle}>8. Children's Privacy</Text>
            <Text style={styles.paragraph}>
              BillChop is not intended for children under 13. We do not knowingly collect personal 
              information from children under 13.
            </Text>

            <Text style={styles.sectionTitle}>9. International Data Transfers</Text>
            <Text style={styles.paragraph}>
              Your data may be transferred to and processed in countries other than your own. 
              We ensure appropriate safeguards are in place for such transfers.
            </Text>

            <Text style={styles.sectionTitle}>10. Policy Updates</Text>
            <Text style={styles.paragraph}>
              We may update this Privacy Policy from time to time. We will notify you of any material 
              changes via email or in-app notifications.
            </Text>

            <Text style={styles.sectionTitle}>11. Contact Us</Text>
            <Text style={styles.paragraph}>
              If you have questions about this Privacy Policy or how we handle your data, please contact us:
            </Text>
            <Text style={styles.bulletPoint}>• Email: privacy@billchop.com</Text>
            <Text style={styles.bulletPoint}>• Website: billchop.com/privacy</Text>
            <Text style={styles.bulletPoint}>• Address: [Company Address]</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#3B82F6',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  lastUpdated: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    fontStyle: 'italic',
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
    color: '#374151',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 24,
    marginBottom: 12,
  },
  bulletPoint: {
    fontSize: 16,
    lineHeight: 24,
    color: '#374151',
    marginLeft: 20,
    marginBottom: 8,
  },
});