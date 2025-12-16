/**
 * @fileoverview Profile Completion Utility
 * 
 * Defines criteria for profile completion and checks user profile status.
 * 
 * @module profileCompletion
 */

import { User } from '../types';

/**
 * Profile completion criteria:
 * - Profile picture (profilePicture or profileImage)
 * - Bio (preferences.bio)
 * - Location (location)
 * - Phone number (phoneNumber or phone)
 */
export function isProfileComplete(user: User | null | undefined): boolean {
  if (!user) return false;

  const hasProfilePicture = !!(user.profilePicture || user.profileImage);
  const hasBio = !!(user.preferences?.bio && user.preferences.bio.trim().length > 0);
  const hasLocation = !!(user.location && user.location.trim().length > 0);
  const hasPhone = !!(user.phoneNumber || user.phone);

  // Profile is complete if at least 3 out of 4 criteria are met
  // This allows flexibility (e.g., someone might not want to share phone)
  const criteriaMet = [hasProfilePicture, hasBio, hasLocation, hasPhone].filter(Boolean).length;
  
  return criteriaMet >= 3;
}

/**
 * Get profile completion percentage
 */
export function getProfileCompletionPercentage(user: User | null | undefined): number {
  if (!user) return 0;

  const criteria = [
    !!(user.profilePicture || user.profileImage),
    !!(user.preferences?.bio && user.preferences.bio.trim().length > 0),
    !!(user.location && user.location.trim().length > 0),
    !!(user.phoneNumber || user.phone),
  ];

  const completed = criteria.filter(Boolean).length;
  return Math.round((completed / criteria.length) * 100);
}

/**
 * Get missing profile fields
 */
export function getMissingProfileFields(user: User | null | undefined): string[] {
  if (!user) return ['profilePicture', 'bio', 'location', 'phone'];

  const missing: string[] = [];

  if (!user.profilePicture && !user.profileImage) {
    missing.push('profilePicture');
  }

  if (!user.preferences?.bio || user.preferences.bio.trim().length === 0) {
    missing.push('bio');
  }

  if (!user.location || user.location.trim().length === 0) {
    missing.push('location');
  }

  if (!user.phoneNumber && !user.phone) {
    missing.push('phone');
  }

  return missing;
}

