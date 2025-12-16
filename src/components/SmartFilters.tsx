import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
// Simple slider replacement for Expo compatibility
const SimpleSlider = ({ 
  minimumValue, 
  maximumValue, 
  value, 
  onValueChange, 
  step = 1,
  style,
  minimumTrackTintColor = '#3B82F6',
  maximumTrackTintColor = '#E5E7EB',
  thumbTintColor = '#3B82F6'
}: {
  minimumValue: number;
  maximumValue: number;
  value: number;
  onValueChange: (value: number) => void;
  step?: number;
  style?: any;
  minimumTrackTintColor?: string;
  maximumTrackTintColor?: string;
  thumbTintColor?: string;
}) => {
  const [trackWidth, setTrackWidth] = useState(200);

  const handlePress = (event: any) => {
    const { locationX } = event.nativeEvent;
    const sliderWidth = trackWidth || 1;
    const percentage = Math.max(0, Math.min(1, locationX / sliderWidth));
    const newValue = minimumValue + (maximumValue - minimumValue) * percentage;
    const steppedValue = Math.round(newValue / step) * step;
    onValueChange(Math.max(minimumValue, Math.min(maximumValue, steppedValue)));
  };

  const progressRatio = Math.max(
    0,
    Math.min(1, (value - minimumValue) / (maximumValue - minimumValue || 1))
  );

  const thumbOffset = progressRatio * trackWidth;

  return (
    <Pressable
      onPress={handlePress}
      onLayout={(event) => {
        const width = event.nativeEvent.layout.width;
        if (width && width !== trackWidth) {
          setTrackWidth(width);
        }
      }}
      style={[
        {
          height: 24,
          width: 200,
          backgroundColor: maximumTrackTintColor,
          borderRadius: 12,
          justifyContent: 'center',
          position: 'relative',
        },
        style
      ]}
    >
      <View
        style={{
          height: 8,
          borderRadius: 4,
          backgroundColor: maximumTrackTintColor,
          position: 'absolute',
          left: 0,
          right: 0,
        }}
      />
      <View
        style={{
          height: 8,
          width: `${progressRatio * 100}%`,
          backgroundColor: minimumTrackTintColor,
          borderRadius: 4,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: Math.max(0, Math.min(trackWidth, thumbOffset)) - 12,
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: thumbTintColor,
          borderWidth: 2,
          borderColor: '#FFFFFF',
          shadowColor: thumbTintColor,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.2,
          shadowRadius: 3,
          elevation: 2,
        }}
      />
    </Pressable>
  );
};
import Animated, { FadeIn, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { BadgeType } from './TrustBadge';

export interface FilterOptions {
  reliabilityScore: { min: number; max: number };
  locationRadius: number; // kilometers
  priceRange?: { min: number; max: number };
  verifiedOnly: {
    phone: boolean;
    email: boolean;
    id: boolean;
  };
  badges: BadgeType[];
  showOnlyFriends: boolean;
  showNewOnly: boolean; // Posted in last 24 hours
  categories: string[];
}

interface SmartFiltersProps {
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  onApply: () => void;
  onReset: () => void;
  activeFilterCount?: number;
}

export default function SmartFilters({
  filters,
  onFiltersChange,
  onApply,
  onReset,
  activeFilterCount = 0,
}: SmartFiltersProps) {
  const { colors } = useTheme();
  const [showFilterModal, setShowFilterModal] = useState(false);

  const updateFilter = <K extends keyof FilterOptions>(
    key: K,
    value: FilterOptions[K]
  ) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  return (
    <View>
      {/* Filter Button */}
      <Pressable
        onPress={() => setShowFilterModal(true)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: activeFilterCount > 0 ? colors.primary + '20' : colors.surfaceVariant,
          paddingVertical: 10,
          paddingHorizontal: 16,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: activeFilterCount > 0 ? colors.primary : colors.border,
          shadowColor: activeFilterCount > 0 ? colors.primary : '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: activeFilterCount > 0 ? 0.2 : 0.05,
          shadowRadius: 4,
          elevation: 2,
        }}
      >
        <Ionicons 
          name="options-outline" 
          size={18} 
          color={activeFilterCount > 0 ? colors.primary : colors.textSecondary} 
        />
        <Text style={{
          fontSize: 14,
          fontWeight: '600',
          color: activeFilterCount > 0 ? colors.primary : colors.textPrimary,
          marginLeft: 8,
          flex: 1,
        }}>
          Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
        </Text>
        <Ionicons 
          name="chevron-down" 
          size={16} 
          color={colors.textSecondary} 
        />
      </Pressable>

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end',
        }}>
          <Animated.View
            entering={SlideInDown}
            exiting={SlideOutDown}
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 20,
              paddingBottom: 40,
              maxHeight: '85%',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.1,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            {/* Header */}
            <View style={{ 
              flexDirection: 'row', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              paddingHorizontal: 20,
              marginBottom: 20,
            }}>
              <Text style={{
                fontSize: 20,
                fontWeight: '700',
                color: colors.textPrimary,
              }}>
                Smart Filters
              </Text>
              <Pressable onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
            >
              {/* Reliability Score Filter */}
              <View style={{ marginBottom: 24 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Ionicons name="star" size={18} color="#F59E0B" style={{ marginRight: 8 }} />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: colors.textPrimary,
                  }}>
                    Reliability Score
                  </Text>
                </View>
                <View style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  padding: 16,
                }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                      {filters.reliabilityScore.min}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      to
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                      {filters.reliabilityScore.max}
                    </Text>
                  </View>
                  <SimpleSlider
                    minimumValue={0}
                    maximumValue={100}
                    value={filters.reliabilityScore.min}
                    onValueChange={(value) => updateFilter('reliabilityScore', {
                      ...filters.reliabilityScore,
                      min: Math.round(value),
                    })}
                    minimumTrackTintColor="#F59E0B"
                    maximumTrackTintColor={colors.border}
                    thumbTintColor="#F59E0B"
                  />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                    {[
                      { label: 'All', min: 0 },
                      { label: 'Good (60+)', min: 60 },
                      { label: 'Great (75+)', min: 75 },
                      { label: 'Excellent (90+)', min: 90 },
                    ].map(preset => (
                      <Pressable
                        key={preset.label}
                        onPress={() => updateFilter('reliabilityScore', {
                          min: preset.min,
                          max: 100,
                        })}
                        style={{
                          backgroundColor: filters.reliabilityScore.min === preset.min 
                            ? colors.primary 
                            : colors.surface,
                          paddingVertical: 6,
                          paddingHorizontal: 12,
                          borderRadius: 16,
                          borderWidth: 1,
                          borderColor: colors.border,
                        }}
                      >
                        <Text style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: filters.reliabilityScore.min === preset.min 
                            ? 'white' 
                            : colors.textSecondary,
                        }}>
                          {preset.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>

              {/* Verification Filter */}
              <View style={{ marginBottom: 24 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Ionicons name="shield-checkmark" size={18} color="#10B981" style={{ marginRight: 8 }} />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: colors.textPrimary,
                  }}>
                    Verification Status
                  </Text>
                </View>
                <View style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  padding: 12,
                  gap: 10,
                }}>
                  {[
                    { key: 'phone' as const, label: 'Phone Verified', icon: 'call' },
                    { key: 'email' as const, label: 'Email Verified', icon: 'mail' },
                    { key: 'id' as const, label: 'ID Verified', icon: 'card' },
                  ].map(verification => (
                    <Pressable
                      key={verification.key}
                      onPress={() => updateFilter('verifiedOnly', {
                        ...filters.verifiedOnly,
                        [verification.key]: !filters.verifiedOnly[verification.key],
                      })}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: colors.surface,
                        padding: 10,
                        borderRadius: 8,
                      }}
                    >
                      <View style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderColor: filters.verifiedOnly[verification.key] 
                          ? '#10B981' 
                          : colors.border,
                        backgroundColor: filters.verifiedOnly[verification.key] 
                          ? '#10B981' 
                          : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}>
                        {filters.verifiedOnly[verification.key] && (
                          <Ionicons name="checkmark" size={16} color="white" />
                        )}
                      </View>
                      <Ionicons 
                        name={verification.icon as keyof typeof Ionicons.glyphMap} 
                        size={16} 
                        color={colors.textSecondary}
                        style={{ marginRight: 8 }}
                      />
                      <Text style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: colors.textPrimary,
                      }}>
                        {verification.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Quick Filters */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: colors.textPrimary,
                  marginBottom: 12,
                }}>
                  Quick Filters
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Pressable
                    onPress={() => updateFilter('showOnlyFriends', !filters.showOnlyFriends)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: filters.showOnlyFriends ? colors.primary : colors.surfaceVariant,
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 20,
                      borderWidth: filters.showOnlyFriends ? 2 : 1,
                      borderColor: filters.showOnlyFriends ? colors.primary : colors.border,
                    }}
                  >
                    <Ionicons 
                      name="people" 
                      size={16} 
                      color={filters.showOnlyFriends ? 'white' : colors.textSecondary} 
                    />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: filters.showOnlyFriends ? 'white' : colors.textPrimary,
                      marginLeft: 6,
                    }}>
                      Friends Only
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => updateFilter('showNewOnly', !filters.showNewOnly)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: filters.showNewOnly ? colors.error : colors.surfaceVariant,
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 20,
                      borderWidth: filters.showNewOnly ? 2 : 1,
                      borderColor: filters.showNewOnly ? colors.error : colors.border,
                    }}
                  >
                    <Ionicons 
                      name="flame" 
                      size={16} 
                      color={filters.showNewOnly ? 'white' : colors.textSecondary} 
                    />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: filters.showNewOnly ? 'white' : colors.textPrimary,
                      marginLeft: 6,
                    }}>
                      New Today
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => updateFilter('reliabilityScore', { min: 90, max: 100 })}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: filters.reliabilityScore.min >= 90 
                        ? '#10B981' 
                        : colors.surfaceVariant,
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: filters.reliabilityScore.min >= 90 
                        ? '#10B981' 
                        : colors.border,
                    }}
                  >
                    <Ionicons 
                      name="star" 
                      size={16} 
                      color={filters.reliabilityScore.min >= 90 ? 'white' : colors.textSecondary} 
                    />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: filters.reliabilityScore.min >= 90 ? 'white' : colors.textPrimary,
                      marginLeft: 6,
                    }}>
                      Top Rated (90+)
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* Location Radius */}
              <View style={{ marginBottom: 24 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Ionicons name="location" size={18} color="#06B6D4" style={{ marginRight: 8 }} />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: colors.textPrimary,
                  }}>
                    Location Radius
                  </Text>
                </View>
                <View style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  padding: 16,
                }}>
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 8,
                    textAlign: 'center',
                  }}>
                    Within {filters.locationRadius} km
                  </Text>
                  <SimpleSlider
                    minimumValue={1}
                    maximumValue={50}
                    value={filters.locationRadius}
                    onValueChange={(value) => updateFilter('locationRadius', Math.round(value))}
                    minimumTrackTintColor="#06B6D4"
                    maximumTrackTintColor={colors.border}
                    thumbTintColor="#06B6D4"
                  />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                    <Text style={{ fontSize: 11, color: colors.textSecondary }}>1 km</Text>
                    <Text style={{ fontSize: 11, color: colors.textSecondary }}>50 km</Text>
                  </View>
                </View>
              </View>

              {/* Price Range (Optional) */}
              {filters.priceRange && (
                <View style={{ marginBottom: 24 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <Ionicons name="cash" size={18} color="#8B5CF6" style={{ marginRight: 8 }} />
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '700',
                      color: colors.textPrimary,
                    }}>
                      Price Range
                    </Text>
                  </View>
                  <View style={{
                    backgroundColor: colors.surfaceVariant,
                    borderRadius: 12,
                    padding: 16,
                  }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                        ₹{filters.priceRange.min.toLocaleString()}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        to
                      </Text>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                        ₹{filters.priceRange.max.toLocaleString()}
                      </Text>
                    </View>
                    <SimpleSlider
                      minimumValue={0}
                      maximumValue={50000}
                      step={1000}
                      value={filters.priceRange.max}
                      onValueChange={(value) => updateFilter('priceRange', {
                        ...filters.priceRange!,
                        max: Math.round(value),
                      })}
                      minimumTrackTintColor="#8B5CF6"
                      maximumTrackTintColor={colors.border}
                      thumbTintColor="#8B5CF6"
                    />
                  </View>
                </View>
              )}
            </ScrollView>

            {/* Action Buttons */}
            <View style={{ 
              flexDirection: 'row', 
              gap: 12, 
              paddingHorizontal: 20,
              paddingTop: 16,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}>
              <Pressable
                onPress={() => {
                  onReset();
                  setShowFilterModal(false);
                }}
                style={{
                  flex: 1,
                  backgroundColor: colors.surfaceVariant,
                  paddingVertical: 14,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}>
                  Reset
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  onApply();
                  setShowFilterModal(false);
                }}
                style={{
                  flex: 1,
                  backgroundColor: colors.primary,
                  paddingVertical: 14,
                  borderRadius: 12,
                  alignItems: 'center',
                  shadowColor: colors.primary,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: 'white',
                }}>
                  Apply Filters
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

// Default filter options
export const DEFAULT_FILTERS: FilterOptions = {
  reliabilityScore: { min: 0, max: 100 },
  locationRadius: 10,
  verifiedOnly: {
    phone: false,
    email: false,
    id: false,
  },
  badges: [],
  showOnlyFriends: false,
  showNewOnly: false,
  categories: [],
};

// Utility to count active filters
export function countActiveFilters(filters: FilterOptions): number {
  let count = 0;
  
  if (filters.reliabilityScore.min > 0) count++;
  if (filters.locationRadius < 50) count++;
  if (filters.verifiedOnly.phone) count++;
  if (filters.verifiedOnly.email) count++;
  if (filters.verifiedOnly.id) count++;
  if (filters.badges.length > 0) count += filters.badges.length;
  if (filters.showOnlyFriends) count++;
  if (filters.showNewOnly) count++;
  if (filters.categories.length > 0) count += filters.categories.length;
  
  return count;
}

