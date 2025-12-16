import { create } from "zustand";
import { persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Chore, ChoreLeaderboard, RideShare, GrabTaskNotification, ChoreAcceptance } from "../types";
import { choresOperations } from "../features/chores/operations";
import { groupsService } from "../services/facade/groupsService";
import { choresService } from "../services/facade/choresService";
import { communityFriendsOperations } from "../features/community/friendsOperations";
import { useAuthStore } from "./useAuthStore";
// Removed unused useUserStore import
import { getNextAssignee, shouldRotateChore } from "../utils/choreRotation";
import { listenerManager } from "./managers/ListenerManager";
import { useGroupStore } from "./stores/useGroupStore";
import { useSharedExpenseStore } from "./stores/useSharedExpenseStore";
import { usePersonalFinanceStore } from "./stores/usePersonalFinanceStore";
import { useNotificationStore } from "./useNotificationStore";
import { advancedFeaturesService } from "../services/facade/advancedFeaturesService";

const getChoreTimestamp = (chore: Chore): number => {
  const toMs = (value: unknown): number => {
    if (!value) {
      return 0;
    }
    if (value instanceof Date) {
      return value.getTime();
    }
    if (typeof (value as { toDate?: () => Date }).toDate === "function") {
      return (value as { toDate: () => Date }).toDate().getTime();
    }
    if (typeof value === "number") {
      return value;
    }
    const parsed = new Date(value as string);
    return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
  };

  return Math.max(
    toMs((chore as { updatedAt?: unknown }).updatedAt),
    toMs(chore.completedAt),
    toMs(chore.createdAt),
    toMs(chore.dueDate)
  );
};

const dedupeChores = (chores: Chore[]): Chore[] => {
  const byId = new Map<string, Chore>();

  chores.forEach((chore) => {
    if (!chore || typeof chore.id !== "string") {
      return;
    }
    const existing = byId.get(chore.id);
    if (!existing || getChoreTimestamp(chore) >= getChoreTimestamp(existing)) {
      byId.set(chore.id, chore);
    }
  });

  return Array.from(byId.values());
};

const registerAsyncListener = (listenerKey: string, setup: () => Promise<() => void>) => {
  listenerManager.register(listenerKey, () => {
    let cleanupFn: (() => void) | null = null;
    const cleanupPromise = setup()
      .then((cleanup) => {
        cleanupFn = cleanup;
        return cleanup;
      })
      .catch((error) => {
        console.error(`❌ Failed to attach listener "${listenerKey}"`, error);
        return null;
      });

    return () => {
      if (cleanupFn) {
        cleanupFn();
        cleanupFn = null;
        return;
      }

      cleanupPromise
        .then((cleanup) => {
          if (cleanup) {
            cleanup();
          }
        })
        .catch((error) => console.error(`❌ Failed to clean up listener "${listenerKey}"`, error));
    };
  });
};

interface ChoreState {
  chores: Chore[];
  leaderboard: ChoreLeaderboard[];
  rides: RideShare[];
  grabNotifications: GrabTaskNotification[];
  choreAcceptances: ChoreAcceptance[];
  loading: boolean;

  // Chore actions
  addChore: (chore: Chore) => void;
  updateChore: (choreId: string, updates: Partial<Chore>) => void;
  deleteChore: (choreId: string) => void;
  completeChore: (choreId: string, completedBy: string) => Promise<void>;

  // Grab task actions
  createGrabTask: (chore: Chore, groupMembers: string[]) => void;
  claimGrabTask: (choreId: string, userId: string) => void;
  acceptGrabTask: (choreId: string, userId: string) => void;
  rejectGrabTask: (choreId: string, userId: string, reason?: string) => void;
  addGrabNotification: (notification: GrabTaskNotification) => void;
  removeGrabNotification: (notificationId: string) => void;
  addChoreAcceptance: (acceptance: ChoreAcceptance) => void;

  // Ride actions
  addRide: (ride: RideShare) => void;
  updateRide: (rideId: string, updates: Partial<RideShare>) => void;
  deleteRide: (rideId: string) => void;

  // Leaderboard actions
  updateLeaderboard: () => void;
  getUserRank: (userId: string) => number;
  getUserPoints: (userId: string) => number;
  getUserPointsByType: (userId: string, type: "individual" | "group" | "grab") => number;

  // Utility functions
  getGroupChores: (groupId: string) => Chore[];
  getUserChores: (userId: string) => Chore[];
  getOverdueChores: () => Chore[];
  getGrabTasks: (groupId: string) => Chore[];
  getAvailableGrabTasks: (groupId: string) => Chore[];
  getClaimedGrabTasks: (userId: string) => Chore[];
  syncChoresToFirebase: () => Promise<void>;
  validateChoreAssignment: (assignedTo: string, currentUserId: string) => Promise<boolean>;
  loadChoresFromFirebase: (userId: string) => Promise<void>;
  subscribeToRealtimeChores: (userId: string) => () => void;
  stopRealtimeChores: () => void;
}

const choreRealtimeBuckets = new Map<string, Chore[]>();
const choreGroupListeners = new Map<string, () => void>();
let choreUserListenerCleanup: (() => void) | null = null;
let choreGroupsWatcherCleanup: (() => void) | null = null;
let choreAuthWatcherCleanup: (() => void) | null = null;
let currentUserListenerKey: string | null = null;

const forceDeactivateListener = (key: string | null) => {
  if (!key) return;
  try {
    if (listenerManager.isActive(key)) {
      listenerManager.forceDeactivate(key);
    }
  } catch (error) {
    console.warn(`⚠️ Failed to force deactivate listener ${key}:`, error);
  }
};

const getGroupMemberIds = (groupId?: string): string[] => {
  if (!groupId) return [];
  try {
    const groupStore = useGroupStore.getState();
    const group = groupStore.groups.find((g) => g.id === groupId);
    return Array.isArray(group?.members) ? group!.members : [];
  } catch (error) {
    console.warn("⚠️ Failed to fetch group members:", error);
    return [];
  }
};

const ensureParticipants = (candidate: Partial<Chore>, base?: Chore): Partial<Chore> => {
  const participantSet = new Set<string>();
  const push = (value?: string | null) => {
    if (typeof value === "string" && value.trim().length > 0) {
      participantSet.add(value);
    }
  };
  const pushMany = (values?: string[]) => {
    if (Array.isArray(values)) {
      values.forEach((value) => push(value));
    }
  };

  const resolvedGroupId = candidate.groupId ?? base?.groupId;
  const resolvedAssignedTo = candidate.assignedTo ?? base?.assignedTo;
  const resolvedCreatedBy = candidate.createdBy ?? base?.createdBy;
  const resolvedClaimedBy = candidate.claimedBy ?? base?.claimedBy;

  push(resolvedAssignedTo);
  push(resolvedCreatedBy);
  push(resolvedClaimedBy);
  pushMany(candidate.participants ?? base?.participants);
  pushMany(candidate.groupMembersNotified ?? base?.groupMembersNotified);
  getGroupMemberIds(resolvedGroupId).forEach(push);

  const participants = Array.from(participantSet);
  if (participants.length === 0) {
    return candidate;
  }
  return { ...candidate, participants };
};

export const useChoreStore = create<ChoreState>()(
  persist(
    (set, get) => {
      const applyBucketsToState = () => {
        const combined = Array.from(choreRealtimeBuckets.values()).flat();
        const currentState = get().chores || [];
        
        // ✅ FIX: Merge bucket data with current state to preserve optimistic updates
        // This prevents newly added chores from disappearing when real-time listeners fire
        // Priority: Keep local optimistic updates that aren't in buckets yet
        
        // Filter out invalid items from combined
        const validCombined = combined.filter(c => c != null && typeof c === 'object' && typeof c.id === 'string');
        const bucketIds = new Set(validCombined.map(c => c.id));
        
        // ✅ FIX: Always preserve local chores that don't exist in buckets (optimistic updates)
        // This ensures tasks don't disappear even if real-time listeners haven't received them yet
        const localOnlyChores = currentState.filter(c => {
          if (!c || typeof c.id !== 'string') return false;
          // Keep if not in buckets at all (optimistic update)
          if (!bucketIds.has(c.id)) return true;
          
          // If exists in buckets, check if we should keep local version
          const bucketChore = validCombined.find(bc => bc.id === c.id);
          if (!bucketChore) return true; // Keep if bucket version is invalid
          
          // Prefer local version if it's an optimistic update (recently created, within last 5 seconds)
          const localTime = new Date(c.createdAt || 0).getTime();
          const now = Date.now();
          const isRecentOptimistic = (now - localTime) < 5000; // Created within last 5 seconds
          
          if (isRecentOptimistic) {
            // For recent optimistic updates, prefer local version
            return true;
          }
          
          // Otherwise, prefer bucket version (Firebase is source of truth)
          return false;
        });
        
        // Combine: local-only chores (optimistic updates) + bucket data (Firebase)
        const allChores = [...localOnlyChores, ...validCombined];
        const deduped = dedupeChores(allChores);
        
        // ✅ FIX: Never clear all chores unless we have valid bucket data
        // If buckets are empty but we have local chores, keep them
        if (validCombined.length === 0 && currentState.length > 0) {
          // No bucket data yet, keep current state (don't clear)
          set({ loading: false });
          return;
        }
        
        // Only update if there are actual changes to avoid unnecessary re-renders
        const currentIds = new Set(currentState.map(c => c?.id).filter(Boolean));
        const newIds = new Set(deduped.map((chore: Chore) => chore?.id).filter(Boolean));
        const hasChanges = deduped.length !== currentState.length || 
          deduped.some(c => c?.id && !currentIds.has(c.id)) ||
          currentState.some(c => c?.id && !newIds.has(c.id));
        
        if (hasChanges) {
          set({ chores: deduped, loading: false });
        } else {
          // Still update loading state even if no changes
          set({ loading: false });
        }
      };

      const updateBucket = (key: string, chores: Chore[]) => {
        // ✅ FIX: Filter out undefined/null/invalid items to prevent "Cannot read property 'id' of undefined" errors
        const validChores = (chores || []).filter((chore): chore is Chore => {
          return chore != null && typeof chore === 'object' && typeof chore.id === 'string' && chore.id.length > 0;
        });
        choreRealtimeBuckets.set(key, dedupeChores(validChores));
        applyBucketsToState();
      };

      const removeBucket = (key: string, options?: { forceDeactivate?: boolean }) => {
        if (options?.forceDeactivate) {
          forceDeactivateListener(key);
        }
        if (choreRealtimeBuckets.delete(key)) {
          applyBucketsToState();
        }
      };

      const cleanupRealtimeChores = () => {
        if (choreUserListenerCleanup) {
          choreUserListenerCleanup();
          choreUserListenerCleanup = null;
        }
        if (currentUserListenerKey) {
          forceDeactivateListener(currentUserListenerKey);
          currentUserListenerKey = null;
        }
        choreGroupListeners.forEach((cleanup, key) => {
          try {
            cleanup();
          } finally {
            forceDeactivateListener(key);
          }
        });
        choreGroupListeners.clear();

        if (choreGroupsWatcherCleanup) {
          choreGroupsWatcherCleanup();
          choreGroupsWatcherCleanup = null;
        }

        if (choreAuthWatcherCleanup) {
          const authCleanup = choreAuthWatcherCleanup;
          choreAuthWatcherCleanup = null;
          authCleanup();
        }

        choreRealtimeBuckets.clear();
        applyBucketsToState();
      };

      const attachGroupListener = (groupId: string) => {
        if (!groupId || choreGroupListeners.has(groupId)) {
          return;
        }

        const listenerKey = `chores:group:${groupId}`;
        registerAsyncListener(listenerKey, () =>
          choresOperations.onGroupChoresChange(groupId, (items) => {
            listenerManager.notifySubscribers(listenerKey, items);
          })
        );

        const unsubscribe = listenerManager.subscribe(
          listenerKey,
          (items: Chore[]) => {
            updateBucket(listenerKey, items);
          },
          {
            debounce: true,
            debounceDelay: 400,
            priority: "important",
          }
        );

        choreGroupListeners.set(groupId, () => {
          unsubscribe();
          removeBucket(listenerKey, { forceDeactivate: true });
        });
      };

      const syncGroupListeners = (groups: ReturnType<typeof useGroupStore.getState>["groups"]) => {
        const activeIds = new Set<string>();
        (groups || []).forEach((group) => {
          if (group?.id) {
            activeIds.add(group.id);
            attachGroupListener(group.id);
          }
        });

        Array.from(choreGroupListeners.keys()).forEach((groupId) => {
          if (!activeIds.has(groupId)) {
            const cleanup = choreGroupListeners.get(groupId);
            if (cleanup) {
              cleanup();
            }
            choreGroupListeners.delete(groupId);
            removeBucket(`chores:group:${groupId}`, { forceDeactivate: true });
          }
        });
      };

      return {
      chores: [],
      leaderboard: [],
      rides: [],
      grabNotifications: [],
      choreAcceptances: [],
      loading: false,

      addChore: async (chore) => {
        const tempId = chore.id || Date.now().toString();
        try {
          const firebaseUser = useAuthStore.getState().getCurrentUser();
          if (!firebaseUser) {
            set({ loading: false });
            throw new Error("Sign in required to add chores");
          }
          // ✅ FIX: groupId is optional for individual chores, required for group/rotate/grab
          if (!chore.groupId && chore.choreType !== 'individual') {
            set({ loading: false });
            throw new Error("Please select a group for group chores, rotation, or grab tasks");
          }
          if (!chore.title || chore.title.trim().length === 0) {
            set({ loading: false });
            throw new Error("Chore title is required");
          }
          if (!chore.assignedTo) {
            set({ loading: false });
            throw new Error("Please assign the chore to someone");
          }

          const ensured = chore.createdBy ? chore : { ...chore, createdBy: firebaseUser.id };
          const ensuredWithStatus = ensured.status ? ensured : ({ ...ensured, status: "pending" } as Partial<Chore> & { status: string });
        const ensuredWithParticipants = ensureParticipants(ensuredWithStatus);
          
          // ✅ FIX: Add chore with temporary ID for optimistic update
          set((state) => ({ 
          chores: dedupeChores([...(state.chores || []), { ...ensuredWithParticipants, id: tempId } as Chore]), 
            loading: true 
          }));
          
          // Create chore in Firebase and get the generated ID
        const firebaseId = await choresOperations.createChore(ensuredWithParticipants as Chore);

          // ✅ FIX: Update the chore with the Firebase-generated ID, matching by temp ID or other fields
          set((state) => {
            const updatedChores = (state.chores || []).map((c) => {
              // Match by temp ID first
              if (c.id === tempId) {
                return { ...c, id: firebaseId };
              }
              // Also check if it's the same chore by other identifying fields (title, createdAt, createdBy)
              if (c.title === ensuredWithStatus.title && 
                  c.createdBy === ensuredWithStatus.createdBy &&
                  Math.abs(new Date(c.createdAt || 0).getTime() - new Date(ensuredWithStatus.createdAt || Date.now()).getTime()) < 5000) {
                return { ...c, id: firebaseId };
              }
              return c;
            });
            return {
              chores: dedupeChores(updatedChores),
              loading: false,
            };
          });
        } catch (error) {
          // ✅ FIX: Remove chore by tempId if it exists
          set((state) => ({ 
            chores: (state.chores || []).filter((c) => c.id !== tempId), 
            loading: false 
          }));
          // Error handling - don't log sensitive information
          throw error;
        }
      },

      updateChore: async (choreId, updates) => {
        const prevChores = get().chores;
        const existing = prevChores.find((c) => c.id === choreId);
        try {
          const firebaseUser = useAuthStore.getState().getCurrentUser();
          if (!firebaseUser) {
            set({ loading: false });
            throw new Error("Sign in required to update chores");
          }
          if (!choreId || typeof choreId !== 'string') {
            throw new Error("Invalid chore ID");
          }
          if (updates.title && updates.title.trim().length === 0) {
            throw new Error("Chore title cannot be empty");
          }
          
          // ✅ FIX: Store previous state before optimistic update
          // Optimistic update
          const updatesWithParticipants = ensureParticipants(updates, existing);
          set((state) => ({
            chores: dedupeChores((state.chores || []).map((c) => (c.id === choreId ? { ...c, ...updatesWithParticipants } : c))),
            loading: true,
          }));
          
          // Update in Firebase
          await choresOperations.updateChore(choreId, updatesWithParticipants);
          set({ loading: false });
        } catch (error) {
          // ✅ FIX: Restore previous state on error and log the error
          console.error("❌ Failed to update chore in store:", error);
          set({ chores: prevChores, loading: false });
          throw error;
        }
      },

      deleteChore: async (choreId) => {
        const firebaseUser = useAuthStore.getState().getCurrentUser();
        if (!firebaseUser) {
          set({ loading: false });
          throw new Error("Sign in required to delete chores");
        }
        const prevChores = get().chores;
        set((state) => ({ chores: dedupeChores(state.chores.filter((c) => c.id !== choreId)), loading: true }));
        try {
          await choresOperations.deleteChore(choreId);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ chores: prevChores, loading: false });
          console.warn("⚠️ Failed to delete chore:", error);
        }
      },

      completeChore: async (choreId, completedBy) => {
        const firebaseUser = useAuthStore.getState().getCurrentUser();
        if (!firebaseUser) {
          set({ loading: false });
          throw new Error("Sign in required to complete chores");
        }
        const prevChores = get().chores;
        const chore = get().chores.find((c) => c.id === choreId);

        if (!chore) {
          console.warn("⚠️ Chore not found for completion:", choreId);
          return;
        }

        // Optimistic update
          set((state) => ({
            chores: dedupeChores((state.chores || []).map((c) =>
            c.id === choreId
              ? {
                  ...c,
                  status: "completed" as const,
                  completedAt: new Date(),
                  completedBy,
                }
              : c,
          )),
          loading: true,
        }));

        try {
          // ✅ CRITICAL: Set verification status based on verification type
          const verificationStatus = chore.verificationType === 'auto' 
            ? 'approved' as const 
            : 'pending' as const; // group_approval or time_based need approval
          
          const needsVerification = verificationStatus === 'pending';
          
          // Sync to Firebase
          await choresOperations.updateChore(choreId, {
            status: "completed",
            completedAt: new Date(),
            completedBy,
            verificationStatus, // Track verification for reliability scoring
          });

          set((state) => ({ loading: false }));

          // ✅ VERIFICATION: Only award points immediately if auto-approved
          // Otherwise, points will be awarded when verification is approved
          if (!needsVerification) {
            // Update leaderboard only if auto-approved
            get().updateLeaderboard();
          } else {
            // Send notification to group members that verification is needed
            try {
              const { groups } = useGroupStore.getState();
              const group = groups.find(g => g.id === chore.groupId);
              const { addNotification } = useNotificationStore.getState();
              
              if (group) {
                // Notify group members (except the person who completed it)
                const membersToNotify = group.members.filter(m => m !== completedBy);
                
                for (const memberId of membersToNotify) {
                  addNotification({
                    userId: memberId,
                    type: 'chore',
                    category: 'verification_needed',
                    title: 'Chore Verification Needed',
                    message: `${chore.title} needs verification`,
                    body: `A chore has been completed and needs your verification.`,
                    priority: 'high',
                    actionable: true,
                    actionData: {
                      screen: 'ChoreVerification',
                      choreId: choreId,
                    },
                  });
                }
              }
            } catch (error) {
              console.error('Failed to send verification notifications:', error);
              // Don't block completion if notification fails
            }
          }

          // Handle recurring tasks
          if (chore.isRecurring && chore.recurringPattern) {
            const { groups } = useGroupStore.getState();
            const group = groups.find(g => g.id === chore.groupId);
            
            if (group && shouldRotateChore(chore, chore.completedAt)) {
              // Create next instance of recurring task
              const nextAssignee = getNextAssignee(chore, group.members);
              const nextDueDate = new Date();
              
              // Calculate next due date based on pattern
              switch (chore.recurringPattern) {
                case 'daily':
                  nextDueDate.setDate(nextDueDate.getDate() + 1);
                  break;
                case 'weekly':
                  nextDueDate.setDate(nextDueDate.getDate() + 7);
                  break;
                case 'monthly':
                  nextDueDate.setMonth(nextDueDate.getMonth() + 1);
                  break;
              }
              
              const nextChore: Chore = {
                ...chore,
                id: Date.now().toString() + '_recurring',
                assignedTo: nextAssignee,
                dueDate: nextDueDate,
                status: 'pending',
                completedAt: undefined,
                completedBy: undefined,
                createdAt: new Date(),
                calendarEventId: undefined, // Will be created when due date is set
              };
              
              // Add the next recurring task
              get().addChore(nextChore);
              
              console.log(
                `Created next recurring task "${chore.title}" assigned to ${nextAssignee} due ${nextDueDate.toDateString()}`,
              );
            }
          }

          if (chore.groupId && chore.points > 0) {
            try {
              // Get group and actions for reward processing
              const { groups } = useGroupStore.getState();
              const group = groups.find(g => g.id === chore.groupId);
              
              if (group) {
                const { addExpense } = useSharedExpenseStore.getState();
                const { addPersonalExpense } = usePersonalFinanceStore.getState();
                
                const rewardResult = await choresService.rewards.processReward({
                  chore,
                  completedBy,
                  group,
                  actions: {
                    addExpense,
                    addPersonalExpense,
                    updateGroup: async (groupId: string, updates: Record<string, any>) => {
                      await groupsService.records.update(groupId, updates);
                    },
                  },
                });

                if ((rewardResult as any)?.status === "skipped") {
                  console.warn("ℹ️ Chore reward skipped:", (rewardResult as any).reason);
                }
              }
            } catch (rewardError) {
              console.warn('⚠️ Failed to process chore reward (non-blocking):', rewardError);
            }
          }

          // ✅ Trigger real-time trust score update via facade
          try {
            await advancedFeaturesService.reliability.trust.recalculateUserScore(completedBy);
            console.log(`✅ Trust metrics updated in real-time for user: ${completedBy}`);
          } catch (trustError) {
            // Non-blocking: trust update failure shouldn't break chore completion
            console.warn('⚠️ Failed to update trust metrics (non-blocking):', trustError);
          }

          // ✅ NEW: Invalidate community stats cache after chore completion
          try {
            const { communityService } = await import('../services/facade/communityService');
            communityService.stats.invalidate(completedBy);
            console.log(`✅ Community stats cache invalidated for user: ${completedBy}`);
          } catch (cacheError) {
            console.warn('⚠️ Failed to invalidate community stats cache (non-blocking):', cacheError);
          }

          console.log(
            `Successfully completed chore "${chore.title}" and awarded ${chore.points} points to ${completedBy}`,
          );
        } catch (error) {
          // Rollback on error
          set({ chores: prevChores, loading: false });

          // Check if it's a "not found" error - the chore might not exist in Firebase
          const errorMessage = error instanceof Error ? error.message : "";
          if (errorMessage.includes("does not exist in Firebase")) {
            console.warn("⚠️ Chore document not found in Firebase. Attempting to create it...");

            try {
              // Ensure the chore exists in Firebase first
              const firebaseId = await choresOperations.ensureChoreExists(chore);

              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
              set((state) => ({
                chores: dedupeChores((state.chores || []).map((c) => (c.id === choreId ? { ...c, id: firebaseId } : c))),
              }));
              }

              // Now try to complete it with the correct Firebase ID
              await choresOperations.updateChore(firebaseId, {
                status: "completed",
                completedAt: new Date(),
                completedBy,
              });

              // Update local state with the completed status
              set((state) => ({
                chores: dedupeChores((state.chores || []).map((c) =>
                  c.id === firebaseId
                    ? {
                        ...c,
                        status: "completed" as const,
                        completedAt: new Date(),
                        completedBy,
                      }
                    : c,
                )),
                loading: false,
              }));

              // Update leaderboard
              get().updateLeaderboard();

              console.log(`Successfully ensured and completed chore "${chore.title}" in Firebase`);
            } catch (createError) {
              console.warn("⚠️ Failed to ensure chore exists in Firebase:", createError);
              set({ chores: prevChores, loading: false });
            }
          } else {
            console.warn("⚠️ Failed to complete chore:", error);
          }
        }
      },

      addRide: (ride) =>
        set((state) => ({
          rides: [...state.rides, ride],
        })),

      updateRide: (rideId, updates) =>
        set((state) => ({
          rides: state.rides.map((r) => (r.id === rideId ? { ...r, ...updates } : r)),
        })),

      deleteRide: (rideId) =>
        set((state) => ({
          rides: state.rides.filter((r) => r.id !== rideId),
        })),

      updateLeaderboard: () => {
        const chores = get().chores;
        // ✅ CRITICAL FIX: Only count completed chores that are verified (approved)
        // For chores requiring verification, points should only be awarded after approval
        // Auto-approved chores (verificationType === 'auto') have verificationStatus === 'approved'
        // Manual verification chores need verificationStatus === 'approved' before counting
        const completedChores = chores.filter((c) => {
          if (c.status !== "completed") return false;
          
          // If chore has verificationType set, only count if approved
          if (c.verificationType !== undefined && c.verificationType !== null) {
            return c.verificationStatus === 'approved';
          }
          
          // For chores without verificationType (legacy), count all completed
          // This maintains backward compatibility
          return true;
        });

        // Group by user and calculate points by type
        const userStats: {
          [userId: string]: {
            totalPoints: number;
            completed: number;
            individualPoints: number;
            groupPoints: number;
            grabTaskPoints: number;
            individualChores: number;
            groupChores: number;
            grabTasks: number;
          };
        } = {};

        completedChores.forEach((chore) => {
          if (chore.completedBy) {
            if (!userStats[chore.completedBy]) {
              userStats[chore.completedBy] = {
                totalPoints: 0,
                completed: 0,
                individualPoints: 0,
                groupPoints: 0,
                grabTaskPoints: 0,
                individualChores: 0,
                groupChores: 0,
                grabTasks: 0,
              };
            }

            const stats = userStats[chore.completedBy];
            stats.totalPoints += chore.points || 0;
            stats.completed += 1;

            // Separate tracking by chore type
            if (chore.choreType === "individual") {
              stats.individualPoints += chore.points;
              stats.individualChores += 1;
            } else if (chore.choreType === "group") {
              stats.groupPoints += chore.points;
              stats.groupChores += 1;
            } else if (chore.choreType === "grab") {
              stats.grabTaskPoints += chore.points;
              stats.grabTasks += 1;
            }
          }
        });

        // Convert to leaderboard format and sort
        const leaderboard: ChoreLeaderboard[] = Object.entries(userStats)
          .map(([userId, stats]) => ({
            userId,
            totalPoints: stats.totalPoints,
            completedChores: stats.completed,
            individualPoints: stats.individualPoints,
            groupPoints: stats.groupPoints,
            grabTaskPoints: stats.grabTaskPoints,
            individualChores: stats.individualChores,
            groupChores: stats.groupChores,
            grabTasks: stats.grabTasks,
            rank: 0, // Will be set after sorting
          }))
          .sort((a, b) => b.totalPoints - a.totalPoints)
          .map((entry, index) => ({ ...entry, rank: index + 1 }));

        set({ leaderboard });
      },

      getUserRank: (userId) => {
        const entry = get().leaderboard.find((l) => l.userId === userId);
        return entry ? entry.rank : 0;
      },

      getUserPoints: (userId) => {
        const entry = get().leaderboard.find((l) => l.userId === userId);
        return entry ? entry.totalPoints : 0;
      },

      getGroupChores: (groupId) => {
        return get().chores.filter((c) => c.groupId === groupId);
      },

      getUserChores: (userId) => {
        return get().chores.filter((c) => c.assignedTo === userId);
      },

      getOverdueChores: () => {
        const now = new Date();
        return get().chores.filter((c) => c.dueDate && new Date(c.dueDate) < now && c.status !== "completed");
      },

      // Grab task actions
      createGrabTask: async (chore, groupMembers) => {
        const firebaseUser = useAuthStore.getState().getCurrentUser();
        if (!firebaseUser) {
          set({ loading: false });
          throw new Error("Sign in required to create grab tasks");
        }
        const grabChore: Chore = ensureParticipants({
          ...chore,
          choreType: "grab",
          grabStatus: "available",
          groupMembersNotified: groupMembers,
        }) as Chore;

        set((state) => ({ chores: dedupeChores([...(state.chores || []), grabChore]), loading: true }));
        try {
          const firebaseId = await choresOperations.createChore(grabChore);
          set((state) => ({
            chores: dedupeChores((state.chores || []).map((c) => (c.id === grabChore.id ? { ...c, id: firebaseId } : c))),
            loading: false,
          }));
        } catch (error) {
          set((state) => ({ chores: state.chores.filter((c) => c.id !== grabChore.id), loading: false }));
          console.warn("⚠️ Failed to create grab task:", error);
        }
      },

      claimGrabTask: async (choreId, userId) => {
        const firebaseUser = useAuthStore.getState().getCurrentUser();
        if (!firebaseUser) {
          set({ loading: false });
          throw new Error("Sign in required to claim grab tasks");
        }
        const prevChores = get().chores;
        const chore = get().chores.find((c) => c.id === choreId);

        if (!chore) {
          console.warn("⚠️ Chore not found for claiming:", choreId);
          return;
        }

        // ✅ FIXED: Use Firestore transaction for atomic claim (prevents race condition)
        set({ loading: true });
        
        try {
          const { runTransaction, doc } = await import("firebase/firestore");
          const { getFirestore } = await import("../lib/firebase");
          const firestore = getFirestore();
          
          const choreRef = doc(firestore, 'chores', choreId);
          
          // Atomic transaction - guarantees no double-claim
          await runTransaction(firestore, async (transaction) => {
            const choreDoc = await transaction.get(choreRef);
            
            if (!choreDoc.exists()) {
              throw new Error('CHORE_NOT_FOUND');
            }
            
            const choreData = choreDoc.data();
            
            // Atomic check - prevents race condition
            if (choreData.grabStatus === 'claimed' || choreData.claimedBy) {
              throw new Error('ALREADY_CLAIMED');
            }
            
            // Atomic update - only one user can successfully claim
            transaction.update(choreRef, {
              grabStatus: 'claimed',
              claimedBy: userId,
              claimedAt: new Date(),
            });
          });
          
          // Update local state after successful atomic claim
        set((state) => ({
          chores: dedupeChores((state.chores || []).map((c) =>
              c.id === choreId
                ? {
                    ...c,
                    grabStatus: "claimed",
                    claimedBy: userId,
                    claimedAt: new Date(),
                  }
              : c,
          )),
            loading: false,
          }));
          
          console.log(`✅ Grab task claimed atomically by user: ${userId} - no race condition possible`);
        } catch (error: any) {
          set({ chores: prevChores, loading: false });
          
          // Handle specific error cases with user-friendly messages
          if (error.message === 'ALREADY_CLAIMED' || error.message?.includes('already claimed')) {
            const { Alert } = await import('react-native');
            Alert.alert(
              'Already Claimed', 
              'Someone else claimed this task just before you. Try another grab task!',
              [{ text: 'OK' }]
            );
            console.warn('⚠️ Grab task already claimed (race condition prevented)');
          } else if (error.message === 'CHORE_NOT_FOUND') {
            // Try to ensure chore exists and retry once
            try {
              const firebaseId = await choresOperations.ensureChoreExists(chore);
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map((c) => (c.id === choreId ? { ...c, id: firebaseId } : c)),
                }));
              }
              // Retry claim with correct ID (recursive call would happen naturally on user retry)
              console.log('ℹ️ Chore ensured in Firebase, user can retry claim');
            } catch (ensureError) {
              console.warn("⚠️ Failed to ensure chore exists:", ensureError);
            }
          } else {
            console.warn("⚠️ Failed to claim grab task:", error);
          }
        }
      },

      acceptGrabTask: async (choreId, userId) => {
        const firebaseUser = useAuthStore.getState().getCurrentUser();
        if (!firebaseUser) {
          set({ loading: false });
          throw new Error("Sign in required to accept grab tasks");
        }
        const prevChores = get().chores;
        const chore = get().chores.find((c) => c.id === choreId);

        if (!chore) {
          console.warn("⚠️ Chore not found for accepting:", choreId);
          throw new Error("Chore not found");
        }

        set((state) => ({
          chores: dedupeChores((state.chores || []).map((c) =>
            c.id === choreId
              ? {
                  ...c,
                  grabStatus: "accepted",
                  acceptedAt: new Date(),
                  assignedTo: userId,
                  status: "pending",
                }
              : c,
          )),
          loading: true,
        }));
        try {
          await choresOperations.updateChore(choreId, {
            grabStatus: "accepted",
            acceptedAt: new Date(),
            assignedTo: userId,
            status: "pending",
          });
          set((state) => ({ loading: false }));
        } catch (error) {
          // Check if it's a "not found" error - the chore might not exist in Firebase
          const errorMessage = error instanceof Error ? error.message : "";
          if (errorMessage.includes("does not exist in Firebase")) {
            console.warn("⚠️ Chore document not found in Firebase. Attempting to create it...");

            try {
              // Ensure the chore exists in Firebase first
              const firebaseId = await choresOperations.ensureChoreExists(chore);

              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map((c) => (c.id === choreId ? { ...c, id: firebaseId } : c)),
                  loading: false,
                }));
              }

              // Now try to accept it with the correct Firebase ID
              await choresOperations.updateChore(firebaseId, {
                grabStatus: "accepted",
                acceptedAt: new Date(),
                assignedTo: userId,
                status: "pending",
              });

              // Update local state with the accepted status
              set((state) => ({
                chores: dedupeChores((state.chores || []).map((c) =>
                  c.id === firebaseId
                    ? {
                        ...c,
                        grabStatus: "accepted",
                        acceptedAt: new Date(),
                        assignedTo: userId,
                        status: "pending",
                      }
                    : c,
                )),
                loading: false,
              }));

              console.log("Successfully ensured and accepted chore in Firebase");
            } catch (createError) {
              console.warn("⚠️ Failed to ensure chore exists in Firebase:", createError);
              set({ chores: prevChores, loading: false });
              throw createError;
            }
          } else {
            set({ chores: prevChores, loading: false });
            console.warn("⚠️ Failed to accept grab task:", error);
            throw error;
          }
        }
      },

      rejectGrabTask: async (choreId, userId, reason) => {
        const firebaseUser = useAuthStore.getState().getCurrentUser();
        if (!firebaseUser) {
          set({ loading: false });
          throw new Error("Sign in required to reject grab tasks");
        }
        const prevChores = get().chores;
        const chore = get().chores.find((c) => c.id === choreId);

        if (!chore) {
          console.warn("⚠️ Chore not found for rejecting:", choreId);
          throw new Error("Chore not found");
        }

        set((state) => ({
          chores: dedupeChores((state.chores || []).map((c) =>
            c.id === choreId
              ? {
                  ...c,
                  grabStatus: "rejected",
                  rejectedAt: new Date(),
                  rejectionReason: reason,
                }
              : c,
          )),
          loading: true,
        }));
        try {
          await choresOperations.updateChore(choreId, {
            grabStatus: "rejected",
            rejectedAt: new Date(),
            rejectionReason: reason,
          });
          set((state) => ({ loading: false }));
        } catch (error) {
          // Check if it's a "not found" error - the chore might not exist in Firebase
          const errorMessage = error instanceof Error ? error.message : "";
          if (errorMessage.includes("does not exist in Firebase")) {
            console.warn("⚠️ Chore document not found in Firebase. Attempting to create it...");

            try {
              // Ensure the chore exists in Firebase first
              const firebaseId = await choresOperations.ensureChoreExists(chore);

              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map((c) => (c.id === choreId ? { ...c, id: firebaseId } : c)),
                  loading: false,
                }));
              }

              // Now try to reject it with the correct Firebase ID
              await choresOperations.updateChore(firebaseId, {
                grabStatus: "rejected",
                rejectedAt: new Date(),
                rejectionReason: reason,
              });

              // Update local state with the rejected status
              set((state) => ({
                chores: dedupeChores((state.chores || []).map((c) =>
                  c.id === firebaseId
                    ? {
                        ...c,
                        grabStatus: "rejected",
                        rejectedAt: new Date(),
                        rejectionReason: reason,
                      }
                    : c,
                )),
                loading: false,
              }));

              console.log("Successfully ensured and rejected chore in Firebase");
            } catch (createError) {
              console.warn("⚠️ Failed to ensure chore exists in Firebase:", createError);
              set({ chores: prevChores, loading: false });
              throw createError;
            }
          } else {
            set({ chores: prevChores, loading: false });
            console.warn("⚠️ Failed to reject grab task:", error);
            throw error;
          }
        }
      },

      addGrabNotification: (notification) =>
        set((state) => ({
          grabNotifications: [...state.grabNotifications, notification],
        })),

      removeGrabNotification: (notificationId) =>
        set((state) => ({
          grabNotifications: state.grabNotifications.filter((n) => n.id !== notificationId),
        })),

      addChoreAcceptance: (acceptance) =>
        set((state) => ({
          choreAcceptances: [...state.choreAcceptances, acceptance],
        })),

      getUserPointsByType: (userId, type) => {
        const entry = get().leaderboard.find((l) => l.userId === userId);
        if (!entry) return 0;

        switch (type) {
          case "individual":
            return entry.individualPoints;
          case "group":
            return entry.groupPoints;
          case "grab":
            return entry.grabTaskPoints;
          default:
            return 0;
        }
      },

      getGrabTasks: (groupId) => {
        return get().chores.filter((c) => c.groupId === groupId && c.choreType === "grab");
      },

      getAvailableGrabTasks: (groupId) => {
        return get().chores.filter(
          (c) => c.groupId === groupId && c.choreType === "grab" && c.grabStatus === "available",
        );
      },

      getClaimedGrabTasks: (userId) => {
        return get().chores.filter((c) => c.choreType === "grab" && c.claimedBy === userId);
      },

      // Utility function to sync all chores to Firebase
      syncChoresToFirebase: async () => {
        const chores = get().chores;
        const unsyncedChores = chores.filter(
          (chore) => chore.id && chore.id.length < 20, // Local IDs are typically shorter than Firebase IDs
        );

        if (unsyncedChores.length === 0) {
          console.log("All chores are already synced to Firebase");
          return;
        }

        console.log(`Found ${unsyncedChores.length} unsynced chores. Syncing to Firebase...`);

        for (const chore of unsyncedChores) {
          try {
            const firebaseId = await choresOperations.createChore(chore);

            // Update the chore with the Firebase ID
            set((state) => ({
              chores: dedupeChores((state.chores || []).map((c) => (c.id === chore.id ? { ...c, id: firebaseId } : c))),
            }));

            console.log(`Synced chore "${chore.title}" to Firebase with ID: ${firebaseId}`);
          } catch (error) {
            console.warn(`⚠️ Failed to sync chore "${chore.title}" to Firebase:`, error);
          }
        }

        console.log("Chore sync to Firebase completed");
      },

      // Validate chore assignment against Firebase friends
      validateChoreAssignment: async (assignedTo: string, currentUserId: string): Promise<boolean> => {
        try {
          // If self-assigned, always valid
          if (assignedTo === currentUserId) {
            return true;
          }

          // Validate against Firebase friends
          return await communityFriendsOperations.validateFriendship(currentUserId, assignedTo);
        } catch (error) {
          console.warn("⚠️ Error validating chore assignment:", error);
          return false;
        }
      },

      // Load chores from Firebase
      loadChoresFromFirebase: async (userId: string) => {
        set({ loading: true });
        try {
          // Get user's groups
          const userGroups = await groupsService.records.list(userId);
          const groupIds = userGroups.map((g) => g.id);

          // ✅ FIX: Load chores from multiple sources to ensure all tasks are visible
          const allChores: Chore[] = [];
          
          // 1. Load chores for user's groups
          for (const groupId of groupIds) {
            try {
              // ✅ FIX: Only query non-empty groupIds to avoid permission errors
              if (groupId && groupId.trim().length > 0) {
                const groupChores = await choresOperations.getChoresByGroup(groupId);
                allChores.push(...groupChores);
              }
            } catch (error) {
              // Log error but continue loading other groups
              console.warn(`⚠️ Error loading chores for group ${groupId}:`, error);
            }
          }
          
          // 2. Load chores assigned to the user (even if not in a group)
          const userAssignedChores = await choresOperations.getChoresByUser(userId);
          allChores.push(...userAssignedChores);
          
          // 3. Load chores created by the user (to catch tasks created before joining groups or without groupId)
          const userCreatedChores = await choresOperations.getChoresCreatedByUser(userId);
          allChores.push(...userCreatedChores);

          set({ chores: dedupeChores(allChores), loading: false });
        } catch (error) {
          console.warn("⚠️ Error loading chores from Firebase:", error);
          set({ loading: false });
        }
      },
      subscribeToRealtimeChores: (userId: string) => {
        cleanupRealtimeChores();

        if (!userId) {
          console.warn("⚠️ Cannot subscribe to realtime chores without userId");
          return () => {};
        }

        set({ loading: true });

        const userListenerKey = `chores:user:${userId}`;
        registerAsyncListener(userListenerKey, () =>
          choresOperations.onUserChoresChange(userId, (items) => {
            listenerManager.notifySubscribers(userListenerKey, items);
          })
        );

        const unsubscribeUser = listenerManager.subscribe(
          userListenerKey,
          (items: Chore[]) => {
            updateBucket(userListenerKey, items);
          },
          {
            debounce: true,
            debounceDelay: 350,
            priority: "important",
          }
        );

        const creatorListenerKey = `chores:creator:${userId}`;
        registerAsyncListener(creatorListenerKey, () =>
          choresOperations.onUserCreatedChoresChange(userId, (items) => {
            listenerManager.notifySubscribers(creatorListenerKey, items);
          })
        );

        const unsubscribeCreator = listenerManager.subscribe(
          creatorListenerKey,
          (items: Chore[]) => {
            updateBucket(creatorListenerKey, items);
          },
          {
            debounce: true,
            debounceDelay: 400,
            priority: "important",
          }
        );

        choreUserListenerCleanup = () => {
          unsubscribeUser();
          removeBucket(userListenerKey, { forceDeactivate: true });
          unsubscribeCreator();
          removeBucket(creatorListenerKey, { forceDeactivate: true });
        };
        currentUserListenerKey = userListenerKey;

        // Attach listeners for current groups
        syncGroupListeners(useGroupStore.getState().groups);

        // Watch for future group membership changes
        choreGroupsWatcherCleanup = useGroupStore.subscribe((state, prevState) => {
          if (state.groups !== prevState?.groups) {
            syncGroupListeners(state.groups);
          }
        });

        applyBucketsToState();

        if (choreAuthWatcherCleanup) {
          const authCleanup = choreAuthWatcherCleanup;
          choreAuthWatcherCleanup = null;
          authCleanup();
        }
        choreAuthWatcherCleanup = useAuthStore.subscribe((state, prevState) => {
          const hadUser = Boolean(prevState?.currentUser);
          const hasUser = Boolean(state.currentUser);
          if (hadUser && !hasUser) {
            cleanupRealtimeChores();
          }
        });

        return () => {
          cleanupRealtimeChores();
        };
      },
      stopRealtimeChores: () => {
        cleanupRealtimeChores();
        applyBucketsToState();
      },
    };
    },
    {
      name: "chore-storage",
      storage: {
        getItem: async (name) => {
          const value = await AsyncStorage.getItem(name);
          if (!value) {
            return null;
          }
          try {
            return JSON.parse(value);
          } catch (error) {
            console.warn("⚠️ Detected corrupted chore-storage payload, clearing persisted value.", error);
            await AsyncStorage.removeItem(name);
            return null;
          }
        },
        setItem: async (name, value) => {
          await AsyncStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: async (name) => {
          await AsyncStorage.removeItem(name);
        },
      },
    },
  ),
);
