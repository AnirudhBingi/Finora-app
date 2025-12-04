/**
 * Community Engagement State Selectors
 * 
 * Centralized selectors for deriving like/save state and counts from community content.
 * Used by both feed cards and detail screens to ensure consistent state representation.
 */

import { getCurrentUserId } from './authUtils';

/**
 * Derives if an item is liked by the current user
 * Supports multiple data shapes: likedBy[userId], userLiked boolean, likedBy array
 */
export function selectIsLiked(item: any, userId: string | null): boolean {
  if (!userId || !item) return false;
  
  // Check likedBy object map
  if (item.likedBy && typeof item.likedBy === 'object' && !Array.isArray(item.likedBy)) {
    return item.likedBy[userId] === true;
  }
  
  // Check likedBy array
  if (Array.isArray(item.likedBy)) {
    return item.likedBy.includes(userId);
  }
  
  // Check userLiked boolean
  if (typeof item.userLiked === 'boolean') {
    return item.userLiked;
  }
  
  // Check isLiked boolean (fallback)
  if (typeof item.isLiked === 'boolean') {
    return item.isLiked;
  }
  
  return false;
}

/**
 * Derives if an item is saved by the current user
 * Supports multiple data shapes: savedBy[userId], savedBy array, userSaved boolean
 */
export function selectIsSaved(item: any, userId: string | null): boolean {
  if (!userId || !item) return false;
  
  // Check savedBy object map
  if (item.savedBy && typeof item.savedBy === 'object' && !Array.isArray(item.savedBy)) {
    return item.savedBy[userId] === true;
  }
  
  // Check savedBy array
  if (Array.isArray(item.savedBy)) {
    return item.savedBy.includes(userId);
  }
  
  // Check userSaved boolean
  if (typeof item.userSaved === 'boolean') {
    return item.userSaved;
  }
  
  // Check isSaved boolean (fallback)
  if (typeof item.isSaved === 'boolean') {
    return item.isSaved;
  }
  
  return false;
}

/**
 * Derives like count from item data
 * Handles number, string, or missing values
 */
export function selectLikeCount(item: any): number {
  if (!item) return 0;
  
  if (typeof item.likes === 'number') {
    return Math.max(0, item.likes);
  }
  
  if (typeof item.likes === 'string') {
    const parsed = parseInt(item.likes, 10);
    return isNaN(parsed) ? 0 : Math.max(0, parsed);
  }
  
  // If likedBy is an object, count true values
  if (item.likedBy && typeof item.likedBy === 'object' && !Array.isArray(item.likedBy)) {
    return Object.values(item.likedBy).filter((v: any) => v === true).length;
  }
  
  // If likedBy is an array, use array length
  if (Array.isArray(item.likedBy)) {
    return item.likedBy.length;
  }
  
  return 0;
}

/**
 * Derives comment count from item data
 * Handles number, string, or missing values
 */
export function selectCommentCount(item: any): number {
  if (!item) return 0;
  
  if (typeof item.comments === 'number') {
    return Math.max(0, item.comments);
  }
  
  if (typeof item.comments === 'string') {
    const parsed = parseInt(item.comments, 10);
    return isNaN(parsed) ? 0 : Math.max(0, parsed);
  }
  
  return 0;
}

/**
 * Derives save count from item data (if available)
 */
export function selectSaveCount(item: any): number {
  if (!item) return 0;
  
  if (typeof item.saves === 'number') {
    return Math.max(0, item.saves);
  }
  
  // If savedBy is an object, count true values
  if (item.savedBy && typeof item.savedBy === 'object' && !Array.isArray(item.savedBy)) {
    return Object.values(item.savedBy).filter((v: any) => v === true).length;
  }
  
  // If savedBy is an array, use array length
  if (Array.isArray(item.savedBy)) {
    return item.savedBy.length;
  }
  
  return 0;
}

/**
 * Get all engagement state for an item in one call
 * Returns isLiked, isSaved, likeCount, commentCount, saveCount
 */
export function selectEngagementState(item: any, userId?: string | null): {
  isLiked: boolean;
  isSaved: boolean;
  likeCount: number;
  commentCount: number;
  saveCount: number;
} {
  const effectiveUserId = userId ?? getCurrentUserId();
  
  return {
    isLiked: selectIsLiked(item, effectiveUserId),
    isSaved: selectIsSaved(item, effectiveUserId),
    likeCount: selectLikeCount(item),
    commentCount: selectCommentCount(item),
    saveCount: selectSaveCount(item),
  };
}

