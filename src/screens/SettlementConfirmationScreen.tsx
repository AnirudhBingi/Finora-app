import React, { useState } from 'react';
import { View, Text, TextInput, Image, Alert, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import TopBar from '../components/TopBar';
import { RootStackParamList } from '../types';

type PaymentMethod = 'cash' | 'venmo' | 'paypal' | 'zelle' | 'bank_transfer' | 'other';

interface SettlementConfirmationParams {
  friendId: string;
  friendName: string;
  amount: number;
  type: 'payment' | 'receipt'; // payment = you pay, receipt = you receive
  groupMembers?: Array<{
    memberId: string;
    memberName: string;
    amount?: number; // Make optional to handle both 'amount' and 'balance' properties
    balance?: number; // Support both property names
    type: 'owes' | 'owed';
  }>;
}

type SettlementConfirmationRouteProp = RouteProp<RootStackParamList, 'SettlementConfirmation'>;

export default function SettlementConfirmationScreen() {
  const navigation = useNavigation();
  const route = useRoute<SettlementConfirmationRouteProp>();
  const { colors, isDark } = useTheme();
  const { currentUser } = useProfileStore();
  const { settleBalance, expenses } = useSharedExpenseStore();
  const insets = useSafeAreaInsets();
  
  const params = route.params as SettlementConfirmationParams;
  const { friendId, friendName, amount, type, groupMembers } = params;
  
  // Check if this is a group settlement
  const isGroupSettlement = groupMembers && groupMembers.length > 0;
  
  // Helper function to safely get member amount (handles both 'amount' and 'balance' properties)
  const getMemberAmount = (member: any): number => {
    return member.amount ?? member.balance ?? 0;
  };
  
  // State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [proofPhoto, setProofPhoto] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showMethodModal, setShowMethodModal] = useState(false);
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<Set<string>>(
    isGroupSettlement ? new Set(groupMembers!.map(m => m.memberId)) : new Set()
  );
  const [editableAmount, setEditableAmount] = useState<string>(amount.toFixed(2));
  const [isEditingAmount, setIsEditingAmount] = useState(false);
  
  const paymentMethods: { value: PaymentMethod; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { value: 'cash', label: 'Cash', icon: 'cash' },
    { value: 'venmo', label: 'Venmo', icon: 'wallet' },
    { value: 'paypal', label: 'PayPal', icon: 'logo-paypal' },
    { value: 'zelle', label: 'Zelle', icon: 'card' },
    { value: 'bank_transfer', label: 'Bank Transfer', icon: 'business' },
    { value: 'other', label: 'Other', icon: 'ellipsis-horizontal' },
  ];

  // Helper functions for group settlements
  const toggleGroupMember = (memberId: string) => {
    const newSelected = new Set(selectedGroupMembers);
    if (newSelected.has(memberId)) {
      newSelected.delete(memberId);
    } else {
      newSelected.add(memberId);
    }
    setSelectedGroupMembers(newSelected);
  };

  const getSelectedMembersTotal = () => {
    // For both individual and group settlements, use the editable amount
    const parsedAmount = parseFloat(editableAmount) || 0;
    return parsedAmount;
  };

  const getSelectedMembers = () => {
    if (!isGroupSettlement) return [];
    return groupMembers!.filter(member => selectedGroupMembers.has(member.memberId));
  };

  // Validation function
  const isValidAmount = () => {
    const parsedAmount = parseFloat(editableAmount);
    return !isNaN(parsedAmount) && parsedAmount > 0;
  };

  // Format amount to 2 decimal places
  const formatAmount = (value: string) => {
    const parsed = parseFloat(value);
    if (isNaN(parsed)) return "0.00";
    return parsed.toFixed(2);
  };

  // Handle amount change with formatting
  const handleAmountChange = (value: string) => {
    // Allow only numbers and one decimal point
    const cleanValue = value.replace(/[^0-9.]/g, '');
    // Ensure only one decimal point
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      setEditableAmount(parts[0] + '.' + parts.slice(1).join(''));
    } else {
      setEditableAmount(cleanValue);
    }
  };
  
  const handlePhotoUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant photo library access to upload proof of payment');
        return;
      }
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false, // No forced cropping - use original photo
        quality: 0.9, // High quality
      });
      
      if (!result.canceled && result.assets[0]) {
        setProofPhoto(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload photo');
    }
  };
  
  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera access to take photo');
        return;
      }
      
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false, // Use native camera directly - no forced cropping
        quality: 0.9, // High quality
      });
      
      if (!result.canceled && result.assets[0]) {
        setProofPhoto(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };
  
  const handleConfirmSettlement = async () => {
    // Check if any group members are selected
    if (isGroupSettlement && selectedGroupMembers.size === 0) {
      Alert.alert('No Members Selected', 'Please select at least one group member to settle with.');
      return;
    }

    // Validate amount for all settlements
    if (!isValidAmount()) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount greater than $0.00.');
      return;
    }

    // Recommend proof for digital payments, but don't require it
    if (!proofPhoto && paymentMethod !== 'cash') {
      Alert.alert(
        'Proof of Payment Recommended', 
        'Adding proof helps prevent disputes and builds trust. Continue without proof?',
        [
          { text: 'Add Proof', style: 'default' },
          { 
            text: 'Continue Anyway', 
            style: 'destructive',
            onPress: () => proceedWithSettlement()
          }
        ]
      );
      return;
    }
    
    await proceedWithSettlement();
  };

  const proceedWithSettlement = async () => {
    setIsSubmitting(true);
    
    try {
      if (isGroupSettlement) {
        // Handle group settlement - settle with each selected member
        const selectedMembers = getSelectedMembers();
        const totalAmount = getSelectedMembersTotal();
        
        // Calculate proportional amounts for each member
        const totalOriginalAmount = selectedMembers.reduce((sum, member) => sum + getMemberAmount(member), 0);
        const multiplier = totalAmount / totalOriginalAmount;
        
        for (const member of selectedMembers) {
          const fromUserId = type === 'payment' ? currentUser!.id : member.memberId;
          const toUserId = type === 'payment' ? member.memberId : currentUser!.id;
          const memberAmount = getMemberAmount(member) * multiplier;
          
        await settleBalance(fromUserId, toUserId, memberAmount);
        }
        
        // Success feedback for group settlement
        Alert.alert(
          '✅ Group Settlement Confirmed!',
          `Settlement of $${totalAmount.toFixed(2)} with ${selectedMembers.length} member${selectedMembers.length > 1 ? 's' : ''} from ${friendName} has been recorded${proofPhoto ? ' with proof' : ''}.`,
          [
            {
              text: 'Done',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        // Handle individual settlement
        const fromUserId = type === 'payment' ? currentUser!.id : friendId;
        const toUserId = type === 'payment' ? friendId : currentUser!.id;
        const settlementAmount = parseFloat(editableAmount) || 0;
        
        await settleBalance(fromUserId, toUserId, settlementAmount);
        
        // Check if this settlement is for a ride expense and send notification
        if (type === 'receipt') {
          // Driver is receiving payment - check if there are ride expenses
          const rideExpenses = expenses.filter(
            exp => exp.isRideShare && 
            ((exp.paidBy === toUserId && exp.splitBetween.includes(fromUserId)) ||
             (exp.splitBetween.includes(fromUserId) && exp.paidBy === toUserId))
          );
          
          if (rideExpenses.length > 0) {
            // Find the most recent ride expense
            const latestRideExpense = rideExpenses.sort((a, b) => 
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            )[0];
            
            try {
              // Notify driver that payment was received for ride
              await advancedFeaturesService.notifications.sendRidePaymentReceivedNotification(
                toUserId, // Driver
                friendName, // Passenger name
                settlementAmount,
                latestRideExpense.id
              );
            } catch (error) {
              console.warn('Failed to send ride payment notification:', error);
            }
          }
        }
        
        // Success feedback for individual settlement
        Alert.alert(
          '✅ Settlement Confirmed!',
          `Settlement of $${settlementAmount.toFixed(2)} ${type === 'payment' ? 'to' : 'from'} ${friendName} has been recorded${proofPhoto ? ' with proof' : ''}.`,
          [
            {
              text: 'Done',
              onPress: () => navigation.goBack()
            }
          ]
        );
      }
    } catch (error) {
      console.error('Settlement confirmation failed:', error);
      Alert.alert('Error', 'Failed to confirm settlement. Please try again.');
      setIsSubmitting(false);
    }
  };
  
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ flex: 1, backgroundColor: isDark ? '#111827' : '#F3F4F6' }}>
        <TopBar 
          variant="screen" 
          title="Confirm Settlement" 
          showBack 
        />
        
        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 100 }}
        >
          {/* Compact Settlement Summary Card */}
          <View style={{ marginBottom: 20 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '700',
              color: colors.textPrimary,
              marginBottom: 12,
              letterSpacing: 0.3,
            }}>
              💰 Settlement Summary
            </Text>
            
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: 16,
              borderWidth: 2,
              borderColor: type === 'payment' ? colors.error : colors.success,
              shadowColor: type === 'payment' ? colors.error : colors.success,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.2,
              shadowRadius: 4,
              elevation: 4,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <View style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: type === 'payment' ? colors.error : colors.success,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                    shadowColor: type === 'payment' ? colors.error : colors.success,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.3,
                    shadowRadius: 4,
                    elevation: 4,
                  }}>
                    <Ionicons 
                      name={isGroupSettlement ? 'people' : (type === 'payment' ? 'arrow-up' : 'arrow-down')} 
                      size={24} 
                      color="white" 
                    />
                  </View>
                  
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '700',
                      color: colors.textPrimary,
                      marginBottom: 2,
                    }}>
                      {friendName}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      fontWeight: '500',
                    }}>
                      {isGroupSettlement ? 
                        `${selectedGroupMembers.size} member${selectedGroupMembers.size > 1 ? 's' : ''} selected` :
                        (type === 'payment' ? 'You are paying' : 'You are receiving')
                      }
                    </Text>
                  </View>
                </View>
                
                <Pressable
                  onPress={() => setIsEditingAmount(true)}
                  style={{
                    backgroundColor: type === 'payment' ? colors.error : colors.success,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 12,
                    alignItems: 'center',
                    minWidth: 80,
                    flexDirection: 'row',
                  }}
                >
                  {isEditingAmount ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: 'white', marginRight: 4 }}>
                        $
                      </Text>
                      <TextInput
                        value={editableAmount}
                        onChangeText={handleAmountChange}
                        placeholder="0.00"
                        placeholderTextColor="rgba(255,255,255,0.7)"
                        keyboardType="numeric"
                        style={{
                          fontSize: 18,
                          fontWeight: '800',
                          color: 'white',
                          backgroundColor: 'rgba(255,255,255,0.2)',
                          borderRadius: 6,
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          minWidth: 60,
                          textAlign: 'center',
                        }}
                        selectTextOnFocus
                        autoFocus
                        onBlur={() => {
                          setEditableAmount(formatAmount(editableAmount));
                          setIsEditingAmount(false);
                        }}
                        onSubmitEditing={() => {
                          setEditableAmount(formatAmount(editableAmount));
                          setIsEditingAmount(false);
                        }}
                      />
                    </View>
                  ) : (
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{
                        fontSize: 18,
                        fontWeight: '800',
                        color: 'white',
                        marginBottom: 2,
                      }}>
                        ${getSelectedMembersTotal().toFixed(2)}
                      </Text>
                      <Text style={{
                        fontSize: 10,
                        color: 'rgba(255,255,255,0.9)',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                      }}>
                        {type === 'payment' ? 'Pay' : 'Receive'}
                      </Text>
                    </View>
                  )}
                  {!isEditingAmount && (
                    <Ionicons 
                      name="pencil" 
                      size={12} 
                      color="rgba(255,255,255,0.8)" 
                      style={{ marginLeft: 4 }}
                    />
                  )}
                </Pressable>
              </View>
            </View>
            
            {/* Small hint for amount editing */}
            <Text style={{ 
              fontSize: 11, 
              color: colors.textTertiary, 
              textAlign: 'center',
              marginTop: 8,
              fontStyle: 'italic'
            }}>
              💡 Tap the amount to edit
            </Text>
          </View>
          
          
          {/* Group Member Selection */}
          {isGroupSettlement && (
            <View style={{ marginBottom: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                  Select Members
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '500' }}>
                  {selectedGroupMembers.size} of {groupMembers!.length} selected
                </Text>
              </View>
              
              <View style={{ gap: 6 }}>
                {groupMembers!.map((member, index) => (
                  <Pressable
                    key={member.memberId}
                    onPress={() => toggleGroupMember(member.memberId)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: selectedGroupMembers.has(member.memberId) ? colors.primary : colors.border,
                      backgroundColor: selectedGroupMembers.has(member.memberId) ? colors.primary + '08' : colors.surface,
                      shadowColor: selectedGroupMembers.has(member.memberId) ? colors.primary : 'transparent',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.1,
                      shadowRadius: 2,
                      elevation: selectedGroupMembers.has(member.memberId) ? 2 : 0,
                    }}
                  >
                    <View style={{
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      borderWidth: 2,
                      borderColor: selectedGroupMembers.has(member.memberId) ? colors.primary : colors.border,
                      backgroundColor: selectedGroupMembers.has(member.memberId) ? colors.primary : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 10,
                    }}>
                      {selectedGroupMembers.has(member.memberId) && (
                        <Ionicons name="checkmark" size={10} color="white" />
                      )}
                    </View>
                    
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 15,
                        fontWeight: '600',
                        color: colors.textPrimary,
                        marginBottom: 1,
                      }}>
                        {member.memberName}
                      </Text>
                      <Text style={{
                        fontSize: 11,
                        color: colors.textSecondary,
                        fontWeight: '500',
                      }}>
                        {member.type === 'owes' ? 'Owes you' : 'You owe'} ${getMemberAmount(member).toFixed(2)}
                      </Text>
                    </View>
                    
                    <View style={{
                      backgroundColor: member.type === 'owes' ? colors.success : colors.error,
                      paddingHorizontal: 6,
                      paddingVertical: 3,
                      borderRadius: 6,
                      alignItems: 'center',
                      minWidth: 50,
                    }}>
                      <Text style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: 'white',
                      }}>
                        ${getMemberAmount(member).toFixed(2)}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
              
              {selectedGroupMembers.size === 0 && (
                <View style={{
                  backgroundColor: colors.warning + '20',
                  borderRadius: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.warning,
                  marginTop: 8,
                }}>
                  <Text style={{ 
                    fontSize: 12, 
                    color: colors.warning,
                    textAlign: 'center',
                    fontWeight: '600',
                  }}>
                    ⚠️ Please select at least one member to settle with
                  </Text>
                </View>
              )}
            </View>
          )}
          
          {/* Payment Method Selection */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 12 }}>
              Payment Method
            </Text>
            
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 4 }}
              style={{ marginHorizontal: -4 }}
            >
              {paymentMethods.map((method) => (
                <Pressable
                  key={method.value}
                  onPress={() => setPaymentMethod(method.value)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: paymentMethod === method.value ? colors.primary : colors.border,
                    backgroundColor: paymentMethod === method.value ? colors.primary + '20' : colors.surface,
                    marginRight: 12,
                    minWidth: 120,
                    shadowColor: paymentMethod === method.value ? colors.primary : 'transparent',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.2,
                    shadowRadius: 4,
                    elevation: paymentMethod === method.value ? 3 : 0,
                  }}
                >
                  <Ionicons 
                    name={method.icon} 
                    size={20} 
                    color={paymentMethod === method.value ? colors.primary : colors.textSecondary} 
                  />
                  <Text style={{
                    marginLeft: 8,
                    fontSize: 14,
                    fontWeight: paymentMethod === method.value ? '700' : '500',
                    color: paymentMethod === method.value ? colors.primary : colors.textPrimary
                  }}>
                    {method.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
          
          {/* Proof of Payment */}
          <View style={{ marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                Proof of Payment
              </Text>
              {paymentMethod !== 'cash' && (
                <View style={{
                  marginLeft: 8,
                  backgroundColor: colors.warning + '20',
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 4,
                }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: colors.warning }}>
                    RECOMMENDED
                  </Text>
                </View>
              )}
            </View>
            
            {proofPhoto ? (
              <View>
                <Image 
                  source={{ uri: proofPhoto }} 
                  style={{ 
                    width: '100%', 
                    height: 220, 
                    borderRadius: 12,
                    marginBottom: 12,
                    backgroundColor: colors.surface,
                  }} 
                  resizeMode="cover"
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <BoldActionButton
                      title="Retake"
                      icon="camera"
                      variant="secondary"
                      size="small"
                      fullWidth
                      onPress={handleTakePhoto}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BoldActionButton
                      title="Change"
                      icon="images"
                      variant="secondary"
                      size="small"
                      fullWidth
                      onPress={handlePhotoUpload}
                    />
                  </View>
                </View>
              </View>
            ) : (
              <View>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    <BoldActionButton
                      title="Take Photo"
                      icon="camera"
                      variant="primary"
                      size="medium"
                      fullWidth
                      onPress={handleTakePhoto}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BoldActionButton
                      title="From Library"
                      icon="images"
                      variant="secondary"
                      size="medium"
                      fullWidth
                      onPress={handlePhotoUpload}
                    />
                  </View>
                </View>
                
                <View style={{
                  backgroundColor: isDark ? '#1F2937' : '#FEF3C7',
                  borderRadius: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: isDark ? '#374151' : '#F59E0B',
                }}>
                  <Text style={{ 
                    fontSize: 12, 
                    color: isDark ? '#FCD34D' : '#92400E',
                    textAlign: 'center' 
                  }}>
                    💡 Recommended: Upload a screenshot or photo of the transaction to prevent disputes and build trust
                  </Text>
                </View>
              </View>
            )}
          </View>
          
          {/* Notes */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 12 }}>
              Notes (Optional)
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Add any notes about this settlement..."
              placeholderTextColor={colors.textTertiary}
              multiline
              numberOfLines={4}
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                padding: 12,
                fontSize: 14,
                color: colors.textPrimary,
                textAlignVertical: 'top',
                minHeight: 100,
              }}
            />
          </View>
        </ScrollView>
        
        {/* Bottom Action Buttons - Redesigned */}
        <View style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: colors.surface,
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom, 16),
          borderTopWidth: 1,
          borderTopColor: colors.border,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 5,
        }}>
          {/* Primary Action Button */}
          <Pressable
            onPress={handleConfirmSettlement}
            disabled={isSubmitting || (isGroupSettlement && selectedGroupMembers.size === 0) || !isValidAmount()}
            style={{
              backgroundColor: (isSubmitting || (isGroupSettlement && selectedGroupMembers.size === 0) || !isValidAmount()) ? 
                colors.textTertiary : colors.primary,
              paddingVertical: 16,
              paddingHorizontal: 24,
              borderRadius: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 4,
              elevation: 4,
            }}
          >
            <Ionicons 
              name="checkmark-circle" 
              size={20} 
              color="white" 
              style={{ marginRight: 8 }} 
            />
            <Text style={{
              fontSize: 16,
              fontWeight: '700',
              color: 'white',
            }}>
              {isSubmitting ? 'Confirming...' : 
               isGroupSettlement ? 
                 `Confirm Settlement (${selectedGroupMembers.size})` : 
                 'Confirm Settlement'}
            </Text>
          </Pressable>
          
          {/* Secondary Action Button */}
          <Pressable
            onPress={() => navigation.goBack()}
            disabled={isSubmitting}
            style={{
              backgroundColor: 'transparent',
              paddingVertical: 12,
              paddingHorizontal: 24,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name="close" 
              size={18} 
              color={colors.textSecondary} 
              style={{ marginRight: 6 }} 
            />
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: colors.textSecondary,
            }}>
              Cancel
            </Text>
          </Pressable>
          
          {/* Helper Text */}
          {paymentMethod !== 'cash' && !proofPhoto && (
            <View style={{
              backgroundColor: colors.warning + '20',
              borderRadius: 8,
              padding: 8,
              marginTop: 12,
              borderWidth: 1,
              borderColor: colors.warning + '40',
            }}>
              <Text style={{
                fontSize: 11,
                color: colors.warning,
                textAlign: 'center',
                fontWeight: '500',
              }}>
                💡 Adding proof helps prevent disputes
              </Text>
            </View>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

