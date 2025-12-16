import React, { useMemo, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Switch } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { ChoreWizardState } from '../../hooks/useChoreWizard';

interface Props {
  state: ChoreWizardState;
  onBack: () => void;
  onCreate: () => void;
  updateField?: <K extends keyof ChoreWizardState>(key: K, value: ChoreWizardState[K]) => void;
  members: Array<{ id: string; name: string }>;
  groups?: Array<{ id: string; name: string }>;
}

export default React.memo(function Step3_Review({ state, onBack, onCreate, updateField, members, groups = [] }: Props) {
  const { colors } = useTheme();
  const nameOf = (id?: string) => members.find(m => m.id === id)?.name || '—';
  const groupName = state.groupId ? groups.find(g => g.id === state.groupId)?.name : null;

  return (
    <ScrollView contentContainerStyle={{ padding: SPACING.xl }}>
      <Animated.View entering={FadeInUp.duration(200)} style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{state.title}</Text>
        <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>Group: {groupName || (state.groupId ? state.groupId : 'Individual (no group)')}</Text>
        <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>Category: {state.category}</Text>
        <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>Points: {state.points}</Text>
        <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>Due: {state.dueDate ? new Date(state.dueDate).toDateString() : '—'}</Text>
        <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>Assignment: {state.assignmentMode === 'single' ? nameOf(state.assignees[0]) : state.assignmentMode === 'rotate' ? `${state.rotationPool.length} members (rotate)` : 'Grab task'}</Text>
        <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>Recurrence: {state.recurrence.type}</Text>
        <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>
          Reminders: {state.reminders.enabled 
            ? (state.reminders.when === 'on_due' 
                ? 'On due date' 
                : state.reminders.when === 'day_before' 
                ? '1 day before' 
                : state.reminders.when === 'custom' && state.reminders.minutesBefore
                ? `${state.reminders.minutesBefore} minutes before`
                : 'Custom')
            : 'Off'}
        </Text>
      </Animated.View>

      {/* Optional: Save as Template */}
      {updateField && (
        <View style={{ marginTop: SPACING.lg }}>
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
                  Reuse this configuration later
                </Text>
              </View>
              <Switch
                value={state.saveAsTemplate}
                onValueChange={(value) => updateField('saveAsTemplate', value)}
                trackColor={{ false: colors.surfaceVariant, true: colors.primary + '80' }}
                thumbColor={state.saveAsTemplate ? colors.primary : colors.textTertiary}
              />
            </View>
            
            {state.saveAsTemplate && (
              <Text style={[styles.templateHint, { color: colors.textSecondary }]}>
                Template will be saved as "{state.title}"
              </Text>
            )}
          </View>
        </View>
      )}

      <View style={{ flexDirection: 'row', marginTop: SPACING.xl }}>
        <Pressable onPress={onBack} style={[styles.btn, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>← Back</Text>
        </Pressable>
        <Pressable onPress={onCreate} style={[styles.primaryBtn, { backgroundColor: colors.primary, marginLeft: 8 }]}>
          <Text style={{ color: 'white', fontWeight: '800' }}>Create Chore</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, padding: SPACING.lg },
  title: { fontSize: FONT_SIZES.lg, fontWeight: '800', marginBottom: 6 },
  btn: { flex: 1, height: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { flex: 2, height: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  saveTemplateCard: {
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 2,
  },
  saveTemplateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  saveTemplateTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    marginBottom: 4,
  },
  saveTemplateDesc: {
    fontSize: FONT_SIZES.sm,
  },
  templateHint: {
    fontSize: FONT_SIZES.sm,
    marginTop: SPACING.sm,
    fontStyle: 'italic',
  },
});

