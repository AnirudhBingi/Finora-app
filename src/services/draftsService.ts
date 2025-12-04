/**
 * Drafts Service - Instagram-style Draft Management
 * 
 * Manages multiple drafts per content type with metadata, preview, and organization.
 * Similar to Instagram's draft system where users can save multiple drafts and access them later.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { devConsole } from '../utils/consoleCleanup';

export type DraftType = 
  | 'post' 
  | 'marketplace' 
  | 'room' 
  | 'roommate' 
  | 'event' 
  | 'billchop' 
  | 'chore';

export interface DraftMetadata {
  id: string;
  type: DraftType;
  title?: string;
  preview?: string; // First 100 chars of description/content
  thumbnail?: string; // First image if available
  createdAt: number;
  updatedAt: number;
  imageCount?: number;
}

export interface Draft<T = any> extends DraftMetadata {
  data: T;
}

const DRAFTS_STORAGE_PREFIX = 'draft_';
const DRAFTS_INDEX_KEY = 'drafts_index';
const MAX_DRAFT_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

class DraftsService {
  /**
   * Generate unique draft ID
   */
  private generateDraftId(type: DraftType): string {
    return `${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get storage key for a draft
   */
  private getDraftStorageKey(draftId: string): string {
    return `${DRAFTS_STORAGE_PREFIX}${draftId}`;
  }

  /**
   * Get all draft IDs from index
   */
  private async getDraftIndex(): Promise<string[]> {
    try {
      const indexJson = await AsyncStorage.getItem(DRAFTS_INDEX_KEY);
      if (!indexJson) return [];
      return JSON.parse(indexJson);
    } catch (error) {
      devConsole.error('Failed to get draft index:', error);
      return [];
    }
  }

  /**
   * Update draft index
   */
  private async updateDraftIndex(draftIds: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(DRAFTS_INDEX_KEY, JSON.stringify(draftIds));
    } catch (error) {
      devConsole.error('Failed to update draft index:', error);
    }
  }

  /**
   * Extract preview text from draft data
   */
  private extractPreview(data: any): string {
    if (data.description) return data.description.substring(0, 100);
    if (data.content) return data.content.substring(0, 100);
    if (data.title) return data.title;
    return 'Untitled draft';
  }

  /**
   * Extract thumbnail from draft data
   */
  private extractThumbnail(data: any): string | undefined {
    if (data.images && data.images.length > 0) return data.images[0];
    if (data.coverImage) return data.coverImage;
    if (data.photos && data.photos.length > 0) return data.photos[0];
    return undefined;
  }

  /**
   * Save a draft (creates new or updates existing)
   */
  async saveDraft<T extends Record<string, any>>(
    type: DraftType,
    data: T,
    draftId?: string
  ): Promise<string> {
    try {
      const id = draftId || this.generateDraftId(type);
      const now = Date.now();

      // Create draft with metadata
      const draft: Draft<T> = {
        id,
        type,
        title: data.title || data.name || undefined,
        preview: this.extractPreview(data),
        thumbnail: this.extractThumbnail(data),
        imageCount: data.images?.length || data.photos?.length || 0,
        createdAt: draftId ? (await this.getDraft(id))?.createdAt || now : now,
        updatedAt: now,
        data,
      };

      // Save draft
      const storageKey = this.getDraftStorageKey(id);
      await AsyncStorage.setItem(storageKey, JSON.stringify(draft));

      // Update index
      const index = await this.getDraftIndex();
      if (!index.includes(id)) {
        index.push(id);
        await this.updateDraftIndex(index);
      }

      devConsole.log(`✅ Draft saved: ${id}`);
      return id;
    } catch (error) {
      devConsole.error('Failed to save draft:', error);
      throw error;
    }
  }

  /**
   * Get a specific draft by ID
   */
  async getDraft<T = any>(draftId: string): Promise<Draft<T> | null> {
    try {
      const storageKey = this.getDraftStorageKey(draftId);
      const draftJson = await AsyncStorage.getItem(storageKey);
      if (!draftJson) return null;

      const draft = JSON.parse(draftJson) as Draft<T>;
      
      // Check if draft is too old
      if (Date.now() - draft.updatedAt > MAX_DRAFT_AGE_MS) {
        await this.deleteDraft(draftId);
        return null;
      }

      return draft;
    } catch (error) {
      devConsole.error('Failed to get draft:', error);
      return null;
    }
  }

  /**
   * Get all drafts, optionally filtered by type
   */
  async getAllDrafts(type?: DraftType): Promise<Draft[]> {
    try {
      const index = await this.getDraftIndex();
      const drafts: Draft[] = [];

      for (const draftId of index) {
        const draft = await this.getDraft(draftId);
        if (draft && (!type || draft.type === type)) {
          drafts.push(draft);
        }
      }

      // Sort by updatedAt (newest first)
      return drafts.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch (error) {
      devConsole.error('Failed to get all drafts:', error);
      return [];
    }
  }

  /**
   * Get draft count by type
   */
  async getDraftCount(type?: DraftType): Promise<number> {
    const drafts = await this.getAllDrafts(type);
    return drafts.length;
  }

  /**
   * Delete a draft
   */
  async deleteDraft(draftId: string): Promise<boolean> {
    try {
      const storageKey = this.getDraftStorageKey(draftId);
      await AsyncStorage.removeItem(storageKey);

      // Remove from index
      const index = await this.getDraftIndex();
      const updatedIndex = index.filter(id => id !== draftId);
      await this.updateDraftIndex(updatedIndex);

      devConsole.log(`✅ Draft deleted: ${draftId}`);
      return true;
    } catch (error) {
      devConsole.error('Failed to delete draft:', error);
      return false;
    }
  }

  /**
   * Delete all drafts, optionally filtered by type
   */
  async deleteAllDrafts(type?: DraftType): Promise<number> {
    try {
      const drafts = await this.getAllDrafts(type);
      let deletedCount = 0;

      for (const draft of drafts) {
        if (await this.deleteDraft(draft.id)) {
          deletedCount++;
        }
      }

      return deletedCount;
    } catch (error) {
      devConsole.error('Failed to delete all drafts:', error);
      return 0;
    }
  }

  /**
   * Clean up old drafts (older than MAX_DRAFT_AGE_MS)
   */
  async cleanupOldDrafts(): Promise<number> {
    try {
      const index = await this.getDraftIndex();
      let cleanedCount = 0;
      const now = Date.now();

      for (const draftId of index) {
        const draft = await this.getDraft(draftId);
        if (draft && now - draft.updatedAt > MAX_DRAFT_AGE_MS) {
          await this.deleteDraft(draftId);
          cleanedCount++;
        }
      }

      if (cleanedCount > 0) {
        devConsole.log(`🧹 Cleaned up ${cleanedCount} old draft(s)`);
      }

      return cleanedCount;
    } catch (error) {
      devConsole.error('Failed to cleanup old drafts:', error);
      return 0;
    }
  }
}

export const draftsService = new DraftsService();

