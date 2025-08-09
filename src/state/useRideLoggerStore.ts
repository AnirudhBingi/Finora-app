import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import dataSyncService from '../services/dataSyncService';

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

interface RideLoggerState {
  favoriteRiders: FavoriteRider[];
  activeRides: ActiveRide[];
  rideHistory: RideHistory[];
  riderSettings: RiderSettings;
  loading: boolean;
  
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
}

const defaultSettings: RiderSettings = {
  defaultRate: 0.50,
  defaultRateType: 'per_mile',
  autoStartTracking: false,
  notificationsEnabled: true,
  roundToNearest: 25 // Round to nearest quarter
};

export const useRideLoggerStore = create<RideLoggerState>()(
  persist(
    (set, get) => ({
      favoriteRiders: [],
      activeRides: [],
      rideHistory: [],
      riderSettings: defaultSettings,
      loading: false,
      
      addFavoriteRider: async (rider) => {
        set((state) => ({ favoriteRiders: [...state.favoriteRiders, rider], loading: true }));
        try {
          // Create rider in Firebase and get the generated ID
          const firebaseId = await dataSyncService.createFavoriteRider(rider);
          
          // Update the rider with the Firebase-generated ID
          set((state) => ({
            favoriteRiders: state.favoriteRiders.map(r => 
              r.id === rider.id ? { ...r, id: firebaseId } : r
            ),
            loading: false
          }));
        } catch (error) {
          set((state) => ({ 
            favoriteRiders: state.favoriteRiders.filter(r => r.id !== rider.id),
            loading: false 
          }));
          console.error('Failed to add favorite rider:', error);
        }
      },
      
      removeFavoriteRider: async (riderId) => {
        const prevRiders = get().favoriteRiders;
        set((state) => ({ 
          favoriteRiders: state.favoriteRiders.filter(r => r.id !== riderId),
          loading: true 
        }));
        try {
          await dataSyncService.deleteFavoriteRider(riderId);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ favoriteRiders: prevRiders, loading: false });
          console.error('Failed to remove favorite rider:', error);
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
          await dataSyncService.updateFavoriteRider(riderId, updates);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ favoriteRiders: prevRiders, loading: false });
          console.error('Failed to update favorite rider:', error);
        }
      },
      
      startRide: async (riderId, rideData) => {
        const tempRide: ActiveRide = {
          id: Date.now().toString(), // Temporary ID for optimistic update
          riderId,
          ...rideData
        };
        
        set((state) => ({
          activeRides: [...state.activeRides, tempRide],
          loading: true
        }));
        
        try {
          // Create ride in Firebase and get the generated ID
          const firebaseId = await dataSyncService.createActiveRide(tempRide);
          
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
          console.error('Failed to start ride:', error);
        }
      },
      
      stopRide: async (rideId, endData) => {
        const state = get();
        const ride = state.activeRides.find(r => r.id === rideId);
        if (!ride) return;
        
        const rider = state.favoriteRiders.find(r => r.id === ride.riderId);
        if (!rider) return;
        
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
          date: new Date()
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
          const firebaseId = await dataSyncService.createRideHistory(tempHistoryEntry);
          
          // Update the history entry with the Firebase-generated ID
          set((state) => ({
            rideHistory: state.rideHistory.map(h => 
              h.id === tempHistoryEntry.id ? { ...h, id: firebaseId } : h
            ),
            loading: false
          }));
          
          // Delete the active ride from Firebase
          await dataSyncService.deleteActiveRide(rideId);
          
          // Update rider stats in Firebase
          await dataSyncService.updateFavoriteRider(ride.riderId, {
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
          console.error('Failed to stop ride:', error);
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
          date: new Date()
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
          const firebaseId = await dataSyncService.createRideHistory(tempHistoryEntry);
          
          // Update the history entry with the Firebase-generated ID
          set((state) => ({
            rideHistory: state.rideHistory.map(h => 
              h.id === tempHistoryEntry.id ? { ...h, id: firebaseId } : h
            ),
            loading: false
          }));
          
          // Update rider stats in Firebase
          await dataSyncService.updateFavoriteRider(riderId, {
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
          console.error('Failed to log fixed rate ride:', error);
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
      }
    }),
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