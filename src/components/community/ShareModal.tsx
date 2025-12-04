/**
 * @fileoverview Share Modal Component
 * 
 * Provides two sharing options:
 * 1. In-App Sharing: Share content with friends via messaging
 * 2. External Sharing: Share to social media, WhatsApp, etc.
 * 
 * @module ShareModal
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  Image,
  Alert,
  Share as RNShare,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import UserAvatar from '../UserAvatar';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useNotificationService } from '../../hooks/useNotificationService';
import { useProfileStore } from '../../state/stores/useProfileStore';
import { useFriendsStore } from '../../state/stores/useFriendsStore';
import { useSharedExpenseStore } from '../../state/stores/useSharedExpenseStore';
import { getCurrentUserId } from '../../utils/authUtils';
import { CommunityPost, MarketplaceItem, RoomListing, RoommateSearch, CommunityEvent, User } from '../../types';
import { getFirestore } from '../../lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';

// ✅ UPDATED: ShareableContent now includes RoommateSearch
type ShareableContent = CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent;

const db = getFirestore();
interface ShareModalProps {
  visible: boolean;
  item: ShareableContent | null;
  itemType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  onClose: () => void;
}

const ShareModal = React.memo(function ShareModal({ visible, item, itemType, onClose }: ShareModalProps) {
  const { colors, isDark } = useTheme();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { expenses } = useSharedExpenseStore();
  const notificationService = useNotificationService();
  
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  const userId = getCurrentUserId();
  
  const [shareMode, setShareMode] = useState<'inapp' | 'external'>('inapp');
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [inboxContacts, setInboxContacts] = useState<Array<{ id: string; name: string; avatar?: string; lastMessage?: Date }>>([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);

  // Calculate interaction scores for friends
  const friendsWithScores = useMemo(() => {
    if (!userId || !friends.length) return [];
    
    // Calculate interaction score for each friend
    return friends.map(friend => {
      let score = 0;
      let messageCount = 0;
      
      // Count shared expenses
      const sharedExpenses = expenses.filter(exp => 
        exp.splitBetween?.includes(friend.id) || exp.paidBy === friend.id
      );
      score += sharedExpenses.length * 2;
      
      // Count recent expenses (last 30 days)
      const recentExpenses = sharedExpenses.filter(exp => {
        const expDate = exp.date instanceof Date ? exp.date : new Date(exp.date);
        const daysAgo = (Date.now() - expDate.getTime()) / (1000 * 60 * 60 * 24);
        return daysAgo <= 30;
      });
      score += recentExpenses.length * 3;
      
      // Count messages with this friend (from inbox contacts)
      const inboxContact = inboxContacts.find(c => c.id === friend.id);
      if (inboxContact) {
        messageCount = 1; // Indicates they have a conversation
        score += 5; // Boost score for having conversations
      }
      
      return {
        ...friend,
        interactionScore: score,
        sharedExpensesCount: sharedExpenses.length,
        hasMessages: messageCount > 0,
      };
    });
  }, [friends, expenses, userId, inboxContacts]);

  // Load inbox contacts (users you've messaged)
  useEffect(() => {
    if (visible && userId) {
      const loadInboxContacts = async () => {
        setIsLoadingContacts(true);
        try {
          const roomsRef = collection(db, 'chatRooms');
          const q = query(
            roomsRef,
            where('participants', 'array-contains', userId),
            orderBy('updatedAt', 'desc'),
            limit(50)
          );
          
          const snapshot = await getDocs(q);
          const contacts: Array<{ id: string; name: string; avatar?: string; lastMessage?: Date }> = [];
          const contactIds = new Set<string>();
          
          snapshot.forEach(doc => {
            const data = doc.data();
            const participants = data.participants || [];
            const otherUserId = participants.find((p: string) => p !== userId);
            
            if (otherUserId && !contactIds.has(otherUserId)) {
              contactIds.add(otherUserId);
              const friend = friends.find(f => f.id === otherUserId);
              contacts.push({
                id: otherUserId,
                name: friend?.name || data.name || 'User',
                avatar: friend?.profilePicture || data.avatar,
                lastMessage: data.updatedAt?.toDate?.() || data.lastMessage?.timestamp?.toDate?.(),
              });
            }
          });
          
          setInboxContacts(contacts);
        } catch (error) {
          console.error('Failed to load inbox contacts:', error);
        } finally {
          setIsLoadingContacts(false);
        }
      };
      
      loadInboxContacts();
    }
  }, [visible, userId, friends]);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (visible) {
      setSelectedFriends([]);
      setMessage('');
      setSearchQuery('');
      setShareMode('inapp');
    }
  }, [visible]);

  if (!item) return null;

  // Sort friends by interaction score (most interacted first)
  const sortedFriends = useMemo(() => {
    return [...friendsWithScores].sort((a, b) => {
      // First sort by interaction score
      if (b.interactionScore !== a.interactionScore) {
        return b.interactionScore - a.interactionScore;
      }
      // Then by name
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [friendsWithScores]);

  // Combine most interacted friends and inbox contacts, removing duplicates
  const allContacts = useMemo(() => {
    const contactMap = new Map<string, { id: string; name: string; avatar?: string; isInbox?: boolean; interactionScore?: number }>();
    
    // Add most interacted friends first
    sortedFriends.forEach(friend => {
      if (friend.interactionScore > 0) {
        contactMap.set(friend.id, {
          id: friend.id,
          name: friend.name || 'User',
          avatar: friend.profilePicture,
          interactionScore: friend.interactionScore,
        });
      }
    });
    
    // Add inbox contacts (not already in friends list)
    inboxContacts.forEach(contact => {
      if (!contactMap.has(contact.id)) {
        contactMap.set(contact.id, {
          ...contact,
          isInbox: true,
        });
      }
    });
    
    // Add remaining friends (no interaction score)
    sortedFriends.forEach(friend => {
      if (!contactMap.has(friend.id)) {
        contactMap.set(friend.id, {
          id: friend.id,
          name: friend.name || 'User',
          avatar: friend.profilePicture,
        });
      }
    });
    
    return Array.from(contactMap.values());
  }, [sortedFriends, inboxContacts]);

  // Filter contacts based on search
  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return allContacts;
    
    const query = searchQuery.toLowerCase();
    return allContacts.filter(contact => {
      const name = contact.name?.toLowerCase() || '';
      return name.includes(query);
    });
  }, [allContacts, searchQuery]);

  // Get content title and description (with safety checks)
  const contentTitle = item.title || ('content' in item ? (item as any).content : 'Untitled') || 'Untitled';
  const contentDescription = ('description' in item ? item.description : ('content' in item ? (item as any).content : '')) || '';
  const contentImage = ('images' in item && item.images?.[0] ? item.images[0] : 
                        ('photos' in item && (item as any).photos?.[0] ? (item as any).photos[0] : undefined));

  // Handle in-app sharing
  const handleInAppShare = async () => {
    if (selectedFriends.length === 0) {
      Alert.alert('No Recipients', 'Please select at least one friend to share with');
      return;
    }

    setIsSharing(true);
    
    try {
      if (!notificationService) {
        Alert.alert('Please wait', 'Messaging service is initializing. Try again in a moment.');
        setIsSharing(false);
        return;
      }
      
      // Create content preview data
      const contentPreview = {
        contentId: item.id,
        contentType: itemType,
        title: contentTitle,
        description: contentDescription,
        image: contentImage,
        price: 'price' in item ? item.price : ('rent' in item ? item.rent : undefined),
      };
      
      // ✅ SECURITY: Validate user is authenticated before sharing
      if (!userId) {
        Alert.alert('Authentication Required', 'Please log in to share content');
        setIsSharing(false);
        return;
      }
      
      // Send message to each selected friend
      for (const friendId of selectedFriends) {
        // Create chat if doesn't exist and send message
        const chatId = [userId, friendId].sort().join('_'); // ✅ SECURITY: Use authenticated userId
        
        // Create shared content message
        const messageData = {
          chatId,
          senderId: userId, // ✅ SECURITY: Use authenticated userId
          recipientId: friendId,
          type: 'content_share',
          content: message || `Check out this ${itemType}!`,
          sharedContent: contentPreview,
          createdAt: new Date(),
          isRead: false,
        };
        
        // Store message (simplified - in real app use ChatService)
        console.log(`📨 Sending in-app share to friend:`, friendId);
        
        // Send notification
        await notificationService.sendMessageNotification(
          currentUser?.name || 'Someone',
          contentTitle,
          chatId,
          friendId
        );
      }
      
      // Success feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      const friendNames = selectedFriends.map(id => {
        const friend = friends.find(f => f.id === id);
        return friend?.name || 'Unknown';
      }).join(', ');
      
      Alert.alert(
        '✅ Shared!',
        `Shared with ${selectedFriends.length} friend${selectedFriends.length > 1 ? 's' : ''}: ${friendNames}`,
        [{ text: 'OK', onPress: onClose }]
      );
      
    } catch (error) {
      console.error('❌ In-app share error:', error);
      Alert.alert('Error', 'Failed to share. Please try again.');
    } finally {
      setIsSharing(false);
    }
  };

  // Handle external sharing
  const handleExternalShare = async () => {
    try {
      const shareContent = {
        title: `Check out: ${contentTitle}`,
        message: `${contentTitle}\n\n${contentDescription}\n\nView on Finora: https://app.finora.com/${itemType}/${item.id}`,
        url: `https://app.finora.com/${itemType}/${item.id}`,
      };
      
      await RNShare.share(shareContent);
      
      // Don't close modal automatically - user might want to share again
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      if ((error as any).code !== 'ERR_CANCELLED') {
        console.error('External share error:', error);
        Alert.alert('Error', 'Failed to share externally');
      }
    }
  };

  // Toggle friend selection
  const toggleFriend = (friendId: string) => {
    setSelectedFriends(prev =>
      prev.includes(friendId)
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      {/* ✅ FIXED: Tappable backdrop to dismiss modal */}
      <Pressable 
        style={[styles.overlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0.5)' }]}
        onPress={onClose}
      >
        {/* ✅ FIXED: Prevent tap propagation to backdrop */}
        <Pressable 
          style={[styles.modalContainer, { backgroundColor: colors.surface }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              Share
            </Text>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Content Preview */}
          <View style={[styles.contentPreview, { backgroundColor: colors.background, borderColor: colors.border }]}>
            {contentImage && (
              <Image
                source={{ uri: contentImage }}
                style={styles.previewImage}
              />
            )}
            <View style={styles.previewText}>
              <Text style={[styles.previewTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                {contentTitle}
              </Text>
              {contentDescription && (
                <Text style={[styles.previewDescription, { color: colors.textSecondary }]} numberOfLines={1}>
                  {contentDescription}
                </Text>
              )}
            </View>
          </View>

          {/* Mode Toggle */}
          <View style={[styles.modeToggle, { backgroundColor: colors.background }]}>
            <Pressable
              style={[
                styles.modeButton,
                shareMode === 'inapp' && styles.modeButtonActive,
                shareMode === 'inapp' && { backgroundColor: colors.primary }
              ]}
              onPress={() => setShareMode('inapp')}
            >
              <Ionicons 
                name="chatbubbles" 
                size={20} 
                color={shareMode === 'inapp' ? 'white' : colors.textSecondary} 
              />
              <Text style={[
                styles.modeButtonText,
                { color: shareMode === 'inapp' ? 'white' : colors.textSecondary }
              ]}>
                Share in App
              </Text>
            </Pressable>
            
            <Pressable
              style={[
                styles.modeButton,
                shareMode === 'external' && styles.modeButtonActive,
                shareMode === 'external' && { backgroundColor: colors.primary }
              ]}
              onPress={() => setShareMode('external')}
            >
              <Ionicons 
                name="share-social" 
                size={20} 
                color={shareMode === 'external' ? 'white' : colors.textSecondary} 
              />
              <Text style={[
                styles.modeButtonText,
                { color: shareMode === 'external' ? 'white' : colors.textSecondary }
              ]}>
                Share Externally
              </Text>
            </Pressable>
          </View>

          {/* Content Based on Mode */}
          {shareMode === 'inapp' ? (
            <View style={styles.inAppContent}>
              {/* Friend Search */}
              <View style={[styles.searchContainer, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <Ionicons name="search" size={20} color={colors.textTertiary} />
                <TextInput
                  style={[styles.searchInput, { color: colors.textPrimary }]}
                  placeholder="Search contacts..."
                  placeholderTextColor={colors.textTertiary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              {/* Contacts List - Most Interacted First, Then Inbox, Then Others */}
              <ScrollView style={styles.friendsList} showsVerticalScrollIndicator={false}>
                {isLoadingContacts ? (
                  <View style={styles.emptyState}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={[styles.emptyText, { color: colors.textSecondary, marginTop: 12 }]}>
                      Loading contacts...
                    </Text>
                  </View>
                ) : filteredContacts.length > 0 ? (
                  <>
                    {/* Most Interacted Section */}
                    {filteredContacts.filter(c => c.interactionScore && c.interactionScore > 0).length > 0 && (
                      <>
                        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
                          Most Interacted
                        </Text>
                        {filteredContacts
                          .filter(c => c.interactionScore && c.interactionScore > 0)
                          .map((contact) => (
                            <Pressable
                              key={`interacted-${contact.id}`}
                              style={[styles.friendItem, { borderBottomColor: colors.border }]}
                              onPress={() => toggleFriend(contact.id)}
                            >
                              <UserAvatar
                                user={{
                                  id: contact.id,
                                  name: contact.name,
                                  profilePicture: contact.avatar,
                                } as any}
                                size={56}
                              />
                              <View style={styles.friendInfo}>
                                <Text style={[styles.friendName, { color: colors.textPrimary }]}>
                                  {contact.name || 'Unknown User'}
                                </Text>
                                <Text style={[styles.friendEmail, { color: colors.textTertiary }]}>
                                  {(() => {
                                    const friend = friendsWithScores.find(f => f.id === contact.id);
                                    const count = friend?.sharedExpensesCount || 0;
                                    return count > 0 ? `${count} shared expense${count > 1 ? 's' : ''}` : 'Friend';
                                  })()}
                                </Text>
                              </View>
                              <View style={[
                                styles.checkbox,
                                { borderColor: selectedFriends.includes(contact.id) ? colors.primary : colors.border },
                                selectedFriends.includes(contact.id) && { backgroundColor: colors.primary }
                              ]}>
                                {selectedFriends.includes(contact.id) && (
                                  <Ionicons name="checkmark" size={16} color="white" />
                                )}
                              </View>
                            </Pressable>
                          ))}
                      </>
                    )}
                    
                    {/* Inbox Contacts Section */}
                    {filteredContacts.filter(c => c.isInbox && !c.interactionScore).length > 0 && (
                      <>
                        {filteredContacts.filter(c => c.interactionScore && c.interactionScore > 0).length > 0 && (
                          <View style={[styles.sectionDivider, { backgroundColor: colors.border, marginVertical: 12 }]} />
                        )}
                        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
                          Recent Conversations
                        </Text>
                        {filteredContacts
                          .filter(c => c.isInbox && !c.interactionScore)
                          .map((contact) => (
                            <Pressable
                              key={`inbox-${contact.id}`}
                              style={[styles.friendItem, { borderBottomColor: colors.border }]}
                              onPress={() => toggleFriend(contact.id)}
                            >
                              <UserAvatar
                                user={{
                                  id: contact.id,
                                  name: contact.name,
                                  profilePicture: contact.avatar,
                                } as any}
                                size={56}
                              />
                              <View style={styles.friendInfo}>
                                <Text style={[styles.friendName, { color: colors.textPrimary }]}>
                                  {contact.name || 'Unknown User'}
                                </Text>
                                <Text style={[styles.friendEmail, { color: colors.textTertiary }]}>
                                  {(contact as any).lastMessage ? `Last message ${(contact as any).lastMessage.toLocaleDateString()}` : 'No messages yet'}
                                </Text>
                              </View>
                              <View style={[
                                styles.checkbox,
                                { borderColor: selectedFriends.includes(contact.id) ? colors.primary : colors.border },
                                selectedFriends.includes(contact.id) && { backgroundColor: colors.primary }
                              ]}>
                                {selectedFriends.includes(contact.id) && (
                                  <Ionicons name="checkmark" size={16} color="white" />
                                )}
                              </View>
                            </Pressable>
                          ))}
                      </>
                    )}
                    
                    {/* All Friends Section */}
                    {filteredContacts.filter(c => !c.isInbox && !c.interactionScore).length > 0 && (
                      <>
                        {(filteredContacts.filter(c => c.interactionScore && c.interactionScore > 0).length > 0 || 
                          filteredContacts.filter(c => c.isInbox && !c.interactionScore).length > 0) && (
                          <View style={[styles.sectionDivider, { backgroundColor: colors.border, marginVertical: 12 }]} />
                        )}
                        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
                          All Friends
                        </Text>
                        {filteredContacts
                          .filter(c => !c.isInbox && !c.interactionScore)
                          .map((contact) => {
                            const friend = friends.find(f => f.id === contact.id);
                            return (
                              <Pressable
                                key={`friend-${contact.id}`}
                                style={[styles.friendItem, { borderBottomColor: colors.border }]}
                                onPress={() => toggleFriend(contact.id)}
                              >
                                <UserAvatar
                                  user={{
                                    id: contact.id,
                                    name: contact.name,
                                    email: friend?.email,
                                    profilePicture: contact.avatar || friend?.profilePicture,
                                  } as any}
                                  size={56}
                                />
                                <View style={styles.friendInfo}>
                                  <Text style={[styles.friendName, { color: colors.textPrimary }]}>
                                    {contact.name || 'Unknown User'}
                                  </Text>
                                  <Text style={[styles.friendEmail, { color: colors.textTertiary }]}>
                                    {friend?.email || 'No email'}
                                  </Text>
                                </View>
                                <View style={[
                                  styles.checkbox,
                                  { borderColor: selectedFriends.includes(contact.id) ? colors.primary : colors.border },
                                  selectedFriends.includes(contact.id) && { backgroundColor: colors.primary }
                                ]}>
                                  {selectedFriends.includes(contact.id) && (
                                    <Ionicons name="checkmark" size={16} color="white" />
                                  )}
                                </View>
                              </Pressable>
                            );
                          })}
                      </>
                    )}
                  </>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="people-outline" size={48} color={colors.textTertiary} />
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      {searchQuery ? 'No contacts found' : 'No contacts yet'}
                    </Text>
                    <Text style={[styles.emptySubtext, { color: colors.textTertiary }]}>
                      {searchQuery ? 'Try a different search' : 'Add friends to share content'}
                    </Text>
                  </View>
                )}
              </ScrollView>

              {/* Message Input */}
              <View style={styles.messageSection}>
                <Text style={[styles.messageLabel, { color: colors.textSecondary }]}>
                  Add a message (optional)
                </Text>
                <TextInput
                  style={[styles.messageInput, { 
                    backgroundColor: colors.background, 
                    borderColor: colors.border,
                    color: colors.textPrimary 
                  }]}
                  placeholder={`Say something about this ${itemType}...`}
                  placeholderTextColor={colors.textTertiary}
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  maxLength={200}
                  numberOfLines={3}
                />
                <Text style={[styles.charCount, { color: colors.textTertiary }]}>
                  {message.length}/200
                </Text>
              </View>

              {/* Share Button */}
              <LinearGradient
                colors={
                  selectedFriends.length > 0 && !isSharing
                    ? ['#60A5FA', '#3B82F6']
                    : [colors.border, colors.border]
                }
                style={styles.shareButtonGradient}
              >
                <Pressable
                  style={styles.shareButton}
                  onPress={handleInAppShare}
                  disabled={selectedFriends.length === 0 || isSharing}
                >
                  {isSharing ? (
                    <>
                      <ActivityIndicator size="small" color="white" />
                      <Text style={styles.shareButtonText}>Sharing...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="paper-plane" size={20} color="white" />
                      <Text style={styles.shareButtonText}>
                        {selectedFriends.length > 0 
                          ? `Share with ${selectedFriends.length} friend${selectedFriends.length > 1 ? 's' : ''}`
                          : 'Select friends to share'
                        }
                      </Text>
                    </>
                  )}
                </Pressable>
              </LinearGradient>
            </View>
          ) : (
            <View style={styles.externalContent}>
              <Ionicons name="share-social-outline" size={80} color={colors.textTertiary} />
              <Text style={[styles.externalTitle, { color: colors.textPrimary }]}>
                Share to Social Media
              </Text>
              <Text style={[styles.externalDescription, { color: colors.textSecondary }]}>
                Share this {itemType} via Facebook, Instagram, WhatsApp, or copy the link
              </Text>
              
              <LinearGradient
                colors={['#60A5FA', '#3B82F6']}
                style={styles.externalButtonGradient}
              >
                <Pressable
                  style={styles.externalButton}
                  onPress={handleExternalShare}
                >
                  <Ionicons name="share-outline" size={24} color="white" />
                  <Text style={styles.externalButtonText}>Share</Text>
                </Pressable>
              </LinearGradient>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
});

export default ShareModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  contentPreview: {
    flexDirection: 'row',
    margin: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  previewText: {
    flex: 1,
    justifyContent: 'center',
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  previewDescription: {
    fontSize: 13,
  },
  modeToggle: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 4,
    gap: 8,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 8,
  },
  modeButtonActive: {
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  modeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  inAppContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  friendsList: {
    maxHeight: 240,
    marginBottom: 16,
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  friendAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  friendEmail: {
    fontSize: 13,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageSection: {
    marginBottom: 16,
  },
  messageLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  messageInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
  },
  shareButtonGradient: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  shareButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  externalContent: {
    alignItems: 'center',
    padding: 40,
    gap: 16,
  },
  externalTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  externalDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  externalButtonGradient: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  externalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 10,
  },
  externalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    letterSpacing: 0.5,
  },
  sectionDivider: {
    height: 1,
    marginHorizontal: 16,
  },
});

