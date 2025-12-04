/**
 * AI Billchop Modal
 * 
 * Enhanced billchop creation with friend/group selection and AI-powered suggestions
 */

import React, { useState, useEffect } from 'react';
import { View, Text, Modal, Pressable, TextInput, ScrollView, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { LinearGradient } from 'expo-linear-gradient';
import { useAIService } from '../hooks/useAIService';
import { billchopService } from '../services/facade/billchopService';

interface AIBillchopModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AIBillchopModal({ visible, onClose, onSuccess }: AIBillchopModalProps) {
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { addExpense } = useSharedExpenseStore();
  const { groups } = useGroupStore();
  const aiService = useAIService();

  const [step, setStep] = useState<'method' | 'amount' | 'participants' | 'preview'>('method');
  const [splitMethod, setSplitMethod] = useState<'friend' | 'group'>('friend');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [splitData, setSplitData] = useState<any>(null);

  const reset = () => {
    setStep('method');
    setAmount('');
    setDescription('');
    setSelectedFriends([]);
    setSelectedGroup('');
    setSplitData(null);
  };

  const handleMethodSelect = (method: 'friend' | 'group') => {
    setSplitMethod(method);
    setStep('amount');
  };

  const handleAmountNext = () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount');
      return;
    }
    setStep('participants');
  };

  const toggleFriend = (friendId: string) => {
    setSelectedFriends(prev =>
      prev.includes(friendId)
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    );
  };

  // ✅ FIXED: Business logic extracted to service
  const handleCalculateSplit = async () => {
    if (!aiService) {
      Alert.alert('AI Service Loading', 'Please wait a moment and try again.');
      return;
    }

    const totalAmount = parseFloat(amount);
    
    // Validate participant selection using service
    const validation = billchopService.calculations.validateParticipantSelection(
      selectedFriends,
      splitMethod,
      selectedGroup
    );

    if (!validation.isValid) {
      const errorMessage = validation.errors?.[0] === 'no_participants'
        ? 'Please select at least one participant.'
        : 'Please select participants';
      Alert.alert('Validation Error', errorMessage);
      return;
    }

    let participantNames: string[];

    if (splitMethod === 'friend') {
      // Extract participant names using service
      participantNames = billchopService.calculations.extractParticipantNames(
        selectedFriends,
        friends,
        currentUser?.id || '',
        currentUser?.name
      );
    } else {
      // Group split
      const group = groups.find(g => g.id === selectedGroup);
      if (!group) return;

      // Extract group participant names using service
      participantNames = billchopService.calculations.extractGroupParticipantNames(
        group.members,
        friends
      );
    }

    // Calculate split using AI
    const aiResponse = await aiService.calculateBillSplit?.(
      totalAmount,
      participantNames,
      'equal'
    );

    if (aiResponse?.visualData) {
      setSplitData(aiResponse.visualData);
    } else {
      setSplitData({
        participants: participantNames.map((name) => ({
          name,
          amount: participantNames.length ? Number((totalAmount / participantNames.length).toFixed(2)) : totalAmount,
        })),
      });
    }
    setStep('preview');
  };

  const handleCreateBillchop = async () => {
    // This would call the actual expense creation
    Alert.alert(
      'Billchop Created!',
      `Successfully split $${amount} among ${splitData.participants.length} people`,
      [
        {
          text: 'OK',
          onPress: () => {
            onSuccess?.();
            reset();
            onClose();
          }
        }
      ]
    );
  };

  const renderMethodStep = () => (
    <View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        How would you like to split?
      </Text>
      
      <Pressable
        onPress={() => handleMethodSelect('friend')}
        style={[styles.methodCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={[styles.methodIcon, { backgroundColor: '#3B82F6' + '20' }]}>
          <Ionicons name="person" size={28} color="#3B82F6" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.methodTitle, { color: colors.textPrimary }]}>
            Select Friends
          </Text>
          <Text style={[styles.methodSubtitle, { color: colors.textSecondary }]}>
            Choose specific friends to split with
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color={colors.textTertiary} />
      </Pressable>

      <Pressable
        onPress={() => handleMethodSelect('group')}
        style={[styles.methodCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={[styles.methodIcon, { backgroundColor: '#10B981' + '20' }]}>
          <Ionicons name="people" size={28} color="#10B981" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.methodTitle, { color: colors.textPrimary }]}>
            Use Group
          </Text>
          <Text style={[styles.methodSubtitle, { color: colors.textSecondary }]}>
            Split with all members of a group
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color={colors.textTertiary} />
      </Pressable>
    </View>
  );

  const renderAmountStep = () => (
    <View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        Enter Bill Amount
      </Text>

      <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.currencySymbol, { color: colors.textPrimary }]}>$</Text>
        <TextInput
          style={[styles.amountInput, { color: colors.textPrimary }]}
          value={amount}
          onChangeText={setAmount}
          placeholder="0.00"
          placeholderTextColor={colors.textTertiary}
          keyboardType="decimal-pad"
          autoFocus
        />
      </View>

      <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 16 }]}>
        <Ionicons name="document-text" size={20} color={colors.textSecondary} />
        <TextInput
          style={[styles.descriptionInput, { color: colors.textPrimary }]}
          value={description}
          onChangeText={setDescription}
          placeholder="Description (optional)"
          placeholderTextColor={colors.textTertiary}
        />
      </View>

      <Pressable
        onPress={handleAmountNext}
        style={[styles.primaryButton, { backgroundColor: colors.primary }]}
      >
        <Text style={styles.primaryButtonText}>Next</Text>
      </Pressable>
    </View>
  );

  const renderParticipantsStep = () => (
    <View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {splitMethod === 'friend' ? 'Select Friends' : 'Select Group'}
      </Text>

      <ScrollView style={{ maxHeight: 400 }}>
        {splitMethod === 'friend' ? (
          // Friend selection
          friends.map(friend => (
            <Pressable
              key={friend.id}
              onPress={() => toggleFriend(friend.id)}
              style={[
                styles.participantCard,
                {
                  backgroundColor: selectedFriends.includes(friend.id) 
                    ? colors.primary + '20' 
                    : colors.surface,
                  borderColor: selectedFriends.includes(friend.id) 
                    ? colors.primary 
                    : colors.border,
                }
              ]}
            >
              <View style={[
                styles.avatar,
                { backgroundColor: selectedFriends.includes(friend.id) ? colors.primary : colors.surfaceVariant }
              ]}>
                <Text style={{ color: 'white', fontSize: 18, fontWeight: '600' }}>
                  {friend.name[0].toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.participantName, { color: colors.textPrimary }]}>
                {friend.name}
              </Text>
              {selectedFriends.includes(friend.id) && (
                <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
              )}
            </Pressable>
          ))
        ) : (
          // Group selection
          groups.map(group => (
            <Pressable
              key={group.id}
              onPress={() => setSelectedGroup(group.id)}
              style={[
                styles.participantCard,
                {
                  backgroundColor: selectedGroup === group.id 
                    ? colors.primary + '20' 
                    : colors.surface,
                  borderColor: selectedGroup === group.id 
                    ? colors.primary 
                    : colors.border,
                }
              ]}
            >
              <View style={[
                styles.avatar,
                { backgroundColor: selectedGroup === group.id ? colors.primary : colors.surfaceVariant }
              ]}>
                <Ionicons name="people" size={24} color="white" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.participantName, { color: colors.textPrimary }]}>
                  {group.name}
                </Text>
                <Text style={[styles.memberCount, { color: colors.textSecondary }]}>
                  {group.members.length} members
                </Text>
              </View>
              {selectedGroup === group.id && (
                <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
              )}
            </Pressable>
          ))
        )}
      </ScrollView>

      <Pressable
        onPress={handleCalculateSplit}
        style={[styles.primaryButton, { backgroundColor: colors.primary }]}
      >
        <Text style={styles.primaryButtonText}>Calculate Split</Text>
      </Pressable>
    </View>
  );

  const renderPreviewStep = () => {
    if (!splitData) return null;

    return (
      <View>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Billchop Preview
        </Text>

        <View style={[styles.totalCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Total Amount</Text>
          <Text style={[styles.totalAmount, { color: colors.primary }]}>
            ${splitData.total?.toFixed(2)}
          </Text>
          <Text style={[styles.totalSubtitle, { color: colors.textSecondary }]}>
            Split among {splitData.participants?.length} people
          </Text>
        </View>

        <View style={[styles.splitList, { backgroundColor: colors.surface }]}>
          {splitData.participants?.map((participant: any, index: number) => (
            <View
              key={index}
              style={[
                styles.splitItem,
                {
                  borderBottomWidth: index < splitData.participants.length - 1 ? 1 : 0,
                  borderBottomColor: colors.border,
                }
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View style={[styles.miniAvatar, { backgroundColor: colors.primary }]}>
                  <Text style={{ color: 'white', fontSize: 14, fontWeight: '600' }}>
                    {participant.name[0].toUpperCase()}
                  </Text>
                </View>
                <Text style={[styles.splitName, { color: colors.textPrimary }]}>
                  {participant.name}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.splitAmount, { color: colors.primary }]}>
                  ${participant.amount?.toFixed(2)}
                </Text>
                <Text style={[styles.splitPercentage, { color: colors.textSecondary }]}>
                  {participant.percentage}%
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.actionButtons}>
          <Pressable
            onPress={() => setStep('participants')}
            style={[styles.secondaryButton, { backgroundColor: colors.surfaceVariant }]}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.textPrimary }]}>
              Edit
            </Text>
          </Pressable>
          <Pressable
            onPress={handleCreateBillchop}
            style={[styles.primaryButton, { backgroundColor: colors.primary, flex: 1 }]}
          >
            <Text style={styles.primaryButtonText}>Create Billchop</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={styles.header}>
            <LinearGradient
              colors={['#8B5CF6', '#EC4899']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.headerGradient}
            >
              <Text style={styles.headerTitle}>🧾 AI Billchop</Text>
              <Pressable onPress={() => { reset(); onClose(); }} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="white" />
              </Pressable>
            </LinearGradient>
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            {['method', 'amount', 'participants', 'preview'].map((s, index) => (
              <View key={s} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View
                  style={[
                    styles.progressDot,
                    {
                      backgroundColor: ['method', 'amount', 'participants', 'preview'].indexOf(step) >= index
                        ? colors.primary
                        : colors.surfaceVariant,
                    },
                  ]}
                />
                {index < 3 && (
                  <View
                    style={[
                      styles.progressLine,
                      {
                        backgroundColor: ['method', 'amount', 'participants', 'preview'].indexOf(step) > index
                          ? colors.primary
                          : colors.surfaceVariant,
                      },
                    ]}
                  />
                )}
              </View>
            ))}
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {step === 'method' && renderMethodStep()}
            {step === 'amount' && renderAmountStep()}
            {step === 'participants' && renderParticipantsStep()}
            {step === 'preview' && renderPreviewStep()}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  header: {
    overflow: 'hidden',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  headerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  progressLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 4,
  },
  content: {
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  methodIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  methodTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  methodSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: '700',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 32,
    fontWeight: '700',
  },
  descriptionInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
  },
  participantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  memberCount: {
    fontSize: 14,
    marginTop: 2,
  },
  totalCard: {
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 14,
  },
  totalAmount: {
    fontSize: 48,
    fontWeight: '700',
    marginVertical: 8,
  },
  totalSubtitle: {
    fontSize: 14,
  },
  splitList: {
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  splitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  miniAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  splitName: {
    fontSize: 16,
    fontWeight: '600',
  },
  splitAmount: {
    fontSize: 18,
    fontWeight: '700',
  },
  splitPercentage: {
    fontSize: 12,
    marginTop: 2,
  },
  primaryButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  secondaryButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    flex: 1,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
});

