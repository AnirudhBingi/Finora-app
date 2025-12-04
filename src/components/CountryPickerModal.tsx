import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { COUNTRIES, Country } from '../utils/countries';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface CountryPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (country: Country) => void;
  selectedCountry?: string;
  title?: string;
  placeholder?: string;
}

export default function CountryPickerModal({
  visible,
  onClose,
  onSelect,
  selectedCountry,
  title = 'Select Country',
  placeholder = 'Search countries...',
}: CountryPickerModalProps) {
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSelect = (country: Country) => {
    onSelect(country);
    setSearchQuery('');
    onClose();
  };

  const filteredCountries = COUNTRIES.filter(country =>
    country.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    country.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.background
      }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 12,
          paddingTop: Platform.OS === 'ios' ? 50 : 12,
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}>
          <Pressable 
            onPress={onClose}
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="close" size={28} color={colors.textPrimary} />
          </Pressable>
          <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary }}>
            {title}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Search Bar */}
        <View style={{
          backgroundColor: colors.surface,
          marginHorizontal: 16,
          marginTop: 12,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
          flexDirection: 'row',
          alignItems: 'center',
        }}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            style={{ 
              flex: 1, 
              color: colors.textPrimary,
              fontSize: 16,
              paddingVertical: 4,
            }}
            placeholder={placeholder}
            placeholderTextColor={colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Countries List */}
        <ScrollView 
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          {filteredCountries.length > 0 ? (
            filteredCountries.map((country, index) => {
              const isSelected = selectedCountry === country.name || selectedCountry === country.code;
              
              return (
                <Animated.View key={country.code} entering={FadeInUp.delay(index * 20)}>
                  <Pressable
                    onPress={() => handleSelect(country)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 14,
                      paddingHorizontal: 16,
                      backgroundColor: colors.surface,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }}
                  >
                    <Text style={{ fontSize: 24, marginRight: 12 }}>
                      {country.flag}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ 
                        fontSize: 16, 
                        fontWeight: isSelected ? '600' : '400',
                        color: isSelected ? colors.primary : colors.textPrimary 
                      }}>
                        {country.name}
                      </Text>
                      <Text style={{ 
                        fontSize: 12, 
                        color: colors.textSecondary,
                        marginTop: 2
                      }}>
                        {country.code}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                    )}
                  </Pressable>
                </Animated.View>
              );
            })
          ) : (
            <View style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 60,
            }}>
              <Ionicons name="search-outline" size={48} color={colors.textTertiary} />
              <Text style={{ 
                marginTop: 16,
                fontSize: 16,
                color: colors.textTertiary 
              }}>
                No countries found
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

