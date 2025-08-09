import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  timestamp: Date;
  type: 'text' | 'image' | 'system';
  isRead: boolean;
}

interface ChatRoom {
  id: string;
  participants: string[];
  lastMessage?: Message;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export default function ChatScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { currentUser, settings, communityMembers } = useUserStore();
  const { colors } = useTheme();
  
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  
  const isDark = settings.theme === 'dark';
  const chatId = route.params?.chatId || 'default';
  const otherUserId: string | undefined = route.params?.otherUserId as any;
  const otherUser = communityMembers?.find((m: any) => m.userId === otherUserId);
  
  const scrollViewRef = useRef<ScrollView>(null);

  // Mock chat data (uses selected member when provided)
  const mockMessages: Message[] = [
    {
      id: '1',
      senderId: otherUserId || 'user2',
      senderName: otherUser?.userName || 'Member',
      senderAvatar: otherUser?.profilePicture || 'https://via.placeholder.com/40',
      content: 'Hi! I saw your room listing. Is it still available?',
      timestamp: new Date(Date.now() - 3600000),
      type: 'text',
      isRead: true
    },
    {
      id: '2',
      senderId: currentUser?.id || 'user1',
      senderName: currentUser?.name || 'You',
      senderAvatar: currentUser?.profilePicture,
      content: 'Yes, it is! When are you looking to move in?',
      timestamp: new Date(Date.now() - 3000000),
      type: 'text',
      isRead: true
    },
    {
      id: '3',
      senderId: otherUserId || 'user2',
      senderName: otherUser?.userName || 'Member',
      senderAvatar: otherUser?.profilePicture || 'https://via.placeholder.com/40',
      content: 'I\'m looking for September 1st. Can I come see it this weekend?',
      timestamp: new Date(Date.now() - 2400000),
      type: 'text',
      isRead: true
    },
    {
      id: '4',
      senderId: currentUser?.id || 'user1',
      senderName: currentUser?.name || 'You',
      senderAvatar: currentUser?.profilePicture,
      content: 'Absolutely! Saturday at 2pm works for me. I\'ll send you the address.',
      timestamp: new Date(Date.now() - 1800000),
      type: 'text',
      isRead: false
    },
    {
      id: '5',
      senderId: 'system',
      senderName: 'System',
      content: `${otherUser?.userName || 'Member'} is typing...`,
      timestamp: new Date(Date.now() - 60000),
      type: 'system',
      isRead: true
    }
  ];

  useEffect(() => {
    setMessages(mockMessages);
  }, [otherUserId]);

  const handleSendMessage = () => {
    if (message.trim()) {
      const newMessage: Message = {
        id: Date.now().toString(),
        senderId: currentUser?.id || 'user1',
        senderName: currentUser?.name || 'You',
        senderAvatar: currentUser?.profilePicture,
        content: message.trim(),
        timestamp: new Date(),
        type: 'text',
        isRead: false
      };
      
      setMessages(prev => [...prev, newMessage]);
      setMessage('');
      
      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleImageUpload = () => {
    Alert.alert(
      'Upload Image',
      'Choose an option',
      [
        { text: 'Camera', onPress: () => console.log('Camera') },
        { text: 'Photo Library', onPress: () => console.log('Photo Library') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isOwnMessage = (message: Message) => {
    return message.senderId === currentUser?.id;
  };

  const renderMessage = (message: Message) => {
    if (message.type === 'system') {
      return (
        <View key={message.id} style={styles.systemMessage}>
          <Text style={[styles.systemText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            {message.content}
          </Text>
        </View>
      );
    }

    const ownMessage = isOwnMessage(message);
    
    return (
      <View key={message.id} style={[styles.messageContainer, ownMessage && styles.ownMessage]}>
        {!ownMessage && (
          <Image
            source={{ uri: message.senderAvatar || 'https://via.placeholder.com/40' }}
            style={styles.avatar}
          />
        )}
        <View style={[
          styles.messageBubble,
          { backgroundColor: ownMessage ? '#3B82F6' : isDark ? '#374151' : '#F3F4F6' },
          ownMessage && styles.ownMessageBubble
        ]}>
          {!ownMessage && (
            <Text style={[styles.senderName, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {message.senderName}
            </Text>
          )}
          <Text style={[
            styles.messageText,
            { color: ownMessage ? 'white' : isDark ? '#F9FAFB' : '#111827' }
          ]}>
            {message.content}
          </Text>
          <View style={styles.messageFooter}>
            <Text style={[
              styles.messageTime,
              { color: ownMessage ? '#E0E7FF' : isDark ? '#9CA3AF' : '#6B7280' }
            ]}>
              {formatTime(message.timestamp)}
            </Text>
            {ownMessage && (
              <Ionicons 
                name={message.isRead ? "checkmark-done" : "checkmark"} 
                size={14} 
                color={message.isRead ? "#10B981" : "#E0E7FF"} 
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { paddingTop: insets.top }]} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        
        <View style={styles.headerInfo}>
          <Image source={{ uri: otherUser?.profilePicture || 'https://via.placeholder.com/40' }} style={styles.headerAvatar} />
          <View style={styles.headerText}>
            <Text style={[styles.headerName, { color: colors.textPrimary }]}>
              {otherUser?.userName || 'Chat'}
            </Text>
            <Text style={[styles.headerStatus, { color: colors.textSecondary }]}>
              Online
            </Text>
          </View>
        </View>
        
        <TouchableOpacity style={styles.headerButton}>
          <Ionicons
            name="ellipsis-vertical"
            size={24}
            color={colors.textPrimary}
          />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map(renderMessage)}
      </ScrollView>

      {/* Typing Indicator */}
      {isTyping && (
        <View style={styles.typingIndicator}>
          <Text style={[styles.typingText, { color: colors.textSecondary }]}>
            {otherUser?.userName || 'Member'} is typing...
          </Text>
        </View>
      )}

      {/* Input */}
      <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={styles.attachButton}
          onPress={handleImageUpload}
        >
          <Ionicons name="add-circle" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
        
        <TextInput
          style={[
            styles.textInput,
            { backgroundColor: colors.input, color: colors.textPrimary }
          ]}
          placeholder="Type a message..."
          placeholderTextColor={colors.placeholder}
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={500}
        />
        
        <TouchableOpacity
          style={[styles.sendButton, { backgroundColor: message.trim() ? colors.primary : colors.surface, borderWidth: message.trim() ? 0 : 1, borderColor: colors.border }]}
          onPress={handleSendMessage}
          disabled={!message.trim()}
        >
          <Ionicons name="send" size={20} color={message.trim() ? colors.textInverse : colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerStatus: {
    fontSize: 14,
  },
  headerButton: {
    padding: 8,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  ownMessage: {
    flexDirection: 'row-reverse',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginHorizontal: 8,
  },
  messageBubble: {
    maxWidth: '70%',
    padding: 12,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
  },
  ownMessageBubble: {
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 4,
  },
  senderName: {
    fontSize: 12,
    marginBottom: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
    gap: 4,
  },
  messageTime: {
    fontSize: 12,
  },
  systemMessage: {
    alignItems: 'center',
    marginVertical: 8,
  },
  systemText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  typingIndicator: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  typingText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 8,
  },
  attachButton: {
    padding: 8,
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    fontSize: 16,
    maxHeight: 100,
  },
  sendButton: {
    padding: 12,
    borderRadius: 20,
  },
}); 