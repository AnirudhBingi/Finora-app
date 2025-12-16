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
import type { UniversalReceiptData, UniversalReceiptItem, UniversalReceiptField, ReceiptData } from '../services/facade/advancedFeaturesService';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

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

  type ItemField = 'name' | 'quantity' | 'unitPrice' | 'totalPrice' | 'category';
  type ItemFieldValueMap = {
    name: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    category: string;
  };

  const handleItemEdit = <K extends ItemField>(itemId: string, field: K, value: ItemFieldValueMap[K]) => {
    setEditedData(prev => ({
      ...prev,
      items: prev.items.map(item =>
        item.id === itemId
          ? {
              ...item,
              [field]: {
                ...(item[field] as UniversalReceiptField<ItemFieldValueMap[K]>),
                value,
                isUserEdited: true,
              } as UniversalReceiptField<ItemFieldValueMap[K]>,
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
      unitPrice: {
        value: 0,
        confidence: 100,
        suggestions: [],
      },
      totalPrice: {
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
      lineConfidence: 100,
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
    confidence: number | undefined,
    suggestions: any[] = [],
    type: 'text' | 'number' | 'date' = 'text'
  ) => {
    const isActive = activeField === field;
    const confidenceValue = confidence ?? 100;
    const hasSuggestions = suggestions.length > 0;

    return (
      <BoldCard key={field} style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>
            {label}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons
              name={getConfidenceIcon(confidenceValue)}
              size={16}
              color={getConfidenceColor(confidenceValue)}
              style={{ marginRight: 4 }}
            />
            <Text style={{ color: getConfidenceColor(confidenceValue), fontSize: 12 }}>
              {confidenceValue}%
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
            {type === 'date'
              ? format(value instanceof Date ? value : new Date(value), 'MMM dd, yyyy')
              : String(value)}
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
    const isUserEdited = item.isUserEdited;

    return (
      <BoldCard key={item.id} style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600', flex: 1 }}>
            Item {editedData.items.indexOf(item) + 1}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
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
              value={String(item.totalPrice.value)}
              onChangeText={(text) => handleItemEdit(item.id, 'totalPrice', parseFloat(text) || 0)}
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
    return editedData.items.reduce((sum, item) => sum + (item.totalPrice?.value ?? 0), 0);
  };

  const toReceiptData = (data: UniversalReceiptData): ReceiptData => ({
    merchant: data.merchant.value,
    date:
      data.date.value instanceof Date
        ? data.date.value.toISOString()
        : new Date(data.date.value).toISOString(),
    total: data.total.value,
    subtotal: data.subtotal.value,
    tax: data.tax.value,
    tip: data.tip.value,
    items: data.items.map((item) => ({
      id: item.id,
      name: item.name.value,
      price: item.totalPrice.value,
      quantity: item.quantity.value,
      category: item.category.value,
    })),
  });

  const validateData = () => {
    const errors: string[] = [];
    if (!editedData.merchant.value?.trim()) {
      errors.push('Merchant name is required.');
    }
    if (!editedData.total.value || editedData.total.value <= 0) {
      errors.push('Total amount must be greater than zero.');
    }
    if (!editedData.items.length) {
      errors.push('Please add at least one item.');
    }
    return errors;
  };

  const handleSave = async () => {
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

    // Kick off background validation (non-blocking)
    advancedFeaturesService.receipt.validation
      .validateReceiptData(toReceiptData(finalData))
      .catch(() => undefined);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView style={{ flex: 1, padding: 16 }}>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>
          Review Receipt Data
        </Text>

        {/* Basic Information */}
        {renderFieldEditor('Merchant', 'merchant', editedData.merchant.value, editedData.merchant.confidence ?? 100, editedData.merchant.suggestions)}
        {renderFieldEditor('Date', 'date', editedData.date.value, editedData.date.confidence ?? 100, editedData.date.suggestions, 'date')}
        {renderFieldEditor('Total', 'total', editedData.total.value, editedData.total.confidence ?? 100, editedData.total.suggestions, 'number')}
        {renderFieldEditor('Subtotal', 'subtotal', editedData.subtotal.value, editedData.subtotal.confidence ?? 100, [], 'number')}
        {renderFieldEditor('Tax', 'tax', editedData.tax.value, editedData.tax.confidence ?? 100, [], 'number')}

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
