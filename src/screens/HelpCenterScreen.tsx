import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function HelpCenterScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  
  const faqs: Array<{
    q: string;
    a: string;
    category: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    { 
      q: 'How to split an expense?', 
      a: 'Go to Split, tap + and enter the details. Select members and save. You can also scan receipts for automatic expense detection.',
      category: 'Expenses',
      icon: 'receipt'
    },
    { 
      q: 'How to create a chore?', 
      a: 'Go to Chores, tap +, set due date and assign members. You can set recurring chores and track completion.',
      category: 'Chores',
      icon: 'checkmark-circle'
    },
    { 
      q: 'How to post in Community?', 
      a: 'Community → + Create Post. Choose a type, add content and photos, and post. Engage with other members!',
      category: 'Community',
      icon: 'people'
    },
    { 
      q: 'How to manage budgets?', 
      a: 'Go to Personal → Budgets. Create categories, set limits, and track spending. Get alerts when approaching limits.',
      category: 'Budgeting',
      icon: 'wallet'
    },
    { 
      q: 'How to settle up with friends?', 
      a: 'Go to Split → Balances. See who owes what and use the Settle Up button to record payments.',
      category: 'Payments',
      icon: 'card'
    },
    { 
      q: 'How to invite friends?', 
      a: 'Go to Split → Friends → Add Friend. Enter their email or phone number to send an invitation.',
      category: 'Friends',
      icon: 'person-add'
    }
  ];

  const helpCategories: Array<{
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
  }> = [
    { title: 'Getting Started', icon: 'rocket', color: colors.primary },
    { title: 'Expenses & Splitting', icon: 'receipt', color: colors.success },
    { title: 'Chores & Tasks', icon: 'checkmark-circle', color: colors.secondary },
    { title: 'Community', icon: 'people', color: colors.accent },
    { title: 'Settings & Privacy', icon: 'settings', color: colors.warning }
  ];

  const HelpSection = ({ 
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

  const FAQItem = ({ 
    question, 
    answer, 
    category, 
    icon, 
    index 
  }: {
    question: string;
    answer: string;
    category: string;
    icon: keyof typeof Ionicons.glyphMap;
    index: number;
  }) => (
    <Pressable
      onPress={() => setExpandedFAQ(expandedFAQ === index ? null : index)}
      className="py-3 border-b border-gray-200 dark:border-gray-700"
      style={{ borderColor: colors.border }}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <View 
            className="w-8 h-8 rounded-full items-center justify-center mr-3"
            style={{ backgroundColor: colors.primary + '20' }}
          >
            <Ionicons name={icon} size={16} color={colors.primary} />
          </View>
          <View className="flex-1">
            <Text className="font-medium" style={{ color: colors.textPrimary }}>
              {question}
            </Text>
            <Text className="text-xs mt-1" style={{ color: colors.textSecondary }}>
              {category}
            </Text>
          </View>
        </View>
        
        <Ionicons 
          name={expandedFAQ === index ? 'chevron-up' : 'chevron-down'} 
          size={20} 
          color={colors.textSecondary} 
        />
      </View>
      
      {expandedFAQ === index && (
        <Text className="text-sm mt-3 leading-5" style={{ color: colors.textSecondary }}>
          {answer}
        </Text>
      )}
    </Pressable>
  );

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
            Help Center
          </Text>
          <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
            Get help and find answers
          </Text>
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Quick Help Categories */}
        <HelpSection
          title="Quick Help"
          icon="help-circle"
          color={colors.primary}
        >
          <View className="flex-row flex-wrap gap-3">
            {helpCategories.map((category, index) => (
              <Pressable
                key={index}
                className="flex-1 min-w-[45%] py-4 px-3 rounded-xl items-center"
                style={{ 
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border
                }}
              >
                <View 
                  className="w-12 h-12 rounded-full items-center justify-center mb-2"
                  style={{ backgroundColor: category.color + '20' }}
                >
                  <Ionicons name={category.icon} size={24} color={category.color} />
                </View>
                <Text className="text-sm font-medium text-center" style={{ color: colors.textPrimary }}>
                  {category.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </HelpSection>

        {/* Frequently Asked Questions */}
        <HelpSection
          title="Frequently Asked Questions"
          icon="chatbubble-ellipses"
          color={colors.secondary}
        >
          {faqs.map((faq, index) => (
            <FAQItem
              key={index}
              question={faq.q}
              answer={faq.a}
              category={faq.category}
              icon={faq.icon}
              index={index}
            />
          ))}
        </HelpSection>

        {/* Contact & Support */}
        <HelpSection
          title="Contact & Support"
          icon="headset"
          color={colors.success}
        >
          <Pressable
            onPress={handleContactSupport}
            className="flex-row items-center justify-between py-3"
          >
            <View className="flex-row items-center flex-1">
              <View 
                className="w-8 h-8 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.success + '20' }}
              >
                <Ionicons name="mail" size={16} color={colors.success} />
              </View>
              <View className="flex-1">
                <Text className="font-medium" style={{ color: colors.textPrimary }}>
                  Contact Support
                </Text>
                <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                  Get help from our support team
                </Text>
              </View>
            </View>
            
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </Pressable>
          
          <Pressable
            onPress={() => Alert.alert('Live Chat', 'Live chat is coming soon!')}
            className="flex-row items-center justify-between py-3"
          >
            <View className="flex-row items-center flex-1">
              <View 
                className="w-8 h-8 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.success + '20' }}
              >
                <Ionicons name="chatbubbles" size={16} color={colors.success} />
              </View>
              <View className="flex-1">
                <Text className="font-medium" style={{ color: colors.textPrimary }}>
                  Live Chat
                </Text>
                <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                  Chat with support in real-time
                </Text>
              </View>
            </View>
            
            <View className="px-2 py-1 rounded-full" style={{ backgroundColor: colors.warning + '20' }}>
              <Text className="text-xs font-medium" style={{ color: colors.warning }}>
                Soon
              </Text>
            </View>
          </Pressable>
        </HelpSection>

        {/* Additional Resources */}
        <HelpSection
          title="Additional Resources"
          icon="library"
          color={colors.accent}
        >
          <Pressable
            onPress={() => Alert.alert('Video Tutorials', 'Video tutorials are coming soon!')}
            className="flex-row items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700"
            style={{ borderColor: colors.border }}
          >
            <View className="flex-row items-center flex-1">
              <View 
                className="w-8 h-8 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.accent + '20' }}
              >
                <Ionicons name="play-circle" size={16} color={colors.accent} />
              </View>
              <View className="flex-1">
                <Text className="font-medium" style={{ color: colors.textPrimary }}>
                  Video Tutorials
                </Text>
                <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                  Learn with step-by-step videos
                </Text>
              </View>
            </View>
            
            <View className="px-2 py-1 rounded-full" style={{ backgroundColor: colors.warning + '20' }}>
              <Text className="text-xs font-medium" style={{ color: colors.warning }}>
                Soon
              </Text>
            </View>
          </Pressable>
          
          <Pressable
            onPress={() => Alert.alert('User Guide', 'User guide is coming soon!')}
            className="flex-row items-center justify-between py-3"
          >
            <View className="flex-row items-center flex-1">
              <View 
                className="w-8 h-8 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.accent + '20' }}
              >
                <Ionicons name="document-text" size={16} color={colors.accent} />
              </View>
              <View className="flex-1">
                <Text className="font-medium" style={{ color: colors.textPrimary }}>
                  User Guide
                </Text>
                <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                  Comprehensive app documentation
                </Text>
              </View>
            </View>
            
            <View className="px-2 py-1 rounded-full" style={{ backgroundColor: colors.warning + '20' }}>
              <Text className="text-xs font-medium" style={{ color: colors.warning }}>
                Soon
              </Text>
            </View>
          </Pressable>
        </HelpSection>
      </ScrollView>
    </View>
  );
}


