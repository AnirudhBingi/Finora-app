import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { cn } from '../utils/cn';

interface QuickRideModalProps {
  visible: boolean;
  onClose: () => void;
  riderName: string;
  riderId: string;
  isDark: boolean;
}

export default function QuickRideModal({ 
  visible, 
  onClose, 
  riderName, 
  riderId, 
  isDark 
}: QuickRideModalProps) {
  const { currentUser } = useUserStore();
  const { addExpense } = useExpenseStore();
  
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogRide = async () => {
    if (!amount.trim()) {
      Alert.alert('Error', 'Please enter the ride cost');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (!currentUser) {
      Alert.alert('Error', 'User not found');
      return;
    }

    setLoading(true);

    try {
      const rideExpense = {
        id: Date.now().toString(),
        title: `🚗 Ride with ${riderName}`,
        description: description.trim() || `Quick ride logged with ${riderName}`,
        amount: amountNum,
        currency: 'USD',
        category: 'transportation',
        paidBy: currentUser.id,
        splitBetween: [currentUser.id, riderId],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        isRideShare: true,
        splitMethod: 'equal' as const
      };

      addExpense(rideExpense);
      
      Alert.alert(
        'Ride Logged!', 
        `$${amountNum.toFixed(2)} ride with ${riderName} has been logged and split equally.`,
        [{ text: 'OK', onPress: () => {
          setAmount('');
          setDescription('');
          onClose();
        }}]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to log ride. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet">
      <View className={cn("flex-1", isDark ? "bg-gray-900" : "bg-gray-50")}>
        {/* Header */}
        <View className={cn(
          "flex-row items-center justify-between px-6 py-4 border-b",
          isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
        )}>
          <Pressable onPress={onClose} className="p-2 rounded-lg">
            <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
          </Pressable>
          
          <Text className={cn("text-lg font-bold", isDark ? "text-white" : "text-gray-900")}>
            🚗 Quick Ride Log
          </Text>
          
          <View className="w-10" />
        </View>

        {/* Content */}
        <View className="flex-1 px-6 py-6">
          {/* Rider Info */}
          <View className={cn(
            "rounded-xl p-4 mb-6 flex-row items-center",
            isDark ? "bg-gray-800" : "bg-white"
          )}>
            <View className="w-12 h-12 bg-blue-500 rounded-full items-center justify-center mr-3">
              <Text className="text-white font-bold text-lg">
                {riderName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text className={cn("font-semibold text-base", isDark ? "text-white" : "text-gray-900")}>
                Riding with {riderName}
              </Text>
              <Text className={cn("text-sm", isDark ? "text-gray-400" : "text-gray-600")}>
                Cost will be split equally
              </Text>
            </View>
          </View>

          {/* Amount Input */}
          <View className="mb-4">
            <Text className={cn("text-base font-medium mb-3", isDark ? "text-white" : "text-gray-900")}>
              Total Ride Cost
            </Text>
            <View className={cn(
              "flex-row items-center border rounded-xl px-4 py-3",
              isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
            )}>
              <Text className={cn("text-xl mr-2", isDark ? "text-white" : "text-gray-900")}>$</Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                keyboardType="numeric"
                className={cn("flex-1 text-xl", isDark ? "text-white" : "text-gray-900")}
              />
            </View>
          </View>

          {/* Description Input (Optional) */}
          <View className="mb-6">
            <Text className={cn("text-base font-medium mb-3", isDark ? "text-white" : "text-gray-900")}>
              Description (Optional)
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="e.g., Airport trip, Grocery run..."
              placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
              multiline
              numberOfLines={3}
              className={cn(
                "border rounded-xl px-4 py-3 text-base",
                isDark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-200 text-gray-900"
              )}
              style={{ textAlignVertical: 'top' }}
            />
          </View>

          {/* Split Preview */}
          <View className={cn(
            "rounded-xl p-4 mb-6",
            isDark ? "bg-gray-800" : "bg-blue-50"
          )}>
            <Text className={cn("font-semibold mb-2", isDark ? "text-white" : "text-gray-900")}>
              💰 Split Preview
            </Text>
            {amount && !isNaN(parseFloat(amount)) && parseFloat(amount) > 0 ? (
              <View className="space-y-1">
                <Text className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-700")}>
                  You pay: ${(parseFloat(amount) / 2).toFixed(2)}
                </Text>
                <Text className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-700")}>
                  {riderName} pays: ${(parseFloat(amount) / 2).toFixed(2)}
                </Text>
              </View>
            ) : (
              <Text className={cn("text-sm", isDark ? "text-gray-400" : "text-gray-500")}>
                Enter amount to see split preview
              </Text>
            )}
          </View>
        </View>

        {/* Bottom Button */}
        <View className={cn(
          "px-6 py-4 border-t",
          isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
        )}>
          <Pressable
            onPress={handleLogRide}
            disabled={loading || !amount.trim()}
            className={cn(
              "p-4 rounded-xl items-center",
              loading || !amount.trim() ? "bg-gray-400" : "bg-green-500"
            )}
          >
            <Text className="text-white font-semibold text-lg">
              {loading ? 'Logging Ride...' : '🚗 Log Ride & Split Cost'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}