import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Pressable } from 'react-native';
import OptimizedFlatList from '../components/OptimizedFlatList';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { FriendRequest, User, Group } from '../types';
// Optimized import to avoid Metro resolver warnings
import { format } from 'date-fns/format';
import { formatSafe } from '../utils/dateSafe';
import { useTheme } from '../context/ThemeContext';
import { BoldCard, BoldActionButton, BoldMetricCard } from '../components/UIComponents';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';

type FriendRequestsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProps = NativeStackScreenProps<RootStackParamList, 'FriendRequests'>;

type NavigationProps = {
  navigate: (screen: string, params?: any) => void;
  goBack: () => void;
};

export default function FriendRequestsScreen() {
  const navigation = useNavigation<NavigationProps>();
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  
  // Use dedicated friends store for better syncing
  const {
    friendRequests,
    acceptFriendRequest,
    declineFriendRequest,
    cancelFriendRequest,
    subscribeToFriendRequests
  } = useFriendsStore();

  // Subscribe to real-time friend request updates
  useEffect(() => {
    if (!currentUser?.id) return;
    
    const unsubscribe = subscribeToFriendRequests(currentUser.id);
    return unsubscribe;
  }, [currentUser?.id, subscribeToFriendRequests]);
  
  // Ensure subscription is active when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      if (currentUser?.id) {
        // Re-subscribe when screen is focused to ensure data is fresh
        // The subscribeToFriendRequests function will reuse existing listener if active
        const unsubscribe = subscribeToFriendRequests(currentUser.id);
        return unsubscribe;
      }
    }, [currentUser?.id, subscribeToFriendRequests])
  );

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
    <View
      key={item.id}
      style={{
        backgroundColor: colors.surface,
        borderRadius: 8,
        marginBottom: 8,
        padding: 8,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      {/* Compact User Info Row */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        <Pressable
          onPress={() => navigation.navigate('MySpace', { userId: item.fromUserId })}
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: colors.success,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 8
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>
            {item.fromUserName.charAt(0).toUpperCase()}
          </Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: colors.textPrimary,
            marginBottom: 2
          }}>
            {item.fromUserName}
          </Text>
          <Text style={{
            fontSize: 11,
            color: colors.textTertiary
          }}>
            {formatSafe(item.createdAt, 'MMM d')}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <TouchableOpacity
            onPress={() => handleAcceptRequest(item.id)}
            style={{
              backgroundColor: colors.success,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 6,
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Ionicons name="checkmark" size={12} color="white" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDeclineRequest(item.id)}
            style={{
              backgroundColor: colors.error,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 6,
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Ionicons name="close" size={12} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Compact Message */}
      <Text style={{
        fontSize: 12,
        color: colors.textSecondary,
        lineHeight: 16,
        paddingLeft: 40
      }}>
        {item.message || "Hi! I'd like to add you as a friend on BillChop."}
      </Text>
    </View>
  );

  const renderSentRequest = ({ item }: { item: FriendRequest }) => (
    <View
      key={item.id}
      style={{
        backgroundColor: colors.surface,
        borderRadius: 8,
        marginBottom: 8,
        padding: 8,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      {/* Compact User Info Row */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        <Pressable
          onPress={() => navigation.navigate('MySpace', { userId: item.toUserId })}
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: colors.warning,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 8
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>
            {item.toUserName.charAt(0).toUpperCase()}
          </Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: colors.textPrimary,
            marginBottom: 2
          }}>
            {item.toUserName}
          </Text>
          <Text style={{
            fontSize: 11,
            color: colors.textTertiary
          }}>
            Sent {formatSafe(item.createdAt, 'MMM d')}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => handleCancelRequest(item.id)}
          style={{
            backgroundColor: colors.error,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 6,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Ionicons name="close" size={12} color="white" />
        </TouchableOpacity>
      </View>

      {/* Compact Message */}
      <Text style={{
        fontSize: 12,
        color: colors.textSecondary,
        lineHeight: 16,
        paddingLeft: 40
      }}>
        {item.message || "Hi! I'd like to add you as a friend on BillChop."}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="Friend Requests"
      />

      {/* Ultra Compact Summary - Much Smaller */}
      {(pendingReceived.length > 0 || pendingSent.length > 0) && (
        <View style={{ 
          paddingHorizontal: 16, 
          paddingTop: 8, 
          paddingBottom: 8,
          backgroundColor: colors.surface,
          marginHorizontal: 16,
          marginTop: 8,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: colors.border
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: colors.textPrimary
              }}>
                Quick Summary
              </Text>
              <View style={{
                backgroundColor: '#FF6B6B',
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 8,
                marginLeft: 8
              }}>
                <Text style={{ color: 'white', fontSize: 8, fontWeight: 'bold' }}>NEW</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {pendingReceived.length > 0 && (
                <View style={{ 
                  flexDirection: 'row', 
                  alignItems: 'center', 
                  backgroundColor: colors.accent,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                }}>
                  <Ionicons name="mail" size={12} color="white" style={{ marginRight: 4 }} />
                  <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>
                    {pendingReceived.length} Received
                  </Text>
                </View>
              )}
              
              {pendingSent.length > 0 && (
                <View style={{ 
                  flexDirection: 'row', 
                  alignItems: 'center', 
                  backgroundColor: colors.warning,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                }}>
                  <Ionicons name="time" size={12} color="white" style={{ marginRight: 4 }} />
                  <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>
                    {pendingSent.length} Sent
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Content */}
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Received Requests */}
        {pendingReceived.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 8
            }}>
              Received ({pendingReceived.length})
            </Text>
            <OptimizedFlatList
              data={pendingReceived}
              renderItem={renderReceivedRequest}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {/* Sent Requests */}
        {pendingSent.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 8
            }}>
              Sent ({pendingSent.length})
            </Text>
            <OptimizedFlatList
              data={pendingSent}
              renderItem={renderSentRequest}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {/* Empty State */}
        {pendingReceived.length === 0 && pendingSent.length === 0 && (
          <View style={{ 
            alignItems: 'center', 
            justifyContent: 'center',
            paddingVertical: 60
          }}>
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: colors.surfaceVariant,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16
            }}>
              <Ionicons name="mail-open" size={40} color={colors.textTertiary} />
            </View>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 8,
              textAlign: 'center'
            }}>
              No pending friend requests
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              textAlign: 'center',
              lineHeight: 20
            }}>
              When you send or receive friend requests, they'll appear here
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}