import { Alert } from 'react-native';
import {
  sendMessage,
  makeCall,
  sendEmail,
  getContactInfo as fetchContactInfo,
} from './contactActions';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

export interface ContactData {
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  profilePicture?: string;
}

export interface ShareContentData {
  title: string;
  message: string;
  type: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  itemId: string;
  itemTitle: string;
  itemDescription?: string;
  itemImage?: string;
}

/**
 * Handle contact actions with real functionality
 */
export const handleContactAction = async (
  contactData: ContactData,
  currentUserName: string
): Promise<void> => {
  try {
    Alert.alert(
      'Contact User',
      'How would you like to contact this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Message', onPress: async () => {
          const success = await sendMessage({
            recipientId: contactData.userId,
            recipientName: contactData.name,
            message: `Hi! I wanted to connect with you.`,
            type: 'text'
          });
          if (success) {
            console.log('Message sent successfully');
          }
        }},
        { text: 'Call', onPress: async () => {
          if (!contactData.phone) {
            Alert.alert('Error', 'Phone number not available');
            return;
          }
          const success = await makeCall({
            recipientId: contactData.userId,
            recipientName: contactData.name,
            phoneNumber: contactData.phone
          });
          if (success) {
            console.log('Call initiated successfully');
          }
        }},
        { text: 'Email', onPress: async () => {
          if (!contactData.email) {
            Alert.alert('Error', 'Email address not available');
            return;
          }
          const success = await sendEmail({
            recipientId: contactData.userId,
            recipientName: contactData.name,
            email: contactData.email,
            subject: `Connection Request from ${currentUserName}`,
            body: `Hi ${contactData.name},\n\nI wanted to connect with you through the app.\n\nBest regards,\n${currentUserName}`
          });
          if (success) {
            console.log('Email sent successfully');
          }
        }}
      ]
    );
  } catch (error) {
    console.error('Error handling contact action:', error);
    Alert.alert('Error', 'Failed to get contact information');
  }
};

/**
 * Handle share actions with real functionality
 */
export const handleShareAction = async (shareData: ShareContentData): Promise<void> => {
  try {
    await advancedFeaturesService.utilities.shareWithOptions(shareData);
  } catch (error) {
    console.error('Error sharing content:', error);
    Alert.alert('Error', 'Failed to share content');
  }
};

/**
 * Handle report actions with real functionality
 */
export const handleReportAction = async (
  contentId: string,
  contentType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event',
  contentTitle: string,
  reporterId: string,
  reporterName: string
): Promise<void> => {
  try {
    const success = await advancedFeaturesService.utilities.media.reporting.showDialog(
      contentId,
      contentType,
      contentTitle,
      reporterId,
      reporterName
    );
    
    if (success) {
      console.log('Content reported successfully');
    }
  } catch (error) {
    console.error('Error reporting content:', error);
    Alert.alert('Error', 'Failed to report content');
  }
};

/**
 * Get optimized image URL
 */
export const getOptimizedImageUrl = async (
  imageUrl: string,
  width: number,
  height: number
): Promise<string> => {
  try {
    const optimized = await advancedFeaturesService.utilities.media.images.getOptimizedImage(imageUrl, width, height);
    return optimized.optimizedUrl;
  } catch (error) {
    console.error('Error optimizing image:', error);
    return imageUrl; // Fallback to original
  }
};

/**
 * Preload images for better performance
 */
export const preloadImages = async (imageUrls: string[]): Promise<void> => {
  try {
    await advancedFeaturesService.utilities.media.images.preload(imageUrls);
  } catch (error) {
    console.error('Error preloading images:', error);
  }
};

/**
 * Get contact information for a user
 */
export const getContactInfo = async (userId: string): Promise<ContactData | null> => {
  try {
    return await fetchContactInfo(userId);
  } catch (error) {
    console.error('Error getting contact info:', error);
    return null;
  }
};

/**
 * Create share content data
 */
export const createShareContent = (
  type: 'post' | 'marketplace' | 'room' | 'roommate' | 'event',
  itemId: string,
  itemTitle: string,
  itemDescription?: string,
  itemImage?: string
): ShareContentData => {
  const typeEmojis = {
    post: '📝',
    marketplace: '🛍️',
    room: '🏠',
    roommate: '👥',
    event: '📅'
  };

  return {
    title: `${typeEmojis[type]} Check out this ${type}`,
    message: itemTitle,
    type,
    itemId,
    itemTitle,
    itemDescription,
    itemImage
  };
};
