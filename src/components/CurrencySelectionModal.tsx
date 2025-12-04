import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { settingsService } from '../services/SettingsService';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface CurrencySelectionModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
  currentCurrency: string;
  type: 'primary' | 'home';
  onCurrencyUpdated: (currency: string) => void;
}

const POPULAR_CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc' },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
  { code: 'MXN', symbol: '$', name: 'Mexican Peso' },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar' },
];

export default function CurrencySelectionModal({
  visible,
  onClose,
  userId,
  currentCurrency,
  type,
  onCurrencyUpdated,
}: CurrencySelectionModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  
  const [selectedCurrency, setSelectedCurrency] = useState(currentCurrency);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSave = async () => {
    if (selectedCurrency === currentCurrency) {
      onClose();
      return;
    }

    setLoading(true);
    try {
      let success = false;
      
      if (type === 'primary') {
        success = await settingsService.updatePrimaryCurrency(userId, selectedCurrency);
      } else {
        success = await settingsService.updateHomeCurrency(userId, selectedCurrency);
      }
      
      if (success) {
        onCurrencyUpdated(selectedCurrency);
        Alert.alert('Success', `${type === 'primary' ? 'Primary' : 'Home'} currency updated successfully!`);
        onClose();
      } else {
        Alert.alert('Error', 'Failed to update currency. Please try again.');
      }
    } catch (error) {
      console.error('Error updating currency:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (loading) return;
    setSelectedCurrency(currentCurrency);
    setSearchQuery('');
    onClose();
  };

  const filteredCurrencies = POPULAR_CURRENCIES.filter(currency =>
    currency.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    currency.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.background,
        paddingTop: insets.top 
      }}>
        {/* Header */}
        <View style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          paddingHorizontal: 16, 
          paddingVertical: 12, 
          borderBottomWidth: 1, 
          borderBottomColor: colors.border 
        }}>
          <Pressable 
            onPress={handleCancel} 
            style={{ 
              marginRight: 16, 
              padding: 8, 
              borderRadius: 20,
              backgroundColor: colors.surface 
            }}
          >
            <Ionicons name="close" size={20} color={colors.textPrimary} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ 
              fontSize: 18, 
              fontWeight: '600', 
              color: colors.textPrimary 
            }}>
              Select {type === 'primary' ? 'Primary' : 'Home'} Currency
            </Text>
            <Text style={{ 
              fontSize: 14, 
              marginTop: 2, 
              color: colors.textSecondary 
            }}>
              Choose your preferred currency for {type === 'primary' ? 'app display' : 'home country'}
            </Text>
          </View>
          <Pressable
            onPress={handleSave}
            disabled={loading || !selectedCurrency}
            style={{ 
              paddingHorizontal: 16, 
              paddingVertical: 8, 
              borderRadius: 12,
              backgroundColor: (loading || !selectedCurrency) ? colors.border : colors.primary 
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={{ color: 'white', fontWeight: '600' }}>Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView 
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Search */}
          <Animated.View entering={FadeInUp} style={{ marginTop: 32 }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name="search" size={18} color="#3B82F6" />
                </View>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '600', 
                  color: colors.textPrimary 
                }}>
                  Search Currencies
                </Text>
              </View>
              
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by name or code..."
                placeholderTextColor={colors.textTertiary}
                style={{ 
                  paddingVertical: 12, 
                  paddingHorizontal: 16, 
                  borderRadius: 12,
                  backgroundColor: colors.input,
                  borderWidth: 1,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  fontSize: 14
                }}
              />
            </View>
          </Animated.View>

          {/* Currency List */}
          <Animated.View entering={FadeInUp.delay(100)} style={{ marginTop: 32 }}>
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name="wallet" size={18} color="#10B981" />
                </View>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '600', 
                  color: colors.textPrimary 
                }}>
                  Available Currencies
                </Text>
              </View>
              
              {filteredCurrencies.length > 0 ? (
                filteredCurrencies.map((currency, index) => (
                  <Pressable
                    key={currency.code}
                    onPress={() => setSelectedCurrency(currency.code)}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? colors.ripple : 'transparent',
                    })}
                  >
                    <View style={[
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 12,
                      },
                      index < filteredCurrencies.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }
                    ]}>
                    <View style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: colors.surfaceVariant,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <Text style={{ 
                        fontSize: 18, 
                        fontWeight: 'bold', 
                        color: "#3B82F6" 
                      }}>
                        {currency.symbol}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ 
                        fontSize: 14, 
                        fontWeight: '600', 
                        color: colors.textPrimary 
                      }}>
                        {currency.name}
                      </Text>
                      <Text style={{ 
                        fontSize: 12, 
                        color: colors.textSecondary,
                        marginTop: 2
                      }}>
                        {currency.code}
                      </Text>
                    </View>
                    
                    {selectedCurrency === currency.code && (
                      <View style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <Ionicons name="checkmark" size={14} color="white" />
                      </View>
                    )}
                    </View>
                  </Pressable>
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
                    <Ionicons name="search" size={24} color={colors.textTertiary} />
                  </View>
                  <Text style={{ 
                    fontSize: 16, 
                    fontWeight: '600', 
                    color: colors.textTertiary,
                    marginBottom: 8
                  }}>
                    No currencies found
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    color: colors.textTertiary,
                    textAlign: 'center'
                  }}>
                    Try adjusting your search terms
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>

          {/* Current Selection Info */}
          {selectedCurrency !== currentCurrency && (
            <Animated.View entering={FadeInUp.delay(200)} style={{ marginTop: 32 }}>
              <View style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.info + '30'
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
                    <Ionicons name="information-circle" size={18} color={colors.info} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontWeight: '600', 
                      color: colors.textPrimary,
                      fontSize: 14
                    }}>
                      Currency Change
                    </Text>
                    <Text style={{ 
                      fontSize: 12, 
                      marginTop: 4, 
                      color: colors.textSecondary,
                      lineHeight: 16
                    }}>
                      You're changing from {POPULAR_CURRENCIES.find(c => c.code === currentCurrency)?.name} to {POPULAR_CURRENCIES.find(c => c.code === selectedCurrency)?.name}. This will affect how amounts are displayed in the app.
                    </Text>
                  </View>
                </View>
              </View>
            </Animated.View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}