/**
 * Step 3: Review & Confirm
 * 
 * Final step of ride wizard - review all details and confirm
 * - Ride summary
 * - Cost breakdown
 * - Passenger list
 * - Community post preview (if applicable)
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { isAfter } from 'date-fns';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { RideWizardState } from '../../hooks/useRideWizard';
import { BoldActionButton, BoldCard } from '../UIComponents';
import ReminderConfig from '../ReminderConfig';

interface Step3Props {
  state: RideWizardState;
  onBack: () => void;
  onCreate: () => void;
  friends: Array<{ id: string; name: string }>;
  favoriteRiders: Array<{ id: string; name: string }>;
  groups: Array<{ id: string; name: string; members: string[] }>;
  isSaving?: boolean;
  isEditing?: boolean;
}

export const Step3_ReviewAndConfirm: React.FC<Step3Props> = ({
  state,
  onBack,
  onCreate,
  friends,
  favoriteRiders,
  groups,
  isSaving = false,
  isEditing = false,
}) => {
  const { colors, isDark } = useTheme();

  // Get passenger names
  const selectedFriends = friends.filter(f => state.selectedFriends.includes(f.id));
  const selectedFavorites = favoriteRiders.filter(r => state.favoriteRiders.includes(r.id));
  const selectedGroup = groups.find(g => g.id === state.selectedGroupId);
  const selectedGroupMembers = friends.filter(f => state.selectedGroupMembers.includes(f.id));

  const getPassengerList = () => {
    if (state.rideType === 'give_ride') {
      return [...selectedFriends, ...selectedFavorites];
    } else if (state.rideType === 'split_ride') {
      return selectedGroupMembers;
    }
    return [];
  };

  const passengers = getPassengerList();
  const passengerCount = passengers.length;

  const getRideTypeLabel = () => {
    switch (state.rideType) {
      case 'give_ride': return '🚗 Give Ride to Friend';
      case 'community_post': return '🌐 Post to Community';
      case 'split_ride': return '👥 Split with Group';
      default: return 'Ride';
    }
  };

  const getCostBreakdown = () => {
    if (state.rideType === 'split_ride') {
      const totalParticipants = passengerCount + 1; // +1 for driver
      return {
        total: state.totalCost,
        perPerson: state.costPerPerson,
        participants: totalParticipants,
        explanation: `Split equally among ${totalParticipants} people (including you)`,
      };
    } else {
      return {
        total: state.totalCost,
        perPerson: state.costPerPerson,
        participants: passengerCount,
        explanation: `Each passenger owes you the full amount`,
      };
    }
  };

  const breakdown = getCostBreakdown();

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Ride Type Badge */}
      <Animated.View entering={FadeInUp.delay(100)}>
        <BoldCard style={{ backgroundColor: colors.primary + '20', marginBottom: SPACING.lg }}>
          <View style={styles.badgeContainer}>
            <Text style={[styles.badgeText, { color: colors.primary }]}>
              {getRideTypeLabel()}
            </Text>
          </View>
        </BoldCard>
      </Animated.View>

      {/* Ride Details */}
      <Animated.View entering={FadeInUp.delay(200)}>
        <BoldCard style={{ backgroundColor: colors.surface, marginBottom: SPACING.lg }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Ride Details
          </Text>
          <View style={styles.detailRow}>
            <Ionicons name="document-text-outline" size={20} color={colors.textSecondary} />
            <View style={styles.detailContent}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Description</Text>
              <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{state.description}</Text>
            </View>
          </View>
          {state.fromLocation && (
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={20} color={colors.textSecondary} />
              <View style={styles.detailContent}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>From</Text>
                <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{state.fromLocation}</Text>
              </View>
            </View>
          )}
          {state.toLocation && (
            <View style={styles.detailRow}>
              <Ionicons name="location" size={20} color={colors.textSecondary} />
              <View style={styles.detailContent}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>To</Text>
                <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{state.toLocation}</Text>
              </View>
            </View>
          )}
          {state.rideDate && (
            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
              <View style={styles.detailContent}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Date</Text>
                <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                  {state.rideDate.toLocaleDateString()}
                  {state.rideTime && ` at ${state.rideTime}`}
                </Text>
              </View>
            </View>
          )}
          <View style={styles.detailRow}>
            <Ionicons name="cash-outline" size={20} color={colors.textSecondary} />
            <View style={styles.detailContent}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Pricing</Text>
              <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                {state.costType === 'fixed' 
                  ? `$${state.fixedCost} fixed`
                  : `${state.distance} miles @ $${state.perMileRate}/mile`}
              </Text>
            </View>
          </View>
        </BoldCard>
      </Animated.View>

      {/* Cost Breakdown */}
      <Animated.View entering={FadeInUp.delay(300)}>
        <BoldCard style={{ backgroundColor: colors.success + '20', marginBottom: SPACING.lg }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            💰 Cost Breakdown
          </Text>
          <View style={styles.costRow}>
            <Text style={[styles.costLabel, { color: colors.textSecondary }]}>Total Cost:</Text>
            <Text style={[styles.costValue, { color: colors.success }]}>
              ${breakdown.total.toFixed(2)}
            </Text>
          </View>
          {state.rideType !== 'community_post' && (
            <>
              <View style={styles.costRow}>
                <Text style={[styles.costLabel, { color: colors.textSecondary }]}>
                  {state.rideType === 'split_ride' ? 'Cost per person:' : 'Amount per passenger:'}
                </Text>
                <Text style={[styles.costValue, { color: colors.textPrimary }]}>
                  ${breakdown.perPerson.toFixed(2)}
                </Text>
              </View>
              <View style={styles.costRow}>
                <Text style={[styles.costLabel, { color: colors.textSecondary }]}>Passengers:</Text>
                <Text style={[styles.costValue, { color: colors.textPrimary }]}>
                  {breakdown.participants}
                </Text>
              </View>
            </>
          )}
          <View style={[styles.explanationBox, { backgroundColor: colors.surface }]}>
            <Text style={[styles.explanationText, { color: colors.textSecondary }]}>
              {breakdown.explanation}
            </Text>
          </View>
        </BoldCard>
      </Animated.View>

      {/* Passengers List */}
      {state.rideType !== 'community_post' && passengers.length > 0 && (
        <Animated.View entering={FadeInUp.delay(400)}>
          <BoldCard style={{ backgroundColor: colors.surface, marginBottom: SPACING.lg }}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Passengers ({passengers.length})
            </Text>
            {passengers.map((passenger, index) => (
              <View key={passenger.id || index} style={styles.passengerRow}>
                <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                  <Text style={styles.avatarText}>
                    {passenger.name?.charAt(0).toUpperCase() || '?'}
                  </Text>
                </View>
                <Text style={[styles.passengerName, { color: colors.textPrimary }]}>
                  {passenger.name}
                </Text>
                {state.rideType === 'give_ride' && (
                  <Text style={[styles.passengerAmount, { color: colors.success }]}>
                    ${breakdown.perPerson.toFixed(2)}
                  </Text>
                )}
              </View>
            ))}
          </BoldCard>
        </Animated.View>
      )}

      {/* Group Info (for split_ride) */}
      {state.rideType === 'split_ride' && selectedGroup && (
        <Animated.View entering={FadeInUp.delay(500)}>
          <BoldCard style={{ backgroundColor: colors.surface, marginBottom: SPACING.lg }}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Group
            </Text>
            <View style={styles.detailRow}>
              <Ionicons name="people" size={20} color={colors.textSecondary} />
              <View style={styles.detailContent}>
                <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
                  {selectedGroup.name}
                </Text>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
                  {selectedGroup.members.length} members
                </Text>
              </View>
            </View>
          </BoldCard>
        </Animated.View>
      )}

      {/* Community Post Preview */}
      {state.rideType === 'community_post' && state.postToCommunity && (
        <Animated.View entering={FadeInUp.delay(500)}>
          <BoldCard style={{ backgroundColor: colors.info + '20', marginBottom: SPACING.lg }}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              🌐 Community Post Preview
            </Text>
            <Text style={[styles.postTitle, { color: colors.textPrimary }]}>
              {state.communityPostTitle}
            </Text>
            <Text style={[styles.postDescription, { color: colors.textSecondary }]}>
              {state.communityPostDescription}
            </Text>
            <View style={[styles.postNote, { backgroundColor: colors.surface }]}>
              <Ionicons name="information-circle-outline" size={16} color={colors.info} />
              <Text style={[styles.postNoteText, { color: colors.textSecondary }]}>
                Others can message you from the post to join your ride
              </Text>
            </View>
          </BoldCard>
        </Animated.View>
      )}

      {/* Optional: Ride Reminder */}
      {state.rideDate && isAfter(new Date(state.rideDate), new Date()) && (
        <Animated.View entering={FadeInUp.delay(540)}>
          <View style={styles.section}>
            <View style={styles.optionalHeader}>
              <Text style={[styles.optionalLabel, { color: colors.textPrimary }]}>
                ⏰ Ride Reminder
              </Text>
              <Text style={[styles.optionalTag, { color: colors.textTertiary }]}>
                Optional
              </Text>
            </View>

            <ReminderConfig
              enabled={state.enableReminder}
              onToggle={(enabled) => {
                onUpdateField('enableReminder', enabled);
                if (enabled && state.rideDate) {
                  // Calculate reminder date: ride date minus hours before
                  const rideDateTime = new Date(state.rideDate);
                  if (state.rideTime) {
                    const [hours, minutes] = state.rideTime.split(':').map(Number);
                    rideDateTime.setHours(hours, minutes, 0, 0);
                  }
                  const reminderDate = new Date(rideDateTime);
                  reminderDate.setHours(reminderDate.getHours() - state.reminderHoursBefore);
                  onUpdateField('reminderDate', reminderDate);
                }
              }}
              date={state.reminderDate}
              onDateChange={(date) => {
                onUpdateField('reminderDate', date);
                // Recalculate hours before if ride date/time changes
                if (state.rideDate) {
                  const rideDateTime = new Date(state.rideDate);
                  if (state.rideTime) {
                    const [hours, minutes] = state.rideTime.split(':').map(Number);
                    rideDateTime.setHours(hours, minutes, 0, 0);
                  }
                  const hoursBefore = Math.round((rideDateTime.getTime() - date.getTime()) / (1000 * 60 * 60));
                  if (hoursBefore > 0) {
                    onUpdateField('reminderHoursBefore', hoursBefore);
                  }
                }
              }}
              amount={state.totalCost}
              currency="USD"
            />
          </View>
        </Animated.View>
      )}

      {/* Optional: Recurring Ride */}
      {state.rideDate && isAfter(new Date(state.rideDate), new Date()) && (
        <Animated.View entering={FadeInUp.delay(545)}>
          <View style={styles.section}>
            <View style={[styles.saveTemplateCard, { 
              backgroundColor: state.isRecurring ? colors.primary + '15' : colors.surface,
              borderColor: state.isRecurring ? colors.primary : colors.border,
            }]}>
              <View style={styles.saveTemplateHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.saveTemplateTitle, { color: colors.textPrimary }]}>
                    🔁 Make This Recurring
                  </Text>
                  <Text style={[styles.saveTemplateDesc, { color: colors.textSecondary }]}>
                    Automatically create this ride on a schedule
                  </Text>
                </View>
                <Switch
                  value={state.isRecurring}
                  onValueChange={(value) => onUpdateField('isRecurring', value)}
                  trackColor={{ false: colors.surfaceVariant, true: colors.primary + '80' }}
                  thumbColor={state.isRecurring ? colors.primary : colors.textTertiary}
                />
              </View>
              
              {state.isRecurring && (
                <View style={{ marginTop: SPACING.md, gap: SPACING.md }}>
                  {/* Pattern Selection */}
                  <View>
                    <Text style={[styles.label, { color: colors.textSecondary, marginBottom: SPACING.sm }]}>
                      Repeat Frequency
                    </Text>
                    <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
                      {(['daily', 'weekly', 'monthly'] as const).map((pattern) => (
                        <Pressable
                          key={pattern}
                          onPress={() => onUpdateField('recurringPattern', pattern)}
                          style={[
                            styles.patternButton,
                            {
                              backgroundColor: state.recurringPattern === pattern
                                ? colors.primary + '20'
                                : colors.surfaceVariant,
                              borderColor: state.recurringPattern === pattern
                                ? colors.primary
                                : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.patternButtonText,
                              {
                                color: state.recurringPattern === pattern
                                  ? colors.primary
                                  : colors.textSecondary,
                                fontWeight: state.recurringPattern === pattern ? '700' : '500',
                              },
                            ]}
                          >
                            {pattern.charAt(0).toUpperCase() + pattern.slice(1)}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                  
                  {state.recurringPattern && (
                    <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                      This ride will be automatically created {state.recurringPattern === 'daily' ? 'every day' : state.recurringPattern === 'weekly' ? 'every week' : 'every month'} starting from {state.rideDate?.toLocaleDateString()}.
                    </Text>
                  )}
                </View>
              )}
            </View>
          </View>
        </Animated.View>
      )}

      {/* Optional: Save as Template */}
      <Animated.View entering={FadeInUp.delay(550)}>
        <View style={[styles.saveTemplateCard, { 
          backgroundColor: state.saveAsTemplate ? colors.primary + '15' : colors.surface,
          borderColor: state.saveAsTemplate ? colors.primary : colors.border,
        }]}>
          <View style={styles.saveTemplateHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.saveTemplateTitle, { color: colors.textPrimary }]}>
                💾 Save as Template
              </Text>
              <Text style={[styles.saveTemplateDesc, { color: colors.textSecondary }]}>
                Reuse this ride configuration later
              </Text>
            </View>
            <Switch
              value={state.saveAsTemplate}
              onValueChange={(value) => onUpdateField('saveAsTemplate', value)}
              trackColor={{ false: colors.surfaceVariant, true: colors.primary + '80' }}
              thumbColor={state.saveAsTemplate ? colors.primary : colors.textTertiary}
            />
          </View>
          
          {state.saveAsTemplate && (
            <TextInput
              value={state.templateName}
              onChangeText={(text) => onUpdateField('templateName', text)}
              placeholder={state.description || "Enter template name (e.g., Home to Work)"}
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.templateNameInput,
                {
                  backgroundColor: colors.surfaceVariant,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />
          )}
        </View>
      </Animated.View>

      {/* Navigation Buttons */}
      <Animated.View entering={FadeInUp.delay(600)} style={styles.navContainer}>
        <BoldActionButton
          title="← Back"
          variant="secondary"
          size="large"
          fullWidth
          onPress={onBack}
          disabled={isSaving}
          style={{ marginBottom: SPACING.sm }}
        />
        <BoldActionButton
          title={isSaving ? (isEditing ? "Updating..." : "Creating...") : (isEditing ? "🚗 Update Ride" : "🚗 Create Ride")}
          variant="primary"
          size="large"
          fullWidth
          onPress={onCreate}
          disabled={isSaving}
          loading={isSaving}
          icon="checkmark-circle"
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
  badgeContainer: {
    alignItems: 'center',
    padding: SPACING.sm,
  },
  badgeText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  detailContent: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  detailLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '500',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  costLabel: {
    fontSize: FONT_SIZES.md,
  },
  costValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
  explanationBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  explanationText: {
    fontSize: FONT_SIZES.sm,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  passengerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  avatarText: {
    color: 'white',
    fontWeight: '700',
    fontSize: FONT_SIZES.sm,
  },
  passengerName: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  passengerAmount: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  postTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  postDescription: {
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  postNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  postNoteText: {
    flex: 1,
    fontSize: FONT_SIZES.xs,
    marginLeft: SPACING.xs,
  },
  saveTemplateCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
  },
  saveTemplateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  saveTemplateTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: 4,
  },
  saveTemplateDesc: {
    fontSize: FONT_SIZES.sm,
  },
  templateNameInput: {
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    fontSize: FONT_SIZES.md,
    borderWidth: 1,
  },
  navContainer: {
    marginTop: SPACING.xl,
  },
});

