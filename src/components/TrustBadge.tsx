import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { adjustColorForDarkMode, getContrastTextColor } from '../utils/darkModeColors';

export type BadgeType = 
  | 'phone-verified'
  | 'email-verified'
  | 'id-verified'
  | 'super-reliable'
  | 'trusted-seller'
  | 'chore-master'
  | 'payment-pro'
  | 'community-hero'
  | 'new-member'
  | 'veteran'
  | 'top-10'
  | 'elite';

export type BadgeSize = 'small' | 'medium' | 'large';

interface TrustBadgeProps {
  type: BadgeType;
  size?: BadgeSize;
  showLabel?: boolean;
  score?: number; // For score-based badges
}

interface BadgeConfig {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgColor: string;
  label: string;
  emoji?: string;
}

const BADGE_CONFIGS: Record<BadgeType, BadgeConfig> = {
  'phone-verified': {
    icon: 'call',
    color: '#10B981',
    bgColor: '#10B98120',
    label: 'Phone Verified',
    emoji: '📱',
  },
  'email-verified': {
    icon: 'mail',
    color: '#3B82F6',
    bgColor: '#3B82F620',
    label: 'Email Verified',
    emoji: '✉️',
  },
  'id-verified': {
    icon: 'card',
    color: '#8B5CF6',
    bgColor: '#8B5CF620',
    label: 'ID Verified',
    emoji: '🆔',
  },
  'super-reliable': {
    icon: 'star',
    color: '#F59E0B',
    bgColor: '#F59E0B20',
    label: 'Super Reliable',
    emoji: '⭐',
  },
  'trusted-seller': {
    icon: 'shield-checkmark',
    color: '#10B981',
    bgColor: '#10B98120',
    label: 'Trusted Seller',
    emoji: '🛡️',
  },
  'chore-master': {
    icon: 'trophy',
    color: '#EC4899',
    bgColor: '#EC489920',
    label: 'Chore Master',
    emoji: '🏆',
  },
  'payment-pro': {
    icon: 'diamond',
    color: '#6366F1',
    bgColor: '#6366F120',
    label: 'Payment Pro',
    emoji: '💎',
  },
  'community-hero': {
    icon: 'heart',
    color: '#EF4444',
    bgColor: '#EF444420',
    label: 'Community Hero',
    emoji: '🌟',
  },
  'new-member': {
    icon: 'leaf',
    color: '#84CC16',
    bgColor: '#84CC1620',
    label: 'New Member',
    emoji: '🌱',
  },
  'veteran': {
    icon: 'medal',
    color: '#D97706',
    bgColor: '#D9770620',
    label: 'Veteran',
    emoji: '🎖️',
  },
  'top-10': {
    icon: 'flame',
    color: '#F59E0B',
    bgColor: '#F59E0B20',
    label: 'Top 10',
    emoji: '🔥',
  },
  'elite': {
    icon: 'diamond',
    color: '#8B5CF6',
    bgColor: '#8B5CF620',
    label: 'Elite',
    emoji: '💫',
  },
};

const SIZE_CONFIG = {
  small: {
    containerSize: 20,
    iconSize: 12,
    fontSize: 10,
    padding: 4,
  },
  medium: {
    containerSize: 24,
    iconSize: 14,
    fontSize: 11,
    padding: 6,
  },
  large: {
    containerSize: 32,
    iconSize: 18,
    fontSize: 12,
    padding: 8,
  },
};

export default function TrustBadge({ 
  type, 
  size = 'medium', 
  showLabel = false,
  score 
}: TrustBadgeProps) {
  const { isDark } = useTheme();
  const config = BADGE_CONFIGS[type];
  const sizeConfig = SIZE_CONFIG[size];

  if (!config) {
    console.warn(`Unknown badge type: ${type}`);
    return null;
  }

  // Adjust colors for dark mode
  const adjustedColor = adjustColorForDarkMode(config.color, { isDark });
  const adjustedBgColor = adjustColorForDarkMode(config.color, { isDark, opacity: '20' });
  const textColor = getContrastTextColor(adjustedColor, isDark);

  // Icon-only badge (compact)
  if (!showLabel) {
    return (
      <View
        style={{
          width: sizeConfig.containerSize,
          height: sizeConfig.containerSize,
          borderRadius: sizeConfig.containerSize / 2,
          backgroundColor: adjustedBgColor,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: adjustColorForDarkMode(config.color, { isDark, opacity: '40' }),
        }}
      >
        <Ionicons name={config.icon} size={sizeConfig.iconSize} color={adjustedColor} />
      </View>
    );
  }

  // Badge with label
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: adjustedBgColor,
        borderRadius: 12,
        paddingHorizontal: sizeConfig.padding,
        paddingVertical: sizeConfig.padding - 2,
        borderWidth: 1,
          borderColor: adjustColorForDarkMode(config.color, { isDark, opacity: '40' }),
      }}
    >
      {config.emoji ? (
        <Text style={{ fontSize: sizeConfig.iconSize, marginRight: 4 }}>
          {config.emoji}
        </Text>
      ) : (
        <Ionicons 
          name={config.icon} 
          size={sizeConfig.iconSize} 
          color={adjustedColor}
          style={{ marginRight: 4 }}
        />
      )}
      <Text
        style={{
          fontSize: sizeConfig.fontSize,
          fontWeight: '600',
          color: adjustedColor,
        }}
      >
        {config.label}
      </Text>
      {score !== undefined && (
        <Text
          style={{
            fontSize: sizeConfig.fontSize - 1,
            fontWeight: '700',
            color: adjustedColor,
            marginLeft: 4,
          }}
        >
          {score}
        </Text>
      )}
    </View>
  );
}

// Utility component for displaying multiple badges
interface BadgeRowProps {
  badges: BadgeType[];
  size?: BadgeSize;
  maxVisible?: number;
  showLabels?: boolean;
}

export function BadgeRow({ badges, size = 'small', maxVisible = 3, showLabels = false }: BadgeRowProps) {
  const visibleBadges = badges.slice(0, maxVisible);
  const remaining = badges.length - maxVisible;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
      {visibleBadges.map((badge, index) => (
        <TrustBadge key={`${badge}-${index}`} type={badge} size={size} showLabel={showLabels} />
      ))}
      {remaining > 0 && (
        <View
          style={{
            width: SIZE_CONFIG[size].containerSize,
            height: SIZE_CONFIG[size].containerSize,
            borderRadius: SIZE_CONFIG[size].containerSize / 2,
            backgroundColor: '#9CA3AF20',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: SIZE_CONFIG[size].fontSize, fontWeight: '600', color: '#9CA3AF' }}>
            +{remaining}
          </Text>
        </View>
      )}
    </View>
  );
}

// Utility function to get badges based on reliability score and verification
export function getUserBadges(reliabilityScore: number, verificationStatus: {
  phoneVerified?: boolean;
  emailVerified?: boolean;
  idVerified?: boolean;
}): BadgeType[] {
  const badges: BadgeType[] = [];

  // Verification badges
  if (verificationStatus.phoneVerified) badges.push('phone-verified');
  if (verificationStatus.emailVerified) badges.push('email-verified');
  if (verificationStatus.idVerified) badges.push('id-verified');

  // Score-based badges
  if (reliabilityScore >= 95) {
    badges.push('elite');
    badges.push('super-reliable');
  } else if (reliabilityScore >= 90) {
    badges.push('super-reliable');
  }

  return badges;
}

