import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useProfileStore } from '../state/stores/useProfileStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { Budget } from '../types';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface EditBudgetModalProps {
  visible: boolean;
  onClose: () => void;
  budgetId: string;
  selectedMode?: 'local' | 'home';
}

type CategoryType =
  | 'food'
  | 'transportation'
  | 'utilities'
  | 'entertainment'
  | 'shopping'
  | 'healthcare'
  | 'education'
  | 'rent'
  | 'groceries'
  | 'other';

const CATEGORY_KEYWORDS: Array<{
  value: CategoryType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { value: 'food', label: 'Food & Dining', icon: 'restaurant' },
  { value: 'transportation', label: 'Transportation', icon: 'car' },
  { value: 'utilities', label: 'Utilities', icon: 'flash' },
  { value: 'entertainment', label: 'Entertainment', icon: 'film' },
  { value: 'shopping', label: 'Shopping', icon: 'bag' },
  { value: 'healthcare', label: 'Healthcare', icon: 'medical' },
  { value: 'education', label: 'Education', icon: 'school' },
  { value: 'rent', label: 'Rent & Housing', icon: 'home' },
  { value: 'groceries', label: 'Groceries', icon: 'basket' },
  { value: 'other', label: 'Other', icon: 'ellipsis-horizontal' },
];

type PeriodType = 'daily' | 'weekly' | 'monthly';

const PERIODS: Array<{
  value: PeriodType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { value: 'daily', label: 'Daily', icon: 'calendar' },
  { value: 'weekly', label: 'Weekly', icon: 'calendar' },
  { value: 'monthly', label: 'Monthly', icon: 'calendar' },
];

const EditBudgetModal: React.FC<EditBudgetModalProps> = ({ 
  visible, 
  onClose, 
  budgetId,
  selectedMode = 'local'
}) => {
  const { currentUser, settings } = useProfileStore();
  const { budgets, updateBudget, deleteBudget } = usePersonalFinanceStore();
  const insets = useSafeAreaInsets();
  
  const budget = budgets.find(b => b.id === budgetId);
  const isDark = settings.theme === 'dark';

  const normalizeBudgetCategory = (raw?: string | null): CategoryType => {
    const value = raw ?? undefined;
    const allowed = CATEGORY_KEYWORDS.map((c) => c.value);
    return allowed.includes(value as CategoryType) ? (value as CategoryType) : 'food';
  };
  
  const [category, setCategory] = useState<CategoryType>(normalizeBudgetCategory(budget?.category));
  const [limit, setLimit] = useState(budget?.limit?.toString() || '');
  const [period, setPeriod] = useState<PeriodType>(budget?.period || 'monthly');
  const [alertThreshold, setAlertThreshold] = useState(budget?.alertThreshold?.toString() || '80');
  const [loading, setLoading] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [periodModalVisible, setPeriodModalVisible] = useState(false);

  useEffect(() => {
    if (budget) {
      setCategory(normalizeBudgetCategory(budget.category));
      setLimit(budget.limit?.toString() || '');
      setPeriod(budget.period);
      setAlertThreshold(budget.alertThreshold?.toString() || '80');
    }
  }, [budget]);

  // ✅ Back navigation warning for unsaved changes
  // Track initial values to detect changes
  const [initialValues, setInitialValues] = useState({
    category: normalizeBudgetCategory(budget?.category),
    limit: budget?.limit?.toString() || '',
    period: budget?.period || 'monthly',
    alertThreshold: budget?.alertThreshold?.toString() || '80',
  });

  useEffect(() => {
    if (budget) {
      setInitialValues({
        category: normalizeBudgetCategory(budget.category),
        limit: budget.limit?.toString() || '',
        period: budget.period,
        alertThreshold: budget.alertThreshold?.toString() || '80',
      });
    }
  }, [budget]);

  // ✅ Handle close with unsaved changes warning
  const handleClose = () => {
    const hasUnsavedChanges = 
      category !== initialValues.category ||
      limit !== initialValues.limit ||
      period !== initialValues.period ||
      alertThreshold !== initialValues.alertThreshold;

    if (hasUnsavedChanges && !loading) {
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to leave?',
        [
          {
            text: "Keep Editing",
            style: 'cancel',
            onPress: () => {},
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => onClose(),
          },
        ]
      );
    } else {
      onClose();
    }
  };

  const handleSave = async () => {
    if (!limit.trim()) {
      Alert.alert('Error', 'Please enter a budget limit');
      return;
    }

    const limitAmount = parseFloat(limit);
    const thresholdAmount = parseFloat(alertThreshold);

    if (isNaN(limitAmount) || limitAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid budget limit');
      return;
    }

    if (isNaN(thresholdAmount) || thresholdAmount < 0 || thresholdAmount > 100) {
      Alert.alert('Error', 'Alert threshold must be between 0 and 100');
      return;
    }

    setLoading(true);

    try {
      const updatedBudget: Partial<Budget> = {
        category,
        limit: limitAmount,
        period: period as 'daily' | 'weekly' | 'monthly',
        alertThreshold: thresholdAmount,
      };

      await updateBudget(budgetId, updatedBudget);
      
      Alert.alert(
        'Success!', 
        'Budget updated successfully',
        [{ text: 'OK', onPress: () => onClose() }]
      );
      
    } catch (error) {
      Alert.alert('Error', 'Failed to update budget. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Budget',
      `Are you sure you want to delete this ${budget?.category} budget?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteBudget(budgetId);
              Alert.alert('Success!', 'Budget deleted successfully', [
                { text: 'OK', onPress: () => onClose() }
              ]);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete budget. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleCancel = () => {
    onClose();
  };

  if (!budget) {
    return null;
  }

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
            <TopBar
              variant="modal"
              title="Edit Budget"
              onBackPress={handleClose}
              rightIcon="checkmark"
              onRightPress={!loading && limit.trim() ? handleSave : undefined}
            />
            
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
                backgroundColor: 'transparent',
                paddingBottom: 50,
                paddingHorizontal: 24,
              }}
              showsVerticalScrollIndicator={false}
              bounces={true}
              alwaysBounceVertical={true}
            >
              {/* Budget Limit */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Budget Limit *</Text>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: isDark ? '#374151' : '#FFFFFF',
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  paddingVertical: 16,
                  borderWidth: 1,
                  borderColor: isDark ? '#4B5563' : '#E5E7EB',
                }}>
                  <Text style={{
                    fontSize: 24,
                    fontWeight: '600',
                    color: isDark ? '#FFFFFF' : '#111827',
                    marginRight: 8,
                  }}>
                    $
                  </Text>
                  <TextInput
                    style={{
                      flex: 1,
                      fontSize: 24,
                      fontWeight: '600',
                      color: isDark ? '#FFFFFF' : '#111827',
                    }}
                    value={limit}
                    onChangeText={setLimit}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                  />
                </View>
              </View>

              {/* Category Selector */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Category</Text>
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
                    <Ionicons 
                      name={CATEGORY_KEYWORDS.find(c => c.value === category)?.icon || 'restaurant'} 
                      size={20} 
                      color={isDark ? '#FFFFFF' : '#111827'} 
                    />
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '500',
                      color: isDark ? '#FFFFFF' : '#111827',
                      marginLeft: 12,
                    }}>
                      {CATEGORY_KEYWORDS.find(c => c.value === category)?.label || 'Select Category'}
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
                        data={CATEGORY_KEYWORDS}
                        keyExtractor={item => item.value}
                        renderItem={({ item }) => (
                          <Pressable
                            onPress={() => {
                              setCategory(item.value);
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
                            <Ionicons name={item.icon} size={20} color={isDark ? '#FFFFFF' : '#111827'} />
                            <Text style={{
                              flex: 1,
                              fontSize: 16,
                              fontWeight: '500',
                              color: isDark ? '#FFFFFF' : '#111827',
                              marginLeft: 12,
                            }}>
                              {item.label}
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

              {/* Period Selector */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Budget Period</Text>
                <Pressable
                  onPress={() => setPeriodModalVisible(true)}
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
                    <Text style={{ fontSize: 20, marginRight: 12 }}>📅</Text>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '500',
                      color: isDark ? '#FFFFFF' : '#111827',
                    }}>
                      {PERIODS.find(p => p.value === period)?.label || 'Select Period'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                </Pressable>
                
                <Modal
                  visible={periodModalVisible}
                  transparent
                  animationType="slide"
                  onRequestClose={() => setPeriodModalVisible(false)}
                >
                  <Pressable 
                    style={{
                      flex: 1,
                      justifyContent: 'flex-end',
                      backgroundColor: 'rgba(0,0,0,0.5)',
                    }}
                    onPress={() => setPeriodModalVisible(false)}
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
                        Select Period
                      </Text>
                      <FlatList
                        data={PERIODS}
                        keyExtractor={item => item.value}
                        renderItem={({ item }) => (
                          <Pressable
                            onPress={() => {
                              setPeriod(item.value as 'daily' | 'weekly' | 'monthly');
                              setPeriodModalVisible(false);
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
                            <Text style={{ fontSize: 20, marginRight: 12 }}>📅</Text>
                            <Text style={{
                              flex: 1,
                              fontSize: 16,
                              fontWeight: '500',
                              color: isDark ? '#FFFFFF' : '#111827',
                            }}>
                              {item.label}
                            </Text>
                          </Pressable>
                        )}
                      />
                      <Pressable
                        onPress={() => setPeriodModalVisible(false)}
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

              {/* Alert Threshold */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Alert Threshold (%)</Text>
                <TextInput
                  style={{
                    backgroundColor: isDark ? '#374151' : '#FFFFFF',
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 16,
                    fontSize: 16,
                    color: isDark ? '#FFFFFF' : '#111827',
                    borderWidth: 1,
                    borderColor: isDark ? '#4B5563' : '#E5E7EB',
                  }}
                  value={alertThreshold}
                  onChangeText={setAlertThreshold}
                  placeholder="80"
                  keyboardType="numeric"
                  placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                />
              </View>

              {/* Budget Preview */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 8,
                }}>Budget Preview</Text>
                <View style={{
                  backgroundColor: isDark ? '#374151' : '#FFFFFF',
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: isDark ? '#4B5563' : '#E5E7EB',
                }}>
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? '#4B5563' : '#F3F4F6',
                  }}>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                      fontWeight: '500',
                    }}>Category:</Text>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#FFFFFF' : '#111827',
                      fontWeight: '600',
                    }}>
                      {CATEGORY_KEYWORDS.find(c => c.value === category)?.label || 'General'}
                    </Text>
                  </View>
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? '#4B5563' : '#F3F4F6',
                  }}>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                      fontWeight: '500',
                    }}>Limit:</Text>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#FFFFFF' : '#111827',
                      fontWeight: '600',
                    }}>
                      {limit ? `$${parseFloat(limit).toFixed(2)}` : '$0.00'}
                    </Text>
                  </View>
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                  }}>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#9CA3AF' : '#6B7280',
                      fontWeight: '500',
                    }}>Period:</Text>
                    <Text style={{
                      fontSize: 14,
                      color: isDark ? '#FFFFFF' : '#111827',
                      fontWeight: '600',
                    }}>
                      {PERIODS.find(p => p.value === period)?.label || 'Monthly'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Footer Buttons */}
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 16, marginBottom: 8 }}>
                <View style={{ flex: 1 }}>
                  <Pressable
                    onPress={handleCancel}
                    style={{
                      backgroundColor: isDark ? '#374151' : '#E5E7EB',
                      paddingVertical: 14,
                      borderRadius: 12,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: isDark ? '#FFFFFF' : '#111827' }}>Cancel</Text>
                  </Pressable>
                </View>
                <View style={{ flex: 1 }}>
                  <Pressable
                    onPress={handleSave}
                    disabled={loading || !limit.trim()}
                    style={{
                      backgroundColor: (loading || !limit.trim()) ? (isDark ? '#374151' : '#E5E7EB') : '#10B981',
                      opacity: (loading || !limit.trim()) ? 0.6 : 1,
                      paddingVertical: 14,
                      borderRadius: 12,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: (loading || !limit.trim()) ? (isDark ? '#9CA3AF' : '#6B7280') : '#FFFFFF' }}>{loading ? 'Saving...' : 'Save'}</Text>
                  </Pressable>
                </View>
              </View>
              <Pressable onPress={handleDelete} style={{ alignSelf: 'center', paddingVertical: 8 }}>
                <Text style={{ color: '#EF4444', fontSize: 13, fontWeight: '600' }}>Delete Budget</Text>
              </Pressable>
            </ScrollView>
          </LinearGradient>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export default EditBudgetModal; 