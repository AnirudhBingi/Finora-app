import React, { useState, useEffect, useRef } from 'react';

import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Dimensions,
  Animated,
  KeyboardAvoidingView,
  Platform,
  // Vibration, // Temporarily disabled
  Image,
  Modal,
  FlatList,
  SafeAreaView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { PersonalExpense, ExpenseCategory, IncomeCategory } from '../types';
import { LinearGradient } from 'expo-linear-gradient';
// import { PanGestureHandler, State } from 'react-native-gesture-handler';
// import ReanimatedAnimated, {
//   useSharedValue,
//   useAnimatedStyle,
//   withSpring,
//   withTiming,
//   runOnJS,
// } from 'react-native-reanimated';
// import * as Haptics from 'expo-haptics'; // Temporarily disabled
import * as ImagePicker from 'expo-image-picker';
import CurrencyService from '../services/CurrencyService';
import { useUIStore } from '../state/useUIStore';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width, height } = Dimensions.get('window');

// Revolutionary Categories with AI-powered smart suggestions
const EXPENSE_CATEGORIES = [
  { id: 'food', name: 'Food & Dining', icon: '🍽️', color: '#FF6B6B', keywords: ['restaurant', 'meal', 'lunch', 'dinner', 'food'] },
  { id: 'transportation', name: 'Transportation', icon: '🚗', color: '#4ECDC4', keywords: ['uber', 'taxi', 'gas', 'fuel', 'parking'] },
  { id: 'shopping', name: 'Shopping', icon: '🛒', color: '#45B7D1', keywords: ['amazon', 'store', 'clothes', 'buy', 'purchase'] },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬', color: '#96CEB4', keywords: ['movie', 'concert', 'game', 'netflix', 'spotify'] },
  { id: 'healthcare', name: 'Healthcare', icon: '🏥', color: '#FFEAA7', keywords: ['doctor', 'pharmacy', 'medicine', 'hospital'] },
  { id: 'education', name: 'Education', icon: '📚', color: '#DDA0DD', keywords: ['book', 'course', 'school', 'tuition'] },
  { id: 'utilities', name: 'Utilities', icon: '💡', color: '#98D8C8', keywords: ['electric', 'water', 'internet', 'phone'] },
  { id: 'groceries', name: 'Groceries', icon: '🥬', color: '#A8E6CF', keywords: ['grocery', 'supermarket', 'walmart', 'vegetables'] },
  { id: 'rent', name: 'Rent & Housing', icon: '🏠', color: '#FFB347', keywords: ['rent', 'mortgage', 'apartment', 'house'] },
  { id: 'subscriptions', name: 'Subscriptions', icon: '📱', color: '#87CEEB', keywords: ['netflix', 'spotify', 'gym', 'membership'] },
  { id: 'coffee', name: 'Coffee & Drinks', icon: '☕', color: '#8B4513', keywords: ['coffee', 'starbucks', 'drink', 'beverage'] },
  { id: 'gifts', name: 'Gifts', icon: '🎁', color: '#FF69B4', keywords: ['gift', 'birthday', 'anniversary', 'present'] },
  { id: 'travel', name: 'Travel', icon: '✈️', color: '#20B2AA', keywords: ['flight', 'hotel', 'vacation', 'trip'] },
  { id: 'personal_care', name: 'Personal Care', icon: '💄', color: '#FFC0CB', keywords: ['haircut', 'spa', 'beauty', 'cosmetics'] },
  { id: 'fitness', name: 'Fitness & Sports', icon: '💪', color: '#32CD32', keywords: ['gym', 'workout', 'sports', 'fitness'] },
  { id: 'other', name: 'Other', icon: '📦', color: '#B0C4DE', keywords: [] },
];

const INCOME_CATEGORIES = [
  { id: 'salary', name: 'Salary', icon: '💼', color: '#4ECDC4', keywords: ['salary', 'paycheck', 'work', 'job'] },
  { id: 'freelance', name: 'Freelance', icon: '💻', color: '#45B7D1', keywords: ['freelance', 'contract', 'project', 'gig'] },
  { id: 'part_time', name: 'Part-time', icon: '⏰', color: '#96CEB4', keywords: ['part-time', 'hourly', 'weekend'] },
  { id: 'family_support', name: 'Family Support', icon: '👨‍👩‍👧', color: '#FFEAA7', keywords: ['family', 'parents', 'support', 'allowance'] },
  { id: 'scholarship', name: 'Scholarship', icon: '🎓', color: '#DDA0DD', keywords: ['scholarship', 'grant', 'award', 'financial aid'] },
  { id: 'investment', name: 'Investment', icon: '📈', color: '#98D8C8', keywords: ['investment', 'dividend', 'stock', 'crypto'] },
  { id: 'bonus', name: 'Bonus', icon: '🎯', color: '#FFD700', keywords: ['bonus', 'commission', 'incentive', 'reward'] },
  { id: 'refund', name: 'Refund', icon: '💰', color: '#90EE90', keywords: ['refund', 'return', 'cashback', 'rebate'] },
  { id: 'side_hustle', name: 'Side Hustle', icon: '🚀', color: '#FF6347', keywords: ['side hustle', 'extra', 'additional', 'supplemental'] },
  { id: 'rental_income', name: 'Rental Income', icon: '🏘️', color: '#4682B4', keywords: ['rental', 'property', 'real estate', 'lease'] },
  { id: 'online_sales', name: 'Online Sales', icon: '🛍️', color: '#FF69B4', keywords: ['ebay', 'amazon', 'etsy', 'online'] },
  { id: 'tutoring', name: 'Tutoring', icon: '📝', color: '#20B2AA', keywords: ['tutoring', 'teaching', 'mentoring', 'education'] },
  { id: 'gig_work', name: 'Gig Work', icon: '🚗', color: '#FFA500', keywords: ['uber', 'lyft', 'doordash', 'delivery'] },
  { id: 'other', name: 'Other', icon: '💰', color: '#B0C4DE', keywords: [] },
];

// Revolutionary Quick Amount Suggestions
const QUICK_AMOUNTS = [5, 10, 20, 50, 100, 200, 500];

interface RevolutionaryPersonalFinanceModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: 'local' | 'home';
  initialType?: 'income' | 'expense';
  editExpense?: PersonalExpense; // For editing existing transactions
}

const RevolutionaryPersonalFinanceModal: React.FC<RevolutionaryPersonalFinanceModalProps> = ({ 
  visible, 
  onClose, 
  selectedMode = 'local',
  initialType = 'expense',
  editExpense
}) => {
  const { currentUser, settings } = useUserStore();
  const { addPersonalExpense, updatePersonalExpense } = useExpenseStore();
  const { showBanner } = useUIStore();
  
  const isDark = settings.theme === 'dark';

  // States
  const [selectedType, setSelectedType] = useState<'income' | 'expense'>(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(selectedType === 'income' ? 'salary' : 'food');
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  
  // Animations
  // const translateY = useSharedValue(height);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const categories = selectedType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  
  // Currency setup
  const localCurrency = { code: 'USD', symbol: '$' };
  const homeCurrency = { code: 'INR', symbol: '₹' };
  const currentCurrency = selectedMode === 'local' ? localCurrency : homeCurrency;
  const isHomeCountry = selectedMode === 'home';

  useEffect(() => {
    // Initialize animation
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 50,
      friction: 7,
    }).start();
  }, []);

  useEffect(() => {
    // Update categories when type changes
    setCategory(selectedType === 'income' ? 'salary' : 'food');
  }, [selectedType]);

  // Populate form when editing existing transaction
  useEffect(() => {
    if (editExpense) {
      setSelectedType(editExpense.type);
      setTitle(editExpense.title);
      setAmount(editExpense.amount.toString());
      setDescription(editExpense.description || '');
      setCategory(editExpense.category);
      setHasUnsavedChanges(false); // Reset since we're loading existing data
    }
  }, [editExpense]);

  // AI-Powered Smart Category Suggestion
  useEffect(() => {
    if (title.length > 2) {
      const suggestions = categories.filter(cat => 
        cat.keywords.some(keyword => 
          title.toLowerCase().includes(keyword.toLowerCase())
        )
      );
      
      if (suggestions.length > 0 && suggestions[0].id !== category) {
        setCategory(suggestions[0].id);
        // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // Temporarily disabled
      }
    }
  }, [title, categories]);

  // Track unsaved changes
  useEffect(() => {
    const hasData = title.trim() !== '' || amount.trim() !== '' || description.trim() !== '';
    setHasUnsavedChanges(hasData);
  }, [title, amount, description]);

  // Handle unsaved changes warning
  const handleClose = () => {
    if (hasUnsavedChanges) {
      try {
        useUIStore.getState().showConfirm({
          title: "Discard changes?",
          message: "You have unsaved changes.",
          variant: "destructive",
          confirmText: "Discard",
          cancelText: "Keep Editing",
          onConfirm: () => onClose(),
        });
      } catch {
        onClose();
      }
    } else {
      onClose();
    }
  };

  // Revolutionary Quick Actions


  const handleQuickExpense = () => {
    setSelectedType('expense');
    setCategory('food');
    // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); // Temporarily disabled
  };

  const handleQuickIncome = () => {
    setSelectedType('income');
    setCategory('salary');
    // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); // Temporarily disabled
  };



  const handlePhotoCapture = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedPhoto(result.assets[0].uri);
        // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); // Temporarily disabled
      }
    } catch (error) {
      console.error('Error selecting photo:', error);
      try { useUIStore.getState().showBanner({ type: "error", message: "Could not select photo. Please try again." }); } catch {}
    }
  };

  const handleQuickAmount = (quickAmount: number) => {
    setAmount(quickAmount.toString());
    // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // Temporarily disabled
  };

  const handleSave = async () => {
    if (!title.trim() || !amount.trim() || parseFloat(amount) <= 0) {
      try { useUIStore.getState().showBanner({ type: "error", message: "Please fill in title and amount" }); } catch {}
      return;
    }

    if (!currentUser?.id) {
      try { useUIStore.getState().showBanner({ type: "warning", message: "Sign in required to save transactions" }); } catch {}
      return;
    }

    // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); // Temporarily disabled

    try {
      let lockedExchangeRate: number | undefined;
      if (currentCurrency.code !== 'USD') {
        try {
          const currencyService = CurrencyService.getInstance();
          lockedExchangeRate = await currencyService.getExchangeRate(currentCurrency.code, 'USD');
        } catch (currencyError) {
          console.warn('Could not fetch exchange rate, will use without locked rate');
        }
      }

      if (editExpense) {
        // Update existing transaction
        const updatedExpense: PersonalExpense = {
          ...editExpense,
          title: title.trim(),
          amount: parseFloat(amount),
          currency: currentCurrency.code,
          category: category as ExpenseCategory | IncomeCategory,
          type: selectedType,
          description: description.trim(),
          isHomeCountry,
          lockedExchangeRate,
        };

        updatePersonalExpense(editExpense.id, updatedExpense);
        try { useUIStore.getState().showBanner({ type: "success", message: "Transaction updated successfully" }); } catch {}
        onClose();
      } else {
        // Create new transaction
        const expense: PersonalExpense = {
          id: Date.now().toString(),
          title: title.trim(),
          amount: parseFloat(amount),
          currency: currentCurrency.code,
          category: category as ExpenseCategory | IncomeCategory,
          type: selectedType,
          date: new Date(),
          description: description.trim(),
          isHomeCountry,
          userId: currentUser.id,
          createdAt: new Date(),
          lockedExchangeRate,
        };

        addPersonalExpense(expense);
        try { useUIStore.getState().showBanner({ type: "success", message: "Transaction added" }); } catch {}
        onClose();
      }
      
    } catch (error) {
      console.error('Error saving expense:', error);
      try { useUIStore.getState().showBanner({ type: "error", message: "Failed to save transaction. Please try again." }); } catch {}
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={{
        flex: 1,
        backgroundColor: isDark ? '#111827' : '#FFFFFF'
      }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <LinearGradient
            colors={isDark ? ['#1F2937', '#111827'] : ['#FFFFFF', '#F9FAFB']}
            style={{
              flex: 1,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 24,
              backgroundColor: isDark ? '#111827' : '#FFFFFF',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 8,
            }}
          >
            {/* Header */}
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 20,
              paddingVertical: 15,
              borderBottomWidth: 1,
              borderBottomColor: isDark ? '#374151' : '#E5E7EB',
            }}>
              <Pressable
                onPress={handleClose}
                style={{
                  padding: 8,
                  borderRadius: 8,
                  backgroundColor: isDark ? '#374151' : '#F3F4F6',
                }}
              >
                <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
              </Pressable>
              <Text style={{
                fontSize: 18,
                fontWeight: '600',
                color: isDark ? '#FFFFFF' : '#111827',
              }}>{editExpense ? 'Edit Transaction' : (selectedType === 'income' ? 'Add Income' : 'Add Expense')}</Text>
              <Pressable
                onPress={handleSave}
                disabled={!title.trim() || !amount.trim() || parseFloat(amount) <= 0}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: (!title.trim() || !amount.trim() || parseFloat(amount) <= 0)
                    ? (isDark ? '#374151' : '#E5E7EB')
                    : (selectedType === 'income' ? '#10B981' : '#EF4444'),
                  opacity: (!title.trim() || !amount.trim() || parseFloat(amount) <= 0) ? 0.5 : 1,
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: (!title.trim() || !amount.trim() || parseFloat(amount) <= 0)
                    ? (isDark ? '#9CA3AF' : '#6B7280')
                    : 'white',
                }}>
                  {editExpense ? 'Save' : (selectedType === 'income' ? 'Add' : 'Add')}
                </Text>
              </Pressable>
            </View>
            
            {/* Pull to close indicator */}
            <View style={{
              alignItems: 'center',
              marginTop: 8,
            }}>
              <View style={{
                width: 40,
                height: 4,
                backgroundColor: isDark ? '#4B5563' : '#D1D5DB',
                borderRadius: 2,
              }} />
            </View>

                <ScrollView 
                  style={{ flex: 1 }} 
                  contentContainerStyle={{ 
                    paddingBottom: 50,
                  }}
                  showsVerticalScrollIndicator={false}
                  bounces={true}
                  alwaysBounceVertical={true}
                >
                  <View style={{ paddingHorizontal: 24 }}>
                  
                  {/* Type Selector */}
                  <View style={{ flexDirection: 'row', marginBottom: 24 }}>
                    <Pressable
                      onPress={() => setSelectedType('expense')}
                      style={{
                        flex: 1,
                        paddingVertical: 16,
                        paddingHorizontal: 20,
                        borderRadius: 16,
                        marginRight: 8,
                        backgroundColor: selectedType === 'expense' ? '#EF4444' : (isDark ? '#374151' : '#F3F4F6'),
                      }}
                    >
                      <Text style={{
                        textAlign: 'center',
                        fontSize: 16,
                        fontWeight: '600',
                        color: selectedType === 'expense' ? '#FFFFFF' : (isDark ? '#FFFFFF' : '#111827'),
                      }}>
                        💸 Expense
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setSelectedType('income')}
                      style={{
                        flex: 1,
                        paddingVertical: 16,
                        paddingHorizontal: 20,
                        borderRadius: 16,
                        marginLeft: 8,
                        backgroundColor: selectedType === 'income' ? '#10B981' : (isDark ? '#374151' : '#F3F4F6'),
                      }}
                    >
                      <Text style={{
                        textAlign: 'center',
                        fontSize: 16,
                        fontWeight: '600',
                        color: selectedType === 'income' ? '#FFFFFF' : (isDark ? '#FFFFFF' : '#111827'),
                      }}>
                        💰 Income
                      </Text>
                    </Pressable>
                  </View>

                  {/* Title Input */}
                  <View style={{ marginBottom: 24 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginBottom: 8,
                    }}>
                      What's this for?
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: isDark ? '#374151' : '#FFFFFF',
                        borderRadius: 16,
                        padding: 16,
                        fontSize: 16,
                        color: isDark ? '#FFFFFF' : '#111827',
                        borderWidth: 1,
                        borderColor: isDark ? '#4B5563' : '#E5E7EB',
                      }}
                      placeholder="e.g., Coffee with friends"
                      placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                      value={title}
                      onChangeText={setTitle}
                    />
                  </View>

                  {/* Amount Input with Quick Suggestions */}
                  <View style={{ marginBottom: 24 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginBottom: 8,
                    }}>
                      How much?
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                      <Text style={{
                        fontSize: 24,
                        fontWeight: 'bold',
                        color: isDark ? '#FFFFFF' : '#111827',
                        marginRight: 8,
                      }}>
                        {currentCurrency.symbol}
                      </Text>
                      <TextInput
                        style={{
                          flex: 1,
                          backgroundColor: isDark ? '#374151' : '#FFFFFF',
                          borderRadius: 16,
                          padding: 16,
                          fontSize: 20,
                          fontWeight: '600',
                          color: isDark ? '#FFFFFF' : '#111827',
                          borderWidth: 1,
                          borderColor: isDark ? '#4B5563' : '#E5E7EB',
                        }}
                        placeholder="0.00"
                        placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                        value={amount}
                        onChangeText={setAmount}
                        keyboardType="numeric"
                      />
                    </View>
                    
                    {/* Quick Amount Buttons */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {QUICK_AMOUNTS.map((quickAmount) => (
                          <Pressable
                            key={quickAmount}
                            onPress={() => handleQuickAmount(quickAmount)}
                            style={{
                              paddingVertical: 8,
                              paddingHorizontal: 16,
                              borderRadius: 20,
                              backgroundColor: isDark ? '#4B5563' : '#F3F4F6',
                              borderWidth: 1,
                              borderColor: isDark ? '#6B7280' : '#E5E7EB',
                            }}
                          >
                            <Text style={{
                              fontSize: 14,
                              fontWeight: '500',
                              color: isDark ? '#FFFFFF' : '#111827',
                            }}>
                              {currentCurrency.symbol}{quickAmount}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </ScrollView>
                  </View>

                  {/* Category Selector - Modal Style */}
                  <View style={{ marginBottom: 24 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginBottom: 12,
                    }}>
                      Category
                    </Text>
                    <Pressable
                      onPress={() => setCategoryModalVisible(true)}
                      style={{
                        backgroundColor: isDark ? '#374151' : '#FFFFFF',
                        borderRadius: 16,
                        padding: 16,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderWidth: 1,
                        borderColor: isDark ? '#4B5563' : '#E5E7EB',
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{ fontSize: 20, marginRight: 12 }}>
                          {categories.find(c => c.id === category)?.icon}
                        </Text>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '500',
                          color: isDark ? '#FFFFFF' : '#111827',
                        }}>
                          {categories.find(c => c.id === category)?.name || 'Select Category'}
                        </Text>
                      </View>
                      <Ionicons name="chevron-down" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                    </Pressable>
                    
                    <Modal
                      visible={categoryModalVisible}
                      transparent
                      animationType="slide"
                      onRequestClose={() => setCategoryModalVisible(false)}
                    >
                      <Pressable 
                        style={{
                          flex: 1,
                          justifyContent: 'flex-end',
                          backgroundColor: 'rgba(0,0,0,0.5)',
                        }}
                        onPress={() => setCategoryModalVisible(false)}
                      >
                        <Pressable 
                          style={{
                            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                            borderTopLeftRadius: 20,
                            borderTopRightRadius: 20,
                            padding: 20,
                            maxHeight: 400,
                          }}
                          onPress={(e) => e.stopPropagation()}
                        >
                          <Text style={{
                            fontSize: 18,
                            fontWeight: '600',
                            marginBottom: 16,
                            color: isDark ? '#FFFFFF' : '#111827',
                          }}>
                            Select Category
                          </Text>
                          <FlatList
                            data={categories}
                            keyExtractor={item => item.id}
                            renderItem={({ item }) => (
                              <Pressable
                                onPress={() => {
                                  setCategory(item.id);
                                  setCategoryModalVisible(false);
                                }}
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  paddingVertical: 14,
                                  paddingHorizontal: 4,
                                  borderBottomWidth: 1,
                                  borderBottomColor: isDark ? '#374151' : '#F3F4F6',
                                }}
                              >
                                <Text style={{ fontSize: 20, marginRight: 12 }}>{item.icon}</Text>
                                <Text style={{
                                  flex: 1,
                                  fontSize: 16,
                                  fontWeight: '500',
                                  color: isDark ? '#FFFFFF' : '#111827',
                                }}>
                                  {item.name}
                                </Text>
                              </Pressable>
                            )}
                          />
                          <Pressable
                            onPress={() => setCategoryModalVisible(false)}
                            style={{
                              marginTop: 16,
                              padding: 12,
                              alignItems: 'center',
                            }}
                          >
                            <Text style={{
                              fontSize: 16,
                              fontWeight: '500',
                              color: isDark ? '#9CA3AF' : '#6B7280',
                            }}>
                              Cancel
                            </Text>
                          </Pressable>
                        </Pressable>
                      </Pressable>
                    </Modal>
                  </View>

                  {/* Photo Attachment */}
                  <View style={{ marginBottom: 24 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginBottom: 8,
                    }}>
                      Attach Receipt (Optional)
                    </Text>
                    <Pressable
                      onPress={handlePhotoCapture}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: 16,
                        borderRadius: 16,
                        backgroundColor: isDark ? '#374151' : '#F3F4F6',
                        borderWidth: 1,
                        borderColor: isDark ? '#4B5563' : '#E5E7EB',
                        borderStyle: 'dashed',
                      }}
                    >
                      <Ionicons name="camera" size={24} color={isDark ? '#9CA3AF' : '#6B7280'} />
                      <Text style={{
                        marginLeft: 12,
                        fontSize: 16,
                        color: isDark ? '#9CA3AF' : '#6B7280',
                      }}>
                        {selectedPhoto ? 'Photo attached' : 'Take or select photo'}
                      </Text>
                    </Pressable>
                  </View>

                  {/* Description */}
                  <View style={{ marginBottom: 24 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginBottom: 8,
                    }}>
                      Notes (Optional)
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: isDark ? '#374151' : '#FFFFFF',
                        borderRadius: 16,
                        padding: 16,
                        fontSize: 16,
                        color: isDark ? '#FFFFFF' : '#111827',
                        borderWidth: 1,
                        borderColor: isDark ? '#4B5563' : '#E5E7EB',
                        height: 80,
                        textAlignVertical: 'top',
                      }}
                      placeholder="Add any notes..."
                      placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                      value={description}
                      onChangeText={setDescription}
                      multiline
                    />
                  </View>
                </View>
              </ScrollView>
            </LinearGradient>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    );
  }

export default RevolutionaryPersonalFinanceModal;