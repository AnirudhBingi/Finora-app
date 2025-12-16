/**
 * @fileoverview Group Store
 * 
 * Manages group operations for shared expense management.
 * Extracted from useExpenseStore.ts for modularity.
 * 
 * @module useGroupStore
 * @version 2.0.0
 */

import { create } from "zustand";
import { Group } from "../../types";
import { useAuthStore } from "../useAuthStore";
import { listenerManager } from "../managers/ListenerManager";
import { markActionComplete as markOnboardingActionComplete } from "../../utils/onboardingState";
import { loadCacheFirst, getCacheKey, saveToCache } from "../../utils/localCache";
// ✅ Lazy-loaded: groupsService (large bundle) - only loads when Groups screen is accessed
let groupsServiceCache: typeof import("../../services/facade/groupsService").groupsService | null = null;

async function getGroupsService() {
  if (groupsServiceCache) {
    return groupsServiceCache;
  }
  const module = await import("../../services/facade/groupsService");
  groupsServiceCache = module.groupsService;
  return groupsServiceCache;
}

interface GroupState {
  groups: Group[];
  loading: boolean;
  groupsLastDoc: any | null;
  groupsHasMore: boolean;

  addGroup: (group: Group) => Promise<void>;
  updateGroup: (groupId: string, updates: Partial<Group>) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  loadGroupsFromFirebase: (userId: string) => Promise<void>;
  loadMoreGroups: (userId: string) => Promise<void>;
  getGroupExpenses: (groupId: string) => any[];
  subscribeToGroups: (userId: string) => Promise<() => void>;
}

export const useGroupStore = create<GroupState>((set, get) => ({
  groups: [],
  loading: false,
  groupsLastDoc: null,
  groupsHasMore: false,

  addGroup: async (group) => {
    const prevGroups = get().groups;
    set((state) => ({ groups: [...state.groups, group], loading: true }));

    try {
      const groupsService = await getGroupsService();
      const firebaseId = await groupsService.records.create(group);

      set((state) => ({
        groups: state.groups.map((g) => (g.id === group.id ? { ...g, id: firebaseId } : g)),
        loading: false,
      }));

      // Track onboarding action completion (first group only)
      try {
        const fbUser = useAuthStore.getState().getCurrentUser();
        const userId = (fbUser as any)?.id || (fbUser as any)?.uid;
        if (userId) {
          // Check groups before adding this one
          const groupsBefore = prevGroups.filter(g => g.createdBy === userId);
          // Only track if this is the first group
          if (groupsBefore.length === 0) {
            await markOnboardingActionComplete(userId, 'create-group');
          }
        }
      } catch (error) {
        console.warn('⚠️ Failed to track onboarding action:', error);
      }
    } catch (error) {
      set({ groups: prevGroups, loading: false });
      console.error("❌ Failed to add group:", error);
      throw error;
    }
  },

  updateGroup: async (groupId, updates) => {
    const prevGroups = get().groups;
    set((state) => ({
      groups: state.groups.map((g) => (g.id === groupId ? { ...g, ...updates } : g)),
      loading: true,
    }));

    try {
      const groupsService = await getGroupsService();
      await groupsService.records.update(groupId, updates);
      set({ loading: false });
    } catch (error) {
      set({ groups: prevGroups, loading: false });
      console.error("❌ Failed to update group:", error);
      throw error;
    }
  },

  deleteGroup: async (groupId) => {
    const prevGroups = get().groups;
    set((state) => ({
      groups: state.groups.filter((g) => g.id !== groupId),
      loading: true,
    }));

    try {
      const groupsService = await getGroupsService();
      await groupsService.records.delete(groupId);
      set({ loading: false });
    } catch (error) {
      set({ groups: prevGroups, loading: false });
      console.error("❌ Failed to delete group:", error);
      throw error;
    }
  },

  loadGroupsFromFirebase: async (userId: string) => {
    try {
      const fbUser = useAuthStore.getState().getCurrentUser();
      if (!fbUser) {
        console.warn("⚠️ No Firebase user found");
        set({ loading: false });
        return;
      }
      const groupsService = await getGroupsService();
      const result = await groupsService.records.list(userId, { pageSize: 20 });
      // Handle paginated result
      if (result && 'groups' in result) {
        const groups = result.groups.filter(g => {
          const isTestGroup = g.id === 'group1' || g.id === 'group2' || (g.id?.startsWith('group') && /^group\d+$/.test(g.id));
          return !isTestGroup;
        });
        set({ groups, loading: false, groupsLastDoc: result.lastDoc, groupsHasMore: result.hasMore });
      } else {
        // Fallback for non-paginated result (backward compatibility)
        const allGroups = Array.isArray(result) ? result : [];
        const groups = allGroups.filter(g => {
          const isTestGroup = g.id === 'group1' || g.id === 'group2' || (g.id?.startsWith('group') && /^group\d+$/.test(g.id));
          return !isTestGroup;
        });
        set({ groups, loading: false, groupsLastDoc: null, groupsHasMore: false });
      }
    } catch (error) {
      console.error("❌ Failed to load groups:", error);
      set({ loading: false });
    }
  },

  loadMoreGroups: async (userId) => {
    const state = get();
    if (!state.groupsHasMore || state.loading) return;
    
    set({ loading: true });
    try {
      const groupsService = await getGroupsService();
      const result = await groupsService.records.list(userId, { pageSize: 20, lastDocSnapshot: state.groupsLastDoc });
      if (result && 'groups' in result) {
        const newGroups = result.groups.filter(g => {
          const isTestGroup = g.id === 'group1' || g.id === 'group2' || (g.id?.startsWith('group') && /^group\d+$/.test(g.id));
          return !isTestGroup;
        });
        set({ 
          groups: [...state.groups, ...newGroups], 
          loading: false, 
          groupsLastDoc: result.lastDoc, 
          groupsHasMore: result.hasMore 
        });
      }
    } catch (error) {
      console.error("❌ Failed to load more groups:", error);
      set({ loading: false });
    }
  },

  getGroupExpenses: (groupId) => {
    if (!groupId) {
      return [];
    }
    
    try {
      // Import shared expense store dynamically to avoid circular dependency
      const { useSharedExpenseStore } = require('../stores/useSharedExpenseStore');
      const expenses = useSharedExpenseStore.getState().expenses;
      
      // Filter expenses by groupId
      return expenses.filter((expense: any) => 
        expense.groupId === groupId && !expense.isDraft
      );
    } catch (error) {
      console.error('❌ Failed to get group expenses:', error);
      return [];
    }
  },

  subscribeToGroups: async (userId: string) => {
    if (!userId) {
      console.warn("⚠️ Cannot subscribe to groups without userId");
      return () => {};
    }

    const listenerKey = `groups:${userId}`;
    const cacheKey = getCacheKey('billchop_groups', userId);

    // Normalize helper
    const normalizeGroup = (g: any): Group => ({
      id: g.id || '',
      name: g.name || 'Unnamed Group',
      description: g.description,
      members: Array.isArray(g.members) ? g.members : [],
      createdBy: g.createdBy || '',
      createdAt: g.createdAt?.toDate?.() || g.createdAt || new Date(),
      isActive: g.isActive !== undefined ? g.isActive : true,
      type: g.type || 'other',
      currency: g.currency || 'USD',
      settings: g.settings || {},
    });

    // Cache-first loading
    const { data: cachedGroups, fromCache, syncFromFirebase } = await loadCacheFirst<Group[]>(
      cacheKey,
      async () => {
        const groupsService = await getGroupsService();
        const allGroups = await groupsService.records.list(userId);
        // ✅ FIX: Filter out test/demo groups to prevent continuous warnings
        const filteredGroups = allGroups.filter(g => {
          const isTestGroup = g.id === 'group1' || g.id === 'group2' || (g.id?.startsWith('group') && /^group\d+$/.test(g.id));
          return !isTestGroup;
        });
        return Array.isArray(filteredGroups) ? filteredGroups.map(normalizeGroup) : [];
      },
      { ttl: 5 * 60 * 1000 }
    );

    if (fromCache && cachedGroups) {
      set({ groups: cachedGroups, loading: false });
    } else {
      set({ loading: true });
    }

    syncFromFirebase().catch((error) => {
      console.warn('⚠️ Background sync failed for groups:', error);
    });

    // Register the setup function that will be called on first subscriber
    listenerManager.register(listenerKey, async () => {
      const groupsService = await getGroupsService();
      const unsubscribe = groupsService.records.subscribe(userId, (items: Group[]) => {
        // ✅ FIX: Filter out test/demo groups to prevent continuous warnings
        const filtered = Array.isArray(items) ? items.filter(g => {
          const isTestGroup = g.id === 'group1' || g.id === 'group2' || (g.id?.startsWith('group') && /^group\d+$/.test(g.id));
          return !isTestGroup;
        }) : [];
        const normalized = filtered.map(normalizeGroup);
        saveToCache(cacheKey, normalized, { ttl: 5 * 60 * 1000 }).catch(() => {});
        listenerManager.notifySubscribers(listenerKey, normalized);
      });

      return () => {
        if (typeof unsubscribe === "function") {
          unsubscribe();
        }
      };
    });

    // Subscribe to the listener
    return listenerManager.subscribe(
      listenerKey,
      (groups: Group[]) => {
        set({ groups, loading: false });
      },
      {
        debounce: true,
        debounceDelay: 300,
        priority: 'important'
      }
    );
  },
}));

export default useGroupStore;

