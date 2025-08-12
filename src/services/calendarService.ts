import * as Calendar from 'expo-calendar';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export interface CalendarEvent {
  id: string;
  title: string;
  startDate: Date;
  endDate: Date;
  location?: string;
  notes?: string;
  alarms?: Calendar.Alarm[];
}

class CalendarService {
  private calendarId: string | null = null;

  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Calendar permission error:', error);
      return false;
    }
  }

  async requestNotificationPermissions(): Promise<boolean> {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Notification permission error:', error);
      return false;
    }
  }

  async getDefaultCalendar(): Promise<string | null> {
    try {
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      const defaultCalendar = calendars.find(cal => cal.isPrimary) || calendars[0];
      return defaultCalendar?.id || null;
    } catch (error) {
      console.error('Get calendar error:', error);
      return null;
    }
  }

  async createChoreEvent(chore: any): Promise<string | null> {
    try {
      if (!this.calendarId) {
        this.calendarId = await this.getDefaultCalendar();
      }

      if (!this.calendarId) {
        console.error('No calendar available');
        return null;
      }

      const startDate = chore.dueDate || new Date();
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hour duration

      const eventDetails = {
        title: `🏠 ${chore.title}`,
        startDate,
        endDate,
        location: chore.category,
        notes: `Chore: ${chore.title}\nPoints: ${chore.points}\nCategory: ${chore.category}\n${chore.description || ''}`,
        alarms: [
          { relativeOffset: -60 }, // 1 hour before
          { relativeOffset: -15 }, // 15 minutes before
        ],
        timeZone: 'default',
        allDay: false,
      };

      const eventId = await Calendar.createEventAsync(this.calendarId, eventDetails);
      return eventId;
    } catch (error) {
      console.error('Create calendar event error:', error);
      return null;
    }
  }

  async updateChoreEvent(eventId: string, chore: any): Promise<boolean> {
    try {
      const startDate = chore.dueDate || new Date();
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

      const eventDetails = {
        title: `🏠 ${chore.title}`,
        startDate,
        endDate,
        location: chore.category,
        notes: `Chore: ${chore.title}\nPoints: ${chore.points}\nCategory: ${chore.category}\n${chore.description || ''}`,
        alarms: [
          { relativeOffset: -60 },
          { relativeOffset: -15 },
        ],
        timeZone: 'default',
        allDay: false,
      };

      await Calendar.updateEventAsync(eventId, eventDetails);
      return true;
    } catch (error) {
      console.error('Update calendar event error:', error);
      return false;
    }
  }

  async deleteChoreEvent(eventId: string): Promise<boolean> {
    try {
      await Calendar.deleteEventAsync(eventId);
      return true;
    } catch (error) {
      console.error('Delete calendar event error:', error);
      return false;
    }
  }

  async scheduleChoreNotification(chore: any): Promise<string | null> {
    try {
      const dueDate = chore.dueDate || new Date();
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🏠 Chore Due!',
          body: `${chore.title} is due now. Points: ${chore.points}`,
          data: { choreId: chore.id, type: 'chore_due' },
        },
        trigger: {
          type: 'date',
          date: dueDate,
        },
      });

      // Schedule reminder notifications
      const reminderDate = new Date(dueDate.getTime() - 60 * 60 * 1000); // 1 hour before
      if (reminderDate > new Date()) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: '⏰ Chore Reminder',
            body: `${chore.title} is due in 1 hour. Points: ${chore.points}`,
            data: { choreId: chore.id, type: 'chore_reminder' },
          },
          trigger: {
            type: 'date',
            date: reminderDate,
          },
        });
      }

      return notificationId;
    } catch (error) {
      console.error('Schedule notification error:', error);
      return null;
    }
  }

  async cancelChoreNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
      console.error('Cancel notification error:', error);
    }
  }

  async setupNotificationHandler(): Promise<void> {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  }
}

export const calendarService = new CalendarService(); 