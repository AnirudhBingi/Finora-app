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
  Pressable,
  Modal,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useCommunityMetaStore } from '../state/stores/useCommunityMetaStore';
import { useTheme } from '../context/ThemeContext';
import { useNotificationService } from '../hooks/useNotificationService';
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
import { getFirestore } from '../lib/firebase';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';
import { useFirebaseListener } from '../utils/useFirebaseListener';
import TopBar from '../components/TopBar';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Contacts from 'expo-contacts';
import * as DocumentPicker from 'expo-document-picker';
import * as Linking from 'expo-linking';
import { safePickImageFromLibrary, safePickImageFromCamera, requestMediaLibraryPermissions, requestCameraPermissions, validateImageUri } from '../utils/imageUtils';
import CommunityListingPreview from '../components/community/CommunityListingPreview';
import QuickReplyTemplates from '../components/community/QuickReplyTemplates';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import ContactPickerModal, { SelectedContact } from '../components/ContactPickerModal';
import LocationMessageBubble from '../components/LocationMessageBubble';

const db = getFirestore();
interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  timestamp: Date;
  type: 'text' | 'image' | 'system' | 'expense' | 'file';
  isRead: boolean;
   isDeleted?: boolean;
  metadata?: {
    imageUrl?: string;
    fileName?: string;
    fileSize?: number;
    fileUrl?: string;
    mimeType?: string;
    expenseId?: string;
    expenseAmount?: number;
    location?: {
      latitude: number;
      longitude: number;
      url: string;
    };
    contact?: {
      name: string;
      phone?: string;
      email?: string;
    };
    paymentRequest?: {
      fromUserId: string;
      toUserId: string;
      amount: number;
      currency: string;
      status: string;
    };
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
  // ✅ NEW: Community context for marketplace/room inquiries
  communityContext?: {
    listingId: string;
    listingType: 'marketplace' | 'room' | 'roommate' | 'event';
    listingTitle: string;
    listingPrice?: number;
    listingImage?: string;
  };
}

export default function ChatScreen() {
  const navigation = useNavigation();
  try {
    const route = useRoute();
    const insets = useSafeAreaInsets();
    const { currentUser, settings } = useProfileStore();
    const { getCurrentUser } = require('../state/useAuthStore');
    const { getCurrentUserId } = require('../utils/authUtils');
    const communityMembers = useCommunityMetaStore((state) => state.members);
    const { colors } = useTheme();
    const notificationService = useNotificationService();
    
    // Determine effective user (avoid permanent spinner if user store not yet hydrated)
    const effectiveUser = currentUser || getCurrentUser?.();
    const effectiveUserId = effectiveUser?.id || getCurrentUserId?.();
    const isAuthenticated = !!effectiveUserId;

    // Note: do not return here to keep hooks order stable
  
  const [message, setMessage] = useState('');
  // If not authenticated, show actionable empty state (after hooks are declared)
  if (!isAuthenticated) {
      return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar title="Messages" onBackPress={() => navigation.goBack()} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Ionicons name="chatbubbles-outline" size={40} color={colors.textSecondary} />
          <Text style={{ marginTop: 12, fontSize: 16, color: colors.textPrimary }}>Sign in to view your messages</Text>
          <Text style={{ marginTop: 6, fontSize: 12, color: colors.textSecondary }}>We couldn't load your user session.</Text>
        </View>
        </View>
      );
    }
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatRoom, setChatRoom] = useState<ChatRoom | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showMessageContext, setShowMessageContext] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [editText, setEditText] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Message[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showMediaViewer, setShowMediaViewer] = useState(false);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  
  const isDark = settings.theme === 'dark';
  const params = route.params as { 
    chatId?: string; 
    otherUserId?: string;
    chatType?: 'direct' | 'group' | 'community';
    communityContext?: {
      listingId: string;
      listingType: 'marketplace' | 'room' | 'roommate' | 'event';
      listingTitle: string;
      listingPrice?: number;
      listingImage?: string;
    };
  };
  
  // ✅ FIX: Generate consistent chatId from participant IDs for direct messages
  // This ensures both users access the same room
  const generateDirectChatId = (userId1: string, userId2: string): string => {
    // Sort IDs to ensure consistency (same room ID regardless of who initiates)
    const sorted = [userId1, userId2].sort();
    return `direct_${sorted[0]}_${sorted[1]}`;
  };
  
  const resolvedChatId = params?.chatId || 
    (params?.otherUserId && effectiveUserId 
      ? generateDirectChatId(effectiveUserId, params.otherUserId)
      : 'default');
  
  const chatId = resolvedChatId;
  const otherUserId: string | undefined = params?.otherUserId;
  const chatType = params?.chatType || 'direct';
  const communityContext = params?.communityContext;
  const otherUser = communityMembers?.find((m) => m.userId === otherUserId);
  
  // State for other user's name
  const [otherUserName, setOtherUserName] = useState<string>('');
  const [otherUserAvatar, setOtherUserAvatar] = useState<string | undefined>(undefined);
  
  // Track the actual room ID (may differ from chatId if room is created)
  const [actualRoomId, setActualRoomId] = useState<string>(chatId);
  
  const scrollViewRef = useRef<ScrollView>(null);
  // ✅ PHASE 2: unsubscribeRef removed - cleanup now handled by useFirebaseListener hook
  
  // Fetch other user's information if not available
  useEffect(() => {
    if (otherUserId && !otherUser) {
      const fetchUserInfo = async () => {
        try {
          // ✅ MIGRATED: Use useProfileStore instead of UnifiedCommunityService
          const { useProfileStore } = await import('../state/stores/useProfileStore');
          const user = await useProfileStore.getState().getUserById(otherUserId);
          if (user) {
            setOtherUserName(user.name || 'User');
            setOtherUserAvatar(user.profilePicture);
          } else {
            // Fallback: try to get from friends list
            const { useFriendsStore } = await import('../state/stores/useFriendsStore');
            const { friends } = useFriendsStore.getState();
            const friend = friends.find(f => f.id === otherUserId);
            if (friend) {
              setOtherUserName(friend.name || 'User');
              setOtherUserAvatar(friend.profilePicture);
            } else {
              // Try to get from chat room participants
              if (chatRoom?.participants) {
                const participantId = chatRoom.participants.find(p => p !== effectiveUserId);
                if (participantId) {
                  setOtherUserName('User');
                }
              } else {
                setOtherUserName('User');
              }
            }
          }
        } catch (error) {
          console.error('Failed to fetch user info:', error);
          setOtherUserName('User');
        }
      };
      fetchUserInfo();
    } else if (otherUser) {
      setOtherUserName(otherUser.userName || otherUser.name || 'User');
      setOtherUserAvatar(otherUser.profilePicture);
    } else if (chatRoom?.name) {
      // Use chat room name as fallback
      setOtherUserName(chatRoom.name);
    }
  }, [otherUserId, otherUser, chatRoom, effectiveUserId]);

  useEffect(() => {
    if (effectiveUserId && chatId) {
      loadChatRoom();
      // ✅ PHASE 2: Message listener now handled by useFirebaseListener hook
    }
  }, [effectiveUserId, chatId]);

  const loadChatRoom = async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Loading chat room:', chatId);
      
      // For direct messages, try to find room by participants first
      // Note: Firestore doesn't support exact array match, so we query by array-contains and filter
      if (chatType === 'direct' && otherUserId && effectiveUserId) {
        const chatRoomRef = collection(db, "chatRooms");
        
        // Query rooms where current user is a participant and type is direct
        const q = query(
          chatRoomRef,
          where("participants", "array-contains", effectiveUserId),
          where("type", "==", "direct")
        );
        
        try {
          const querySnapshot = await getDocs(q);
          // Filter to find room with both participants
          const participants = [effectiveUserId, otherUserId].sort();
          const matchingRoom = querySnapshot.docs.find(doc => {
            const data = doc.data();
            const roomParticipants = (data.participants || []).sort();
            return roomParticipants.length === 2 && 
                   roomParticipants[0] === participants[0] &&
                   roomParticipants[1] === participants[1];
          });
          
          if (matchingRoom) {
            // Found existing room
            const chatRoomData = matchingRoom.data();
            const roomId = matchingRoom.id;
            setActualRoomId(roomId);
            setChatRoom({
              id: roomId,
              ...chatRoomData,
              createdAt: chatRoomData.createdAt?.toDate() || new Date(),
              updatedAt: chatRoomData.updatedAt?.toDate() || new Date(),
            } as ChatRoom);
            setIsLoading(false);
            return;
          }
        } catch (queryErr: any) {
          // If query fails, fall through to create
          console.warn('⚠️ Query by participants failed, will try to create room:', queryErr);
        }
      }
      
      // Try to find room by ID
      const chatRoomRef = collection(db, "chatRooms");
      const q = query(
        chatRoomRef,
        where("id", "==", chatId)
      );
      
      try {
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
          // Create new chat room if it doesn't exist
          await createChatRoom();
        } else {
          // Load existing chat room
          const chatRoomDoc = querySnapshot.docs[0];
          const chatRoomData = chatRoomDoc.data();
          const roomId = chatRoomDoc.id;
          setActualRoomId(roomId);
          setChatRoom({
            id: roomId,
            ...chatRoomData,
            createdAt: chatRoomData.createdAt?.toDate() || new Date(),
            updatedAt: chatRoomData.updatedAt?.toDate() || new Date(),
          } as ChatRoom);
        }
      } catch (permErr: any) {
        // If read is denied because room doesn't exist yet (no participants), create it
        if (permErr?.code === 'permission-denied') {
          console.warn('⚠️ Permission denied reading chatRooms, attempting to create room...');
          await createChatRoom();
        } else {
          throw permErr;
        }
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
      
      // Ensure participants are sorted for consistency
      const participants = otherUserId && effectiveUserId 
        ? [effectiveUserId, otherUserId].sort()
        : [effectiveUserId || '', otherUserId || ''].filter(Boolean);
      
      const newChatRoom: Omit<ChatRoom, 'id' | 'createdAt' | 'updatedAt'> = {
        participants,
        unreadCount: 0,
        type: 'direct',
        name: otherUser?.userName || 'New Chat',
        description: `Direct message with ${otherUser?.userName || 'user'}`,
        avatar: otherUser?.profilePicture,
        id: chatId, // Store the generated chatId for consistency
      };

      const chatRoomRef = collection(db, "chatRooms");
      const docRef = await addDoc(chatRoomRef, sanitizeForFirestore({
        ...newChatRoom,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      // Ensure the room stores its own id for query-by-id compatibility
      try { await updateDoc(docRef, { id: docRef.id }); } catch {}

      const createdChatRoom: ChatRoom = {
        ...newChatRoom,
        id: docRef.id,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Update the actual room ID to match the created room
      setActualRoomId(docRef.id);
      setChatRoom(createdChatRoom);
      console.log('✅ New chat room created with ID:', docRef.id);
      
    } catch (error) {
      console.error('❌ Failed to create chat room:', error);
      Alert.alert('Error', 'Failed to create chat room. Please try again.');
    }
  };

  // ✅ PHASE 2: Migrated to useFirebaseListener with ListenerManager
  // This provides listener pooling, debouncing, and automatic cleanup
  // ✅ FIX: Use actualRoomId instead of chatId for message listener
  useFirebaseListener(
    () => {
      const messagesRef = collection(db, "chatMessages");
      return query(
        messagesRef,
        where("chatId", "==", actualRoomId),
        orderBy("timestamp", "desc"),
        limit(100)
      );
    },
    (querySnapshot) => {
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
    },
      {
      key: `chat-messages-${actualRoomId}`,
      debounce: true,
      debounceDelay: 300,
      priority: 'critical',
      enabled: !!actualRoomId && !!effectiveUserId,
      onError: (error) => {
        console.error('❌ Failed to setup message listener:', error);
      }
    }
  );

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
    
    // Check if user is blocked
    if (isUserBlocked() || isOtherUserBlocked()) {
      Alert.alert('Blocked', 'You cannot send messages in this conversation. The user has been blocked.');
      return;
    }
    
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
      
      // Send notification to other user (if chat is not muted and not blocked)
      if (otherUserId && currentUser.id !== otherUserId && !isUserBlocked() && !isOtherUserBlocked()) {
        const isMuted = chatRoom.mutedBy?.includes(otherUserId);
        if (!isMuted && notificationService) {
          await notificationService.sendMessageNotification(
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
        if (!isMuted && notificationService) {
          await notificationService.sendMessageNotification(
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

  const sendFileMessage = async (fileName: string, fileSize: number, fileUrl: string, mimeType: string) => {
    try {
      if (!currentUser?.id || !chatRoom) return;

      const attachmentService = advancedFeaturesService.utilities.media.attachments;
      const formattedSize = attachmentService.formatFileSize(fileSize);

      const newMessage: Omit<Message, 'id' | 'timestamp'> = {
        senderId: currentUser.id,
        senderName: currentUser.name || 'You',
        senderAvatar: currentUser.profilePicture,
        content: `📄 ${fileName}`,
        type: 'file',
        isRead: false,
        metadata: {
          fileName,
          fileSize,
          fileUrl,
          mimeType,
        }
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
        if (!isMuted && notificationService) {
          await notificationService.sendMessageNotification(
            currentUser.name || 'Someone',
            `📄 ${fileName}`,
            chatRoom.id,
            otherUserId
          );
        }
      }

      console.log('✅ File message sent successfully');
    } catch (error) {
      console.error('❌ Failed to send file message:', error);
      Alert.alert('Error', 'Failed to send file. Please try again.');
      throw error;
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
        mediaTypes: ['images'],
        // No forced editing or aspect ratio - use original photo like social media apps
      });
      if (imageUri && validateImageUri(imageUri)) {
        await sendImageMessage(imageUri);
      }
    } catch (e) {
      console.error('Image pick error:', e);
      Alert.alert('Error', 'Unable to pick image.');
    } finally {
      setShowImagePicker(false);
      setShowAttachmentMenu(false);
    }
  };

  const handleTakePhoto = async () => {
    try {
      const hasPermission = await requestCameraPermissions();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your camera.');
        return;
      }
      const imageUri = await safePickImageFromCamera({
        // No forced editing or aspect ratio - use native camera directly
      });
      if (imageUri && validateImageUri(imageUri)) {
        await sendImageMessage(imageUri);
      }
    } catch (e) {
      console.error('Camera error:', e);
      Alert.alert('Error', 'Unable to take photo.');
    } finally {
      setShowAttachmentMenu(false);
    }
  };

  const handlePickDocument = async () => {
    try {
      setShowAttachmentMenu(false);
      
      if (!currentUser?.id || !chatRoom) {
        Alert.alert('Error', 'Unable to share document. Please try again.');
        return;
      }

      // Pick document using expo-document-picker
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*', // Allow all file types
        copyToCacheDirectory: true, // Copy to cache for upload
        multiple: false,
      });

      if (result.canceled) {
        return; // User cancelled
      }

      const file = result.assets[0];
      if (!file) {
        return;
      }

      // Validate file size (15 MB limit)
      const maxSize = 15 * 1024 * 1024; // 15 MB
      if (file.size && file.size > maxSize) {
        Alert.alert(
          'File Too Large',
          `File size (${(file.size / 1024 / 1024).toFixed(2)} MB) exceeds the 15 MB limit. Please choose a smaller file.`
        );
        return;
      }

      // Show uploading indicator
      setIsSending(true);

      try {
        // Upload document using centralized media attachments facade
        const uploadResult = await advancedFeaturesService.utilities.media.attachments.uploadDocument(
          file.uri,
          file.name || 'document',
          file.mimeType || 'application/octet-stream',
          chatRoom.id,
          currentUser.id
        );

        // Send file message
        await sendFileMessage(
          uploadResult.fileName,
          uploadResult.fileSize,
          uploadResult.url,
          uploadResult.mimeType
        );

        console.log('✅ Document shared successfully');
      } catch (uploadError: any) {
        console.error('❌ Failed to upload document:', uploadError);
        Alert.alert(
          'Upload Failed',
          uploadError.message || 'Failed to upload document. Please try again.'
        );
      } finally {
        setIsSending(false);
      }
    } catch (e: any) {
      console.error('Document pick error:', e);
      if (e.code !== 'E_DOCUMENT_PICKER_CANCELED') {
        Alert.alert('Error', 'Unable to pick document. Please try again.');
      }
      setShowAttachmentMenu(false);
      setIsSending(false);
    }
  };

  const handleShareLocation = async () => {
    try {
      setShowAttachmentMenu(false);
      
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Location permission is required to share your location.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = location.coords;
      const locationUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
      
      // Send location as a message with metadata
      const locationMessage: Omit<Message, 'id' | 'timestamp'> = {
        senderId: currentUser?.id || '',
        senderName: currentUser?.name || 'You',
        senderAvatar: currentUser?.profilePicture,
        content: `📍 My Location\n${locationUrl}`,
        type: 'text',
        isRead: false,
        metadata: {
          location: {
            latitude,
            longitude,
            url: locationUrl,
          }
        }
      };

      const messagesRef = collection(db, 'chatMessages');
      await addDoc(messagesRef, sanitizeForFirestore({
        ...locationMessage,
        chatId: chatRoom?.id,
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp(),
      }));

      // Send notification
      if (otherUserId && currentUser?.id !== otherUserId) {
        const isMuted = chatRoom?.mutedBy?.includes(otherUserId);
        if (!isMuted && notificationService) {
          await notificationService.sendMessageNotification(
            currentUser?.name || 'Someone',
            '📍 Shared location',
            chatRoom?.id || '',
            otherUserId
          );
        }
      }

      Alert.alert('✅ Location Shared', 'Your location has been shared.');
    } catch (e) {
      console.error('Location error:', e);
      Alert.alert('Error', 'Unable to share location. Please try again.');
      setShowAttachmentMenu(false);
    }
  };

  const handleShareContact = () => {
    setShowAttachmentMenu(false);
    setShowContactPicker(true);
  };

  const handleContactSelected = async (selectedContact: SelectedContact) => {
    try {
      if (!currentUser?.id || !chatRoom) return;

      const { contact, selectedPhone, selectedEmail } = selectedContact;
      const phone = selectedPhone || contact.phoneNumbers?.[0]?.number || '';
      const email = selectedEmail || contact.emails?.[0]?.email || '';
      
      const contactInfo = `👤 ${contact.name || 'Contact'}\n${phone ? `📞 ${phone}\n` : ''}${email ? `✉️ ${email}` : ''}`;
      
      const contactMessage: Omit<Message, 'id' | 'timestamp'> = {
        senderId: currentUser.id,
        senderName: currentUser.name || 'You',
        senderAvatar: currentUser.profilePicture,
        content: contactInfo,
        type: 'text',
        isRead: false,
        metadata: {
          contact: {
            name: contact.name,
            phone,
            email,
          }
        }
      };

      const messagesRef = collection(db, 'chatMessages');
      await addDoc(messagesRef, sanitizeForFirestore({
        ...contactMessage,
        chatId: chatRoom.id,
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp(),
      }));

      // Send notification
      if (otherUserId && currentUser.id !== otherUserId) {
        const isMuted = chatRoom.mutedBy?.includes(otherUserId);
        if (!isMuted && notificationService) {
          await notificationService.sendMessageNotification(
            currentUser.name || 'Someone',
            `👤 Shared contact: ${contact.name}`,
            chatRoom.id,
            otherUserId
          );
        }
      }

      console.log('✅ Contact shared successfully');
    } catch (error) {
      console.error('❌ Failed to share contact:', error);
      Alert.alert('Error', 'Failed to share contact. Please try again.');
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
      await Share.share({ message: message.content });
      Alert.alert('Copied', 'Message copied to clipboard');
      setShowMessageContext(null);
    } catch (error) {
      console.error('Failed to copy message:', error);
      Alert.alert('Message', message.content);
      setShowMessageContext(null);
    }
  };

  const handleEditMessage = (message: Message) => {
    if (message.senderId !== currentUser?.id) {
      Alert.alert('Error', 'You can only edit your own messages');
      return;
    }
    
    if (message.type !== 'text') {
      Alert.alert('Error', 'Only text messages can be edited');
      return;
    }
    
    setEditingMessage(message);
    setEditText(message.content);
    setShowMessageContext(null);
  };

  const handleSaveEdit = async () => {
    if (!editingMessage || !editText.trim()) {
      setEditingMessage(null);
      setEditText('');
      return;
    }

    try {
      const messageRef = doc(db, "chatMessages", editingMessage.id);
      await updateDoc(messageRef, {
        content: editText.trim(),
        isEdited: true,
        editedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      setEditingMessage(null);
      setEditText('');
      console.log('✅ Message edited successfully');
    } catch (error) {
      console.error('❌ Failed to edit message:', error);
      Alert.alert('Error', 'Failed to edit message. Please try again.');
    }
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setEditText('');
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

  const handleQuickAction = async (action: string) => {
    setShowOptions(false);
    
    if (!otherUserId) {
      Alert.alert('Error', 'Unable to identify the other user');
      return;
    }
    
    switch (action) {
      case 'split':
        // Navigate to BillchopCreate and pre-populate with the other user
        (navigation as any).navigate('BillchopCreate', { 
          editExpense: undefined,
          prefillParticipants: [effectiveUserId, otherUserId].filter(Boolean)
        });
        break;
      case 'chore':
        // Navigate to ChoreCreate with the other user pre-selected
        (navigation as any).navigate('ChoreCreate', { 
          prefillAssignee: otherUserId,
          prefillAssigneeName: otherUserName || 'User'
        });
        break;
      case 'ride':
        // Navigate to CreateRide with the other user as selected passenger
        (navigation as any).navigate('CreateRide', { 
          selectedPassenger: otherUserId,
          selectedPassengerName: otherUserName || 'User'
        });
        break;
      // Removed 'community' case - not useful from chat context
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
    const isBlocked = chatRoom?.blockedBy?.includes(currentUser?.id || '');
    
    if (isBlocked) {
      // Unblock user
      Alert.alert(
        'Unblock User',
        `Are you sure you want to unblock ${otherUser?.userName || 'this user'}? They will be able to message you again.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Unblock',
            onPress: async () => {
              try {
                if (!chatRoom || !currentUser?.id) return;
                
                const chatRoomRef = doc(db, "chatRooms", chatRoom.id);
                const updatedBlockedBy = (chatRoom.blockedBy || []).filter(id => id !== currentUser.id);
                await updateDoc(chatRoomRef, { 
                  blockedBy: updatedBlockedBy,
                  updatedAt: serverTimestamp()
                });
                
                setChatRoom({ ...chatRoom, blockedBy: updatedBlockedBy });
                Alert.alert('Unblocked', 'User has been unblocked');
              } catch (error) {
                console.error('Failed to unblock user:', error);
                Alert.alert('Error', 'Failed to unblock user');
              }
            }
          }
        ]
      );
    } else {
      // Block user
      Alert.alert(
        'Block User',
        `Are you sure you want to block ${otherUser?.userName || 'this user'}? They will not be able to message you, and you won't receive notifications from them.`,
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
                await updateDoc(chatRoomRef, { 
                  blockedBy: updatedBlockedBy,
                  updatedAt: serverTimestamp()
                });
                
                setChatRoom({ ...chatRoom, blockedBy: updatedBlockedBy });
                Alert.alert('Blocked', 'User has been blocked. You will not receive messages from them.');
              } catch (error) {
                console.error('Failed to block user:', error);
                Alert.alert('Error', 'Failed to block user');
              }
            }
          }
        ]
      );
    }
  };

  const isUserBlocked = () => {
    return chatRoom?.blockedBy?.includes(currentUser?.id || '') || false;
  };

  const isOtherUserBlocked = () => {
    if (!otherUserId || !chatRoom) return false;
    return chatRoom.blockedBy?.some(blockerId => {
      // Check if the other user has blocked us
      return blockerId === otherUserId;
    }) || false;
  };

  const handleViewMedia = () => {
    setShowOptions(false);
    const mediaMessages = messages.filter(m => m.type === 'image' && m.metadata?.imageUrl);
    
    if (mediaMessages.length === 0) {
      Alert.alert('No Media', 'There are no images in this chat yet');
      return;
    }
    
    setSelectedMediaIndex(0);
    setShowMediaViewer(true);
  };

  const mediaMessages = messages.filter(m => m.type === 'image' && m.metadata?.imageUrl);

  const handleSearchInChat = () => {
    setShowOptions(false);
    setShowSearch(true);
    setSearchQuery('');
    setSearchResults([]);
  };

  const performSearch = async () => {
    if (!searchQuery.trim() || !chatId) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const messagesRef = collection(db, "chatMessages");
      const roomIdToSearch = chatRoom?.id || actualRoomId || chatId;
      const q = query(
        messagesRef,
        where("chatId", "==", roomIdToSearch),
        orderBy("timestamp", "desc"),
        limit(100)
      );

      const querySnapshot = await getDocs(q);
      const allMessages: Message[] = [];
      
      querySnapshot.forEach((doc) => {
        const messageData = doc.data();
        allMessages.push({
          id: doc.id,
          ...messageData,
          timestamp: messageData.timestamp?.toDate() || new Date(),
        } as Message);
      });

      // Filter messages by search query (case-insensitive)
      const queryLower = searchQuery.toLowerCase();
      const filtered = allMessages.filter(msg => {
        const content = msg.content?.toLowerCase() || '';
        const senderName = msg.senderName?.toLowerCase() || '';
        return content.includes(queryLower) || senderName.includes(queryLower);
      });

      setSearchResults(filtered);
    } catch (error) {
      console.error('❌ Search failed:', error);
      Alert.alert('Error', 'Failed to search messages. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (searchQuery.trim()) {
      const debounceTimer = setTimeout(() => {
        performSearch();
      }, 300);
      return () => clearTimeout(debounceTimer);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const handleExportChat = async () => {
    setShowOptions(false);
    
    if (messages.length === 0) {
      Alert.alert('No Messages', 'There are no messages to export');
      return;
    }
    
    Alert.alert(
      'Export Chat',
      `Export ${messages.length} messages from this conversation?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Export',
          onPress: async () => {
            try {
              // Format chat export
              const chatText = messages
                .filter(m => !m.isDeleted)
                .map(m => {
                  const timestamp = m.timestamp.toLocaleString();
                  const sender = m.senderName || 'Unknown';
                  const content = m.type === 'image' ? '[Image]' : m.content;
                  return `[${timestamp}] ${sender}: ${content}`;
                })
                .join('\n');
              
              // Try to use sharing API if available
              const { Share } = await import('react-native').catch(() => ({ Share: null }));
              if (Share && Share.share) {
                await Share.share({
                  message: `Chat with ${otherUserName || 'User'}\n\n${chatText}`,
                  title: `Chat Export - ${otherUserName || 'User'}`,
                });
              } else {
                // Fallback: show in alert (truncated)
                const preview = chatText.substring(0, 500);
                Alert.alert(
                  'Chat Export',
                  `Chat contains ${messages.length} messages.\n\nPreview (first 500 chars):\n\n${preview}${chatText.length > 500 ? '...' : ''}`,
                  [{ text: 'OK' }]
                );
              }
            } catch (error) {
              console.error('Failed to export chat:', error);
              Alert.alert('Error', 'Failed to export chat. Please try again.');
            }
          }
        }
      ]
    );
  };

  const renderMessage = (message: Message) => {
    const isOwnMessage = message.senderId === effectiveUserId;
    const isSystemMessage = message.type === 'system';
    const attachmentService = advancedFeaturesService.utilities.media.attachments;
    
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
          ) : message.metadata?.location ? (
            <LocationMessageBubble
              location={message.metadata.location}
              isOwnMessage={isOwnMessage}
            />
          ) : message.type === 'file' && message.metadata?.fileUrl ? (
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: isOwnMessage ? 'rgba(255,255,255,0.2)' : (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'),
                padding: 12,
                borderRadius: 12,
                marginBottom: 6,
                minWidth: 200,
              }}
              onPress={async () => {
                try {
                  const canOpen = await Linking.canOpenURL(message.metadata!.fileUrl!);
                  if (canOpen) {
                    await Linking.openURL(message.metadata!.fileUrl!);
                  } else {
                    Alert.alert('Error', 'Unable to open file. Please try downloading it manually.');
                  }
                } catch (error) {
                  console.error('Failed to open file:', error);
                  Alert.alert('Error', 'Unable to open file.');
                }
              }}
            >
              <Ionicons
                name={attachmentService.getFileIcon(message.metadata.mimeType || '')}
                size={24}
                color={isOwnMessage ? '#FFFFFF' : colors.primary}
                style={{ marginRight: 12 }}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.messageText,
                    { color: isOwnMessage ? '#FFFFFF' : (isDark ? '#F9FAFB' : '#111827'), fontWeight: '600' }
                  ]}
                  numberOfLines={2}
                >
                  {message.metadata.fileName || 'Document'}
                </Text>
                {message.metadata.fileSize && (
                  <Text
                    style={[
                      styles.timestamp,
                      { color: isOwnMessage ? '#E5E7EB' : (isDark ? '#9CA3AF' : '#6B7280'), marginTop: 4 }
                    ]}
                  >
                    {attachmentService.formatFileSize(message.metadata.fileSize)}
                  </Text>
                )}
              </View>
              <Ionicons
                name="download-outline"
                size={20}
                color={isOwnMessage ? '#FFFFFF' : colors.primary}
              />
            </TouchableOpacity>
          ) : (
            <Text style={[
              styles.messageText,
              { color: isOwnMessage ? '#FFFFFF' : (isDark ? '#F9FAFB' : '#111827') }
            ]}>
              {message.content}
            </Text>
          )}
          
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <Text style={[
              styles.timestamp,
              { color: isOwnMessage ? '#E5E7EB' : (isDark ? '#9CA3AF' : '#6B7280') }
            ]}>
              {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
            {(message as any).isEdited && (
              <Text style={[
                styles.timestamp,
                { color: isOwnMessage ? '#E5E7EB' : (isDark ? '#9CA3AF' : '#6B7280'), marginLeft: 4, fontStyle: 'italic' }
              ]}>
                (edited)
              </Text>
            )}
          </View>
          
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
      {/* Header - WhatsApp style: clean header with just back button and contact name */}
      <TopBar
        variant="screen"
        title={otherUserName || otherUser?.userName || otherUser?.name || 'Chat'}
        rightIcon="ellipsis-vertical"
        onRightPress={() => setShowOptions(true)}
      />
      
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >

      {/* ✅ NEW: Community Listing Preview (shows above messages) */}
      {chatType === 'community' && communityContext && (
        <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
          <CommunityListingPreview
            listingId={communityContext.listingId}
            listingType={communityContext.listingType}
            listingTitle={communityContext.listingTitle}
            listingPrice={communityContext.listingPrice}
            listingImage={communityContext.listingImage}
          />
        </View>
      )}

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

      {/* ✅ NEW: Quick Reply Templates (shows above input for community chats) */}
      {chatType === 'community' && communityContext && messages.length === 0 && (
        <QuickReplyTemplates
          listingType={communityContext.listingType}
          listingPrice={communityContext.listingPrice}
          onSelectTemplate={(text) => setMessage(text)}
        />
      )}

      {/* Edit Message Input */}
      {editingMessage && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.warning + '20', borderTopWidth: 1, borderTopColor: colors.border }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Ionicons name="create-outline" size={16} color={colors.warning} style={{ marginRight: 8 }} />
            <Text style={{ fontSize: 12, color: colors.warning, fontWeight: '600' }}>Editing message</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput
              style={[
                styles.textInput,
                { backgroundColor: colors.input, color: colors.textPrimary, flex: 1, marginRight: 8 }
              ]}
              placeholder="Edit message..."
              placeholderTextColor={colors.placeholder}
              value={editText}
              onChangeText={setEditText}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={{ padding: 8, marginRight: 8 }}
              onPress={handleCancelEdit}
            >
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={{ padding: 8, backgroundColor: colors.primary, borderRadius: 8 }}
              onPress={handleSaveEdit}
              disabled={!editText.trim()}
            >
              <Ionicons name="checkmark" size={20} color={colors.textInverse} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Input */}
      {!editingMessage && (
        <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <TouchableOpacity
            style={styles.attachButton}
            onPress={() => setShowAttachmentMenu(true)}
            disabled={isUserBlocked() || isOtherUserBlocked()}
          >
            <Ionicons name="add-circle" size={24} color={isUserBlocked() || isOtherUserBlocked() ? colors.textSecondary + '50' : colors.textSecondary} />
          </TouchableOpacity>
          
          <TextInput
            style={[
              styles.textInput,
              { backgroundColor: colors.input, color: colors.textPrimary }
            ]}
            placeholder={isUserBlocked() || isOtherUserBlocked() ? "This conversation is blocked" : "Type a message..."}
            placeholderTextColor={colors.placeholder}
            value={message}
            onChangeText={handleTyping}
            multiline
            maxLength={500}
            editable={!isUserBlocked() && !isOtherUserBlocked()}
          />
          
          <TouchableOpacity
            style={[styles.sendButton, { backgroundColor: message.trim() && !isUserBlocked() && !isOtherUserBlocked() ? colors.primary : colors.surface, borderWidth: message.trim() && !isUserBlocked() && !isOtherUserBlocked() ? 0 : 1, borderColor: colors.border }]}
            onPress={sendMessage}
            disabled={!message.trim() || isSending || isUserBlocked() || isOtherUserBlocked()}
          >
            <Ionicons name="send" size={20} color={message.trim() && !isUserBlocked() && !isOtherUserBlocked() ? colors.textInverse : colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}
      {/* Options Sheet */}
      {showOptions && (
        <Modal
          visible={showOptions}
          transparent
          animationType="slide"
          onRequestClose={() => setShowOptions(false)}
        >
          <Pressable 
            style={{ flex: 1, backgroundColor: isDark ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.4)' }}
            onPress={() => setShowOptions(false)}
          >
            <Pressable 
              style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: insets.bottom || 12, maxHeight: '80%' }}
              onPress={(e) => e.stopPropagation()}
            >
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
                  
                  <TouchableOpacity 
                    style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} 
                    onPress={() => handleQuickAction('ride')}
                    disabled={!otherUserId}
                  >
                    <Ionicons name="car" size={20} color={otherUserId ? colors.textPrimary : colors.textSecondary} style={{ marginRight: 12 }} />
                    <Text style={{ color: otherUserId ? colors.textPrimary : colors.textSecondary }}>Log a rideshare</Text>
                  </TouchableOpacity>
                </View>

                {/* More Options Section */}
                <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
                <Text style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4, fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase' }}>More Options</Text>
                <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
                  <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={handleClearChat}>
                    <Ionicons name="trash-bin" size={20} color="#F59E0B" style={{ marginRight: 12 }} />
                    <Text style={{ color: '#F59E0B' }}>Clear chat history</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} onPress={handleBlockUser}>
                    <Ionicons name={isUserBlocked() ? "checkmark-circle" : "ban"} size={20} color="#EF4444" style={{ marginRight: 12 }} />
                    <Text style={{ color: '#EF4444' }}>{isUserBlocked() ? 'Unblock user' : 'Block user'}</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
              
              <TouchableOpacity style={{ alignItems: 'center', padding: 12, borderTopWidth: 1, borderTopColor: colors.border }} onPress={() => setShowOptions(false)}>
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Close</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </Modal>
      )}

      {/* Attachment Menu - WhatsApp Style */}
      {showAttachmentMenu && (
        <Modal
          visible={showAttachmentMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowAttachmentMenu(false)}
        >
          <Pressable 
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
            onPress={() => setShowAttachmentMenu(false)}
          >
            <Pressable 
              style={{ backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: insets.bottom || 20 }}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 8 }}>
                <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
              </View>
              
              <Text style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                Attach
              </Text>
              
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingBottom: 16 }}>
                {/* Photo & Video Library */}
                <TouchableOpacity
                  style={{ width: '33.33%', alignItems: 'center', paddingVertical: 16 }}
                  onPress={handlePickImage}
                >
                  <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary + '20', justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                    <Ionicons name="images" size={28} color={colors.primary} />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textPrimary, textAlign: 'center', marginTop: 4 }}>Photo & Video</Text>
                </TouchableOpacity>
                
                {/* Camera */}
                <TouchableOpacity
                  style={{ width: '33.33%', alignItems: 'center', paddingVertical: 16 }}
                  onPress={handleTakePhoto}
                >
                  <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#10B981' + '20', justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                    <Ionicons name="camera" size={28} color="#10B981" />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textPrimary, textAlign: 'center', marginTop: 4 }}>Camera</Text>
                </TouchableOpacity>
                
                {/* Document */}
                <TouchableOpacity
                  style={{ width: '33.33%', alignItems: 'center', paddingVertical: 16 }}
                  onPress={handlePickDocument}
                >
                  <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#F59E0B' + '20', justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                    <Ionicons name="document-text" size={28} color="#F59E0B" />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textPrimary, textAlign: 'center', marginTop: 4 }}>Document</Text>
                </TouchableOpacity>
                
                {/* Location */}
                <TouchableOpacity
                  style={{ width: '33.33%', alignItems: 'center', paddingVertical: 16 }}
                  onPress={handleShareLocation}
                >
                  <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#EF4444' + '20', justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                    <Ionicons name="location" size={28} color="#EF4444" />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textPrimary, textAlign: 'center', marginTop: 4 }}>Location</Text>
                </TouchableOpacity>
                
                {/* Contact */}
                <TouchableOpacity
                  style={{ width: '33.33%', alignItems: 'center', paddingVertical: 16 }}
                  onPress={handleShareContact}
                >
                  <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#8B5CF6' + '20', justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                    <Ionicons name="person" size={28} color="#8B5CF6" />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textPrimary, textAlign: 'center', marginTop: 4 }}>Contact</Text>
                </TouchableOpacity>
              </View>
              
              <TouchableOpacity
                style={{ marginHorizontal: 16, marginTop: 8, paddingVertical: 14, alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border }}
                onPress={() => setShowAttachmentMenu(false)}
              >
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textSecondary }}>Cancel</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </Modal>
      )}

      {/* Contact Picker Modal */}
      <ContactPickerModal
        visible={showContactPicker}
        onClose={() => setShowContactPicker(false)}
        onSelect={handleContactSelected}
      />

      {/* Search Modal */}
      {showSearch && (
        <Modal
          visible={showSearch}
          transparent
          animationType="slide"
          onRequestClose={() => setShowSearch(false)}
        >
          <View style={{ flex: 1, backgroundColor: colors.background }}>
            <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <TouchableOpacity onPress={() => setShowSearch(false)}>
                  <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.input, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 }}>
                  <Ionicons name="search" size={20} color={colors.textSecondary} style={{ marginRight: 8 }} />
                  <TextInput
                    style={{ flex: 1, color: colors.textPrimary, fontSize: 16 }}
                    placeholder="Search messages..."
                    placeholderTextColor={colors.textSecondary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoFocus
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>

            <ScrollView style={{ flex: 1 }}>
              {isSearching ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={{ marginTop: 12, color: colors.textSecondary }}>Searching...</Text>
                </View>
              ) : searchResults.length > 0 ? (
                <View style={{ padding: 16 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 12 }}>
                    {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} found
                  </Text>
                  {searchResults.map((msg) => (
                    <TouchableOpacity
                      key={msg.id}
                      style={{ padding: 12, backgroundColor: colors.surface, borderRadius: 12, marginBottom: 8 }}
                      onPress={() => {
                        setShowSearch(false);
                        // Scroll to message (would need message refs for this)
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                          {msg.senderName}
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 15, color: colors.textPrimary }}>{msg.content}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : searchQuery.trim() ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                  <Ionicons name="search" size={48} color={colors.textSecondary} />
                  <Text style={{ marginTop: 12, fontSize: 16, color: colors.textSecondary }}>No messages found</Text>
                </View>
              ) : (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                  <Ionicons name="search" size={48} color={colors.textSecondary} />
                  <Text style={{ marginTop: 12, fontSize: 16, color: colors.textSecondary }}>Start typing to search messages</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </Modal>
      )}

      {/* Media Viewer Modal */}
      {showMediaViewer && mediaMessages.length > 0 && (
        <Modal
          visible={showMediaViewer}
          transparent
          animationType="fade"
          onRequestClose={() => setShowMediaViewer(false)}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)' }}>
            <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                {selectedMediaIndex + 1} of {mediaMessages.length}
              </Text>
              <TouchableOpacity onPress={() => setShowMediaViewer(false)}>
                <Ionicons name="close" size={28} color="white" />
              </TouchableOpacity>
            </View>
            
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <Image
                source={{ uri: mediaMessages[selectedMediaIndex]?.metadata?.imageUrl }}
                style={{ width: '100%', height: '70%', resizeMode: 'contain' }}
              />
            </View>

            {mediaMessages.length > 1 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }}>
                <TouchableOpacity
                  onPress={() => setSelectedMediaIndex(Math.max(0, selectedMediaIndex - 1))}
                  disabled={selectedMediaIndex === 0}
                  style={{ padding: 12, opacity: selectedMediaIndex === 0 ? 0.3 : 1 }}
                >
                  <Ionicons name="chevron-back" size={28} color="white" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setSelectedMediaIndex(Math.min(mediaMessages.length - 1, selectedMediaIndex + 1))}
                  disabled={selectedMediaIndex === mediaMessages.length - 1}
                  style={{ padding: 12, opacity: selectedMediaIndex === mediaMessages.length - 1 ? 0.3 : 1 }}
                >
                  <Ionicons name="chevron-forward" size={28} color="white" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Modal>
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
            {showMessageContext.senderId === currentUser?.id && showMessageContext.type === 'text' && !showMessageContext.isDeleted && (
              <TouchableOpacity 
                style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 }} 
                onPress={() => handleEditMessage(showMessageContext)}
              >
                <Ionicons name="create-outline" size={20} color={colors.textPrimary} style={{ marginRight: 12 }} />
                <Text style={{ color: colors.textPrimary }}>Edit message</Text>
              </TouchableOpacity>
            )}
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
    width: 48,
    height: 48,
    borderRadius: 24,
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
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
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