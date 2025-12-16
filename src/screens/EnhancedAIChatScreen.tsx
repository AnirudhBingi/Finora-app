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
import { View, Text, ScrollView, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useChoreStore } from '../state/useChoreStore';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp, FadeInDown, SlideInRight } from 'react-native-reanimated';

// AI Services
import type { EnhancedAIResponse } from '../utils/lazyServices';
import { useAIService } from '../hooks/useAIService';
import { useReceiptAnalysisService } from '../hooks/useReceiptAnalysisService';
import type { AIConfirmationRequest, ConversationMessage } from '../services/facade/advancedFeaturesService';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
// Note: matchUserInput available via aiService instance

// UI Components
import { 
  BoldCard, 
  BoldMetricCard, 
  BoldActionButton,
  SectionHeader
} from '../components/UIComponents';
import { CustomPieChart, CustomBarChart, MiniDonutChart } from '../components/charts';
import FinancialCoachingCard from '../components/FinancialCoachingCard';
import { NextGenFinanceChart } from '../components/NextGenFinanceChart';
import VoiceAssistant from '../components/VoiceAssistant';
import AIBillchopModal from '../components/AIBillchopModal';
import AppIcon from '../components/AppIcon';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  isTyping?: boolean;
  aiResponse?: EnhancedAIResponse;
}

interface StoredChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: string;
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
  const { currentUser, settings } = useProfileStore();
  const { friends } = useFriendsStore();
  const { personalExpenses, budgets, financialGoals, addPersonalExpense } = usePersonalFinanceStore();
  const { expenses: sharedExpenses } = useSharedExpenseStore();
  const { groups } = useGroupStore();
  const { chores } = useChoreStore();
  const aiService = useAIService();
  const receiptAnalysisService = useReceiptAnalysisService();

  const allowAdvancedAI = settings?.aiAssistant?.allowLLM !== false;
  const persistConversations = settings?.aiAssistant?.persistConversations ?? false;
  const conversationStorageKey = useMemo(() => {
    if (!persistConversations || !currentUser?.id) {
      return null;
    }
    return `ai-conversation:${currentUser.id}`;
  }, [persistConversations, currentUser?.id]);
  const hasRestoredHistoryRef = useRef(false);
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      content: `Hi ${currentUser?.name || 'there'}! 👋 I'm your AI voice assistant.\n\n✨ **What I can do:**\n• 🎤 Voice commands (tap mic to speak)\n• 💰 Add expenses and income\n• 🧾 Split bills with friends/groups\n• 📸 Scan receipts\n• 📊 Analyze your spending\n• 🎯 Track budgets and goals\n\n💬 **Just speak or type naturally:**\n• "Add 100 dollars income"\n• "Split 50 with John"\n• "I spent 20 on lunch"\n• "Show my food expenses"\n\nTap 🎤 to start speaking!`,
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [currentConfirmation, setCurrentConfirmation] = useState<AIConfirmationRequest | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const persistMessagesToStorage = useCallback(async (chatMessages: ChatMessage[]) => {
    if (!persistConversations || !conversationStorageKey) {
      return;
    }

    try {
      const sanitized = chatMessages
        .filter((msg) => !msg.isTyping)
        .slice(-40)
        .map<StoredChatMessage>((msg) => ({
          id: msg.id,
          content: msg.content,
          isUser: msg.isUser,
          timestamp: msg.timestamp.toISOString(),
          aiResponse: msg.aiResponse,
        }));

      if (sanitized.length === 0) {
        await AsyncStorage.removeItem(conversationStorageKey);
        return;
      }

      await AsyncStorage.setItem(conversationStorageKey, JSON.stringify(sanitized));
    } catch (error) {
      console.warn('⚠️ Failed to persist AI conversation history:', error);
    }
  }, [persistConversations, conversationStorageKey]);

  // Subscribe to confirmation requests
  useEffect(() => {
    const unsubscribe = advancedFeaturesService.ai.confirmations.subscribe((request) => {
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

  useEffect(() => {
    if (!persistConversations || !conversationStorageKey || hasRestoredHistoryRef.current) {
      return;
    }

    let isMounted = true;

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(conversationStorageKey);
        if (!isMounted) {
          return;
        }

        if (!raw) {
          hasRestoredHistoryRef.current = true;
          return;
        }

        const parsed = JSON.parse(raw) as StoredChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const restored: ChatMessage[] = parsed.map((item) => ({
            id: item.id,
            content: item.content,
            isUser: item.isUser,
            timestamp: item.timestamp ? new Date(item.timestamp) : new Date(),
            aiResponse: item.aiResponse,
          }));
          setMessages(restored);
        }
      } catch (error) {
        console.warn('⚠️ Failed to restore AI conversation history:', error);
      } finally {
        if (isMounted) {
          hasRestoredHistoryRef.current = true;
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [persistConversations, conversationStorageKey]);

  useEffect(() => {
    if (!persistConversations || !conversationStorageKey) {
      return;
    }

    if (!hasRestoredHistoryRef.current) {
      return;
    }

    persistMessagesToStorage(messages).catch((error) =>
      console.warn('⚠️ Failed to sync AI conversation history:', error)
    );
  }, [messages, persistConversations, conversationStorageKey, persistMessagesToStorage]);

  useEffect(() => {
    if (persistConversations) {
      return;
    }

    hasRestoredHistoryRef.current = false;

    if (!currentUser?.id) {
      return;
    }

    AsyncStorage.removeItem(`ai-conversation:${currentUser.id}`).catch((error) =>
      console.warn('⚠️ Failed to remove AI conversation history when disabled:', error)
    );
  }, [persistConversations, currentUser?.id]);

  const buildChatContext = useCallback(() => {
    // Get current user's balance
    const { getUserBalance, balances } = useSharedExpenseStore.getState();
    const userBalance = currentUser ? getUserBalance(currentUser.id) : null;

    // Calculate who owes the user and who the user owes
    const owedBy: Array<{ userId: string; name: string; amount: number }> = [];
    const owes: Array<{ userId: string; name: string; amount: number }> = [];
    
    if (userBalance) {
      // People who owe the user
      Object.entries(userBalance.owedBy || {}).forEach(([userId, amount]) => {
        if (amount > 0.01) { // Only show if more than 1 cent
          const friend = friends.find(f => f.id === userId);
          owedBy.push({
            userId,
            name: friend?.name || 'Unknown',
            amount: Number(amount.toFixed(2))
          });
        }
      });
      
      // People the user owes
      Object.entries(userBalance.owes || {}).forEach(([userId, amount]) => {
        if (amount > 0.01) { // Only show if more than 1 cent
          const friend = friends.find(f => f.id === userId);
          owes.push({
            userId,
            name: friend?.name || 'Unknown',
            amount: Number(amount.toFixed(2))
          });
        }
      });
    }

    // Get billchop/shared expenses
    const billchopExpenses = sharedExpenses.filter(e => !e.isDraft);
    const recentBillchopExpenses = billchopExpenses
      .slice(-20) // Last 20 expenses
      .map(e => ({
        id: e.id,
        title: e.title,
        amount: e.amount,
        currency: e.currency,
        paidBy: e.paidBy,
        paidByName: friends.find(f => f.id === e.paidBy)?.name || 'Unknown',
        splitBetween: e.splitBetween || [],
        splitBetweenNames: (e.splitBetween || []).map(id => friends.find(f => f.id === id)?.name || 'Unknown'),
        date: e.date,
        groupId: e.groupId,
        groupName: groups.find(g => g.id === e.groupId)?.name,
      }));

    return {
      // Personal finances
      personalExpenses: personalExpenses.filter(e => e.userId === currentUser?.id),
      personalIncome: personalExpenses.filter(e => e.userId === currentUser?.id && e.type === 'income'),
      budgets: budgets.filter(b => b.userId === currentUser?.id),
      goals: financialGoals.filter(g => g.userId === currentUser?.id),
      
      // Billchop/Shared expenses
      billchopExpenses: recentBillchopExpenses,
      totalBillchopExpenses: billchopExpenses.length,
      
      // Balances - who owes/owed
      userBalance: userBalance ? {
        totalOwed: Object.values(userBalance.owedBy || {}).reduce((sum, amt) => sum + amt, 0),
        totalOwing: Object.values(userBalance.owes || {}).reduce((sum, amt) => sum + amt, 0),
        netBalance: (Object.values(userBalance.owedBy || {}).reduce((sum, amt) => sum + amt, 0)) - 
                   (Object.values(userBalance.owes || {}).reduce((sum, amt) => sum + amt, 0)),
        owedBy, // Array of people who owe the user
        owes, // Array of people the user owes
      } : null,
      
      // Friends and groups
      friends: friends.map(f => ({ id: f.id, name: f.name })),
      groups: groups.map(g => ({ id: g.id, name: g.name, memberCount: g.members.length })),
      
      // Other data
      chores: chores.filter(c => c.assignedTo === currentUser?.id),
      currentUser: currentUser ? { id: currentUser.id, name: currentUser.name } : null,
    };
  }, [currentUser, personalExpenses, budgets, financialGoals, friends, sharedExpenses, groups, chores]);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) {
      return;
    }

    if (!aiService) {
      Alert.alert('AI Initializing', 'Please wait a moment and try again.');
      return;
    }

    const historySeed: ConversationMessage[] = messagesRef.current
      .filter((msg) => !msg.isTyping && msg.id !== 'typing')
      .slice(-10)
      .map((msg) => ({
        id: msg.id,
        author: msg.isUser ? 'user' : 'ai',
        content: msg.isUser ? msg.content : msg.aiResponse?.message ?? msg.content,
        timestamp: msg.timestamp ?? new Date(),
      }));

    const historyForAssistant: ConversationMessage[] = [
      ...historySeed,
      {
        id: `${Date.now()}_user`,
        author: 'user',
        content: trimmed,
        timestamp: new Date(),
      },
    ];

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      content: trimmed,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    const typingMessage: ChatMessage = {
      id: 'typing',
      content: '',
      isUser: false,
      timestamp: new Date(),
      isTyping: true,
    };
    setMessages((prev) => [...prev, typingMessage]);

    try {
      const aiResponse = await aiService.chat(
        trimmed,
        JSON.stringify(buildChatContext()),
        {
        history: historyForAssistant,
        allowLLM: allowAdvancedAI,
        }
      );

      setMessages((prev) =>
        prev
          .filter((msg) => msg.id !== 'typing')
          .concat({
            id: Date.now().toString(),
            content: aiResponse.message,
            isUser: false,
            timestamp: new Date(),
            aiResponse,
          }),
      );

      if (aiResponse.actions && aiResponse.actions.length > 0) {
        console.log('[AI] Generated actions:', aiResponse.actions.map((a: any) => a.label));
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) =>
        prev
          .filter((msg) => msg.id !== 'typing')
          .concat({
            id: Date.now().toString(),
            content: "I'm sorry, I ran into an issue. Please try again shortly! 😊",
            isUser: false,
            timestamp: new Date(),
          }),
      );
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, aiService, buildChatContext, allowAdvancedAI]);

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
      if (!receiptAnalysisService) {
        Alert.alert('Scanner Initializing', 'Please wait and try again.');
        return;
      }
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

      // Launch camera - use native camera directly for receipts
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.9, // High quality
        allowsEditing: false, // Use native camera directly - no forced cropping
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
        const receiptData = await receiptAnalysisService.analyzeReceipt(result.assets[0].uri, {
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
    const visualData: any = aiResponse.visualData || {};

    return (
      <View style={{ marginTop: 12 }}>
        {/* Render based on visual type */}
        {aiResponse.visualType === 'metric' && visualData && (
          <BoldMetricCard
            title={visualData.title || 'Metric'}
            value={String(visualData.value ?? '')}
            subtitle={visualData.subtitle}
            icon={visualData.icon}
            trend={visualData.trend}
          />
        )}

        {aiResponse.visualType === 'chart' && visualData && (
          <View style={{ marginVertical: 12 }}>
            {/* Show metrics */}
            {visualData.metrics && (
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
                    ${visualData.metrics.totalIncome?.toFixed(2)}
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
                    ${visualData.metrics.totalExpenses?.toFixed(2)}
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
                    {visualData.metrics.savingsRate}%
                  </Text>
                </View>
              </View>
            )}

            {/* Show chart */}
            {Array.isArray(visualData.chartData) && visualData.chartData.length > 0 && (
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
                  size={200}
                  value={1}
                  label={`$${visualData.chartData.reduce(
                    (sum: number, item: any) => sum + Number(item.amount ?? 0),
                    0,
                  ).toFixed(0)}`}
                  color={colors.primary}
                />
              </View>
            )}
          </View>
        )}

        {aiResponse.visualType === 'list' && visualData && (
          <View style={{ 
            backgroundColor: colors.surface, 
            borderRadius: 12, 
            padding: 16,
            marginTop: 8,
            borderWidth: 1,
            borderColor: colors.border 
          }}>
            {visualData.participants?.map((participant: any, index: number) => (
              <View key={index} style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between',
                paddingVertical: 8,
                borderBottomWidth: index < visualData.participants.length - 1 ? 1 : 0,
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
                {action.icon && <AppIcon name={action.icon as any} size={16} color="white" />}
                <Text style={{ color: 'white', fontSize: 14, fontWeight: '600' }}>
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Show suggestions */}
        {Array.isArray(aiResponse.suggestions) && aiResponse.suggestions.length > 0 && (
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
    
    // Handle navigation actions
    if (action.action === 'navigate' && action.screen) {
      const screen = action.screen;
      const params = action.params || {};
      
      console.log('[AI] Navigating to:', screen, 'with params:', params);
      
      // Navigate to the specified screen
      navigation.navigate(screen as any, params);
      
      // Add confirmation message
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        content: `✅ Opening ${screen}...`,
        isUser: false,
        timestamp: new Date(),
      }]);
      return;
    }
    
    // Handle other action types
    if (action.action === 'navigate' && action.data?.screen) {
      const screen = action.data.screen;
      const params = action.data.params || {};
      
      console.log('[AI] Navigating to:', screen, 'with params:', params);
      
      // Navigate to the specified screen
      navigation.navigate(screen as any, params);
    } else if (action.action === 'create_expense' || action.action === 'create_income') {
      // Handle expense/income creation through confirmation modal
      const confirmationRequest: AIConfirmationRequest = {
        id: `local_${Date.now()}`,
        type: 'transaction',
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
        <View style={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 16 }}>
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
                      <AppIcon name={action.icon as any} size={16} color={action.color} />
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
          contentContainerStyle={{ 
            paddingHorizontal: 16,
            paddingTop: 24,
            paddingBottom: Math.max(insets.bottom + 160, 200),
          }}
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
            paddingHorizontal: 16,
            paddingTop: 16,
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
                  {(currentConfirmation.actions || []).map((rawAction) => {
                    const action = rawAction as {
                      id: string;
                      label: string;
                      style?: 'primary' | 'secondary' | 'danger';
                      icon?: keyof typeof Ionicons.glyphMap;
                      onPress?: () => void | Promise<void>;
                    };

                    const handleActionPress = () => {
                      const handler =
                        action.onPress ||
                        (action.id === 'confirm' ? currentConfirmation.onConfirm : action.id === 'cancel' ? currentConfirmation.onCancel : undefined);
                      if (typeof handler === 'function') {
                        Promise.resolve(handler()).catch((error) => console.warn('Confirmation action failed', error));
                      }
                    };

                    const iconName = action.icon;
                    const isPrimaryStyle = action.style === 'primary' || action.style === 'danger';

                    return (
                      <Pressable
                        key={action.id}
                        onPress={handleActionPress}
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          backgroundColor:
                            action.style === 'primary'
                              ? colors.primary
                              : action.style === 'danger'
                              ? '#EF4444'
                              : colors.surfaceVariant,
                          alignItems: 'center',
                          flexDirection: 'row',
                          justifyContent: 'center',
                          gap: 8,
                        }}
                      >
                        {iconName && (
                          <AppIcon
                            name={iconName as any}
                            size={20}
                            color={isPrimaryStyle ? 'white' : colors.textPrimary}
                          />
                        )}
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: '600',
                            color: isPrimaryStyle ? 'white' : colors.textPrimary,
                          }}
                        >
                          {action.label}
                        </Text>
                      </Pressable>
                    );
                  })}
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
                <AppIcon name={'close' as any} size={24} color={colors.textSecondary} />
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


