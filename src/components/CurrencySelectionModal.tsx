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

  const CurrencyItem = ({ currency }: { currency: typeof POPULAR_CURRENCIES[0] }) => (
    <Pressable
      onPress={() => setSelectedCurrency(currency.code)}
      className="flex-row items-center justify-between py-4 border-b border-gray-200 dark:border-gray-700"
      style={{ borderColor: colors.border }}
    >
      <View className="flex-row items-center">
        <View 
          className="w-12 h-12 rounded-full items-center justify-center mr-4"
          style={{ backgroundColor: colors.primary + '20' }}
        >
          <Text className="text-2xl font-bold" style={{ color: colors.primary }}>
            {currency.symbol}
          </Text>
        </View>
        <View>
          <Text className="font-medium text-lg" style={{ color: colors.textPrimary }}>
            {currency.name}
          </Text>
          <Text className="text-sm" style={{ color: colors.textSecondary }}>
            {currency.code}
          </Text>
        </View>
      </View>
      
      {selectedCurrency === currency.code && (
        <View 
          className="w-6 h-6 rounded-full items-center justify-center"
          style={{ backgroundColor: colors.primary }}
        >
          <Ionicons name="checkmark" size={16} color="white" />
        </View>
      )}
    </Pressable>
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
        <View className="flex-row items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700" style={{ borderColor: colors.border }}>
          <Pressable 
            onPress={handleCancel} 
            className="mr-4 p-2 rounded-full"
            style={{ backgroundColor: colors.surface }}
          >
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
              Select {type === 'primary' ? 'Primary' : 'Home'} Currency
            </Text>
            <Text className="text-sm mt-1" style={{ color: colors.textSecondary }}>
              Choose your preferred currency for {type === 'primary' ? 'app display' : 'home country'}
            </Text>
          </View>
          <Pressable
            onPress={handleSave}
            disabled={loading || selectedCurrency === currentCurrency}
            className="px-6 py-2 rounded-xl"
            style={{ 
              backgroundColor: (loading || selectedCurrency === currentCurrency) ? colors.border : colors.primary 
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text className="text-white font-semibold">Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView 
          className="flex-1 px-6" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Search */}
          <Animated.View entering={FadeInUp} className="mb-6">
            <View 
              className="p-6 rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              <View className="flex-row items-center mb-4">
                <View 
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.secondary + '20' }}
                >
                  <Ionicons name="search" size={20} color={colors.secondary} />
                </View>
                <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
                  Search Currencies
                </Text>
              </View>
              
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by name or code..."
                placeholderTextColor={colors.textTertiary}
                className="py-3 px-4 rounded-xl"
                style={{ 
                  backgroundColor: colors.input,
                  borderWidth: 1,
                  borderColor: colors.border,
                  color: colors.textPrimary
                }}
              />
            </View>
          </Animated.View>

          {/* Currency List */}
          <Animated.View entering={FadeInUp.delay(100)} className="mb-6">
            <View 
              className="p-6 rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              <View className="flex-row items-center mb-4">
                <View 
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.primary + '20' }}
                >
                  <Ionicons name="wallet" size={20} color={colors.primary} />
                </View>
                <Text className="text-lg font-semibold" style={{ color: colors.textPrimary }}>
                  Available Currencies
                </Text>
              </View>
              
              {filteredCurrencies.length > 0 ? (
                filteredCurrencies.map((currency) => (
                  <CurrencyItem key={currency.code} currency={currency} />
                ))
              ) : (
                <View className="py-8 items-center">
                  <Ionicons name="search" size={48} color={colors.textTertiary} />
                  <Text className="text-lg font-medium mt-2" style={{ color: colors.textTertiary }}>
                    No currencies found
                  </Text>
                  <Text className="text-sm mt-1 text-center" style={{ color: colors.textTertiary }}>
                    Try adjusting your search terms
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>

          {/* Current Selection Info */}
          {selectedCurrency !== currentCurrency && (
            <Animated.View entering={FadeInUp.delay(200)} className="mb-6">
              <View 
                className="p-4 rounded-xl"
                style={{ backgroundColor: colors.info + '10', borderWidth: 1, borderColor: colors.info + '30' }}
              >
                <View className="flex-row items-start">
                  <Ionicons name="information-circle" size={20} color={colors.info} style={{ marginRight: 8, marginTop: 2 }} />
                  <View className="flex-1">
                    <Text className="font-medium" style={{ color: colors.info }}>
                      Currency Change
                    </Text>
                    <Text className="text-sm mt-1" style={{ color: colors.info }}>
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