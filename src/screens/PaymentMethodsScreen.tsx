import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert, Modal, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface PaymentMethod {
  id: string;
  type: 'card' | 'bank' | 'digital';
  name: string;
  details: string;
  icon: keyof typeof Ionicons.glyphMap;
  isDefault: boolean;
  lastUsed?: Date;
}

const PAYMENT_TYPES: Array<{
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = [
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
  const { colors } = useTheme();
  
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
  
  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    methods: true,
    security: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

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

  const CollapsibleSectionHeader = ({
    title,
    subtitle,
    icon,
    isExpanded,
    onToggle,
    color = colors.primary,
    style
  }: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    isExpanded: boolean;
    onToggle: () => void;
    color?: string;
    style?: object;
  }) => (
    <Pressable onPress={onToggle} style={[{ marginHorizontal: 16, marginBottom: 16 }, style]}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: color,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: color,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Ionicons name={icon} size={18} color="white" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontWeight: '600',
              fontSize: 16,
              color: 'white'
            }}>
              {title}
            </Text>
            <Text style={{
              fontSize: 14,
              marginTop: 2,
              color: 'rgba(255,255,255,0.8)'
            }}>
              {subtitle}
            </Text>
          </View>
        </View>
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={20}
          color="white"
        />
      </View>
    </Pressable>
  );

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background
    }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="Payment Methods"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
        rightIcon="add"
        onRightPress={() => setShowAddModal(true)}
      />

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Payment Methods Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Your Payment Methods"
            subtitle={`${paymentMethods.length} payment method${paymentMethods.length !== 1 ? 's' : ''} configured`}
            icon="card"
            isExpanded={expandedSections.methods}
            onToggle={() => toggleSection('methods')}
            color="#3B82F6"
          />
          
          {expandedSections.methods && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {paymentMethods.length > 0 ? (
                paymentMethods.map((method, index) => (
                  <View
                    key={method.id}
                    style={[
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 12,
                        backgroundColor: method.isDefault ? colors.primary + '10' : 'transparent',
                        borderRadius: 8,
                        marginBottom: 8,
                      },
                      index < paymentMethods.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }
                    ]}
                  >
                    <View style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: method.isDefault ? colors.primary : colors.surfaceVariant,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <Ionicons name={method.icon} size={18} color={method.isDefault ? 'white' : colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: colors.textPrimary
                        }}>
                          {method.name}
                        </Text>
                        {method.isDefault && (
                          <View style={{
                            marginLeft: 8,
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 8,
                            backgroundColor: colors.primary + '20',
                          }}>
                            <Text style={{
                              fontSize: 10,
                              fontWeight: '500',
                              color: colors.primary
                            }}>
                              Default
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={{
                        fontSize: 12,
                        color: colors.textSecondary,
                        marginTop: 2
                      }}>
                        {method.details}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {!method.isDefault && (
                        <Pressable
                          onPress={() => handleSetDefault(method.id)}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 8,
                            backgroundColor: colors.primary + '20',
                          }}
                        >
                          <Text style={{
                            fontSize: 12,
                            fontWeight: '500',
                            color: colors.primary
                          }}>
                            Set Default
                          </Text>
                        </Pressable>
                      )}
                      <Pressable
                        onPress={() => handleDelete(method.id)}
                        style={{
                          padding: 6,
                          borderRadius: 8,
                          backgroundColor: method.isDefault ? colors.surfaceVariant : colors.error + '20',
                        }}
                        disabled={method.isDefault}
                      >
                        <Ionicons 
                          name="trash-outline" 
                          size={14} 
                          color={method.isDefault ? colors.textTertiary : colors.error} 
                        />
                      </Pressable>
                    </View>
                  </View>
                ))
              ) : (
                <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                  <View style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                  }}>
                    <Ionicons name="card-outline" size={24} color={colors.textTertiary} />
                  </View>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 8
                  }}>
                    No Payment Methods
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    textAlign: 'center'
                  }}>
                    Add a payment method to make settling up easier
                  </Text>
                </View>
              )}
            </View>
          )}
        </Animated.View>

        {/* Security Information Section */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
          <CollapsibleSectionHeader
            title="Security & Privacy"
            subtitle="Learn about payment security and data protection"
            icon="shield-checkmark"
            isExpanded={expandedSections.security}
            onToggle={() => toggleSection('security')}
            color="#10B981"
          />
          
          {expandedSections.security && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontWeight: '600',
                    color: colors.textPrimary,
                    fontSize: 14
                  }}>
                    Secure & Private
                  </Text>
                  <Text style={{
                    fontSize: 12,
                    marginTop: 4,
                    color: colors.textSecondary,
                    lineHeight: 16
                  }}>
                    Your payment information is encrypted and secure. We never store sensitive payment details on our servers.
                  </Text>
                </View>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Add Payment Method Modal */}
      <Modal
        visible={showAddModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            maxHeight: '80%'
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '600',
                color: colors.textPrimary
              }}>
                Add Payment Method
              </Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            
            {/* Payment Type Selection */}
            <Text style={{
              fontSize: 14,
              fontWeight: '500',
              color: colors.textPrimary,
              marginBottom: 12
            }}>
              Payment Type
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {PAYMENT_TYPES.map((type) => (
                  <Pressable
                    key={type.id}
                    onPress={() => setSelectedType(type.id)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: selectedType === type.id ? colors.primary : colors.border,
                      backgroundColor: selectedType === type.id ? colors.primary : colors.surface,
                      alignItems: 'center',
                      minWidth: 80,
                    }}
                  >
                    <Ionicons 
                      name={type.icon} 
                      size={20} 
                      color={selectedType === type.id ? 'white' : type.color} 
                    />
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '500',
                      marginTop: 4,
                      textAlign: 'center',
                      color: selectedType === type.id ? 'white' : colors.textPrimary
                    }}>
                      {type.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            
            {/* Method Details */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: colors.textPrimary,
                marginBottom: 8
              }}>
                Name
              </Text>
              <TextInput
                value={newMethodName}
                onChangeText={setNewMethodName}
                placeholder="e.g., Chase Sapphire, My Bank"
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.input,
                  color: colors.textPrimary,
                  fontSize: 14
                }}
                placeholderTextColor={colors.textTertiary}
              />
            </View>

            <View style={{ marginBottom: 24 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: colors.textPrimary,
                marginBottom: 8
              }}>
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
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.input,
                  color: colors.textPrimary,
                  fontSize: 14
                }}
                placeholderTextColor={colors.textTertiary}
              />
            </View>
            
            <Pressable
              onPress={handleAddMethod}
              style={{
                backgroundColor: colors.primary,
                paddingVertical: 16,
                borderRadius: 12,
                alignItems: 'center'
              }}
            >
              <Text style={{
                color: 'white',
                fontWeight: '600',
                fontSize: 16
              }}>
                Add Payment Method
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}