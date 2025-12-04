import { Alert, Linking, Share } from 'react-native';
import { useUserStore } from '../state/useUserStore';

export interface ContactInfo {
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  profilePicture?: string;
}

export interface MessageData {
  recipientId: string;
  recipientName: string;
  message: string;
  type: 'text' | 'image' | 'file';
  metadata?: any;
}

export interface CallData {
  recipientId: string;
  recipientName: string;
  phoneNumber: string;
}

export interface EmailData {
  recipientId: string;
  recipientName: string;
  email: string;
  subject: string;
  body: string;
}

class ContactService {
  private static instance: ContactService;

  public static getInstance(): ContactService {
    if (!ContactService.instance) {
      ContactService.instance = new ContactService();
    }
    return ContactService.instance;
  }

  /**
   * Send a message to a user
   */
  async sendMessage(messageData: MessageData): Promise<boolean> {
    try {
      // TODO: Implement actual messaging system with Firebase
      // For now, show a success message
      Alert.alert(
        'Message Sent',
        `Your message has been sent to ${messageData.recipientName}`,
        [{ text: 'OK' }]
      );
      
      // Log the message for debugging
      console.log('Message sent:', messageData);
      
      return true;
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
      return false;
    }
  }

  /**
   * Initiate a phone call
   */
  async makeCall(callData: CallData): Promise<boolean> {
    try {
      if (!callData.phoneNumber) {
        Alert.alert('Error', 'Phone number not available');
        return false;
      }

      const phoneUrl = `tel:${callData.phoneNumber}`;
      const canOpen = await Linking.canOpenURL(phoneUrl);
      
      if (canOpen) {
        await Linking.openURL(phoneUrl);
        return true;
      } else {
        Alert.alert('Error', 'Cannot make phone calls on this device');
        return false;
      }
    } catch (error) {
      console.error('Error making call:', error);
      Alert.alert('Error', 'Failed to initiate call. Please try again.');
      return false;
    }
  }

  /**
   * Send an email
   */
  async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      if (!emailData.email) {
        Alert.alert('Error', 'Email address not available');
        return false;
      }

      const emailUrl = `mailto:${emailData.email}?subject=${encodeURIComponent(emailData.subject)}&body=${encodeURIComponent(emailData.body)}`;
      const canOpen = await Linking.canOpenURL(emailUrl);
      
      if (canOpen) {
        await Linking.openURL(emailUrl);
        return true;
      } else {
        Alert.alert('Error', 'Cannot open email client on this device');
        return false;
      }
    } catch (error) {
      console.error('Error sending email:', error);
      Alert.alert('Error', 'Failed to open email client. Please try again.');
      return false;
    }
  }

  /**
   * Get contact information for a user
   */
  async getContactInfo(userId: string): Promise<ContactInfo | null> {
    try {
      // TODO: Implement actual user data fetching from Firebase
      // For now, return mock data
      return {
        userId,
        name: 'User Name',
        email: 'user@example.com',
        phone: '+1234567890',
        profilePicture: 'https://via.placeholder.com/100'
      };
    } catch (error) {
      console.error('Error getting contact info:', error);
      return null;
    }
  }

  /**
   * Check if user has contact permissions
   */
  async checkContactPermissions(): Promise<boolean> {
    try {
      // TODO: Implement actual permission checking
      return true;
    } catch (error) {
      console.error('Error checking permissions:', error);
      return false;
    }
  }

  /**
   * Request contact permissions
   */
  async requestContactPermissions(): Promise<boolean> {
    try {
      // TODO: Implement actual permission requesting
      Alert.alert(
        'Contact Permissions',
        'This app needs access to your contacts to help you connect with other users.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Allow', onPress: () => {
            // TODO: Implement actual permission granting
            console.log('Contact permissions granted');
          }}
        ]
      );
      return true;
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return false;
    }
  }
}

export default ContactService;
