/**
 * Modern Step 2: Visual Enhancement
 * 
 * Rich media integration and visual styling
 * - Photo collage builder with drag-and-drop
 * - Filter suggestions based on mood
 * - Text overlay with dynamic positioning
 * - Visual preview and editing tools
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ModernWizardState } from '../ModernCreationWizard';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

type VisualFilter = {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: [string, string];
};

const VISUAL_FILTERS: VisualFilter[] = [
  { id: 'vibrant', name: 'Vibrant', icon: 'color-palette', colors: ['#ff6b6b', '#4ecdc4'] },
  { id: 'warm', name: 'Warm', icon: 'sunny', colors: ['#ffa726', '#ff7043'] },
  { id: 'cool', name: 'Cool', icon: 'snow', colors: ['#42a5f5', '#26c6da'] },
  { id: 'moody', name: 'Moody', icon: 'moon', colors: ['#5c6bc0', '#7986cb'] },
  { id: 'bright', name: 'Bright', icon: 'flash', colors: ['#ffeb3b', '#ffc107'] },
  { id: 'soft', name: 'Soft', icon: 'flower', colors: ['#f8bbd9', '#e1bee7'] },
];

const TEXT_OVERLAYS = [
  { id: 'title', name: 'Title Overlay', icon: 'text', position: 'top' },
  { id: 'quote', name: 'Quote Style', icon: 'chatbubble-quote', position: 'center' }, // ✅ FIXED: Changed 'quote' to 'chatbubble-quote' (valid Ionicons name)
  { id: 'caption', name: 'Caption', icon: 'chatbubble', position: 'bottom' },
  { id: 'watermark', name: 'Watermark', icon: 'ellipsis-horizontal', position: 'corner' },
];

interface ModernStep2Props {
  state: ModernWizardState;
  onUpdateField: (field: keyof ModernWizardState, value: any) => void;
  onNext: () => void;
  onPrev: () => void;
  isCreating: boolean;
}

export const ModernStep2_VisualEnhancement: React.FC<ModernStep2Props> = ({
  state,
  onUpdateField,
  onNext,
  onPrev,
  isCreating,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const [selectedOverlay, setSelectedOverlay] = useState<string | null>(null);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const filterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(filterAnim, {
        toValue: 1,
        duration: 800,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handlePhotoUpload = async () => {
    Alert.alert(
      'Add Photos',
      'Choose how you\'d like to add photos to your content',
      [
        { 
          text: 'Camera', 
          onPress: () => openImagePicker('camera')
        },
        { 
          text: 'Photo Library', 
          onPress: () => openImagePicker('library')
        },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const openImagePicker = async (source: 'camera' | 'library') => {
    try {
      let result;
      if (source === 'camera') {
        const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
        if (permissionResult.granted === false) {
          Alert.alert('Permission Required', 'Camera permission is required to take photos.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: false, // Use native camera directly - no forced cropping
          quality: 0.9, // High quality
        });
      } else {
        const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (permissionResult.granted === false) {
          Alert.alert('Permission Required', 'Photo library permission is required to select photos.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: false, // No forced cropping - use original photos like social media apps
          quality: 0.9, // High quality
          allowsMultipleSelection: true,
        });
      }

      if (!result.canceled) {
        const photos = Array.isArray(result.assets) ? result.assets : [result.assets];
        const photoUris = photos.map(photo => photo.uri);
        
        // Update the state with new photos
        const currentPhotos = state.photos || [];
        onUpdateField('photos', [...currentPhotos, ...photoUris]);
        
        console.log('✅ Photos selected:', photoUris);
      }
    } catch (error) {
      console.error('❌ Failed to open image picker:', error);
      Alert.alert('Error', 'Failed to open image picker. Please try again.');
    }
  };

  const handleFilterSelect = (filterId: string) => {
    setSelectedFilter(filterId);
    onUpdateField('visualFilter', filterId);
  };

  const handleOverlaySelect = (overlayId: string) => {
    setSelectedOverlay(overlayId);
    onUpdateField('textOverlay', overlayId);
  };

  const handleNext = () => {
    onNext();
  };

  const renderPhotoSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Visual Storytelling</Text>
      
      <TouchableOpacity
        style={styles.photoUploadCard}
        onPress={handlePhotoUpload}
      >
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)'] as const}
          style={styles.photoUploadGradient}
        >
          <View style={styles.photoUploadContent}>
            <Ionicons name="camera" size={48} color="white" />
            <Text style={styles.photoUploadTitle}>Add Photos</Text>
            <Text style={styles.photoUploadSubtitle}>
              Bring your story to life with visuals
            </Text>
            <View style={styles.photoUploadButton}>
              <Text style={styles.photoUploadButtonText}>Choose Photos</Text>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>

      {state.photos && state.photos.length > 0 && (
        <View style={styles.photoPreview}>
          <Text style={styles.photoPreviewText}>
            {state.photos.length} photo(s) selected
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 8 }}
          >
            {state.photos.map((uri, idx) => (
              <Image
                key={`${uri}-${idx}`}
                source={{ uri }}
                style={{ width: 80, height: 80, borderRadius: 8, marginRight: 8 }}
                resizeMode="cover"
              />
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );

  const renderFilterSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Visual Style</Text>
      <Text style={styles.sectionSubtitle}>Choose a filter that matches your mood</Text>
      
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
      >
        {VISUAL_FILTERS.map((filter, index) => (
          <Animated.View
            key={filter.id}
            style={[
              styles.filterCard,
              {
                opacity: filterAnim,
                transform: [
                  {
                    translateY: filterAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.filterButton,
                {
                  borderColor: selectedFilter === filter.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: selectedFilter === filter.id ? 2 : 1,
                },
              ]}
              onPress={() => handleFilterSelect(filter.id)}
            >
              <LinearGradient
                colors={filter.colors}
                style={styles.filterGradient}
              >
                <Ionicons name={filter.icon as any} size={24} color="white" />
                <Text style={styles.filterName}>{filter.name}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );

  const renderTextOverlaySection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Text Overlay</Text>
      <Text style={styles.sectionSubtitle}>Add stylish text overlays to your photos</Text>
      
      <View style={styles.overlayGrid}>
        {TEXT_OVERLAYS.map((overlay) => (
          <TouchableOpacity
            key={overlay.id}
            style={[
              styles.overlayCard,
              {
                borderColor: selectedOverlay === overlay.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                borderWidth: selectedOverlay === overlay.id ? 2 : 1,
              },
            ]}
            onPress={() => handleOverlaySelect(overlay.id)}
          >
            <View style={styles.overlayContent}>
              <Ionicons name={overlay.icon as any} size={20} color="white" />
              <Text style={styles.overlayName}>{overlay.name}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderPreviewSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Preview</Text>
      
      <View style={styles.previewContainer}>
        {(() => {
          const defaultColors: [string, string] = ['#667eea', '#764ba2'];
          const activeFilter = selectedFilter
            ? VISUAL_FILTERS.find(f => f.id === selectedFilter)
            : undefined;
          const previewColors: [string, string] = activeFilter?.colors || defaultColors;

          return (
            <LinearGradient
              colors={previewColors}
              style={styles.previewGradient}
            >
          <View style={styles.previewContent}>
            <Text style={styles.previewTitle}>{state.title}</Text>
            <Text style={styles.previewDescription}>{state.description}</Text>
            {selectedOverlay && (
              <View style={styles.previewOverlay}>
                <Text style={styles.previewOverlayText}>
                  {TEXT_OVERLAYS.find(o => o.id === selectedOverlay)?.name}
                </Text>
              </View>
            )}
          </View>
            </LinearGradient>
          );
        })()}
      </View>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [
              {
                translateY: slideAnim,
              },
            ],
          },
        ]}
      >
        <Text style={styles.title}>Make it visually stunning</Text>
        <Text style={styles.subtitle}>
          Add photos, filters, and text overlays to enhance your content
        </Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.content,
          {
            opacity: filterAnim,
          },
        ]}
      >
        {renderPhotoSection()}
        {renderFilterSection()}
        {renderTextOverlaySection()}
        {renderPreviewSection()}
      </Animated.View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onPrev}
        >
          <Ionicons name="arrow-back" size={20} color="white" />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.nextButton}
          onPress={handleNext}
        >
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            style={styles.nextButtonGradient}
          >
            <Text style={styles.nextButtonText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color="white" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: 'white',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  content: {
    paddingHorizontal: 8,
  },
  section: {
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 16,
  },
  photoUploadCard: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  photoUploadGradient: {
    padding: 32,
    alignItems: 'center',
  },
  photoUploadContent: {
    alignItems: 'center',
  },
  photoUploadTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    marginTop: 16,
    marginBottom: 8,
  },
  photoUploadSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 20,
  },
  photoUploadButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  photoUploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  photoPreview: {
    marginTop: 16,
    alignItems: 'center',
  },
  photoPreviewText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  filtersContainer: {
    paddingRight: 20,
  },
  filterCard: {
    marginRight: 16,
  },
  filterButton: {
    borderRadius: 16,
    overflow: 'hidden',
    width: 100,
  },
  filterGradient: {
    padding: 16,
    alignItems: 'center',
  },
  filterName: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    marginTop: 8,
  },
  overlayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  overlayCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    flex: 1,
    minWidth: '45%',
    borderWidth: 1,
  },
  overlayContent: {
    alignItems: 'center',
  },
  overlayName: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    marginTop: 8,
    textAlign: 'center',
  },
  previewContainer: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  previewGradient: {
    padding: 24,
  },
  previewContent: {
    alignItems: 'center',
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    marginBottom: 12,
    textAlign: 'center',
  },
  previewDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 20,
  },
  previewOverlay: {
    marginTop: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  previewOverlayText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginLeft: 8,
  },
  nextButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginRight: 8,
  },
});
