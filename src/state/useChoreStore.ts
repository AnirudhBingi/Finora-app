import { create } from "zustand";
import { persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Chore, ChoreLeaderboard, RideShare, GrabTaskNotification, ChoreAcceptance } from "../types";
import dataSyncService from "../services/dataSyncService";
import { useAuthStore } from "./useAuthStore";
import { useUserStore } from "./useUserStore";
import { getNextAssignee, shouldRotateChore } from "../utils/choreRotation";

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
}

export const useChoreStore = create<ChoreState>()(
  persist(
    (set, get) => ({
      chores: [],
      leaderboard: [],
      rides: [],
      grabNotifications: [],
      choreAcceptances: [],
      loading: false,

      addChore: async (chore) => {
        try {
          const firebaseUser = useAuthStore.getState().getCurrentUser();
          if (!firebaseUser) {
            set({ loading: false });
            throw new Error("Sign in required to add chores");
          }
          if (!chore.groupId) {
            set({ loading: false });
            throw new Error("Please select a group before adding a chore");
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
          const ensuredWithStatus = ensured.status ? ensured : ({ ...ensured, status: "pending" } as any);
          set((state) => ({ chores: [...state.chores, ensuredWithStatus], loading: true }));
          
          // Create chore in Firebase and get the generated ID
          const firebaseId = await dataSyncService.createChore(ensuredWithStatus);

          // Update the chore with the Firebase-generated ID
          set((state) => ({
            chores: state.chores.map((c) => (c.id === chore.id ? { ...c, id: firebaseId } : c)),
            loading: false,
          }));
        } catch (error) {
          set((state) => ({ 
            chores: state.chores.filter((c) => c.id !== chore.id), 
            loading: false 
          }));
          // Error handling - don't log sensitive information
          throw error;
        }
      },

      updateChore: async (choreId, updates) => {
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
          
          const prevChores = get().chores;
          set((state) => ({
            chores: state.chores.map((c) => (c.id === choreId ? { ...c, ...updates } : c)),
            loading: true,
          }));
          
          await dataSyncService.updateChore(choreId, updates);
          set({ loading: false });
        } catch (error) {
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
        set((state) => ({ chores: state.chores.filter((c) => c.id !== choreId), loading: true }));
        try {
          await dataSyncService.deleteChore(choreId);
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
          chores: state.chores.map((c) =>
            c.id === choreId
              ? {
                  ...c,
                  status: "completed" as const,
                  completedAt: new Date(),
                  completedBy,
                }
              : c,
          ),
          loading: true,
        }));

        try {
          // Sync to Firebase
          await dataSyncService.updateChore(choreId, {
            status: "completed",
            completedAt: new Date(),
            completedBy,
          });

          set((state) => ({ loading: false }));

          // Handle recurring tasks
          if (chore.isRecurring && chore.recurringPattern) {
            const { groups } = useExpenseStore.getState();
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

          // Update leaderboard
          get().updateLeaderboard();

          // ✅ NEW: Check if group has reward pool enabled and create reward expense
          if (chore.groupId && chore.points > 0) {
            try {
              const { useExpenseStore } = await import('./useExpenseStore');
              const { groups } = useExpenseStore.getState();
              const group = groups.find(g => g.id === chore.groupId);
              
              if (group?.settings?.rewardPoolEnabled) {
                const pointsToMoneyRate = group.settings.pointsToMoneyRate || 0.1; // Default: 10 points = $1
                const rewardAmount = chore.points * pointsToMoneyRate;
                const currentPool = group.settings.currentRewardPool || 0;
                
                // Check if reward pool has sufficient funds
                if (currentPool >= rewardAmount) {
                  const { addExpense } = useExpenseStore.getState();
                  
                  // Create reward expense
                  const rewardExpense: any = {
                    id: `reward_${Date.now()}`,
                    createdBy: group.createdBy,
                    title: `🏆 Chore Reward - ${chore.title}`,
                    description: `Reward for completing "${chore.title}" (${chore.points} points × $${pointsToMoneyRate}/point)`,
                    amount: rewardAmount,
                    currency: group.currency || 'USD',
                    category: 'other',
                    paidBy: group.id, // Group pays
                    splitBetween: [completedBy], // User receives
                    groupId: chore.groupId,
                    date: new Date(),
                    createdAt: new Date(),
                    isDraft: false,
                    isChoreReward: true,
                    choreId: choreId,
                    chorePoints: chore.points,
                  };
                  
                  await addExpense(rewardExpense);
                  
                  // ✅ NEW: Create personal income entry for the chore reward
                  try {
                    const { addPersonalExpense } = useExpenseStore.getState();
                    
                    const incomeEntry = {
                      id: `${Date.now()}_chore_income`,
                      title: `🏆 Chore Reward - ${chore.title}`,
                      amount: rewardAmount,
                      currency: group.currency || 'USD',
                      category: 'bonus' as const, // Income category for rewards
                      type: 'income' as const,
                      date: new Date(),
                      description: `Earned ${chore.points} points from completing "${chore.title}"`,
                      isHomeCountry: false, // Assume local currency for chore rewards
                      userId: completedBy,
                      createdAt: new Date(),
                    };
                    
                    await addPersonalExpense(incomeEntry);
                    console.log(`✅ Chore reward income created: $${rewardAmount.toFixed(2)} added to Personal Finance`);
                  } catch (incomeError) {
                    console.warn('⚠️ Failed to create chore income (non-blocking):', incomeError);
                    // Non-blocking - reward expense was still created
                  }
                  
                  // Deduct from reward pool
                  await dataSyncService.updateGroup(group.id, {
                    'settings.currentRewardPool': currentPool - rewardAmount
                  });
                  
                  console.log(`✅ Chore reward created: $${rewardAmount.toFixed(2)} for ${chore.points} points`);
                  
                  // Notify user about reward
                  try {
                    const { NotificationService } = await import('../services/notificationService');
                    await NotificationService.scheduleNotification(
                      completedBy,
                      '🏆 Chore Reward Earned!',
                      `You earned $${rewardAmount.toFixed(2)} for completing "${chore.title}". Added to Personal Finance!`,
                      { choreId, rewardAmount }
                    );
                  } catch (notifError) {
                    console.warn('⚠️ Failed to send reward notification:', notifError);
                  }
                } else {
                  console.warn(`⚠️ Insufficient reward pool: need $${rewardAmount.toFixed(2)}, have $${currentPool.toFixed(2)}`);
                }
              }
            } catch (rewardError) {
              // Non-blocking: reward failure shouldn't break chore completion
              console.warn('⚠️ Failed to create chore reward (non-blocking):', rewardError);
            }
          }

          // ✅ FIXED: Trigger real-time trust score update using correct service
          try {
            const { EnhancedTrustMetricsService } = await import('../services/EnhancedTrustMetricsService');
            
            // Recalculate trust metrics for the user who completed the chore
            await EnhancedTrustMetricsService.recalculateUserScore(completedBy);
            
            console.log(`✅ Trust metrics updated in real-time for user: ${completedBy}`);
          } catch (trustError) {
            // Non-blocking: trust update failure shouldn't break chore completion
            console.warn('⚠️ Failed to update trust metrics (non-blocking):', trustError);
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
              const firebaseId = await dataSyncService.ensureChoreExists(chore);

              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map((c) => (c.id === choreId ? { ...c, id: firebaseId } : c)),
                }));
              }

              // Now try to complete it with the correct Firebase ID
              await dataSyncService.updateChore(firebaseId, {
                status: "completed",
                completedAt: new Date(),
                completedBy,
              });

              // Update local state with the completed status
              set((state) => ({
                chores: state.chores.map((c) =>
                  c.id === firebaseId
                    ? {
                        ...c,
                        status: "completed" as const,
                        completedAt: new Date(),
                        completedBy,
                      }
                    : c,
                ),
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
        const completedChores = chores.filter((c) => c.status === "completed");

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
            stats.totalPoints += chore.points;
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
        const grabChore: Chore = {
          ...chore,
          choreType: "grab",
          grabStatus: "available",
          groupMembersNotified: groupMembers,
        };

        set((state) => ({ chores: [...state.chores, grabChore], loading: true }));
        try {
          await dataSyncService.createChore(grabChore);
          set((state) => ({ loading: false }));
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
          const { runTransaction, doc } = await import('firebase/firestore');
          const { firestore } = await import('../lib/firebase');
          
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
            chores: state.chores.map((c) =>
              c.id === choreId
                ? {
                    ...c,
                    grabStatus: "claimed",
                    claimedBy: userId,
                    claimedAt: new Date(),
                  }
                : c,
            ),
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
              const firebaseId = await dataSyncService.ensureChoreExists(chore);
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
          chores: state.chores.map((c) =>
            c.id === choreId
              ? {
                  ...c,
                  grabStatus: "accepted",
                  acceptedAt: new Date(),
                  assignedTo: userId,
                  status: "pending",
                }
              : c,
          ),
          loading: true,
        }));
        try {
          await dataSyncService.updateChore(choreId, {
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
              const firebaseId = await dataSyncService.ensureChoreExists(chore);

              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map((c) => (c.id === choreId ? { ...c, id: firebaseId } : c)),
                  loading: false,
                }));
              }

              // Now try to accept it with the correct Firebase ID
              await dataSyncService.updateChore(firebaseId, {
                grabStatus: "accepted",
                acceptedAt: new Date(),
                assignedTo: userId,
                status: "pending",
              });

              // Update local state with the accepted status
              set((state) => ({
                chores: state.chores.map((c) =>
                  c.id === firebaseId
                    ? {
                        ...c,
                        grabStatus: "accepted",
                        acceptedAt: new Date(),
                        assignedTo: userId,
                        status: "pending",
                      }
                    : c,
                ),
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
          chores: state.chores.map((c) =>
            c.id === choreId
              ? {
                  ...c,
                  grabStatus: "rejected",
                  rejectedAt: new Date(),
                  rejectionReason: reason,
                }
              : c,
          ),
          loading: true,
        }));
        try {
          await dataSyncService.updateChore(choreId, {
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
              const firebaseId = await dataSyncService.ensureChoreExists(chore);

              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map((c) => (c.id === choreId ? { ...c, id: firebaseId } : c)),
                  loading: false,
                }));
              }

              // Now try to reject it with the correct Firebase ID
              await dataSyncService.updateChore(firebaseId, {
                grabStatus: "rejected",
                rejectedAt: new Date(),
                rejectionReason: reason,
              });

              // Update local state with the rejected status
              set((state) => ({
                chores: state.chores.map((c) =>
                  c.id === firebaseId
                    ? {
                        ...c,
                        grabStatus: "rejected",
                        rejectedAt: new Date(),
                        rejectionReason: reason,
                      }
                    : c,
                ),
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
            const firebaseId = await dataSyncService.createChore(chore);

            // Update the chore with the Firebase ID
            set((state) => ({
              chores: state.chores.map((c) => (c.id === chore.id ? { ...c, id: firebaseId } : c)),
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
          return await dataSyncService.validateFriendship(currentUserId, assignedTo);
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
          const userGroups = await dataSyncService.getGroups(userId);
          const groupIds = userGroups.map((g) => g.id);

          // Load chores for user's groups
          const allChores: Chore[] = [];
          for (const groupId of groupIds) {
            const groupChores = await dataSyncService.getChores(groupId);
            allChores.push(...groupChores);
          }

          set({ chores: allChores, loading: false });
        } catch (error) {
          console.warn("⚠️ Error loading chores from Firebase:", error);
          set({ loading: false });
        }
      },
    }),
    {
      name: "chore-storage",
      storage: {
        getItem: async (name) => {
          const value = await AsyncStorage.getItem(name);
          return value ? JSON.parse(value) : null;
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
