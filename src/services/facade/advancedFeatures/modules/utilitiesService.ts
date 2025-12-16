/**
 * Utilities Service Module
 * Handles form validation, media operations, reporting, and sharing
 */

import type { ValidationResult } from '../types';
import type { ShareContentData } from '../../../../utils/detailScreenUtils';
import { validationResult } from '../utils';

export const utilitiesService = {
  recordCorrection: async (_id?: string, _original?: unknown, _corrected?: unknown) => {},
  callFunction: async (name: string, payload?: Record<string, unknown>) => ({
    success: true,
    name,
    payload
  }),
  shareWithOptions: async (_data: ShareContentData | Record<string, unknown>) => ({ success: true }),
  shareContent: async (_data: ShareContentData) => ({ success: true }),
  formValidation: {
    validateFields(data: Record<string, unknown>, rules?: Record<string, any>): ValidationResult & { firstError?: string } {
      if (!rules) {
        const invalid = Object.entries(data ?? {}).filter(([, value]) => value === undefined || value === null || value === '');
        return validationResult(invalid.length === 0, invalid[0]?.[0], `${invalid[0]?.[0]} is required`);
      }

      for (const [field, rule] of Object.entries(rules)) {
        const value = (data ?? {})[field];
        if (rule?.required && (value === undefined || value === null || value === '')) {
          return validationResult(false, field, `${field} is required`);
        }
        if (rule?.minLength && typeof value === 'string' && value.length < rule.minLength) {
          return validationResult(false, field, `${field} must be at least ${rule.minLength} characters`);
        }
        if (rule?.maxLength && typeof value === 'string' && value.length > rule.maxLength) {
          return validationResult(false, field, `${field} must be less than ${rule.maxLength} characters`);
        }
        if (rule?.min !== undefined && typeof Number(value) === 'number' && Number(value) < rule.min) {
          return validationResult(false, field, `${field} must be at least ${rule.min}`);
        }
        if (typeof rule?.custom === 'function') {
          const customError = rule.custom(value);
          if (customError) {
            return validationResult(false, field, customError);
          }
        }
      }

      return validationResult(true);
    },
    validateDateRange(
      startOrRange: { start?: Date | string; end?: Date | string } | Date | string | undefined,
      maybeEnd?: Date | string,
      label = 'date range'
    ): { isValid: boolean; error?: string } {
      let start: Date | string | undefined;
      let end: Date | string | undefined;

      if (typeof startOrRange === 'object' && startOrRange && 'start' in startOrRange) {
        start = startOrRange.start;
        end = startOrRange.end;
      } else {
        start = startOrRange as Date | string | undefined;
        end = maybeEnd;
      }

      if (!start || !end) {
        return { isValid: false, error: `${label} is required` };
      }

      const startDate = new Date(start);
      const endDate = new Date(end);
      if (startDate > endDate) {
        return { isValid: false, error: `${label} must end after it starts` };
      }

      return { isValid: true };
    },
    validateRange(range: { min?: number; max?: number }, label = 'range'): ValidationResult {
      if (range.min === undefined || range.max === undefined) {
        return validationResult(false, label, `${label} requires both minimum and maximum values`);
      }
      if (range.min > range.max) {
        return validationResult(false, label, `${label} minimum cannot exceed maximum`);
      }
      return validationResult(true);
    },
    validateCoordinates(coords: { lat?: number; lng?: number }, label = 'coordinates'): ValidationResult {
      const valid = typeof coords.lat === 'number' && typeof coords.lng === 'number';
      return validationResult(valid, label, `${label} are invalid`);
    }
  },
  media: {
    attachments: {
      formatFileSize(bytes: number) {
        if (!bytes) return '0 B';
        if (bytes < 1024) return `${bytes} B`;
        const kb = bytes / 1024;
        if (kb < 1024) return `${kb.toFixed(1)} KB`;
        return `${(kb / 1024).toFixed(1)} MB`;
      },
      async uploadDocument(
        uri: string,
        fileName?: string,
        mimeType = 'application/octet-stream',
        _chatId?: string,
        _userId?: string
      ) {
        return {
          fileName: fileName ?? 'document',
          fileSize: 0,
          url: uri,
          mimeType,
        };
      },
      async uploadMedia(uri: string) {
        return { uri };
      },
      getFileIcon(mimeType: string) {
        const lower = mimeType.toLowerCase();
        if (lower.startsWith('image/')) return 'image';
        if (lower.startsWith('video/')) return 'videocam';
        if (lower.includes('pdf')) return 'document-text';
        if (lower.includes('sheet') || lower.includes('excel')) return 'document-text';
        if (lower.includes('presentation') || lower.includes('powerpoint')) return 'document-text';
        return 'document';
      },
    },
    reporting: {
      reportContent: async (payload: {
        contentId: string;
        contentType: string;
        reporterId: string;
        reporterName: string;
        reportedUserId: string;
        contentTitle: string;
        reason: string;
        description?: string;
      }) => {
        try {
          const { getFirestore } = await import('../../../../lib/firebase');
          const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
          
          const db = getFirestore();
          const reportsCollection = collection(db, 'content_reports');
          
          await addDoc(reportsCollection, {
            contentId: payload.contentId,
            contentType: payload.contentType,
            reporterId: payload.reporterId,
            reporterName: payload.reporterName,
            reportedUserId: payload.reportedUserId,
            contentTitle: payload.contentTitle,
            reason: payload.reason,
            description: payload.description || '',
            status: 'pending',
            reviewedBy: null,
            reviewedAt: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          
          return { success: true };
        } catch (error) {
          console.error('Failed to report content:', error);
          throw error;
        }
      },
      reportUser: async (payload: {
        reportedUserId: string;
        reporterId: string;
        reporterName: string;
        reason: string;
        description?: string;
      }) => {
        try {
          const { getFirestore } = await import('../../../../lib/firebase');
          const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
          
          const db = getFirestore();
          const reportsCollection = collection(db, 'user_reports');
          
          await addDoc(reportsCollection, {
            reportedUserId: payload.reportedUserId,
            reporterId: payload.reporterId,
            reporterName: payload.reporterName,
            reason: payload.reason,
            description: payload.description || '',
            status: 'pending',
            reviewedBy: null,
            reviewedAt: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          
          return { success: true };
        } catch (error) {
          console.error('Failed to report user:', error);
          throw error;
        }
      },
      reportComment: async (_payload: Record<string, unknown>) => ({ success: true }),
      blockUser: async (_userId: string) => ({ success: true }),
      showDialog: async (
        _contentId: string,
        _contentType: string,
        _contentTitle: string,
        _reporterId: string,
        _reporterName: string
      ) => true
    },
    images: {
      async getOptimizedImage(imageUrl: string, width?: number, height?: number) {
        return { optimizedUrl: imageUrl, width, height };
      },
      async preload(_images: string[]) {
        return;
      }
    }
  }
};

