import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp } from 'react-native-reanimated';
import type { CurrencySelectionScreenNavigationProp } from '../types/navigation';

interface Currency {
  code: string;
  name: string;
  symbol: string;
  flag: string;
  region: string;
}

const CURRENCIES: Currency[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸', region: 'United States' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺', region: 'European Union' },
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧', region: 'United Kingdom' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', flag: '🇯🇵', region: 'Japan' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', flag: '🇦🇺', region: 'Australia' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', flag: '🇨🇦', region: 'Canada' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', flag: '🇨🇭', region: 'Switzerland' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', flag: '🇨🇳', region: 'China' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', flag: '🇮🇳', region: 'India' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩', flag: '🇰🇷', region: 'South Korea' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', flag: '🇸🇬', region: 'Singapore' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$', flag: '🇭🇰', region: 'Hong Kong' },
  { code: 'MXN', name: 'Mexican Peso', symbol: '$', flag: '🇲🇽', region: 'Mexico' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', flag: '🇧🇷', region: 'Brazil' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', flag: '🇿🇦', region: 'South Africa' },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽', flag: '🇷🇺', region: 'Russia' },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺', flag: '🇹🇷', region: 'Turkey' },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł', flag: '🇵🇱', region: 'Poland' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr', flag: '🇸🇪', region: 'Sweden' },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr', flag: '🇳🇴', region: 'Norway' }
];

export default function CurrencySelectionScreen() {
  const navigation = useNavigation<CurrencySelectionScreenNavigationProp>();
  const { colors } = useTheme();
  const { settings } = useProfileStore();
  
  const [selectedMode, setSelectedMode] = useState<'local' | 'home'>('local');
  const [expandedSections, setExpandedSections] = useState({
    mode: true,
    currencies: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleCurrencySelect = (currency: Currency) => {
    // Navigate to personal finance with selected currency and mode
    navigation.navigate('PersonalFinance', { 
      selectedMode, 
      initialType: 'expense'
    });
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
      <TopBar
        variant="screen"
        title="💰 Personal Finance"
        subtitle="Choose your location and currency"
      />

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 16, paddingTop: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Mode Selection */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 0 }}>
          <CollapsibleSectionHeader
            title="Select Finance Mode"
            subtitle="Choose between local or home country expenses"
            icon="location"
            isExpanded={expandedSections.mode}
            onToggle={() => toggleSection('mode')}
            color="#3B82F6"
          />
          
          {expandedSections.mode && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable
                  onPress={() => setSelectedMode('local')}
                  style={{
                    flex: 1,
                    padding: 20,
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: selectedMode === 'local' ? colors.primary : colors.border,
                    backgroundColor: selectedMode === 'local' ? colors.primary + '20' : colors.surfaceVariant,
                    alignItems: 'center'
                  }}
                >
                  <Ionicons 
                    name="location" 
                    size={32} 
                    color={selectedMode === 'local' ? colors.primary : colors.textSecondary} 
                  />
                  <Text style={{
                    marginTop: 12,
                    fontSize: 16,
                    fontWeight: '600',
                    color: selectedMode === 'local' ? colors.primary : colors.textSecondary,
                    textAlign: 'center'
                  }}>
                    🏠 Local Expenses
                  </Text>
                  <Text style={{
                    marginTop: 4,
                    fontSize: 12,
                    color: colors.textTertiary,
                    textAlign: 'center'
                  }}>
                    Where you live now
                  </Text>
                </Pressable>
                
                <Pressable
                  onPress={() => setSelectedMode('home')}
                  style={{
                    flex: 1,
                    padding: 20,
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: selectedMode === 'home' ? '#10B981' : colors.border,
                    backgroundColor: selectedMode === 'home' ? '#10B981' + '20' : colors.surfaceVariant,
                    alignItems: 'center'
                  }}
                >
                  <Ionicons 
                    name="home" 
                    size={32} 
                    color={selectedMode === 'home' ? '#10B981' : colors.textSecondary} 
                  />
                  <Text style={{
                    marginTop: 12,
                    fontSize: 16,
                    fontWeight: '600',
                    color: selectedMode === 'home' ? '#10B981' : colors.textSecondary,
                    textAlign: 'center'
                  }}>
                    🏡 Home Country
                  </Text>
                  <Text style={{
                    marginTop: 4,
                    fontSize: 12,
                    color: colors.textTertiary,
                    textAlign: 'center'
                  }}>
                    Your original country
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Currency Selection */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Choose Currency"
            subtitle={`${CURRENCIES.length} currencies available for ${selectedMode === 'local' ? 'local' : 'home country'} finances`}
            icon="card"
            isExpanded={expandedSections.currencies}
            onToggle={() => toggleSection('currencies')}
            color="#10B981"
          />
          
          {expandedSections.currencies && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              {CURRENCIES.map(currency => (
                <Pressable
                  key={currency.code}
                  onPress={() => handleCurrencySelect(currency)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 16,
                    borderRadius: 12,
                    marginBottom: 8,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border
                  }}
                >
                  <Text style={{ fontSize: 24, marginRight: 12 }}>
                    {currency.flag}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 16, 
                      fontWeight: '600',
                      color: colors.textPrimary 
                    }}>
                      {currency.name}
                    </Text>
                    <Text style={{ 
                      fontSize: 12, 
                      color: colors.textSecondary
                    }}>
                      {currency.region} • {currency.code}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ 
                      fontSize: 18, 
                      fontWeight: 'bold',
                      color: selectedMode === 'local' ? colors.primary : '#10B981'
                    }}>
                      {currency.symbol}
                    </Text>
                    <Text style={{ 
                      fontSize: 10, 
                      color: colors.textTertiary
                    }}>
                      {currency.code}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}