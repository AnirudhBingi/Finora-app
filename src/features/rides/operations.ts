/**
 * @fileoverview Rides Feature Operations Module
 *
 * ✅ METRO HEAP FIX: Feature-specific operations module (< 300 lines)
 * Wraps rideDataService helpers with lazy imports to avoid eager loading.
 *
 * @module features/rides/operations
 * @version 1.0.0
 */

import type { RideshareService } from '../../services/facade/rideshareService';

let ridesharePromise: Promise<RideshareService> | null = null;

const loadRideshareService = async (): Promise<RideshareService> => {
  if (!ridesharePromise) {
    ridesharePromise = import('../../services/facade/rideshareService').then((module) => module.rideshareService);
  }
  return ridesharePromise;
};

export const ridesOperations = {
  async createRide(ride: any): Promise<string> {
    const service = await loadRideshareService();
    return service.rides.create(ride);
  },

  async createActiveRide(ride: any): Promise<string> {
    const service = await loadRideshareService();
    return service.activeRides.create(ride);
  },

  async deleteActiveRide(rideId: string): Promise<void> {
    const service = await loadRideshareService();
    return service.activeRides.delete(rideId);
  },

  async createRideHistory(rideHistory: any): Promise<string> {
    const service = await loadRideshareService();
    return service.history.create(rideHistory);
  },

  async createFavoriteRider(rider: any): Promise<string> {
    const service = await loadRideshareService();
    return service.favorites.create(rider);
  },

  async updateFavoriteRider(riderId: string, updates: Partial<any>): Promise<void> {
    const service = await loadRideshareService();
    return service.favorites.update(riderId, updates);
  },

  async deleteFavoriteRider(riderId: string): Promise<void> {
    const service = await loadRideshareService();
    return service.favorites.delete(riderId);
  },

  async updateRide(rideId: string, updates: Partial<any>): Promise<void> {
    const service = await loadRideshareService();
    return service.rides.update(rideId, updates);
  },

  async deleteRide(rideId: string): Promise<void> {
    const service = await loadRideshareService();
    return service.rides.delete(rideId);
  },

  async getRides(userId: string): Promise<any[]> {
    const service = await loadRideshareService();
    return service.rides.listByUser(userId);
  },

  async getRideHistory(userId: string): Promise<any[]> {
    const service = await loadRideshareService();
    return service.history.list(userId);
  },

  async getFavoriteRiders(userId: string): Promise<any[]> {
    const service = await loadRideshareService();
    return service.favorites.list(userId);
  },

  onRideHistoryChange(
    userId: string,
    callback: (rides: any[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    let unsubscribe: (() => void) | null = null;
    loadRideshareService()
      .then((service) => {
        unsubscribe = service.history.onChange(userId, callback, onError);
      })
      .catch((error) => {
        console.error('❌ Failed to init ride history listener:', error);
        onError?.(error);
      });
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  },

  onRidesChange(
    userId: string,
    callback: (rides: any[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    let unsubscribe: (() => void) | null = null;
    loadRideshareService()
      .then((service) => {
        unsubscribe = service.rides.onChange(userId, callback, onError);
      })
      .catch((error) => {
        console.error('❌ Failed to init rides listener:', error);
        onError?.(error);
      });
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  },

  onFavoriteRidersChange(
    userId: string,
    callback: (riders: any[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    let unsubscribe: (() => void) | null = null;
    loadRideshareService()
      .then((service) => {
        unsubscribe = service.favorites.onChange(userId, callback, onError);
      })
      .catch((error) => {
        console.error('❌ Failed to init favorite riders listener:', error);
        onError?.(error);
      });
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  },

  onActiveRidesChange(
    userId: string,
    callback: (rides: any[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    let unsubscribe: (() => void) | null = null;
    loadRideshareService()
      .then((service) => {
        unsubscribe = service.activeRides.onChange(userId, callback, onError);
      })
      .catch((error) => {
        console.error('❌ Failed to init active rides listener:', error);
        onError?.(error);
      });
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  },
};


