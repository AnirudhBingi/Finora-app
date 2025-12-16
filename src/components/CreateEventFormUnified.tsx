import React from 'react';
import { Alert, View, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { communityService } from '../services/facade/communityService';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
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

const CreateEventFormUnified = React.memo(function CreateEventFormUnified({ onClose, onSuccess }: CreateEventFormUnifiedProps) {
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  
  // Safety check for colors
  if (!colors) {
    return null;
  }
  
  const eventsApi = communityService.events;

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
    coverImage: '',
    latitude: '',
    longitude: '',
  };

  const {
    data,
    hasUnsavedChanges,
    updateData,
    clearDraft,
  } = useDraftManager('event', initialData, []);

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

  // ✅ FIXED: Business logic extracted to service
  const validateForm = (): boolean => {
    const validationRules = {
      title: { required: true, minLength: 5, maxLength: 100 },
      description: { required: true, minLength: 10, maxLength: 500 },
      location: { required: true },
      city: { required: true },
      startDate: { required: true },
      endDate: { required: true },
      maxAttendees: { required: false, min: 1 },
      latitude: { required: false, custom: (val: any) => val && isNaN(Number(val)) ? 'Invalid latitude' : null },
      longitude: { required: false, custom: (val: any) => val && isNaN(Number(val)) ? 'Invalid longitude' : null },
    };

    const result = advancedFeaturesService.utilities.formValidation.validateFields(data, validationRules);
    
    if (!result.isValid && result.firstError) {
      Alert.alert('Validation Error', result.firstError);
      return false;
    }

    // Validate date range
    const dateRangeResult = advancedFeaturesService.utilities.formValidation.validateDateRange(
      data.startDate,
      data.endDate,
      'date'
    );
    if (!dateRangeResult.isValid && dateRangeResult.error) {
      Alert.alert('Validation Error', dateRangeResult.error);
      return false;
    }

    // Validate coordinates if provided
    if (data.latitude && data.longitude) {
      const coordResult = advancedFeaturesService.utilities.formValidation.validateCoordinates({
        lat: Number(data.latitude),
        lng: Number(data.longitude),
      });
      if (!coordResult.isValid && coordResult.error) {
        Alert.alert('Validation Error', coordResult.error);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const eventData: Omit<CommunityEvent, 'id'> = {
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
          coordinates: (data.latitude && data.longitude) ? { latitude: Number(data.latitude), longitude: Number(data.longitude) } : undefined,
        },
        maxAttendees: data.maxAttendees ? Number(data.maxAttendees) : undefined,
        isPublic: data.isPublic,
        images: data.images,
        coverImage: data.coverImage || undefined,
        status: 'upcoming',
        currentAttendees: 0,
        attendees: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const eventId = await eventsApi.createEvent(eventData);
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

        {/* Quick Picks */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <TouchableOpacity onPress={() => {
            const d = new Date(); d.setHours(18,0,0,0);
            updateData({ startDate: d.toISOString().slice(0,16).replace('T',' ') });
          }}>
            <Text style={{ color: colors.primary }}>Tonight 6PM</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            const d = new Date(); d.setDate(d.getDate()+1); d.setHours(18,0,0,0);
            updateData({ startDate: d.toISOString().slice(0,16).replace('T',' ') });
          }}>
            <Text style={{ color: colors.primary }}>Tomorrow 6PM</Text>
          </TouchableOpacity>
        </View>

        <UnifiedFormInput
          label="Latitude (Optional)"
          value={data.latitude}
          onChangeText={(latitude) => updateData({ latitude })}
          placeholder="e.g., 37.7749"
          keyboardType="numeric"
          icon="navigate"
        />

        <UnifiedFormInput
          label="Longitude (Optional)"
          value={data.longitude}
          onChangeText={(longitude) => updateData({ longitude })}
          placeholder="e.g., -122.4194"
          keyboardType="numeric"
          icon="navigate"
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
      >
        <UnifiedImageGrid
          images={data.images}
          onAddImages={pickImages}
          onRemoveImage={removeImage}
          maxImages={5}
        />
      </UnifiedFormSection>

      {/* Cover Image */}
      <UnifiedFormSection
        title="Cover Image"
        subtitle="Optional featured image for your event"
        icon="image"
        isLast
      >
        <UnifiedFormInput
          label="Cover Image URL (Optional)"
          value={data.coverImage}
          onChangeText={(coverImage) => updateData({ coverImage })}
          placeholder="https://..."
          icon="link"
        />
      </UnifiedFormSection>
    </UnifiedFormLayout>
  );
});

export default CreateEventFormUnified;
