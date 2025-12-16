/**
 * ChoreVerificationScreen
 * 
 * Screen for verifying completed chores that require approval.
 * Shows pending verifications and allows approve/reject actions.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  TextInput,
  Image,
  RefreshControl,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useChoreStore } from '../state/useChoreStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useNotificationStore } from '../state/useNotificationStore';
import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import { RootStackParamList } from '../types';
import { Chore } from '../types/chore';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format } from 'date-fns';
import { getCurrentUserId } from '../utils/authUtils';
import AppIcon from '../components/AppIcon';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ChoreVerificationScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { groups } = useGroupStore();
  const { chores, updateChore } = useChoreStore();
  const userId = getCurrentUserId();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedChore, setSelectedChore] = useState<Chore | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);

  // Get pending verifications
  const pendingVerifications = useMemo(() => {
    if (!userId) return [];
    
    // Get chores that need verification from current user's groups
    const userGroups = groups.filter(g => g.members.includes(userId));
    const groupIds = userGroups.map(g => g.id);
    
    return chores.filter(chore => 
      chore.verificationStatus === 'pending' &&
      chore.status === 'completed' &&
      (groupIds.includes(chore.groupId) || chore.createdBy === userId) &&
      chore.completedBy !== userId // Don't show own completions for verification
    );
  }, [chores, groups, userId]);

  const getUserName = (userId?: string): string => {
    if (!userId) return 'Unknown';
    if (currentUser?.id === userId) return 'You';
    const friend = friends.find(f => f.id === userId);
    return friend?.name || 'Unknown';
  };

  const getGroupName = (groupId?: string): string => {
    if (!groupId) return 'Individual';
    const group = groups.find(g => g.id === groupId);
    return group?.name || 'Unknown Group';
  };

  const handleApprove = async (chore: Chore) => {
    if (!userId) return;
    
    setProcessing(chore.id);
    try {
      // Update chore to approved status
      await updateChore(chore.id, {
        verificationStatus: 'approved',
        verificationComments: undefined,
      });

      // ✅ VERIFICATION: Award points now that verification is approved
      // Update leaderboard to include the points
      const { updateLeaderboard } = useChoreStore.getState();
      updateLeaderboard();

      // Send notification to the person who completed it
      try {
        const { addNotification } = useNotificationStore.getState();
        if (chore.completedBy) {
          addNotification({
            userId: chore.completedBy,
            type: 'chore',
            category: 'verification_approved',
            title: 'Chore Verified',
            message: `"${chore.title}" has been verified`,
            body: `You earned ${chore.points} points!`,
            priority: 'medium',
            actionable: false,
          });
        }
      } catch (error) {
        console.error('Failed to send approval notification:', error);
        // Don't block approval if notification fails
      }
      
      Alert.alert('Approved', `"${chore.title}" has been approved. Points have been awarded.`);
      setProcessing(null);
    } catch (error) {
      console.error('Failed to approve chore:', error);
      Alert.alert('Error', 'Failed to approve chore. Please try again.');
      setProcessing(null);
    }
  };

  const handleReject = async (chore: Chore, reason: string) => {
    if (!userId || !reason.trim()) {
      Alert.alert('Required', 'Please provide a reason for rejection.');
      return;
    }
    
    setProcessing(chore.id);
    try {
      // Update chore to rejected status
      await updateChore(chore.id, {
        verificationStatus: 'rejected',
        verificationComments: reason,
        status: 'pending', // Reset status so it can be completed again
        completedAt: undefined,
        completedBy: undefined,
      });

      Alert.alert('Rejected', `"${chore.title}" has been rejected.`);
      setRejectReason('');
      setShowRejectModal(false);
      setSelectedChore(null);
      setProcessing(null);
    } catch (error) {
      console.error('Failed to reject chore:', error);
      Alert.alert('Error', 'Failed to reject chore. Please try again.');
      setProcessing(null);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    // Refresh chores from store (they should auto-update from Firestore)
    setTimeout(() => setRefreshing(false), 1000);
  };

  const renderChoreCard = (chore: Chore) => {
    const completedBy = getUserName(chore.completedBy);
    const groupName = getGroupName(chore.groupId);
    const completedDate = chore.completedAt ? format(new Date(chore.completedAt), 'MMM dd, yyyy') : 'Unknown';
    const isProcessing = processing === chore.id;

    return (
      <Animated.View key={chore.id} entering={FadeInUp.duration(200)}>
        <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
          {/* Header */}
          <View style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <AppIcon name={'checkmark-circle' as any} size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 }}>
                  {chore.title}
                </Text>
                <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                  {groupName} • {chore.points} pts
                </Text>
              </View>
            </View>
          </View>

          {/* Details */}
          <View style={{ marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <View style={{ flexDirection: 'row', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary, flex: 1 }}>
                Completed by:
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {completedBy}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary, flex: 1 }}>
                Completed on:
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                {completedDate}
              </Text>
            </View>
            {chore.description && (
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8 }}>
                {chore.description}
              </Text>
            )}
          </View>

          {/* Completion Photo */}
          {chore.photo && (
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                Completion Photo:
              </Text>
              <Image
                source={{ uri: chore.photo }}
                style={{
                  width: '100%',
                  height: 200,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceVariant,
                }}
                resizeMode="cover"
              />
            </View>
          )}

          {/* Actions */}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <BoldActionButton
              title="Approve"
              icon="checkmark-circle"
              variant="primary"
              size="medium"
              fullWidth={false}
              onPress={() => handleApprove(chore)}
              disabled={isProcessing}
              style={{ flex: 1 }}
            />
            <BoldActionButton
              title="Reject"
              icon="close-circle"
              variant="secondary"
              size="medium"
              fullWidth={false}
              onPress={() => {
                setSelectedChore(chore);
                setShowRejectModal(true);
              }}
              disabled={isProcessing}
              style={{ flex: 1 }}
            />
          </View>

          {isProcessing && (
            <View style={{ marginTop: 12, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          )}
        </BoldCard>
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <TopBar
        title="Verify Chores"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightIcon={pendingVerifications.length > 0 ? undefined : undefined}
      />

      {pendingVerifications.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
          <Ionicons name="checkmark-circle-outline" size={64} color={colors.textTertiary} />
          <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textSecondary, marginTop: 16, textAlign: 'center' }}>
            No Pending Verifications
          </Text>
          <Text style={{ fontSize: 14, color: colors.textTertiary, marginTop: 8, textAlign: 'center' }}>
            All completed chores have been verified.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textSecondary }}>
              {pendingVerifications.length} {pendingVerifications.length === 1 ? 'chore' : 'chores'} pending verification
            </Text>
          </View>

          {pendingVerifications.map(renderChoreCard)}
        </ScrollView>
      )}

      {/* Reject Reason Modal */}
      <Modal
        visible={showRejectModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowRejectModal(false);
          setSelectedChore(null);
          setRejectReason('');
        }}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            paddingBottom: Math.max(24, insets.bottom + 24),
          }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 }}>
              Reject Verification
            </Text>
            <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 16 }}>
              Please provide a reason for rejecting "{selectedChore?.title}":
            </Text>

            <TextInput
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="Enter rejection reason..."
              placeholderTextColor={colors.textTertiary}
              multiline
              numberOfLines={4}
              style={{
                backgroundColor: colors.surfaceVariant,
                borderRadius: 12,
                padding: 16,
                color: colors.textPrimary,
                fontSize: 16,
                minHeight: 100,
                marginBottom: 16,
                textAlignVertical: 'top',
              }}
            />

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={() => {
                  setShowRejectModal(false);
                  setSelectedChore(null);
                  setRejectReason('');
                }}
                style={{
                  flex: 1,
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  padding: 16,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={() => selectedChore && handleReject(selectedChore, rejectReason)}
                disabled={!rejectReason.trim() || processing === selectedChore?.id}
                style={{
                  flex: 1,
                  backgroundColor: colors.error,
                  borderRadius: 12,
                  padding: 16,
                  alignItems: 'center',
                  opacity: !rejectReason.trim() || processing === selectedChore?.id ? 0.5 : 1,
                }}
              >
                {processing === selectedChore?.id ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={{ fontSize: 16, fontWeight: '600', color: 'white' }}>
                    Reject
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

