import { CommunityBadge, VibeTag, User } from '../types';

export class BadgeService {
  
  /**
   * Get all badges for a user
   */
  static getUserBadges(userId: string): CommunityBadge[] {
    // In real app, this would fetch from database
    // For now, return mock data based on user activity
    const badges: CommunityBadge[] = [];
    
    // Add verification badges
    badges.push({
      id: `badge_${userId}_id_verified`,
      userId,
      type: 'verification',
      name: 'ID Verified',
      description: 'Identity has been verified',
      icon: 'shield-checkmark',
      category: 'id_verified',
      earnedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      isActive: true
    });
    
    // Add achievement badges based on reliability score
    // This would be calculated based on actual user data
    const reliabilityScore = 85; // Mock score
    
    if (reliabilityScore >= 90) {
      badges.push({
        id: `badge_${userId}_top_helper`,
        userId,
        type: 'achievement',
        name: 'Top Helper',
        description: 'Consistently reliable and helpful',
        icon: 'star',
        category: 'top_helper',
        earnedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        isActive: true
      });
    }
    
    if (reliabilityScore >= 80) {
      badges.push({
        id: `badge_${userId}_reliable_payer`,
        userId,
        type: 'achievement',
        name: 'Reliable Payer',
        description: 'Always pays on time',
        icon: 'card',
        category: 'reliable_payer',
        earnedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
        isActive: true
      });
    }
    
    return badges;
  }
  
  /**
   * Get vibe tags for a user
   */
  static getUserVibeTags(userId: string): VibeTag[] {
    // In real app, this would fetch from database
    // For now, return mock data
    const vibeTags: VibeTag[] = [
      {
        id: `vibe_${userId}_quiet`,
        userId,
        tag: 'quiet',
        addedBy: 'system',
        addedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        isVerified: true,
        verificationCount: 3
      },
      {
        id: `vibe_${userId}_tidy`,
        userId,
        tag: 'tidy',
        addedBy: 'system',
        addedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        isVerified: true,
        verificationCount: 2
      },
      {
        id: `vibe_${userId}_early_riser`,
        userId,
        tag: 'early_riser',
        addedBy: 'system',
        addedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        isVerified: false,
        verificationCount: 1
      }
    ];
    
    return vibeTags;
  }
  
  /**
   * Add a vibe tag to a user
   */
  static addVibeTag(
    userId: string,
    tag: VibeTag['tag'],
    addedBy: string
  ): VibeTag {
    const newTag: VibeTag = {
      id: `vibe_${userId}_${tag}_${Date.now()}`,
      userId,
      tag,
      addedBy,
      addedAt: new Date(),
      isVerified: false,
      verificationCount: 1
    };
    
    // In real app, this would save to database
    return newTag;
  }
  
  /**
   * Verify a vibe tag
   */
  static verifyVibeTag(tagId: string, verifierId: string): boolean {
    // In real app, this would update the tag in database
    // For now, return success
    return true;
  }
  
  /**
   * Get available vibe tags
   */
  static getAvailableVibeTags(): Array<{
    tag: VibeTag['tag'];
    label: string;
    icon: string;
    description: string;
  }> {
    return [
      {
        tag: 'quiet',
        label: 'Quiet',
        icon: 'volume-low',
        description: 'Prefers quiet environment'
      },
      {
        tag: 'tidy',
        label: 'Tidy',
        icon: 'brush',
        description: 'Keeps things clean and organized'
      },
      {
        tag: 'early_riser',
        label: 'Early Riser',
        icon: 'sunny',
        description: 'Wakes up early'
      },
      {
        tag: 'social',
        label: 'Social',
        icon: 'people',
        description: 'Enjoys social interactions'
      },
      {
        tag: 'studious',
        label: 'Studious',
        icon: 'library',
        description: 'Focused on studies'
      },
      {
        tag: 'party',
        label: 'Party',
        icon: 'wine',
        description: 'Enjoys parties and gatherings'
      },
      {
        tag: 'clean',
        label: 'Clean',
        icon: 'sparkles',
        description: 'Maintains cleanliness'
      },
      {
        tag: 'organized',
        label: 'Organized',
        icon: 'grid',
        description: 'Well-organized and structured'
      }
    ];
  }
  
  /**
   * Get badge categories
   */
  static getBadgeCategories(): Array<{
    category: CommunityBadge['category'];
    label: string;
    icon: string;
    description: string;
  }> {
    return [
      {
        category: 'id_verified',
        label: 'ID Verified',
        icon: 'shield-checkmark',
        description: 'Identity verification completed'
      },
      {
        category: 'top_helper',
        label: 'Top Helper',
        icon: 'star',
        description: 'Consistently helpful to others'
      },
      {
        category: 'reliable_payer',
        label: 'Reliable Payer',
        icon: 'card',
        description: 'Always pays on time'
      },
      {
        category: 'quiet',
        label: 'Quiet',
        icon: 'volume-low',
        description: 'Respectful of quiet hours'
      },
      {
        category: 'tidy',
        label: 'Tidy',
        icon: 'brush',
        description: 'Keeps shared spaces clean'
      },
      {
        category: 'early_riser',
        label: 'Early Riser',
        icon: 'sunny',
        description: 'Wakes up early'
      },
      {
        category: 'social',
        label: 'Social',
        icon: 'people',
        description: 'Friendly and outgoing'
      },
      {
        category: 'studious',
        label: 'Studious',
        icon: 'library',
        description: 'Focused on academics'
      }
    ];
  }
  
  /**
   * Check if user can earn a specific badge
   */
  static canEarnBadge(
    userId: string,
    badgeCategory: CommunityBadge['category'],
    userData: any
  ): boolean {
    switch (badgeCategory) {
      case 'id_verified':
        return userData.isVerified === true;
      case 'top_helper':
        return userData.reliabilityScore >= 90;
      case 'reliable_payer':
        return userData.paymentScore >= 85;
      default:
        return false;
    }
  }
  
  /**
   * Award a badge to a user
   */
  static awardBadge(
    userId: string,
    badgeCategory: CommunityBadge['category'],
    userName: string
  ): CommunityBadge {
    const categories = this.getBadgeCategories();
    const category = categories.find(c => c.category === badgeCategory);
    
    if (!category) {
      throw new Error(`Invalid badge category: ${badgeCategory}`);
    }
    
    const badge: CommunityBadge = {
      id: `badge_${userId}_${badgeCategory}_${Date.now()}`,
      userId,
      type: badgeCategory === 'id_verified' ? 'verification' : 'achievement',
      name: category.label,
      description: category.description,
      icon: category.icon,
      category: badgeCategory,
      earnedAt: new Date(),
      isActive: true
    };
    
    // In real app, this would save to database
    return badge;
  }
} 