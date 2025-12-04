/**
 * Enhanced AI Chat Screen - Redesigned with Visual Intelligence
 * 
 * Integrates trained AI services with rich visual components:
 * - Chart visualizations
 * - Metric cards
 * - Coaching cards
 * - Confirmation system
 * - Voice input
 * - Receipt scanning
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, Alert, SafeAreaView, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useChoreStore } from '../state/useChoreStore';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp, FadeInDown, SlideInRight } from 'react-native-reanimated';

// AI Services
import { EnhancedAIService, EnhancedAIResponse } from '../services/EnhancedAIService';
import { aiConfirmationSystem, AIConfirmationRequest } from '../services/AIConfirmationSystem';
import { matchUserInput } from '../services/AITrainingPatterns';
import UnifiedReceiptAnalysisService from '../services/UnifiedReceiptAnalysisService';

// UI Components
import { 
  BoldCard, 
  BoldMetricCard, 
  BoldActionButton,
  SectionHeader
} from '../components/UIComponents';
import { CustomPieChart, CustomBarChart, MiniDonutChart } from '../components/CustomCharts';
import FinancialCoachingCard from '../components/FinancialCoachingCard';
import { NextGenFinanceChart } from '../components/NextGenFinanceChart';
import VoiceAssistant from '../components/VoiceAssistant';
import AIBillchopModal from '../components/AIBillchopModal';
import * as ImagePicker from 'expo-image-picker';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  isTyping?: boolean;
  aiResponse?: EnhancedAIResponse;
}

const QUICK_ACTIONS = [
  { 
    id: 'scan', 
    title: '📸 Scan Receipt', 
    subtitle: 'Auto-extract details',
    icon: 'camera' as const,
    color: '#10B981',
    action: 'scan'
  },
  { 
    id: 'analyze', 
    title: '📊 Analyze Spending', 
    subtitle: 'View insights',
    icon: 'analytics' as const,
    color: '#F59E0B',
    action: 'analyze'
  },
  { 
    id: 'split', 
    title: '🧾 Split Bill', 
    subtitle: 'Calculate shares',
    icon: 'people' as const,
    color: '#8B5CF6',
    action: 'split'
  },
];

export default function EnhancedAIChatScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { currentUser, friends } = useUserStore();
  const { personalExpenses, budgets, financialGoals, addPersonalExpense } = useExpenseStore();
  const { chores } = useChoreStore();
  
  // Initialize AI service
  const aiService = new EnhancedAIService();
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      content: `Hi ${currentUser?.name || 'there'}! 👋 I'm your AI voice assistant.\n\n✨ **What I can do:**\n• 🎤 Voice commands (tap mic to speak)\n• 💰 Add expenses and income\n• 🧾 Split bills with friends/groups\n• 📸 Scan receipts\n• 📊 Analyze your spending\n• 🎯 Track budgets and goals\n\n💬 **Just speak or type naturally:**\n• "Add 100 dollars income"\n• "Split 50 with John"\n• "I spent 20 on lunch"\n• "Show my food expenses"\n\nTap 🎤 to start speaking!`,
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [currentConfirmation, setCurrentConfirmation] = useState<AIConfirmationRequest | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // Subscribe to confirmation requests
  useEffect(() => {
    const unsubscribe = aiConfirmationSystem.subscribe((request) => {
      if (request) {
        setCurrentConfirmation(request);
        setShowConfirmation(true);
      } else {
        setShowConfirmation(false);
        setCurrentConfirmation(null);
      }
    });
    return unsubscribe;
  }, []);

  const buildChatContext = () => {
    // Get current user's balance
    const { getUserBalance, balances } = useExpenseStore.getState();
    const userBalance = currentUser ? getUserBalance(currentUser.id) : null;

    return {
      expenses: [],
      personalExpenses: personalExpenses.filter(e => e.userId === currentUser?.id),
      personalIncome: personalExpenses.filter(e => e.userId === currentUser?.id && e.type === 'income'),
      budgets: budgets.filter(b => b.userId === currentUser?.id),
      goals: financialGoals.filter(g => g.userId === currentUser?.id),
      userBalance,
      balances,
      friends,
      groups: [],
      communityPosts: [],
      marketplaceItems: [],
      roomListings: [],
      roommateSearches: [],
      events: [],
      chores: chores.filter(c => c.assignedTo === currentUser?.id),
      completedChores: [],
      rides: [],
      rideHistory: [],
      currentUser,
      notifications: [],
      spendingPatterns: [],
      monthlyReports: [],
    };
  };

  const sendMessage = useCallback(async (text: string) => {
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
      // Use the new comprehensive AI service
      const aiResponse = await aiService.chat(text, buildChatContext());

      // Remove typing indicator and add AI response
      setMessages(prev => prev.filter(msg => msg.id !== 'typing').concat({
        id: Date.now().toString(),
        content: aiResponse.message,
        isUser: false,
        timestamp: new Date(),
        aiResponse
      }));

      // Handle actions if any (now they're attached to the message for rendering)
      if (aiResponse.actions && aiResponse.actions.length > 0) {
        console.log('[AI] Generated actions:', aiResponse.actions.map(a => a.label));
      }

    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => prev.filter(msg => msg.id !== 'typing').concat({
        id: Date.now().toString(),
        content: "I'm sorry, I encountered an error. Please try again! 😊",
        isUser: false,
        timestamp: new Date()
      }));
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, aiService, currentUser?.id, personalExpenses, budgets, financialGoals, chores, friends]);

  const handleQuickAction = useCallback(async (action: typeof QUICK_ACTIONS[0]) => {
    switch (action.action) {
      case 'voice':
        // Open voice assistant modal
        setShowVoiceModal(true);
        break;

      case 'scan':
        // Open camera for receipt scanning
        await handleReceiptScan();
        break;

      case 'analyze':
        // Analyze spending with AI
        sendMessage('Analyze my spending for this month');
        break;

      case 'split':
        // Open smart split bill modal
        setShowSplitModal(true);
        break;
    }
  }, [setShowVoiceModal, setShowSplitModal, sendMessage]);

  const handleInputChange = useCallback((text: string) => {
    setInputText(text);
  }, []);

  const handleVoiceInput = useCallback((transcribedText: string) => {
    setInputText(transcribedText);
    setShowVoiceModal(false);
    // Optionally auto-send the transcribed text
    // sendMessage(transcribedText);
  }, []);

  const handleVoiceError = useCallback((error: string) => {
    // Handle voice recording errors gracefully
    console.log('Voice recording error:', error);
    // You could show a toast or modal here if needed
  }, []);

  const handleReceiptScan = async () => {
    try {
      // Request camera permission
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Camera permission is needed to scan receipts',
          [{ text: 'OK' }]
        );
        return;
      }

      // Launch camera
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
        allowsEditing: true,
      });

      if (!result.canceled) {
        // Add loading message
        const loadingMessage: ChatMessage = {
          id: 'receipt_loading',
          content: '📸 Scanning receipt...',
          isUser: false,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, loadingMessage]);

        // Process with OCR (using new Unified service)
        const receiptService = UnifiedReceiptAnalysisService.getInstance();
        const receiptData = await receiptService.analyzeReceipt(result.assets[0].uri, {
          userId: currentUser?.id || '',
          offline: false,
          skipLLM: false,
          skipValidation: false,
        });

        // Remove loading message
        setMessages(prev => prev.filter(m => m.id !== 'receipt_loading'));

        if (receiptData) {
          const receiptDate = receiptData.date ? new Date(receiptData.date) : new Date();
          const aiResponse: EnhancedAIResponse = {
            message: `✅ Receipt scanned successfully!\n\n📍 Merchant: ${receiptData.merchant}\n💰 Total: $${receiptData.total.toFixed(2)}\n📁 Category: ${receiptData.category || 'other'}\n📅 Date: ${receiptDate.toLocaleDateString()}\n🎯 Confidence: ${Math.round((receiptData.confidence || 0) * 100)}%`,
            visualType: 'action',
            visualData: {
              type: 'receipt_preview',
              data: receiptData,
            },
            requiresConfirmation: true,
            confirmationType: 'expense',
            confirmationData: {
              amount: receiptData.total,
              category: receiptData.category || 'other',
              merchant: receiptData.merchant,
              date: receiptDate,
              description: `Receipt from ${receiptData.merchant}`,
            },
            actions: [
              {
                id: 'create',
                label: 'Create Expense',
                icon: 'checkmark-circle',
                action: 'confirm',
                requiresConfirmation: true,
              },
              {
                id: 'edit',
                label: 'Edit Details',
                icon: 'create',
                action: 'update',
              },
            ],
            confidence: receiptData.confidence,
            category: 'financial',
          };

          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            content: aiResponse.message,
            isUser: false,
            timestamp: new Date(),
            aiResponse,
          }]);
        } else {
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            content: '❌ Failed to scan receipt. Please enter details manually or try again with better lighting.',
            isUser: false,
            timestamp: new Date(),
          }]);
        }
      }
    } catch (error) {
      console.error('Receipt scan error:', error);
      Alert.alert('Scan Failed', 'Please try again or enter details manually');
    }
  };


  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const renderAIResponse = (message: ChatMessage) => {
    if (!message.aiResponse) return null;

    const { aiResponse } = message;

    return (
      <View style={{ marginTop: 12 }}>
        {/* Render based on visual type */}
        {aiResponse.visualType === 'metric' && aiResponse.visualData && (
          <BoldMetricCard
            title={aiResponse.visualData.title || 'Metric'}
            value={aiResponse.visualData.value}
            subtitle={aiResponse.visualData.subtitle}
            icon={aiResponse.visualData.icon}
            trend={aiResponse.visualData.trend}
          />
        )}

        {aiResponse.visualType === 'chart' && aiResponse.visualData && (
          <View style={{ marginVertical: 12 }}>
            {/* Show metrics */}
            {aiResponse.visualData.metrics && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <View style={{ 
                  flex: 1, 
                  minWidth: '45%',
                  padding: 16, 
                  backgroundColor: colors.surface, 
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border 
                }}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>Income</Text>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: '#10B981', marginTop: 4 }}>
                    ${aiResponse.visualData.metrics.totalIncome?.toFixed(2)}
                  </Text>
                </View>
                <View style={{ 
                  flex: 1, 
                  minWidth: '45%',
                  padding: 16, 
                  backgroundColor: colors.surface, 
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border 
                }}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>Expenses</Text>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: '#EF4444', marginTop: 4 }}>
                    ${aiResponse.visualData.metrics.totalExpenses?.toFixed(2)}
                  </Text>
                </View>
                <View style={{ 
                  flex: 1, 
                  minWidth: '45%',
                  padding: 16, 
                  backgroundColor: colors.surface, 
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border 
                }}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>Savings Rate</Text>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: colors.primary, marginTop: 4 }}>
                    {aiResponse.visualData.metrics.savingsRate}%
                  </Text>
                </View>
              </View>
            )}

            {/* Show chart */}
            {aiResponse.visualData.chartData && aiResponse.visualData.chartData.length > 0 && (
              <View style={{ 
                backgroundColor: colors.surface, 
                borderRadius: 16, 
                padding: 16,
                borderWidth: 1,
                borderColor: colors.border 
              }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                  Category Breakdown
                </Text>
                <MiniDonutChart 
                  data={aiResponse.visualData.chartData.map((item: any, index: number) => ({
                    value: item.amount,
                    label: item.category,
                    color: ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4'][index % 6]
                  }))}
                  size={200}
                />
              </View>
            )}
          </View>
        )}

        {aiResponse.visualType === 'list' && aiResponse.visualData && (
          <View style={{ 
            backgroundColor: colors.surface, 
            borderRadius: 12, 
            padding: 16,
            marginTop: 8,
            borderWidth: 1,
            borderColor: colors.border 
          }}>
            {aiResponse.visualData.participants?.map((participant: any, index: number) => (
              <View key={index} style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between',
                paddingVertical: 8,
                borderBottomWidth: index < aiResponse.visualData.participants.length - 1 ? 1 : 0,
                borderBottomColor: colors.border
              }}>
                <Text style={{ fontSize: 15, color: colors.textPrimary }}>{participant.name}</Text>
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.primary }}>
                  ${participant.amount?.toFixed(2)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Show reasoning */}
        {aiResponse.reasoning && (
          <View style={{ 
            marginTop: 8, 
            padding: 12, 
            backgroundColor: colors.surfaceVariant, 
            borderRadius: 8,
            borderLeftWidth: 3,
            borderLeftColor: colors.primary 
          }}>
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>
              💡 {aiResponse.reasoning}
            </Text>
          </View>
        )}

        {/* Show confidence */}
        {aiResponse.confidence !== undefined && (
          <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ 
              flex: 1, 
              height: 4, 
              backgroundColor: colors.surfaceVariant, 
              borderRadius: 2, 
              overflow: 'hidden' 
            }}>
              <View style={{ 
                width: `${aiResponse.confidence * 100}%`, 
                height: '100%', 
                backgroundColor: aiResponse.confidence > 0.8 ? '#10B981' : '#F59E0B' 
              }} />
            </View>
            <Text style={{ 
              marginLeft: 8, 
              fontSize: 12, 
              color: colors.textSecondary 
            }}>
              {(aiResponse.confidence * 100).toFixed(0)}% confident
            </Text>
          </View>
        )}

        {/* ✅ ENHANCED: Action buttons with full navigation support */}
        {aiResponse.actions && aiResponse.actions.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {aiResponse.actions.map((action, index) => (
              <Pressable
                key={action.label + index}
                onPress={() => handleActionPress(action)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  backgroundColor: colors.primary,
                  borderRadius: 20,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {action.icon && <Ionicons name={action.icon as any} size={16} color="white" />}
                <Text style={{ color: 'white', fontSize: 14, fontWeight: '600' }}>
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Show suggestions */}
        {aiResponse.suggestions && aiResponse.suggestions.length > 0 && (
          <View style={{ marginTop: 12 }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 8 }}>
              Try asking:
            </Text>
            {aiResponse.suggestions.map((suggestion, index) => (
              <Pressable
                key={index}
                onPress={() => sendMessage(suggestion)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 16,
                  marginBottom: 6,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontSize: 13, color: colors.textPrimary }}>💬 {suggestion}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    );
  };

  // ✅ NEW: Handle action button press
  const handleActionPress = useCallback((action: any) => {
    console.log('[AI] Action pressed:', action);
    
    if (action.action === 'navigate' && action.data?.screen) {
      const screen = action.data.screen;
      const params = action.data.params || {};
      
      console.log('[AI] Navigating to:', screen, 'with params:', params);
      
      // Navigate to the specified screen
      navigation.navigate(screen as any, params);
    } else if (action.action === 'create_expense' || action.action === 'create_income') {
      // Handle expense/income creation through confirmation modal
      const confirmationRequest = {
        title: action.action === 'create_expense' ? 'Confirm Expense' : 'Confirm Income',
        message: `Add ${action.data.type} of $${action.data.amount}?`,
        preview: action.data,
        onConfirm: async () => {
          try {
            await addPersonalExpense(action.data);
            console.log('[AI] Transaction created successfully');
            setShowConfirmation(false);
            setMessages(prev => [...prev, {
              id: Date.now().toString(),
              content: `✅ Successfully added ${action.data.type} of $${action.data.amount}!`,
              isUser: false,
              timestamp: new Date()
            }]);
          } catch (error) {
            console.error('[AI] Failed to create transaction:', error);
          }
        },
        onCancel: () => {
          setShowConfirmation(false);
        }
      };
      setCurrentConfirmation(confirmationRequest);
      setShowConfirmation(true);
    }
  }, [navigation, addPersonalExpense]);

  const ChatBubble = React.memo(({ message }: { message: ChatMessage }) => (
    <Animated.View 
      entering={SlideInRight}
      style={{
        marginBottom: 16,
        alignItems: message.isUser ? 'flex-end' : 'flex-start',
      }}
    >
      <View 
        style={{
          maxWidth: '85%',
          borderRadius: 20,
          padding: 16,
          backgroundColor: message.isUser 
            ? colors.primary
            : colors.surface,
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {[0, 1, 2].map((i) => (
              <View 
                key={i}
                style={{ 
                  width: 8, 
                  height: 8, 
                  borderRadius: 4,
                  backgroundColor: colors.textTertiary
                }}
              />
            ))}
          </View>
        ) : (
          <>
            <Text 
              style={{ 
                fontSize: 16,
                lineHeight: 24,
                color: message.isUser ? 'white' : colors.textPrimary
              }}
            >
              {message.content}
            </Text>
            {!message.isUser && renderAIResponse(message)}
          </>
        )}
      </View>
      <Text 
        style={{ 
          fontSize: 12,
          marginTop: 4,
          marginHorizontal: 8,
          color: colors.textTertiary
        }}
      >
        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </Text>
    </Animated.View>
  ));

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background
    }}>
      {/* TopBar */}
      <TopBar
        variant="screen"
        title="🤖 AI Assistant"
        subtitle="Enhanced with visual intelligence"
        showBack={true}
        showSettings={true}
        rightIcon="refresh"
        onRightPress={() => {
          Alert.alert(
            'Clear Chat',
            'Clear conversation history?',
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Clear', 
                style: 'destructive',
                onPress: () => setMessages([messages[0]])
              }
            ]
          );
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Quick Actions */}
        <Animated.View entering={FadeInUp}>
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {QUICK_ACTIONS.map(action => (
                  <Pressable
                    key={action.id}
                    onPress={() => handleQuickAction(action)}
                      style={{
                        width: 120,
                        padding: 12,
                      borderRadius: 12,
                      backgroundColor: colors.surfaceVariant,
                      borderWidth: 1,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <View style={{ 
                      width: 32, 
                      height: 32, 
                      borderRadius: 16, 
                      backgroundColor: action.color + '20',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 6,
                    }}>
                      <Ionicons name={action.icon} size={16} color={action.color} />
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textPrimary, textAlign: 'center' }} numberOfLines={1}>
                      {action.title.replace(/[📸📊🧾]/g, '').trim()}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        </Animated.View>

        {/* Chat Messages */}
        <ScrollView 
          ref={scrollViewRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {useMemo(() => 
            messages.map(message => (
              <ChatBubble key={message.id} message={message} />
            )), [messages]
          )}
        </ScrollView>

        {/* Input Area with Integrated Voice Assistant */}
        <View 
          style={{
            paddingHorizontal: 20,
            paddingVertical: 16,
            paddingBottom: Math.max(insets.bottom, 16),
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            {/* Integrated Voice Assistant */}
            <VoiceAssistant 
              onTranscription={handleVoiceInput}
              onRecordingChange={(isRecording) => {
                // Optional: Handle recording state changes
                console.log('Recording state:', isRecording);
              }}
            />

            {/* Text Input */}
            <View 
              style={{
                flex: 1,
                borderRadius: 24,
                paddingHorizontal: 16,
                paddingVertical: 12,
                backgroundColor: colors.input,
                borderWidth: 1,
                borderColor: colors.border,
                maxHeight: 120,
              }}
            >
              <TextInput
                value={inputText}
                onChangeText={handleInputChange}
                placeholder="Type or tap 🎤 to speak..."
                placeholderTextColor={colors.textTertiary}
                multiline
                style={{ 
                  color: colors.textPrimary,
                  fontSize: 16,
                  minHeight: 20,
                }}
                onSubmitEditing={() => sendMessage(inputText)}
                editable={!isLoading}
              />
            </View>

            {/* Send Button */}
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
                  ? colors.surfaceVariant
                  : colors.primary,
              }}
            >
              <Ionicons 
                name={isLoading ? "hourglass" : "send"} 
                size={20} 
                color={(!inputText.trim() || isLoading) ? colors.textTertiary : 'white'} 
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Confirmation Modal */}
      <Modal
        visible={showConfirmation}
        transparent
        animationType="slide"
      >
        <View style={{ 
          flex: 1, 
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end'
        }}>
          <View style={{ 
            backgroundColor: colors.background,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            paddingBottom: Math.max(insets.bottom + 24, 24),
          }}>
            {currentConfirmation && (
              <>
                <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 }}>
                  {currentConfirmation.title}
                </Text>
                <Text style={{ fontSize: 15, color: colors.textSecondary, marginBottom: 16 }}>
                  {currentConfirmation.message}
                </Text>

                {/* Preview */}
                {currentConfirmation.preview && (
                  <View style={{ 
                    backgroundColor: colors.surface, 
                    borderRadius: 12, 
                    padding: 16, 
                    marginBottom: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    {currentConfirmation.preview.amount && (
                      <Text style={{ fontSize: 24, fontWeight: '700', color: colors.primary }}>
                        ${currentConfirmation.preview.amount}
                      </Text>
                    )}
                    {currentConfirmation.preview.category && (
                      <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                        {currentConfirmation.preview.category}
                      </Text>
                    )}
                    {currentConfirmation.preview.description && (
                      <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                        {currentConfirmation.preview.description}
                      </Text>
                    )}
                  </View>
                )}

                {/* Reasoning */}
                {currentConfirmation.reasoning && (
                  <View style={{ 
                    padding: 12, 
                    backgroundColor: colors.surfaceVariant, 
                    borderRadius: 8,
                    marginBottom: 16,
                    borderLeftWidth: 3,
                    borderLeftColor: colors.primary 
                  }}>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                      💡 {currentConfirmation.reasoning}
                    </Text>
                  </View>
                )}

                {/* Confidence */}
                {currentConfirmation.confidence !== undefined && (
                  <View style={{ marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>Confidence</Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {(currentConfirmation.confidence * 100).toFixed(0)}%
                      </Text>
                    </View>
                    <View style={{ 
                      height: 4, 
                      backgroundColor: colors.surfaceVariant, 
                      borderRadius: 2, 
                      overflow: 'hidden' 
                    }}>
                      <View style={{ 
                        width: `${currentConfirmation.confidence * 100}%`, 
                        height: '100%', 
                        backgroundColor: currentConfirmation.confidence > 0.8 ? '#10B981' : '#F59E0B' 
                      }} />
                    </View>
                  </View>
                )}

                {/* Actions */}
                <View style={{ gap: 12 }}>
                  {currentConfirmation.actions.map((action) => (
                    <Pressable
                      key={action.id}
                      onPress={action.onPress}
                      style={{
                        padding: 16,
                        borderRadius: 12,
                        backgroundColor: action.style === 'primary' ? colors.primary : 
                                       action.style === 'danger' ? '#EF4444' : colors.surfaceVariant,
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                        gap: 8,
                      }}
                    >
                      {action.icon && (
                        <Ionicons 
                          name={action.icon as any} 
                          size={20} 
                          color={action.style === 'primary' || action.style === 'danger' ? 'white' : colors.textPrimary} 
                        />
                      )}
                      <Text style={{ 
                        fontSize: 16, 
                        fontWeight: '600', 
                        color: action.style === 'primary' || action.style === 'danger' ? 'white' : colors.textPrimary 
                      }}>
                        {action.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Voice Assistant Modal */}
      <Modal
        visible={showVoiceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowVoiceModal(false)}
      >
        <View style={{ 
          flex: 1, 
          backgroundColor: 'rgba(0,0,0,0.7)',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <View style={{ 
            backgroundColor: colors.background,
            borderRadius: 24,
            width: '90%',
            maxWidth: 400,
            padding: 24,
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary }}>
                🎤 Voice Assistant
              </Text>
              <Pressable onPress={() => setShowVoiceModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>
            
            <VoiceAssistant 
              onTranscription={handleVoiceInput}
              onRecordingChange={(isRecording) => {
                // Optional: Handle recording state changes
                console.log('Recording state:', isRecording);
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Billchop Modal */}
      <AIBillchopModal
        visible={showSplitModal}
        onClose={() => setShowSplitModal(false)}
        onSuccess={() => {
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            content: '✅ Split expense created successfully!',
            isUser: false,
            timestamp: new Date(),
          }]);
        }}
      />
    </View>
  );
}


