/**
 * Demo Users Utility
 * 
 * Creates demo users for testing and development purposes.
 * These users have realistic names, emails, and are properly set up in Firebase.
 * 
 * Usage:
 *   import { createDemoUsers } from '../utils/demoUsers';
 *   await createDemoUsers();
 */

import { profileService } from '../services/facade/profileService';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';

export interface DemoUser {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export const DEMO_USERS: DemoUser[] = [
  {
    name: 'Alex Chen',
    email: 'alex.chen@demo.finora.app',
    password: 'Demo123!',
    phone: '+1-555-0101',
  },
  {
    name: 'Sarah Johnson',
    email: 'sarah.johnson@demo.finora.app',
    password: 'Demo123!',
    phone: '+1-555-0102',
  },
  {
    name: 'Michael Rodriguez',
    email: 'michael.rodriguez@demo.finora.app',
    password: 'Demo123!',
    phone: '+1-555-0103',
  },
  {
    name: 'Emily Williams',
    email: 'emily.williams@demo.finora.app',
    password: 'Demo123!',
    phone: '+1-555-0104',
  },
  {
    name: 'David Kim',
    email: 'david.kim@demo.finora.app',
    password: 'Demo123!',
    phone: '+1-555-0105',
  },
];

export interface CreateDemoUsersResult {
  success: boolean;
  message: string;
  createdUsers?: Array<{ name: string; email: string; userId: string }>;
  errors?: Array<{ email: string; error: string }>;
}

/**
 * Create all demo users in Firebase
 * 
 * This function will:
 * 1. Check if demo users already exist
 * 2. Create any missing demo users
 * 3. Return a summary of created/failed users
 * 
 * Note: This only works in development mode for security.
 */
export async function createDemoUsers(): Promise<CreateDemoUsersResult> {
  // Guard: Only allow in development
  if (!__DEV__) {
    return {
      success: false,
      message: 'Demo users can only be created in development mode',
    };
  }

  const createdUsers: Array<{ name: string; email: string; userId: string }> = [];
  const errors: Array<{ email: string; error: string }> = [];

  console.log('🔄 Creating demo users...');

  for (const demoUser of DEMO_USERS) {
    try {
      // Check if user already exists by attempting to sign in
      try {
        const signInResult = await profileService.auth.signIn(demoUser.email, demoUser.password);
        if (signInResult.success && signInResult.user) {
          console.log(`✅ Demo user already exists: ${demoUser.email}`);
          createdUsers.push({
            name: demoUser.name,
            email: demoUser.email,
            userId: signInResult.user.id,
          });
          continue;
        }
      } catch (signInError) {
        // User doesn't exist, continue to create
      }

      // Create new user
      console.log(`🔄 Creating demo user: ${demoUser.name} (${demoUser.email})`);
      const signUpResult = await profileService.auth.signUp(
        demoUser.email,
        demoUser.password,
        demoUser.name,
        {
          phone: demoUser.phone,
          isDemoUser: true,
          isActive: true, // ✅ FIXED: Explicitly set isActive to ensure user is searchable
        }
      );

      if (signUpResult.success && signUpResult.user) {
        console.log(`✅ Created demo user: ${demoUser.name} (${demoUser.email})`);
        createdUsers.push({
          name: demoUser.name,
          email: demoUser.email,
          userId: signUpResult.user.id,
        });

        // Sign out after creating to allow creating next user
        await profileService.auth.signOut();
      } else {
        const errorMsg = signUpResult.error || 'Unknown error';
        console.error(`❌ Failed to create demo user ${demoUser.email}:`, errorMsg);
        errors.push({ email: demoUser.email, error: errorMsg });
      }
    } catch (error: any) {
      const errorMsg = error?.message || 'Unknown error';
      console.error(`❌ Error creating demo user ${demoUser.email}:`, errorMsg);
      errors.push({ email: demoUser.email, error: errorMsg });
    }
  }

  // Sign back in to the original user (if any)
  // This is handled by the app's auth state management

  const success = createdUsers.length > 0;
  const message = errors.length > 0
    ? `Created ${createdUsers.length} demo users, ${errors.length} failed`
    : `Successfully created ${createdUsers.length} demo users`;

  return {
    success,
    message,
    createdUsers: createdUsers.length > 0 ? createdUsers : undefined,
    errors: errors.length > 0 ? errors : undefined,
  };
}

/**
 * Send friend requests from current user to all demo users
 * 
 * This makes it easy to test friend features by automatically
 * sending friend requests to all demo users.
 * 
 * Optionally accepts a map of created user IDs to avoid searching.
 */
export async function sendFriendRequestsToDemoUsers(
  createdUserIds?: Map<string, string> // Map<email, userId>
): Promise<{
  success: boolean;
  message: string;
  sentRequests: number;
  errors: number;
}> {
  if (!__DEV__) {
    return {
      success: false,
      message: 'This function only works in development mode',
      sentRequests: 0,
      errors: 0,
    };
  }

  const currentUser = useProfileStore.getState().currentUser;
  if (!currentUser) {
    return {
      success: false,
      message: 'No current user logged in',
      sentRequests: 0,
      errors: 0,
    };
  }

  const { sendFriendRequest, searchUsers } = useFriendsStore.getState();
  let sentRequests = 0;
  let errors = 0;

  console.log('🔄 Sending friend requests to demo users...');

  for (const demoUser of DEMO_USERS) {
    try {
      let demoUserAccount: { id: string; email: string; name?: string } | null = null;

      // ✅ FIXED: First try to use provided user IDs (faster, more reliable)
      if (createdUserIds?.has(demoUser.email)) {
        const userId = createdUserIds.get(demoUser.email)!;
        // Get user details directly
        try {
          const { communityFriendsOperations } = await import('../features/community/friendsOperations');
          const user = await communityFriendsOperations.getUserById(userId);
          if (user) {
            demoUserAccount = { id: userId, email: demoUser.email, name: demoUser.name };
          }
        } catch (error) {
          console.warn(`⚠️ Could not fetch user ${userId}:`, error);
        }
      }

      // If not found via ID, try searching (with retry and delay for Firestore indexing)
      if (!demoUserAccount) {
        // Wait a bit for Firestore to index new users
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const searchResults = await searchUsers(demoUser.email);
        demoUserAccount = searchResults.find(u => u.email === demoUser.email) || null;

        // If still not found, try searching by name as fallback
        if (!demoUserAccount) {
          const nameSearchResults = await searchUsers(demoUser.name);
          demoUserAccount = nameSearchResults.find(u => 
            u.email === demoUser.email || u.name?.toLowerCase() === demoUser.name.toLowerCase()
          ) || null;
        }
      }

      if (!demoUserAccount) {
        console.warn(`⚠️ Demo user not found: ${demoUser.email}. Make sure demo users are created first.`);
        errors++;
        continue;
      }

      // Check if already friends or request already sent
      const { getFriendshipStatus } = useFriendsStore.getState();
      const status = getFriendshipStatus(demoUserAccount.id);

      if (status.status === 'friends') {
        console.log(`✅ Already friends with: ${demoUser.name}`);
        continue;
      }

      if (status.status === 'pending_sent') {
        console.log(`ℹ️ Friend request already sent to: ${demoUser.name}`);
        continue;
      }

      // Send friend request
      await sendFriendRequest(demoUserAccount.id, `Hi ${demoUser.name}! Adding you as a demo friend for testing.`);
      console.log(`✅ Sent friend request to: ${demoUser.name}`);
      sentRequests++;
    } catch (error: any) {
      console.error(`❌ Failed to send friend request to ${demoUser.email}:`, error);
      errors++;
    }
  }

  return {
    success: sentRequests > 0,
    message: `Sent ${sentRequests} friend requests, ${errors} errors`,
    sentRequests,
    errors,
  };
}

/**
 * Get info about demo users
 */
export function getDemoUsersInfo(): {
  total: number;
  users: Array<{ name: string; email: string }>;
} {
  return {
    total: DEMO_USERS.length,
    users: DEMO_USERS.map(u => ({ name: u.name, email: u.email })),
  };
}

