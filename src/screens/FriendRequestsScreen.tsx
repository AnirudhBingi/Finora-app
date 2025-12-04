import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { FriendRequest, User, Group } from '../types';
// Optimized import to avoid Metro resolver warnings
import { format } from 'date-fns/format';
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
  const { 
    friendRequests, 
    currentUser,
    acceptFriendRequest, 
    declineFriendRequest,
    cancelFriendRequest 
  } = useUserStore();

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
    <BoldCard
      key={item.id}
      color={colors.surface}
      style={{ marginBottom: 16 }}
    >
      <View style={{ padding: 16 }}>
        {/* User Info Row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.success,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 18 }}>
              {item.fromUserName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 4
            }}>
              {item.fromUserName}
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              marginBottom: 2
            }}>
              {item.fromUserEmail}
            </Text>
            <Text style={{
              fontSize: 12,
              color: colors.textTertiary
            }}>
              {format(new Date(item.createdAt), 'MMM d, yyyy')}
            </Text>
          </View>
        </View>

        {/* Message */}
        <View style={{
          backgroundColor: colors.surfaceVariant,
          padding: 12,
          borderRadius: 8,
          marginBottom: 16
        }}>
          <Text style={{
            fontSize: 14,
            color: colors.textSecondary,
            lineHeight: 20
          }}>
            {item.message || "Hi! I'd like to add you as a friend on BillChop."}
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title="Accept"
              icon="checkmark"
              color={colors.success}
              size="small"
              fullWidth
              onPress={() => handleAcceptRequest(item.id)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <BoldActionButton
              title="Decline"
              icon="close"
              color={colors.error}
              size="small"
              fullWidth
              onPress={() => handleDeclineRequest(item.id)}
            />
          </View>
        </View>
      </View>
    </BoldCard>
  );

  const renderSentRequest = ({ item }: { item: FriendRequest }) => (
    <BoldCard
      key={item.id}
      color={colors.surface}
      style={{ marginBottom: 16 }}
    >
      <View style={{ padding: 16 }}>
        {/* User Info Row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.warning,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 18 }}>
              {item.toUserName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 4
            }}>
              {item.toUserName}
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              marginBottom: 2
            }}>
              {item.toUserEmail}
            </Text>
            <Text style={{
              fontSize: 12,
              color: colors.textTertiary
            }}>
              Sent {format(new Date(item.createdAt), 'MMM d, yyyy')}
            </Text>
          </View>
        </View>

        {/* Message */}
        <View style={{
          backgroundColor: colors.surfaceVariant,
          padding: 12,
          borderRadius: 8,
          marginBottom: 16
        }}>
          <Text style={{
            fontSize: 14,
            color: colors.textSecondary,
            lineHeight: 20
          }}>
            {item.message || "Hi! I'd like to add you as a friend on BillChop."}
          </Text>
        </View>

        {/* Action Button */}
        <BoldActionButton
          title="Cancel Request"
          icon="close-circle"
          color={colors.error}
          size="small"
          onPress={() => handleCancelRequest(item.id)}
        />
      </View>
    </BoldCard>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="Friend Requests"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />

      {/* Summary Metrics */}
      <View style={{ paddingHorizontal: 16, paddingTop: 16, flexDirection: 'row', gap: 16 }}>
        {pendingReceived.length > 0 && (
          <BoldMetricCard
            title="Received"
            value={pendingReceived.length.toString()}
            subtitle="Pending requests"
            color={colors.accent}
            icon="mail"
          />
        )}
        {pendingSent.length > 0 && (
          <BoldMetricCard
            title="Sent"
            value={pendingSent.length.toString()}
            subtitle="Waiting for response"
            color={colors.warning}
            icon="time"
          />
        )}
      </View>

      {/* Content */}
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Received Requests */}
        {pendingReceived.length > 0 && (
          <View style={{ marginBottom: 24 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16
            }}>
              Received ({pendingReceived.length})
            </Text>
            <FlatList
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
          <View style={{ marginBottom: 24 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16
            }}>
              Sent ({pendingSent.length})
            </Text>
            <FlatList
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