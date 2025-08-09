import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Pressable, Animated, Dimensions, PanResponder, Modal, TextInput, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useChoreStore } from '../state/useChoreStore';
import { enhancedAIAssistant } from '../services/EnhancedAIAssistantService';
import { cn } from '../utils/cn';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  isTyping?: boolean;
  actions?: Array<{
    id: string;
    title: string;
    action: () => void;
  }>;
}

const QUICK_COMMANDS = [
  { id: 'balance', title: '💰 Check Balance', command: 'show my current balance' },
  { id: 'owed', title: '📈 Who Owes Me', command: 'who owes me money' },
  { id: 'owing', title: '📉 Who I Owe', command: 'who do I owe money to' },
  { id: 'split', title: '🧾 Split Bill', command: 'help me split a bill' },
  { id: 'add_expense', title: '➕ Add Expense', command: 'add expense' },
  { id: 'settle', title: '🤝 Settle Up', command: 'settle up with friend' },
  { id: 'insights', title: '📊 Insights', command: 'show my spending insights' },
  { id: 'budget', title: '🎯 Budget Check', command: 'check my budget status' },
];

export default function FloatingAIAssistant() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings, friends } = useUserStore();
  const { expenses, personalExpenses, budgets, financialGoals, getUserBalance, addExpense, settleBalance } = useExpenseStore();
  const { chores, getUserPoints } = useChoreStore();
  
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      content: `Hi ${currentUser?.name || 'there'}! 👋 I'm Finley, your smart money assistant! I can help you with everything from splitting bills to managing your finances. What would you like to do today?`,
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  
  const isDark = settings.theme === 'dark';
  const position = useRef(new Animated.ValueXY({ x: screenWidth - 80, y: screenHeight - 200 })).current;
  const scrollViewRef = useRef<ScrollView>(null);

  // Create PanResponder for dragging
  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: (evt, gestureState) => {
      return Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5;
    },
    onPanResponderGrant: () => {
      position.setOffset({
        x: position.x._value,
        y: position.y._value,
      });
    },
    onPanResponderMove: Animated.event([null, { dx: position.x, dy: position.y }], {
      useNativeDriver: false,
    }),
    onPanResponderRelease: (evt, gestureState) => {
      position.flattenOffset();
      
      // Snap to edges
      const { x, y } = position;
      const snapX = x._value < screenWidth / 2 ? 20 : screenWidth - 80;
      const snapY = Math.max(insets.top + 50, Math.min(y._value, screenHeight - insets.bottom - 150));
      
      Animated.spring(position, {
        toValue: { x: snapX, y: snapY },
        useNativeDriver: false,
      }).start();
    },
  });

  const buildChatContext = () => ({
    expenses,
    personalExpenses: personalExpenses.filter(e => e.userId === currentUser?.id),
    budgets: budgets.filter(b => b.userId === currentUser?.id),
    goals: financialGoals.filter(g => g.userId === currentUser?.id),
    chores: chores.filter(c => c.assignedTo === currentUser?.id),
    friends,
    currentUser,
    userBalance: getUserBalance(currentUser?.id || ''),
    navigation,
    addExpense,
    settleBalance,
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

    try {
      const context = buildChatContext();
      const response = await enhancedAIAssistant.chat(text.trim(), context);
      
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        content: response.message,
        isUser: false,
        timestamp: new Date(),
        actions: response.actions?.map(action => ({
          id: action.id,
          title: action.title,
          action: () => {
            if (action.type === 'navigate') {
              navigation.navigate(action.destination as any, action.params);
            } else if (action.type === 'function') {
              action.execute?.();
            }
          }
        }))
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('AI Chat Error:', error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        content: "I'm having trouble right now. Please try again in a moment! 🤖",
        isUser: false,
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickCommand = (command: string) => {
    setInputText(command);
    sendMessage(command);
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Floating button
  const FloatingButton = () => (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: isDark ? '#6366F1' : '#6366F1',
          justifyContent: 'center',
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
          zIndex: 1000,
        },
        { transform: position.getTranslateTransform() }
      ]}
      {...panResponder.panHandlers}
    >
      <Pressable
        onPress={() => {
          if (isMinimized) {
            setIsMinimized(false);
          } else {
            setIsExpanded(true);
          }
        }}
        className="w-full h-full rounded-full items-center justify-center"
      >
        {isMinimized ? (
          <Ionicons name="chatbubble-ellipses" size={28} color="white" />
        ) : (
          <View className="items-center">
            <Text className="text-white text-xs font-bold">AI</Text>
            <Text className="text-white text-xs">💡</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );

  // Chat Modal
  const ChatModal = () => (
    <Modal
      visible={isExpanded}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setIsExpanded(false)}
    >
      <View className="flex-1 bg-black/50">
        <View 
          className={cn(
            "flex-1 mx-4 my-12 rounded-2xl overflow-hidden",
            isDark ? "bg-gray-800" : "bg-white"
          )}
          style={{ marginTop: insets.top + 20 }}
        >
          {/* Header */}
          <View className={cn(
            "flex-row items-center justify-between px-4 py-3 border-b",
            isDark ? "bg-gray-700 border-gray-600" : "bg-blue-50 border-gray-200"
          )}>
            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-full bg-blue-500 items-center justify-center mr-3">
                <Text className="text-white text-lg">🤖</Text>
              </View>
              <View>
                <Text className={cn(
                  "font-bold text-lg",
                  isDark ? "text-white" : "text-gray-900"
                )}>
                  Finley AI
                </Text>
                <Text className={cn(
                  "text-xs opacity-70",
                  isDark ? "text-white" : "text-gray-600"
                )}>
                  Your Money Assistant
                </Text>
              </View>
            </View>
            <View className="flex-row items-center space-x-2">
              <Pressable
                onPress={() => {
                  setIsExpanded(false);
                  setIsMinimized(true);
                }}
                className={cn(
                  "p-2 rounded-full",
                  isDark ? "bg-gray-600" : "bg-gray-200"
                )}
              >
                <Ionicons name="remove" size={20} color={isDark ? "white" : "black"} />
              </Pressable>
              <Pressable
                onPress={() => setIsExpanded(false)}
                className={cn(
                  "p-2 rounded-full",
                  isDark ? "bg-gray-600" : "bg-gray-200"
                )}
              >
                <Ionicons name="close" size={20} color={isDark ? "white" : "black"} />
              </Pressable>
            </View>
          </View>

          {/* Quick Commands */}
          <View className={cn(
            "px-4 py-3 border-b",
            isDark ? "bg-gray-750 border-gray-600" : "bg-gray-50 border-gray-200"
          )}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row space-x-2">
                {QUICK_COMMANDS.map(cmd => (
                  <Pressable
                    key={cmd.id}
                    onPress={() => handleQuickCommand(cmd.command)}
                    className={cn(
                      "px-3 py-2 rounded-full border",
                      isDark ? "bg-gray-600 border-gray-500" : "bg-white border-gray-300"
                    )}
                  >
                    <Text className={cn(
                      "text-xs font-medium",
                      isDark ? "text-white" : "text-gray-700"
                    )}>
                      {cmd.title}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Messages */}
          <ScrollView 
            ref={scrollViewRef}
            className="flex-1 px-4 py-3"
            showsVerticalScrollIndicator={false}
          >
            {messages.map((message) => (
              <View
                key={message.id}
                className={cn(
                  "mb-3 flex-row",
                  message.isUser ? "justify-end" : "justify-start"
                )}
              >
                <View
                  className={cn(
                    "max-w-[80%] px-4 py-3 rounded-2xl",
                    message.isUser 
                      ? "bg-blue-500 rounded-br-sm" 
                      : isDark 
                        ? "bg-gray-700 rounded-bl-sm" 
                        : "bg-gray-100 rounded-bl-sm"
                  )}
                >
                  <Text className={cn(
                    "text-sm",
                    message.isUser ? "text-white" : isDark ? "text-white" : "text-gray-900"
                  )}>
                    {message.content}
                  </Text>
                  
                  {message.actions && message.actions.length > 0 && (
                    <View className="mt-2 space-y-1">
                      {message.actions.map(action => (
                        <Pressable
                          key={action.id}
                          onPress={action.action}
                          className={cn(
                            "px-3 py-2 rounded-lg border",
                            isDark ? "bg-gray-600 border-gray-500" : "bg-white border-gray-300"
                          )}
                        >
                          <Text className={cn(
                            "text-xs font-medium text-center",
                            isDark ? "text-white" : "text-gray-700"
                          )}>
                            {action.title}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            ))}
            
            {isLoading && (
              <View className="flex-row justify-start mb-3">
                <View className={cn(
                  "px-4 py-3 rounded-2xl rounded-bl-sm",
                  isDark ? "bg-gray-700" : "bg-gray-100"
                )}>
                  <Text className={cn(
                    "text-sm",
                    isDark ? "text-white" : "text-gray-900"
                  )}>
                    Finley is thinking... 🤔
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Input */}
          <View className={cn(
            "flex-row items-center px-4 py-3 border-t",
            isDark ? "bg-gray-750 border-gray-600" : "bg-white border-gray-200"
          )}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask Finley anything..."
              placeholderTextColor={isDark ? "#9CA3AF" : "#6B7280"}
              className={cn(
                "flex-1 px-4 py-2 rounded-full border mr-2",
                isDark 
                  ? "bg-gray-600 border-gray-500 text-white" 
                  : "bg-gray-50 border-gray-300 text-gray-900"
              )}
              onSubmitEditing={() => sendMessage(inputText)}
              multiline
              maxHeight={100}
            />
            <Pressable
              onPress={() => sendMessage(inputText)}
              disabled={!inputText.trim() || isLoading}
              className={cn(
                "w-10 h-10 rounded-full items-center justify-center",
                !inputText.trim() || isLoading ? "bg-gray-400" : "bg-blue-500"
              )}
            >
              <Ionicons name="send" size={20} color="white" />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <>
      <FloatingButton />
      <ChatModal />
    </>
  );
}