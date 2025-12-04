// Item-Based Billchop Selector Component
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';

export interface ItemSplit {
  itemId: string;
  itemName: string;
  itemPrice: number;
  selectedParticipants: string[];
  quantityPerPerson: Record<string, number>;
  category: string;
}

interface ItemBasedBillchopSelectorProps {
  items: ItemSplit[];
  participants: Array<{ id: string; name: string }>;
  onItemsChange: (items: ItemSplit[]) => void;
}

export default function ItemBasedBillchopSelector({
  items,
  participants,
  onItemsChange,
}: ItemBasedBillchopSelectorProps) {
  const { colors, isDark } = useTheme();
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const toggleItemExpansion = (itemId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  const toggleParticipant = (itemId: string, participantId: string) => {
    const updatedItems = items.map((item) => {
      if (item.itemId === itemId) {
        const isSelected = item.selectedParticipants.includes(participantId);
        const newParticipants = isSelected
          ? item.selectedParticipants.filter((id) => id !== participantId)
          : [...item.selectedParticipants, participantId];

        const newQuantities = { ...item.quantityPerPerson };
        if (!isSelected) {
          newQuantities[participantId] = 1; // Default quantity
        } else {
          delete newQuantities[participantId];
        }

        return {
          ...item,
          selectedParticipants: newParticipants,
          quantityPerPerson: newQuantities,
        };
      }
      return item;
    });

    onItemsChange(updatedItems);
  };

  const updateQuantity = (itemId: string, participantId: string, delta: number) => {
    const updatedItems = items.map((item) => {
      if (item.itemId === itemId) {
        const currentQty = item.quantityPerPerson[participantId] || 1;
        const newQty = Math.max(1, currentQty + delta);

        return {
          ...item,
          quantityPerPerson: {
            ...item.quantityPerPerson,
            [participantId]: newQty,
          },
        };
      }
      return item;
    });

    onItemsChange(updatedItems);
  };

  const calculateItemSplit = (item: ItemSplit) => {
    const totalQuantity = Object.values(item.quantityPerPerson).reduce(
      (sum, qty) => sum + qty,
      0
    );

    if (totalQuantity === 0) return {};

    const pricePerUnit = item.itemPrice / totalQuantity;
    const splits: Record<string, number> = {};

    Object.entries(item.quantityPerPerson).forEach(([participantId, qty]) => {
      splits[participantId] = pricePerUnit * qty;
    });

    return splits;
  };

  const calculateTotal = (participantId: string) => {
    return items.reduce((total, item) => {
      if (item.selectedParticipants.includes(participantId)) {
        const splits = calculateItemSplit(item);
        return total + (splits[participantId] || 0);
      }
      return total;
    }, 0);
  };

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.sectionTitle,
          { color: isDark ? '#FFFFFF' : '#111827' },
        ]}
      >
        Item-Based Billchop
      </Text>
      <Text
        style={[
          styles.sectionSubtitle,
          { color: isDark ? '#9CA3AF' : '#6B7280' },
        ]}
      >
        Assign items to specific people and set quantities
      </Text>

      <ScrollView style={styles.itemsList}>
        {items.map((item, index) => {
          const isExpanded = expandedItems.has(item.itemId);
          const itemSplits = calculateItemSplit(item);

          return (
            <BoldCard key={item.itemId} style={styles.itemCard}>
              {/* Item Header */}
              <Pressable
                onPress={() => toggleItemExpansion(item.itemId)}
                style={styles.itemHeader}
              >
                <View style={styles.itemInfo}>
                  <Text
                    style={[
                      styles.itemName,
                      { color: isDark ? '#FFFFFF' : '#111827' },
                    ]}
                  >
                    {item.itemName}
                  </Text>
                  <Text
                    style={[
                      styles.itemPrice,
                      { color: colors.primary },
                    ]}
                  >
                    ${item.itemPrice.toFixed(2)}
                  </Text>
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={24}
                  color={colors.primary}
                />
              </Pressable>

              {/* Participants Grid */}
              {isExpanded && (
                <View style={styles.participantsContainer}>
                  <Text
                    style={[
                      styles.participantsLabel,
                      { color: isDark ? '#9CA3AF' : '#6B7280' },
                    ]}
                  >
                    Split with:
                  </Text>

                  <View style={styles.participantsGrid}>
                    {participants.map((participant) => {
                      const isSelected = item.selectedParticipants.includes(
                        participant.id
                      );
                      const quantity = item.quantityPerPerson[participant.id] || 1;
                      const cost = itemSplits[participant.id] || 0;

                      return (
                        <View
                          key={participant.id}
                          style={[
                            styles.participantCard,
                            {
                              borderColor: isSelected
                                ? colors.primary
                                : isDark
                                ? '#374151'
                                : '#E5E7EB',
                              backgroundColor: isSelected
                                ? `${colors.primary}15`
                                : isDark
                                ? '#1F2937'
                                : '#F9FAFB',
                            },
                          ]}
                        >
                          {/* Participant Selection */}
                          <Pressable
                            onPress={() =>
                              toggleParticipant(item.itemId, participant.id)
                            }
                            style={styles.participantHeader}
                          >
                            <View style={styles.participantInfo}>
                              <View
                                style={[
                                  styles.participantAvatar,
                                  {
                                    backgroundColor: isSelected
                                      ? colors.primary
                                      : '#6B7280',
                                  },
                                ]}
                              >
                                <Text style={styles.participantInitial}>
                                  {participant.name.charAt(0).toUpperCase()}
                                </Text>
                              </View>
                              <Text
                                style={[
                                  styles.participantName,
                                  {
                                    color: isDark ? '#FFFFFF' : '#111827',
                                  },
                                ]}
                              >
                                {participant.name}
                              </Text>
                            </View>
                            <View
                              style={[
                                styles.checkbox,
                                {
                                  borderColor: isSelected
                                    ? colors.primary
                                    : '#6B7280',
                                  backgroundColor: isSelected
                                    ? colors.primary
                                    : 'transparent',
                                },
                              ]}
                            >
                              {isSelected && (
                                <Ionicons
                                  name="checkmark"
                                  size={16}
                                  color="white"
                                />
                              )}
                            </View>
                          </Pressable>

                          {/* Quantity Selector */}
                          {isSelected && (
                            <View style={styles.quantityContainer}>
                              <Text
                                style={[
                                  styles.quantityLabel,
                                  {
                                    color: isDark ? '#9CA3AF' : '#6B7280',
                                  },
                                ]}
                              >
                                Quantity:
                              </Text>
                              <View style={styles.quantitySelector}>
                                <Pressable
                                  onPress={() =>
                                    updateQuantity(
                                      item.itemId,
                                      participant.id,
                                      -1
                                    )
                                  }
                                  style={[
                                    styles.quantityButton,
                                    {
                                      backgroundColor: isDark
                                        ? '#374151'
                                        : '#E5E7EB',
                                    },
                                  ]}
                                >
                                  <Ionicons
                                    name="remove"
                                    size={16}
                                    color={colors.primary}
                                  />
                                </Pressable>
                                <Text
                                  style={[
                                    styles.quantityValue,
                                    {
                                      color: isDark ? '#FFFFFF' : '#111827',
                                    },
                                  ]}
                                >
                                  {quantity}
                                </Text>
                                <Pressable
                                  onPress={() =>
                                    updateQuantity(
                                      item.itemId,
                                      participant.id,
                                      1
                                    )
                                  }
                                  style={[
                                    styles.quantityButton,
                                    {
                                      backgroundColor: isDark
                                        ? '#374151'
                                        : '#E5E7EB',
                                    },
                                  ]}
                                >
                                  <Ionicons
                                    name="add"
                                    size={16}
                                    color={colors.primary}
                                  />
                                </Pressable>
                              </View>
                              <Text
                                style={[
                                  styles.costText,
                                  {
                                    color: colors.primary,
                                  },
                                ]}
                              >
                                ${cost.toFixed(2)}
                              </Text>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}
            </BoldCard>
          );
        })}
      </ScrollView>

      {/* Total Summary */}
      <BoldCard style={styles.summaryCard}>
        <Text
          style={[
            styles.summaryTitle,
            { color: isDark ? '#FFFFFF' : '#111827' },
          ]}
        >
          Billchop Summary
        </Text>
        {participants.map((participant) => {
          const total = calculateTotal(participant.id);
          if (total === 0) return null;

          return (
            <View key={participant.id} style={styles.summaryRow}>
              <Text
                style={[
                  styles.summaryName,
                  { color: isDark ? '#FFFFFF' : '#111827' },
                ]}
              >
                {participant.name}
              </Text>
              <Text
                style={[
                  styles.summaryAmount,
                  { color: colors.primary },
                ]}
              >
                ${total.toFixed(2)}
              </Text>
            </View>
          );
        })}
      </BoldCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  itemsList: {
    flex: 1,
    marginBottom: 16,
  },
  itemCard: {
    marginBottom: 12,
    padding: 0,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: '700',
  },
  participantsContainer: {
    padding: 16,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  participantsLabel: {
    fontSize: 14,
    marginBottom: 12,
  },
  participantsGrid: {
    gap: 12,
  },
  participantCard: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  participantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  participantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  participantAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  participantInitial: {
    color: 'white',
    fontWeight: '700',
    fontSize: 14,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '600',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quantityLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityValue: {
    fontSize: 18,
    fontWeight: '700',
    minWidth: 32,
    textAlign: 'center',
  },
  costText: {
    fontSize: 16,
    fontWeight: '700',
  },
  summaryCard: {
    padding: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  summaryName: {
    fontSize: 16,
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: '700',
  },
});

