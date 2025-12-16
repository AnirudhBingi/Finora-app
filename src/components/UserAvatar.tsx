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

  // Check cache immediately on mount/update - show cached image right away
  const cachedUri = useMemo(() => {
    if (user?.id && avatarUriCache.has(user.id)) {
      return avatarUriCache.get(user.id)!;
    }
    return null;
  }, [user?.id]);

  const lastSuccessfulUriRef = useRef<string | null>(cachedUri);
  const [isImageLoaded, setIsImageLoaded] = useState<boolean>(() => {
    // If we have a cached URI that matches current profileImage, show it immediately
    if (user?.id && profileImage && cachedUri === profileImage) {
      return true;
    }
    // If we have a cached URI (even if different), show it while loading new one
    if (cachedUri) {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (!user?.id) {
      return;
    }
    if (avatarUriCache.has(user.id)) {
      const cached = avatarUriCache.get(user.id)!;
      lastSuccessfulUriRef.current = cached;
      // If cached image matches current, mark as loaded
      if (cached === profileImage) {
        setIsImageLoaded(true);
      }
    }
  }, [user?.id, profileImage]);

  useEffect(() => {
    if (!user?.id || !profileImage) {
      // If we have cached image, keep showing it
      if (cachedUri) {
        setIsImageLoaded(true);
      } else {
        setIsImageLoaded(false);
      }
      return;
    }

    // If current image matches cache, show immediately
    if (avatarUriCache.get(user.id) === profileImage) {
      setIsImageLoaded(true);
      lastSuccessfulUriRef.current = profileImage;
      return;
    }

    // If we have a cached image, show it while loading new one
    if (cachedUri) {
      setIsImageLoaded(true);
    } else {
      setIsImageLoaded(false);
    }

    // Prefetch new image in background
    const registryKey = `${user.id}:${profileImage}`;
    if (avatarPrefetchRegistry.has(registryKey)) {
      return;
    }

    avatarPrefetchRegistry.add(registryKey);
    RNImage.prefetch(profileImage)
      .then(() => {
        // On successful prefetch, update cache and show new image
        avatarUriCache.set(user.id, profileImage);
        lastSuccessfulUriRef.current = profileImage;
        setIsImageLoaded(true);
        avatarPrefetchRegistry.delete(registryKey);
      })
      .catch(() => {
        avatarPrefetchRegistry.delete(registryKey);
      });
  }, [profileImage, user?.id, cachedUri]);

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

  // Prioritize current profileImage, fallback to cached, then last successful
  const displayUri = profileImage ?? cachedUri ?? lastSuccessfulUriRef.current;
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
