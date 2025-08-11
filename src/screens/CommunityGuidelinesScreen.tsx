import React from 'react';
import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function CommunityGuidelinesScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const GuidelinesSection = ({ 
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

  const GuidelineItem = ({ 
    title, 
    description,
    examples = []
  }: {
    title: string;
    description: string;
    examples?: string[];
  }) => (
    <View className="py-3 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
      <Text className="font-medium mb-2" style={{ color: colors.textPrimary }}>
        {title}
      </Text>
      <Text className="text-sm leading-5 mb-2" style={{ color: colors.textSecondary }}>
        {description}
      </Text>
      {examples.length > 0 && (
        <View className="mt-2">
          <Text className="text-xs font-medium mb-1" style={{ color: colors.textTertiary }}>
            Examples:
          </Text>
          {examples.map((example, index) => (
            <Text key={index} className="text-xs leading-4" style={{ color: colors.textTertiary }}>
              • {example}
            </Text>
          ))}
        </View>
      )}
    </View>
  );

  const handleReportViolation = () => {
    Alert.alert(
      'Report Violation',
      'If you see someone violating our community guidelines, please report it to our moderation team.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Report', 
          onPress: () => Alert.alert('Thank you', 'Your report has been submitted. We will review it within 24 hours.')
        }
      ]
    );
  };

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
            Community Guidelines
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            Keep BillChop safe and helpful
          </Text>
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Core Principles */}
        <GuidelinesSection
          title="Core Principles"
          icon="heart"
          color={colors.success}
        >
          <GuidelineItem
            title="Be Respectful"
            description="Treat all community members with kindness, respect, and empathy. Everyone deserves to feel safe and welcome in our community."
            examples={[
              "Use inclusive language",
              "Respect different opinions and perspectives",
              "Be patient with newcomers"
            ]}
          />
          
          <GuidelineItem
            title="Be Helpful"
            description="Contribute positively to the community by sharing knowledge, offering support, and helping others achieve their goals."
            examples={[
              "Share helpful tips and advice",
              "Answer questions when you can",
              "Celebrate others' successes"
            ]}
          />
          
          <GuidelineItem
            title="Be Authentic"
            description="Be yourself and share genuine experiences. Authentic connections make our community stronger and more meaningful."
            examples={[
              "Share real experiences and stories",
              "Be honest about your challenges",
              "Build genuine relationships"
            ]}
          />
        </GuidelinesSection>

        {/* What's Allowed */}
        <GuidelinesSection
          title="What's Allowed"
          icon="checkmark-circle"
          color={colors.primary}
        >
          <GuidelineItem
            title="Financial Discussions"
            description="Share tips, ask questions, and discuss financial topics related to expense splitting, budgeting, and money management."
            examples={[
              "Budgeting tips and strategies",
              "Expense splitting best practices",
              "Financial goal setting advice"
            ]}
          />
          
          <GuidelineItem
            title="Community Building"
            description="Connect with others, share experiences, and build meaningful relationships within the community."
            examples={[
              "Introducing yourself to the community",
              "Sharing success stories",
              "Organizing local meetups"
            ]}
          />
          
          <GuidelineItem
            title="Helpful Content"
            description="Share useful information, resources, and insights that benefit the community."
            examples={[
              "Educational content about finances",
              "Productivity tips and tools",
              "Community event announcements"
            ]}
          />
        </GuidelinesSection>

        {/* What's Not Allowed */}
        <GuidelinesSection
          title="What's Not Allowed"
          icon="close-circle"
          color={colors.error}
        >
          <GuidelineItem
            title="Harassment & Bullying"
            description="Any form of harassment, bullying, or abusive behavior is strictly prohibited. This includes threats, intimidation, and targeted attacks."
            examples={[
              "Personal attacks or insults",
              "Threatening or intimidating language",
              "Targeted harassment of specific users"
            ]}
          />
          
          <GuidelineItem
            title="Hate Speech & Discrimination"
            description="Content that promotes hate, discrimination, or violence based on race, ethnicity, religion, gender, sexual orientation, or other characteristics is not allowed."
            examples={[
              "Racist or discriminatory comments",
              "Hate speech or extremist content",
              "Discriminatory jokes or memes"
            ]}
          />
          
          <GuidelineItem
            title="Spam & Scams"
            description="Do not post spam, misleading information, or attempt to scam other users. This includes fake promotions and phishing attempts."
            examples={[
              "Repeated promotional content",
              "Fake giveaways or contests",
              "Phishing links or scams"
            ]}
          />
          
          <GuidelineItem
            title="Inappropriate Content"
            description="Content that is sexually explicit, violent, or otherwise inappropriate for a general audience is not allowed."
            examples={[
              "Explicit sexual content",
              "Graphic violence or gore",
              "Shock content or gore"
            ]}
          />
        </GuidelinesSection>

        {/* Financial Guidelines */}
        <GuidelinesSection
          title="Financial Guidelines"
          icon="wallet"
          color={colors.secondary}
        >
          <GuidelineItem
            title="No Financial Advice"
            description="While you can share experiences, do not provide specific financial advice that could be considered professional guidance."
            examples={[
              "Share your own experiences",
              "Discuss general concepts",
              "Avoid giving specific investment advice"
            ]}
          />
          
          <GuidelineItem
            title="Respect Privacy"
            description="Do not share sensitive financial information about yourself or others. Protect your privacy and respect others' privacy."
            examples={[
              "Don't share exact amounts publicly",
              "Respect others' financial boundaries",
              "Use discretion when sharing details"
            ]}
          />
          
          <GuidelineItem
            title="No Promotional Financial Content"
            description="Do not promote specific financial products, services, or companies without proper disclosure and approval."
            examples={[
              "No unsolicited product promotions",
              "No affiliate link spam",
              "No financial service advertising"
            ]}
          />
        </GuidelinesSection>

        {/* Content Standards */}
        <GuidelinesSection
          title="Content Standards"
          icon="document-text"
          color={colors.accent}
        >
          <GuidelineItem
            title="Accuracy & Truthfulness"
            description="Share accurate information and be truthful in your posts. Misleading or false information can harm the community."
            examples={[
              "Fact-check before sharing",
              "Correct mistakes when pointed out",
              "Be honest about your experiences"
            ]}
          />
          
          <GuidelineItem
            title="Relevance"
            description="Keep content relevant to the community's focus on financial management, expense splitting, and community building."
            examples={[
              "Stay on topic with community themes",
              "Avoid off-topic discussions",
              "Use appropriate channels for different topics"
            ]}
          />
          
          <GuidelineItem
            title="Quality & Effort"
            description="Put effort into your posts and contribute meaningful content that adds value to the community."
            examples={[
              "Write clear, thoughtful posts",
              "Provide context and details",
              "Engage meaningfully with others"
            ]}
          />
        </GuidelinesSection>

        {/* Enforcement */}
        <GuidelinesSection
          title="Enforcement"
          icon="shield-checkmark"
          color={colors.warning}
        >
          <GuidelineItem
            title="Warning System"
            description="We use a progressive warning system. Minor violations result in warnings, while serious or repeated violations may lead to temporary or permanent suspension."
            examples={[
              "First violation: Warning",
              "Repeated violations: Temporary suspension",
              "Serious violations: Permanent ban"
            ]}
          />
          
          <GuidelineItem
            title="Appeals Process"
            description="If you believe your account was suspended in error, you can appeal the decision through our support team."
            examples={[
              "Contact support within 30 days",
              "Provide relevant context",
              "Be patient during review process"
            ]}
          />
          
          <GuidelineItem
            title="Reporting Violations"
            description="Help keep our community safe by reporting violations. Our moderation team reviews all reports within 24 hours."
            examples={[
              "Use the report button on posts",
              "Provide specific details about violations",
              "Report harassment or abuse immediately"
            ]}
          />
        </GuidelinesSection>

        {/* Community Support */}
        <GuidelinesSection
          title="Community Support"
          icon="people"
          color={colors.info}
        >
          <View className="py-3">
            <Text className="font-medium mb-2" style={{ color: colors.textPrimary }}>
              Need Help?
            </Text>
            <Text className="text-sm leading-5 mb-4" style={{ color: colors.textSecondary }}>
              If you have questions about these guidelines or need help understanding them, our community team is here to help.
            </Text>
            
            <Pressable
              onPress={handleReportViolation}
              className="flex-row items-center justify-center py-3 px-6 rounded-xl mb-3"
              style={{ backgroundColor: colors.error + '20' }}
            >
              <Ionicons name="flag" size={20} color={colors.error} style={{ marginRight: 8 }} />
              <Text className="font-medium" style={{ color: colors.error }}>
                Report a Violation
              </Text>
            </Pressable>
            
            <Pressable
              onPress={() => Alert.alert('Contact Support', 'Email: community@billchop.com')}
              className="flex-row items-center justify-center py-3 px-6 rounded-xl"
              style={{ backgroundColor: colors.info + '20' }}
            >
              <Ionicons name="mail" size={20} color={colors.info} style={{ marginRight: 8 }} />
              <Text className="font-medium" style={{ color: colors.info }}>
                Contact Community Team
              </Text>
            </Pressable>
          </View>
        </GuidelinesSection>

        {/* Updates */}
        <GuidelinesSection
          title="Guideline Updates"
          icon="refresh"
          color={colors.textSecondary}
        >
          <View className="py-3">
            <Text className="text-sm leading-5" style={{ color: colors.textSecondary }}>
              These guidelines may be updated as our community grows and evolves. We will notify users of any significant changes via in-app notifications.
            </Text>
            
            <Text className="text-sm mt-3" style={{ color: colors.textTertiary }}>
              Last updated: {new Date().toLocaleDateString()}
            </Text>
          </View>
        </GuidelinesSection>
      </ScrollView>
    </View>
  );
}


