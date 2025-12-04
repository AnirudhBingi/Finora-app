import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { useRideLoggerStore } from '../state/useRideLoggerStore';

export interface LocationPoint {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  timestamp: Date;
}

export interface RouteSegment {
  startPoint: LocationPoint;
  endPoint: LocationPoint;
  distance: number; // in meters
  duration: number; // in seconds
  averageSpeed: number; // in km/h
  maxSpeed: number; // in km/h
}

export interface EnhancedRoute {
  id: string;
  rideId: string;
  startTime: Date;
  endTime?: Date;
  totalDistance: number; // in meters
  totalDuration: number; // in seconds
  averageSpeed: number; // in km/h
  maxSpeed: number; // in km/h
  segments: RouteSegment[];
  waypoints: LocationPoint[];
  isActive: boolean;
  accuracy: {
    average: number;
    min: number;
    max: number;
  };
}

export interface TrackingConfig {
  enableHighAccuracy: boolean;
  distanceFilter: number; // minimum distance in meters to trigger update
  timeInterval: number; // minimum time interval in milliseconds
  enableBackgroundTracking: boolean;
  enableRouteOptimization: boolean;
  enableSpeedMonitoring: boolean;
  enableAltitudeTracking: boolean;
  enableHeadingTracking: boolean;
}

class EnhancedGPSTrackingService {
  private static instance: EnhancedGPSTrackingService;
  private watchId: Location.LocationSubscription | null = null;
  private currentRoute: EnhancedRoute | null = null;
  private locationHistory: LocationPoint[] = [];
  private config: TrackingConfig;
  private isTracking: boolean = false;

  static getInstance(): EnhancedGPSTrackingService {
    if (!EnhancedGPSTrackingService.instance) {
      EnhancedGPSTrackingService.instance = new EnhancedGPSTrackingService();
    }
    return EnhancedGPSTrackingService.instance;
  }

  constructor() {
    this.config = this.getDefaultConfig();
  }

  private getDefaultConfig(): TrackingConfig {
    return {
      enableHighAccuracy: true,
      distanceFilter: 5, // 5 meters
      timeInterval: 1000, // 1 second
      enableBackgroundTracking: true,
      enableRouteOptimization: true,
      enableSpeedMonitoring: true,
      enableAltitudeTracking: true,
      enableHeadingTracking: true,
    };
  }

  /**
   * Request location permissions
   */
  async requestPermissions(): Promise<boolean> {
    try {
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      
      if (foregroundStatus !== 'granted') {
        console.warn('Foreground location permission denied');
        return false;
      }

      if (this.config.enableBackgroundTracking) {
        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
        
        if (backgroundStatus !== 'granted') {
          console.warn('Background location permission denied, disabling background tracking');
          this.config.enableBackgroundTracking = false;
        }
      }

      return true;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  /**
   * Start tracking a new route
   */
  async startRouteTracking(rideId: string): Promise<boolean> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('Location permission denied');
      }

      // Stop any existing tracking
      await this.stopRouteTracking();

      // Create new route
      this.currentRoute = {
        id: `route_${Date.now()}`,
        rideId,
        startTime: new Date(),
        totalDistance: 0,
        totalDuration: 0,
        averageSpeed: 0,
        maxSpeed: 0,
        segments: [],
        waypoints: [],
        isActive: true,
        accuracy: {
          average: 0,
          min: Infinity,
          max: 0,
        },
      };

      this.locationHistory = [];
      this.isTracking = true;

      // Start location tracking
      await this.startLocationTracking();

      console.log('🚗 Enhanced GPS tracking started for ride:', rideId);
      return true;
    } catch (error) {
      console.error('Failed to start route tracking:', error);
      return false;
    }
  }

  /**
   * Stop tracking the current route
   */
  async stopRouteTracking(): Promise<EnhancedRoute | null> {
    try {
      if (this.watchId) {
        this.watchId.remove();
        this.watchId = null;
      }

      this.isTracking = false;

      if (this.currentRoute) {
        this.currentRoute.endTime = new Date();
        this.currentRoute.isActive = false;
        this.currentRoute.totalDuration = this.currentRoute.endTime.getTime() - this.currentRoute.startTime.getTime();

        // Calculate final statistics
        this.calculateRouteStatistics();

        const completedRoute = { ...this.currentRoute };
        this.currentRoute = null;
        this.locationHistory = [];

        console.log('🛑 Enhanced GPS tracking stopped. Route completed:', completedRoute.id);
        return completedRoute;
      }

      return null;
    } catch (error) {
      console.error('Failed to stop route tracking:', error);
      return null;
    }
  }

  /**
   * Start location tracking with enhanced options
   */
  private async startLocationTracking(): Promise<void> {
    try {
      const locationOptions: Location.LocationOptions = {
        accuracy: this.config.enableHighAccuracy 
          ? Location.Accuracy.BestForNavigation 
          : Location.Accuracy.Balanced,
        timeInterval: this.config.timeInterval,
        distanceInterval: this.config.distanceFilter,
      };

      this.watchId = await Location.watchPositionAsync(
        locationOptions,
        (location) => this.handleLocationUpdate(location)
      );
    } catch (error) {
      console.error('Failed to start location tracking:', error);
      throw error;
    }
  }

  /**
   * Handle location updates
   */
  private handleLocationUpdate(location: Location.LocationObject): void {
    if (!this.currentRoute || !this.isTracking) return;

    const locationPoint: LocationPoint = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy || 0,
      altitude: this.config.enableAltitudeTracking ? location.coords.altitude : undefined,
      speed: this.config.enableSpeedMonitoring ? location.coords.speed : undefined,
      heading: this.config.enableHeadingTracking ? location.coords.heading : undefined,
      timestamp: new Date(location.timestamp),
    };

    // Add to location history
    this.locationHistory.push(locationPoint);
    this.currentRoute.waypoints.push(locationPoint);

    // Update accuracy statistics
    this.updateAccuracyStats(locationPoint.accuracy);

    // Create route segment if we have previous location
    if (this.locationHistory.length > 1) {
      const previousPoint = this.locationHistory[this.locationHistory.length - 2];
      const segment = this.createRouteSegment(previousPoint, locationPoint);
      this.currentRoute.segments.push(segment);
      this.currentRoute.totalDistance += segment.distance;
    }

    // Update speed statistics
    if (locationPoint.speed !== undefined) {
      this.currentRoute.maxSpeed = Math.max(this.currentRoute.maxSpeed, locationPoint.speed * 3.6); // Convert m/s to km/h
    }

    // Calculate average speed
    if (this.currentRoute.totalDistance > 0) {
      const durationInHours = (Date.now() - this.currentRoute.startTime.getTime()) / (1000 * 60 * 60);
      this.currentRoute.averageSpeed = (this.currentRoute.totalDistance / 1000) / durationInHours; // Convert to km/h
    }

    // Optimize route if enabled
    if (this.config.enableRouteOptimization) {
      this.optimizeRoute();
    }
  }

  /**
   * Create a route segment between two points
   */
  private createRouteSegment(startPoint: LocationPoint, endPoint: LocationPoint): RouteSegment {
    const distance = this.calculateDistance(startPoint, endPoint);
    const duration = (endPoint.timestamp.getTime() - startPoint.timestamp.getTime()) / 1000;
    const averageSpeed = duration > 0 ? (distance / 1000) / (duration / 3600) : 0; // km/h
    const maxSpeed = Math.max(
      startPoint.speed ? startPoint.speed * 3.6 : 0,
      endPoint.speed ? endPoint.speed * 3.6 : 0
    );

    return {
      startPoint,
      endPoint,
      distance,
      duration,
      averageSpeed,
      maxSpeed,
    };
  }

  /**
   * Calculate distance between two points using Haversine formula
   */
  private calculateDistance(point1: LocationPoint, point2: LocationPoint): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (point1.latitude * Math.PI) / 180;
    const φ2 = (point2.latitude * Math.PI) / 180;
    const Δφ = ((point2.latitude - point1.latitude) * Math.PI) / 180;
    const Δλ = ((point2.longitude - point1.longitude) * Math.PI) / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  /**
   * Update accuracy statistics
   */
  private updateAccuracyStats(accuracy: number): void {
    if (!this.currentRoute) return;

    this.currentRoute.accuracy.min = Math.min(this.currentRoute.accuracy.min, accuracy);
    this.currentRoute.accuracy.max = Math.max(this.currentRoute.accuracy.max, accuracy);
    
    // Calculate running average
    const totalAccuracy = this.currentRoute.waypoints.reduce((sum, point) => sum + point.accuracy, 0);
    this.currentRoute.accuracy.average = totalAccuracy / this.currentRoute.waypoints.length;
  }

  /**
   * Optimize route by removing redundant points
   */
  private optimizeRoute(): void {
    if (!this.currentRoute || this.currentRoute.waypoints.length < 3) return;

    // Simple optimization: remove points that are too close together
    const optimizedWaypoints: LocationPoint[] = [this.currentRoute.waypoints[0]];
    
    for (let i = 1; i < this.currentRoute.waypoints.length - 1; i++) {
      const current = this.currentRoute.waypoints[i];
      const previous = optimizedWaypoints[optimizedWaypoints.length - 1];
      
      const distance = this.calculateDistance(previous, current);
      
      // Keep point if it's far enough from the previous kept point
      if (distance >= this.config.distanceFilter) {
        optimizedWaypoints.push(current);
      }
    }
    
    // Always keep the last point
    optimizedWaypoints.push(this.currentRoute.waypoints[this.currentRoute.waypoints.length - 1]);
    
    this.currentRoute.waypoints = optimizedWaypoints;
  }

  /**
   * Calculate final route statistics
   */
  private calculateRouteStatistics(): void {
    if (!this.currentRoute) return;

    // Recalculate total distance from segments
    this.currentRoute.totalDistance = this.currentRoute.segments.reduce(
      (total, segment) => total + segment.distance,
      0
    );

    // Calculate average speed from segments
    if (this.currentRoute.segments.length > 0) {
      const totalSpeed = this.currentRoute.segments.reduce(
        (total, segment) => total + segment.averageSpeed,
        0
      );
      this.currentRoute.averageSpeed = totalSpeed / this.currentRoute.segments.length;
    }
  }

  /**
   * Get current route information
   */
  getCurrentRoute(): EnhancedRoute | null {
    return this.currentRoute;
  }

  /**
   * Get current location
   */
  async getCurrentLocation(): Promise<LocationPoint | null> {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: this.config.enableHighAccuracy 
          ? Location.Accuracy.BestForNavigation 
          : Location.Accuracy.Balanced,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || 0,
        altitude: this.config.enableAltitudeTracking ? location.coords.altitude : undefined,
        speed: this.config.enableSpeedMonitoring ? location.coords.speed : undefined,
        heading: this.config.enableHeadingTracking ? location.coords.heading : undefined,
        timestamp: new Date(location.timestamp),
      };
    } catch (error) {
      console.error('Failed to get current location:', error);
      return null;
    }
  }

  /**
   * Update tracking configuration
   */
  updateConfig(newConfig: Partial<TrackingConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current configuration
   */
  getConfig(): TrackingConfig {
    return { ...this.config };
  }

  /**
   * Check if currently tracking
   */
  isCurrentlyTracking(): boolean {
    return this.isTracking && this.currentRoute !== null;
  }

  /**
   * Get tracking status
   */
  getTrackingStatus(): {
    isTracking: boolean;
    routeId: string | null;
    waypointsCount: number;
    totalDistance: number;
    duration: number;
  } {
    return {
      isTracking: this.isTracking,
      routeId: this.currentRoute?.id || null,
      waypointsCount: this.currentRoute?.waypoints.length || 0,
      totalDistance: this.currentRoute?.totalDistance || 0,
      duration: this.currentRoute ? Date.now() - this.currentRoute.startTime.getTime() : 0,
    };
  }
}

export default EnhancedGPSTrackingService.getInstance();
