/**
 * Interactive Receipt Editor Component
 * 
 * Provides user-friendly interface for:
 * - Reviewing OCR results
 * - Editing extracted data
 * - Adding missing items
 * - Correcting amounts
 * - Validating final data
 * 
 * Features:
 * - Confidence indicators
 * - Smart suggestions
 * - Real-time validation
 * - Undo/redo functionality
 * - Save draft capability
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useTheme } from '../context/ThemeContext';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import { UniversalReceiptData, UniversalReceiptItem } from '../services/UniversalReceiptParser';

interface InteractiveReceiptEditorProps {
  receiptData: UniversalReceiptData;
  onSave: (data: UniversalReceiptData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export default function InteractiveReceiptEditor({
  receiptData,
  onSave,
  onCancel,
  isLoading = false,
}: InteractiveReceiptEditorProps) {
  const { colors, isDark } = useTheme();
  const [editedData, setEditedData] = useState<UniversalReceiptData>(receiptData);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState<string | null>(null);

  // Update edited data when receiptData changes
  useEffect(() => {
    setEditedData(receiptData);
  }, [receiptData]);

  const handleFieldEdit = (field: string, value: any) => {
    setEditedData(prev => ({
      ...prev,
      [field]: {
        ...prev[field as keyof UniversalReceiptData],
        value,
        isUserEdited: true,
      },
    }));
  };

  const handleItemEdit = (itemId: string, field: string, value: any) => {
    setEditedData(prev => ({
      ...prev,
      items: prev.items.map(item =>
        item.id === itemId
          ? {
              ...item,
              [field]: {
                ...item[field as keyof UniversalReceiptItem],
                value,
                isUserEdited: true,
              },
            }
          : item
      ),
    }));
  };

  const addNewItem = () => {
    const newItem: UniversalReceiptItem = {
      id: `item-${Date.now()}`,
      name: {
        value: '',
        confidence: 100,
        suggestions: [],
      },
      price: {
        value: 0,
        confidence: 100,
        suggestions: [],
      },
      quantity: {
        value: 1,
        confidence: 100,
      },
      category: {
        value: 'other',
        confidence: 100,
        suggestions: [],
      },
      lineNumber: editedData.items.length,
      isUserAdded: true,
    };

    setEditedData(prev => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  const removeItem = (itemId: string) => {
    Alert.alert(
      'Remove Item',
      'Are you sure you want to remove this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setEditedData(prev => ({
              ...prev,
              items: prev.items.filter(item => item.id !== itemId),
            }));
          },
        },
      ]
    );
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return colors.success;
    if (confidence >= 60) return colors.warning;
    return colors.error;
  };

  const getConfidenceIcon = (confidence: number) => {
    if (confidence >= 80) return 'checkmark-circle';
    if (confidence >= 60) return 'warning';
    return 'alert-circle';
  };

  const renderFieldEditor = (
    label: string,
    field: string,
    value: any,
    confidence: number,
    suggestions: any[] = [],
    type: 'text' | 'number' | 'date' = 'text'
  ) => {
    const isActive = activeField === field;
    const hasSuggestions = suggestions.length > 0;

    return (
      <BoldCard key={field} style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>
            {label}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons
              name={getConfidenceIcon(confidence)}
              size={16}
              color={getConfidenceColor(confidence)}
              style={{ marginRight: 4 }}
            />
            <Text style={{ color: getConfidenceColor(confidence), fontSize: 12 }}>
              {confidence}%
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => setActiveField(isActive ? null : field)}
          style={{
            borderWidth: 1,
            borderColor: isActive ? colors.primary : colors.border,
            borderRadius: 8,
            padding: 12,
            backgroundColor: isActive ? colors.background : 'transparent',
          }}
        >
          <Text style={{ color: colors.text, fontSize: 16 }}>
            {type === 'date' ? format(value, 'MMM dd, yyyy') : String(value)}
          </Text>
        </TouchableOpacity>

        {isActive && (
          <View style={{ marginTop: 8 }}>
            {type === 'text' && (
              <TextInput
                value={String(value)}
                onChangeText={(text) => handleFieldEdit(field, text)}
                style={{
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 8,
                  padding: 12,
                  color: colors.text,
                  backgroundColor: colors.background,
                }}
                placeholder={`Enter ${label.toLowerCase()}`}
                placeholderTextColor={colors.textSecondary}
              />
            )}
            
            {type === 'number' && (
              <TextInput
                value={String(value)}
                onChangeText={(text) => handleFieldEdit(field, parseFloat(text) || 0)}
                keyboardType="numeric"
                style={{
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 8,
                  padding: 12,
                  color: colors.text,
                  backgroundColor: colors.background,
                }}
                placeholder={`Enter ${label.toLowerCase()}`}
                placeholderTextColor={colors.textSecondary}
              />
            )}

            {hasSuggestions && (
              <View style={{ marginTop: 8 }}>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 4 }}>
                  Suggestions:
                </Text>
                {suggestions.slice(0, 3).map((suggestion, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => handleFieldEdit(field, suggestion)}
                    style={{
                      padding: 8,
                      backgroundColor: colors.background,
                      borderRadius: 4,
                      marginBottom: 4,
                    }}
                  >
                    <Text style={{ color: colors.text }}>
                      {type === 'date' ? format(suggestion, 'MMM dd, yyyy') : String(suggestion)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
      </BoldCard>
    );
  };

  const renderItemEditor = (item: UniversalReceiptItem) => {
    const isUserAdded = item.isUserAdded;
    const isUserEdited = item.isUserEdited;

    return (
      <BoldCard key={item.id} style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600', flex: 1 }}>
            Item {editedData.items.indexOf(item) + 1}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {isUserAdded && (
              <Ionicons name="add-circle" size={16} color={colors.success} style={{ marginRight: 4 }} />
            )}
            {isUserEdited && (
              <Ionicons name="create" size={16} color={colors.warning} style={{ marginRight: 4 }} />
            )}
            <TouchableOpacity onPress={() => removeItem(item.id)}>
              <Ionicons name="trash" size={16} color={colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ flexDirection: 'row', marginBottom: 8 }}>
          <View style={{ flex: 2, marginRight: 8 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 4 }}>
              Name
            </Text>
            <TextInput
              value={item.name.value}
              onChangeText={(text) => handleItemEdit(item.id, 'name', text)}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 6,
                padding: 8,
                color: colors.text,
                backgroundColor: colors.background,
              }}
              placeholder="Item name"
              placeholderTextColor={colors.textSecondary}
            />
          </View>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 4 }}>
              Qty
            </Text>
            <TextInput
              value={String(item.quantity.value)}
              onChangeText={(text) => handleItemEdit(item.id, 'quantity', parseInt(text) || 1)}
              keyboardType="numeric"
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 6,
                padding: 8,
                color: colors.text,
                backgroundColor: colors.background,
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 4 }}>
              Price
            </Text>
            <TextInput
              value={String(item.price.value)}
              onChangeText={(text) => handleItemEdit(item.id, 'price', parseFloat(text) || 0)}
              keyboardType="numeric"
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 6,
                padding: 8,
                color: colors.text,
                backgroundColor: colors.background,
              }}
            />
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: colors.textSecondary, fontSize: 12, marginRight: 8 }}>
            Category:
          </Text>
          <Text style={{ color: colors.text, fontSize: 12 }}>
            {item.category.value}
          </Text>
        </View>
      </BoldCard>
    );
  };

  const calculateTotal = () => {
    return editedData.items.reduce((sum, item) => sum + (item.price.value * item.quantity.value), 0);
  };

  const validateData = () => {
    const errors: string[] = [];

    if (!editedData.merchant.value || editedData.merchant.value === 'Unknown Store') {
      errors.push('Please enter a merchant name');
    }

    if (editedData.total.value <= 0) {
      errors.push('Please enter a valid total amount');
    }

    if (editedData.items.length === 0) {
      errors.push('Please add at least one item');
    }

    const calculatedTotal = calculateTotal();
    if (Math.abs(calculatedTotal - editedData.total.value) > 0.01) {
      errors.push(`Total mismatch: calculated ${calculatedTotal.toFixed(2)} vs entered ${editedData.total.value.toFixed(2)}`);
    }

    return errors;
  };

  const handleSave = () => {
    const errors = validateData();
    if (errors.length > 0) {
      Alert.alert('Validation Errors', errors.join('\n'));
      return;
    }

    // Update total to match calculated total
    const finalData = {
      ...editedData,
      total: {
        ...editedData.total,
        value: calculateTotal(),
        confidence: 100,
      },
    };

    onSave(finalData);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView style={{ flex: 1, padding: 16 }}>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>
          Review Receipt Data
        </Text>

        <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 16 }}>
          Confidence: {editedData.overallConfidence}% • Strategy: {editedData.parsingStrategy}
        </Text>

        {/* Basic Information */}
        {renderFieldEditor('Merchant', 'merchant', editedData.merchant.value, editedData.merchant.confidence, editedData.merchant.suggestions)}
        {renderFieldEditor('Date', 'date', editedData.date.value, editedData.date.confidence, editedData.date.suggestions, 'date')}
        {renderFieldEditor('Total', 'total', editedData.total.value, editedData.total.confidence, editedData.total.suggestions, 'number')}
        {renderFieldEditor('Subtotal', 'subtotal', editedData.subtotal.value, editedData.subtotal.confidence, [], 'number')}
        {renderFieldEditor('Tax', 'tax', editedData.tax.value, editedData.tax.confidence, [], 'number')}
        {renderFieldEditor('Payment Method', 'paymentMethod', editedData.paymentMethod.value, editedData.paymentMethod.confidence, editedData.paymentMethod.suggestions)}

        {/* Items */}
        <View style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: 'bold' }}>
              Items ({editedData.items.length})
            </Text>
            <TouchableOpacity
              onPress={addNewItem}
              style={{
                backgroundColor: colors.primary,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 6,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Ionicons name="add" size={16} color="white" style={{ marginRight: 4 }} />
              <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>
                Add Item
              </Text>
            </TouchableOpacity>
          </View>

          {editedData.items.map(renderItemEditor)}
        </View>

        {/* Calculated Total */}
        <BoldCard style={{ marginTop: 16, backgroundColor: colors.primary + '20' }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
            Calculated Total
          </Text>
          <Text style={{ color: colors.primary, fontSize: 24, fontWeight: 'bold' }}>
            ${calculateTotal().toFixed(2)}
          </Text>
        </BoldCard>

        {/* Raw Text (for debugging) */}
        <BoldCard style={{ marginTop: 16 }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
            Raw OCR Text
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 12, fontFamily: 'monospace' }}>
            {editedData.rawText}
          </Text>
        </BoldCard>
      </ScrollView>

      {/* Bottom Actions */}
      <View style={{ padding: 16, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <BoldActionButton
            title="Cancel"
            onPress={onCancel}
            style={{ flex: 1, marginRight: 8, backgroundColor: colors.error }}
          />
          <BoldActionButton
            title={isLoading ? 'Saving...' : 'Save Receipt'}
            onPress={handleSave}
            style={{ flex: 1, marginLeft: 8 }}
            disabled={isLoading}
          />
        </View>
      </View>
    </View>
  );
}
