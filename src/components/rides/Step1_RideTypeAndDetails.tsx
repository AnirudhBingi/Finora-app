/**
 * Step 1: Ride Type & Details
 * 
 * First step of ride wizard - captures ride type and essential information
 * - Ride type selection (Give Ride, Post to Community, Split with Group)
 * - Description
 * - From/To locations (optional)
 * - Date/time picker
 * - Cost type (fixed/per_mile)
 * - Distance/rate inputs
 * - Quick templates
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { RideWizardState, RideType } from '../../hooks/useRideWizard';
import { BoldActionButton, BoldCard } from '../UIComponents';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { templatesService, RideshareTemplate } from '../../services/facade/templatesService';
import { getCurrentUserId } from '../../utils/authUtils';

interface Step1Props {
  state: RideWizardState;
  onUpdateField: (field: keyof RideWizardState, value: any) => void;
  onNext: () => void;
}

export const Step1_RideTypeAndDetails: React.FC<Step1Props> = ({
  state,
  onUpdateField,
  onNext,
}) => {
  const { colors, isDark } = useTheme();
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [templates, setTemplates] = useState<RideshareTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const userId = getCurrentUserId();

  useEffect(() => {
    loadTemplates();
  }, [userId]);

  const loadTemplates = async () => {
    if (!userId) return;
    setTemplatesLoading(true);
    try {
      const suggestions = await templatesService.getSuggestedTemplates(userId, 'rideshare', 6);
      setTemplates(suggestions.filter((t): t is RideshareTemplate => t.type === 'rideshare').slice(0, 6));
    } catch (error) {
      console.error('Failed to load ride templates:', error);
      setTemplates([]);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const handleAmountChange = (text: string, field: 'fixedCost' | 'distance' | 'perMileRate') => {
    const cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) return;
    if (parts[1] && parts[1].length > 2) return;
    onUpdateField(field, cleaned);
  };

  const handleTemplateSelect = async (template: RideshareTemplate) => {
    onUpdateField('description', template.name);
    if (template.fromLocation) onUpdateField('fromLocation', template.fromLocation);
    if (template.toLocation) onUpdateField('toLocation', template.toLocation);
    
    if (template.rateType === 'per_mile' && template.rate) {
      // For per-mile templates, we might not have distance, but we can set the rate
      onUpdateField('perMileRate', template.rate.toString());
      onUpdateField('costType', 'per_mile');
    } else if (template.rateType === 'fixed' && template.rate) {
      onUpdateField('fixedCost', template.rate.toString());
      onUpdateField('costType', 'fixed');
    }
    
    // Increment usage
    try {
      await templatesService.incrementUsage(template.id);
    } catch (error) {
      console.error('Failed to increment template usage:', error);
    }
  };

  const canProceed = 
    state.description.trim() &&
    ((state.costType === 'fixed' && state.fixedCost && parseFloat(state.fixedCost) > 0) ||
     (state.costType === 'per_mile' && state.distance && parseFloat(state.distance) > 0 && state.perMileRate && parseFloat(state.perMileRate) > 0));

  const RideTypeCard = ({ type, icon, title, description }: { type: RideType; icon: string; title: string; description: string }) => {
    const isSelected = state.rideType === type;
    return (
      <Pressable
        onPress={() => onUpdateField('rideType', type)}
        style={[
          styles.rideTypeCard,
          {
            backgroundColor: isSelected ? colors.primary + '20' : colors.surface,
            borderColor: isSelected ? colors.primary : colors.border,
            borderWidth: isSelected ? 2 : 1,
          },
        ]}
      >
        <Text style={styles.rideTypeIcon}>{icon}</Text>
        <Text style={[styles.rideTypeTitle, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.rideTypeDescription, { color: colors.textSecondary }]}>{description}</Text>
        {isSelected && (
          <View style={[styles.selectedBadge, { backgroundColor: colors.primary }]}>
            <Ionicons name="checkmark" size={16} color="white" />
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Ride Type Selection */}
      <Animated.View entering={FadeInUp.delay(100)}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          What type of ride?
        </Text>
        <View style={styles.rideTypeContainer}>
          <RideTypeCard
            type="give_ride"
            icon="🚗"
            title="Give Ride to Friend"
            description="Charge friends for a ride"
          />
          <RideTypeCard
            type="community_post"
            icon="🌐"
            title="Post to Community"
            description="Offer ride to anyone"
          />
          <RideTypeCard
            type="split_ride"
            icon="👥"
            title="Split with Group"
            description="Share costs equally"
          />
        </View>
      </Animated.View>

      {/* Description */}
      <Animated.View entering={FadeInUp.delay(200)} style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Description *
        </Text>
        <TextInput
          value={state.description}
          onChangeText={(text) => onUpdateField('description', text)}
          placeholder="e.g., Airport pickup, Grocery run"
          placeholderTextColor={colors.textTertiary}
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: state.description ? colors.primary : colors.border,
              color: colors.textPrimary,
            },
          ]}
        />
      </Animated.View>

      {/* Quick Templates */}
      {!state.description && (
        <Animated.View entering={FadeInUp.delay(250)} style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary, fontSize: FONT_SIZES.sm }]}>
            ⚡ Quick Templates
          </Text>
          {templatesLoading ? (
            <View style={{ alignItems: 'center', padding: SPACING.md }}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : templates.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templatesScroll}>
              <View style={styles.templatesContainer}>
                {templates.map((template) => (
                  <Pressable
                    key={template.id}
                    onPress={() => handleTemplateSelect(template)}
                    style={[
                      styles.templateCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={styles.templateIcon}>🚗</Text>
                    <Text style={[styles.templateTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                      {template.name}
                    </Text>
                    {template.fromLocation && template.toLocation && (
                      <Text style={[styles.templateSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                        {template.fromLocation} → {template.toLocation}
                      </Text>
                    )}
                    {template.rate && (
                      <Text style={[styles.templateSubtitle, { color: colors.textSecondary, fontSize: FONT_SIZES.xs }]}>
                        ${template.rate.toFixed(2)} {template.rateType === 'per_mile' ? '/mi' : ''}
                      </Text>
                    )}
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          ) : null}
        </Animated.View>
      )}

      {/* Location Fields */}
      <Animated.View entering={FadeInUp.delay(300)} style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Locations (Optional)
        </Text>
        <TextInput
          value={state.fromLocation || ''}
          onChangeText={(text) => onUpdateField('fromLocation', text)}
          placeholder="From (e.g., Home, Airport)"
          placeholderTextColor={colors.textTertiary}
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.textPrimary,
              marginBottom: SPACING.sm,
            },
          ]}
        />
        <TextInput
          value={state.toLocation || ''}
          onChangeText={(text) => onUpdateField('toLocation', text)}
          placeholder="To (e.g., Downtown, Mall)"
          placeholderTextColor={colors.textTertiary}
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />
      </Animated.View>

      {/* Date & Time */}
      <Animated.View entering={FadeInUp.delay(400)} style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Date & Time (Optional)
        </Text>
        <View style={styles.dateTimeContainer}>
          <Pressable
            onPress={() => setShowDatePicker(true)}
            style={[
              styles.dateTimeButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.dateTimeText, { color: state.rideDate ? colors.textPrimary : colors.textTertiary }]}>
              {state.rideDate ? state.rideDate.toLocaleDateString() : 'Select date'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShowTimePicker(true)}
            style={[
              styles.dateTimeButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.dateTimeText, { color: state.rideTime ? colors.textPrimary : colors.textTertiary }]}>
              {state.rideTime || 'Select time'}
            </Text>
          </Pressable>
        </View>
        {showDatePicker && (
          <DateTimePicker
            value={state.rideDate || new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            themeVariant={isDark ? 'dark' : 'light'}
            {...(Platform.OS === 'ios' ? { textColor: isDark ? '#FFFFFF' : '#111827' } : {})}
            onChange={(event, date) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (date) onUpdateField('rideDate', date);
            }}
          />
        )}
        {showTimePicker && (
          <DateTimePicker
            value={state.rideDate || new Date()}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            themeVariant={isDark ? 'dark' : 'light'}
            {...(Platform.OS === 'ios' ? { textColor: isDark ? '#FFFFFF' : '#111827' } : {})}
            onChange={(event, date) => {
              setShowTimePicker(Platform.OS === 'ios');
              if (date) {
                const timeString = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
                onUpdateField('rideTime', timeString);
              }
            }}
          />
        )}
      </Animated.View>

      {/* Cost Type Selection */}
      <Animated.View entering={FadeInUp.delay(500)} style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Pricing Mode *
        </Text>
        <View style={styles.costTypeContainer}>
          <Pressable
            onPress={() => onUpdateField('costType', 'per_mile')}
            style={[
              styles.costTypeButton,
              {
                backgroundColor: state.costType === 'per_mile' ? colors.primary : colors.surface,
                borderColor: state.costType === 'per_mile' ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={[
              styles.costTypeText,
              { color: state.costType === 'per_mile' ? 'white' : colors.textPrimary }
            ]}>
              📏 Per Mile
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onUpdateField('costType', 'fixed')}
            style={[
              styles.costTypeButton,
              {
                backgroundColor: state.costType === 'fixed' ? colors.primary : colors.surface,
                borderColor: state.costType === 'fixed' ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={[
              styles.costTypeText,
              { color: state.costType === 'fixed' ? 'white' : colors.textPrimary }
            ]}>
              💰 Fixed Rate
            </Text>
          </Pressable>
        </View>
      </Animated.View>

      {/* Cost Inputs */}
      <Animated.View entering={FadeInUp.delay(600)} style={styles.section}>
        {state.costType === 'per_mile' ? (
          <View>
            <View style={styles.rowInputs}>
              <View style={styles.halfInput}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>
                  Distance (miles) *
                </Text>
                <TextInput
                  value={state.distance}
                  onChangeText={(text) => handleAmountChange(text, 'distance')}
                  placeholder="25"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      borderColor: state.distance ? colors.primary : colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                />
              </View>
              <View style={styles.halfInput}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>
                  Rate per mile *
                </Text>
                <View style={styles.currencyInput}>
                  <Text style={[styles.currencySymbol, { color: colors.textPrimary }]}>$</Text>
                  <TextInput
                    value={state.perMileRate}
                    onChangeText={(text) => handleAmountChange(text, 'perMileRate')}
                    placeholder="0.50"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        backgroundColor: colors.surface,
                        borderColor: state.perMileRate ? colors.primary : colors.border,
                        color: colors.textPrimary,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Fixed Cost *
            </Text>
            <View style={styles.currencyInput}>
              <Text style={[styles.currencySymbol, { color: colors.textPrimary }]}>$</Text>
              <TextInput
                value={state.fixedCost}
                onChangeText={(text) => handleAmountChange(text, 'fixedCost')}
                placeholder="25.00"
                placeholderTextColor={colors.textTertiary}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  {
                    flex: 1,
                    backgroundColor: colors.surface,
                    borderColor: state.fixedCost ? colors.primary : colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>
          </View>
        )}
      </Animated.View>

      {/* Next Button */}
      <Animated.View entering={FadeInUp.delay(700)} style={styles.section}>
        <BoldActionButton
          title="Continue"
          variant="primary"
          size="large"
          fullWidth
          onPress={onNext}
          disabled={!canProceed}
          icon="arrow-forward"
        />
      </Animated.View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.xl,
    paddingBottom: SPACING['2xl'] * 2,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  input: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 1,
  },
  rideTypeContainer: {
    gap: SPACING.md,
  },
  rideTypeCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    position: 'relative',
  },
  rideTypeIcon: {
    fontSize: 32,
    marginBottom: SPACING.xs,
  },
  rideTypeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  rideTypeDescription: {
    fontSize: FONT_SIZES.sm,
  },
  selectedBadge: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templatesScroll: {
    marginHorizontal: -SPACING.xl,
    paddingHorizontal: SPACING.xl,
  },
  templatesContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  templateCard: {
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 80,
  },
  templateIcon: {
    fontSize: 24,
    marginBottom: SPACING.xs,
  },
  templateTitle: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    textAlign: 'center',
  },
  templateSubtitle: {
    fontSize: FONT_SIZES.xs,
    marginTop: 2,
  },
  dateTimeContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  dateTimeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
  },
  dateTimeText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
  },
  costTypeContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  costTypeButton: {
    flex: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  costTypeText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  halfInput: {
    flex: 1,
  },
  currencyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  currencySymbol: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
});

