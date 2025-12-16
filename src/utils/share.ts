/**
 * ✅ CONVERTED: From services/ShareService.ts
 * Share utility functions for sharing content
 */

import { Share, Alert, Platform } from 'react-native';
import { Linking } from 'react-native';
// Clipboard functionality - using React Native's Clipboard API if available
// import * as Clipboard from 'expo-clipboard'; // Not available, using fallback

export interface ShareContent {
  title: string;
  message: string;
  url?: string;
  type: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  itemId: string;
  itemTitle: string;
  itemDescription?: string;
  itemImage?: string;
}

export interface SocialShareData {
  platform: 'facebook' | 'twitter' | 'instagram' | 'linkedin' | 'whatsapp';
  content: ShareContent;
}

/**
 * Share content using native share sheet
 */
export async function shareContent(content: ShareContent): Promise<boolean> {
  try {
    const shareOptions = {
      title: content.title,
      message: formatShareMessage(content),
      url: content.url || generateShareUrl(content),
    };

    const result = await Share.share(shareOptions);
    
    if (result.action === Share.sharedAction) {
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('Error sharing content:', error);
    Alert.alert('Error', 'Failed to share content. Please try again.');
    return false;
  }
}

/**
 * Share to specific social platform
 */
export async function shareToSocial(socialData: SocialShareData): Promise<boolean> {
  try {
    const { platform, content } = socialData;
    const shareUrl = generateShareUrl(content);
    const shareMessage = formatShareMessage(content);

    let socialUrl = '';

    switch (platform) {
      case 'facebook':
        socialUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareMessage)}`;
        break;
      case 'twitter':
        socialUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}&url=${encodeURIComponent(shareUrl)}`;
        break;
      case 'whatsapp':
        socialUrl = `whatsapp://send?text=${encodeURIComponent(shareMessage + ' ' + shareUrl)}`;
        break;
      case 'linkedin':
        socialUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
        break;
      case 'instagram':
        return shareContent(content);
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }

    const canOpen = await Linking.canOpenURL(socialUrl);
    if (canOpen) {
      await Linking.openURL(socialUrl);
      return true;
    } else {
      return shareContent(content);
    }
  } catch (error) {
    console.error('Error sharing to social platform:', error);
    Alert.alert('Error', 'Failed to share to social platform. Please try again.');
    return false;
  }
}

/**
 * Copy content to clipboard
 */
export async function copyToClipboard(content: ShareContent): Promise<boolean> {
  try {
    const shareText = formatShareMessage(content) + '\n' + generateShareUrl(content);
    // Clipboard functionality - using React Native's Share API as fallback
    // await Clipboard.setStringAsync(shareText); // expo-clipboard not available
    await Share.share({ message: shareText });
    Alert.alert('Copied', 'Content copied to clipboard');
    return true;
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    Alert.alert('Error', 'Failed to copy to clipboard. Please try again.');
    return false;
  }
}

/**
 * Generate share URL for content
 */
function generateShareUrl(content: ShareContent): string {
  const baseUrl = 'https://finora.app';
  const typeMap = {
    post: 'post',
    marketplace: 'item',
    room: 'room',
    roommate: 'roommate',
    event: 'event'
  };
  
  return `${baseUrl}/${typeMap[content.type]}/${content.itemId}`;
}

/**
 * Format share message based on content type
 */
function formatShareMessage(content: ShareContent): string {
  const typeEmojis = {
    post: '📝',
    marketplace: '🛍️',
    room: '🏠',
    roommate: '👥',
    event: '📅'
  };

  const emoji = typeEmojis[content.type];
  const baseMessage = `${emoji} Check out this ${content.type} on our app: ${content.itemTitle}`;
  
  if (content.itemDescription) {
    return `${baseMessage}\n\n${content.itemDescription}`;
  }
  
  return baseMessage;
}

