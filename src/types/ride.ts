/**
 * Ride-related type definitions
 * 
 * @module types/ride
 */

export interface RideShare {
  id: string;
  driverId: string;
  passengers: string[]; // Array of User IDs
  rideDescription: string;
  distance?: number;
  totalCost: number;
  costType: 'fixed' | 'per_mile';
  perMileRate?: number;
  date: Date;
  createdAt: Date;
  isSettled: boolean;
  costPerPerson: number;
}

export interface FavoriteRider {
  userId: string;
  rideCount: number;
  totalAmount: number;
  lastRideDate: Date;
  commonDestinations: string[];
}

