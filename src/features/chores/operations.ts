/**
 * @fileoverview Chores Feature Operations Module
 *
 * ✅ METRO HEAP FIX: Feature-specific operations module (< 300 lines)
 * Wraps choreDataService helpers with lazy imports to avoid eager loading.
 *
 * @module features/chores/operations
 * @version 1.0.0
 */

import type { Chore } from '../../types';
import type { ChoresService } from '../../services/facade/choresService';

let choresFacadePromise: Promise<ChoresService> | null = null;

const loadChoresFacade = async (): Promise<ChoresService> => {
  if (!choresFacadePromise) {
    choresFacadePromise = import('../../services/facade/choresService').then((module) => module.choresService);
  }
  return choresFacadePromise;
};

export const choresOperations = {
  /** Create a chore record */
  async createChore(chore: Chore | Partial<Chore>): Promise<string> {
    const service = await loadChoresFacade();
    return service.chores.create(chore);
  },

  /** Update a chore */
  async updateChore(choreId: string, updates: Partial<Chore>): Promise<void> {
    const service = await loadChoresFacade();
    return service.chores.update(choreId, updates);
  },

  /** Delete a chore */
  async deleteChore(choreId: string): Promise<void> {
    const service = await loadChoresFacade();
    return service.chores.delete(choreId);
  },

  /** Ensure chore exists (used by listeners) */
  async ensureChoreExists(chore: Chore | Partial<Chore>): Promise<string> {
    const service = await loadChoresFacade();
    return service.chores.ensure(chore);
  },

  /** Get chores for a group */
  async getChoresByGroup(groupId: string): Promise<any[]> {
    const service = await loadChoresFacade();
    return service.chores.listByGroup(groupId);
  },

  /** Get chores for a user */
  async getChoresByUser(userId: string): Promise<any[]> {
    const service = await loadChoresFacade();
    return service.chores.listByUser(userId);
  },

  /** Get chores created by a user */
  async getChoresCreatedByUser(userId: string): Promise<any[]> {
    const service = await loadChoresFacade();
    return service.chores.listCreatedByUser(userId);
  },

  /** Real-time listener for user chores */
  async onUserChoresChange(
    userId: string,
    callback: (chores: any[]) => void
  ): Promise<() => void> {
    const service = await loadChoresFacade();
    return service.chores.onUserChange(userId, callback);
  },

  /** Real-time listener for chores created by user */
  async onUserCreatedChoresChange(
    userId: string,
    callback: (chores: any[]) => void
  ): Promise<() => void> {
    const service = await loadChoresFacade();
    return service.chores.onUserCreatedChange(userId, callback);
  },

  /** Real-time listener for group chores */
  async onGroupChoresChange(
    groupId: string,
    callback: (chores: any[]) => void
  ): Promise<() => void> {
    const service = await loadChoresFacade();
    return service.chores.onGroupChange(groupId, callback);
  },
};


