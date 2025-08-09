import React, { useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, Alert, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useChoreStore } from '../state/useChoreStore';
import { safeAIService } from '../services/SafeAIService';
import Animated, { FadeInUp, FadeInDown, SlideInRight } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  isTyping?: boolean;
}

const QUICK_ACTIONS = [
  { 
    id: 'analyze', 
    title: '📊 Analyze Spending', 
    subtitle: 'Get insights on your spending patterns',
    prompt: 'Analyze my recent spending patterns and give me insights',
    color: '#3B82F6'
  },
  { 
    id: 'budget', 
    title: '💰 Budget Help', 
    subtitle: 'Create and manage budgets',
    prompt: 'Help me create a budget based on my spending',
    color: '#10B981'
  },
  { 
    id: 'split', 
    title: '🧾 Split Bill', 
    subtitle: 'Split expenses with friends',
    prompt: 'Help me split a bill with my roommates',
    color: '#F59E0B'
  },
  { 
    id: 'goals', 
    title: '🎯 Goal Progress', 
    subtitle: 'Track your financial goals',
    prompt: 'How am I doing with my financial goals?',
    color: '#8B5CF6'
  },
  { 
    id: 'save', 
    title: '💡 Save Money', 
    subtitle: 'Get money-saving tips',
    prompt: 'Give me tips to save money as an international student',
    color: '#EF4444'
  },
  { 
    id: 'currency', 
    title: '💱 Currency Help', 
    subtitle: 'Manage multi-currency expenses',
    prompt: 'Help me manage expenses in different currencies',
    color: '#06B6D4'
  }
];

export default function AIChatScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, friends, settings } = useUserStore();
  const isDark = settings.theme === 'dark';
  const { expenses, personalExpenses, budgets, financialGoals, getUserBalance, addExpense, settleBalance } = useExpenseStore();
  const { chores, getUserPoints } = useChoreStore();
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      content: `Hi ${currentUser?.name || 'there'}! 👋 I'm Finley, your intelligent financial assistant.\n\n🧠 **What I can do for you:**\n• Check your balances and who owes what\n• Help split any bill or expense\n• Track your spending and budgets\n• Settle up with friends\n• Provide smart money insights\n• Navigate to any app feature\n\n💡 **Just ask me naturally:** "Who owes me money?", "Split dinner bill with Sarah", "Add $50 expense", etc.\n\nWhat would you like help with today?`,
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const userId = currentUser?.id || '';
  const userPersonalExpenses = personalExpenses.filter(e => e.userId === userId);
  const totalIncome = userPersonalExpenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
  const totalExpenses = userPersonalExpenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
  const netBalance = totalIncome - totalExpenses;

  const buildChatContext = (): EnhancedChatContext => ({
    expenses,
    personalExpenses: userPersonalExpenses,
    budgets: budgets.filter(b => b.userId === userId),
    goals: financialGoals.filter(g => g.userId === userId),
    chores: chores.filter(c => c.assignedTo === userId),
    friends,
    currentUser,
    userBalance: getUserBalance(userId),
    navigation,
    addExpense,
    settleBalance
  });

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      content: text.trim(),
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    // Add typing indicator
    const typingMessage: ChatMessage = {
      id: 'typing',
      content: '',
      isUser: false,
      timestamp: new Date(),
      isTyping: true
    };
    setMessages(prev => [...prev, typingMessage]);

    try {
      const context = buildChatContext();
      const response = await safeAIService.chat(text.trim(), context);
      
      // Remove typing indicator and add AI response
      setMessages(prev => prev.filter(msg => msg.id !== 'typing').concat({
        id: Date.now().toString(),
        content: response.message,
        isUser: false,
        timestamp: new Date()
      }));
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => prev.filter(msg => msg.id !== 'typing').concat({
        id: Date.now().toString(),
        content: "I'm sorry, I'm having trouble right now. Please try again in a moment! 😊",
        isUser: false,
        timestamp: new Date()
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: typeof QUICK_ACTIONS[0]) => {
    sendMessage(action.prompt);
  };

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const ChatBubble = ({ message }: { message: ChatMessage }) => (
    <Animated.View 
      entering={SlideInRight}
      style={{
        marginBottom: 16,
        alignItems: message.isUser ? 'flex-end' : 'flex-start',
      }}
    >
      <View 
        style={{
          maxWidth: '80%',
          borderRadius: 20,
          padding: 16,
          backgroundColor: message.isUser 
            ? (isDark ? '#3B82F6' : '#3B82F6')
            : (isDark ? '#374151' : '#F3F4F6'),
          borderBottomRightRadius: message.isUser ? 4 : 20,
          borderBottomLeftRadius: message.isUser ? 20 : 4,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 2,
        }}
      >
        {message.isTyping ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              <View 
                style={{ 
                  width: 8, 
                  height: 8, 
                  borderRadius: 4,
                  backgroundColor: isDark ? '#9CA3AF' : '#6B7280'
                }}
              />
              <View 
                style={{ 
                  width: 8, 
                  height: 8, 
                  borderRadius: 4,
                  backgroundColor: isDark ? '#9CA3AF' : '#6B7280'
                }}
              />
              <View 
                style={{ 
                  width: 8, 
                  height: 8, 
                  borderRadius: 4,
                  backgroundColor: isDark ? '#9CA3AF' : '#6B7280'
                }}
              />
            </View>
          </View>
        ) : (
          <Text 
            style={{ 
              fontSize: 16,
              lineHeight: 24,
              color: message.isUser ? 'white' : (isDark ? '#FFFFFF' : '#111827')
            }}
          >
            {message.content}
          </Text>
        )}
      </View>
      <Text 
        style={{ 
          fontSize: 12,
          marginTop: 4,
          marginHorizontal: 8,
          color: isDark ? '#9CA3AF' : '#6B7280'
        }}
      >
        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </Text>
    </Animated.View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? '#111827' : '#FFFFFF' }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <LinearGradient
          colors={isDark ? ['#1F2937', '#111827'] : ['#FFFFFF', '#F9FAFB']}
          style={{ flex: 1 }}
        >
          {/* Header */}
          <View 
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 20,
              paddingVertical: 16,
              borderBottomWidth: 1,
              borderBottomColor: isDark ? '#374151' : '#E5E7EB',
              backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            }}
          >
            <Pressable
              onPress={() => navigation.goBack()}
              style={{
                padding: 8,
                borderRadius: 8,
                backgroundColor: isDark ? '#374151' : '#F3F4F6',
                marginRight: 16,
              }}
            >
              <Ionicons name="arrow-back" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: '#3B82F6',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name="brain" size={18} color="white" />
                </View>
                <Text style={{ 
                  fontSize: 20,
                  fontWeight: '700',
                  color: isDark ? '#FFFFFF' : '#111827'
                }}>
                  BillChop AI
                </Text>
              </View>
              <Text style={{ 
                fontSize: 14,
                color: isDark ? '#9CA3AF' : '#6B7280'
              }}>
                Your smart financial assistant
              </Text>
            </View>
            <Pressable
              onPress={() => {
                Alert.alert(
                  'Clear Chat',
                  'Are you sure you want to clear the conversation history?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { 
                      text: 'Clear', 
                      style: 'destructive',
                      onPress: () => {
                        setMessages([messages[0]]); // Keep welcome message
                        // aiAssistant.clearHistory();
                      }
                    }
                  ]
                );
              }}
              style={{
                padding: 8,
                borderRadius: 8,
                backgroundColor: isDark ? '#374151' : '#F3F4F6',
              }}
            >
              <Ionicons name="refresh" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
            </Pressable>
          </View>

          {/* Quick Actions */}
          {messages.length <= 1 && (
            <Animated.View 
              entering={FadeInDown}
              style={{ paddingHorizontal: 20, paddingVertical: 16 }}
            >
              <Text style={{ 
                fontSize: 18,
                fontWeight: '600',
                marginBottom: 16,
                color: isDark ? '#FFFFFF' : '#111827'
              }}>
                Quick Actions
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {QUICK_ACTIONS.map(action => (
                    <Pressable
                      key={action.id}
                      onPress={() => handleQuickAction(action)}
                      style={{
                        borderRadius: 16,
                        padding: 16,
                        minWidth: 140,
                        backgroundColor: isDark ? '#374151' : '#FFFFFF',
                        borderWidth: 1,
                        borderColor: isDark ? '#4B5563' : '#E5E7EB',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                        elevation: 2,
                      }}
                    >
                      <Text 
                        style={{ 
                          fontSize: 16,
                          fontWeight: '600',
                          color: isDark ? '#FFFFFF' : '#111827',
                          marginBottom: 4,
                        }}
                        numberOfLines={1}
                      >
                        {action.title}
                      </Text>
                      <Text 
                        style={{ 
                          fontSize: 12,
                          color: isDark ? '#9CA3AF' : '#6B7280',
                        }}
                        numberOfLines={2}
                      >
                        {action.subtitle}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </Animated.View>
          )}

          {/* Chat Messages */}
          <ScrollView 
            ref={scrollViewRef}
            style={{ flex: 1, paddingHorizontal: 20 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 16 }}
          >
            {messages.map(message => (
              <ChatBubble key={message.id} message={message} />
            ))}
          </ScrollView>

          {/* Input Area */}
          <View 
            style={{
              paddingHorizontal: 20,
              paddingVertical: 16,
              backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
              borderTopWidth: 1,
              borderTopColor: isDark ? '#374151' : '#E5E7EB',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
              <View 
                style={{
                  flex: 1,
                  borderRadius: 24,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  backgroundColor: isDark ? '#374151' : '#F3F4F6',
                  borderWidth: 1,
                  borderColor: isDark ? '#4B5563' : '#E5E7EB',
                  maxHeight: 120,
                }}
              >
                <TextInput
                  value={inputText}
                  onChangeText={setInputText}
                  placeholder="Ask about expenses, budgets, goals..."
                  placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                  multiline
                  style={{ 
                    color: isDark ? '#FFFFFF' : '#111827',
                    fontSize: 16,
                    minHeight: 20,
                  }}
                  onSubmitEditing={() => sendMessage(inputText)}
                  editable={!isLoading}
                />
              </View>
              <Pressable
                onPress={() => sendMessage(inputText)}
                disabled={!inputText.trim() || isLoading}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: (!inputText.trim() || isLoading) 
                    ? (isDark ? '#374151' : '#E5E7EB')
                    : '#3B82F6',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 2,
                }}
              >
                <Ionicons 
                  name={isLoading ? "hourglass" : "send"} 
                  size={20} 
                  color={(!inputText.trim() || isLoading) ? (isDark ? '#9CA3AF' : '#6B7280') : 'white'} 
                />
              </Pressable>
            </View>
          </View>
        </LinearGradient>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}