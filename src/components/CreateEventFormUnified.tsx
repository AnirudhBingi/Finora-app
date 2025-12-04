import React from 'react';
import { Alert } from 'react-native';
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
import UnifiedFormLayout from './forms/UnifiedFormLayout';
import UnifiedFormSection from './forms/UnifiedFormSection';
import UnifiedFormInput from './forms/UnifiedFormInput';
import UnifiedSelectionGrid from './forms/UnifiedSelectionGrid';
import UnifiedImageGrid from './forms/UnifiedImageGrid';
import UnifiedToggle from './forms/UnifiedToggle';

interface CreateEventFormUnifiedProps {
  onClose: () => void;
  onSuccess: (eventId: string) => void;
}

export default function CreateEventFormUnified({ onClose, onSuccess }: CreateEventFormUnifiedProps) {
  const { colors } = useTheme();
  const { currentUser } = useUserStore();
  
  // Safety check for colors
  if (!colors) {
    return null;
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
    updateData,
    clearDraft,
  } = useDraftManager('community_event_draft', initialData, []);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(5);

  // Form validation
  const { validateRequired, validateLength, validateNumber } = useFormValidation();

  // Character counting
  const titleCount = useCharacterCount(data.title, 100);
  const descriptionCount = useCharacterCount(data.description, 500);

  // Update images in data when images change
  React.useEffect(() => {
    updateData({ images });
  }, [images]);

  // Character counts are handled automatically by useCharacterCount hook

  // Event type options
  const eventTypes = [
    { id: 'social', label: 'Social', icon: 'people', color: '#10B981', description: 'Meet and greet' },
    { id: 'study_group', label: 'Study Group', icon: 'book', color: '#3B82F6', description: 'Learning together' },
    { id: 'meetup', label: 'Meetup', icon: 'calendar', color: '#8B5CF6', description: 'Community gathering' },
    { id: 'workshop', label: 'Workshop', icon: 'construct', color: '#F59E0B', description: 'Hands-on learning' },
    { id: 'other', label: 'Other', icon: 'ellipsis-horizontal', color: '#6B7280', description: 'Something else' },
  ];

  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'a title for your event')) return false;
    if (!validateLength(data.title, 'Title', 5, 100)) return false;
    if (!validateRequired(data.description, 'a description for your event')) return false;
    if (!validateLength(data.description, 'Description', 10, 500)) return false;
    if (!validateRequired(data.location, 'a location for your event')) return false;
    if (!validateRequired(data.city, 'a city for your event')) return false;
    if (!validateRequired(data.startDate, 'a start date for your event')) return false;
    if (!validateRequired(data.endDate, 'an end date for your event')) return false;
    if (data.maxAttendees && !validateNumber(data.maxAttendees, 'Max Attendees')) return false;
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const eventData: Omit<CommunityEvent, 'id' | 'createdAt' | 'currentAttendees' | 'attendees'> = {
        organizerId: currentUser.id,
        organizerName: currentUser.name,
        title: data.title.trim(),
        description: data.description.trim(),
        eventType: data.eventType,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        location: {
          address: data.location.trim(),
          city: data.city.trim(),
        },
        maxAttendees: data.maxAttendees ? Number(data.maxAttendees) : undefined,
        isPublic: data.isPublic,
        images: data.images,
        status: 'upcoming' as const,
      };

      const eventId = await communityService.createEvent(eventData);
      await clearDraft();
      onSuccess(eventId);
    } catch (error) {
      console.error('Error creating event:', error);
      Alert.alert('Error', 'Failed to create event. Please try again.');
    }
  };

  return (
    <UnifiedFormLayout
      title="Create Event"
      subtitle="Organize a community event"
      icon="calendar"
      hasUnsavedChanges={hasUnsavedChanges}
      onSave={handleSubmit}
      onCancel={onClose}
      saveButtonText="Create Event"
      cancelButtonText="Cancel"
    >
      {/* Event Type */}
      <UnifiedFormSection
        title="Event Type"
        subtitle="What kind of event are you organizing?"
        icon="grid"
        isRequired
      >
        <UnifiedSelectionGrid
          options={eventTypes}
          selectedValue={data.eventType}
          onSelect={(eventType) => updateData({ eventType: eventType as any })}
          columns={3}
        />
      </UnifiedFormSection>

      {/* Event Details */}
      <UnifiedFormSection
        title="Event Details"
        subtitle="Tell us about your event"
        icon="information-circle"
        isRequired
      >
        <UnifiedFormInput
          label="Event Title"
          value={data.title}
          onChangeText={(title) => updateData({ title })}
          placeholder="Enter event title..."
          maxLength={100}
          characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
          required
          icon="pencil"
        />

        <UnifiedFormInput
          label="Description"
          value={data.description}
          onChangeText={(description) => updateData({ description })}
          placeholder="Describe your event..."
          multiline
          numberOfLines={4}
          maxLength={500}
          characterCount={{ current: descriptionCount.count, max: descriptionCount.maxLength }}
          required
          icon="document-text"
        />
      </UnifiedFormSection>

      {/* Location & Time */}
      <UnifiedFormSection
        title="Location & Time"
        subtitle="Where and when will it happen?"
        icon="location"
        isRequired
      >
        <UnifiedFormInput
          label="Address"
          value={data.location}
          onChangeText={(location) => updateData({ location })}
          placeholder="Enter full address..."
          required
          icon="map"
        />

        <UnifiedFormInput
          label="City"
          value={data.city}
          onChangeText={(city) => updateData({ city })}
          placeholder="Enter city..."
          required
          icon="location"
        />

        <UnifiedFormInput
          label="Start Date & Time"
          value={data.startDate}
          onChangeText={(startDate) => updateData({ startDate })}
          placeholder="e.g., 2024-09-15 18:00"
          required
          icon="time"
        />

        <UnifiedFormInput
          label="End Date & Time"
          value={data.endDate}
          onChangeText={(endDate) => updateData({ endDate })}
          placeholder="e.g., 2024-09-15 21:00"
          required
          icon="time"
        />
      </UnifiedFormSection>

      {/* Event Settings */}
      <UnifiedFormSection
        title="Event Settings"
        subtitle="Configure your event"
        icon="settings"
      >
        <UnifiedFormInput
          label="Max Attendees (Optional)"
          value={data.maxAttendees}
          onChangeText={(maxAttendees) => updateData({ maxAttendees })}
          placeholder="0"
          keyboardType="numeric"
          icon="people"
        />

        <UnifiedToggle
          label="Public event"
          description="Visible to all community members"
          value={data.isPublic}
          onToggle={(isPublic) => updateData({ isPublic })}
          icon="globe"
        />
      </UnifiedFormSection>

      {/* Photos */}
      <UnifiedFormSection
        title="Photos"
        subtitle="Add photos to promote your event"
        icon="camera"
        isLast
      >
        <UnifiedImageGrid
          images={data.images}
          onAddImages={pickImages}
          onRemoveImage={removeImage}
          maxImages={5}
        />
      </UnifiedFormSection>
    </UnifiedFormLayout>
  );
}
