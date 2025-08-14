import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Chore, ChoreLeaderboard, RideShare, GrabTaskNotification, ChoreAcceptance } from '../types';
import dataSyncService from '../services/dataSyncService';
import { firebaseAuthService } from '../services/firebase';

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
  getUserPointsByType: (userId: string, type: 'individual' | 'group' | 'grab') => number;
  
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
        const firebaseUser = firebaseAuthService.getCurrentUser?.() || null;
        if (!firebaseUser) {
          set({ loading: false });
          throw new Error("Sign in required to add chores");
        }
        if (!chore.groupId) {
          set({ loading: false });
          throw new Error("Please select a group before adding a chore");
        }
        const ensured = chore.createdBy ? chore : { ...chore, createdBy: firebaseUser.uid };
        const ensuredWithStatus = ensured.status ? ensured : { ...ensured, status: 'pending' } as any;
        set((state) => ({ chores: [...state.chores, ensuredWithStatus], loading: true }));
        try {
          // Create chore in Firebase and get the generated ID
          const firebaseId = await dataSyncService.createChore(ensuredWithStatus);
          
          // Update the chore with the Firebase-generated ID
          set((state) => ({
            chores: state.chores.map(c => 
              c.id === chore.id ? { ...c, id: firebaseId } : c
            ),
            loading: false
          }));
        } catch (error) {
          set((state) => ({ chores: state.chores.filter(c => c.id !== ensuredWithStatus.id), loading: false }));
          console.error('Failed to add chore:', error);
        }
      },
      
      updateChore: async (choreId, updates) => {
        const firebaseUser = firebaseAuthService.getCurrentUser?.() || null;
        if (!firebaseUser) { set({ loading: false }); throw new Error("Sign in required to update chores"); }
        const prevChores = get().chores;
        set((state) => ({
          chores: state.chores.map(c => c.id === choreId ? { ...c, ...updates } : c),
          loading: true
        }));
        try {
          await dataSyncService.updateChore(choreId, updates);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ chores: prevChores, loading: false });
          console.error('Failed to update chore:', error);
        }
      },
      
      deleteChore: async (choreId) => {
        const firebaseUser = firebaseAuthService.getCurrentUser?.() || null;
        if (!firebaseUser) { set({ loading: false }); throw new Error("Sign in required to delete chores"); }
        const prevChores = get().chores;
        set((state) => ({ chores: state.chores.filter(c => c.id !== choreId), loading: true }));
        try {
          await dataSyncService.deleteChore(choreId);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ chores: prevChores, loading: false });
          console.error('Failed to delete chore:', error);
        }
      },
      
      completeChore: async (choreId, completedBy) => {
        const firebaseUser = firebaseAuthService.getCurrentUser?.() || null;
        if (!firebaseUser) { set({ loading: false }); throw new Error("Sign in required to complete chores"); }
        const prevChores = get().chores;
        const chore = get().chores.find(c => c.id === choreId);
        
        if (!chore) {
          console.error('Chore not found for completion:', choreId);
          return;
        }
        
        // Optimistic update
        set((state) => ({
          chores: state.chores.map(c => 
            c.id === choreId 
              ? { 
                  ...c, 
                  status: 'completed' as const,
                  completedAt: new Date(),
                  completedBy 
                }
              : c
          ),
          loading: true
        }));
        
        try {
          // Sync to Firebase
          await dataSyncService.updateChore(choreId, {
            status: 'completed',
            completedAt: new Date(),
            completedBy
          });
          
          set((state) => ({ loading: false }));
          
          // Update leaderboard
          get().updateLeaderboard();
          
          console.log(`Successfully completed chore "${chore.title}" and awarded ${chore.points} points to ${completedBy}`);
        } catch (error) {
          // Rollback on error
          set({ chores: prevChores, loading: false });
          
          // Check if it's a "not found" error - the chore might not exist in Firebase
          const errorMessage = error instanceof Error ? error.message : '';
          if (errorMessage.includes('does not exist in Firebase')) {
            console.error('Chore document not found in Firebase. Attempting to create it...');
            
            try {
              // Ensure the chore exists in Firebase first
              const firebaseId = await dataSyncService.ensureChoreExists(chore);
              
              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map(c => 
                    c.id === choreId ? { ...c, id: firebaseId } : c
                  )
                }));
              }
              
              // Now try to complete it with the correct Firebase ID
              await dataSyncService.updateChore(firebaseId, {
                status: 'completed',
                completedAt: new Date(),
                completedBy
              });
              
              // Update local state with the completed status
              set((state) => ({
                chores: state.chores.map(c => 
                  c.id === firebaseId 
                    ? { 
                        ...c, 
                        status: 'completed' as const,
                        completedAt: new Date(),
                        completedBy 
                      }
                    : c
                ),
                loading: false
              }));
              
              // Update leaderboard
              get().updateLeaderboard();
              
              console.log(`Successfully ensured and completed chore "${chore.title}" in Firebase`);
            } catch (createError) {
              console.error('Failed to ensure chore exists in Firebase:', createError);
              set({ chores: prevChores, loading: false });
            }
          } else {
            console.error('Failed to complete chore:', error);
          }
        }
      },
      
      addRide: (ride) => set((state) => ({
        rides: [...state.rides, ride]
      })),
      
      updateRide: (rideId, updates) => set((state) => ({
        rides: state.rides.map(r => 
          r.id === rideId ? { ...r, ...updates } : r
        )
      })),
      
      deleteRide: (rideId) => set((state) => ({
        rides: state.rides.filter(r => r.id !== rideId)
      })),
      
      updateLeaderboard: () => {
        const chores = get().chores;
        const completedChores = chores.filter(c => c.status === 'completed');
        
        // Group by user and calculate points by type
        const userStats: { [userId: string]: { 
          totalPoints: number; 
          completed: number;
          individualPoints: number;
          groupPoints: number;
          grabTaskPoints: number;
          individualChores: number;
          groupChores: number;
          grabTasks: number;
        } } = {};
        
        completedChores.forEach(chore => {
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
                grabTasks: 0
              };
            }
            
            const stats = userStats[chore.completedBy];
            stats.totalPoints += chore.points;
            stats.completed += 1;
            
            // Separate tracking by chore type
            if (chore.choreType === 'individual') {
              stats.individualPoints += chore.points;
              stats.individualChores += 1;
            } else if (chore.choreType === 'group') {
              stats.groupPoints += chore.points;
              stats.groupChores += 1;
            } else if (chore.choreType === 'grab') {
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
        const entry = get().leaderboard.find(l => l.userId === userId);
        return entry ? entry.rank : 0;
      },
      
      getUserPoints: (userId) => {
        const entry = get().leaderboard.find(l => l.userId === userId);
        return entry ? entry.totalPoints : 0;
      },
      
      getGroupChores: (groupId) => {
        return get().chores.filter(c => c.groupId === groupId);
      },
      
      getUserChores: (userId) => {
        return get().chores.filter(c => c.assignedTo === userId);
      },
      
      getOverdueChores: () => {
        const now = new Date();
        return get().chores.filter(c => 
          c.dueDate && 
          new Date(c.dueDate) < now && 
          c.status !== 'completed'
        );
      },

      // Grab task actions
      createGrabTask: async (chore, groupMembers) => {
         const firebaseUser = firebaseAuthService.getCurrentUser?.() || null;
         if (!firebaseUser) { set({ loading: false }); throw new Error("Sign in required to create grab tasks"); }
        const grabChore: Chore = {
          ...chore,
          choreType: 'grab',
          grabStatus: 'available',
          groupMembersNotified: groupMembers,
        };
        
        set((state) => ({ chores: [...state.chores, grabChore], loading: true }));
        try {
          await dataSyncService.createChore(grabChore);
          set((state) => ({ loading: false }));
        } catch (error) {
          set((state) => ({ chores: state.chores.filter(c => c.id !== grabChore.id), loading: false }));
          console.error('Failed to create grab task:', error);
        }
      },

      claimGrabTask: async (choreId, userId) => {
         const firebaseUser = firebaseAuthService.getCurrentUser?.() || null;
         if (!firebaseUser) { set({ loading: false }); throw new Error("Sign in required to claim grab tasks"); }
        const prevChores = get().chores;
        const chore = get().chores.find(c => c.id === choreId);
        
        if (!chore) {
          console.error('Chore not found for claiming:', choreId);
          return;
        }
        
        set((state) => ({
          chores: state.chores.map(c => 
            c.id === choreId 
              ? { 
                  ...c, 
                  grabStatus: 'claimed',
                  claimedBy: userId,
                  claimedAt: new Date()
                }
              : c
          ),
          loading: true
        }));
        try {
          await dataSyncService.updateChore(choreId, {
            grabStatus: 'claimed',
            claimedBy: userId,
            claimedAt: new Date()
          });
          set((state) => ({ loading: false }));
        } catch (error) {
          // Check if it's a "not found" error - the chore might not exist in Firebase
          const errorMessage = error instanceof Error ? error.message : '';
          if (errorMessage.includes('does not exist in Firebase')) {
            console.error('Chore document not found in Firebase. Attempting to create it...');
            
            try {
              // Ensure the chore exists in Firebase first
              const firebaseId = await dataSyncService.ensureChoreExists(chore);
              
              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map(c => 
                    c.id === choreId ? { ...c, id: firebaseId } : c
                  ),
                  loading: false
                }));
              }
              
              // Now try to claim it with the correct Firebase ID
              await dataSyncService.updateChore(firebaseId, {
                grabStatus: 'claimed',
                claimedBy: userId,
                claimedAt: new Date()
              });
              
              // Update local state with the claimed status
              set((state) => ({
                chores: state.chores.map(c => 
                  c.id === firebaseId 
                    ? { 
                        ...c, 
                        grabStatus: 'claimed',
                        claimedBy: userId,
                        claimedAt: new Date()
                      }
                    : c
                ),
                loading: false
              }));
              
              console.log('Successfully ensured and claimed chore in Firebase');
            } catch (createError) {
              console.error('Failed to ensure chore exists in Firebase:', createError);
              set({ chores: prevChores, loading: false });
            }
          } else {
            set({ chores: prevChores, loading: false });
            console.error('Failed to claim grab task:', error);
          }
        }
      },

      acceptGrabTask: async (choreId, userId) => {
         const firebaseUser = firebaseAuthService.getCurrentUser?.() || null;
         if (!firebaseUser) { set({ loading: false }); throw new Error("Sign in required to accept grab tasks"); }
        const prevChores = get().chores;
        const chore = get().chores.find(c => c.id === choreId);
        
        if (!chore) {
          console.error('Chore not found for accepting:', choreId);
          throw new Error('Chore not found');
        }
        
        set((state) => ({
          chores: state.chores.map(c => 
            c.id === choreId 
              ? { 
                  ...c, 
                  grabStatus: 'accepted',
                  acceptedAt: new Date(),
                  assignedTo: userId,
                  status: 'pending'
                }
              : c
          ),
          loading: true
        }));
        try {
          await dataSyncService.updateChore(choreId, {
            grabStatus: 'accepted',
            acceptedAt: new Date(),
            assignedTo: userId,
            status: 'pending'
          });
          set((state) => ({ loading: false }));
        } catch (error) {
          // Check if it's a "not found" error - the chore might not exist in Firebase
          const errorMessage = error instanceof Error ? error.message : '';
          if (errorMessage.includes('does not exist in Firebase')) {
            console.error('Chore document not found in Firebase. Attempting to create it...');
            
            try {
              // Ensure the chore exists in Firebase first
              const firebaseId = await dataSyncService.ensureChoreExists(chore);
              
              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map(c => 
                    c.id === choreId ? { ...c, id: firebaseId } : c
                  ),
                  loading: false
                }));
              }
              
              // Now try to accept it with the correct Firebase ID
              await dataSyncService.updateChore(firebaseId, {
                grabStatus: 'accepted',
                acceptedAt: new Date(),
                assignedTo: userId,
                status: 'pending'
              });
              
              // Update local state with the accepted status
              set((state) => ({
                chores: state.chores.map(c => 
                  c.id === firebaseId 
                    ? { 
                        ...c, 
                        grabStatus: 'accepted',
                        acceptedAt: new Date(),
                        assignedTo: userId,
                        status: 'pending'
                      }
                    : c
                ),
                loading: false
              }));
              
              console.log('Successfully ensured and accepted chore in Firebase');
            } catch (createError) {
              console.error('Failed to ensure chore exists in Firebase:', createError);
              set({ chores: prevChores, loading: false });
              throw createError;
            }
          } else {
            set({ chores: prevChores, loading: false });
            console.error('Failed to accept grab task:', error);
            throw error;
          }
        }
      },

      rejectGrabTask: async (choreId, userId, reason) => {
         const firebaseUser = firebaseAuthService.getCurrentUser?.() || null;
         if (!firebaseUser) { set({ loading: false }); throw new Error("Sign in required to reject grab tasks"); }
        const prevChores = get().chores;
        const chore = get().chores.find(c => c.id === choreId);
        
        if (!chore) {
          console.error('Chore not found for rejecting:', choreId);
          throw new Error('Chore not found');
        }
        
        set((state) => ({
          chores: state.chores.map(c => 
            c.id === choreId 
              ? { 
                  ...c, 
                  grabStatus: 'rejected',
                  rejectedAt: new Date(),
                  rejectionReason: reason
                }
              : c
          ),
          loading: true
        }));
        try {
          await dataSyncService.updateChore(choreId, {
            grabStatus: 'rejected',
            rejectedAt: new Date(),
            rejectionReason: reason
          });
          set((state) => ({ loading: false }));
        } catch (error) {
          // Check if it's a "not found" error - the chore might not exist in Firebase
          const errorMessage = error instanceof Error ? error.message : '';
          if (errorMessage.includes('does not exist in Firebase')) {
            console.error('Chore document not found in Firebase. Attempting to create it...');
            
            try {
              // Ensure the chore exists in Firebase first
              const firebaseId = await dataSyncService.ensureChoreExists(chore);
              
              // Update the chore with the Firebase ID if it changed
              if (firebaseId !== choreId) {
                set((state) => ({
                  chores: state.chores.map(c => 
                    c.id === choreId ? { ...c, id: firebaseId } : c
                  ),
                  loading: false
                }));
              }
              
              // Now try to reject it with the correct Firebase ID
              await dataSyncService.updateChore(firebaseId, {
                grabStatus: 'rejected',
                rejectedAt: new Date(),
                rejectionReason: reason
              });
              
              // Update local state with the rejected status
              set((state) => ({
                chores: state.chores.map(c => 
                  c.id === firebaseId 
                    ? { 
                        ...c, 
                        grabStatus: 'rejected',
                        rejectedAt: new Date(),
                        rejectionReason: reason
                      }
                    : c
                ),
                loading: false
              }));
              
              console.log('Successfully ensured and rejected chore in Firebase');
            } catch (createError) {
              console.error('Failed to ensure chore exists in Firebase:', createError);
              set({ chores: prevChores, loading: false });
              throw createError;
            }
          } else {
            set({ chores: prevChores, loading: false });
            console.error('Failed to reject grab task:', error);
            throw error;
          }
        }
      },

      addGrabNotification: (notification) => set((state) => ({
        grabNotifications: [...state.grabNotifications, notification]
      })),

      removeGrabNotification: (notificationId) => set((state) => ({
        grabNotifications: state.grabNotifications.filter(n => n.id !== notificationId)
      })),

      addChoreAcceptance: (acceptance) => set((state) => ({
        choreAcceptances: [...state.choreAcceptances, acceptance]
      })),

      getUserPointsByType: (userId, type) => {
        const entry = get().leaderboard.find(l => l.userId === userId);
        if (!entry) return 0;
        
        switch (type) {
          case 'individual': return entry.individualPoints;
          case 'group': return entry.groupPoints;
          case 'grab': return entry.grabTaskPoints;
          default: return 0;
        }
      },

      getGrabTasks: (groupId) => {
        return get().chores.filter(c => 
          c.groupId === groupId && c.choreType === 'grab'
        );
      },

      getAvailableGrabTasks: (groupId) => {
        return get().chores.filter(c => 
          c.groupId === groupId && 
          c.choreType === 'grab' && 
          c.grabStatus === 'available'
        );
      },

      getClaimedGrabTasks: (userId) => {
        return get().chores.filter(c => 
          c.choreType === 'grab' && 
          c.claimedBy === userId
        );
      },

      // Utility function to sync all chores to Firebase
      syncChoresToFirebase: async () => {
        const chores = get().chores;
        const unsyncedChores = chores.filter(chore => 
          chore.id && chore.id.length < 20 // Local IDs are typically shorter than Firebase IDs
        );
        
        if (unsyncedChores.length === 0) {
          console.log('All chores are already synced to Firebase');
          return;
        }
        
        console.log(`Found ${unsyncedChores.length} unsynced chores. Syncing to Firebase...`);
        
        for (const chore of unsyncedChores) {
          try {
const firebaseId = await dataSyncService.createChore(chore);
            
            // Update the chore with the Firebase ID
            set((state) => ({
              chores: state.chores.map(c => 
c.id === chore.id ? { ...c, id: firebaseId } : c
              )
            }));
            
            console.log(`Synced chore "${chore.title}" to Firebase with ID: ${firebaseId}`);
          } catch (error) {
            console.error(`Failed to sync chore "${chore.title}" to Firebase:`, error);
          }
        }
        
        console.log('Chore sync to Firebase completed');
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
          console.error('Error validating chore assignment:', error);
          return false;
        }
      },

      // Load chores from Firebase
      loadChoresFromFirebase: async (userId: string) => {
        set({ loading: true });
        try {
          // Get user's groups
          const userGroups = await dataSyncService.getGroups(userId);
          const groupIds = userGroups.map(g => g.id);
          
          // Load chores for user's groups
          const allChores: Chore[] = [];
          for (const groupId of groupIds) {
            const groupChores = await dataSyncService.getChores(groupId);
            allChores.push(...groupChores);
          }
          
          set({ chores: allChores, loading: false });
        } catch (error) {
          console.error('Error loading chores from Firebase:', error);
          set({ loading: false });
        }
      },
    }),
    {
      name: 'chore-storage',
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
    }
  )
);