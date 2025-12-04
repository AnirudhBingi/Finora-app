import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import { BoldActionButton, BoldMetricCard } from '../components/UIComponents';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function HelpCenterScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  
  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    categories: true,
    essential: true,
    features: true,
    advanced: true,
    support: true,
    resources: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };
  
  // Comprehensive FAQ covering all app features
  const faqs: Array<{
    q: string;
    a: string;
    category: string;
    icon: keyof typeof Ionicons.glyphMap;
    priority: 'high' | 'medium' | 'low';
  }> = [
    // Core Features - High Priority
    { 
      q: 'How to split expenses with advanced precision?', 
      a: 'Go to Split Bill → Create New Expense. Set amount, select members, choose split method (Equal, Percentage, Custom), and specify who paid. The app automatically calculates individual shares and tracks balances in real-time.',
      category: 'Expense Splitting',
      icon: 'receipt',
      priority: 'high'
    },
    { 
      q: 'How to use AI Financial Coach?', 
      a: 'Access AI Coach from Dashboard or Personal Finance. Ask questions about budgeting, saving, or financial planning. The AI provides personalized advice based on your spending patterns and goals.',
      category: 'AI Features',
      icon: 'sparkles',
      priority: 'high'
    },
    { 
      q: 'How to scan receipts automatically?', 
      a: 'Go to Receipt Scan → Camera. Point at receipt, the app uses OCR to detect amounts, dates, and categories. Review and confirm details before saving to expenses.',
      category: 'Automation',
      icon: 'camera',
      priority: 'high'
    },
    { 
      q: 'How to manage multi-currency expenses?', 
      a: 'Set primary and home currencies in Settings → Currency. When creating expenses, select currency. The app automatically converts and shows balances in both currencies.',
      category: 'Multi-Currency',
      icon: 'cash',
      priority: 'high'
    },
    
    // Advanced Features - Medium Priority
    { 
      q: 'How to create and track financial goals?', 
      a: 'Go to Personal Finance → Goals → Create Goal. Set target amount, deadline, and category. Track progress with visual indicators and get notifications for milestones.',
      category: 'Goal Management',
      icon: 'flag',
      priority: 'medium'
    },
    { 
      q: 'How to use rideshare cost splitting?', 
      a: 'Go to Rides → Create Ride. Enter fare, select passengers, and choose split method. The app calculates individual costs and tracks who owes what.',
      category: 'Rideshare',
      icon: 'car',
      priority: 'medium'
    },
    { 
      q: 'How to manage chore assignments and points?', 
      a: 'Go to Chores → Create Chore. Assign members, set due dates, and configure point values. Track completion and award points automatically.',
      category: 'Chore Management',
      icon: 'checkmark-circle',
      priority: 'medium'
    },
    { 
      q: 'How to use community features and marketplace?', 
      a: 'Go to Community → Create Post or Browse Marketplace. Share experiences, find roommates, or list items. Follow community guidelines for safe interactions.',
      category: 'Community',
      icon: 'people',
      priority: 'medium'
    },
    
    // Settings & Customization - Medium Priority
    { 
      q: 'How to customize notification preferences?', 
      a: 'Go to Settings → Notifications. Toggle specific categories (expenses, chores, budgets, goals) and set sound/vibration preferences for each type.',
      category: 'Notifications',
      icon: 'notifications',
      priority: 'medium'
    },
    { 
      q: 'How to manage privacy and security settings?', 
      a: 'Go to Settings → Security & Privacy. Configure two-factor authentication, manage active sessions, control data sharing, and set privacy preferences.',
      category: 'Privacy & Security',
      icon: 'shield-checkmark',
      priority: 'medium'
    },
    { 
      q: 'How to customize accessibility features?', 
      a: 'Go to Settings → Accessibility. Adjust font sizes, enable high contrast, configure screen reader support, and customize interaction preferences.',
      category: 'Accessibility',
      icon: 'accessibility',
      priority: 'medium'
    },
    
    // Advanced Usage - Low Priority
    { 
      q: 'How to export and backup data?', 
      a: 'Go to Settings → Data & Storage → Export Data. Choose format (CSV/JSON) and destination. Data includes expenses, contacts, and settings for backup.',
      category: 'Data Management',
      icon: 'download',
      priority: 'low'
    },
    { 
      q: 'How to use advanced analytics and insights?', 
      a: 'Go to Analytics → View spending patterns, category breakdowns, and financial health metrics. Use filters for date ranges and custom analysis.',
      category: 'Analytics',
      icon: 'analytics',
      priority: 'low'
    },
    { 
      q: 'How to manage group expenses and settlements?', 
      a: 'Create groups in Split Bill → Groups. Add members, create group expenses, and use Settle Up to track who owes what. View detailed balance summaries.',
      category: 'Group Management',
      icon: 'people-circle',
      priority: 'low'
    }
  ];

  // Enhanced help categories covering all app features
  const helpCategories: Array<{
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    description: string;
    onPress: () => void;
  }> = [
    { 
      title: 'Getting Started', 
      icon: 'rocket', 
      color: colors.primary,
      description: 'Basic app navigation and setup',
      onPress: () => navigation.navigate('UserGuide')
    },
    { 
      title: 'Expense Splitting', 
      icon: 'receipt', 
      color: colors.success,
      description: 'Create billchops and track balances',
      onPress: () => navigation.navigate('BillchopCreate')
    },
    { 
      title: 'AI & Automation', 
      icon: 'sparkles', 
      color: colors.accent,
      description: 'AI coach and smart features',
      onPress: () => navigation.navigate('AIChat')
    },
    { 
      title: 'Multi-Currency', 
      icon: 'cash', 
      color: colors.warning,
      description: 'Currency conversion and management',
      onPress: () => navigation.navigate('CurrencySelection')
    },
    { 
      title: 'Community', 
      icon: 'people', 
      color: colors.secondary,
      description: 'Social features and marketplace',
      onPress: () => navigation.navigate('Community')
    },
    { 
      title: 'Settings & Privacy', 
      icon: 'settings', 
      color: colors.info,
      description: 'App customization and security',
      onPress: () => navigation.navigate('Settings')
    }
  ];

  // Priority-based FAQ organization
  const highPriorityFAQs = faqs.filter(faq => faq.priority === 'high');
  const mediumPriorityFAQs = faqs.filter(faq => faq.priority === 'medium');
  const lowPriorityFAQs = faqs.filter(faq => faq.priority === 'low');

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

  const FAQItem = ({ 
    question, 
    answer, 
    category, 
    icon, 
    index,
    priority
  }: {
    question: string;
    answer: string;
    category: string;
    icon: keyof typeof Ionicons.glyphMap;
    index: number;
    priority: 'high' | 'medium' | 'low';
  }) => {
    const priorityColor = priority === 'high' ? colors.error : priority === 'medium' ? colors.warning : colors.success;
    const priorityText = priority === 'high' ? 'Important' : priority === 'medium' ? 'Helpful' : 'Advanced';
    
    return (
      <Pressable
        onPress={() => setExpandedFAQ(expandedFAQ === index ? null : index)}
        style={({ pressed }) => [
          {
            backgroundColor: pressed ? colors.ripple : 'transparent',
            borderRadius: 8,
            marginHorizontal: -4,
            paddingHorizontal: 4,
          }
        ]}
      >
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}>
          {/* Item Icon */}
          <View style={{ 
            width: 40, 
            height: 40, 
            borderRadius: 20, 
            backgroundColor: colors.surfaceVariant,
            alignItems: 'center', 
            justifyContent: 'center',
            marginRight: 12
          }}>
            <Ionicons 
              name={icon} 
              size={20} 
              color={priorityColor} 
            />
          </View>
          
          {/* Item Details - Proper Single Row Layout */}
          <View style={{ flex: 1 }}>
            <Text style={{ 
              fontSize: 14, 
              fontWeight: '600', 
              color: colors.textPrimary,
              marginBottom: 2
            }}>
              {question}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ 
                fontSize: 12,
                color: colors.textSecondary 
              }}>
                {category}
              </Text>
              <View style={{
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 8,
                backgroundColor: priorityColor + '20'
              }}>
                <Text style={{
                  fontSize: 10,
                  fontWeight: '600',
                  color: priorityColor
                }}>
                  {priorityText}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  const handleContactSupport = () => {
    Alert.alert(
      'Contact Support',
      'How would you like to contact us?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Email', 
          onPress: () => Linking.openURL('mailto:support@billchop.com')
        },
        { 
          text: 'Live Chat', 
          onPress: () => Alert.alert('Live Chat', 'Live chat is coming soon!')
        }
      ]
    );
  };

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background
    }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="Help Center"
        subtitle="Get help with all app features"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />

      <ScrollView 
        style={{ flex: 1 }} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Quick Help Categories */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Quick Help Categories"
            subtitle="Jump to specific feature help"
            icon="help-circle"
            isExpanded={expandedSections.categories}
            onToggle={() => toggleSection('categories')}
            color="#3B82F6"
          />
          
          {expandedSections.categories && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {helpCategories.map((category, index) => (
                <Pressable
                  key={index}
                  style={({ pressed }) => [
                    {
                      backgroundColor: pressed ? colors.ripple : 'transparent',
                      borderRadius: 8,
                      marginHorizontal: -4,
                      paddingHorizontal: 4,
                    }
                  ]}
                  onPress={category.onPress}
                >
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: index === helpCategories.length - 1 ? 0 : 1,
                    borderBottomColor: colors.border,
                  }}>
                    {/* Item Icon */}
                    <View style={{ 
                      width: 40, 
                      height: 40, 
                      borderRadius: 20, 
                      backgroundColor: colors.surfaceVariant,
                      alignItems: 'center', 
                      justifyContent: 'center',
                      marginRight: 12
                    }}>
                      <Ionicons 
                        name={category.icon} 
                        size={20} 
                        color={category.color} 
                      />
                    </View>
                    
                    {/* Item Details - Proper Single Row Layout */}
                    <View style={{ flex: 1 }}>
                      <Text style={{ 
                        fontSize: 14, 
                        fontWeight: '600', 
                        color: colors.textPrimary,
                        marginBottom: 2
                      }}>
                        {category.title}
                      </Text>
                      <Text style={{ 
                        fontSize: 12,
                        color: colors.textSecondary 
                      }}>
                        {category.description}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* High Priority FAQs */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Essential Help Topics"
            subtitle="Most important features and common questions"
            icon="star"
            isExpanded={expandedSections.essential}
            onToggle={() => toggleSection('essential')}
            color="#EF4444"
          />
          
          {expandedSections.essential && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {highPriorityFAQs.map((faq, index) => (
                <View key={index}>
                  <FAQItem
                    question={faq.q}
                    answer={faq.a}
                    category={faq.category}
                    icon={faq.icon}
                    index={index}
                    priority={faq.priority}
                  />
                  {index < highPriorityFAQs.length - 1 && (
                    <View style={{
                      height: 1,
                      backgroundColor: colors.border,
                      marginVertical: 8,
                    }} />
                  )}
                  {expandedFAQ === index && (
                    <Text style={{ 
                      fontSize: 14, 
                      marginTop: 12, 
                      marginLeft: 64,
                      marginRight: 16,
                      lineHeight: 22, 
                      color: colors.textSecondary,
                      backgroundColor: colors.card,
                      padding: 16,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.border
                    }}>
                      {faq.a}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Medium Priority FAQs */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Feature Guides"
            subtitle="Detailed guides for advanced features"
            icon="book"
            isExpanded={expandedSections.features}
            onToggle={() => toggleSection('features')}
            color="#F59E0B"
          />
          
          {expandedSections.features && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {mediumPriorityFAQs.map((faq, index) => (
                <View key={index}>
                  <FAQItem
                    question={faq.q}
                    answer={faq.a}
                    category={faq.category}
                    icon={faq.icon}
                    index={index + highPriorityFAQs.length}
                    priority={faq.priority}
                  />
                  {index < mediumPriorityFAQs.length - 1 && (
                    <View style={{
                      height: 1,
                      backgroundColor: colors.border,
                      marginVertical: 8,
                    }} />
                  )}
                  {expandedFAQ === index + highPriorityFAQs.length && (
                    <Text style={{ 
                      fontSize: 14, 
                      marginTop: 12, 
                      marginLeft: 64,
                      marginRight: 16,
                      lineHeight: 22, 
                      color: colors.textSecondary,
                      backgroundColor: colors.card,
                      padding: 16,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.border
                    }}>
                      {faq.a}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Low Priority FAQs */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Advanced Usage"
            subtitle="Expert tips and advanced configurations"
            icon="school"
            isExpanded={expandedSections.advanced}
            onToggle={() => toggleSection('advanced')}
            color="#10B981"
          />
          
          {expandedSections.advanced && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {lowPriorityFAQs.map((faq, index) => (
                <View key={index}>
                  <FAQItem
                    question={faq.q}
                    answer={faq.a}
                    category={faq.category}
                    icon={faq.icon}
                    index={index + highPriorityFAQs.length + mediumPriorityFAQs.length}
                    priority={faq.priority}
                  />
                  {index < lowPriorityFAQs.length - 1 && (
                    <View style={{
                      height: 1,
                      backgroundColor: colors.border,
                      marginVertical: 8,
                    }} />
                  )}
                  {expandedFAQ === index + highPriorityFAQs.length + mediumPriorityFAQs.length && (
                    <Text style={{ 
                      fontSize: 14, 
                      marginTop: 12, 
                      marginLeft: 64,
                      marginRight: 16,
                      lineHeight: 22, 
                      color: colors.textSecondary,
                      backgroundColor: colors.card,
                      padding: 16,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.border
                    }}>
                      {faq.a}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Contact & Support */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Contact & Support"
            subtitle="Get help from our support team"
            icon="headset"
            isExpanded={expandedSections.support}
            onToggle={() => toggleSection('support')}
            color="#8B5CF6"
          />
          
          {expandedSections.support && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Contact Support",
                  subtitle: "Email or live chat with our team",
                  icon: "mail" as keyof typeof Ionicons.glyphMap,
                  color: "#8B5CF6",
                  onPress: handleContactSupport
                },
                {
                  title: "User Guide",
                  subtitle: "Comprehensive app documentation",
                  icon: "document-text" as keyof typeof Ionicons.glyphMap,
                  color: "#8B5CF6",
                  onPress: () => navigation.navigate('UserGuide')
                },
                {
                  title: "Community Guidelines",
                  subtitle: "Learn about community rules and safety",
                  icon: "people-circle" as keyof typeof Ionicons.glyphMap,
                  color: "#8B5CF6",
                  onPress: () => navigation.navigate('CommunityGuidelines')
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => [
                    {
                      backgroundColor: pressed ? colors.ripple : 'transparent',
                      borderRadius: 8,
                      marginHorizontal: -4,
                      paddingHorizontal: 4,
                    }
                  ]}
                  onPress={item.onPress}
                >
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: index === array.length - 1 ? 0 : 1,
                    borderBottomColor: colors.border,
                  }}>
                    {/* Item Icon */}
                    <View style={{ 
                      width: 40, 
                      height: 40, 
                      borderRadius: 20, 
                      backgroundColor: colors.surfaceVariant,
                      alignItems: 'center', 
                      justifyContent: 'center',
                      marginRight: 12
                    }}>
                      <Ionicons 
                        name={item.icon} 
                        size={20} 
                        color={item.color} 
                      />
                    </View>
                    
                    {/* Item Details - Proper Single Row Layout */}
                    <View style={{ flex: 1 }}>
                      <Text style={{ 
                        fontSize: 14, 
                        fontWeight: '600', 
                        color: colors.textPrimary,
                        marginBottom: 2
                      }}>
                        {item.title}
                      </Text>
                      <Text style={{ 
                        fontSize: 12,
                        color: colors.textSecondary 
                      }}>
                        {item.subtitle}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Additional Resources */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Additional Resources"
            subtitle="Extra help and learning materials"
            icon="library"
            isExpanded={expandedSections.resources}
            onToggle={() => toggleSection('resources')}
            color="#F59E0B"
          />
          
          {expandedSections.resources && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <View style={{
                padding: 16,
                backgroundColor: colors.card,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.border
              }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 8
                }}>
                  🎥 Video Tutorials
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: colors.textSecondary,
                  lineHeight: 20,
                  marginBottom: 12
                }}>
                  Step-by-step video guides for all major features. Coming soon!
                </Text>
                <View style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8,
                  backgroundColor: colors.warning + '20',
                  alignSelf: 'flex-start'
                }}>
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: colors.warning
                  }}>
                    Coming Soon
                  </Text>
                </View>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}