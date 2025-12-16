/**
 * Step 2: People
 * 
 * Second step of billchop wizard - select participants
 * - Split type (Friends | Group)
 * - Smart people picker
 * - Who paid selector
 * - Split method selector
 * - Real-time preview
 */

import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Modal, TextInput } from 'react-native';
import OptimizedFlatList from '../OptimizedFlatList';
import AppIcon from '../AppIcon';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, ICON_SIZES, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { BillchopWizardState } from '../../hooks/useBillchopWizard';
import { BoldActionButton } from '../UIComponents';
import CompactPeoplePicker from '../CompactPeoplePicker';

interface Step2Props {
  state: BillchopWizardState;
  onUpdateField: (field: keyof BillchopWizardState, value: any) => void;
  onNext: () => void;
  onBack: () => void;
  currentUser: any;
  friends: any[];
  groups: any[];
  expenses: any[];
}

export const Step2_People: React.FC<Step2Props> = ({
  state,
  onUpdateField,
  onNext,
  onBack,
  currentUser,
  friends,
  groups,
  expenses,
}) => {
  const { colors, isDark } = useTheme();
  const [showPayerModal, setShowPayerModal] = useState(false);
  const [showSplitMethodModal, setShowSplitMethodModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);

  // Calculate split for preview
  const totalAmount = parseFloat(state.amount) || 0;
  const splitCount = state.selectedFriends.length;
  const amountPerPerson = splitCount > 0 ? totalAmount / splitCount : 0;

  // Get display names
  const validatedFriends = Array.isArray(friends) ? friends : [];
  const getCurrentParticipants = () => {
    return [currentUser, ...validatedFriends].filter((person) => 
      person && state.selectedFriends.includes(person.id)
    );
  };

  const payerName = getCurrentParticipants().find(p => p?.id === state.selectedPayer)?.name || 'You';

  const getSplitMethodLabel = (method: string) => {
    switch (method) {
      case 'equal': return '⚖️ Equal Split';
      case 'percentage': return '📊 By Percentage';
      case 'custom': return '✏️ Custom Amounts';
      default: return 'Split Equally';
    }
  };

  const canProceed = state.selectedFriends.length > 0 && state.selectedPayer;

  // Auto-populate group members when group is selected
  useEffect(() => {
    if (state.splitType === 'group' && state.selectedGroup) {
      const selectedGroupData = groups.find(g => g.id === state.selectedGroup);
      if (selectedGroupData && selectedGroupData.members) {
        // Get all group members (including current user if they're in the group)
        const groupMemberIds: string[] = Array.isArray(selectedGroupData.members) 
          ? selectedGroupData.members
              .map((member: any) => String(member?.id ?? member ?? ''))
              .filter((id: string) => Boolean(id))
          : [];
        
        // Only update if the current selection doesn't match group members
        const currentSelection = new Set(state.selectedFriends);
        const groupMembersSet = new Set<string>(groupMemberIds);
        const isDifferent = 
          currentSelection.size !== groupMembersSet.size ||
          !Array.from(groupMembersSet).every(id => currentSelection.has(id));
        
        if (isDifferent) {
          onUpdateField('selectedFriends', groupMemberIds);
          
          // Auto-select current user as payer if they're in the group and no payer is selected
          if (!state.selectedPayer && currentUser?.id && groupMemberIds.includes(currentUser.id)) {
            onUpdateField('selectedPayer', currentUser.id);
          }
        }
      }
    } else if (state.splitType === 'friends' && state.selectedGroup) {
      // Clear group selection when switching back to friends mode
      onUpdateField('selectedGroup', '');
    }
  }, [state.splitType, state.selectedGroup, groups, currentUser?.id, state.selectedPayer, state.selectedFriends, onUpdateField]);

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Split Type Toggle */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          👥 Split With
        </Text>
        <View style={styles.toggleRow}>
          <Pressable
            onPress={() => onUpdateField('splitType', 'friends')}
            style={[
              styles.toggleButton,
              {
                backgroundColor: state.splitType === 'friends' ? colors.primary : colors.surface,
                borderColor: state.splitType === 'friends' ? colors.primary : colors.border,
              },
            ]}
          >
            <AppIcon 
              name={'people-outline' as any} 
              size={20} 
              color={state.splitType === 'friends' ? 'white' : colors.textSecondary} 
            />
            <Text style={[
              styles.toggleText,
              { color: state.splitType === 'friends' ? 'white' : colors.textPrimary }
            ]}>
              Friends
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onUpdateField('splitType', 'group')}
            style={[
              styles.toggleButton,
              {
                backgroundColor: state.splitType === 'group' ? colors.primary : colors.surface,
                borderColor: state.splitType === 'group' ? colors.primary : colors.border,
              },
            ]}
          >
            <AppIcon 
              name={'people-circle-outline' as any} 
              size={20} 
              color={state.splitType === 'group' ? 'white' : colors.textSecondary} 
            />
            <Text style={[
              styles.toggleText,
              { color: state.splitType === 'group' ? 'white' : colors.textPrimary }
            ]}>
              Group
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Group Selection (if group mode) */}
      {state.splitType === 'group' && (
        <View style={styles.section}>
          <Pressable
            onPress={() => setShowGroupModal(true)}
            style={[
              styles.selector,
              {
                backgroundColor: colors.surface,
                borderColor: state.selectedGroup ? colors.primary : colors.border,
                borderWidth: state.selectedGroup ? 2 : 1,
              },
            ]}
          >
            <Text style={[styles.selectorText, { color: colors.textPrimary }]}>
              {state.selectedGroup && groups.find(g => g.id === state.selectedGroup)?.name || 'Select a group'}
            </Text>
            <AppIcon name={'chevron-down' as any} size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
      )}

      {/* People Picker */}
      <View style={styles.section}>
        {validatedFriends.length > 0 ? (
          <CompactPeoplePicker
            selectedIds={state.selectedFriends}
            onSelectionChange={(ids) => onUpdateField('selectedFriends', ids)}
            availablePeople={[
              ...(currentUser ? [currentUser] : []),
              ...validatedFriends
            ]}
            currentUser={currentUser}
            maxRecentShown={5}
            showSearch={true}
            allowMultiple={true}
            placeholder="Tap to select people..."
            context="expense"
            recentExpenses={expenses.slice(0, 10)}
          />
        ) : (
          <View style={[styles.emptyState, { 
            backgroundColor: colors.warning + '15',
            borderColor: colors.warning,
          }]}>
            <AppIcon name={'people-outline' as any} size={48} color={colors.warning} />
            <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
              No friends added yet
            </Text>
            <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
              Add friends first to split expenses
            </Text>
          </View>
        )}
      </View>

      {/* Real-time Preview */}
      {splitCount > 0 && (
        <View style={styles.section}>
          <View style={[styles.preview, { backgroundColor: colors.primary }]}>
            <View style={styles.previewLeft}>
              <Text style={styles.previewLabel}>
                {getSplitMethodLabel(state.splitMethod)}
              </Text>
              <Text style={styles.previewAmount}>
                ${totalAmount.toFixed(2)} ÷ {splitCount}
              </Text>
            </View>
            <View style={styles.previewRight}>
              <Text style={styles.previewEachLabel}>Each person</Text>
              <Text style={styles.previewEachAmount}>
                ${amountPerPerson.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Who Paid */}
      <View style={styles.section}>
        <Text style={[styles.subLabel, { color: colors.textPrimary }]}>
          💡 Who paid?
        </Text>
        <Pressable
          onPress={() => setShowPayerModal(true)}
          style={[
            styles.selector,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.selectorContent}>
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              <Text style={styles.avatarText}>
                {payerName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={[styles.selectorText, { color: colors.textPrimary }]}>
              {payerName}
            </Text>
          </View>
          <AppIcon name={'chevron-down' as any} size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Split Method */}
      <View style={styles.section}>
        <Text style={[styles.subLabel, { color: colors.textPrimary }]}>
          ⚖️ How to split?
        </Text>
        <Pressable
          onPress={() => setShowSplitMethodModal(true)}
          style={[
            styles.selector,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.selectorText, { color: colors.textPrimary }]}>
            {getSplitMethodLabel(state.splitMethod)}
          </Text>
          <AppIcon name={'chevron-down' as any} size={20} color={colors.textSecondary} />
        </Pressable>

        {/* Custom Amount Inputs (if custom method selected) */}
        {state.splitMethod === 'custom' && getCurrentParticipants().length > 0 && (
          <View style={[styles.customInputsCard, { 
            backgroundColor: colors.surface,
            borderColor: colors.primary,
          }]}>
            <Text style={[styles.customInputsTitle, { color: colors.textPrimary }]}>
              Enter custom amounts:
            </Text>
            {getCurrentParticipants().map((person) => (
              <View key={person.id} style={styles.customInputRow}>
                <Text style={[styles.customInputLabel, { color: colors.textPrimary }]}>
                  {person.name}:
                </Text>
                <View style={styles.customInputWrapper}>
                  <Text style={[styles.customInputCurrency, { color: colors.textPrimary }]}>$</Text>
                  <TextInput
                    value={state.splitAmounts[person.id]?.toString() || ''}
                    onChangeText={(text) => {
                      const cleaned = text.replace(/[^0-9.]/g, '');
                      const amount = parseFloat(cleaned) || 0;
                      onUpdateField('splitAmounts', { ...state.splitAmounts, [person.id]: amount });
                    }}
                    placeholder="0.00"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="decimal-pad"
                    style={[
                      styles.customInput,
                      { 
                        backgroundColor: colors.surfaceVariant,
                        color: colors.textPrimary,
                        borderColor: colors.border,
                      }
                    ]}
                  />
                </View>
              </View>
            ))}
            <View style={[styles.customTotal, { 
              backgroundColor: 
                Math.abs(Object.values(state.splitAmounts).reduce((sum, amt) => sum + amt, 0) - totalAmount) < 0.01
                  ? colors.success + '20'
                  : colors.error + '20',
              borderColor:
                Math.abs(Object.values(state.splitAmounts).reduce((sum, amt) => sum + amt, 0) - totalAmount) < 0.01
                  ? colors.success
                  : colors.error,
            }]}>
              <Text style={[styles.customTotalText, { 
                color:
                  Math.abs(Object.values(state.splitAmounts).reduce((sum, amt) => sum + amt, 0) - totalAmount) < 0.01
                    ? colors.success
                    : colors.error
              }]}>
                Total: ${Object.values(state.splitAmounts).reduce((sum, amt) => sum + amt, 0).toFixed(2)} / ${totalAmount.toFixed(2)}
              </Text>
            </View>
          </View>
        )}

        {/* Percentage Inputs (if percentage method selected) */}
        {state.splitMethod === 'percentage' && getCurrentParticipants().length > 0 && (
          <View style={[styles.customInputsCard, { 
            backgroundColor: colors.surface,
            borderColor: colors.primary,
          }]}>
            <Text style={[styles.customInputsTitle, { color: colors.textPrimary }]}>
              Enter percentages:
            </Text>
            {getCurrentParticipants().map((person) => {
              const percentage = state.splitPercentages[person.id] || 0;
              const amount = (totalAmount * percentage) / 100;
              return (
                <View key={person.id} style={styles.customInputRow}>
                  <Text style={[styles.customInputLabel, { color: colors.textPrimary }]}>
                    {person.name}:
                  </Text>
                  <View style={styles.customInputWrapper}>
                    <TextInput
                      value={state.splitPercentages[person.id]?.toString() || ''}
                      onChangeText={(text) => {
                        const cleaned = text.replace(/[^0-9.]/g, '');
                        const pct = parseFloat(cleaned) || 0;
                        onUpdateField('splitPercentages', { ...state.splitPercentages, [person.id]: pct });
                      }}
                      placeholder="0"
                      placeholderTextColor={colors.textTertiary}
                      keyboardType="decimal-pad"
                      style={[
                        styles.customInput,
                        { 
                          backgroundColor: colors.surfaceVariant,
                          color: colors.textPrimary,
                          borderColor: colors.border,
                        }
                      ]}
                    />
                    <Text style={[styles.percentSign, { color: colors.textPrimary }]}>%</Text>
                    <Text style={[styles.amountPreview, { color: colors.textSecondary }]}>
                      = ${amount.toFixed(2)}
                    </Text>
                  </View>
                </View>
              );
            })}
            <View style={[styles.customTotal, { 
              backgroundColor: 
                Math.abs(Object.values(state.splitPercentages).reduce((sum, pct) => sum + pct, 0) - 100) < 0.01
                  ? colors.success + '20'
                  : colors.error + '20',
              borderColor:
                Math.abs(Object.values(state.splitPercentages).reduce((sum, pct) => sum + pct, 0) - 100) < 0.01
                  ? colors.success
                  : colors.error,
            }]}>
              <Text style={[styles.customTotalText, { 
                color:
                  Math.abs(Object.values(state.splitPercentages).reduce((sum, pct) => sum + pct, 0) - 100) < 0.01
                    ? colors.success
                    : colors.error
              }]}>
                Total: {Object.values(state.splitPercentages).reduce((sum, pct) => sum + pct, 0).toFixed(1)}% / 100%
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Navigation Buttons */}
      <View style={styles.section}>
        <View style={styles.buttonRow}>
          <View style={{ flex: 1, marginRight: SPACING.sm }}>
            <BoldActionButton
              title="← Back"
              variant="secondary"
              size="large"
              onPress={onBack}
            />
          </View>
          <View style={{ flex: 1, marginLeft: SPACING.sm }}>
            <BoldActionButton
              title="Next →"
              icon="arrow-forward"
              variant="primary"
              size="large"
              onPress={onNext}
              disabled={!canProceed}
            />
          </View>
        </View>
        
        {!canProceed && (
          <Text style={[styles.hint, { color: colors.textTertiary }]}>
            Select people and who paid to continue
          </Text>
        )}
      </View>

      {/* Payer Modal */}
      <Modal
        visible={showPayerModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPayerModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => setShowPayerModal(false)} 
          />
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Who Paid?
            </Text>
            <OptimizedFlatList
              data={getCurrentParticipants()}
              keyExtractor={(item) => item?.id || ''}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    onUpdateField('selectedPayer', item.id);
                    setShowPayerModal(false);
                  }}
                  style={[
                    styles.modalOption,
                    {
                      backgroundColor: state.selectedPayer === item.id 
                        ? colors.primary + '20' 
                        : 'transparent',
                      borderColor: state.selectedPayer === item.id 
                        ? colors.primary 
                        : colors.border,
                    },
                  ]}
                >
                  <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                    <Text style={styles.avatarText}>
                      {item.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.modalOptionText, { color: colors.textPrimary }]}>
                    {item.name}
                  </Text>
                  {state.selectedPayer === item.id && (
                    <AppIcon name={'checkmark-circle' as any} size={24} color={colors.primary} />
                  )}
                </Pressable>
              )}
            />
            <BoldActionButton
              title="Done"
              variant="primary"
              size="medium"
              fullWidth
              onPress={() => setShowPayerModal(false)}
              style={{ marginTop: SPACING.lg }}
            />
          </View>
        </View>
      </Modal>

      {/* Split Method Modal */}
      <Modal
        visible={showSplitMethodModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSplitMethodModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => setShowSplitMethodModal(false)} 
          />
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Split Method
            </Text>
            {(['equal', 'percentage', 'custom'] as const).map((method) => (
              <Pressable
                key={method}
                onPress={() => {
                  onUpdateField('splitMethod', method);
                  setShowSplitMethodModal(false);
                }}
                style={[
                  styles.modalOption,
                  {
                    backgroundColor: state.splitMethod === method 
                      ? colors.primary + '20' 
                      : 'transparent',
                    borderColor: state.splitMethod === method 
                      ? colors.primary 
                      : colors.border,
                  },
                ]}
              >
                <Text style={[styles.modalOptionText, { color: colors.textPrimary }]}>
                  {getSplitMethodLabel(method)}
                </Text>
                {state.splitMethod === method && (
                  <AppIcon name={'checkmark-circle' as any} size={24} color={colors.primary} />
                )}
              </Pressable>
            ))}
            <BoldActionButton
              title="Done"
              variant="primary"
              size="medium"
              fullWidth
              onPress={() => setShowSplitMethodModal(false)}
              style={{ marginTop: SPACING.lg }}
            />
          </View>
        </View>
      </Modal>

      {/* Group Modal */}
      <Modal
        visible={showGroupModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGroupModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => setShowGroupModal(false)} 
          />
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Select Group
            </Text>
            {groups.length > 0 ? (
              <OptimizedFlatList
                data={groups}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => {
                      onUpdateField('selectedGroup', item.id);
                      setShowGroupModal(false);
                    }}
                    style={[
                      styles.modalOption,
                      {
                        backgroundColor: state.selectedGroup === item.id 
                          ? colors.primary + '20' 
                          : 'transparent',
                        borderColor: state.selectedGroup === item.id 
                          ? colors.primary 
                          : colors.border,
                      },
                    ]}
                  >
                    <AppIcon name={'people' as any} size={24} color={colors.primary} />
                    <View style={{ flex: 1, marginLeft: SPACING.md }}>
                      <Text style={[styles.modalOptionText, { color: colors.textPrimary }]}>
                        {item.name}
                      </Text>
                      <Text style={[styles.memberCount, { color: colors.textSecondary }]}>
                        {item.members.length} members
                      </Text>
                    </View>
                    {state.selectedGroup === item.id && (
                      <AppIcon name={'checkmark-circle' as any} size={24} color={colors.primary} />
                    )}
                  </Pressable>
                )}
              />
            ) : (
              <View style={[styles.emptyState, { 
                backgroundColor: colors.surfaceVariant,
              }]}>
                <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
                  No groups yet
                </Text>
              </View>
            )}
            <BoldActionButton
              title="Done"
              variant="primary"
              size="medium"
              fullWidth
              onPress={() => setShowGroupModal(false)}
              style={{ marginTop: SPACING.lg }}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.xl,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  label: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  subLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    gap: SPACING.sm,
  },
  toggleText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  selectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  selectorText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  avatarText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 14,
  },
  preview: {
    flexDirection: 'row',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewLeft: {
    flex: 1,
  },
  previewLabel: {
    fontSize: FONT_SIZES.sm,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 4,
  },
  previewAmount: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: 'white',
  },
  previewRight: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  previewEachLabel: {
    fontSize: FONT_SIZES.xs,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 2,
  },
  previewEachAmount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: 'white',
  },
  buttonRow: {
    flexDirection: 'row',
  },
  hint: {
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  emptyState: {
    padding: SPACING.xl,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    borderWidth: 2,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginTop: SPACING.md,
  },
  emptyHint: {
    fontSize: FONT_SIZES.sm,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    marginBottom: SPACING.lg,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
  },
  modalOptionText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    flex: 1,
    marginLeft: SPACING.sm,
  },
  memberCount: {
    fontSize: FONT_SIZES.sm,
    marginTop: 2,
  },
  
  // Custom split inputs
  customInputsCard: {
    marginTop: SPACING.md,
    padding: SPACING.lg,
    borderRadius: RADIUS.md,
    borderWidth: 2,
  },
  customInputsTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  customInputLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    flex: 1,
  },
  customInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 2,
  },
  customInputCurrency: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginRight: SPACING.xs,
  },
  customInput: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    borderWidth: 1,
  },
  percentSign: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginLeft: SPACING.xs,
    marginRight: SPACING.sm,
  },
  amountPreview: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
  },
  customTotal: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    marginTop: SPACING.sm,
  },
  customTotalText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    textAlign: 'center',
  },
});

