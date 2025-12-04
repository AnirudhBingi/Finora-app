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
  Image,
  ActivityIndicator,
  Pressable
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import { NotificationService } from '../services/notificationService';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';
import { firestore as db } from '../lib/firebase';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';
import TopBar from '../components/TopBar';
import * as ImagePicker from 'expo-image-picker';
import { safePickImageFromLibrary, requestMediaLibraryPermissions, validateImageUri } from '../utils/imageUtils';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  timestamp: Date;
  type: 'text' | 'image' | 'system' | 'expense' | 'file';
  isRead: boolean;
  metadata?: {
    imageUrl?: string;
    fileName?: string;
    fileSize?: number;
    expenseId?: string;
    expenseAmount?: number;
  };
}

interface ChatRoom {
  id: string;
  participants: string[];
  lastMessage?: Message;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
  type: 'direct' | 'group' | 'community';
  name?: string;
  description?: string;
  avatar?: string;
  mutedBy?: string[];
  blockedBy?: string[];
}

export default function ChatScreen() {
  try {
    const navigation = useNavigation();
    const route = useRoute();
    const insets = useSafeAreaInsets();
    const { currentUser, settings, communityMembers } = useUserStore();
    const { colors } = useTheme();
    
    // Check if user is authenticated
    if (!currentUser) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={{ marginTop: 16, fontSize: 16 }}>Loading user data...</Text>
        </View>
      );
    }
  
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatRoom, setChatRoom] = useState<ChatRoom | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showMessageContext, setShowMessageContext] = useState<Message | null>(null);
  
  const isDark = settings.theme === 'dark';
  const chatId = (route.params as { chatId?: string; otherUserId?: string })?.chatId || 'default';
  const otherUserId: string | undefined = (route.params as { chatId?: string; otherUserId?: string })?.otherUserId;
  const otherUser = communityMembers?.find((m) => m.userId === otherUserId);
  
  const scrollViewRef = useRef<ScrollView>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (currentUser?.id && chatId) {
      loadChatRoom();
      setupMessageListener();
    }

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [currentUser?.id, chatId]);

  const loadChatRoom = async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Loading chat room:', chatId);
      
      // Get or create chat room
      const chatRoomRef = collection(db, "chatRooms");
      const q = query(
        chatRoomRef,
        where("id", "==", chatId)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // Create new chat room if it doesn't exist
        await createChatRoom();
      } else {
        // Load existing chat room
        const chatRoomDoc = querySnapshot.docs[0];
        const chatRoomData = chatRoomDoc.data();
        
        setChatRoom({
          id: chatRoomDoc.id,
          ...chatRoomData,
          createdAt: chatRoomData.createdAt?.toDate() || new Date(),
          updatedAt: chatRoomData.updatedAt?.toDate() || new Date(),
        } as ChatRoom);
      }
      
    } catch (error) {
      console.error('❌ Failed to load chat room:', error);
      Alert.alert('Error', 'Failed to load chat room. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const createChatRoom = async () => {
    try {
      console.log('🔄 Creating new chat room');
      
      const newChatRoom: Omit<ChatRoom, 'id' | 'createdAt' | 'updatedAt'> = {
        participants: [currentUser?.id || '', otherUserId || ''],
        unreadCount: 0,
        type: 'direct',
        name: otherUser?.userName || 'New Chat',
        description: `Direct message with ${otherUser?.userName || 'user'}`,
        avatar: otherUser?.profilePicture
      };

      const chatRoomRef = collection(db, "chatRooms");
      const docRef = await addDoc(chatRoomRef, sanitizeForFirestore({
        ...newChatRoom,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));

      const createdChatRoom: ChatRoom = {
        ...newChatRoom,
        id: docRef.id,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      setChatRoom(createdChatRoom);
      console.log('✅ New chat room created');
      
    } catch (error) {
      console.error('❌ Failed to create chat room:', error);
      Alert.alert('Error', 'Failed to create chat room. Please try again.');
    }
  };

  const setupMessageListener = () => {
    try {
      console.log('🔄 Setting up message listener for chat:', chatId);
      
      const messagesRef = collection(db, "chatMessages");
      const q = query(
        messagesRef,
        where("chatId", "==", chatId),
        orderBy("timestamp", "desc"),
        limit(100)
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const newMessages: Message[] = [];
        
        querySnapshot.forEach((doc) => {
          const messageData = doc.data();
          newMessages.push({
            id: doc.id,
            ...messageData,
            timestamp: messageData.timestamp?.toDate() || new Date(),
          } as Message);
        });
        
        // Sort messages by timestamp (oldest first)
        newMessages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
        
        setMessages(newMessages);
        console.log('✅ Messages updated:', newMessages.length);
        
        // Mark messages as read
        markMessagesAsRead(newMessages);
      });
      
      unsubscribeRef.current = unsubscribe;
      
    } catch (error) {
      console.error('❌ Failed to setup message listener:', error);
    }
  };

  const markMessagesAsRead = async (messages: Message[]) => {
    try {
      if (!currentUser?.id) return;
      
      const unreadMessages = messages.filter(
        msg => !msg.isRead && msg.senderId !== currentUser.id
      );
      
      if (unreadMessages.length === 0) return;
      
      console.log('🔄 Marking messages as read:', unreadMessages.length);
      
      const batch = writeBatch(db);
      
      unreadMessages.forEach(message => {
        const messageRef = doc(db, "chatMessages", message.id);
        batch.update(messageRef, {
          isRead: true,
          readAt: serverTimestamp()
        });
      });
      
      await batch.commit();
      console.log('✅ Messages marked as read');
      
    } catch (error) {
      console.error('❌ Failed to mark messages as read:', error);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || !currentUser?.id || !chatRoom) return;
    
    try {
      setIsSending(true);
      console.log('🔄 Sending message:', message);
      
      const newMessage: Omit<Message, 'id' | 'timestamp'> = {
        senderId: currentUser.id,
        senderName: currentUser.name || 'You',
        senderAvatar: currentUser.profilePicture,
        content: message.trim(),
        type: 'text',
        isRead: false
      };
      
      // Add message to Firebase
      const messagesRef = collection(db, "chatMessages");
      const docRef = await addDoc(messagesRef, sanitizeForFirestore({
        ...newMessage,
        chatId: chatRoom.id,
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp()
      }));
      
      // Update chat room last message
      const chatRoomRef = doc(db, "chatRooms", chatRoom.id);
      await updateDoc(chatRoomRef, {
        lastMessage: {
          content: message.trim(),
          timestamp: serverTimestamp(),
          senderId: currentUser.id,
          senderName: currentUser.name
        },
        updatedAt: serverTimestamp()
      });
      
      // Send notification to other user (if chat is not muted)
      if (otherUserId && currentUser.id !== otherUserId) {
        const isMuted = chatRoom.mutedBy?.includes(otherUserId);
        if (!isMuted) {
          await NotificationService.sendMessageNotification(
            currentUser.name || 'Someone',
            message.trim().substring(0, 50), // Preview first 50 chars
            chatRoom.id,
            otherUserId
          );
        }
      }
      
      // Clear input
      setMessage('');
      console.log('✅ Message sent successfully');
      
      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
      
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const sendImageMessage = async (imageUri: string) => {
    try {
      if (!currentUser?.id || !chatRoom || !imageUri) return;
      const newMessage: Omit<Message, 'id' | 'timestamp'> = {
        senderId: currentUser.id,
        senderName: currentUser.name || 'You',
        senderAvatar: currentUser.profilePicture,
        content: '[Image]',
        type: 'image',
        isRead: false,
        metadata: { imageUrl: imageUri }
      };
      const messagesRef = collection(db, 'chatMessages');
      await addDoc(messagesRef, sanitizeForFirestore({
        ...newMessage,
        chatId: chatRoom.id,
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp(),
      }));
      
      // Send notification to other user (if chat is not muted)
      if (otherUserId && currentUser.id !== otherUserId) {
        const isMuted = chatRoom.mutedBy?.includes(otherUserId);
        if (!isMuted) {
          await NotificationService.sendMessageNotification(
            currentUser.name || 'Someone',
            '📷 Sent an image',
            chatRoom.id,
            otherUserId
          );
        }
      }
    } catch (error) {
      console.error('❌ Failed to send image:', error);
      Alert.alert('Error', 'Failed to send image.');
    }
  };

  const handlePickImage = async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photos.');
        return;
      }
      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ImagePicker.MediaType.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (imageUri && validateImageUri(imageUri)) {
        await sendImageMessage(imageUri);
      }
    } catch (e) {
      console.error('Image pick error:', e);
      Alert.alert('Error', 'Unable to pick image.');
    } finally {
      setShowImagePicker(false);
    }
  };

  const sendSystemMessage = async (content: string, type: 'system' | 'expense' = 'system') => {
    try {
      if (!currentUser?.id || !chatRoom) return;
      
      const systemMessage: Omit<Message, 'id' | 'timestamp'> = {
        senderId: 'system',
        senderName: 'System',
        content,
        type,
        isRead: true
      };
      
      const messagesRef = collection(db, "chatMessages");
      await addDoc(messagesRef, sanitizeForFirestore({
        ...systemMessage,
        chatId: chatRoom.id,
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp()
      }));
      
    } catch (error) {
      console.error('❌ Failed to send system message:', error);
    }
  };

  const handleTyping = (text: string) => {
    setMessage(text);
    
    // In a real app, you would send typing indicators to other users
    if (text.length > 0 && !isTyping) {
      setIsTyping(true);
    } else if (text.length === 0 && isTyping) {
      setIsTyping(false);
    }
  };

  const handleSendExpense = async (expenseId: string, amount: number, description: string) => {
    try {
      if (!currentUser?.id || !chatRoom) return;
      
      const expenseMessage: Omit<Message, 'id' | 'timestamp'> = {
        senderId: currentUser.id,
        senderName: currentUser.name || 'You',
        senderAvatar: currentUser.profilePicture,
        content: `Shared expense: ${description}`,
        type: 'expense',
        isRead: false,
        metadata: {
          expenseId,
          expenseAmount: amount
        }
      };
      
      const messagesRef = collection(db, "chatMessages");
      await addDoc(messagesRef, sanitizeForFirestore({
        ...expenseMessage,
        chatId: chatRoom.id,
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp()
      }));
      
      console.log('✅ Expense shared in chat');
      
    } catch (error) {
      console.error('❌ Failed to share expense:', error);
      Alert.alert('Error', 'Failed to share expense. Please try again.');
    }
  };

  const handleMessageLongPress = (message: Message) => {
    setShowMessageContext(message);
  };

  const handleCopyMessage = async (message: Message) => {
    try {
      // Use dynamic import to avoid bundling issues if clipboard isn't installed
      const { Clipboard } = await import('@react-native-clipboard/clipboard').catch(() => {
        // Fallback: just show the message in an alert if clipboard isn't available
        Alert.alert('Copy Message', message.content, [
          { text: 'OK', style: 'default' }
        ]);
        return { Clipboard: null };
      });
      
      if (Clipboard) {
        Clipboard.setString(message.content);
        Alert.alert('Copied', 'Message copied to clipboard');
      }
      setShowMessageContext(null);
    } catch (error) {
      console.error('Failed to copy message:', error);
      // Fallback: show message in alert
      Alert.alert('Message', message.content);
      setShowMessageContext(null);
    }
  };

  const handleDeleteMessage = async (message: Message) => {
    if (message.senderId !== currentUser?.id) {
      Alert.alert('Error', 'You can only delete your own messages');
      return;
    }

    Alert.alert(
      'Delete Message',
      'Are you sure you want to delete this message?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const messageRef = doc(db, "chatMessages", message.id);
              await updateDoc(messageRef, {
                content: '[Message deleted]',
                type: 'system',
                isDeleted: true,
                deletedAt: serverTimestamp()
              });
              setShowMessageContext(null);
            } catch (error) {
              console.error('Failed to delete message:', error);
              Alert.alert('Error', 'Failed to delete message');
            }
          }
        }
      ]
    );
  };

  const handleQuickAction = (action: string) => {
    setShowOptions(false);
    
    switch (action) {
      case 'split':
        (navigation as any).navigate('BillchopCreate', { 
          editExpense: undefined,
          participants: otherUserId ? [otherUserId] : []
        });
        break;
      case 'chore':
        (navigation as any).navigate('Chores', { openAdd: true });
        break;
      case 'ride':
        (navigation as any).navigate('CreateRide', { 
          selectedPassenger: otherUserId 
        });
        break;
      case 'community':
        (navigation as any).navigate('Community');
        break;
    }
  };

  const handleMuteChat = async () => {
    if (!chatRoom || !currentUser?.id) return;
    
    try {
      const isMuted = chatRoom.mutedBy?.includes(currentUser.id);
      const chatRoomRef = doc(db, "chatRooms", chatRoom.id);
      
      if (isMuted) {
        // Unmute
        const updatedMutedBy = (chatRoom.mutedBy || []).filter(id => id !== currentUser.id);
        await updateDoc(chatRoomRef, { mutedBy: updatedMutedBy });
        setChatRoom({ ...chatRoom, mutedBy: updatedMutedBy });
        Alert.alert('Unmuted', 'You will now receive notifications from this chat');
      } else {
        // Mute
        const updatedMutedBy = [...(chatRoom.mutedBy || []), currentUser.id];
        await updateDoc(chatRoomRef, { mutedBy: updatedMutedBy });
        setChatRoom({ ...chatRoom, mutedBy: updatedMutedBy });
        Alert.alert('Muted', 'You will not receive notifications from this chat');
      }
      setShowOptions(false);
    } catch (error) {
      console.error('Failed to mute/unmute chat:', error);
      Alert.alert('Error', 'Failed to update notification settings');
    }
  };

  const handleClearChat = () => {
    setShowOptions(false);
    Alert.alert(
      'Clear Chat History',
      'Are you sure you want to clear all messages in this chat? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!chatRoom) return;
              
              // Delete all messages in this chat
              const messagesRef = collection(db, "chatMessages");
              const q = query(messagesRef, where("chatId", "==", chatRoom.id));
              const querySnapshot = await getDocs(q);
              
              const batch = writeBatch(db);
              querySnapshot.forEach((doc) => {
                batch.delete(doc.ref);
              });
              
              await batch.commit();
              setMessages([]);
              Alert.alert('Cleared', 'Chat history has been cleared');
            } catch (error) {
              console.error('Failed to clear chat:', error);
              Alert.alert('Error', 'Failed to clear chat history');
            }
          }
        }
      ]
    );
  };

  const handleBlockUser = () => {
    setShowOptions(false);
    Alert.alert(
      'Block User',
      `Are you sure you want to block ${otherUser?.userName || 'this user'}? They will not be able to message you.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!chatRoom || !currentUser?.id) return;
              
              const chatRoomRef = doc(db, "chatRooms", chatRoom.id);
              const updatedBlockedBy = [...(chatRoom.blockedBy || []), currentUser.id];
              await updateDoc(chatRoomRef, { blockedBy: updatedBlockedBy });
              
              Alert.alert('Blocked', 'User has been blocked');
              navigation.goBack();
            } catch (error) {
              console.error('Failed to block user:', error);
              Alert.alert('Error', 'Failed to block user');
            }
          }
        }
      ]
    );
  };

  const handleViewMedia = () => {
    setShowOptions(false);
    const mediaMessages = messages.filter(m => m.type === 'image' && m.metadata?.imageUrl);
    
    if (mediaMessages.length === 0) {
      Alert.alert('No Media', 'There are no images in this chat yet');
      return;
    }
    
    Alert.alert(
      'View Media',
      `This chat contains ${mediaMessages.length} image${mediaMessages.length > 1 ? 's' : ''}`,
      [{ text: 'OK' }]
    );
  };

  const handleSearchInChat = () => {
    setShowOptions(false);
    Alert.alert('Search', 'Search functionality will allow you to find specific messages in this chat');
  };

  const handleExportChat = () => {
    setShowOptions(false);
    Alert.alert(
      'Export Chat',
      'Do you want to export this chat history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Export',
          onPress: () => {
            const chatText = messages
              .map(m => `[${m.timestamp.toLocaleString()}] ${m.senderName}: ${m.content}`)
              .join('\n');
            
            Alert.alert('Export Ready', `Chat contains ${messages.length} messages. Export functionality would save this to a file.`);
          }
        }
      ]
    );
  };

  const renderMessage = (message: Message) => {
    const isOwnMessage = message.senderId === currentUser?.id;
    const isSystemMessage = message.type === 'system';
    
    if (isSystemMessage) {
      return (
        <View key={message.id} style={styles.systemMessageContainer}>
          <Text style={[styles.systemMessageText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            {message.content}
          </Text>
        </View>
      );
    }
    
    return (
      <Pressable
        key={message.id}
        style={[
          styles.messageContainer,
          isOwnMessage ? styles.ownMessage : styles.otherMessage
        ]}
        onLongPress={() => handleMessageLongPress(message)}
        delayLongPress={500}
      >
        {!isOwnMessage && (
          <Image
            source={{ uri: message.senderAvatar || 'https://via.placeholder.com/40' }}
            style={styles.avatar}
          />
        )}
        
        <View style={[
          styles.messageBubble,
          isOwnMessage ? styles.ownMessageBubble : styles.otherMessageBubble
        ]}>
          {!isOwnMessage && (
            <Text style={[styles.senderName, { color: isDark ? '#E5E7EB' : '#374151' }]}>
              {message.senderName}
            </Text>
          )}
          {message.type === 'image' && message.metadata?.imageUrl ? (
            <Image source={{ uri: message.metadata.imageUrl }} style={{ width: 200, height: 150, borderRadius: 12, marginBottom: 6 }} />
          ) : (
            <Text style={[
              styles.messageText,
              { color: isOwnMessage ? '#FFFFFF' : (isDark ? '#F9FAFB' : '#111827') }
            ]}>
              {message.content}
            </Text>
          )}
          
          <Text style={[
            styles.timestamp,
            { color: isOwnMessage ? '#E5E7EB' : (isDark ? '#9CA3AF' : '#6B7280') }
          ]}>
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          
          {isOwnMessage && (
            <View style={styles.messageStatus}>
              <Ionicons 
                name={message.isRead ? "checkmark-done" : "checkmark"} 
                size={16} 
                color={message.isRead ? "#3B82F6" : "#9CA3AF"} 
              />
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar
          variant="screen"
          title="Chat"
          showBack={true}
          showSettings={false}
          showProfile={false}
          showNotifications={false}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={[styles.loadingText, { color: isDark ? '#E5E7EB' : '#374151' }]}>
            Loading chat...
          </Text>
        </View>
      </View>
    );
  }

  if (!chatRoom) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar
          variant="screen"
          title="Chat"
          showBack={true}
          showSettings={false}
          showProfile={false}
          showNotifications={false}
        />
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#EF4444" />
          <Text style={[styles.errorText, { color: isDark ? '#E5E7EB' : '#374151' }]}>
            Failed to load chat room
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadChatRoom}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <TopBar
        variant="screen"
        title={otherUser?.userName || 'Chat'}
        subtitle="Online"
        showBack={true}
        showSettings={false}
        showProfile={false}
        showNotifications={false}
        rightIcon="ellipsis-vertical"
        onRightPress={() => setShowOptions(true)}
      />
      
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >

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
          onPress={handlePickImage}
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
          onChangeText={handleTyping}
          multiline
          maxLength={500}
        />
        
        <TouchableOpacity
          style={[styles.sendButton, { backgroundColor: message.trim() ? colors.primary : colors.surface, borderWidth: message.trim() ? 0 : 1, borderColor: colors.border }]}
          onPress={sendMessage}
          disabled={!message.trim() || isSending}
        >
          <Ionicons name="send" size={20} color={message.trim() ? colors.textInverse : colors.textSecondary} />
        </TouchableOpacity>
      </View>
      {/* Options Sheet */}
      {showOptions && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: insets.bottom || 12, maxHeight: '80%' }}>
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Chat Options Section */}
            <Text style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase' }}>Chat Options</Text>
            <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={handleMuteChat}>
                <Ionicons name={chatRoom?.mutedBy?.includes(currentUser?.id || '') ? "notifications-off" : "notifications"} size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <Text style={{ color: colors.textPrimary }}>{chatRoom?.mutedBy?.includes(currentUser?.id || '') ? 'Unmute notifications' : 'Mute notifications'}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={handleSearchInChat}>
                <Ionicons name="search" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <Text style={{ color: colors.textPrimary }}>Search in chat</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={handleViewMedia}>
                <Ionicons name="images" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: colors.textPrimary }}>View media</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                    {messages.filter(m => m.type === 'image').length} items
                  </Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={handleExportChat}>
                <Ionicons name="download" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <Text style={{ color: colors.textPrimary }}>Export chat</Text>
              </TouchableOpacity>
            </View>

            {/* Quick Actions Section */}
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
            <Text style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4, fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase' }}>Quick Actions</Text>
            <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={() => handleQuickAction('split')}>
                <Ionicons name="calculator" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <Text style={{ color: colors.textPrimary }}>Split a bill</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={() => handleQuickAction('chore')}>
                <Ionicons name="checkbox" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <Text style={{ color: colors.textPrimary }}>Create a chore</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={() => handleQuickAction('ride')}>
                <Ionicons name="car" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <Text style={{ color: colors.textPrimary }}>Log a rideshare</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={() => handleQuickAction('community')}>
                <Ionicons name="megaphone" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <Text style={{ color: colors.textPrimary }}>Share to community</Text>
              </TouchableOpacity>
            </View>

            {/* Danger Zone Section */}
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
            <Text style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4, fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase' }}>More Options</Text>
            <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={handleClearChat}>
                <Ionicons name="trash-bin" size={20} color="#F59E0B" style={{ marginRight: 12 }} />
                <Text style={{ color: '#F59E0B' }}>Clear chat history</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={handleBlockUser}>
                <Ionicons name="ban" size={20} color="#EF4444" style={{ marginRight: 12 }} />
                <Text style={{ color: '#EF4444' }}>Block user</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
          
          <TouchableOpacity style={{ alignItems: 'center', padding: 12, borderTopWidth: 1, borderTopColor: colors.border }} onPress={() => setShowOptions(false)}>
            <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Close</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Message Context Menu */}
      {showMessageContext && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: insets.bottom || 12 }}>
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          <Text style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, fontWeight: '600', color: colors.textPrimary }}>Message Options</Text>
          <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} 
              onPress={() => handleCopyMessage(showMessageContext)}
            >
              <Ionicons name="copy" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
              <Text style={{ color: colors.textPrimary }}>Copy message</Text>
            </TouchableOpacity>
            {showMessageContext.senderId === currentUser?.id && (
              <TouchableOpacity 
                style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} 
                onPress={() => handleDeleteMessage(showMessageContext)}
              >
                <Ionicons name="trash" size={20} color="#EF4444" style={{ marginRight: 12 }} />
                <Text style={{ color: '#EF4444' }}>Delete message</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={{ alignItems: 'center', padding: 12 }} onPress={() => setShowMessageContext(null)}>
            <Text style={{ color: colors.textSecondary }}>Close</Text>
          </TouchableOpacity>
        </View>
      )}
      </KeyboardAvoidingView>
    </View>
  );
  } catch (error) {
    console.error('❌ ChatScreen render error:', error);
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' }}>
          Something went wrong
        </Text>
        <Text style={{ fontSize: 14, textAlign: 'center', color: '#666', marginBottom: 20 }}>
          Unable to load the chat
        </Text>
        <TouchableOpacity
          style={{
            backgroundColor: '#10B981',
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderRadius: 8
          }}
          onPress={() => navigation.goBack()}
        >
          <Text style={{ color: 'white', fontWeight: '600' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }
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
  otherMessage: {
    flexDirection: 'row',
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
  otherMessageBubble: {
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 18,
  },
  senderName: {
    fontSize: 12,
    marginBottom: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  timestamp: {
    fontSize: 12,
    marginTop: 4,
  },
  messageStatus: {
    marginTop: 4,
  },
  systemMessageContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  systemMessageText: {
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
  },
  errorText: {
    marginTop: 10,
    fontSize: 16,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
}); 