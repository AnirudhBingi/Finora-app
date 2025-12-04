import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { UnifiedCommunityService } from '../services/UnifiedCommunityService';
import { CommunityEvent } from '../types';
import {
  useDraftManager,
  useImageManager,
  useFormValidation,
  useCharacterCount,
} from './forms/BaseFormHooks';
import {
  FormSection,
  FormInput,
  SelectionGrid,
  ImageGrid,
  FormActions,
  DraftStatus,
} from './forms/FormComponents';

interface CreateEventFormProps {
  onClose: () => void;
  onSuccess: (eventId: string) => void;
}

export default function CreateEventForm({ onClose, onSuccess }: CreateEventFormProps) {
  const { colors } = useTheme();
  const { currentUser } = useUserStore();
  
  // Safety check for colors
  if (!colors) {
    return (
      <View style={styles.container}>
        <Text>Loading theme...</Text>
      </View>
    );
  }
  const communityService = UnifiedCommunityService.getInstance();

  // Form data with draft management
  const initialData = {
    title: '',
    description: '',
    location: '',
    city: '',
    startDate: '',
    endDate: '',
    maxAttendees: '',
    eventType: 'social' as const,
    isPublic: true,
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    showDraftSaved,
    clearDraft,
    updateData,
    showDraftSavedMessage,
  } = useDraftManager('community_event_draft', initialData, [
    initialData.title,
    initialData.description,
    initialData.location,
    initialData.city,
    initialData.startDate,
    initialData.endDate,
    initialData.maxAttendees,
    initialData.eventType,
    initialData.isPublic,
    initialData.images,
  ]);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(5);

  // Form validation
  const { validateRequired, validateLength, validateNumber } = useFormValidation();

  // Character counts
  const titleCount = useCharacterCount(100);
  const descriptionCount = useCharacterCount(500);

  // UI state
  const [loading, setLoading] = useState(false);

  // Update data when images change
  React.useEffect(() => {
    updateData({ images });
  }, [images]);

  // Update character counts
  React.useEffect(() => {
    titleCount.updateCount(data.title);
  }, [data.title]);

  React.useEffect(() => {
    descriptionCount.updateCount(data.description);
  }, [data.description]);

  const eventTypes = [
    { id: 'social', label: 'Social', icon: 'people', color: '#10B981' },
    { id: 'study_group', label: 'Study Group', icon: 'book', color: '#3B82F6' },
    { id: 'meetup', label: 'Meetup', icon: 'people-circle', color: '#F59E0B' },
    { id: 'workshop', label: 'Workshop', icon: 'construct', color: '#8B5CF6' },
    { id: 'other', label: 'Other', icon: 'ellipsis-horizontal', color: '#EC4899' },
  ];

  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'an event title')) return false;
    if (!validateLength(data.title, 'Title', 5, 100)) return false;
    if (!validateRequired(data.description, 'an event description')) return false;
    if (!validateLength(data.description, 'Description', 10, 500)) return false;
    if (!validateRequired(data.location, 'an event location')) return false;
    if (!validateRequired(data.city, 'a city')) return false;
    if (!validateRequired(data.startDate, 'a start date')) return false;
    if (!validateRequired(data.endDate, 'an end date')) return false;
    
    // Validate dates
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);
    if (startDate >= endDate) {
      Alert.alert('Invalid Dates', 'End date must be after start date.');
      return false;
    }

    // Validate max attendees if provided
    if (data.maxAttendees && !validateNumber(data.maxAttendees, 'Max attendees', 1, 1000)) {
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    setLoading(true);
    try {
      const eventData: Omit<CommunityEvent, 'id' | 'createdAt' | 'currentAttendees' | 'attendees'> = {
        title: data.title.trim(),
        description: data.description.trim(),
        organizerId: currentUser.id,
        organizerName: currentUser.name,
        eventType: data.eventType,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        location: {
          address: data.location.trim(),
          city: data.city.trim(),
        },
        maxAttendees: data.maxAttendees ? parseInt(data.maxAttendees) : undefined,
        images: images,
        isPublic: data.isPublic,
        status: 'upcoming',
      };

      const eventId = await communityService.createEvent(eventData);
      
      // Clear draft on success
      clearDraft();
      
      Alert.alert(
        'Success! 🎉',
        'Event created successfully!',
        [{ text: 'Great!', onPress: () => onSuccess(eventId) }]
      );
    } catch (error) {
      console.error('Error creating event:', error);
      Alert.alert('Error', 'Failed to create event. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => {
            clearDraft();
            onClose();
          }},
        ]
      );
    } else {
      onClose();
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Draft Status */}
        <DraftStatus
          hasUnsavedChanges={hasUnsavedChanges}
          showDraftSaved={showDraftSaved}
          onShowDraftSaved={showDraftSavedMessage}
        />

        {/* Event Details */}
        <FormSection title="Event Details" icon="calendar">
          <FormInput
            label="Event Title"
            value={data.title}
            onChangeText={(text) => updateData({ title: text })}
            placeholder="Enter event title..."
            maxLength={100}
            characterCount={titleCount.count}
            characterLimit={100}
            required
          />

          <FormInput
            label="Description"
            value={data.description}
            onChangeText={(text) => updateData({ description: text })}
            placeholder="Describe your event..."
            multiline
            numberOfLines={4}
            maxLength={500}
            characterCount={descriptionCount.count}
            characterLimit={500}
            required
          />

          <FormInput
            label="Address"
            value={data.location}
            onChangeText={(text) => updateData({ location: text })}
            placeholder="Street address or venue name"
            required
          />

          <FormInput
            label="City"
            value={data.city}
            onChangeText={(text) => updateData({ city: text })}
            placeholder="City name"
            required
          />
        </FormSection>

        {/* Date & Time */}
        <FormSection title="Date & Time" icon="time">
          <FormInput
            label="Start Date & Time"
            value={data.startDate}
            onChangeText={(text) => updateData({ startDate: text })}
            placeholder="YYYY-MM-DD HH:MM"
            required
          />

          <FormInput
            label="End Date & Time"
            value={data.endDate}
            onChangeText={(text) => updateData({ endDate: text })}
            placeholder="YYYY-MM-DD HH:MM"
            required
          />

          <FormInput
            label="Max Attendees (Optional)"
            value={data.maxAttendees}
            onChangeText={(text) => updateData({ maxAttendees: text })}
            placeholder="Leave empty for unlimited"
            keyboardType="numeric"
          />
        </FormSection>

        {/* Event Type */}
        <FormSection title="Event Type" icon="grid">
          <SelectionGrid
            options={eventTypes}
            selectedValue={data.eventType}
            onSelect={(eventType) => updateData({ eventType })}
          />
        </FormSection>

        {/* Images */}
        <FormSection title="Event Photos" icon="camera">
          <ImageGrid
            images={images}
            onPickImages={pickImages}
            onRemoveImage={removeImage}
            maxImages={5}
          />
        </FormSection>

        {/* Privacy */}
        <FormSection title="Privacy" icon="shield">
          <TouchableOpacity
            style={[styles.privacyToggle, { borderColor: colors.border }]}
            onPress={() => updateData({ isPublic: !data.isPublic })}
          >
            <Ionicons 
              name={data.isPublic ? "globe" : "lock-closed"} 
              size={20} 
              color={colors.primary} 
            />
            <Text style={[styles.privacyText, { color: colors.textPrimary }]}>
              {data.isPublic ? "Public Event - Visible to all community members" : "Private Event - Only visible to friends"}
            </Text>
          </TouchableOpacity>
        </FormSection>

        {/* Form Actions */}
        <FormActions
          onCancel={handleCancel}
          onSubmit={handleSubmit}
          submitLabel="Create Event"
          loading={loading}
          disabled={!data.title.trim() || !data.description.trim() || !data.location.trim() || !data.city.trim() || !data.startDate || !data.endDate}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  privacyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  privacyText: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
});
