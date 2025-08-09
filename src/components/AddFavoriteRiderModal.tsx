import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, Alert, FlatList, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../state/useUserStore';
import { User } from '../types';
import { cn } from '../utils/cn';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';

interface AddFavoriteRiderModalProps {
  visible: boolean;
  onClose: () => void;
  onAddFavorite: (user: User) => void;
  isDark: boolean;
}

export default function AddFavoriteRiderModal({ 
  visible, 
  onClose, 
  onAddFavorite, 
  isDark 
}: AddFavoriteRiderModalProps) {
  const { 
    friends, 
    searchUsers, 
    sendFriendRequest, 
    getFriendshipStatus 
  } = useUserStore();
  
  const [selectedTab, setSelectedTab] = useState<'friends' | 'search' | 'invite'>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedTab === 'search' && searchQuery.length >= 2) {
      performSearch();
    } else {
      setSearchResults([]);
    }
  }, [searchQuery, selectedTab]);

  const performSearch = async () => {
    setLoading(true);
    try {
      const results = await searchUsers(searchQuery);
      setSearchResults(results);
    } catch (error) {
      Alert.alert('Error', 'Failed to search users');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFromFriends = (friend: User) => {
    onAddFavorite(friend);
    Alert.alert('Success!', `${friend.name} added to favorite riders`);
    onClose();
  };

  const handleSendRequest = async (userId: string) => {
    try {
      await sendFriendRequest(userId, "Hi! I'd like to add you as a friend for ride sharing on BillChop.");
      Alert.alert('Success!', 'Friend request sent! They can be added as a favorite rider once they accept.');
    } catch (error) {
      Alert.alert('Error', 'Failed to send friend request');
    }
  };

  const renderFriendItem = ({ item }: { item: User }) => (
    <Animated.View 
      entering={FadeInUp}
      className={cn(
        "p-4 mx-4 mb-3 rounded-xl flex-row items-center justify-between",
        isDark ? "bg-gray-800" : "bg-white"
      )}
    >
      <View className="flex-row items-center flex-1">
        <View className="w-12 h-12 bg-blue-500 rounded-full items-center justify-center mr-3">
          <Text className="text-white font-bold text-lg">
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <Text className={cn("font-semibold text-base", isDark ? "text-white" : "text-gray-900")}>
            {item.name}
          </Text>
          <Text className={cn("text-sm", isDark ? "text-gray-400" : "text-gray-600")}>
            {item.email}
          </Text>
        </View>
      </View>
      
      <Pressable
        onPress={() => handleAddFromFriends(item)}
        className="bg-green-500 px-4 py-2 rounded-lg flex-row items-center"
      >
        <Ionicons name="car" size={16} color="white" style={{ marginRight: 4 }} />
        <Text className="text-white font-semibold text-sm">Add Rider</Text>
      </Pressable>
    </Animated.View>
  );

  const renderSearchItem = ({ item }: { item: User }) => {
    const friendshipStatus = getFriendshipStatus(item.id);
    
    let buttonText = 'Send Request';
    let buttonColor = '#3B82F6';
    let buttonIcon: keyof typeof Ionicons.glyphMap = 'person-add';
    let onPress = () => handleSendRequest(item.id);

    if (friendshipStatus.status === 'friends') {
      buttonText = 'Add Rider';
      buttonColor = '#10B981';
      buttonIcon = 'car';
      onPress = () => handleAddFromFriends(item);
    } else if (friendshipStatus.status === 'pending_sent') {
      buttonText = 'Pending';
      buttonColor = '#F59E0B';
      buttonIcon = 'time';
      onPress = () => {};
    }

    return (
      <View className={cn(
        "p-4 mx-4 mb-3 rounded-xl flex-row items-center justify-between",
        isDark ? "bg-gray-800" : "bg-white"
      )}>
        <View className="flex-row items-center flex-1">
          <View className="w-12 h-12 bg-purple-500 rounded-full items-center justify-center mr-3">
            <Text className="text-white font-bold text-lg">
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <Text className={cn("font-semibold text-base", isDark ? "text-white" : "text-gray-900")}>
              {item.name}
            </Text>
            <Text className={cn("text-sm", isDark ? "text-gray-400" : "text-gray-600")}>
              {item.email}
            </Text>
          </View>
        </View>
        
        <Pressable
          onPress={onPress}
          style={{
            backgroundColor: buttonColor,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 8,
            flexDirection: 'row',
            alignItems: 'center'
          }}
        >
          <Ionicons name={buttonIcon} size={16} color="white" style={{ marginRight: 4 }} />
          <Text className="text-white font-semibold text-sm">{buttonText}</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View className={cn("flex-1", isDark ? "bg-gray-900" : "bg-gray-50")}>
        {/* Header */}
        <View className={cn(
          "flex-row items-center justify-between px-6 py-4 border-b",
          isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
        )}>
          <Pressable onPress={onClose} className="p-2 rounded-lg">
            <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
          </Pressable>
          
          <Text className={cn("text-xl font-bold", isDark ? "text-white" : "text-gray-900")}>
            🚗 Add Favorite Rider
          </Text>
          
          <View className="w-10" />
        </View>

        {/* Tab Selector */}
        <View className="flex-row bg-gray-200/30 rounded-xl p-1 mx-4 my-4">
          {(['friends', 'search', 'invite'] as const).map(tab => (
            <Pressable
              key={tab}
              className={cn(
                "flex-1 py-2 rounded-lg items-center",
                selectedTab === tab && "bg-blue-500"
              )}
              onPress={() => setSelectedTab(tab)}
            >
              <Text className={cn(
                "font-medium text-xs",
                selectedTab === tab ? "text-white" : isDark ? "text-white" : "text-gray-900"
              )}>
                {tab === 'friends' ? '👥 My Friends' : 
                 tab === 'search' ? '🔍 Search Users' : 
                 '📤 Invite New'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Content */}
        {selectedTab === 'friends' && (
          <View className="flex-1">
            {friends.length > 0 ? (
              <FlatList
                data={friends}
                renderItem={renderFriendItem}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                  <Text className={cn("text-sm px-4 mb-4", isDark ? "text-gray-400" : "text-gray-600")}>
                    Select a friend to add as your favorite rider for quick ride logging
                  </Text>
                }
              />
            ) : (
              <View className="items-center py-12">
                <Ionicons name="people-outline" size={64} color="#9CA3AF" />
                <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
                  No friends yet
                </Text>
                <Text className={cn("text-center mt-2 text-sm px-8", isDark ? "text-gray-400" : "text-gray-600")}>
                  Add friends first to make them favorite riders
                </Text>
                <Pressable
                  onPress={() => setSelectedTab('search')}
                  className="mt-4 bg-blue-500 px-6 py-3 rounded-xl"
                >
                  <Text className="text-white font-semibold">Find Friends</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {selectedTab === 'search' && (
          <View className="flex-1">
            {/* Search Input */}
            <View className="px-4 mb-4">
              <View className={cn(
                "flex-row items-center border rounded-xl px-4 py-3",
                isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
              )}>
                <Ionicons name="search" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} style={{ marginRight: 12 }} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search by name or email..."
                  placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                  className={cn("flex-1 text-base", isDark ? "text-white" : "text-gray-900")}
                />
                {loading && (
                  <Ionicons name="refresh" size={20} color="#3B82F6" />
                )}
              </View>
            </View>

            {/* Search Results */}
            <FlatList
              data={searchResults}
              renderItem={renderSearchItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View className="items-center py-12">
                  <Ionicons name="search-outline" size={64} color="#9CA3AF" />
                  <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
                    {searchQuery.length < 2 ? 'Start typing to search' : 'No users found'}
                  </Text>
                  <Text className={cn("text-center mt-2 text-sm px-8", isDark ? "text-gray-400" : "text-gray-600")}>
                    {searchQuery.length < 2 ? 'Enter at least 2 characters to search for users' : 'Try a different search term'}
                  </Text>
                </View>
              }
            />
          </View>
        )}

        {selectedTab === 'invite' && (
          <ScrollView className="flex-1 px-4">
            <Animated.View entering={FadeInDown} className={cn(
              "rounded-xl p-6 mb-4",
              isDark ? "bg-gray-800" : "bg-white"
            )}>
              <Text className={cn("text-lg font-semibold mb-4", isDark ? "text-white" : "text-gray-900")}>
                📧 Invite by Email
              </Text>
              <Text className={cn("text-sm mb-4", isDark ? "text-gray-400" : "text-gray-600")}>
                Send an invitation to join BillChop for ride sharing
              </Text>
              
              <Pressable
                onPress={() => Alert.alert('Coming Soon', 'Email invitations will be available in the next update!')}
                className="bg-blue-500 p-4 rounded-xl items-center"
              >
                <Text className="text-white font-semibold">Send Email Invite</Text>
              </Pressable>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(100)} className={cn(
              "rounded-xl p-6 mb-4",
              isDark ? "bg-gray-800" : "bg-white"
            )}>
              <Text className={cn("text-lg font-semibold mb-4", isDark ? "text-white" : "text-gray-900")}>
                📱 Share QR Code
              </Text>
              <Text className={cn("text-sm mb-4", isDark ? "text-gray-400" : "text-gray-600")}>
                Generate a QR code for easy friend addition
              </Text>
              
              <Pressable
                onPress={() => Alert.alert('Coming Soon', 'QR code sharing will be available in the next update!')}
                className="bg-purple-500 p-4 rounded-xl items-center"
              >
                <Text className="text-white font-semibold">Generate QR Code</Text>
              </Pressable>
            </Animated.View>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}