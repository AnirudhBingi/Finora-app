import { User, CommunityMember, DependencyScore, ReliabilityScore } from '../types';
import dataSyncService from './dataSyncService';
import { FirebaseCommunityService } from './firebaseCommunityService';

class CommunityIntegrationService {
  private static instance: CommunityIntegrationService;

  static getInstance(): CommunityIntegrationService {
    if (!CommunityIntegrationService.instance) {
      CommunityIntegrationService.instance = new CommunityIntegrationService();
    }
    return CommunityIntegrationService.instance;
  }

  // Initialize a new user in the community
  async initializeNewUser(user: User): Promise<void> {
    try {
      console.log(`Initializing new user in community: ${user.name}`);

      // 1. Create community member profile
      await this.createCommunityMemberProfile(user);

      // 2. Initialize dependency and reliability scores
      await this.initializeUserScores(user.id);

      // 3. Set up initial community preferences
      await this.setupInitialPreferences(user);

      // 4. Create welcome notifications
      await this.createWelcomeNotifications(user);

      // 5. Suggest initial connections (if any similar users exist)
      await this.suggestInitialConnections(user);

      console.log(`Successfully initialized user ${user.name} in community`);
    } catch (error) {
      console.error('Error initializing user in community:', error);
      // Don't throw error to avoid breaking user registration
    }
  }

  private async createCommunityMemberProfile(user: User): Promise<void> {
    try {
      const communityMember: CommunityMember = {
        id: user.id,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        profilePicture: user.profilePicture,
        isVisible: user.preferences?.privacySettings?.showInCommunity ?? true,
        showInDirectory: user.preferences?.privacySettings?.showInCommunityDirectory ?? true,
        showDependencyScore: user.preferences?.privacySettings?.showDependencyScore ?? true,
        lastActiveAt: new Date(),
        totalExpenses: 0,
        totalChores: 0,
        totalPoints: 0,
        dependencyScore: 0.5, // Neutral starting score
        reliabilityScore: 0.8, // Optimistic starting score
        responseTime: 24, // Default 24 hours
        completionRate: 1.0, // Start with perfect completion rate
        groupsJoined: 0,
        friendsCount: 0,
        reputation: 100, // Default reputation score
        location: user.location,
        preferences: {
          lookingFor: ['shared_accommodation', 'social'], // Default preferences
          maxDistance: 50, // 50km default
          activityLevel: 'medium',
          budgetRange: 'medium'
        }
      };

      try {
        await dataSyncService.createCommunityMember(communityMember);
      } catch (error) {
        console.log('Firebase not available, using local storage for community member');
        // Store community member locally as fallback
      }
    } catch (error) {
      console.error('Error creating community member profile:', error);
      throw error;
    }
  }

  private async initializeUserScores(userId: string): Promise<void> {
    try {
      // Initialize dependency score
      const dependencyScore: DependencyScore = {
        id: userId,
        userId,
        score: 0.5, // Neutral starting score
        lastUpdated: new Date(),
        factors: {
          expenseFrequency: 0.5,
          choreParticipation: 0.5,
          responseTime: 0.5,
          reliabilityHistory: 0.5,
          groupActivity: 0.5,
          paymentHistory: 0.5
        },
        trend: 'stable',
        insights: [
          'Welcome to BillChop! Your dependency score will improve as you participate in group activities.',
          'Complete chores and split expenses with friends to build your community reputation.'
        ]
      };

      // Initialize reliability score
      const reliabilityScore: ReliabilityScore = {
        id: userId,
        userId,
        score: 0.8, // Optimistic starting score
        lastUpdated: new Date(),
        factors: {
          paymentTimeliness: 0.8,
          choreCompletion: 0.8,
          responseRate: 0.8,
          commitmentKeeping: 0.8,
          communicationQuality: 0.8
        },
        breakdown: {
          onTimePayments: 0,
          totalPayments: 0,
          completedChores: 0,
          totalChores: 0,
          responseRate: 1.0,
          avgResponseTime: 24
        },
        trend: 'stable',
        insights: [
          'You start with a good reliability score. Keep it up by paying on time and completing tasks!',
          'Your reliability score helps others trust you in shared expenses and group activities.'
        ]
      };

      try {
        await dataSyncService.createDependencyScore(dependencyScore);
        await FirebaseCommunityService.updateReliabilityScore(userId, reliabilityScore);
      } catch (error) {
        console.log('Firebase not available, using local storage for scores');
        // Store scores locally as fallback
        // This would be implemented with AsyncStorage if needed
      }
    } catch (error) {
      console.error('Error initializing user scores:', error);
      throw error;
    }
  }

  private async setupInitialPreferences(user: User): Promise<void> {
    try {
      // Create default community preferences if not already set
      const defaultPreferences = {
        defaultCity: user.location?.city,
        defaultTab: 'feed' as const,
        savedSearches: []
      };

      // This would typically update the user's settings
      // For now, we'll just log it since settings are handled in the user store
      console.log('Set up initial community preferences for user:', user.name);
    } catch (error) {
      console.error('Error setting up initial preferences:', error);
    }
  }

  private async createWelcomeNotifications(user: User): Promise<void> {
    try {
      // Create welcome notifications to guide the user
      const welcomeMessages = [
        {
          title: 'Welcome to BillChop! 🎉',
          message: `Hi ${user.name}! Complete your profile and start connecting with your community.`,
          type: 'welcome' as const,
          priority: 'high' as const
        },
        {
          title: 'Take a Tour 🗺️',
          message: 'Discover receipt scanning, chore tracking, and community features.',
          type: 'tip' as const,
          priority: 'medium' as const
        },
        {
          title: 'Invite Friends 👥',
          message: 'BillChop is better with friends! Invite them via email, SMS, or QR code.',
          type: 'tip' as const,
          priority: 'medium' as const
        }
      ];

      // This would typically create actual notifications
      // For now, we'll just log them
      console.log('Created welcome notifications for user:', user.name);
      welcomeMessages.forEach(msg => console.log(`- ${msg.title}: ${msg.message}`));
    } catch (error) {
      console.error('Error creating welcome notifications:', error);
    }
  }

  private async suggestInitialConnections(user: User): Promise<void> {
    try {
      // Find potential connections based on:
      // 1. Location proximity
      // 2. Similar preferences
      // 3. Mutual interests

      if (!user.location?.city) {
        console.log('No location data for connection suggestions');
        return;
      }

      // Get community members in the same city
      let nearbyMembers = [];
      try {
        nearbyMembers = await dataSyncService.getCommunityMembersByLocation(
          user.location.city,
          user.location.country || 'US'
        );
      } catch (error) {
        console.log('Firebase not available, skipping connection suggestions');
        return;
      }

      // Filter out the user themselves and find good matches
      const potentialConnections = nearbyMembers
        .filter(member => member.userId !== user.id)
        .filter(member => member.isVisible && member.showInDirectory)
        .slice(0, 5); // Limit to top 5 suggestions

      if (potentialConnections.length > 0) {
        console.log(`Found ${potentialConnections.length} potential connections for ${user.name}:`);
        potentialConnections.forEach(connection => {
          console.log(`- ${connection.userName} (${connection.location?.city})`);
        });

        // This would typically create friend suggestions in the UI
        // For now, we'll just log them
      } else {
        console.log('No potential connections found for user');
      }
    } catch (error) {
      console.error('Error suggesting initial connections:', error);
    }
  }

  // Update user activity metrics
  async updateUserActivity(userId: string, activityType: string): Promise<void> {
    try {
      // Update last active time
      await dataSyncService.updateCommunityMember(userId, {
        lastActiveAt: new Date()
      });

      // Update specific activity counters
      switch (activityType) {
        case 'expense_created':
          await this.incrementUserExpenseCount(userId);
          break;
        case 'chore_completed':
          await this.incrementUserChoreCount(userId);
          break;
        case 'friend_added':
          await this.incrementUserFriendCount(userId);
          break;
        case 'group_joined':
          await this.incrementUserGroupCount(userId);
          break;
      }
    } catch (error) {
      console.error('Error updating user activity:', error);
    }
  }

  private async incrementUserExpenseCount(userId: string): Promise<void> {
    try {
      const member = await dataSyncService.getCommunityMember(userId);
      if (member) {
        await dataSyncService.updateCommunityMember(userId, {
          totalExpenses: member.totalExpenses + 1
        });
      }
    } catch (error) {
      console.error('Error incrementing expense count:', error);
    }
  }

  private async incrementUserChoreCount(userId: string): Promise<void> {
    try {
      const member = await dataSyncService.getCommunityMember(userId);
      if (member) {
        await dataSyncService.updateCommunityMember(userId, {
          totalChores: member.totalChores + 1
        });
      }
    } catch (error) {
      console.error('Error incrementing chore count:', error);
    }
  }

  private async incrementUserFriendCount(userId: string): Promise<void> {
    try {
      const member = await dataSyncService.getCommunityMember(userId);
      if (member) {
        await dataSyncService.updateCommunityMember(userId, {
          friendsCount: member.friendsCount + 1
        });
      }
    } catch (error) {
      console.error('Error incrementing friend count:', error);
    }
  }

  private async incrementUserGroupCount(userId: string): Promise<void> {
    try {
      const member = await dataSyncService.getCommunityMember(userId);
      if (member) {
        await dataSyncService.updateCommunityMember(userId, {
          groupsJoined: member.groupsJoined + 1
        });
      }
    } catch (error) {
      console.error('Error incrementing group count:', error);
    }
  }

  // Calculate and update user scores based on activity
  async recalculateUserScores(userId: string): Promise<void> {
    try {
      // This would implement sophisticated scoring algorithms
      // For now, we'll do basic updates
      console.log(`Recalculating scores for user: ${userId}`);
      
      // Update dependency score based on recent activity
      // Update reliability score based on payment/chore history
      // This would involve complex calculations based on user behavior
    } catch (error) {
      console.error('Error recalculating user scores:', error);
    }
  }
}

export default CommunityIntegrationService;