import { collection, addDoc, serverTimestamp, query, where, getDocs, limit } from 'firebase/firestore';
import { getFirestore } from '../lib/firebase';
import { sanitizeForFirestore } from './firestoreSanitizer';

const db = getFirestore();
export interface OnboardingChecklistItem {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  priority: 'high' | 'medium' | 'low';
  category: string;
  estimatedTime: string;
  resources: string[];
  requirements: string[];
}

export interface CreateChecklistOptions {
  userType?: 'student' | 'professional' | 'traveler' | 'personal';
  location?: string;
  currency?: string;
}

/**
 * Creates a personalized onboarding checklist for a new user
 * @param userId - The user's Firebase UID
 * @param options - Customization options based on user profile
 */
export async function createOnboardingChecklist(
  userId: string,
  options: CreateChecklistOptions = {}
): Promise<string | null> {
  try {
    console.log('🔄 Creating onboarding checklist for user:', userId);
    
    // Check if user already has a checklist
    const checklistRef = collection(db, 'onboardingChecklists');
    const existingQuery = query(
      checklistRef,
      where('userId', '==', userId),
      limit(1)
    );
    
    const existingSnapshot = await getDocs(existingQuery);
    if (!existingSnapshot.empty) {
      console.log('ℹ️ User already has an onboarding checklist');
      return existingSnapshot.docs[0].id;
    }

    const { userType = 'student', location = 'US', currency = 'USD' } = options;

    // Generate checklist items based on user profile
    const items: OnboardingChecklistItem[] = getChecklistItems(userType, location);

    const checklistData = {
      userId,
      category: 'essentials' as const,
      items,
      progress: 0,
      totalItems: items.length,
      completedItems: 0,
      lastUpdated: new Date(),
      userType,
      location,
      currency,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(checklistRef, sanitizeForFirestore(checklistData));
    console.log('✅ Onboarding checklist created:', docRef.id);
    
    return docRef.id;
  } catch (error) {
    console.error('❌ Failed to create onboarding checklist:', error);
    // Non-critical error - don't throw, just return null
    return null;
  }
}

/**
 * Generates checklist items based on user type and location
 */
function getChecklistItems(
  userType: string,
  location: string
): OnboardingChecklistItem[] {
  const baseItems: OnboardingChecklistItem[] = [
    {
      id: 'item_1',
      title: 'Add Your First Friend',
      description: 'Connect with friends to start splitting expenses together.',
      isCompleted: false,
      priority: 'high',
      category: 'social',
      estimatedTime: '2 minutes',
      resources: ['Add Friend Screen', 'Search by Email'],
      requirements: ['None'],
    },
    {
      id: 'item_2',
      title: 'Create Your First Expense',
      description: 'Track your first expense and see how easy bill splitting can be.',
      isCompleted: false,
      priority: 'high',
      category: 'expenses',
      estimatedTime: '3 minutes',
      resources: ['Split Bill Screen', 'Receipt Scanner'],
      requirements: ['Add at least one friend'],
    },
    {
      id: 'item_3',
      title: 'Set Up Your Currency',
      description: 'Choose your primary currency for accurate expense tracking.',
      isCompleted: false,
      priority: 'high',
      category: 'settings',
      estimatedTime: '1 minute',
      resources: ['Settings', 'Currency Selection'],
      requirements: ['None'],
    },
    {
      id: 'item_4',
      title: 'Create a Budget',
      description: 'Set spending limits to stay on top of your finances.',
      isCompleted: false,
      priority: 'medium',
      category: 'finance',
      estimatedTime: '5 minutes',
      resources: ['Personal Finance', 'Budget Manager'],
      requirements: ['Track at least one expense'],
    },
    {
      id: 'item_5',
      title: 'Join or Create a Group',
      description: 'Perfect for recurring expenses with roommates or friends.',
      isCompleted: false,
      priority: 'medium',
      category: 'groups',
      estimatedTime: '3 minutes',
      resources: ['Groups Screen', 'Create Group'],
      requirements: ['Add at least one friend'],
    },
    {
      id: 'item_6',
      title: 'Explore User Guide',
      description: 'Learn all features step by step with our interactive guide.',
      isCompleted: false,
      priority: 'low',
      category: 'learning',
      estimatedTime: '10 minutes',
      resources: ['User Guide', 'Video Tutorials'],
      requirements: ['None'],
    },
  ];

  // Add location-specific items
  if (location === 'US' || location === 'USA') {
    baseItems.push({
      id: 'item_7',
      title: 'Enable Notifications',
      description: 'Get alerts when friends add expenses or settle balances.',
      isCompleted: false,
      priority: 'medium',
      category: 'settings',
      estimatedTime: '1 minute',
      resources: ['Settings', 'Notification Preferences'],
      requirements: ['None'],
    });
  }

  // Add student-specific items
  if (userType === 'student') {
    baseItems.push({
      id: 'item_8',
      title: 'Connect with Roommates',
      description: 'Add your roommates to easily split rent and utilities.',
      isCompleted: false,
      priority: 'high',
      category: 'housing',
      estimatedTime: '5 minutes',
      resources: ['Roommate Finder', 'Add Friend'],
      requirements: ['None'],
    });
  }

  // Add professional-specific items
  if (userType === 'professional') {
    baseItems.push({
      id: 'item_9',
      title: 'Set Financial Goals',
      description: 'Track your savings and achieve your financial objectives.',
      isCompleted: false,
      priority: 'medium',
      category: 'finance',
      estimatedTime: '5 minutes',
      resources: ['Personal Finance', 'Goal Manager'],
      requirements: ['None'],
    });
  }

  return baseItems;
}

/**
 * Checks if a user has an onboarding checklist
 */
export async function hasOnboardingChecklist(userId: string): Promise<boolean> {
  try {
    const checklistRef = collection(db, 'onboardingChecklists');
    const q = query(checklistRef, where('userId', '==', userId), limit(1));
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  } catch (error) {
    console.error('❌ Failed to check onboarding checklist:', error);
    return false;
  }
}

/**
 * Gets the checklist ID for a user
 */
export async function getChecklistId(userId: string): Promise<string | null> {
  try {
    const checklistRef = collection(db, 'onboardingChecklists');
    const q = query(checklistRef, where('userId', '==', userId), limit(1));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      return null;
    }
    
    return snapshot.docs[0].id;
  } catch (error) {
    console.error('❌ Failed to get checklist ID:', error);
    return null;
  }
}

