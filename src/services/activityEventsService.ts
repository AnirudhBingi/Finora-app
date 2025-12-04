import { collection, query, where, orderBy, limit, getDocs, addDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ActivityEvent } from '../components/RealTimeActivityTicker';

export interface StoredActivityEvent {
  id: string;
  type: 'listing' | 'achievement' | 'match' | 'milestone';
  userName: string;
  userId: string;
  message: string;
  icon: string;
  color: string;
  timestamp: Date;
  metadata?: any;
}

export class ActivityEventsService {
  private static instance: ActivityEventsService;

  private constructor() {}

  static getInstance(): ActivityEventsService {
    if (!ActivityEventsService.instance) {
      ActivityEventsService.instance = new ActivityEventsService();
    }
    return ActivityEventsService.instance;
  }

  /**
   * Get recent activity events
   */
  async getRecentActivityEvents(limitCount: number = 50): Promise<ActivityEvent[]> {
    try {
      const eventsRef = collection(db, 'activity_events');
      const q = query(
        eventsRef,
        orderBy('timestamp', 'desc'),
        limit(limitCount)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          type: data.type,
          userName: data.userName,
          userId: data.userId,
          message: data.message,
          icon: data.icon as any,
          color: data.color,
          timestamp: data.timestamp?.toDate() || new Date(),
          onPress: () => {
            // TODO: Navigate to relevant screen based on type
            console.log('Activity event pressed:', data.type);
          },
        } as ActivityEvent;
      });
    } catch (error) {
      console.error('❌ Failed to get activity events:', error);
      return [];
    }
  }

  /**
   * Subscribe to real-time activity events
   */
  subscribeToActivityEvents(
    callback: (events: ActivityEvent[]) => void,
    limitCount: number = 20
  ): () => void {
    try {
      const eventsRef = collection(db, 'activity_events');
      const q = query(
        eventsRef,
        orderBy('timestamp', 'desc'),
        limit(limitCount)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const events = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            type: data.type,
            userName: data.userName,
            userId: data.userId,
            message: data.message,
            icon: data.icon as any,
            color: data.color,
            timestamp: data.timestamp?.toDate() || new Date(),
            onPress: () => {
              console.log('Activity event pressed:', data.type);
            },
          } as ActivityEvent;
        });

        callback(events);
      });

      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to subscribe to activity events:', error);
      return () => {};
    }
  }

  /**
   * Create activity event (called when user actions occur)
   */
  async createActivityEvent(event: {
    type: 'listing' | 'achievement' | 'match' | 'milestone';
    userName: string;
    userId: string;
    message: string;
    metadata?: any;
  }): Promise<void> {
    try {
      // Determine icon and color based on type
      let icon = 'flash';
      let color = '#3B82F6';

      switch (event.type) {
        case 'listing':
          icon = 'bag-add';
          color = '#F59E0B';
          break;
        case 'achievement':
          icon = 'trophy';
          color = '#10B981';
          break;
        case 'match':
          icon = 'people';
          color = '#EC4899';
          break;
        case 'milestone':
          icon = 'trending-up';
          color = '#8B5CF6';
          break;
      }

      await addDoc(collection(db, 'activity_events'), {
        type: event.type,
        userName: event.userName,
        userId: event.userId,
        message: event.message,
        icon,
        color,
        timestamp: serverTimestamp(),
        metadata: event.metadata || {},
      });
    } catch (error) {
      console.error('❌ Failed to create activity event:', error);
      // Don't throw - activity events are non-critical
    }
  }

  /**
   * Helper methods to create specific event types
   */
  async createListingEvent(userName: string, userId: string, itemTitle: string, location: string) {
    await this.createActivityEvent({
      type: 'listing',
      userName,
      userId,
      message: `${userName} just listed ${itemTitle} in ${location}`,
      metadata: { itemTitle, location },
    });
  }

  async createAchievementEvent(userName: string, userId: string, badgeName: string) {
    await this.createActivityEvent({
      type: 'achievement',
      userName,
      userId,
      message: `${userName} achieved "${badgeName}" badge! 🎉`,
      metadata: { badgeName },
    });
  }

  async createMatchEvent(userName: string, userId: string, matchName: string, compatibility: number) {
    await this.createActivityEvent({
      type: 'match',
      userName,
      userId,
      message: `New roommate match: ${compatibility}% compatible with ${matchName}`,
      metadata: { matchName, compatibility },
    });
  }

  async createMilestoneEvent(userName: string, userId: string, milestone: string, rank: number) {
    await this.createActivityEvent({
      type: 'milestone',
      userName,
      userId,
      message: `${userName} ${milestone} - Now #${rank} on leaderboard!`,
      metadata: { milestone, rank },
    });
  }
}

export const activityEventsService = ActivityEventsService.getInstance();

