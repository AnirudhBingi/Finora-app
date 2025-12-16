import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface UnifiedImageGridProps {
  images: string[];
  onAddImages: () => void;
  onRemoveImage: (index: number) => void;
  maxImages?: number;
  title?: string;
  subtitle?: string;
}

export const UnifiedImageGrid: React.FC<UnifiedImageGridProps> = ({
  images,
  onAddImages,
  onRemoveImage,
  maxImages = 5,
  title,
  subtitle,
}) => {
  const { colors } = useTheme();

  const handleAddImages = () => {
    if (images.length >= maxImages) {
      Alert.alert(
        'Maximum Images Reached',
        `You can only add up to ${maxImages} images.`,
        [{ text: 'OK' }]
      );
      return;
    }
    onAddImages();
  };

  return (
    <View style={styles.container}>
      {(title || subtitle) && (
        <View style={styles.header}>
          {title && (
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {title}
            </Text>
          )}
          {subtitle && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>
      )}

      <View style={styles.grid}>
        {/* Add Image Button */}
        <TouchableOpacity
          style={[
            styles.addButton,
            {
              backgroundColor: colors.surfaceVariant,
              borderColor: colors.border,
              borderStyle: 'dashed',
            }
          ]}
          onPress={handleAddImages}
          disabled={images.length >= maxImages}
        >
          <Ionicons 
            name="camera" 
            size={24} 
            color={images.length >= maxImages ? colors.textSecondary : colors.primary} 
          />
          <Text style={[
            styles.addButtonText,
            { 
              color: images.length >= maxImages ? colors.textSecondary : colors.primary 
            }
          ]}>
            Add Photo
          </Text>
          <Text style={[
            styles.addButtonSubtext,
            { color: colors.textSecondary }
          ]}>
            {images.length}/{maxImages}
          </Text>
        </TouchableOpacity>

        {/* Image Thumbnails */}
        {images.map((image, index) => (
          <View key={index} style={styles.imageContainer}>
            <Image source={{ uri: image }} style={styles.image} />
            <TouchableOpacity
              style={[styles.removeButton, { backgroundColor: colors.error }]}
              onPress={() => onRemoveImage(index)}
            >
              <Ionicons name="close" size={16} color="white" />
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* Image Count */}
      {images.length > 0 && (
        <View style={styles.countContainer}>
          <Text style={[styles.countText, { color: colors.textSecondary }]}>
            {images.length} of {maxImages} photos added
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  addButton: {
    width: 100,
    height: 100,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  addButtonText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  addButtonSubtext: {
    fontSize: 10,
    fontWeight: '400',
    marginTop: 2,
  },
  imageContainer: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: 12,
  },
  removeButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countContainer: {
    marginTop: 8,
    alignItems: 'center',
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default UnifiedImageGrid;
