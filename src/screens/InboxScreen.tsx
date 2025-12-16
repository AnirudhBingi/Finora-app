import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Image, Alert, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import TopBar from '../components/TopBar';
import type { NavigationProp } from '../types/navigation';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { getCurrentUserId } from '../utils/authUtils';
import { getFirestore } from '../lib/firebase';
import { collection, orderBy, query, where, doc, getDocs, writeBatch, updateDoc, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { useFirebaseListener } from '../utils/useFirebaseListener';
import { listenerManager } from '../state/managers/ListenerManager';

const db = getFirestore();
interface InboxRoom {
  id: string;
  name?: string;
  avatar?: string;
  participants: string[];
  lastMessage?: {
    content: string;
    timestamp: Date;
    senderId: string;
  };
  unreadCount: number;
  updatedAt?: Date;
  archivedBy?: string[];
}

export default function InboxScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const { loadFriendsFromFirebase, subscribeToFriendRequests } = useFriendsStore();
  const userId = getCurrentUserId();
  const effectiveUserId = useMemo(() => currentUser?.id || userId, [currentUser?.id, userId]);

  // Load friends and subscribe to updates
  useEffect(() => {
    if (!effectiveUserId) return;
    
    loadFriendsFromFirebase();
    const unsubscribe = subscribeToFriendRequests(effectiveUserId);
    
    return unsubscribe;
  }, [effectiveUserId, loadFriendsFromFirebase, subscribeToFriendRequests]);

  const [isLoading, setIsLoading] = useState(true);
  const [rooms, setRooms] = useState<InboxRoom[]>([]);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const isAuthenticated = !!effectiveUserId;
  const canSubscribe = isAuthenticated && !!effectiveUserId && !permissionError;
  const listenerKey = useMemo(
    () => (effectiveUserId ? `inbox-rooms-${effectiveUserId}` : 'inbox-rooms-guest'),
    [effectiveUserId]
  );
  const hasLoggedPermissionErrorRef = useRef(false);

  const handleListenerError = (err: Error) => {
    setIsLoading(false);
    const firebaseErr = err as FirebaseError;

    if (firebaseErr?.code === 'permission-denied') {
      if (!hasLoggedPermissionErrorRef.current) {
        console.warn(`[Inbox] Firebase permissions issue for key ${listenerKey}:`, firebaseErr.message);
        hasLoggedPermissionErrorRef.current = true;
      }

      setPermissionError(
        'We were unable to load your conversations because this account does not have permission. Please sign in again or try refreshing.'
      );

      listenerManager.forceDeactivate(listenerKey);
      return;
    }

    console.error('❌ Inbox listener error:', err);
  };

  // ✅ PHASE 2: Migrated to useFirebaseListener with ListenerManager
  useFirebaseListener(
    () => {
      const roomsRef = collection(db, 'chatRooms');
      return query(
        roomsRef,
        where('participants', 'array-contains', effectiveUserId),
        orderBy('updatedAt', 'desc')
      );
    },
    (snap) => {
      const list: InboxRoom[] = snap.docs.map((doc) => {
        const data: any = doc.data();
        return {
          id: doc.id,
          name: data.name,
          avatar: data.avatar,
          participants: data.participants || [],
          unreadCount: data.unreadCount || 0,
          lastMessage: data.lastMessage
            ? {
                content: data.lastMessage.content,
                timestamp: data.lastMessage.timestamp?.toDate?.() || new Date(),
                senderId: data.lastMessage.senderId,
              }
            : undefined,
          updatedAt: data.updatedAt?.toDate?.() || undefined,
          archivedBy: data.archivedBy || [],
        };
      }).filter(room => !(room.archivedBy || []).includes(effectiveUserId));

      setRooms(list);
      setIsLoading(false);
    },
    {
      key: listenerKey,
      debounce: true,
      debounceDelay: 500,
      priority: 'important',
      enabled: canSubscribe,
      onError: handleListenerError,
    }
  );

  const handleOpenChat = (room: InboxRoom) => {
    // Determine the other participant
    const myId = currentUser?.id || userId;
    const otherUserId = room.participants.find((p) => p !== myId);

    if (!otherUserId) {
      Alert.alert(
        'Conversation unavailable',
        'This conversation does not have another participant yet.',
      );
      return;
    }

    navigation.navigate('Chat', {
      chatId: room.id,
      otherUserId,
      chatType: 'direct',
    });
  };

  const handleDeleteChat = async (room: InboxRoom) => {
    Alert.alert(
      'Delete Conversation',
      'Are you sure you want to delete this conversation? All messages will be permanently deleted. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const myId = currentUser?.id || userId;
              
              // Delete all messages in this chat
              const messagesRef = collection(db, 'chatMessages');
              const messagesQuery = query(messagesRef, where('chatId', '==', room.id));
              const messagesSnapshot = await getDocs(messagesQuery);
              
              const batch = writeBatch(db);
              messagesSnapshot.forEach((messageDoc) => {
                batch.delete(messageDoc.ref);
              });
              
              // Delete the chat room
              const roomRef = doc(db, 'chatRooms', room.id);
              batch.delete(roomRef);
              
              await batch.commit();
              console.log('✅ Chat deleted successfully');
            } catch (error) {
              console.error('❌ Failed to delete chat:', error);
              Alert.alert('Error', 'Failed to delete conversation. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleArchiveChat = async (room: InboxRoom) => {
    try {
      const roomRef = doc(db, 'chatRooms', room.id);
      const myId = effectiveUserId;

      await updateDoc(roomRef, {
        archivedBy: arrayUnion(myId),
        updatedAt: serverTimestamp()
      });
      
      Alert.alert('Archived', 'Conversation archived. You can find it later in Archived messages.');
      console.log('✅ Chat archived');
    } catch (error) {
      console.error('❌ Failed to archive chat:', error);
      Alert.alert('Error', 'Failed to archive conversation.');
    }
  };

  const handleChatOptions = (room: InboxRoom) => {
    const title = room.name || 'Conversation options';
    Alert.alert(
      title,
      'Choose an action for this conversation.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Archive', onPress: () => handleArchiveChat(room) },
        { text: 'Delete', style: 'destructive', onPress: () => handleDeleteChat(room) },
      ],
      { cancelable: true }
    );
  };

  if (!isAuthenticated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar variant="screen" title="Messages" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Ionicons name="chatbubbles-outline" size={40} color={colors.textSecondary} />
          <Text style={{ marginTop: 12, fontSize: 16, color: colors.textPrimary }}>Sign in to view messages</Text>
        </View>
      </View>
    );
  }

  if (permissionError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar variant="screen" title="Messages" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Ionicons name="lock-closed-outline" size={42} color={colors.textSecondary} />
          <Text style={{ marginTop: 16, fontSize: 16, color: colors.textPrimary, textAlign: 'center' }}>
            {permissionError}
          </Text>
          <Text style={{ marginTop: 8, fontSize: 13, color: colors.textSecondary, textAlign: 'center' }}>
            If the issue persists, please ensure you are signed in with the correct account.
          </Text>
          <TouchableOpacity
            onPress={() => {
              setPermissionError(null);
              setIsLoading(true);
              hasLoggedPermissionErrorRef.current = false;
              loadFriendsFromFirebase();
            }}
            style={{
              marginTop: 20,
              paddingVertical: 12,
              paddingHorizontal: 24,
              backgroundColor: colors.primary,
              borderRadius: 24,
            }}
          >
            <Text style={{ color: colors.textInverse, fontWeight: '600' }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar variant="screen" title="Messages" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: 8, color: colors.textSecondary }}>Loading conversations...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar variant="screen" title="Messages" />
      <FlatList
        data={rooms}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: Math.max(16, insets.bottom), paddingTop: 8 }}
        ListEmptyComponent={
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <Ionicons name="chatbubbles-outline" size={40} color={colors.textSecondary} />
            <Text style={{ marginTop: 12, fontSize: 16, color: colors.textPrimary }}>No conversations yet</Text>
            <Text style={{ marginTop: 6, fontSize: 12, color: colors.textSecondary }}>Start a chat from a post or a profile</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => handleOpenChat(item)}
            onLongPress={() => handleChatOptions(item)}
            delayLongPress={300}
            style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface }}
          >
            <Image
              source={{ uri: item.avatar || 'https://via.placeholder.com/48' }}
              style={{ width: 48, height: 48, borderRadius: 24, marginRight: 12 }}
            />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: colors.textPrimary }} numberOfLines={1}>
                  {item.name || 'Direct Message'}
                </Text>
                {item.updatedAt && (
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginLeft: 8 }}>
                    {new Date(item.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                )}
                <Pressable
                  onPress={() => handleChatOptions(item)}
                  accessibilityRole="button"
                  accessibilityLabel="Chat options"
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  style={{ marginLeft: 8 }}
                >
                  <Ionicons name="ellipsis-horizontal" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
              <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 2 }} numberOfLines={1}>
                {item.lastMessage?.content || 'No messages yet'}
              </Text>
            </View>
            {item.unreadCount > 0 && (
              <View style={{ marginLeft: 8, minWidth: 20, paddingHorizontal: 6, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: colors.textInverse, fontSize: 12, fontWeight: '700' }}>{item.unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}





