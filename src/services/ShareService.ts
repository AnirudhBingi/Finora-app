import { Share, Alert, Platform } from 'react-native';
import { Linking } from 'react-native';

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

class ShareService {
  private static instance: ShareService;

  public static getInstance(): ShareService {
    if (!ShareService.instance) {
      ShareService.instance = new ShareService();
    }
    return ShareService.instance;
  }

  /**
   * Share content using native share sheet
   */
  async shareContent(content: ShareContent): Promise<boolean> {
    try {
      const shareOptions = {
        title: content.title,
        message: this.formatShareMessage(content),
        url: content.url || this.generateShareUrl(content),
      };

      const result = await Share.share(shareOptions);
      
      if (result.action === Share.sharedAction) {
        console.log('Content shared successfully');
        return true;
      } else if (result.action === Share.dismissedAction) {
        console.log('Share dismissed');
        return false;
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
  async shareToSocial(socialData: SocialShareData): Promise<boolean> {
    try {
      const { platform, content } = socialData;
      const shareUrl = this.generateShareUrl(content);
      const shareMessage = this.formatShareMessage(content);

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
          // Instagram doesn't support direct URL sharing, fall back to native share
          return this.shareContent(content);
        default:
          throw new Error(`Unsupported platform: ${platform}`);
      }

      const canOpen = await Linking.canOpenURL(socialUrl);
      if (canOpen) {
        await Linking.openURL(socialUrl);
        return true;
      } else {
        // Fall back to native share if platform app is not installed
        return this.shareContent(content);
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
  async copyToClipboard(content: ShareContent): Promise<boolean> {
    try {
      const { Clipboard } = require('@react-native-clipboard/clipboard');
      const shareText = this.formatShareMessage(content) + '\n' + this.generateShareUrl(content);
      
      await Clipboard.setString(shareText);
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
  private generateShareUrl(content: ShareContent): string {
    const baseUrl = 'https://yourapp.com'; // TODO: Replace with actual app URL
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
  private formatShareMessage(content: ShareContent): string {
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

  /**
   * Get available sharing options for content
   */
  getShareOptions(content: ShareContent): Array<{
    key: string;
    title: string;
    icon: string;
    action: () => Promise<boolean>;
  }> {
    return [
      {
        key: 'native',
        title: 'Share',
        icon: 'share-outline',
        action: () => this.shareContent(content)
      },
      {
        key: 'facebook',
        title: 'Facebook',
        icon: 'logo-facebook',
        action: () => this.shareToSocial({ platform: 'facebook', content })
      },
      {
        key: 'twitter',
        title: 'Twitter',
        icon: 'logo-twitter',
        action: () => this.shareToSocial({ platform: 'twitter', content })
      },
      {
        key: 'whatsapp',
        title: 'WhatsApp',
        icon: 'logo-whatsapp',
        action: () => this.shareToSocial({ platform: 'whatsapp', content })
      },
      {
        key: 'linkedin',
        title: 'LinkedIn',
        icon: 'logo-linkedin',
        action: () => this.shareToSocial({ platform: 'linkedin', content })
      },
      {
        key: 'copy',
        title: 'Copy Link',
        icon: 'copy-outline',
        action: () => this.copyToClipboard(content)
      }
    ];
  }

  /**
   * Share content with custom options
   */
  async shareWithOptions(content: ShareContent): Promise<void> {
    const options = this.getShareOptions(content);
    
    Alert.alert(
      'Share Content',
      'Choose how you want to share this content',
      options.map(option => ({
        text: option.title,
        onPress: () => option.action()
      })).concat([
        { text: 'Cancel', style: 'cancel' }
      ])
    );
  }
}

export default ShareService;
