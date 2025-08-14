import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { getCurrencySymbol, getCurrencyForMode } from '../utils/currencyUtils';
import { PersonalExpense } from '../types';
import { useUIStore } from '../state/useUIStore';

const { width, height } = Dimensions.get('window');

interface AddIncomeModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: 'local' | 'home';
}

const AddIncomeModal: React.FC<AddIncomeModalProps> = ({ visible, onClose, selectedMode = 'local' }) => {
  const { addPersonalExpense } = useExpenseStore();
  const { currentUser, settings } = useUserStore();
  
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<'salary' | 'freelance' | 'part_time' | 'family_support' | 'scholarship' | 'investment' | 'other'>('salary');
  const [description, setDescription] = useState('');
  const [date] = useState(new Date());
  const [loading, setLoading] = useState(false);

  const categories = [
    { value: 'salary', label: '💰 Salary' },
    { value: 'freelance', label: '💼 Freelance' },
    { value: 'part_time', label: '⏰ Part-time' },
    { value: 'family_support', label: '👨‍👩‍👧‍👦 Family Support' },
    { value: 'scholarship', label: '🎓 Scholarship' },
    { value: 'investment', label: '📈 Investment' },
    { value: 'other', label: '📦 Other' },
  ];

  const handleSubmit = async () => {
    if (!title.trim() || !amount.trim()) {
      try { useUIStore.getState().showBanner({ type: "error", message: "Please fill in all required fields" }); } catch {}
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      try { useUIStore.getState().showBanner({ type: "error", message: "Please enter a valid amount" }); } catch {}
      return;
    }

    if (!currentUser?.id) { try { useUIStore.getState().showBanner({ type: "warning", message: "Sign in to add income" }); } catch {} return; }
    setLoading(true);
    try {
      const now = new Date();
      const newIncome: PersonalExpense = {
        id: Date.now().toString(),
        title: title.trim(),
        amount: numAmount,
        category,
        description: description.trim(),
        currency: getCurrencyForMode(selectedMode, settings.primaryCurrency, settings.homeCurrency),
        isHomeCountry: selectedMode === 'home',
        userId: currentUser.id,
        createdAt: now,
        type: 'income',
        date: now,
      };

      await addPersonalExpense(newIncome);
      
      try { useUIStore.getState().showBanner({ type: "success", message: "Income added successfully" }); } catch {}
      onClose();
    } catch (error) {
      console.error('Error adding income:', error);
      try { useUIStore.getState().showBanner({ type: "error", message: "Failed to add income. Please try again." }); } catch {}
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setTitle('');
    setAmount('');
    setCategory('salary');
    setDescription('');
  };

  const handleCancel = () => {
    if (title.trim() || amount.trim() || description.trim()) {
      try {
        useUIStore.getState().showConfirm({
          title: "Discard Changes?",
          message: "You have unsaved changes. Are you sure you want to discard them?",
          variant: "destructive",
          confirmText: "Discard",
          cancelText: "Keep Editing",
          onConfirm: () => { handleReset(); onClose(); }
        });
      } catch {
        onClose();
      }
    } else {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={handleCancel} style={styles.headerButton}>
              <Ionicons name="close" size={24} color="#666" />
            </Pressable>
            <Text style={styles.headerTitle}>Add Income</Text>
            <Pressable 
              onPress={handleSubmit} 
              style={[styles.headerButton, loading && styles.headerButtonDisabled]}
              disabled={loading}
            >
              {loading ? (
                <Text style={styles.saveButtonText}>Saving...</Text>
              ) : (
                <Text style={styles.saveButtonText}>Save</Text>
              )}
            </Pressable>
          </View>

          <ScrollView 
            style={styles.content} 
            contentContainerStyle={{ 
              paddingBottom: 50,
            }}
            showsVerticalScrollIndicator={false}
            bounces={true}
            alwaysBounceVertical={true}
          >
            {/* Amount Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Amount</Text>
              <View style={styles.amountContainer}>
                <Text style={styles.currencySymbol}>
                  {getCurrencySymbol(getCurrencyForMode(selectedMode, settings.primaryCurrency, settings.homeCurrency))}
                </Text>
                <TextInput
                  style={styles.amountInput}
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  placeholderTextColor="#999"
                />
              </View>
            </View>

            {/* Title Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Title *</Text>
              <TextInput
                style={styles.textInput}
                value={title}
                onChangeText={setTitle}
                placeholder="What income did you receive?"
                placeholderTextColor="#999"
              />
            </View>

            {/* Category Picker */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Category</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={category}
                  onValueChange={setCategory}
                  style={styles.picker}
                  itemStyle={styles.pickerItem}
                >
                  {categories.map((cat) => (
                    <Picker.Item
                      key={cat.value}
                      label={cat.label}
                      value={cat.value}
                    />
                  ))}
                </Picker>
              </View>
            </View>

            {/* Description Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description (Optional)</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Add more details about this income..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            {/* Date Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Date</Text>
              <View style={styles.dateContainer}>
                <Ionicons name="calendar" size={20} color="#666" />
                <Text style={styles.dateText}>
                  {date.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  headerButton: {
    padding: 8,
  },
  headerButtonDisabled: {
    opacity: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
  },
  textInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e9ecef',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  picker: {
    height: 50,
    fontSize: 16,
    fontWeight: '500',
  },
  pickerItem: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  dateText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 8,
  },
});

export default AddIncomeModal; 