/**
 * ✅ CONVERTED: From services/calendarService.ts
 * Calendar utility functions for managing calendar events
 */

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

let defaultCalendarId: string | null = null;

export async function requestCalendarPermissions(): Promise<boolean> {
  try {
    const { status } = await Calendar.requestCalendarPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Calendar permission error:', error);
    return false;
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Notification permission error:', error);
    return false;
  }
}

export async function getDefaultCalendar(): Promise<string | null> {
  try {
    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
    const defaultCalendar = calendars.find(cal => cal.isPrimary) || calendars[0];
    defaultCalendarId = defaultCalendar?.id || null;
    return defaultCalendarId;
  } catch (error) {
    console.error('Get calendar error:', error);
    return null;
  }
}

export async function createChoreEvent(chore: any): Promise<string | null> {
  try {
    if (!defaultCalendarId) {
      defaultCalendarId = await getDefaultCalendar();
    }

    if (!defaultCalendarId) {
      console.error('No calendar available');
      return null;
    }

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

    const eventId = await Calendar.createEventAsync(defaultCalendarId, eventDetails);
    return eventId;
  } catch (error) {
    console.error('Create calendar event error:', error);
    return null;
  }
}

export async function updateChoreEvent(eventId: string, chore: any): Promise<boolean> {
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

export async function deleteChoreEvent(eventId: string): Promise<boolean> {
  try {
    await Calendar.deleteEventAsync(eventId);
    return true;
  } catch (error) {
    console.error('Delete calendar event error:', error);
    return false;
  }
}

export async function scheduleChoreNotification(chore: any): Promise<string | null> {
  try {
    const dueDate = chore.dueDate || new Date();
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🏠 Chore Due!',
        body: `${chore.title} is due now. Points: ${chore.points}`,
        data: { choreId: chore.id, type: 'chore_due' },
      },
      trigger: dueDate,
    });

    const reminderDate = new Date(dueDate.getTime() - 60 * 60 * 1000);
    if (reminderDate > new Date()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Chore Reminder',
          body: `${chore.title} is due in 1 hour. Points: ${chore.points}`,
          data: { choreId: chore.id, type: 'chore_reminder' },
        },
        trigger: { date: reminderDate } as any,
      });
    }

    return notificationId;
  } catch (error) {
    console.error('Schedule notification error:', error);
    return null;
  }
}

export async function cancelChoreNotification(notificationId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error('Cancel notification error:', error);
  }
}

export async function setupNotificationHandler(): Promise<void> {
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

