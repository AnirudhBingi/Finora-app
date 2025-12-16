// Optimized imports to avoid Metro resolver warnings
import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';

/**
 * Safely format a date with fallback handling
 * Prevents "Invalid time value" errors by validating dates before formatting
 */
export function safeFormatDate(
  date: Date | string | number | null | undefined,
  formatString: string,
  fallback: string = 'Date not available'
): string {
  try {
    if (!date) return fallback;
    
    let dateObj: Date;
    
    if (date instanceof Date) {
      dateObj = date;
    } else if (typeof date === 'string') {
      // Try to parse ISO string first, then fallback to new Date
      dateObj = parseISO(date);
      if (!isValid(dateObj)) {
        dateObj = new Date(date);
      }
    } else if (typeof date === 'number') {
      dateObj = new Date(date);
    } else {
      return fallback;
    }
    
    // Validate the date object
    if (!isValid(dateObj)) {
      return fallback;
    }
    
    return format(dateObj, formatString);
  } catch (error) {
    console.warn('Date formatting error:', error);
    return fallback;
  }
}

/**
 * Format a date for display in post headers
 */
export function formatPostDate(date: Date | string | null | undefined): string {
  return safeFormatDate(date, 'MMM d, yyyy • h:mm a', 'Unknown date');
}

/**
 * Format a date for display in comments
 */
export function formatCommentDate(date: Date | string | null | undefined): string {
  return safeFormatDate(date, 'MMM d, h:mm a', 'Unknown date');
}

/**
 * Format a date for display in event details
 */
export function formatEventDate(date: Date | string | null | undefined): string {
  return safeFormatDate(date, 'EEEE, MMMM d, yyyy', 'Date not specified');
}

/**
 * Format a time for display in event details
 */
export function formatEventTime(date: Date | string | null | undefined): string {
  return safeFormatDate(date, 'h:mm a', 'Time not specified');
}

/**
 * Format a date range for availability
 */
export function formatAvailabilityDate(date: Date | string | null | undefined): string {
  return safeFormatDate(date, 'MMM d, yyyy', 'Not specified');
}

/**
 * Check if a date is valid
 */
export function isValidDate(date: any): boolean {
  if (!date) return false;
  
  try {
    const dateObj = date instanceof Date ? date : new Date(date);
    return isValid(dateObj);
  } catch {
    return false;
  }
}

/**
 * Convert various date formats to a valid Date object
 * ✅ ENHANCED: Now handles Firestore Timestamps
 */
export function toValidDate(date: any): Date | null {
  if (!date) return null;
  
  try {
    if (date instanceof Date) {
      return isValid(date) ? date : null;
    }
    
    // ✅ NEW: Handle Firestore Timestamp objects
    if (date && typeof date === 'object' && 'toDate' in date && typeof date.toDate === 'function') {
      try {
        const converted = date.toDate();
        return isValid(converted) ? converted : null;
      } catch (error) {
        console.warn('Failed to convert Firestore timestamp:', error);
        return null;
      }
    }

    // ✅ NEW: Handle Firestore Timestamp-like objects with seconds/nanoseconds
    if (date && typeof date === 'object' && 'seconds' in date && typeof date.seconds === 'number') {
      try {
        const converted = new Date(date.seconds * 1000);
        return isValid(converted) ? converted : null;
      } catch (error) {
        console.warn('Failed to convert Firestore timestamp object:', error);
        return null;
      }
    }
    
    if (typeof date === 'string') {
      const parsed = parseISO(date);
      return isValid(parsed) ? parsed : new Date(date);
    }
    
    if (typeof date === 'number') {
      return new Date(date);
    }
    
    return null;
  } catch {
    return null;
  }
}

/**
 * ✅ NEW: Safely convert Firestore Timestamp to Date
 * Handles both Firebase Timestamp objects and plain JS Dates
 */
export function fromFirestoreTimestamp(timestamp: any): Date {
  if (!timestamp) return new Date();
  
  if (timestamp instanceof Date) {
    return timestamp;
  }
  
  if (timestamp && typeof timestamp === 'object' && 'toDate' in timestamp) {
    try {
      return timestamp.toDate();
    } catch {
      return new Date();
    }
  }
  
  if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp) {
    return new Date(timestamp.seconds * 1000);
  }
  
  return new Date(timestamp);
}

/**
 * ✅ NEW: Batch convert multiple Firestore timestamps
 * Useful for converting entire objects from Firestore
 */
export function convertFirestoreTimestamps<T extends Record<string, any>>(
  data: T,
  dateFields: (keyof T)[]
): T {
  const converted = { ...data };
  
  dateFields.forEach(field => {
    if (converted[field]) {
      converted[field] = fromFirestoreTimestamp(converted[field]) as any;
    }
  });
  
  return converted;
}
