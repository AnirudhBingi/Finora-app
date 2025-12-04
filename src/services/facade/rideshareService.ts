type CollectionListener<T> = (items: T[]) => void;

const createId = (prefix: string) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

const createCollection = <T extends { id?: string; userId?: string; ownerId?: string }>() => {
  const records = new Map<string, T>();
  const listeners = new Map<string, { listener: CollectionListener<T>; errorHandler?: (error: unknown) => void }>();

  const notify = (userId?: string) => {
    let items = Array.from(records.values());
    if (userId) {
      items = items.filter(item => (item as any).userId === userId || (item as any).ownerId === userId);
    }
    listeners.forEach(({ listener }) => {
      try {
        listener(items);
      } catch (error) {
        // Error handling is done per-listener if provided
      }
    });
  };

  const getAll = () => Array.from(records.values());
  const filterByUser = (userId?: string) => {
    const list = getAll();
    if (!userId) return list;
    return list.filter((item) => (item as any).userId === userId || (item as any).ownerId === userId);
  };

  return {
    async create(item: T) {
      const id = item.id ?? createId('ride');
      const record = { ...item, id };
      records.set(id, record);
      notify();
      return id;
    },
    async update(id: string, updates: Partial<T>) {
      const existing = records.get(id);
      if (!existing) return;
      records.set(id, { ...existing, ...updates });
      notify();
    },
    async delete(id: string) {
      records.delete(id);
      notify();
    },
    list(userId?: string) {
      return filterByUser(userId);
    },
    listByUser(userId: string) {
      return filterByUser(userId);
    },
    onChange(userId: string, listener: CollectionListener<T>, errorHandler?: (error: unknown) => void) {
      const key = `${userId}_${Date.now()}_${Math.random()}`;
      listeners.set(key, { listener, errorHandler });
      try {
        listener(filterByUser(userId));
      } catch (error) {
        errorHandler?.(error);
      }
      return () => listeners.delete(key);
    }
  };
};

const favoriteCollection = createCollection<any>();
const activeRideCollection = createCollection<any>();
const historyCollection = createCollection<any>();
const rideCollection = createCollection<any>();

export interface TrackingConfig {
  enableHighAccuracy: boolean;
  enableBackgroundTracking: boolean;
  frequency: number;
  accuracy: 'balanced' | 'high';
}

interface GPSStatus {
  isTracking: boolean;
  waypointsCount: number;
  totalDistance: number;
  duration: number;
  backgroundEnabled: boolean;
}

let gpsConfig: TrackingConfig = {
  enableHighAccuracy: true,
  enableBackgroundTracking: false,
  frequency: 5,
  accuracy: 'high'
};

let gpsStatus: GPSStatus = {
  isTracking: false,
  waypointsCount: 0,
  totalDistance: 0,
  duration: 0,
  backgroundEnabled: false
};

let trackingStartTime: number | null = null;

export const rideshareService = {
  gps: {
    getConfig(): TrackingConfig {
      return gpsConfig;
    },
    updateConfig(config: TrackingConfig) {
      gpsConfig = config;
    },
    getStatus(): GPSStatus {
      if (gpsStatus.isTracking && trackingStartTime) {
        const duration = Date.now() - trackingStartTime;
        return { ...gpsStatus, duration };
      }
      return gpsStatus;
    },
    async startRouteTracking(_rideId: string) {
      trackingStartTime = Date.now();
      gpsStatus = {
        ...gpsStatus,
        isTracking: true,
        duration: 0,
        backgroundEnabled: gpsConfig.enableBackgroundTracking
      };
    },
    async stopRouteTracking() {
      trackingStartTime = null;
      gpsStatus = {
        ...gpsStatus,
        isTracking: false,
        duration: 0,
        waypointsCount: 0,
        totalDistance: 0
      };
    }
  },
  favorites: favoriteCollection,
  rides: rideCollection,
  activeRides: activeRideCollection,
  history: historyCollection
};

export type RideshareService = typeof rideshareService;

export default rideshareService;

