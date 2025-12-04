import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ScrollView,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { 
  safePickImageFromLibrary, 
  safePickImageFromCamera,
  requestMediaLibraryPermissions,
  requestCameraPermissions,
  validateImageUri 
} from "../utils/imageUtils";

const { width } = Dimensions.get('window');

interface PhotoUploadProps {
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  maxPhotos?: number;
  title?: string;
  isDark?: boolean;
}

export default function PhotoUpload({ 
  photos, 
  onPhotosChange, 
  maxPhotos = 6, 
  title = "Photos",
  isDark = false 
}: PhotoUploadProps) {
  const [uploading, setUploading] = useState(false);

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please grant camera roll permissions to upload photos.',
        [{ text: 'OK' }]
      );
      return false;
    }
    return true;
  };

  const pickImage = async () => {
    if (photos.length >= maxPhotos) {
      Alert.alert(
        'Maximum Photos Reached',
        `You can only upload up to ${maxPhotos} photos.`,
        [{ text: 'OK' }]
      );
      return;
    }

    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library.');
        return;
      }

      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (imageUri && validateImageUri(imageUri)) {
        onPhotosChange([...photos, imageUri]);
      } else {
        Alert.alert('Error', 'Failed to select image. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const takePhoto = async () => {
    if (photos.length >= maxPhotos) {
      Alert.alert(
        'Maximum Photos Reached',
        `You can only upload up to ${maxPhotos} photos.`,
        [{ text: 'OK' }]
      );
      return;
    }

    const hasPermission = await requestCameraPermissions();
    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Please grant camera permissions to take photos.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      const imageUri = await safePickImageFromCamera({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (imageUri && validateImageUri(imageUri)) {
        onPhotosChange([...photos, imageUri]);
      } else {
        Alert.alert('Error', 'Failed to take photo. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const removePhoto = (index: number) => {
    Alert.alert(
      'Remove Photo',
      'Are you sure you want to remove this photo?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            const newPhotos = photos.filter((_, i) => i !== index);
            onPhotosChange(newPhotos);
          }
        }
      ]
    );
  };

  const showUploadOptions = () => {
    Alert.alert(
      'Add Photo',
      'Choose how you want to add a photo',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Library', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const renderPhoto = (photo: string, index: number) => (
    <View key={index} style={styles.photoContainer}>
      <Image source={{ uri: photo }} style={styles.photo} />
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removePhoto(index)}
      >
        <Ionicons name="close-circle" size={24} color="#EF4444" />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          {title} ({photos.length}/{maxPhotos})
        </Text>
        {photos.length < maxPhotos && (
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}
            onPress={showUploadOptions}
          >
            <Ionicons 
              name="add" 
              size={24} 
              color={isDark ? '#9CA3AF' : '#6B7280'} 
            />
          </TouchableOpacity>
        )}
      </View>

      {photos.length === 0 ? (
        <TouchableOpacity
          style={[styles.uploadArea, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}
          onPress={showUploadOptions}
        >
          <Ionicons 
            name="camera" 
            size={48} 
            color={isDark ? '#9CA3AF' : '#6B7280'} 
          />
          <Text style={[styles.uploadText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            Tap to add photos
          </Text>
          <Text style={[styles.uploadSubtext, { color: isDark ? '#6B7280' : '#9CA3AF' }]}>
            Add up to {maxPhotos} photos
          </Text>
        </TouchableOpacity>
      ) : (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.photosContainer}
        >
          {photos.map(renderPhoto)}
          {photos.length < maxPhotos && (
            <TouchableOpacity
              style={[styles.addPhotoButton, { backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}
              onPress={showUploadOptions}
            >
              <Ionicons 
                name="add" 
                size={32} 
                color={isDark ? '#9CA3AF' : '#6B7280'} 
              />
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      {photos.length > 0 && (
        <Text style={[styles.helpText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
          Tap and hold photos to reorder them
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  addButton: {
    padding: 8,
    borderRadius: 8,
  },
  uploadArea: {
    height: 120,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  uploadText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
  },
  uploadSubtext: {
    fontSize: 14,
  },
  photosContainer: {
    paddingRight: 16,
  },
  photoContainer: {
    position: 'relative',
    marginRight: 12,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  addPhotoButton: {
    width: 100,
    height: 100,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpText: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
}); 