import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Modal, Platform, Image, Alert } from 'react-native';
import OptimizedFlatList from '../OptimizedFlatList';
import Animated, { FadeInUp } from 'react-native-reanimated';
import AppIcon from '../AppIcon';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, RADIUS, FONT_SIZES } from '../../constants/designTokens';
import { ChoreWizardState } from '../../hooks/useChoreWizard';
import { choresService } from '../../services/facade/choresService';
import { templatesService, ChoreTemplate } from '../../services/facade/templatesService';
import { RootStackParamList } from '../../types/navigation';
import { getCurrentUserId } from '../../utils/authUtils';
import { 
  safePickImageFromLibrary, 
  safePickImageFromCamera, 
  requestMediaLibraryPermissions, 
  requestCameraPermissions,
  validateImageUri 
} from '../../utils/imageUtils';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface Props {
  state: ChoreWizardState;
  updateField: <K extends keyof ChoreWizardState>(key: K, value: ChoreWizardState[K]) => void;
  onNext: () => void;
  groups: Array<{ id: string; name: string }>;
}

export default React.memo(function Step1_Basics({ state, updateField, onNext, groups }: Props) {
  const { colors } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [templates, setTemplates] = useState<ChoreTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [showGroupPicker, setShowGroupPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [touched, setTouched] = useState<{ title?: boolean; group?: boolean }>({});

  // Load template suggestions
  useEffect(() => {
    loadTemplateSuggestions();
  }, [state.category]);

  const loadTemplateSuggestions = async () => {
    const userId = getCurrentUserId();
    if (!userId) return;
    
    setTemplatesLoading(true);
    try {
      // Get suggested templates (includes user templates + default templates)
      let suggestions = await templatesService.getSuggestedTemplates(userId, 'chore', 10);
      
      // Filter by category if provided
      if (state.category) {
        suggestions = suggestions.filter(t => t.category === state.category);
      }
      
      setTemplates(suggestions.slice(0, 5)); // Show top 5
    } catch (error) {
      console.error('Failed to load chore templates:', error);
      setTemplates([]);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const handleTemplateSelect = (template: ChoreTemplate) => {
    updateField('title', template.name);
    if (template.category) {
      updateField('category', template.category);
    }
    if (template.points) {
      updateField('points', template.points);
    }
    if (template.description) {
      updateField('description', template.description);
    }
    if (template.groupId) {
      updateField('groupId', template.groupId);
    }
    if (template.isRecurring && template.recurringPattern) {
      // Parse recurring pattern if needed
      const pattern = template.recurringPattern;
      if (pattern.includes('daily')) {
        updateField('recurrence', { type: 'daily', interval: 1 });
      } else if (pattern.includes('weekly')) {
        updateField('recurrence', { type: 'weekly', interval: 1 });
      } else if (pattern.includes('monthly')) {
        updateField('recurrence', { type: 'monthly', interval: 1 });
      }
    }
  };

  // ✅ FIX: Allow proceeding if title is set (groupId is optional for individual chores)
  const canNext = state.title.trim();

  const handleAddPhoto = () => {
    Alert.alert(
      'Add Task Photo',
      'Choose how you want to add a photo:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: handleTakePhoto },
        { text: 'Choose from Library', onPress: handlePickPhoto }
      ]
    );
  };

  const handleTakePhoto = async () => {
    try {
      const hasPermission = await requestCameraPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your camera to take task photos.');
        return;
      }

      const imageUri = await safePickImageFromCamera({
        // No forced editing or aspect ratio - use native camera directly
      });

      if (imageUri && validateImageUri(imageUri)) {
        updateField('photo', imageUri);
      } else {
        Alert.alert('Error', 'Failed to take photo. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const handlePickPhoto = async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library to add task photos.');
        return;
      }

      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ['images'],
        // No forced editing or aspect ratio - use original photo like social media apps
      });

      if (imageUri && validateImageUri(imageUri)) {
        updateField('photo', imageUri);
      } else {
        Alert.alert('Error', 'Failed to select image. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: SPACING.xl }}>
      <Animated.View entering={FadeInUp.duration(200)}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>Title</Text>
      <TextInput
        value={state.title}
        onChangeText={(t) => {
          updateField('title', t);
          // Lightweight auto-category based on title
          const detectedCategory = choresService.categories.detect(t);
          if (detectedCategory && detectedCategory.id !== state.category) {
            updateField('category', detectedCategory.id);
          }
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
        placeholder="e.g., Take out trash"
        placeholderTextColor={colors.textTertiary}
        style={[styles.input, { backgroundColor: colors.surface, borderColor: state.title ? colors.primary : colors.border, color: colors.textPrimary }]}
      />
      {!state.title && touched.title && (
        <Text style={{ color: colors.error, marginTop: 4, fontSize: 12 }}>Title is required</Text>
      )}

      <Text style={[styles.label, { color: colors.textPrimary }]}>Group (Optional)</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 8 }}>
        Select a group for shared chores, or skip to assign to an individual in the next step
      </Text>
      <Pressable onPress={() => setShowGroupPicker(true)} style={[styles.select, { borderColor: state.groupId ? colors.primary : colors.border, backgroundColor: colors.surface }]}>
        <Text style={{ color: state.groupId ? colors.textPrimary : colors.textTertiary }}>
          {groups.find(g => g.id === state.groupId)?.name || 'No group (assign to individual)'}
        </Text>
        <AppIcon name={'chevron-down' as any} size={18} color={colors.textSecondary} />
      </Pressable>

      <Modal visible={showGroupPicker} transparent animationType="slide" onRequestClose={() => setShowGroupPicker(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowGroupPicker(false)} />
        <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
          <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Group</Text>
          <OptimizedFlatList
            data={groups.filter((g, i, arr) => g?.id && arr.findIndex(x => x.id === g.id) === i).slice(0, 2)}
            keyExtractor={(item) => `grp_${item.id}`}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  updateField('groupId', item.id);
                  setShowGroupPicker(false);
                  setTouched((prev) => ({ ...prev, group: true }));
                }}
                style={[styles.modalRow, { borderColor: state.groupId === item.id ? colors.primary : colors.border, backgroundColor: state.groupId === item.id ? colors.primary + '15' : 'transparent' }]}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{item.name}</Text>
                {state.groupId === item.id && <AppIcon name={'checkmark-circle' as any} size={20} color={colors.primary} />}
              </Pressable>
            )}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingVertical: SPACING.lg }}>
                <AppIcon name={'people' as any} size={48} color={colors.textTertiary} />
                <Text style={{ color: colors.textTertiary, fontSize: 16, marginTop: 8, textAlign: 'center' }}>
                  No groups available
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 14, marginTop: 4, textAlign: 'center' }}>
                  Create a group to organize your chores
                </Text>
              </View>
            }
          />
          
          {/* Create Group Button - Always visible when no groups or as additional option */}
          <Pressable
            onPress={() => {
              setShowGroupPicker(false);
              // Navigate to CreateGroup screen with callback to return to chore creation
              navigation.navigate('CreateGroup', { 
                returnTo: 'ChoreCreate',
                onGroupCreated: (groupId: string) => {
                  updateField('groupId', groupId);
                  setTouched((prev) => ({ ...prev, group: true }));
                }
              });
            }}
            style={[styles.createGroupBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
          >
            <AppIcon name={'add-circle' as any} size={20} color="white" />
            <Text style={{ color: 'white', fontWeight: '700', marginLeft: 8 }}>
              Create New Group
            </Text>
          </Pressable>
          <Pressable onPress={() => setShowGroupPicker(false)} style={[styles.doneBtn, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>Done</Text>
          </Pressable>
        </View>
      </Modal>

      <Text style={[styles.label, { color: colors.textPrimary }]}>Category</Text>
      <TextInput
        value={state.category}
        onChangeText={(t) => updateField('category', t)}
        placeholder="e.g., cleaning"
        placeholderTextColor={colors.textTertiary}
        style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
      />

      <Text style={[styles.label, { color: colors.textPrimary }]}>Points</Text>
      <TextInput
        value={String(state.points)}
        keyboardType="number-pad"
        onChangeText={(t) => updateField('points', Math.max(0, parseInt(t || '0', 10)))}
        style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
      />

      {/* Task Photo - Optional */}
      <Text style={[styles.label, { color: colors.textPrimary }]}>Task Photo (Optional)</Text>
      {state.photo ? (
        <View style={{ marginBottom: 16 }}>
          <Image
            source={{ uri: state.photo }}
            style={{
              width: '100%',
              height: 120,
              borderRadius: 12,
              backgroundColor: colors.surfaceVariant,
              marginBottom: 8
            }}
            resizeMode="cover"
          />
          <Pressable
            onPress={() => updateField('photo', undefined)}
            style={{
              backgroundColor: colors.error + '20',
              borderRadius: 8,
              paddingVertical: 8,
              paddingHorizontal: 12,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.error + '40'
            }}
          >
            <Text style={{ color: colors.error, fontWeight: '600', fontSize: 14 }}>
              Remove Photo
            </Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={handleAddPhoto}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 20,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: colors.border,
            borderStyle: 'dashed',
            minHeight: 100,
            marginBottom: 16
          }}
        >
          <AppIcon name={'camera' as any} size={32} color={colors.textSecondary} />
          <Text style={{
            fontSize: 14,
            color: colors.textSecondary,
            marginTop: 8,
            textAlign: 'center'
          }}>
            Add photo for task reference
          </Text>
          <Text style={{
            fontSize: 12,
            color: colors.textTertiary,
            marginTop: 4,
            textAlign: 'center'
          }}>
            Tap to take photo or choose from library
          </Text>
        </Pressable>
      )}

      {/* Due date quick picks */}
      <Text style={[styles.label, { color: colors.textPrimary }]}>Due</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {[
          { label: 'Today', date: new Date() },
          { label: 'Tomorrow', date: (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d; })() },
          { label: 'This Week', date: (() => { const d = new Date(); const day = d.getDay(); const add = Math.max(0, 6 - day); d.setDate(d.getDate() + add); return d; })() },
        ].map(opt => (
          <Pressable key={opt.label} onPress={() => updateField('dueDate', opt.date)} style={[styles.chip, { borderColor: state.dueDate && new Date(state.dueDate).toDateString() === opt.date.toDateString() ? colors.primary : colors.border, backgroundColor: state.dueDate && new Date(state.dueDate).toDateString() === opt.date.toDateString() ? colors.primary + '20' : 'transparent' }]}>
            <Text style={{ color: state.dueDate && new Date(state.dueDate).toDateString() === opt.date.toDateString() ? colors.primary : colors.textSecondary, fontWeight: '700' }}>{opt.label}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setShowDatePicker(true)} style={[styles.chip, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>Pick date…</Text>
        </Pressable>
      </View>

      {/* Simple native/fallback date picker */}
      {showDatePicker && (
        <Modal transparent animationType="fade" onRequestClose={() => setShowDatePicker(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowDatePicker(false)} />
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Due Date</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {[0,1,2,3,4,5,6,7].map(offset => {
                const d = new Date(); d.setDate(d.getDate() + offset);
                const label = d.toDateString();
                const active = state.dueDate && new Date(state.dueDate).toDateString() === d.toDateString();
                return (
                  <Pressable key={`d_${offset}`} onPress={() => updateField('dueDate', d)} style={[styles.modalRow, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary + '15' : 'transparent' }]}>
                    <Text style={{ color: colors.textPrimary }}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable onPress={() => setShowDatePicker(false)} style={[styles.doneBtn, { backgroundColor: colors.surfaceVariant }]}>
              <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>Done</Text>
            </Pressable>
          </View>
        </Modal>
      )}

      {/* Quick templates */}
      {templatesLoading && (
        <View style={{ marginTop: SPACING.lg, alignItems: 'center', paddingVertical: SPACING.md }}>
          <Text style={{ color: colors.textSecondary }}>Loading templates...</Text>
        </View>
      )}
      {!templatesLoading && templates.length > 0 && (
        <View style={{ marginTop: SPACING.lg }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>⚡ Quick Templates</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
            {templates.map(t => (
              <Pressable 
                key={t.id} 
                onPress={() => handleTemplateSelect(t)} 
                style={[styles.templateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: '800' }} numberOfLines={1}>{t.name}</Text>
                {(t.category || t.points) && (
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                    {t.category || ''} {t.category && t.points ? '•' : ''} {t.points ? `${t.points} pts` : ''}
                  </Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <Pressable onPress={onNext} disabled={!canNext} style={[styles.nextBtn, { backgroundColor: canNext ? colors.primary : colors.surfaceVariant }]}>
        <Text style={{ color: canNext ? 'white' : colors.textSecondary, fontWeight: '700' }}>Next →</Text>
      </Pressable>
      </Animated.View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  label: { fontSize: FONT_SIZES.md, fontWeight: '700', marginBottom: SPACING.sm, marginTop: SPACING.md },
  input: { borderWidth: 2, borderRadius: RADIUS.md, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  select: { borderWidth: 2, borderRadius: RADIUS.md, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full, borderWidth: 2, marginRight: 8, marginBottom: 8 },
  templateCard: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: 1, marginRight: 8, minWidth: 160 },
  nextBtn: { marginTop: SPACING.xl, height: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.xl, maxHeight: '60%' },
  modalTitle: { fontSize: FONT_SIZES.lg, fontWeight: '800', marginBottom: SPACING.md },
  modalRow: { paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  createGroupBtn: { marginTop: SPACING.md, height: 48, borderRadius: RADIUS.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  doneBtn: { marginTop: SPACING.md, height: 44, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' }
});

