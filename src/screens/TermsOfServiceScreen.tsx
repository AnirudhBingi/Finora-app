import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { TouchableOpacity } from 'react-native-gesture-handler';

export default function TermsOfServiceScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms of Service</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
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
          BillChop is provided on an "as is" and "as available" basis. We make no warranties, 
          expressed or implied, and hereby disclaim all other warranties including implied warranties 
          of merchantability, fitness for a particular purpose, and non-infringement.
        </Text>

        <Text style={styles.sectionTitle}>11. Limitation of Liability</Text>
        <Text style={styles.paragraph}>
          In no event shall BillChop Inc., its directors, employees, partners, agents, suppliers, 
          or affiliates be liable for any indirect, incidental, special, consequential, or punitive 
          damages arising from your use of the service.
        </Text>

        <Text style={styles.sectionTitle}>12. Governing Law</Text>
        <Text style={styles.paragraph}>
          These Terms shall be governed by and construed in accordance with the laws of the State 
          of California, without regard to its conflict of law provisions.
        </Text>

        <Text style={styles.sectionTitle}>13. Changes to Terms</Text>
        <Text style={styles.paragraph}>
          We reserve the right to modify these Terms at any time. We will notify users of any 
          material changes by posting the new Terms on this page and updating the "last updated" date.
        </Text>

        <Text style={styles.sectionTitle}>14. Contact Information</Text>
        <Text style={styles.paragraph}>
          If you have any questions about these Terms, please contact us:
        </Text>
        <Text style={styles.bulletPoint}>• Email: legal@billchop.com</Text>
        <Text style={styles.bulletPoint}>• Support: help@billchop.com</Text>
        <Text style={styles.bulletPoint}>• Address: 123 Tech Street, San Francisco, CA 94105</Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By using BillChop, you acknowledge that you have read and understood these Terms of 
            Service and agree to be bound by them.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  lastUpdated: {
    fontSize: 14,
    color: '#666',
    marginTop: 16,
    marginBottom: 24,
    fontStyle: 'italic',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 24,
    marginBottom: 12,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444',
    marginBottom: 12,
  },
  bulletPoint: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444',
    marginBottom: 8,
    marginLeft: 16,
  },
  footer: {
    marginTop: 32,
    marginBottom: 32,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
  },
});