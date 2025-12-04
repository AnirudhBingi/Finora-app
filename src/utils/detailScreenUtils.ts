import { Alert } from 'react-native';
import ContactService from '../services/ContactService';
import ShareService from '../services/ShareService';
import ReportService from '../services/ReportService';
import ImageOptimizationService from '../services/ImageOptimizationService';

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
    const contactService = ContactService.getInstance();
    
    Alert.alert(
      'Contact User',
      'How would you like to contact this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Message', onPress: async () => {
          const success = await contactService.sendMessage({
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
          const success = await contactService.makeCall({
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
          const success = await contactService.sendEmail({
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
    const shareService = ShareService.getInstance();
    await shareService.shareWithOptions(shareData);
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
    const reportService = ReportService.getInstance();
    const success = await reportService.showReportDialog(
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
    const imageService = ImageOptimizationService.getInstance();
    const optimized = await imageService.getOptimizedImage(imageUrl, width, height);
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
    const imageService = ImageOptimizationService.getInstance();
    await imageService.preloadImages(imageUrls);
  } catch (error) {
    console.error('Error preloading images:', error);
  }
};

/**
 * Get contact information for a user
 */
export const getContactInfo = async (userId: string): Promise<ContactData | null> => {
  try {
    const contactService = ContactService.getInstance();
    return await contactService.getContactInfo(userId);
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
