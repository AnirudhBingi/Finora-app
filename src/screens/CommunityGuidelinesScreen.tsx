import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TopBar from '../components/TopBar';

export default function CommunityGuidelinesScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [expandedSections, setExpandedSections] = useState({
    principles: true,
    allowed: true,
    notAllowed: true,
    financial: true,
    content: true,
    enforcement: true,
    support: true,
    updates: true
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
    <Pressable onPress={onToggle} style={[{ marginBottom: 16 }, style]}>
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

  const GuidelineItem = ({ 
    title, 
    description,
    examples = []
  }: {
    title: string;
    description: string;
    examples?: string[];
  }) => (
    <View style={{
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    }}>
      <Text style={{
        fontWeight: '600',
        marginBottom: 8,
        color: colors.textPrimary,
        fontSize: 14
      }}>
        {title}
      </Text>
      <Text style={{
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 8,
        color: colors.textSecondary
      }}>
        {description}
      </Text>
      {examples.length > 0 && (
        <View style={{ marginTop: 8 }}>
          <Text style={{
            fontSize: 12,
            fontWeight: '500',
            marginBottom: 4,
            color: colors.textTertiary
          }}>
            Examples:
          </Text>
          {examples.map((example, index) => (
            <Text key={index} style={{
              fontSize: 12,
              lineHeight: 16,
              color: colors.textTertiary,
              marginLeft: 8
            }}>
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
      backgroundColor: colors.background
    }}>
      {/* Header */}
      <TopBar 
        variant="screen"
        title="Community Guidelines"
        subtitle="Rules for a safe community"
      />

      <ScrollView 
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ 
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max((insets?.bottom || 0) + 160, 200),
        }}
      >
        {/* Introduction Card */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>  {/* SettleUp spacing */}
          <View style={{
            backgroundColor: colors.card,
            borderRadius: 12,                      // SettleUp measurement
            padding: 16,                           // SettleUp measurement
            marginBottom: 24,                      // SettleUp spacing
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 8,
              lineHeight: 22
            }}>
              Welcome to Finora Community!
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              lineHeight: 20
            }}>
              Our guidelines help create a safe, respectful, and helpful environment for everyone. Please take a moment to familiarize yourself with these rules.
            </Text>
          </View>
        </Animated.View>

        {/* Core Principles */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Core Principles"
            subtitle="Fundamental values that guide our community"
            icon="heart"
            isExpanded={expandedSections.principles}
            onToggle={() => toggleSection('principles')}
            color="#10B981"
          />
          
          {expandedSections.principles && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 0,
              padding: 16,
              marginBottom: 16,
            }}>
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
            </View>
          )}
        </Animated.View>

        {/* What's Allowed */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="What's Allowed"
            subtitle="Encouraged behaviors and content"
            icon="checkmark-circle"
            isExpanded={expandedSections.allowed}
            onToggle={() => toggleSection('allowed')}
            color="#3B82F6"
          />
          
          {expandedSections.allowed && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 0,
              padding: 16,
              marginBottom: 16,
            }}>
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
            </View>
          )}
        </Animated.View>

        {/* What's Not Allowed */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="What's Not Allowed"
            subtitle="Prohibited behaviors and content"
            icon="close-circle"
            isExpanded={expandedSections.notAllowed}
            onToggle={() => toggleSection('notAllowed')}
            color="#EF4444"
          />
          
          {expandedSections.notAllowed && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 0,
              padding: 16,
              marginBottom: 16,
            }}>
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
            </View>
          )}
        </Animated.View>

        {/* Financial Guidelines */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Financial Guidelines"
            subtitle="Special rules for financial discussions"
            icon="wallet"
            isExpanded={expandedSections.financial}
            onToggle={() => toggleSection('financial')}
            color="#8B5CF6"
          />
          
          {expandedSections.financial && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 0,
              padding: 16,
              marginBottom: 16,
            }}>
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
            </View>
          )}
        </Animated.View>

        {/* Content Standards */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Content Standards"
            subtitle="Quality and accuracy expectations"
            icon="document-text"
            isExpanded={expandedSections.content}
            onToggle={() => toggleSection('content')}
            color="#F59E0B"
          />
          
          {expandedSections.content && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 0,
              padding: 16,
              marginBottom: 16,
            }}>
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
            </View>
          )}
        </Animated.View>

        {/* Enforcement */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Enforcement"
            subtitle="How violations are handled"
            icon="shield-checkmark"
            isExpanded={expandedSections.enforcement}
            onToggle={() => toggleSection('enforcement')}
            color="#F97316"
          />
          
          {expandedSections.enforcement && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 0,
              padding: 16,
              marginBottom: 16,
            }}>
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
            </View>
          )}
        </Animated.View>

        {/* Community Support */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Community Support"
            subtitle="Get help and report issues"
            icon="people"
            isExpanded={expandedSections.support}
            onToggle={() => toggleSection('support')}
            color="#06B6D4"
          />
          
          {expandedSections.support && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              <View style={{ paddingVertical: 12 }}>
                <Text style={{
                  fontWeight: '600',
                  marginBottom: 8,
                  color: colors.textPrimary,
                  fontSize: 14
                }}>
                  Need Help?
                </Text>
                <Text style={{
                  fontSize: 14,
                  lineHeight: 20,
                  marginBottom: 16,
                  color: colors.textSecondary
                }}>
                  If you have questions about these guidelines or need help understanding them, our community team is here to help.
                </Text>
                
                <Pressable
                  onPress={handleReportViolation}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 12,
                    paddingHorizontal: 24,
                    borderRadius: 12,
                    marginBottom: 12,
                    backgroundColor: colors.error + '20'
                  }}
                >
                  <Ionicons name="flag" size={20} color={colors.error} style={{ marginRight: 8 }} />
                  <Text style={{
                    fontWeight: '600',
                    color: colors.error
                  }}>
                    Report a Violation
                  </Text>
                </Pressable>
                
                <Pressable
                  onPress={() => Alert.alert('Contact Support', 'Email: community@billchop.com')}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 12,
                    paddingHorizontal: 24,
                    borderRadius: 12,
                    backgroundColor: colors.info + '20'
                  }}
                >
                  <Ionicons name="mail" size={20} color={colors.info} style={{ marginRight: 8 }} />
                  <Text style={{
                    fontWeight: '600',
                    color: colors.info
                  }}>
                    Contact Community Team
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Updates */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Guideline Updates"
            subtitle="Stay informed about changes"
            icon="refresh"
            isExpanded={expandedSections.updates}
            onToggle={() => toggleSection('updates')}
            color="#6B7280"
          />
          
          {expandedSections.updates && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              <View style={{ paddingVertical: 12 }}>
                <Text style={{
                  fontSize: 14,
                  lineHeight: 20,
                  color: colors.textSecondary
                }}>
                  These guidelines may be updated as our community grows and evolves. We will notify users of any significant changes via in-app notifications.
                </Text>
                
                <Text style={{
                  fontSize: 12,
                  marginTop: 12,
                  color: colors.textTertiary
                }}>
                  Last updated: {new Date().toLocaleDateString()}
                </Text>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}