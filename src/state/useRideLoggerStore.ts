import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { rideshareService } from '../services/facade/rideshareService';
import { listenerManager } from './managers/ListenerManager';
import { useAuthStore } from './useAuthStore';

export interface FavoriteRider {
  id: string;
  name: string;
  rate: number;
  rateType: 'fixed' | 'per_mile';
  isActive: boolean;
  commonDestination: string;
  totalRides: number;
  totalEarnings: number;
  createdAt: Date;
  avatar?: string;
  ownerId?: string;
}

export interface ActiveRide {
  id: string;
  riderId: string;
  startTime: Date;
  startLocation: {
    latitude: number;
    longitude: number;
  };
  rate: number;
  rateType: 'per_mile';
  ownerId?: string;
}

export interface RideHistory {
  id: string;
  riderId: string;
  riderName: string;
  startTime: Date;
  endTime: Date;
  distance: number;
  amount: number;
  rate: number;
  rateType: 'fixed' | 'per_mile';
  startLocation?: {
    latitude: number;
    longitude: number;
  };
  endLocation?: {
    latitude: number;
    longitude: number;
  };
  date: Date;
  notes?: string;
  ownerId?: string;
}

export interface RiderSettings {
  defaultRate: number;
  defaultRateType: 'fixed' | 'per_mile';
  autoStartTracking: boolean;
  notificationsEnabled: boolean;
  roundToNearest: number; // cents
}

export interface RideStats {
  totalRides: number;
  totalEarnings: number;
  totalMiles: number;
  averageRideValue: number;
  topRider: string;
  thisWeekEarnings: number;
  thisMonthEarnings: number;
}

interface RideSyncError {
  message: string;
  context?: string;
  timestamp: number;
}

interface RideLoggerState {
  favoriteRiders: FavoriteRider[];
  activeRides: ActiveRide[];
  rideHistory: RideHistory[];
  riderSettings: RiderSettings;
  loading: boolean;
  syncError: RideSyncError | null;
  
  // Actions
  addFavoriteRider: (rider: FavoriteRider) => void;
  removeFavoriteRider: (riderId: string) => void;
  updateFavoriteRider: (riderId: string, updates: Partial<FavoriteRider>) => void;
  
  startRide: (riderId: string, rideData: Omit<ActiveRide, 'id' | 'riderId'>) => void;
  stopRide: (rideId: string, endData: {
    endLocation: { latitude: number; longitude: number };
    endTime: Date;
    distance: number;
    totalAmount: number;
  }) => void;
  
  updateRiderSettings: (settings: Partial<RiderSettings>) => void;
  getRideStats: (userId: string) => RideStats;
  
  // Quick actions
  logFixedRateRide: (riderId: string) => void;
  getMostUsedRiders: () => FavoriteRider[];
  getRecentRides: (limit?: number) => RideHistory[];
  
  // Real-time sync
  subscribeToRealtimeRides: (userId: string) => () => void;
  stopRealtimeRides: () => void;
  clearSyncError: () => void;
}

const rideRealtimeBuckets = new Map<string, any[]>();
let rideRealtimeUnsubscribers: Array<() => void> = [];

const defaultSettings: RiderSettings = {
  defaultRate: 0.50,
  defaultRateType: 'per_mile',
  autoStartTracking: false,
  notificationsEnabled: true,
  roundToNearest: 25 // Round to nearest quarter
};

export const useRideLoggerStore = create<RideLoggerState>()(
  persist(
    (set, get) => {
      const formatUnknownError = (error: unknown): string => {
        if (error instanceof Error) {
          return error.message;
        }
        if (typeof error === 'string') {
          return error;
        }
        return 'An unexpected ride sync error occurred';
      };

      const applyRideBuckets = () => {
        const currentState = get();
        set({
          favoriteRiders: rideRealtimeBuckets.get('favorites') ?? currentState.favoriteRiders,
          activeRides: rideRealtimeBuckets.get('active') ?? currentState.activeRides,
          rideHistory: rideRealtimeBuckets.get('history') ?? currentState.rideHistory,
          loading: false,
        });
      };

      const reportSyncError = (context: string, error: unknown) => {
        const message = formatUnknownError(error);
        console.error(`[RideLogger] ${context} failed:`, error);
        set({
          loading: false,
          syncError: {
            message,
            context,
            timestamp: Date.now(),
          },
        });
      };

      const updateRideBucket = (bucketKey: string, items: any[]) => {
        rideRealtimeBuckets.set(bucketKey, items);
        applyRideBuckets();
      };

      const removeRideBucket = (bucketKey: string) => {
        if (rideRealtimeBuckets.delete(bucketKey)) {
          applyRideBuckets();
        }
      };

      const cleanupRealtimeRides = () => {
        rideRealtimeUnsubscribers.forEach((unsub) => unsub());
        rideRealtimeUnsubscribers = [];
        rideRealtimeBuckets.clear();
      };

      const subscribeWithManager = (
        listenerKey: string,
        bucketKey: string,
        registerFn: () => (() => void) | void,
        context: string = bucketKey
      ) => {
        let sourceUnsubscribe: (() => void) | void;
        try {
          sourceUnsubscribe = registerFn();
        } catch (error) {
          reportSyncError(`${context}:subscribe`, error);
          return;
        }
        const unsubscribe = listenerManager.subscribe(
          listenerKey,
          (items: any[]) => {
            updateRideBucket(bucketKey, items);
          },
          {
            debounce: true,
            debounceDelay: 250,
            priority: 'important',
          }
        );
        rideRealtimeUnsubscribers.push(() => {
          unsubscribe();
          if (typeof sourceUnsubscribe === 'function') {
            sourceUnsubscribe();
          }
          removeRideBucket(bucketKey);
        });
      };

      return {
      favoriteRiders: [],
      activeRides: [],
      rideHistory: [],
      riderSettings: defaultSettings,
      loading: false,
      syncError: null,
      
      addFavoriteRider: async (rider) => {
        const currentUser = useAuthStore.getState().getCurrentUser();
        if (!currentUser?.id) {
          console.warn('⚠️ Cannot add favorite rider without authenticated user');
          return;
        }
        const riderWithOwner: FavoriteRider = {
          ...rider,
          ownerId: rider.ownerId || currentUser.id,
        };
        set((state) => ({ favoriteRiders: [...state.favoriteRiders, riderWithOwner], loading: true }));
        try {
          // Create rider in Firebase and get the generated ID
          const firebaseId = await rideshareService.favorites.create(riderWithOwner);
          
          // Update the rider with the Firebase-generated ID
          set((state) => ({
            favoriteRiders: state.favoriteRiders.map(r => 
              r.id === rider.id ? { ...r, id: firebaseId, ownerId: riderWithOwner.ownerId } : r
            ),
            loading: false
          }));
        } catch (error) {
          set((state) => ({ 
            favoriteRiders: state.favoriteRiders.filter(r => r.id !== rider.id),
            loading: false 
          }));
          reportSyncError('addFavoriteRider', error);
        }
      },
      
      removeFavoriteRider: async (riderId) => {
        const prevRiders = get().favoriteRiders;
        set((state) => ({ 
          favoriteRiders: state.favoriteRiders.filter(r => r.id !== riderId),
          loading: true 
        }));
        try {
          await rideshareService.favorites.delete(riderId);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ favoriteRiders: prevRiders, loading: false });
          reportSyncError('removeFavoriteRider', error);
        }
      },
      
      updateFavoriteRider: async (riderId, updates) => {
        const prevRiders = get().favoriteRiders;
        set((state) => ({
          favoriteRiders: state.favoriteRiders.map(rider =>
            rider.id === riderId ? { ...rider, ...updates } : rider
          ),
          loading: true
        }));
        try {
          await rideshareService.favorites.update(riderId, updates);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ favoriteRiders: prevRiders, loading: false });
          reportSyncError('updateFavoriteRider', error);
        }
      },
      
      startRide: async (riderId, rideData) => {
        const currentUser = useAuthStore.getState().getCurrentUser();
        if (!currentUser?.id) {
          console.warn('⚠️ Cannot start ride without authenticated user');
          return;
        }
        const tempRide: ActiveRide = {
          id: Date.now().toString(), // Temporary ID for optimistic update
          riderId,
          ownerId: currentUser.id,
          ...rideData
        };
        
        set((state) => ({
          activeRides: [...state.activeRides, tempRide],
          loading: true
        }));
        
        try {
          // Create ride in Firebase and get the generated ID
          const firebaseId = await rideshareService.activeRides.create(tempRide);
          
          // Update the ride with the Firebase-generated ID
          set((state) => ({
            activeRides: state.activeRides.map(r => 
              r.id === tempRide.id ? { ...r, id: firebaseId } : r
            ),
            loading: false
          }));
        } catch (error) {
          set((state) => ({ 
            activeRides: state.activeRides.filter(r => r.id !== tempRide.id),
            loading: false 
          }));
          reportSyncError('startRide', error);
        }
      },
      
      stopRide: async (rideId, endData) => {
        const state = get();
        const ride = state.activeRides.find(r => r.id === rideId);
        if (!ride) return;
        
        const rider = state.favoriteRiders.find(r => r.id === ride.riderId);
        if (!rider) return;
        const currentUser = useAuthStore.getState().getCurrentUser();
        
        // Create ride history entry with temporary ID
        const tempHistoryEntry: RideHistory = {
          id: Date.now().toString(), // Temporary ID for optimistic update
          riderId: ride.riderId,
          riderName: rider.name,
          startTime: ride.startTime,
          endTime: endData.endTime,
          distance: endData.distance,
          amount: endData.totalAmount,
          rate: ride.rate,
          rateType: 'per_mile',
          startLocation: ride.startLocation,
          endLocation: endData.endLocation,
          date: new Date(),
          ownerId: currentUser?.id,
        };
        
        // Update rider stats
        const updatedRider = {
          ...rider,
          totalRides: rider.totalRides + 1,
          totalEarnings: rider.totalEarnings + endData.totalAmount
        };
        
        set((state) => ({
          activeRides: state.activeRides.filter(r => r.id !== rideId),
          rideHistory: [tempHistoryEntry, ...state.rideHistory],
          favoriteRiders: state.favoriteRiders.map(r => 
            r.id === ride.riderId ? updatedRider : r
          ),
          loading: true
        }));
        
        try {
          // Create history entry in Firebase and get the generated ID
          const firebaseId = await rideshareService.history.create(tempHistoryEntry);
          
          // Update the history entry with the Firebase-generated ID
          set((state) => ({
            rideHistory: state.rideHistory.map(h => 
              h.id === tempHistoryEntry.id ? { ...h, id: firebaseId, ownerId: tempHistoryEntry.ownerId } : h
            ),
            loading: false
          }));
          
          // Delete the active ride from Firebase
          await rideshareService.activeRides.delete(rideId);
          
          // Update rider stats in Firebase
          await rideshareService.favorites.update(ride.riderId, {
            totalRides: updatedRider.totalRides,
            totalEarnings: updatedRider.totalEarnings
          });
        } catch (error) {
          // Rollback on error
          set((state) => ({
            activeRides: [...state.activeRides, ride],
            rideHistory: state.rideHistory.filter(h => h.id !== tempHistoryEntry.id),
            favoriteRiders: state.favoriteRiders.map(r => 
              r.id === ride.riderId ? rider : r
            ),
            loading: false
          }));
          reportSyncError('stopRide', error);
        }
      },
      
      updateRiderSettings: (newSettings) => set((state) => ({
        riderSettings: { ...state.riderSettings, ...newSettings }
      })),
      
      getRideStats: (userId) => {
        const state = get();
        const now = new Date();
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        
        const totalRides = state.rideHistory.length;
        const totalEarnings = state.rideHistory.reduce((sum, ride) => sum + ride.amount, 0);
        const totalMiles = state.rideHistory.reduce((sum, ride) => sum + ride.distance, 0);
        const averageRideValue = totalRides > 0 ? totalEarnings / totalRides : 0;
        
        // Find top rider
        const riderEarnings = state.rideHistory.reduce((acc, ride) => {
          acc[ride.riderId] = (acc[ride.riderId] || 0) + ride.amount;
          return acc;
        }, {} as Record<string, number>);
        
        const topRiderId = Object.entries(riderEarnings).sort(([,a], [,b]) => b - a)[0]?.[0];
        const topRider = state.favoriteRiders.find(r => r.id === topRiderId)?.name || '';
        
        const thisWeekEarnings = state.rideHistory
          .filter(ride => ride.date >= oneWeekAgo)
          .reduce((sum, ride) => sum + ride.amount, 0);
          
        const thisMonthEarnings = state.rideHistory
          .filter(ride => ride.date >= oneMonthAgo)
          .reduce((sum, ride) => sum + ride.amount, 0);
        
        return {
          totalRides,
          totalEarnings,
          totalMiles,
          averageRideValue,
          topRider,
          thisWeekEarnings,
          thisMonthEarnings
        };
      },
      
      logFixedRateRide: async (riderId) => {
        const state = get();
        const rider = state.favoriteRiders.find(r => r.id === riderId);
        if (!rider || rider.rateType !== 'fixed') return;
        const currentUser = useAuthStore.getState().getCurrentUser();
        
        const tempHistoryEntry: RideHistory = {
          id: Date.now().toString(), // Temporary ID for optimistic update
          riderId,
          riderName: rider.name,
          startTime: new Date(),
          endTime: new Date(),
          distance: 0,
          amount: rider.rate,
          rate: rider.rate,
          rateType: 'fixed',
          date: new Date(),
          ownerId: currentUser?.id,
        };
        
        const updatedRider = {
          ...rider,
          totalRides: rider.totalRides + 1,
          totalEarnings: rider.totalEarnings + rider.rate
        };
        
        set((state) => ({
          rideHistory: [tempHistoryEntry, ...state.rideHistory],
          favoriteRiders: state.favoriteRiders.map(r => 
            r.id === riderId ? updatedRider : r
          ),
          loading: true
        }));
        
        try {
          // Create history entry in Firebase and get the generated ID
          const firebaseId = await rideshareService.history.create(tempHistoryEntry);
          
          // Update the history entry with the Firebase-generated ID
          set((state) => ({
            rideHistory: state.rideHistory.map(h => 
              h.id === tempHistoryEntry.id ? { ...h, id: firebaseId, ownerId: tempHistoryEntry.ownerId } : h
            ),
            loading: false
          }));
          
          // Update rider stats in Firebase
          await rideshareService.favorites.update(riderId, {
            totalRides: updatedRider.totalRides,
            totalEarnings: updatedRider.totalEarnings
          });
        } catch (error) {
          // Rollback on error
          set((state) => ({
            rideHistory: state.rideHistory.filter(h => h.id !== tempHistoryEntry.id),
            favoriteRiders: state.favoriteRiders.map(r => 
              r.id === riderId ? rider : r
            ),
            loading: false
          }));
          reportSyncError('logFixedRateRide', error);
        }
      },
      
      getMostUsedRiders: () => {
        const state = get();
        return state.favoriteRiders
          .sort((a, b) => b.totalRides - a.totalRides)
          .slice(0, 5);
      },
      
      getRecentRides: (limit = 10) => {
        const state = get();
        return state.rideHistory
          .sort((a, b) => b.date.getTime() - a.date.getTime())
          .slice(0, limit);
      },
      subscribeToRealtimeRides: (userId: string) => {
        cleanupRealtimeRides();

        if (!userId) {
          console.warn('⚠️ Cannot subscribe to realtime rides without userId');
          return () => {};
        }

        set({ loading: true });

        const favoritesKey = `ride:favorites:${userId}`;
        subscribeWithManager(
          favoritesKey,
          'favorites',
          () =>
            rideshareService.favorites.onChange(
              userId,
              (items: any[]) => {
                listenerManager.notifySubscribers(
                  favoritesKey,
                  items.map((rider: any) => ({
                    ...rider,
                    ownerId: rider.ownerId || userId,
                  }))
                );
              },
              (error: unknown) => reportSyncError('favoriteRidersListener', error)
            ),
          'favoriteRidersListener'
        );

        const activeKey = `ride:active:${userId}`;
        subscribeWithManager(
          activeKey,
          'active',
          () =>
            rideshareService.activeRides.onChange(
              userId,
              (items: any[]) => {
                listenerManager.notifySubscribers(
                  activeKey,
                  items.map((ride: any) => ({
                    ...ride,
                    ownerId: ride.ownerId || userId,
                  }))
                );
              },
              (error: unknown) => reportSyncError('activeRidesListener', error)
            ),
          'activeRidesListener'
        );

        const historyKey = `ride:history:${userId}`;
        subscribeWithManager(
          historyKey,
          'history',
          () =>
            rideshareService.history.onChange(
              userId,
              (items: any[]) => {
                listenerManager.notifySubscribers(
                  historyKey,
                  items.map((ride: any) => ({
                    ...ride,
                    ownerId: ride.ownerId || userId,
                  }))
                );
              },
              (error: unknown) => reportSyncError('rideHistoryListener', error)
            ),
          'rideHistoryListener'
        );

        applyRideBuckets();

        return () => {
          cleanupRealtimeRides();
          applyRideBuckets();
        };
      },
      stopRealtimeRides: () => {
        cleanupRealtimeRides();
        applyRideBuckets();
      },
      clearSyncError: () => set({ syncError: null }),
    };
    },
    {
      name: 'ride-logger-storage',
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