/**
 * CompactPeoplePicker - Smart, scalable friend/member selection
 * 
 * Innovation beyond competitors:
 * - Hybrid approach: Recent chips + search modal
 * - Smart suggestions based on context
 * - Scales from 0 to 1000+ friends
 * - Uses existing Bold design system
 * - Actually useful (not just copying Splitwise)
 */

import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, TextInput, Modal, FlatList, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { User } from '../types';

interface CompactPeoplePickerProps {
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  availablePeople: User[];
  currentUser: User | null;
  
  // Smart features
  maxRecentShown?: number;
  showSearch?: boolean;
  allowMultiple?: boolean;
  placeholder?: string;
  
  // Context for smart suggestions
  context?: 'expense' | 'group' | 'settlement';
  recentExpenses?: Array<{ splitBetween: string[] }>;
}

export default function CompactPeoplePicker({
  selectedIds,
  onSelectionChange,
  availablePeople,
  currentUser,
  maxRecentShown = 5,
  showSearch = true,
  allowMultiple = true,
  placeholder = 'Select people...',
  context = 'expense',
  recentExpenses = []
}: CompactPeoplePickerProps) {
  const { colors, isDark } = useTheme();
  const [showFullModal, setShowFullModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Smart recent suggestions based on actual usage
  const recentPeople = useMemo(() => {
    if (!recentExpenses || recentExpenses.length === 0) {
      // Fallback to all friends, show first N
      return availablePeople.slice(0, maxRecentShown);
    }

    // Count frequency of each person in recent expenses
    const frequencyMap: { [id: string]: number } = {};
    recentExpenses.slice(0, 10).forEach(expense => {
      expense.splitBetween?.forEach(id => {
        if (id !== currentUser?.id) {
          frequencyMap[id] = (frequencyMap[id] || 0) + 1;
        }
      });
    });

    // Sort by frequency and get top N
    const sorted = Object.entries(frequencyMap)
      .sort(([, a], [, b]) => b - a)
      .map(([id]) => id)
      .slice(0, maxRecentShown);

    return availablePeople.filter(p => sorted.includes(p.id));
  }, [recentExpenses, availablePeople, currentUser, maxRecentShown]);

  // Filtered people for search modal
  const filteredPeople = useMemo(() => {
    if (!searchQuery.trim()) return availablePeople;
    
    const query = searchQuery.toLowerCase();
    return availablePeople.filter(person =>
      person.name?.toLowerCase().includes(query) ||
      person.email?.toLowerCase().includes(query)
    );
  }, [searchQuery, availablePeople]);

  const togglePerson = (personId: string) => {
    if (!allowMultiple) {
      onSelectionChange([personId]);
      setShowFullModal(false);
      return;
    }

    if (selectedIds.includes(personId)) {
      onSelectionChange(selectedIds.filter(id => id !== personId));
    } else {
      onSelectionChange([...selectedIds, personId]);
    }
  };

  const getPersonName = (personId: string) => {
    if (personId === currentUser?.id) return 'You';
    const person = availablePeople.find(p => p.id === personId);
    return person?.name || 'Unknown';
  };

  const getInitial = (personId: string) => {
    const name = getPersonName(personId);
    return name.charAt(0).toUpperCase();
  };

  // Compact chip component
  const PersonChip = ({ personId, isSelected, size = 'normal' }: { personId: string; isSelected: boolean; size?: 'small' | 'normal' }) => {
    const person = personId === currentUser?.id ? currentUser : availablePeople.find(p => p.id === personId);
    const name = getPersonName(personId);
    const chipSize = size === 'small' ? 32 : 40;
    const fontSize = size === 'small' ? 11 : 13;

    return (
      <Pressable
        onPress={() => togglePerson(personId)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 4,
          paddingRight: 12,
          paddingVertical: 4,
          borderRadius: 20,
          backgroundColor: isSelected ? colors.primary : colors.surface,
          borderWidth: 1,
          borderColor: isSelected ? colors.primary : colors.border,
          marginRight: 8,
          marginBottom: 8,
        }}
      >
        <View style={{
          width: chipSize,
          height: chipSize,
          borderRadius: chipSize / 2,
          backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.25)' : colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 8,
        }}>
          <Text style={{
            color: 'white',
            fontWeight: '700',
            fontSize: fontSize,
          }}>
            {getInitial(personId)}
          </Text>
        </View>
        <Text style={{
          fontSize: fontSize,
          fontWeight: isSelected ? '700' : '500',
          color: isSelected ? 'white' : colors.textPrimary,
          marginRight: 4,
        }}>
          {name}
        </Text>
        {isSelected && (
          <Ionicons name="close-circle" size={16} color="white" />
        )}
      </Pressable>
    );
  };

  return (
    <View>
      {/* Compact Summary - Shows selection, tap to open modal */}
      <Pressable
        onPress={() => setShowFullModal(true)}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: colors.textPrimary,
          }}>
            {context === 'group' ? 'Members' : 'Split with'} ({selectedIds.length})
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="search-outline" size={16} color={colors.textSecondary} style={{ marginRight: 4 }} />
            <Text style={{
              fontSize: 12,
              color: colors.textSecondary,
            }}>
              Tap to change
            </Text>
          </View>
        </View>

        {/* Selected people chips - horizontal scroll */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {selectedIds.length === 0 ? (
            <Text style={{ fontSize: 14, color: colors.textTertiary, fontStyle: 'italic' }}>
              {placeholder}
            </Text>
          ) : (
            selectedIds.map(id => (
              <PersonChip key={id} personId={id} isSelected={true} size="small" />
            ))
          )}
        </ScrollView>

        {/* Quick suggestions - Recent people (if modal not open) */}
        {selectedIds.length < 3 && recentPeople.length > 0 && (
          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Text style={{
              fontSize: 12,
              color: colors.textSecondary,
              marginBottom: 8,
            }}>
              💡 Frequently split with:
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {recentPeople
                .filter(p => !selectedIds.includes(p.id))
                .slice(0, 3)
                .map(person => (
                  <Pressable
                    key={person.id}
                    onPress={() => togglePerson(person.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 16,
                      backgroundColor: colors.surfaceVariant,
                      marginRight: 6,
                      marginBottom: 6,
                    }}
                  >
                    <Ionicons name="add-circle-outline" size={14} color={colors.primary} />
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '500',
                      color: colors.textPrimary,
                      marginLeft: 4,
                    }}>
                      {person.name}
                    </Text>
                  </Pressable>
                ))}
            </View>
          </View>
        )}
      </Pressable>

      {/* Full Selection Modal - Search + All people */}
      <Modal
        visible={showFullModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFullModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '85%',
            paddingBottom: 40,
          }}>
            {/* Modal Header */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 20,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}>
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: colors.textPrimary,
                  marginBottom: 4,
                }}>
                  Select People
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: colors.textSecondary,
                }}>
                  {selectedIds.length} selected
                </Text>
              </View>
              <Pressable
                onPress={() => setShowFullModal(false)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            {/* Search Bar */}
            {showSearch && (
              <View style={{ padding: 16 }}>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                }}>
                  <Ionicons name="search" size={20} color={colors.textSecondary} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search by name or email..."
                    placeholderTextColor={colors.textTertiary}
                    style={{
                      flex: 1,
                      marginLeft: 8,
                      fontSize: 16,
                      color: colors.textPrimary,
                    }}
                  />
                  {searchQuery.length > 0 && (
                    <Pressable onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
                    </Pressable>
                  )}
                </View>
              </View>
            )}

            {/* Selected chips - Always visible at top */}
            {selectedIds.length > 0 && (
              <View style={{
                paddingHorizontal: 16,
                paddingBottom: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textSecondary,
                  marginBottom: 8,
                }}>
                  SELECTED
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {selectedIds.map(id => (
                    <PersonChip key={id} personId={id} isSelected={true} size="normal" />
                  ))}
                </View>
              </View>
            )}

            {/* People List */}
            <FlatList
              data={filteredPeople}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => {
                const isSelected = selectedIds.includes(item.id);
                const isCurrentUser = item.id === currentUser?.id;
                
                return (
                  <Pressable
                    onPress={() => togglePerson(item.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 12,
                      marginBottom: 8,
                      backgroundColor: isSelected 
                        ? colors.primary + '15' 
                        : colors.surfaceVariant,
                      borderWidth: 1,
                      borderColor: isSelected ? colors.primary : 'transparent',
                    }}
                  >
                    {/* Avatar */}
                    <View style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: isSelected ? colors.primary : colors.textTertiary,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <Text style={{
                        color: 'white',
                        fontWeight: '700',
                        fontSize: 16,
                      }}>
                        {item.name?.charAt(0).toUpperCase() || '?'}
                      </Text>
                    </View>

                    {/* Name and email */}
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '600',
                          color: colors.textPrimary,
                        }}>
                          {item.name || 'Unknown'}
                        </Text>
                        {isCurrentUser && (
                          <View style={{
                            marginLeft: 6,
                            backgroundColor: colors.info + '20',
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 4,
                          }}>
                            <Text style={{
                              fontSize: 10,
                              fontWeight: '700',
                              color: colors.info,
                            }}>
                              YOU
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={{
                        fontSize: 13,
                        color: colors.textSecondary,
                        marginTop: 2,
                      }}>
                        {item.email || 'No email'}
                      </Text>
                    </View>

                    {/* Checkbox */}
                    <Ionicons
                      name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                      size={26}
                      color={isSelected ? colors.primary : colors.textTertiary}
                    />
                  </Pressable>
                );
              }}
              ListEmptyComponent={() => (
                <View style={{
                  padding: 40,
                  alignItems: 'center',
                }}>
                  <Ionicons name="search-outline" size={48} color={colors.textTertiary} />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textSecondary,
                    marginTop: 12,
                    textAlign: 'center',
                  }}>
                    {searchQuery ? 'No people found' : 'No friends added yet'}
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textTertiary,
                    marginTop: 4,
                    textAlign: 'center',
                  }}>
                    {searchQuery ? 'Try a different search term' : 'Add friends to split expenses'}
                  </Text>
                </View>
              )}
            />

            {/* Modal Footer - Done button */}
            <View style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: 16,
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}>
              <Pressable
                onPress={() => setShowFullModal(false)}
                style={{
                  backgroundColor: colors.primary,
                  borderRadius: 12,
                  paddingVertical: 14,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: 'white',
                }}>
                  Done ({selectedIds.length} selected)
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

