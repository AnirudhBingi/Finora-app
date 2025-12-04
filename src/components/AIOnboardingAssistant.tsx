import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, SlideInRight } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import FinoraLoginCharacter from './FinoraLoginCharacter';

interface AIMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: Date;
  suggestions?: string[];
}

interface AIOnboardingAssistantProps {
  onNavigate?: (screen: string) => void;
  onDismiss?: () => void;
  compact?: boolean;
}

const ONBOARDING_PROMPTS = [
  "How do I add my first friend?",
  "What's the best way to split rent?",
  "How do I create a budget?",
  "How does currency conversion work?",
  "How do I settle balances?",
];

const AI_RESPONSES: Record<string, { message: string; suggestions?: string[] }> = {
  'add friend': {
    message: "Great question! Adding friends is easy:\n\n1. Tap the 'Add Friend' button\n2. Search by email or phone number\n3. Send a friend request\n4. Once accepted, you can split expenses together!\n\nWould you like me to guide you through it?",
    suggestions: ['Add Friend', 'View Friends List'],
  },
  'split rent': {
    message: "Splitting rent is one of the most popular uses! Here's how:\n\n1. Create a Group with your roommates\n2. Add a recurring expense for rent\n3. Choose 'Equal Split' or custom amounts\n4. Set it to repeat monthly\n\nThe app will automatically track who owes what each month!",
    suggestions: ['Create Group', 'Add Expense'],
  },
  'create budget': {
    message: "Setting a budget helps you stay on track! Here's what to do:\n\n1. Go to Personal Finance tab\n2. Tap 'Create Budget'\n3. Choose a category (e.g., Food, Transport)\n4. Set your monthly limit\n5. Track your progress\n\nThe app will alert you when you're near your limit!",
    suggestions: ['Personal Finance', 'View Budget Tips'],
  },
  'currency': {
    message: "Currency conversion happens automatically! Here's how it works:\n\n1. Set your primary currency in Settings\n2. When you add expenses in other currencies, they're automatically converted\n3. Your balance shows in your primary currency\n4. Exchange rates update daily\n\nYou can also set a 'home country' currency for multi-currency tracking!",
    suggestions: ['Currency Settings', 'Learn More'],
  },
  'settle balance': {
    message: "Settling balances is super easy:\n\n1. Go to the 'Split' tab\n2. See who owes you and who you owe\n3. Tap 'Settle Up' on any balance\n4. Record the payment\n5. Balance automatically updates!\n\nYou can also settle multiple balances at once.",
    suggestions: ['View Balances', 'Settle Up'],
  },
};

export default function AIOnboardingAssistant({
  onNavigate,
  onDismiss,
  compact = false,
}: AIOnboardingAssistantProps) {
  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your AI onboarding assistant. I'm here to help you get started with the app. What would you like to know?",
      timestamp: new Date(),
      suggestions: ONBOARDING_PROMPTS,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const { colors } = useTheme();

  const handleSendMessage = (message: string) => {
    if (!message.trim()) return;

    // Add user message
    const userMessage: AIMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const aiResponse = getAIResponse(message);
      const assistantMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponse.message,
        timestamp: new Date(),
        suggestions: aiResponse.suggestions,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setIsTyping(false);
    }, 1000);
  };

  const getAIResponse = (userMessage: string): {
    message: string;
    suggestions?: string[];
  } => {
    const lowerMessage = userMessage.toLowerCase();

    // Check for keywords
    if (lowerMessage.includes('friend') || lowerMessage.includes('add')) {
      return AI_RESPONSES['add friend'];
    }
    if (lowerMessage.includes('rent') || lowerMessage.includes('split')) {
      return AI_RESPONSES['split rent'];
    }
    if (lowerMessage.includes('budget')) {
      return AI_RESPONSES['create budget'];
    }
    if (lowerMessage.includes('currency') || lowerMessage.includes('convert')) {
      return AI_RESPONSES['currency'];
    }
    if (lowerMessage.includes('settle') || lowerMessage.includes('pay') || lowerMessage.includes('balance')) {
      return AI_RESPONSES['settle balance'];
    }

    // Default response
    return {
      message: "I can help you with:\n\n• Adding friends\n• Splitting expenses\n• Creating budgets\n• Currency settings\n• Settling balances\n• And much more!\n\nWhat would you like to learn about?",
      suggestions: ONBOARDING_PROMPTS,
    };
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient
        colors={['#60A5FA', '#A78BFA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <FinoraLoginCharacter state="idle" size="small" showText={false} />
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>AI Assistant</Text>
            <Text style={styles.headerSubtitle}>Your onboarding guide</Text>
          </View>
        </View>
        {onDismiss && (
          <TouchableOpacity style={styles.closeButton} onPress={onDismiss}>
            <Ionicons name="close" size={24} color="white" />
          </TouchableOpacity>
        )}
      </LinearGradient>

      {/* Messages */}
      <ScrollView
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((message, index) => (
          <Animated.View
            key={message.id}
            entering={SlideInRight.delay(index * 100).duration(300)}
          >
            {message.role === 'assistant' ? (
              <View style={styles.assistantMessageContainer}>
                <View style={[styles.messageBubble, styles.assistantBubble, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.messageText, { color: colors.textPrimary }]}>
                    {message.content}
                  </Text>
                </View>
                
                {message.suggestions && message.suggestions.length > 0 && (
                  <View style={styles.suggestionsContainer}>
                    {message.suggestions.map((suggestion, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.suggestionChip,
                          { 
                            backgroundColor: colors.surfaceVariant,
                            borderColor: colors.border 
                          }
                        ]}
                        onPress={() => handleSendMessage(suggestion)}
                      >
                        <Text style={[styles.suggestionText, { color: colors.textPrimary }]}>
                          {suggestion}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.userMessageContainer}>
                <View style={[styles.messageBubble, styles.userBubble, { backgroundColor: colors.primary }]}>
                  <Text style={styles.userMessageText}>{message.content}</Text>
                </View>
              </View>
            )}
          </Animated.View>
        ))}

        {isTyping && (
          <Animated.View entering={FadeInUp} style={styles.typingIndicator}>
            <View style={[styles.typingBubble, { backgroundColor: colors.surface }]}>
              <View style={styles.typingDot} />
              <View style={styles.typingDot} />
              <View style={styles.typingDot} />
            </View>
          </Animated.View>
        )}
      </ScrollView>

      {/* Input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <View style={[styles.inputWrapper, { backgroundColor: colors.surfaceVariant }]}>
            <TextInput
              style={[styles.input, { color: colors.textPrimary }]}
              placeholder="Ask me anything..."
              placeholderTextColor={colors.textTertiary}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                { backgroundColor: inputText.trim() ? colors.primary : colors.surfaceVariant },
              ]}
              onPress={() => handleSendMessage(inputText)}
              disabled={!inputText.trim()}
            >
              <Ionicons
                name="send"
                size={20}
                color={inputText.trim() ? 'white' : colors.textTertiary}
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    paddingTop: 50,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 16,
  },
  assistantMessageContainer: {
    alignItems: 'flex-start',
  },
  userMessageContainer: {
    alignItems: 'flex-end',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 14,
    borderRadius: 16,
  },
  assistantBubble: {
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  userMessageText: {
    fontSize: 15,
    lineHeight: 22,
    color: 'white',
  },
  suggestionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  suggestionChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  typingIndicator: {
    alignItems: 'flex-start',
  },
  typingBubble: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    gap: 6,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#9CA3AF',
  },
  inputContainer: {
    borderTopWidth: 1,
    padding: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    maxHeight: 100,
    paddingVertical: 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export { AIMessage, ONBOARDING_PROMPTS };
export default AIOnboardingAssistant;

