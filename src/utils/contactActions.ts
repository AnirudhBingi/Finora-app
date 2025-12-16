import { Alert, Linking } from 'react-native';
import { isProduction } from '../config/env';
import { messageOperations } from '../features/messages/operations';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

export interface ContactInfo {
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  profilePicture?: string;
}

export interface MessagePayload {
  recipientId: string;
  recipientName: string;
  message: string;
  type?: 'text' | 'image' | 'file';
  metadata?: Record<string, unknown>;
  senderId?: string;
}

export interface CallPayload {
  recipientId: string;
  recipientName: string;
  phoneNumber: string;
}

export interface EmailPayload {
  recipientId: string;
  recipientName: string;
  email: string;
  subject: string;
  body: string;
}

export interface TransactionalEmailPayload extends EmailPayload {
  userId: string;
  context?: string;
  metadata?: Record<string, unknown>;
}

export async function sendMessage(payload: MessagePayload): Promise<boolean> {
  try {
    await messageOperations.createMessage({
      senderId: payload.senderId || 'system',
      recipientId: payload.recipientId,
      content: payload.message,
      type: payload.type || 'text',
      status: 'sent',
      metadata: payload.metadata,
      timestamp: new Date(),
    });
    return true;
  } catch (error) {
    console.error('Error sending message:', error);
    Alert.alert('Error', 'Failed to send message. Please try again.');
    return false;
  }
}

export async function makeCall(payload: CallPayload): Promise<boolean> {
  try {
    if (!payload.phoneNumber) {
      Alert.alert('Error', 'Phone number not available');
      return false;
    }

    const phoneUrl = `tel:${payload.phoneNumber}`;
    const canOpen = await Linking.canOpenURL(phoneUrl);
    if (!canOpen) {
      Alert.alert('Error', 'Cannot make phone calls on this device');
      return false;
    }

    await Linking.openURL(phoneUrl);
    return true;
  } catch (error) {
    console.error('Error making call:', error);
    Alert.alert('Error', 'Failed to initiate call. Please try again.');
    return false;
  }
}

export async function sendEmail(payload: EmailPayload): Promise<boolean> {
  try {
    if (!payload.email) {
      Alert.alert('Error', 'Email address not available');
      return false;
    }

    const emailUrl = `mailto:${payload.email}?subject=${encodeURIComponent(
      payload.subject
    )}&body=${encodeURIComponent(payload.body)}`;
    const canOpen = await Linking.canOpenURL(emailUrl);
    if (!canOpen) {
      Alert.alert('Error', 'Cannot open email client on this device');
      return false;
    }

    await Linking.openURL(emailUrl);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    Alert.alert('Error', 'Failed to open email client. Please try again.');
    return false;
  }
}

export async function sendTransactionalEmail(payload: TransactionalEmailPayload): Promise<boolean> {
  if (!payload.email) {
    return false;
  }

  if (!isProduction()) {
    return sendEmail({
      recipientId: payload.recipientId,
      recipientName: payload.recipientName,
      email: payload.email,
      subject: payload.subject,
      body: payload.body,
    });
  }

  try {
    const response = await advancedFeaturesService.utilities.callFunction(
      'notifications-sendTransactionalEmail',
      {
        userId: payload.userId,
        recipientName: payload.recipientName,
        email: payload.email,
        subject: payload.subject,
        body: payload.body,
        context: payload.context || 'transactional',
        metadata: payload.metadata || {},
      }
    );

    if (response && typeof response.success === 'boolean') {
      return response.success;
    }

    return true;
  } catch (error) {
    console.error('Error sending transactional email:', error);
    return false;
  }
}

export async function getContactInfo(userId: string): Promise<ContactInfo | null> {
  try {
    // TODO: Replace with actual Firebase lookup
    return {
      userId,
      name: 'User Name',
      email: 'user@example.com',
      phone: '+1234567890',
      profilePicture: 'https://via.placeholder.com/100',
    };
  } catch (error) {
    console.error('Error getting contact info:', error);
    return null;
  }
}

export async function checkContactPermissions(): Promise<boolean> {
  try {
    const { getPermissionsAsync } = await import('expo-contacts');
    const { status } = await getPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error checking permissions:', error);
    return false;
  }
}

export async function requestContactPermissions(): Promise<boolean> {
  try {
    const { requestPermissionsAsync } = await import('expo-contacts');
    const { status } = await requestPermissionsAsync();

    if (status === 'granted') {
      console.log('Contact permissions granted');
      return true;
    }

    Alert.alert(
      'Permission Required',
      'This app needs access to your contacts to help you connect with other users.'
    );
    return false;
  } catch (error) {
    console.error('Error requesting permissions:', error);
    return false;
  }
}

