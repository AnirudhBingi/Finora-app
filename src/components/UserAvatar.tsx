/**
 * UserAvatar - Reusable avatar component
 * 
 * Displays user profile picture with fallback to initials
 * Supports multiple sizes and styling options
 * Works with all avatar field variants (profileImage, profilePicture, avatar)
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ViewStyle, ImageStyle, TextStyle, TouchableOpacity, Image as RNImage } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { User } from '../types';

interface UserAvatarProps {
  user: User | null | undefined;
  
  // Size variants
  size?: number; // If provided, overrides predefined sizes
  
  // Styling
  borderWidth?: number;
  borderColor?: string;
  backgroundColor?: string;
  showBorder?: boolean;
  
  // Custom styling
  containerStyle?: ViewStyle;
  imageStyle?: ImageStyle;
  textStyle?: TextStyle;
  
  // Behavior
  onPress?: () => void;
  
  // Fallback icon
  fallbackIcon?: keyof typeof Ionicons.glyphMap;
}

const SIZE_PRESETS = {
  small: 24,
  medium: 40,
  large: 64,
  xlarge: 96,
  xxlarge: 120,
};

const avatarPrefetchRegistry = new Set<string>();
const avatarUriCache = new Map<string, string>();

export default function UserAvatar({
  user,
  size = SIZE_PRESETS.medium,
  borderWidth = 0,
  borderColor = 'transparent',
  backgroundColor,
  showBorder = false,
  containerStyle,
  imageStyle,
  textStyle,
  onPress,
  fallbackIcon = 'person',
}: UserAvatarProps) {
  const profileImage = useMemo(() => {
    const candidate = user?.profileImage || user?.profilePicture || user?.avatar;
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim();
      return trimmed.length > 0 ? trimmed : null;
    }
    return null;
  }, [user?.avatar, user?.profileImage, user?.profilePicture]);

  const lastSuccessfulUriRef = useRef<string | null>(
    user?.id ? avatarUriCache.get(user.id) ?? null : null
  );
  const [isImageLoaded, setIsImageLoaded] = useState<boolean>(() => {
    if (user?.id && profileImage && avatarUriCache.get(user.id) === profileImage) {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (!user?.id) {
      return;
    }
    if (avatarUriCache.has(user.id)) {
      lastSuccessfulUriRef.current = avatarUriCache.get(user.id)!;
    }
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !profileImage) {
      setIsImageLoaded(false);
      return;
    }

    if (avatarUriCache.get(user.id) === profileImage) {
      setIsImageLoaded(true);
      return;
    }

    setIsImageLoaded(false);

    const registryKey = `${user.id}:${profileImage}`;
    if (avatarPrefetchRegistry.has(registryKey)) {
      return;
    }

    avatarPrefetchRegistry.add(registryKey);
    RNImage.prefetch(profileImage).catch(() => {
      avatarPrefetchRegistry.delete(registryKey);
    });
  }, [profileImage, user?.id]);

  // Calculate initials
  const getInitials = (): string => {
    if (!user?.name) return '';
    
    const nameParts = user.name.trim().split(' ').filter(n => n && n.trim().length > 0);
    if (nameParts.length >= 2) {
      // First letter of first name + first letter of last name
      return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
    } else if (nameParts.length === 1) {
      // Only first name available, show first letter
      return nameParts[0].charAt(0).toUpperCase();
    }
    return '';
  };

  const initials = getInitials();
  
  // Calculate font size based on avatar size
  const fontSize = size * 0.4;
  
  // Default background color
  const defaultBackgroundColor = backgroundColor || '#8B5CF6';
  
  // Determine border
  const finalBorderWidth = showBorder ? (borderWidth || 2) : borderWidth;
  const finalBorderColor = showBorder ? (borderColor || 'rgba(255,255,255,0.25)') : borderColor;

  const Wrapper = onPress ? TouchableOpacity : View;
  const wrapperProps = onPress ? { onPress, activeOpacity: 0.8 } : {};

  const handleImageLoaded = useCallback(() => {
    if (user?.id && profileImage) {
      avatarUriCache.set(user.id, profileImage);
      lastSuccessfulUriRef.current = profileImage;
    }
    setIsImageLoaded(true);
  }, [profileImage, user?.id]);

  const handleImageError = useCallback(() => {
    setIsImageLoaded(false);
  }, []);

  const displayUri = profileImage ?? lastSuccessfulUriRef.current;
  const showImage = Boolean(displayUri);

  return (
    <Wrapper
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: defaultBackgroundColor,
          borderWidth: finalBorderWidth,
          borderColor: finalBorderColor,
        },
        containerStyle,
      ]}
      {...wrapperProps}
    >
      {showImage ? (
        <RNImage
          key={displayUri}
          source={{ uri: displayUri! }}
          style={[
            styles.image,
            {
              width: size - finalBorderWidth * 2,
              height: size - finalBorderWidth * 2,
              borderRadius: (size - finalBorderWidth * 2) / 2,
            },
            imageStyle,
          ]}
          onLoad={handleImageLoaded}
          onError={handleImageError}
          resizeMode="cover"
        />
      ) : initials.length > 0 ? (
        // Show initials
        <Text
          style={[
            styles.initials,
            {
              fontSize,
            },
            textStyle,
          ]}
        >
          {initials}
        </Text>
      ) : (
        // Show fallback icon
        <Ionicons
          name={fallbackIcon}
          size={size * 0.5}
          color="#FFFFFF"
        />
      )}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    resizeMode: 'cover',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});

// Export size presets for convenience
export { SIZE_PRESETS };
