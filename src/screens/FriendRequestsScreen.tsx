import React from 'react';
import { View, Text, ScrollView, Pressable, Alert, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore } from '../state/useUserStore';
import { FriendRequest } from '../types';
import { cn } from '../utils/cn';
import { format } from 'date-fns';

export default function FriendRequestsScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { 
    settings, 
    friendRequests, 
    currentUser,
    acceptFriendRequest, 
    declineFriendRequest,
    cancelFriendRequest 
  } = useUserStore();
  const isDark = settings.theme === 'dark';

  const pendingReceived = friendRequests.filter(r => 
    r.toUserId === currentUser?.id && r.status === 'pending'
  );
  
  const pendingSent = friendRequests.filter(r => 
    r.fromUserId === currentUser?.id && r.status === 'pending'
  );

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await acceptFriendRequest(requestId);
      Alert.alert('Success!', 'Friend request accepted');
    } catch (error) {
      Alert.alert('Error', 'Failed to accept friend request');
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    Alert.alert(
      'Decline Request',
      'Are you sure you want to decline this friend request?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Decline', 
          style: 'destructive',
          onPress: async () => {
            try {
              await declineFriendRequest(requestId);
            } catch (error) {
              Alert.alert('Error', 'Failed to decline friend request');
            }
          }
        }
      ]
    );
  };

  const handleCancelRequest = async (requestId: string) => {
    Alert.alert(
      'Cancel Request',
      'Are you sure you want to cancel this friend request?',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Cancel Request', 
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelFriendRequest(requestId);
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel friend request');
            }
          }
        }
      ]
    );
  };

  const renderReceivedRequest = ({ item }: { item: FriendRequest }) => (
    <View className={cn(
      "p-4 mx-4 mb-3 rounded-xl",
      isDark ? "bg-gray-800" : "bg-white"
    )}>
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center flex-1">
          <View className="w-12 h-12 bg-green-500 rounded-full items-center justify-center mr-3">
            <Text className="text-white font-bold text-lg">
              {item.fromUserName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <Text className={cn("font-semibold text-base", isDark ? "text-white" : "text-gray-900")}>
              {item.fromUserName}
            </Text>
            <Text className={cn("text-sm", isDark ? "text-gray-400" : "text-gray-600")}>
              {item.fromUserEmail}
            </Text>
            <Text className={cn("text-xs mt-1", isDark ? "text-gray-500" : "text-gray-500")}>
              {format(new Date(item.createdAt), 'MMM dd, yyyy')}
            </Text>
          </View>
        </View>
      </View>

      {item.message && (
        <View className={cn(
          "p-3 rounded-lg mb-3",
          isDark ? "bg-gray-700" : "bg-gray-50"
        )}>
          <Text className={cn("text-sm italic", isDark ? "text-gray-300" : "text-gray-700")}>
            "{item.message}"
          </Text>
        </View>
      )}

      <View className="flex-row gap-2">
        <Pressable
          onPress={() => handleAcceptRequest(item.id)}
          className="flex-1 bg-green-500 p-3 rounded-lg flex-row items-center justify-center"
        >
          <Ionicons name="checkmark" size={16} color="white" style={{ marginRight: 4 }} />
          <Text className="text-white font-semibold">Accept</Text>
        </Pressable>
        
        <Pressable
          onPress={() => handleDeclineRequest(item.id)}
          className="flex-1 bg-red-500 p-3 rounded-lg flex-row items-center justify-center"
        >
          <Ionicons name="close" size={16} color="white" style={{ marginRight: 4 }} />
          <Text className="text-white font-semibold">Decline</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderSentRequest = ({ item }: { item: FriendRequest }) => (
    <View className={cn(
      "p-4 mx-4 mb-3 rounded-xl",
      isDark ? "bg-gray-800" : "bg-white"
    )}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <View className="w-12 h-12 bg-orange-500 rounded-full items-center justify-center mr-3">
            <Text className="text-white font-bold text-lg">
              {item.toUserName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <Text className={cn("font-semibold text-base", isDark ? "text-white" : "text-gray-900")}>
              {item.toUserName}
            </Text>
            <Text className={cn("text-sm", isDark ? "text-gray-400" : "text-gray-600")}>
              {item.toUserEmail}
            </Text>
            <Text className={cn("text-xs mt-1", isDark ? "text-gray-500" : "text-gray-500")}>
              Sent {format(new Date(item.createdAt), 'MMM dd, yyyy')}
            </Text>
          </View>
        </View>
        
        <Pressable
          onPress={() => handleCancelRequest(item.id)}
          className="bg-gray-500 px-4 py-2 rounded-lg"
        >
          <Text className="text-white font-semibold text-sm">Cancel</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View className={cn("flex-1", isDark ? "bg-gray-900" : "bg-gray-50")} style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className={cn(
        "flex-row items-center justify-between px-6 py-4 border-b",
        isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
      )}>
        <Pressable onPress={() => navigation.goBack()} className="p-2 rounded-lg">
          <Ionicons name="arrow-back" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
        </Pressable>
        
        <Text className={cn("text-xl font-bold", isDark ? "text-white" : "text-gray-900")}>
          Friend Requests
        </Text>
        
        <View className="w-10" />
      </View>

      <ScrollView className="flex-1">
        {/* Received Requests */}
        {pendingReceived.length > 0 && (
          <View className="mb-6">
            <Text className={cn("text-lg font-semibold px-4 py-4", isDark ? "text-white" : "text-gray-900")}>
              📥 Received ({pendingReceived.length})
            </Text>
            <FlatList
              data={pendingReceived}
              renderItem={renderReceivedRequest}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
            />
          </View>
        )}

        {/* Sent Requests */}
        {pendingSent.length > 0 && (
          <View className="mb-6">
            <Text className={cn("text-lg font-semibold px-4 py-4", isDark ? "text-white" : "text-gray-900")}>
              📤 Sent ({pendingSent.length})
            </Text>
            <FlatList
              data={pendingSent}
              renderItem={renderSentRequest}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
            />
          </View>
        )}

        {/* Empty State */}
        {pendingReceived.length === 0 && pendingSent.length === 0 && (
          <View className="items-center py-12">
            <Ionicons name="people-outline" size={64} color="#9CA3AF" />
            <Text className={cn("text-center mt-4 font-medium", isDark ? "text-white" : "text-gray-900")}>
              No pending friend requests
            </Text>
            <Text className={cn("text-center mt-2 text-sm px-8", isDark ? "text-gray-400" : "text-gray-600")}>
              When someone sends you a friend request, it will appear here
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}