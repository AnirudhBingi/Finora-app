import React, { useMemo, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, TextInput } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import AppIcon from '../AppIcon';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { ChoreWizardState } from '../../hooks/useChoreWizard';

interface Props {
  state: ChoreWizardState;
  updateField: <K extends keyof ChoreWizardState>(key: K, value: ChoreWizardState[K]) => void;
  onNext: () => void;
  onBack: () => void;
  members: Array<{ id: string; name: string }>;
}

export default React.memo(function Step2_PeopleAndSchedule({ state, updateField, onNext, onBack, members }: Props) {
  const { colors } = useTheme();

  const toggleAssignee = (id: string) => {
    if (state.assignmentMode === 'single') {
      updateField('assignees', state.assignees.includes(id) ? [] : [id]);
      return;
    }
    const arr = state.assignmentMode === 'rotate' ? state.rotationPool : state.assignees;
    const next = arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];
    updateField(state.assignmentMode === 'rotate' ? 'rotationPool' : 'assignees' as any, next as any);
  };

  // ✅ FIX: Update validation to handle optional groupId
  const canNext = (
    (state.assignmentMode === 'single' && state.assignees.length > 0) ||
    (state.assignmentMode === 'rotate' && state.rotationPool.length >= 2 && state.groupId) ||
    (state.assignmentMode === 'grab' && state.groupId)
  );

  const recurrenceSummary = () => {
    const r = state.recurrence;
    if (r.type === 'none') return 'Does not repeat';
    if (r.type === 'daily') return 'Every day';
    if (r.type === 'weekly') return 'Every week';
    if (r.type === 'monthly') return 'Every month';
    if (r.type === 'custom') {
      const interval = r.interval || 1;
      const weekdays = (r.weekdays || []).map(i => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]).join(', ');
      return `Every ${interval} week${interval>1?'s':''}${weekdays ? ` on ${weekdays}` : ''}`;
    }
    return '';
  };

  const rotationPreview = () => {
    if (state.assignmentMode !== 'rotate' || state.rotationPool.length === 0) return '';
    const [next, ...rest] = state.rotationPool;
    const nextName = members.find(m => m.id === next)?.name || '—';
    const thenName = rest.length ? (members.find(m => m.id === rest[0])?.name || '—') : '';
    return `Next up: ${nextName}${thenName ? `, then ${thenName}` : ''}`;
  };

  const RecurrenceChip = ({ label, type }: { label: string; type: ChoreWizardState['recurrence']['type'] }) => (
    <Pressable onPress={() => updateField('recurrence', { type }) as any} style={[styles.chip, { borderColor: state.recurrence.type === type ? colors.primary : colors.border, backgroundColor: state.recurrence.type === type ? colors.primary + '22' : 'transparent' }]}>
      <Text style={{ color: state.recurrence.type === type ? colors.primary : colors.textSecondary }}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: SPACING.xl }}>
      <Animated.View entering={FadeInUp.duration(200)}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Assignment</Text>
      <View style={{ flexDirection: 'row', marginBottom: SPACING.md }}>
        {(['single', 'rotate', 'grab'] as const).map(mode => (
          <Pressable key={mode} onPress={() => updateField('assignmentMode', mode)} style={[styles.modeBtn, { borderColor: state.assignmentMode === mode ? colors.primary : colors.border, backgroundColor: state.assignmentMode === mode ? colors.primary + '22' : 'transparent' }]}>
            <Text style={{ color: state.assignmentMode === mode ? colors.primary : colors.textSecondary, fontWeight: '700' }}>{mode === 'single' ? 'Single' : mode === 'rotate' ? 'Rotate' : 'Grab task'}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
        {state.assignmentMode === 'rotate' ? 'Rotation Pool' : 
         state.assignmentMode === 'grab' ? 'Grab Task Info' : 'Assignee'}
      </Text>
      
      {state.assignmentMode === 'grab' ? (
        <View style={[styles.grabInfoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppIcon name={'hand-left' as any} size={24} color={colors.accent} />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={[styles.grabTitle, { color: colors.textPrimary }]}>
              Grab Task Available
            </Text>
            <Text style={[styles.grabDescription, { color: colors.textSecondary }]}>
              Anyone in the group can claim this task. First person to grab it gets assigned.
            </Text>
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {members.map(m => {
            const active = state.assignmentMode === 'rotate' ? state.rotationPool.includes(m.id) : state.assignees.includes(m.id);
            // ✅ FIX: Show "You" clearly for current user
            const displayName = m.name === 'You' || (m.name && m.name.toLowerCase().includes('you')) ? 'You' : m.name;
            const isCurrentUser = displayName === 'You';
            return (
              <Pressable key={m.id} onPress={() => toggleAssignee(m.id)} style={[styles.userChip, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary + '20' : 'transparent' }]}>
                <AppIcon name={isCurrentUser ? ('person' as any) : ('person-circle' as any)} size={18} color={active ? colors.primary : colors.textSecondary} />
                <Text style={{ color: active ? colors.primary : colors.textSecondary, marginLeft: 6, fontWeight: '700' }}>{displayName}</Text>
                {isCurrentUser && (
                  <Text style={{ color: active ? colors.primary : colors.textSecondary, marginLeft: 4, fontSize: 11, opacity: 0.7 }}>(Me)</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      )}
      {state.assignmentMode === 'single' && state.assignees.length === 0 && (
        <Text style={{ color: colors.error, marginTop: 4, fontSize: 12 }}>Select an assignee (you can choose "You" or a friend)</Text>
      )}
      {state.assignmentMode === 'rotate' && state.rotationPool.length < 2 && (
        <Text style={{ color: colors.error, marginTop: 4, fontSize: 12 }}>Pick at least 2 people for rotation</Text>
      )}
      {state.assignmentMode === 'rotate' && !state.groupId && (
        <Text style={{ color: colors.error, marginTop: 4, fontSize: 12 }}>Rotation requires a group to be selected</Text>
      )}
      {state.assignmentMode === 'grab' && !state.groupId && (
        <Text style={{ color: colors.error, marginTop: 4, fontSize: 12 }}>Grab tasks require a group to be selected</Text>
      )}

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recurrence</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <RecurrenceChip label="None" type="none" />
        <RecurrenceChip label="Daily" type="daily" />
        <RecurrenceChip label="Weekly" type="weekly" />
        <RecurrenceChip label="Monthly" type="monthly" />
      </View>
      <Text style={{ color: colors.textSecondary, marginTop: 4 }}>{recurrenceSummary()}</Text>

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{state.assignmentMode === 'rotate' ? 'Rotation Pool' : 'Assignee'}</Text>
      {state.assignmentMode === 'rotate' && (
        <Text style={{ color: colors.textSecondary, marginTop: 4 }}>{rotationPreview()}</Text>
      )}

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Reminders</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {(['on_due', 'day_before', 'custom'] as const).map(opt => (
          <Pressable 
            key={opt} 
            onPress={() => {
              if (opt === 'custom') {
                updateField('reminders', { ...state.reminders, enabled: true, when: 'custom', minutesBefore: state.reminders.minutesBefore || 60 });
              } else {
                updateField('reminders', { ...state.reminders, enabled: true, when: opt });
              }
            }} 
            style={[styles.chip, { 
              borderColor: state.reminders.enabled && state.reminders.when === opt ? colors.primary : colors.border, 
              backgroundColor: state.reminders.enabled && state.reminders.when === opt ? colors.primary + '22' : 'transparent' 
            }]}
          >
            <Text style={{ color: state.reminders.enabled && state.reminders.when === opt ? colors.primary : colors.textSecondary }}>
              {opt === 'on_due' ? 'On due' : opt === 'day_before' ? 'Day before' : 'Custom'}
            </Text>
          </Pressable>
        ))}
        <Pressable 
          onPress={() => {
            updateField('reminders', { enabled: false, when: 'on_due' });
          }} 
          style={[styles.chip, { 
            borderColor: !state.reminders.enabled ? colors.primary : colors.border, 
            backgroundColor: !state.reminders.enabled ? colors.primary + '22' : 'transparent' 
          }]}
        >
          <Text style={{ color: !state.reminders.enabled ? colors.primary : colors.textSecondary }}>Off</Text>
        </Pressable>
      </View>
      {state.reminders.enabled && state.reminders.when === 'custom' && (
        <View style={{ marginTop: SPACING.md }}>
          <Text style={{ color: colors.textSecondary, marginBottom: SPACING.sm, fontSize: FONT_SIZES.sm }}>
            Minutes before due date:
          </Text>
          <TextInput
            style={[styles.customInput, { 
              backgroundColor: colors.surface, 
              borderColor: colors.border, 
              color: colors.textPrimary 
            }]}
            value={state.reminders.minutesBefore?.toString() || ''}
            onChangeText={(text) => {
              const minutes = parseInt(text, 10);
              if (!isNaN(minutes) && minutes > 0) {
                updateField('reminders', { ...state.reminders, minutesBefore: minutes });
              } else if (text === '') {
                updateField('reminders', { ...state.reminders, minutesBefore: undefined });
              }
            }}
            placeholder="60"
            placeholderTextColor={colors.textTertiary}
            keyboardType="numeric"
          />
          <Text style={{ color: colors.textTertiary, marginTop: SPACING.xs, fontSize: FONT_SIZES.xs }}>
            Reminder will be sent this many minutes before the due date
          </Text>
        </View>
      )}

      <View style={{ flexDirection: 'row', marginTop: SPACING.xl }}>
        <Pressable onPress={onBack} style={[styles.navBtn, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>← Back</Text>
        </Pressable>
        <Pressable onPress={onNext} disabled={!canNext} style={[styles.nextBtn, { backgroundColor: canNext ? colors.primary : colors.surfaceVariant, marginLeft: 8 }]}>
          <Text style={{ color: canNext ? 'white' : colors.textSecondary, fontWeight: '800' }}>Next →</Text>
        </Pressable>
      </View>
      </Animated.View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  sectionTitle: { fontSize: FONT_SIZES.md, fontWeight: '800', marginBottom: SPACING.sm, marginTop: SPACING.md },
  modeBtn: { borderWidth: 1, borderRadius: RADIUS.full, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8 },
  userChip: { borderWidth: 1, borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 6, marginRight: 8, marginBottom: 8, flexDirection: 'row', alignItems: 'center' },
  chip: { borderWidth: 1, borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 6, marginRight: 8, marginBottom: 8 },
  navBtn: { flex: 1, height: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  nextBtn: { flex: 1, height: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  grabInfoCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: SPACING.md, 
    borderRadius: RADIUS.md, 
    borderWidth: 1,
    marginBottom: SPACING.sm 
  },
  grabTitle: { fontSize: FONT_SIZES.md, fontWeight: '700', marginBottom: 4 },
  grabDescription: { fontSize: FONT_SIZES.sm, lineHeight: 18 },
  customInput: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    minHeight: 44,
  },
});

