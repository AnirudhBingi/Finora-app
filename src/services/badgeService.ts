import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';
import { db } from './firebase';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

export interface Badge {
  id: string;
  userId: string;
  type: 'achievement' | 'verification' | 'milestone' | 'community';
  name: string;
  description: string;
  icon: string;
  category: string;
  earnedAt: Date;
  isActive: boolean;
  metadata?: {
    level?: number;
    progress?: number;
    requirement?: string;
    reward?: any;
  };
}

export interface VibeTag {
  id: string;
  userId: string;
  tag: string;
  addedBy: string;
  addedAt: Date;
  isVerified: boolean;
  verificationCount: number;
  verifiedBy?: string[];
  verifiedAt?: Date;
}

export interface BadgeProgress {
  badgeId: string;
  userId: string;
  currentProgress: number;
  requiredProgress: number;
  isCompleted: boolean;
  lastUpdated: Date;
}

export class BadgeService {
  // Get all badges for a user with real-time updates
  static async getUserBadges(userId: string): Promise<Badge[]> {
    try {
      console.log('🔄 Getting badges for user:', userId);
      
      const badgesRef = collection(db, "badges");
      const q = query(
        badgesRef,
        where("userId", "==", userId),
        where("isActive", "==", true),
        orderBy("earnedAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const badges: Badge[] = [];
      
      querySnapshot.forEach((doc) => {
        const badgeData = doc.data();
    badges.push({
          id: doc.id,
          ...badgeData,
          earnedAt: badgeData.earnedAt?.toDate() || new Date(),
        } as Badge);
      });
      
      console.log('✅ User badges retrieved:', badges.length);
      return badges;
    } catch (error) {
      console.error('❌ Failed to get user badges:', error);
      return [];
    }
  }

  // Real-time badge listener
  static onUserBadgesChange(userId: string, callback: (badges: Badge[]) => void): () => void {
    try {
      console.log('🔄 Setting up badge listener for user:', userId);
      
      const badgesRef = collection(db, "badges");
      const q = query(
        badgesRef,
        where("userId", "==", userId),
        where("isActive", "==", true),
        orderBy("earnedAt", "desc")
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const badges: Badge[] = [];
        querySnapshot.forEach((doc) => {
          const badgeData = doc.data();
      badges.push({
            id: doc.id,
            ...badgeData,
            earnedAt: badgeData.earnedAt?.toDate() || new Date(),
          } as Badge);
        });
        callback(badges);
      });
      
      console.log('✅ Badge listener set up');
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to set up badge listener:', error);
      return () => {};
    }
  }

  // Calculate and award badges based on real user data
  static async calculateAndAwardBadges(userId: string): Promise<Badge[]> {
    try {
      console.log('🔄 Calculating badges for user:', userId);
      
      // Get user's reliability score and activity data
      const userData = await this.getUserActivityData(userId);
      const newBadges: Badge[] = [];
      
      // Check for reliability-based badges
      if (userData.reliabilityScore >= 95) {
        const badge = await this.awardBadge(userId, 'excellent_reliability', {
          name: 'Excellence Award',
          description: 'Outstanding reliability and trustworthiness',
          icon: 'trophy',
          category: 'reliability'
        });
        if (badge) newBadges.push(badge);
      } else if (userData.reliabilityScore >= 90) {
        const badge = await this.awardBadge(userId, 'top_helper', {
          name: 'Top Helper',
          description: 'Consistently reliable and helpful',
          icon: 'star',
          category: 'reliability'
        });
        if (badge) newBadges.push(badge);
      } else if (userData.reliabilityScore >= 80) {
        const badge = await this.awardBadge(userId, 'reliable_payer', {
        name: 'Reliable Payer',
        description: 'Always pays on time',
        icon: 'card',
          category: 'reliability'
        });
        if (badge) newBadges.push(badge);
      }
      
      // Check for activity-based badges
      if (userData.totalExpenses >= 100) {
        const badge = await this.awardBadge(userId, 'expense_master', {
          name: 'Expense Master',
          description: 'Tracked 100+ expenses',
          icon: 'calculator',
          category: 'milestone',
          metadata: { level: Math.floor(userData.totalExpenses / 100) }
        });
        if (badge) newBadges.push(badge);
      }
      
      if (userData.totalChores >= 50) {
        const badge = await this.awardBadge(userId, 'chore_champion', {
          name: 'Chore Champion',
          description: 'Completed 50+ chores',
          icon: 'checkmark-circle',
          category: 'milestone',
          metadata: { level: Math.floor(userData.totalChores / 50) }
        });
        if (badge) newBadges.push(badge);
      }
      
      if (userData.totalRides >= 25) {
        const badge = await this.awardBadge(userId, 'ride_warrior', {
          name: 'Ride Warrior',
          description: 'Completed 25+ rides',
          icon: 'car',
          category: 'milestone',
          metadata: { level: Math.floor(userData.totalRides / 25) }
        });
        if (badge) newBadges.push(badge);
      }
      
      // Check for community badges
      if (userData.friendCount >= 10) {
        const badge = await this.awardBadge(userId, 'social_butterfly', {
          name: 'Social Butterfly',
          description: 'Connected with 10+ friends',
          icon: 'people',
          category: 'community'
        });
        if (badge) newBadges.push(badge);
      }
      
      if (userData.groupCount >= 5) {
        const badge = await this.awardBadge(userId, 'group_leader', {
          name: 'Group Leader',
          description: 'Active in 5+ groups',
          icon: 'people-circle',
          category: 'community'
        });
        if (badge) newBadges.push(badge);
      }
      
      // Check for streak badges
      if (userData.currentStreak >= 30) {
        const badge = await this.awardBadge(userId, 'streak_master', {
          name: 'Streak Master',
          description: '30+ day activity streak',
          icon: 'flame',
          category: 'milestone',
          metadata: { level: Math.floor(userData.currentStreak / 30) }
        });
        if (badge) newBadges.push(badge);
      }
      
      console.log('✅ Badge calculation completed, new badges:', newBadges.length);
      return newBadges;
      
    } catch (error) {
      console.error('❌ Failed to calculate badges:', error);
      return [];
    }
  }

  // Award a specific badge to a user
  private static async awardBadge(
    userId: string, 
    badgeType: string, 
    badgeData: Partial<Badge>
  ): Promise<Badge | null> {
    try {
      // Check if user already has this badge
      const existingBadge = await this.checkExistingBadge(userId, badgeType);
      if (existingBadge) {
        console.log('ℹ️ User already has badge:', badgeType);
        return null;
      }
      
      // Create new badge
      const badge: Omit<Badge, 'id' | 'earnedAt'> = {
        userId,
        type: badgeData.type || 'achievement',
        name: badgeData.name || '',
        description: badgeData.description || '',
        icon: badgeData.icon || 'star',
        category: badgeData.category || 'general',
        isActive: true,
        metadata: badgeData.metadata
      };
      
      const badgesRef = collection(db, "badges");
      const docRef = await addDoc(badgesRef, sanitizeForFirestore({
        ...badge,
        earnedAt: serverTimestamp(),
        createdAt: serverTimestamp()
      }));
      
      const newBadge: Badge = {
        ...badge,
        id: docRef.id,
        earnedAt: new Date()
      };
      
      console.log('✅ Badge awarded:', newBadge.name);
      return newBadge;
      
    } catch (error) {
      console.error('❌ Failed to award badge:', error);
      return null;
    }
  }

  // Check if user already has a specific badge
  private static async checkExistingBadge(userId: string, badgeType: string): Promise<boolean> {
    try {
      const badgesRef = collection(db, "badges");
      const q = query(
        badgesRef,
        where("userId", "==", userId),
        where("category", "==", badgeType),
        where("isActive", "==", true)
      );
      
      const querySnapshot = await getDocs(q);
      return !querySnapshot.empty;
    } catch (error) {
      console.error('❌ Failed to check existing badge:', error);
      return false;
    }
  }

  // Get user activity data for badge calculations
  private static async getUserActivityData(userId: string): Promise<{
    reliabilityScore: number;
    totalExpenses: number;
    totalChores: number;
    totalRides: number;
    friendCount: number;
    groupCount: number;
    currentStreak: number;
  }> {
    try {
      // Get user's reliability score
      const userRef = doc(db, "users", userId);
      const userSnap = await getDoc(userRef);
      const userData = userSnap.exists() ? userSnap.data() : {};
      
      // Get user's expenses
      const expensesRef = collection(db, "expenses");
      const expensesQuery = query(
        expensesRef,
        where("paidBy", "==", userId)
      );
      const expensesSnap = await getDocs(expensesQuery);
      
      // Get user's chores
      const choresRef = collection(db, "chores");
      const choresQuery = query(
        choresRef,
        where("assignedTo", "==", userId)
      );
      const choresSnap = await getDocs(choresQuery);
      
      // Get user's rides
      const ridesRef = collection(db, "rideshares");
      const ridesQuery = query(
        ridesRef,
        where("driverId", "==", userId)
      );
      const ridesSnap = await getDocs(ridesQuery);
      
      // Get user's friends
      const friendshipsRef = collection(db, "friendships");
      const friendsQuery = query(
        friendshipsRef,
        where("userId", "==", userId),
        where("status", "==", "accepted")
      );
      const friendsSnap = await getDocs(friendsQuery);
      
      // Get user's groups
      const groupsRef = collection(db, "groups");
      const groupsQuery = query(
        groupsRef,
        where("members", "array-contains", userId)
      );
      const groupsSnap = await getDocs(groupsQuery);
      
      return {
        reliabilityScore: userData.reliabilityScore || 75,
        totalExpenses: expensesSnap.size,
        totalChores: choresSnap.size,
        totalRides: ridesSnap.size,
        friendCount: friendsSnap.size,
        groupCount: groupsSnap.size,
        currentStreak: userData.currentStreak || 0
      };
      
    } catch (error) {
      console.error('❌ Failed to get user activity data:', error);
      return {
        reliabilityScore: 75,
        totalExpenses: 0,
        totalChores: 0,
        totalRides: 0,
        friendCount: 0,
        groupCount: 0,
        currentStreak: 0
      };
    }
  }

  // Get user's vibe tags with real-time updates
  static async getUserVibeTags(userId: string): Promise<VibeTag[]> {
    try {
      console.log('🔄 Getting vibe tags for user:', userId);
      
      const vibeTagsRef = collection(db, "vibeTags");
      const q = query(
        vibeTagsRef,
        where("userId", "==", userId),
        orderBy("addedAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const vibeTags: VibeTag[] = [];
      
      querySnapshot.forEach((doc) => {
        const tagData = doc.data();
        vibeTags.push({
          id: doc.id,
          ...tagData,
          addedAt: tagData.addedAt?.toDate() || new Date(),
          verifiedAt: tagData.verifiedAt?.toDate(),
        } as VibeTag);
      });
      
      console.log('✅ User vibe tags retrieved:', vibeTags.length);
    return vibeTags;
    } catch (error) {
      console.error('❌ Failed to get user vibe tags:', error);
      return [];
    }
  }

  // Add a vibe tag to a user
  static async addVibeTag(
    userId: string,
    tag: VibeTag['tag'],
    addedBy: string
  ): Promise<VibeTag | null> {
    try {
      console.log('🔄 Adding vibe tag:', tag, 'to user:', userId);
      
      const newTag: Omit<VibeTag, 'id' | 'addedAt'> = {
      userId,
      tag,
      addedBy,
      isVerified: false,
        verificationCount: 1,
        verifiedBy: []
      };
      
      const vibeTagsRef = collection(db, "vibeTags");
      const docRef = await addDoc(vibeTagsRef, sanitizeForFirestore({
        ...newTag,
        addedAt: serverTimestamp(),
        createdAt: serverTimestamp()
      }));
      
      const createdTag: VibeTag = {
        ...newTag,
        id: docRef.id,
        addedAt: new Date()
      };
      
      console.log('✅ Vibe tag added:', createdTag.tag);
      return createdTag;
      
    } catch (error) {
      console.error('❌ Failed to add vibe tag:', error);
      return null;
    }
  }

  // Verify a vibe tag
  static async verifyVibeTag(
    tagId: string,
    verifiedBy: string
  ): Promise<boolean> {
    try {
      console.log('🔄 Verifying vibe tag:', tagId, 'by:', verifiedBy);
      
      const tagRef = doc(db, "vibeTags", tagId);
      const tagSnap = await getDoc(tagRef);
      
      if (!tagSnap.exists()) {
        throw new Error('Vibe tag not found');
      }
      
      const tagData = tagSnap.data();
      const verifiedByList = tagData.verifiedBy || [];
      
      // Add verifier if not already present
      if (!verifiedByList.includes(verifiedBy)) {
        verifiedByList.push(verifiedBy);
      }
      
      // Update verification status
      await updateDoc(tagRef, {
        verificationCount: verifiedByList.length,
        isVerified: verifiedByList.length >= 3, // Verified after 3 confirmations
        verifiedBy: verifiedByList,
        verifiedAt: verifiedByList.length >= 3 ? serverTimestamp() : null,
        updatedAt: serverTimestamp()
      });
      
      console.log('✅ Vibe tag verified, count:', verifiedByList.length);
      return true;
      
    } catch (error) {
      console.error('❌ Failed to verify vibe tag:', error);
        return false;
    }
  }
  
  // Get badge progress for a user
  static async getBadgeProgress(userId: string): Promise<BadgeProgress[]> {
    try {
      console.log('🔄 Getting badge progress for user:', userId);
      
      const progressRef = collection(db, "badgeProgress");
      const q = query(
        progressRef,
        where("userId", "==", userId),
        orderBy("lastUpdated", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const progress: BadgeProgress[] = [];
      
      querySnapshot.forEach((doc) => {
        const progressData = doc.data();
        progress.push({
          id: doc.id,
          badgeId: progressData.badgeId || '',
          userId: progressData.userId || '',
          currentProgress: progressData.currentProgress || 0,
          requiredProgress: progressData.requiredProgress || 0,
          isCompleted: progressData.isCompleted || false,
          lastUpdated: progressData.lastUpdated?.toDate() || new Date(),
        } as BadgeProgress);
      });
      
      console.log('✅ Badge progress retrieved:', progress.length);
      return progress;
      
    } catch (error) {
      console.error('❌ Failed to get badge progress:', error);
      return [];
    }
  }

  // Update badge progress
  static async updateBadgeProgress(
    userId: string,
    badgeId: string,
    currentProgress: number,
    requiredProgress: number
  ): Promise<void> {
    try {
      console.log('🔄 Updating badge progress:', badgeId, 'for user:', userId);
      
      const progressRef = collection(db, "badgeProgress");
      const q = query(
        progressRef,
        where("userId", "==", userId),
        where("badgeId", "==", badgeId)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // Create new progress entry
        await addDoc(progressRef, sanitizeForFirestore({
          userId,
          badgeId,
          currentProgress,
          requiredProgress,
          isCompleted: currentProgress >= requiredProgress,
          lastUpdated: serverTimestamp(),
          createdAt: serverTimestamp()
        }));
      } else {
        // Update existing progress
        const progressDoc = querySnapshot.docs[0];
        await updateDoc(progressDoc.ref, {
          currentProgress,
          requiredProgress,
          isCompleted: currentProgress >= requiredProgress,
          lastUpdated: serverTimestamp()
        });
      }
      
      console.log('✅ Badge progress updated');
      
    } catch (error) {
      console.error('❌ Failed to update badge progress:', error);
    }
  }
} 