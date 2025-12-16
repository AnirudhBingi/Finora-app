/**
 * GPS Tracking Service
 * 
 * Handles location tracking, distance calculation, and duration tracking for rideshare.
 * Provides continuous location updates during active rides.
 */

import * as Location from 'expo-location';
import { Platform } from 'react-native';

export interface LocationPoint {
  latitude: number;
  longitude: number;
  timestamp: Date;
  accuracy?: number;
}

export interface TrackingConfig {
  enableHighAccuracy: boolean;
  distanceFilter: number; // meters
  timeInterval: number; // milliseconds
}

export interface RideTrackingData {
  startLocation: LocationPoint;
  endLocation?: LocationPoint;
  waypoints: LocationPoint[];
  totalDistance: number; // meters
  duration: number; // seconds
  averageSpeed?: number; // km/h
  maxSpeed?: number; // km/h
}

const DEFAULT_CONFIG: TrackingConfig = {
  enableHighAccuracy: true,
  distanceFilter: 10, // 10 meters
  timeInterval: 5000, // 5 seconds
};

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in meters
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Convert meters to miles
 */
export function metersToMiles(meters: number): number {
  return meters * 0.000621371;
}

/**
 * Convert meters to kilometers
 */
export function metersToKilometers(meters: number): number {
  return meters / 1000;
}

/**
 * Calculate total distance from waypoints
 */
export function calculateTotalDistance(waypoints: LocationPoint[]): number {
  if (waypoints.length < 2) return 0;

  let totalDistance = 0;
  for (let i = 1; i < waypoints.length; i++) {
    const prev = waypoints[i - 1];
    const curr = waypoints[i];
    totalDistance += calculateDistance(
      prev.latitude,
      prev.longitude,
      curr.latitude,
      curr.longitude
    );
  }

  return totalDistance;
}

/**
 * Calculate average speed from distance and duration
 */
export function calculateAverageSpeed(distanceMeters: number, durationSeconds: number): number {
  if (durationSeconds === 0) return 0;
  const distanceKm = metersToKilometers(distanceMeters);
  const durationHours = durationSeconds / 3600;
  return distanceKm / durationHours;
}

/**
 * Calculate max speed from waypoints
 */
export function calculateMaxSpeed(waypoints: LocationPoint[]): number {
  if (waypoints.length < 2) return 0;

  let maxSpeed = 0;
  for (let i = 1; i < waypoints.length; i++) {
    const prev = waypoints[i - 1];
    const curr = waypoints[i];
    const distance = calculateDistance(
      prev.latitude,
      prev.longitude,
      curr.latitude,
      curr.longitude
    );
    const timeDiff = (curr.timestamp.getTime() - prev.timestamp.getTime()) / 1000; // seconds
    if (timeDiff > 0) {
      const speed = calculateAverageSpeed(distance, timeDiff);
      maxSpeed = Math.max(maxSpeed, speed);
    }
  }

  return maxSpeed;
}

class GPSTrackingService {
  private locationSubscription: Location.LocationSubscription | null = null;
  private waypoints: LocationPoint[] = [];
  private startTime: Date | null = null;
  private config: TrackingConfig = DEFAULT_CONFIG;
  private isTracking = false;

  /**
   * Request location permissions
   */
  async requestPermissions(): Promise<boolean> {
    try {
      const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Location.requestForegroundPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Location permission not granted');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  /**
   * Check if location permissions are granted
   */
  async hasPermissions(): Promise<boolean> {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error checking location permissions:', error);
      return false;
    }
  }

  /**
   * Get current location
   */
  async getCurrentLocation(): Promise<LocationPoint | null> {
    try {
      const hasPermission = await this.hasPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) return null;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: this.config.enableHighAccuracy
          ? Location.Accuracy.High
          : Location.Accuracy.Balanced,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        timestamp: new Date(),
        accuracy: location.coords.accuracy || undefined,
      };
    } catch (error) {
      console.error('Error getting current location:', error);
      return null;
    }
  }

  /**
   * Start tracking location
   */
  async startTracking(
    onLocationUpdate?: (location: LocationPoint) => void
  ): Promise<boolean> {
    if (this.isTracking) {
      console.warn('Tracking already in progress');
      return false;
    }

    try {
      const hasPermission = await this.hasPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) {
          throw new Error('Location permission not granted');
        }
      }

      // Get initial location
      const startLocation = await this.getCurrentLocation();
      if (!startLocation) {
        throw new Error('Could not get initial location');
      }

      this.waypoints = [startLocation];
      this.startTime = new Date();
      this.isTracking = true;

      // Start location updates
      this.locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: this.config.enableHighAccuracy
            ? Location.Accuracy.High
            : Location.Accuracy.Balanced,
          distanceInterval: this.config.distanceFilter,
          timeInterval: this.config.timeInterval,
        },
        (location) => {
          const point: LocationPoint = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            timestamp: new Date(),
            accuracy: location.coords.accuracy || undefined,
          };

          this.waypoints.push(point);
          onLocationUpdate?.(point);
        }
      );

      return true;
    } catch (error) {
      console.error('Error starting location tracking:', error);
      this.isTracking = false;
      return false;
    }
  }

  /**
   * Stop tracking location
   */
  async stopTracking(): Promise<RideTrackingData | null> {
    if (!this.isTracking) {
      console.warn('No active tracking to stop');
      return null;
    }

    try {
      // Stop location updates
      if (this.locationSubscription) {
        this.locationSubscription.remove();
        this.locationSubscription = null;
      }

      // Get final location
      const endLocation = await this.getCurrentLocation();

      if (!this.startTime || this.waypoints.length === 0) {
        this.reset();
        return null;
      }

      const endTime = new Date();
      const duration = (endTime.getTime() - this.startTime.getTime()) / 1000; // seconds

      // Calculate total distance
      const totalDistance = calculateTotalDistance(this.waypoints);

      // Calculate speeds
      const averageSpeed = calculateAverageSpeed(totalDistance, duration);
      const maxSpeed = calculateMaxSpeed(this.waypoints);

      const trackingData: RideTrackingData = {
        startLocation: this.waypoints[0],
        endLocation: endLocation || undefined,
        waypoints: [...this.waypoints],
        totalDistance,
        duration,
        averageSpeed,
        maxSpeed,
      };

      this.reset();
      return trackingData;
    } catch (error) {
      console.error('Error stopping location tracking:', error);
      this.reset();
      return null;
    }
  }

  /**
   * Reset tracking state
   */
  private reset(): void {
    this.waypoints = [];
    this.startTime = null;
    this.isTracking = false;
    this.locationSubscription = null;
  }

  /**
   * Get current tracking status
   */
  getTrackingStatus(): {
    isTracking: boolean;
    waypointCount: number;
    duration: number | null;
    distance: number;
  } {
    const duration = this.startTime
      ? (new Date().getTime() - this.startTime.getTime()) / 1000
      : null;
    const distance = calculateTotalDistance(this.waypoints);

    return {
      isTracking: this.isTracking,
      waypointCount: this.waypoints.length,
      duration,
      distance,
    };
  }

  /**
   * Update tracking configuration
   */
  updateConfig(config: Partial<TrackingConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): TrackingConfig {
    return { ...this.config };
  }
}

export const gpsTrackingService = new GPSTrackingService();

