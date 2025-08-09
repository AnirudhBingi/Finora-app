import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert, Modal, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { cn } from '../utils/cn';
import Animated, { FadeInUp } from 'react-native-reanimated';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface PaymentMethod {
  id: string;
  type: 'card' | 'bank' | 'digital';
  name: string;
  details: string;
  icon: string;
  isDefault: boolean;
  lastUsed?: Date;
}

const PAYMENT_TYPES = [
  { id: 'card', name: 'Credit/Debit Card', icon: 'card-outline', color: '#3B82F6' },
  { id: 'bank', name: 'Bank Account', icon: 'business-outline', color: '#10B981' },
  { id: 'paypal', name: 'PayPal', icon: 'logo-paypal', color: '#0070BA' },
  { id: 'venmo', name: 'Venmo', icon: 'phone-portrait-outline', color: '#3D95CE' },
  { id: 'zelle', name: 'Zelle', icon: 'flash-outline', color: '#6A1B99' },
  { id: 'apple_pay', name: 'Apple Pay', icon: 'logo-apple', color: '#000000' },
  { id: 'google_pay', name: 'Google Pay', icon: 'logo-google', color: '#4285F4' }
];

export default function PaymentMethodsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { settings } = useUserStore();
  
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([
    {
      id: '1',
      type: 'card',
      name: 'Chase Sapphire',
      details: '**** **** **** 4532',
      icon: 'card-outline',
      isDefault: true,
      lastUsed: new Date()
    },
    {
      id: '2',
      type: 'digital',
      name: 'Venmo',
      details: '@username',
      icon: 'phone-portrait-outline',
      isDefault: false,
      lastUsed: new Date(Date.now() - 86400000) // 1 day ago
    }
  ]);
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedType, setSelectedType] = useState('card');
  const [newMethodName, setNewMethodName] = useState('');
  const [newMethodDetails, setNewMethodDetails] = useState('');
  
  const isDark = settings.theme === 'dark';

  const handleSetDefault = (id: string) => {
    setPaymentMethods(methods => 
      methods.map(method => ({
        ...method,
        isDefault: method.id === id
      }))
    );
    Alert.alert('Success', 'Default payment method updated');
  };

  const handleDelete = (id: string) => {
    const method = paymentMethods.find(m => m.id === id);
    if (method?.isDefault) {
      Alert.alert('Error', 'Cannot delete default payment method. Set another as default first.');
      return;
    }
    
    Alert.alert(
      'Delete Payment Method',
      'Are you sure you want to remove this payment method?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setPaymentMethods(methods => methods.filter(m => m.id !== id));
            Alert.alert('Success', 'Payment method removed');
          }
        }
      ]
    );
  };

  const handleAddMethod = () => {
    if (!newMethodName.trim() || !newMethodDetails.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const selectedPaymentType = PAYMENT_TYPES.find(t => t.id === selectedType);
    const newMethod: PaymentMethod = {
      id: Date.now().toString(),
      type: selectedType as 'card' | 'bank' | 'digital',
      name: newMethodName.trim(),
      details: newMethodDetails.trim(),
      icon: selectedPaymentType?.icon || 'card-outline',
      isDefault: paymentMethods.length === 0
    };

    setPaymentMethods(methods => [...methods, newMethod]);
    setNewMethodName('');
    setNewMethodDetails('');
    setShowAddModal(false);
    Alert.alert('Success', 'Payment method added successfully');
  };

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: isDark ? '#111827' : '#F9FAFB',
      paddingTop: insets.top 
    }}>
      {/* Header */}
      <View className={cn(
        "flex-row items-center justify-between px-6 py-4 border-b",
        isDark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
      )}>
        <Pressable
          onPress={() => navigation.goBack()}
          className="p-2 rounded-lg"
          style={{ backgroundColor: isDark ? '#374151' : '#F3F4F6' }}
        >
          <Ionicons name="arrow-back" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
        </Pressable>
        
        <Text className={cn(
          "text-xl font-bold",
          isDark ? "text-white" : "text-gray-900"
        )}>
          Payment Methods
        </Text>
        
        <Pressable
          onPress={() => setShowAddModal(true)}
          className="p-2 rounded-lg bg-blue-500"
        >
          <Ionicons name="add" size={24} color="white" />
        </Pressable>
      </View>

      <ScrollView className="flex-1 px-6 py-4">
        {/* Current Payment Methods */}
        <Text className={cn(
          "text-lg font-bold mb-4",
          isDark ? "text-white" : "text-gray-900"
        )}>
          Your Payment Methods
        </Text>

        {paymentMethods.map((method, index) => (
          <Animated.View 
            key={method.id}
            entering={FadeInUp.delay(index * 100)}
            className={cn(
              "rounded-2xl p-6 mb-4 border",
              method.isDefault 
                ? "border-blue-500 bg-blue-50"
                : isDark 
                  ? "bg-gray-800 border-gray-700"
                  : "bg-white border-gray-200"
            )}
          >
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center">
                <View className={cn(
                  "w-12 h-12 rounded-lg items-center justify-center mr-4",
                  method.isDefault ? "bg-blue-500" : "bg-gray-500"
                )}>
                  <Ionicons name={method.icon as any} size={24} color="white" />
                </View>
                <View>
                  <Text className={cn(
                    "font-bold text-lg",
                    method.isDefault ? "text-blue-900" : isDark ? "text-white" : "text-gray-900"
                  )}>
                    {method.name}
                  </Text>
                  <Text className={cn(
                    "text-sm opacity-70",
                    method.isDefault ? "text-blue-700" : isDark ? "text-white" : "text-gray-600"
                  )}>
                    {method.details}
                  </Text>
                </View>
              </View>
              
              {method.isDefault && (
                <View className="bg-blue-500 px-3 py-1 rounded-full">
                  <Text className="text-white text-xs font-medium">Default</Text>
                </View>
              )}
            </View>

            <View className="flex-row space-x-2">
              {!method.isDefault && (
                <Pressable
                  onPress={() => handleSetDefault(method.id)}
                  className="flex-1 bg-blue-500/20 py-3 rounded-lg items-center"
                >
                  <Text className="text-blue-500 font-medium">Set as Default</Text>
                </Pressable>
              )}
              
              <Pressable
                onPress={() => handleDelete(method.id)}
                className={cn(
                  "py-3 px-6 rounded-lg items-center",
                  method.isDefault ? "flex-1 bg-gray-100" : "bg-red-500/20"
                )}
                disabled={method.isDefault}
              >
                <Text className={cn(
                  "font-medium",
                  method.isDefault ? "text-gray-400" : "text-red-500"
                )}>
                  Remove
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        ))}

        {paymentMethods.length === 0 && (
          <View className={cn(
            "rounded-2xl p-8 items-center",
            isDark ? "bg-gray-800" : "bg-white"
          )}>
            <Ionicons name="card-outline" size={48} color="#9CA3AF" />
            <Text className={cn(
              "text-lg font-medium mt-4",
              isDark ? "text-white" : "text-gray-900"
            )}>
              No Payment Methods
            </Text>
            <Text className={cn(
              "text-sm opacity-70 text-center mt-2",
              isDark ? "text-white" : "text-gray-600"
            )}>
              Add a payment method to make settling up easier
            </Text>
          </View>
        )}

        {/* Security Notice */}
        <Animated.View entering={FadeInUp.delay(400)} className={cn(
          "rounded-2xl p-6 mt-6",
          isDark ? "bg-gray-800" : "bg-blue-50"
        )}>
          <View className="flex-row items-center mb-3">
            <Ionicons name="shield-checkmark" size={24} color="#3B82F6" />
            <Text className="ml-3 font-bold text-blue-900">Secure & Private</Text>
          </View>
          <Text className="text-sm text-blue-800">
            Your payment information is encrypted and secure. We never store sensitive payment details on our servers.
          </Text>
        </Animated.View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Add Payment Method Modal */}
      <Modal
        visible={showAddModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className={cn(
            "rounded-t-3xl p-6",
            isDark ? "bg-gray-800" : "bg-white"
          )}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className={cn(
                "text-xl font-bold",
                isDark ? "text-white" : "text-gray-900"
              )}>
                Add Payment Method
              </Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={isDark ? "#FFFFFF" : "#111827"} />
              </Pressable>
            </View>
            
            {/* Payment Type Selection */}
            <Text className={cn(
              "text-sm font-medium mb-3",
              isDark ? "text-white" : "text-gray-700"
            )}>
              Payment Type
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6">
              <View className="flex-row space-x-2">
                {PAYMENT_TYPES.map((type) => (
                  <Pressable
                    key={type.id}
                    onPress={() => setSelectedType(type.id)}
                    className={cn(
                      "px-4 py-3 rounded-lg border items-center min-w-[80px]",
                      selectedType === type.id
                        ? "bg-blue-500 border-blue-500"
                        : isDark 
                          ? "bg-gray-700 border-gray-600" 
                          : "bg-gray-50 border-gray-300"
                    )}
                  >
                    <Ionicons 
                      name={type.icon as any} 
                      size={20} 
                      color={selectedType === type.id ? "white" : type.color} 
                    />
                    <Text className={cn(
                      "text-xs font-medium mt-1 text-center",
                      selectedType === type.id
                        ? "text-white"
                        : isDark ? "text-white" : "text-gray-900"
                    )}>
                      {type.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            
            {/* Method Details */}
            <View className="mb-4">
              <Text className={cn(
                "text-sm font-medium mb-2",
                isDark ? "text-white" : "text-gray-700"
              )}>
                Name
              </Text>
              <TextInput
                value={newMethodName}
                onChangeText={setNewMethodName}
                placeholder="e.g., Chase Sapphire, My Bank"
                className={cn(
                  "px-4 py-3 rounded-xl border",
                  isDark 
                    ? "bg-gray-700 border-gray-600 text-white" 
                    : "bg-gray-50 border-gray-300 text-gray-900"
                )}
                placeholderTextColor={isDark ? "#9CA3AF" : "#6B7280"}
              />
            </View>

            <View className="mb-6">
              <Text className={cn(
                "text-sm font-medium mb-2",
                isDark ? "text-white" : "text-gray-700"
              )}>
                Details
              </Text>
              <TextInput
                value={newMethodDetails}
                onChangeText={setNewMethodDetails}
                placeholder={
                  selectedType === 'card' ? '**** **** **** 1234' :
                  selectedType === 'bank' ? 'Account ending in 5678' :
                  '@username or email'
                }
                className={cn(
                  "px-4 py-3 rounded-xl border",
                  isDark 
                    ? "bg-gray-700 border-gray-600 text-white" 
                    : "bg-gray-50 border-gray-300 text-gray-900"
                )}
                placeholderTextColor={isDark ? "#9CA3AF" : "#6B7280"}
              />
            </View>
            
            <Pressable
              onPress={handleAddMethod}
              className="bg-blue-500 py-4 rounded-xl items-center"
            >
              <Text className="text-white font-bold text-lg">Add Payment Method</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}