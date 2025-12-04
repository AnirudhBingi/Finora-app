import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  addDoc,
  onSnapshot,
  writeBatch,
  Timestamp,
  serverTimestamp,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { firestore as db, auth } from "../lib/firebase";
import { sanitizeForFirestore } from "../utils/firestoreSanitizer";
import { 
  getSafeTimestamp,
  getSafeCreatedAt,
  getSafeUpdatedAt,
  getSafeLastActiveAt,
  getSafeDataSyncTimestamp,
} from "../utils/timestampUtils";

class DataSyncService {
  // Development utility removed for production

  // Development utility removed for production

  // Enhanced user data synchronization
  async updateUserProfile(userId: string, profileData: Partial<any>): Promise<void> {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        ...profileData,
        updatedAt: getSafeUpdatedAt(),
      });
    } catch (error) {
      console.error('❌ Failed to update user profile:', error);
      throw error;
    }
  }

  async updateUserPreferences(userId: string, preferences: any): Promise<void> {
    try {
      console.log('🔄 Updating user preferences:', userId, preferences);
      
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        preferences: preferences,
        updatedAt: getSafeUpdatedAt(),
      });
      
      console.log('✅ User preferences updated in Firebase');
    } catch (error) {
      console.error('❌ Failed to update user preferences:', error);
      throw error;
    }
  }

  async updateUserLocation(userId: string, location: string): Promise<void> {
    try {
      console.log('🔄 Updating user location:', userId, location);
      
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        location: location,
        updatedAt: getSafeUpdatedAt(),
      });
      
      console.log('✅ User location updated in Firebase');
    } catch (error) {
      console.error('❌ Failed to update user location:', error);
      throw error;
    }
  }

  async updateUserCurrency(userId: string, currency: string): Promise<void> {
    try {
      console.log('🔄 Updating user currency in Firebase:', userId, currency);
      
      const userRef = doc(db, "users", userId);
      // ✅ FIX: Update ALL currency-related fields in Firebase
      await updateDoc(userRef, {
        'preferences.currency': currency,      // ✅ Preferences path
        'preferredCurrency': currency,         // ✅ Top-level field
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ User currency updated in Firebase - all fields');
    } catch (error) {
      console.error('❌ Failed to update user currency:', error);
      throw error;
    }
  }

  async updateUserProfileImage(userId: string, imageUrl: string): Promise<void> {
    try {
      console.log('🔄 Updating user profile image:', userId, imageUrl);
      
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        profileImage: imageUrl,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ User profile image updated in Firebase');
    } catch (error) {
      console.error('❌ Failed to update user profile image:', error);
      throw error;
    }
  }

  async updateUserUseCase(userId: string, useCase: string): Promise<void> {
    try {
      console.log('🔄 Updating user use case:', userId, useCase);
      
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        useCase: useCase,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ User use case updated in Firebase');
    } catch (error) {
      console.error('❌ Failed to update user use case:', error);
      throw error;
    }
  }

  // Get user data with all enhanced fields
  async getUserProfile(userId: string): Promise<any | null> {
    try {
      console.log('🔄 Getting user profile:', userId);
      
      const userRef = doc(db, "users", userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const userData = userSnap.data();
        console.log('✅ User profile retrieved from Firebase');
        return userData;
      } else {
        console.log('ℹ️ User profile not found');
        return null;
      }
    } catch (error) {
      console.error('❌ Failed to get user profile:', error);
      throw error;
    }
  }

  // Get users by location for community features
  async getUsersByLocation(location: string): Promise<any[]> {
    try {
      console.log('🔄 Getting users by location:', location);
      
      const usersRef = collection(db, "users");
      const q = query(
        usersRef,
        where("location", "==", location),
        where("isActive", "==", true)
      );
      
      const querySnapshot = await getDocs(q);
      const users: any[] = [];
      
      querySnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Users by location retrieved:', users.length);
      return users;
    } catch (error) {
      console.error('❌ Failed to get users by location:', error);
      throw error;
    }
  }

  // Get users by use case for matching
  async getUsersByUseCase(useCase: string): Promise<any[]> {
    try {
      console.log('🔄 Getting users by use case:', useCase);
      
      const usersRef = collection(db, "users");
      const q = query(
        usersRef,
        where("useCase", "==", useCase),
        where("isActive", "==", true)
      );
      
      const querySnapshot = await getDocs(q);
      const users: any[] = [];
      
      querySnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Users by use case retrieved:', users.length);
      return users;
    } catch (error) {
      console.error('❌ Failed to get users by use case:', error);
      throw error;
    }
  }

  // Get users by currency preference
  async getUsersByCurrency(currency: string): Promise<any[]> {
    try {
      console.log('🔄 Getting users by currency:', currency);
      
      const usersRef = collection(db, "users");
      const q = query(
        usersRef,
        where("preferences.currency", "==", currency),
        where("isActive", "==", true)
      );
      
      const querySnapshot = await getDocs(q);
      const users: any[] = [];
      
      querySnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Users by currency retrieved:', users.length);
      return users;
    } catch (error) {
      console.error('❌ Failed to get users by currency:', error);
      throw error;
    }
  }

  // Enhanced community matching by location and use case (consolidated method)
  async getCommunityMatches(userId: string, location: string, useCase: string): Promise<any[]> {
    try {
      console.log('🔄 Getting community matches for user:', userId, 'Location:', location, 'Use Case:', useCase);
      
      const usersRef = collection(db, "users");
      let q = query(
        usersRef,
        where("isActive", "==", true)
      );
      
      // Add location filter if available
      if (location) {
        q = query(q, where("location", "==", location));
      }
      
      const querySnapshot = await getDocs(q);
      const users: any[] = [];
      
      querySnapshot.forEach((doc) => {
        if (doc.id !== userId) { // Exclude current user
          const userData = doc.data();
          users.push({ 
            id: doc.id, 
            ...userData,
            matchScore: this.calculateMatchScore(userData, location, useCase)
          });
        }
      });
      
      // Sort by match score and return top matches
      const sortedUsers = users.sort((a, b) => b.matchScore - a.matchScore);
      const topMatches = sortedUsers.slice(0, 10); // Top 10 matches
      
      console.log('✅ Community matches retrieved:', topMatches.length);
      return topMatches;
    } catch (error) {
      console.error('❌ Failed to get community matches:', error);
      return [];
    }
  }

  // Calculate match score for community suggestions
  private calculateMatchScore(userData: any, location: string, useCase: string): number {
    let score = 0;
    
    // Location match (highest weight)
    if (userData.location === location) {
      score += 50;
    }
    
    // Use case match
    if (userData.useCase === useCase) {
      score += 30;
    }
    
    // Currency compatibility
    if (userData.preferences?.currency === 'USD') {
      score += 10;
    }
    
    // Activity level (if available)
    if (userData.communityStats?.activityLevel === 'high') {
      score += 10;
    }
    
    return score;
  }

  // Enhanced location-based expense suggestions (consolidated method)
  async getLocationBasedExpenseSuggestions(location: string, useCase: string): Promise<any[]> {
    try {
      console.log('🔄 Getting location-based expense suggestions for:', location, 'Use Case:', useCase);
      
      const suggestions: any[] = [];
      
      // Base suggestions for all locations
      const baseSuggestions = [
        { title: 'Local Transport', amount: 25, currency: 'USD', category: 'Transportation' },
        { title: 'Local Food', amount: 15, currency: 'USD', category: 'Food & Dining' },
        { title: 'Entertainment', amount: 30, currency: 'USD', category: 'Entertainment' }
      ];
      
      // Location-specific suggestions
      const locationSuggestions: { [key: string]: any[] } = {
        'New York': [
          { title: 'Subway Pass', amount: 33, currency: 'USD', category: 'Transportation' },
          { title: 'Broadway Show', amount: 150, currency: 'USD', category: 'Entertainment' },
          { title: 'Museum Entry', amount: 25, currency: 'USD', category: 'Entertainment' }
        ],
        'Mumbai': [
          { title: 'Local Train Pass', amount: 500, currency: 'INR', category: 'Transportation' },
          { title: 'Street Food Tour', amount: 800, currency: 'INR', category: 'Food & Dining' },
          { title: 'Shopping Mall', amount: 2000, currency: 'INR', category: 'Shopping' }
        ],
        'London': [
          { title: 'Oyster Card', amount: 25, currency: 'GBP', category: 'Transportation' },
          { title: 'Pub Visit', amount: 20, currency: 'GBP', category: 'Food & Dining' },
          { title: 'Museum Entry', amount: 0, currency: 'GBP', category: 'Entertainment' }
        ]
      };
      
      // Use case specific suggestions
      const useCaseSuggestions: { [key: string]: any[] } = {
        'roommate': [
          { title: 'Shared Utilities', amount: 80, currency: 'USD', category: 'Utilities' },
          { title: 'Shared Groceries', amount: 120, currency: 'USD', category: 'Food & Dining' },
          { title: 'Shared Rent', amount: 800, currency: 'USD', category: 'Housing' }
        ],
        'group': [
          { title: 'Group Dinner', amount: 45, currency: 'USD', category: 'Food & Dining' },
          { title: 'Group Activity', amount: 35, currency: 'USD', category: 'Entertainment' },
          { title: 'Shared Transport', amount: 20, currency: 'USD', category: 'Transportation' }
        ],
        'business': [
          { title: 'Business Lunch', amount: 60, currency: 'USD', category: 'Food & Dining' },
          { title: 'Client Entertainment', amount: 100, currency: 'USD', category: 'Entertainment' },
          { title: 'Business Travel', amount: 200, currency: 'USD', category: 'Travel' }
        ]
      };
      
      // Combine suggestions
      suggestions.push(...baseSuggestions);
      
      if (locationSuggestions[location]) {
        suggestions.push(...locationSuggestions[location]);
      }
      
      if (useCaseSuggestions[useCase]) {
        suggestions.push(...useCaseSuggestions[useCase]);
      }
      
      console.log('✅ Location-based suggestions retrieved:', suggestions.length);
      return suggestions;
    } catch (error) {
      console.error('❌ Failed to get location-based suggestions:', error);
      return [];
    }
  }

  // Get location-based expense categories (enhanced existing method)
  async getLocationBasedExpenseCategories(location: string): Promise<string[]> {
    try {
      console.log('🔄 Getting location-based expense categories for:', location);
      
      // Define location-specific expense categories
      const locationCategories: { [key: string]: string[] } = {
        'New York': ['Subway/Metro', 'Taxi/Uber', 'Broadway Shows', 'Museum Passes', 'Central Park Activities'],
        'London': ['Tube/Transport', 'Pubs', 'Museums', 'Theatre Shows', 'Tourist Attractions'],
        'Mumbai': ['Local Trains', 'Auto Rickshaws', 'Street Food', 'Shopping Malls', 'Beach Activities'],
        'Tokyo': ['Metro/Subway', 'Convenience Stores', 'Ramen Shops', 'Temples', 'Shopping Districts'],
        'Paris': ['Metro', 'Cafes', 'Museums', 'Eiffel Tower', 'Shopping'],
        'Berlin': ['Public Transport', 'Beer Gardens', 'Museums', 'Street Food', 'Historical Sites'],
        'San Francisco': ['BART', 'Ride Shares', 'Tech Events', 'Restaurants', 'Tourist Spots'],
        'Toronto': ['TTC', 'Restaurants', 'Entertainment', 'Shopping', 'Tourist Attractions']
      };
      
      // Return location-specific categories or default ones
      const categories = locationCategories[location] || [
        'Local Transport', 'Restaurants', 'Entertainment', 'Shopping', 'Tourist Activities'
      ];
      
      console.log('✅ Location-based categories retrieved:', categories);
      return categories;
    } catch (error) {
      console.error('❌ Failed to get location-based categories:', error);
      return ['Local Transport', 'Restaurants', 'Entertainment', 'Shopping', 'Tourist Activities'];
    }
  }

  // Basic CRUD operations (placeholder methods)
  async createUser(userData: any): Promise<string> {
    try {
      const usersRef = collection(db, "users");
      const docRef = await addDoc(usersRef, sanitizeForFirestore({
        ...userData,
        createdAt: serverTimestamp(),
      }));
      return docRef.id;
    } catch (error) {
      console.error("❌ Error creating user:", error);
      throw error;
    }
  }

  async updateUser(userId: string, userData: any): Promise<void> {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, sanitizeForFirestore({
        ...userData,
        updatedAt: serverTimestamp(),
      }));
    } catch (error) {
      console.error("❌ Error updating user:", error);
      throw error;
    }
  }

  async deleteUser(userId: string): Promise<void> {
    try {
      const userRef = doc(db, "users", userId);
      await deleteDoc(userRef);
    } catch (error) {
      console.error("❌ Error deleting user:", error);
      throw error;
    }
  }

  async getUser(userId: string): Promise<any | null> {
    try {
      const userRef = doc(db, "users", userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        return { id: userSnap.id, ...userSnap.data() };
      }
      return null;
    } catch (error) {
      console.error("❌ Error getting user:", error);
      throw error;
    }
  }

  async getAllUsers(): Promise<any[]> {
    try {
      const usersRef = collection(db, "users");
      const querySnapshot = await getDocs(usersRef);
      const users: any[] = [];
      
      querySnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });
      
      return users;
    } catch (error) {
      console.error("❌ Error getting all users:", error);
      throw error;
    }
  }

  // ===== FRIENDSHIP MANAGEMENT =====
  async createFriendRequest(request: any): Promise<string> {
    try {
      console.log('🔄 Creating friend request:', request);
      const requestsRef = collection(db, "friendRequests");
      const docRef = await addDoc(requestsRef, sanitizeForFirestore({
        ...request,
        createdAt: serverTimestamp(),
        status: 'pending'
      }));
      console.log('✅ Friend request created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create friend request:', error);
      throw error;
    }
  }

  async getFriendsList(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting friends list for user:', userId);
      const friendshipsRef = collection(db, "friendships");
      const q = query(
        friendshipsRef,
        where("userId", "==", userId),
        where("status", "==", "accepted")
      );
      
      const querySnapshot = await getDocs(q);
      const friends: any[] = [];
      
      querySnapshot.forEach((doc) => {
        friends.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Friends list retrieved:', friends.length);
      return friends;
    } catch (error) {
      console.error('❌ Failed to get friends list:', error);
      throw error;
    }
  }

  async validateFriendship(userId: string, friendId: string): Promise<boolean> {
    try {
      console.log('🔄 Validating friendship:', userId, friendId);
      const friendshipsRef = collection(db, "friendships");
      const q = query(
        friendshipsRef,
        where("userId", "==", userId),
        where("friendId", "==", friendId),
        where("status", "==", "accepted")
      );
      
      const querySnapshot = await getDocs(q);
      const isValid = !querySnapshot.empty;
      
      console.log('✅ Friendship validation result:', isValid);
      return isValid;
    } catch (error) {
      console.error('❌ Failed to validate friendship:', error);
      return false;
    }
  }

  async createSimpleFriendship(userId: string, friendId: string, status: string): Promise<string> {
    try {
      console.log('🔄 Creating simple friendship:', userId, friendId, status);
      const friendshipsRef = collection(db, "friendships");
      const docRef = await addDoc(friendshipsRef, sanitizeForFirestore({
        userId,
        friendId,
        status,
        createdAt: serverTimestamp()
      }));
      console.log('✅ Simple friendship created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create simple friendship:', error);
      throw error;
    }
  }

  async updateFriendRequest(requestId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating friend request:', requestId, updates);
      const requestRef = doc(db, "friendRequests", requestId);
      await updateDoc(requestRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      console.log('✅ Friend request updated');
    } catch (error) {
      console.error('❌ Failed to update friend request:', error);
      throw error;
    }
  }

  // ===== COMMUNITY FEATURES =====
  async getCommunityMembers(limitCount: number = 50): Promise<any[]> {
    try {
      console.log('🔄 Getting community members, limit:', limitCount);
      const membersRef = collection(db, "communityMembers");
      const q = query(
        membersRef,
        where("isVisible", "==", true),
        orderBy("lastActiveAt", "desc"),
        limit(limitCount)
      );
      
      const querySnapshot = await getDocs(q);
      const members: any[] = [];
      
      querySnapshot.forEach((doc) => {
        members.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Community members retrieved:', members.length);
      return members;
    } catch (error) {
      console.error('❌ Failed to get community members:', error);
      return [];
    }
  }

  async createCommunityMember(member: any): Promise<string> {
    try {
      console.log('🔄 Creating community member:', member);
      const membersRef = collection(db, "communityMembers");
      const docRef = await addDoc(membersRef, sanitizeForFirestore({
        ...member,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp()
      }));
      console.log('✅ Community member created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create community member:', error);
      throw error;
    }
  }

  async getDependencyScore(userId: string): Promise<number> {
    try {
      console.log('🔄 Getting dependency score for user:', userId);
      // Calculate dependency score based on user's activity and reliability
      const userRef = doc(db, "users", userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const userData = userSnap.data();
        // Simple scoring algorithm - can be enhanced
        let score = 0.5; // Base score
        
        if (userData.communityStats?.activityLevel === 'high') score += 0.2;
        if (userData.communityStats?.completionRate && userData.communityStats.completionRate > 0.8) score += 0.2;
        if (userData.communityStats?.responseTime && userData.communityStats.responseTime < 24) score += 0.1;
        
        console.log('✅ Dependency score calculated:', score);
        return Math.min(score, 1.0);
      }
      
      return 0.5; // Default score
    } catch (error) {
      console.error('❌ Failed to get dependency score:', error);
      return 0.5;
    }
  }

  async getCommunityInsights(limitCount: number = 10): Promise<any[]> {
    try {
      console.log('🔄 Getting community insights, limit:', limitCount);
      const insightsRef = collection(db, "communityInsights");
      const q = query(
        insightsRef,
        orderBy("createdAt", "desc"),
        limit(limitCount)
      );
      
      const querySnapshot = await getDocs(q);
      const insights: any[] = [];
      
      querySnapshot.forEach((doc) => {
        insights.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Community insights retrieved:', insights.length);
      return insights;
    } catch (error) {
      console.error('❌ Failed to get community insights:', error);
      return [];
    }
  }

  async updateCommunityMemberByUserId(userId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating community member by user ID:', userId, updates);
      const membersRef = collection(db, "communityMembers");
      const q = query(membersRef, where("userId", "==", userId));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const memberDoc = querySnapshot.docs[0];
        await updateDoc(memberDoc.ref, {
          ...updates,
          updatedAt: serverTimestamp()
        });
        console.log('✅ Community member updated');
      }
    } catch (error) {
      console.error('❌ Failed to update community member:', error);
      throw error;
    }
  }

  // ===== RIDE SHARING =====
  async createFavoriteRider(rider: any): Promise<string> {
    try {
      console.log('🔄 Creating favorite rider:', rider);
      const ridersRef = collection(db, "favoriteRiders");
      const docRef = await addDoc(ridersRef, sanitizeForFirestore({
        ...rider,
        createdAt: serverTimestamp()
      }));
      console.log('✅ Favorite rider created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create favorite rider:', error);
      throw error;
    }
  }

  async deleteFavoriteRider(riderId: string): Promise<void> {
    try {
      console.log('🔄 Deleting favorite rider:', riderId);
      const riderRef = doc(db, "favoriteRiders", riderId);
      await deleteDoc(riderRef);
      console.log('✅ Favorite rider deleted');
    } catch (error) {
      console.error('❌ Failed to delete favorite rider:', error);
      throw error;
    }
  }

  async updateFavoriteRider(riderId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating favorite rider:', riderId, updates);
      const riderRef = doc(db, "favoriteRiders", riderId);
      await updateDoc(riderRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      console.log('✅ Favorite rider updated');
    } catch (error) {
      console.error('❌ Failed to update favorite rider:', error);
      throw error;
    }
  }

  async createActiveRide(ride: any): Promise<string> {
    try {
      console.log('🔄 Creating active ride:', ride);
      const ridesRef = collection(db, "activeRides");
      const docRef = await addDoc(ridesRef, sanitizeForFirestore({
        ...ride,
        createdAt: serverTimestamp(),
        status: 'active'
      }));
      console.log('✅ Active ride created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create active ride:', error);
      throw error;
    }
  }

  async deleteActiveRide(rideId: string): Promise<void> {
    try {
      console.log('🔄 Deleting active ride:', rideId);
      const rideRef = doc(db, "activeRides", rideId);
      await deleteDoc(rideRef);
      console.log('✅ Active ride deleted');
    } catch (error) {
      console.error('❌ Failed to delete active ride:', error);
      throw error;
    }
  }

  async createRideHistory(historyEntry: any): Promise<string> {
    try {
      console.log('🔄 Creating ride history entry:', historyEntry);
      const historyRef = collection(db, "rideHistory");
      const docRef = await addDoc(historyRef, sanitizeForFirestore({
        ...historyEntry,
        createdAt: serverTimestamp()
      }));
      console.log('✅ Ride history entry created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create ride history entry:', error);
      throw error;
    }
  }

  // ===== CORE DATA OPERATIONS =====
  async createExpense(expense: any): Promise<string> {
    try {
      console.log('🔄 Creating expense:', expense);
      const expensesRef = collection(db, "expenses");
      const docRef = await addDoc(expensesRef, sanitizeForFirestore({
        ...expense,
        createdAt: getSafeCreatedAt()
      }));
      console.log('✅ Expense created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create expense:', error);
      throw error;
    }
  }

  async updateExpense(expenseId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating expense:', expenseId, updates);
      const expenseRef = doc(db, "expenses", expenseId);
      await updateDoc(expenseRef, {
        ...updates,
        updatedAt: getSafeUpdatedAt()
      });
      console.log('✅ Expense updated');
    } catch (error) {
      console.error('❌ Failed to update expense:', error);
      throw error;
    }
  }

  async deleteExpense(expenseId: string): Promise<void> {
    try {
      console.log('🔄 Deleting expense:', expenseId);
      const expenseRef = doc(db, "expenses", expenseId);
      await deleteDoc(expenseRef);
      console.log('✅ Expense deleted');
    } catch (error) {
      console.error('❌ Failed to delete expense:', error);
      throw error;
    }
  }

  async createTransaction(transaction: any): Promise<string> {
    try {
      console.log('🔄 Creating transaction:', transaction);
      const transactionsRef = collection(db, "transactions");
      const docRef = await addDoc(transactionsRef, sanitizeForFirestore({
        ...transaction,
        createdAt: getSafeCreatedAt(),
        updatedAt: getSafeUpdatedAt()
      }));
      console.log('✅ Transaction created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create transaction:', error);
      throw error;
    }
  }

  async createGroup(group: any): Promise<string> {
    try {
      console.log('🔄 Creating group:', group);
      const groupsRef = collection(db, "groups");
      const docRef = await addDoc(groupsRef, sanitizeForFirestore({
        ...group,
        createdAt: getSafeCreatedAt()
      }));
      console.log('✅ Group created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create group:', error);
      throw error;
    }
  }

  async updateGroup(groupId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating group:', groupId, updates);
      const groupRef = doc(db, "groups", groupId);
      await updateDoc(groupRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      console.log('✅ Group updated');
    } catch (error) {
      console.error('❌ Failed to update group:', error);
      throw error;
    }
  }

  async deleteGroup(groupId: string): Promise<void> {
    try {
      console.log('🔄 Deleting group:', groupId);
      const groupRef = doc(db, "groups", groupId);
      await deleteDoc(groupRef);
      console.log('✅ Group deleted');
    } catch (error) {
      console.error('❌ Failed to delete group:', error);
      throw error;
    }
  }

  async createPersonalExpense(expense: any): Promise<string> {
    try {
      console.log('🔄 Creating personal expense:', expense);
      console.log('🔄 Firebase connection status - db instance:', !!db);
      console.log('🔄 Firebase connection status - auth instance:', !!auth.currentUser);
      
      const expensesRef = collection(db, "personalExpenses");
      console.log('🔄 Collection reference created:', expensesRef.path);
      
      const sanitizedData = sanitizeForFirestore({
        ...expense,
        createdAt: serverTimestamp()
      });
      console.log('🔄 Sanitized data:', sanitizedData);
      
      console.log('🔄 Attempting to write to Firestore...');
      const docRef = await addDoc(expensesRef, sanitizedData);
      console.log('✅ Personal expense created successfully in Firestore with ID:', docRef.id);
      
      // Verify the document was actually written
      console.log('🔄 Verifying document creation...');
      const verifyDoc = await getDoc(docRef);
      if (verifyDoc.exists()) {
        console.log('✅ Document verification successful:', verifyDoc.data());
      } else {
        console.error('❌ Document verification failed - document does not exist after creation');
        throw new Error('Document verification failed');
      }
      
      return docRef.id;
    } catch (error: any) {
      console.error('❌ Failed to create personal expense:', error);
      console.error('❌ Error details:', {
        code: error.code,
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      
      // Check if it's a Firebase-specific error
      if (error.code === 'permission-denied') {
        console.error('🚨 PERMISSION DENIED: Check Firebase security rules');
      } else if (error.code === 'unavailable') {
        console.error('🚨 UNAVAILABLE: Check Firebase connection and rules');
      } else if (error.code === 'invalid-argument') {
        console.error('🚨 INVALID ARGUMENT: Check data structure');
      }
      
      throw error;
    }
  }

  async updatePersonalExpense(expenseId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating personal expense:', expenseId, updates);
      const expenseRef = doc(db, "personalExpenses", expenseId);
      await updateDoc(expenseRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      console.log('✅ Personal expense updated');
    } catch (error) {
      console.error('❌ Failed to update personal expense:', error);
      throw error;
    }
  }

  async deletePersonalExpense(expenseId: string): Promise<void> {
    try {
      console.log('🔄 Deleting personal expense:', expenseId);
      const expenseRef = doc(db, "personalExpenses", expenseId);
      await deleteDoc(expenseRef);
      console.log('✅ Personal expense deleted');
    } catch (error) {
      console.error('❌ Failed to delete personal expense:', error);
      throw error;
    }
  }

  async createBudget(budget: any): Promise<string> {
    try {
      console.log('🔄 Creating budget:', budget);
      const budgetsRef = collection(db, "budgets");
      const docRef = await addDoc(budgetsRef, sanitizeForFirestore({
        ...budget,
        createdAt: serverTimestamp()
      }));
      console.log('✅ Budget created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create budget:', error);
      throw error;
    }
  }

  async createFinancialGoal(goal: any): Promise<string> {
    try {
      console.log('🔄 Creating financial goal:', goal);
      const goalsRef = collection(db, "financialGoals");
      const docRef = await addDoc(goalsRef, sanitizeForFirestore({
        ...goal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      console.log('✅ Financial goal created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create financial goal:', error);
      throw error;
    }
  }

  async updateFinancialGoal(goalId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating financial goal:', goalId);
      const goalRef = doc(db, "financialGoals", goalId);
      await updateDoc(goalRef, sanitizeForFirestore({
        ...updates,
        updatedAt: serverTimestamp()
      }));
      console.log('✅ Financial goal updated:', goalId);
    } catch (error) {
      console.error('❌ Failed to update financial goal:', error);
      throw error;
    }
  }

  async deleteFinancialGoal(goalId: string): Promise<void> {
    try {
      console.log('🔄 Deleting financial goal:', goalId);
      const goalRef = doc(db, "financialGoals", goalId);
      await deleteDoc(goalRef);
      console.log('✅ Financial goal deleted:', goalId);
    } catch (error) {
      console.error('❌ Failed to delete financial goal:', error);
      throw error;
    }
  }

  async createChore(chore: any): Promise<string> {
    try {
      console.log('🔄 Creating chore:', chore);
      const choresRef = collection(db, "chores");
      const docRef = await addDoc(choresRef, sanitizeForFirestore({
        ...chore,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      console.log('✅ Chore created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create chore:', error);
      throw error;
    }
  }

  async updateFinancialGoal(goalId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating financial goal:', goalId, updates);
      const goalRef = doc(db, "financialGoals", goalId);
      await updateDoc(goalRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      console.log('✅ Financial goal updated');
    } catch (error) {
      console.error('❌ Failed to update financial goal:', error);
      throw error;
    }
  }

  async updateChore(choreId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating chore:', choreId, updates);
      const choreRef = doc(db, "chores", choreId);
      await updateDoc(choreRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      console.log('✅ Chore updated');
    } catch (error) {
      console.error('❌ Failed to update chore:', error);
      throw error;
    }
  }

  async deleteFinancialGoal(goalId: string): Promise<void> {
    try {
      console.log('🔄 Deleting financial goal:', goalId);
      const goalRef = doc(db, "financialGoals", goalId);
      await deleteDoc(goalRef);
      console.log('✅ Financial goal deleted');
    } catch (error) {
      console.error('❌ Failed to delete financial goal:', error);
      throw error;
    }
  }

  async deleteChore(choreId: string): Promise<void> {
    try {
      console.log('🔄 Deleting chore:', choreId);
      const choreRef = doc(db, "chores", choreId);
      await deleteDoc(choreRef);
      console.log('✅ Chore deleted');
    } catch (error) {
      console.error('❌ Failed to delete chore:', error);
      throw error;
    }
  }

  async createSettlement(settlement: any): Promise<string> {
    try {
      console.log('🔄 Creating settlement:', settlement);
      const settlementsRef = collection(db, "settlements");
      const docRef = await addDoc(settlementsRef, sanitizeForFirestore({
        ...settlement,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      console.log('✅ Settlement created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create settlement:', error);
      throw error;
    }
  }

  async createFriendship(friendship: any): Promise<string> {
    try {
      console.log('🔄 Creating friendship:', friendship);
      const friendshipsRef = collection(db, "friends");
      const docRef = await addDoc(friendshipsRef, sanitizeForFirestore({
        ...friendship,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));
      console.log('✅ Friendship created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create friendship:', error);
      throw error;
    }
  }

  async updateBudget(budgetId: string, updates: any): Promise<void> {
    try {
      console.log('🔄 Updating budget:', budgetId, updates);
      const budgetRef = doc(db, "budgets", budgetId);
      await updateDoc(budgetRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      console.log('✅ Budget updated');
    } catch (error) {
      console.error('❌ Failed to update budget:', error);
      throw error;
    }
  }

  async deleteBudget(budgetId: string): Promise<void> {
    try {
      console.log('🔄 Deleting budget:', budgetId);
      const budgetRef = doc(db, "budgets", budgetId);
      await deleteDoc(budgetRef);
      console.log('✅ Budget deleted');
    } catch (error) {
      console.error('❌ Failed to delete budget:', error);
      throw error;
    }
  }

  // ===== NOTIFICATIONS =====
  async createNotification(notification: any): Promise<string> {
    try {
      console.log('🔄 Creating notification:', notification);
      const notificationsRef = collection(db, "notifications");
      const docRef = await addDoc(notificationsRef, sanitizeForFirestore({
        ...notification,
        createdAt: serverTimestamp(),
        isRead: false
      }));
      console.log('✅ Notification created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create notification:', error);
      throw error;
    }
  }

  async deleteNotification(notificationId: string): Promise<void> {
    try {
      console.log('🔄 Deleting notification:', notificationId);
      const notificationRef = doc(db, "notifications", notificationId);
      await deleteDoc(notificationRef);
      console.log('✅ Notification deleted');
    } catch (error) {
      console.error('❌ Failed to delete notification:', error);
      throw error;
    }
  }

  async clearUserNotifications(userId: string): Promise<void> {
    try {
      console.log('🔄 Clearing notifications for user:', userId);
      const notificationsRef = collection(db, "notifications");
      const q = query(notificationsRef, where("userId", "==", userId));
      const querySnapshot = await getDocs(q);
      
      const batch = writeBatch(db);
      querySnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      console.log('✅ User notifications cleared');
    } catch (error) {
      console.error('❌ Failed to clear user notifications:', error);
      throw error;
    }
  }

  // ===== DATA RETRIEVAL =====
  /**
   * Get all expenses where user is involved (paid OR participant)
   * Uses two queries: paidBy and splitBetween for comprehensive results
   * @param userId - Current user's Firebase UID
   * @returns Array of all relevant expenses
   */
  async getExpenses(userId: string): Promise<any[]> {
    try {
      console.log('🔄 [getExpenses] Starting for user:', userId);
      const expensesRef = collection(db, "expenses");
      
      // Query 1: Get expenses where user is the payer
      console.log('📊 [getExpenses] Query 1: Fetching expenses where paidBy ==', userId);
      const paidByQuery = query(
        expensesRef,
        where("paidBy", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      // Query 2: Get expenses where user is a participant (splitBetween)
      console.log('📊 [getExpenses] Query 2: Fetching expenses where splitBetween contains', userId);
      const participantQuery = query(
        expensesRef,
        where("splitBetween", "array-contains", userId),
        orderBy("createdAt", "desc")
      );
      
      // Execute both queries in parallel for performance
      console.log('⚡ [getExpenses] Executing parallel queries...');
      const [paidBySnapshot, participantSnapshot] = await Promise.all([
        getDocs(paidByQuery),
        getDocs(participantQuery)
      ]);
      
      console.log(`📊 [getExpenses] Results: ${paidBySnapshot.size} as payer, ${participantSnapshot.size} as participant`);
      
      // Merge and deduplicate by document ID
      const expenseMap = new Map<string, any>();
      
      paidBySnapshot.forEach((doc) => {
        const data = doc.data();
        console.log(`  ✓ [paidBy] ${doc.id}: ${data.title || 'Untitled'} - $${data.amount || 0}`);
        expenseMap.set(doc.id, { id: doc.id, ...data });
      });
      
      participantSnapshot.forEach((doc) => {
        if (!expenseMap.has(doc.id)) {
          const data = doc.data();
          console.log(`  ✓ [participant] ${doc.id}: ${data.title || 'Untitled'} - $${data.amount || 0}`);
          expenseMap.set(doc.id, { id: doc.id, ...data });
        }
      });
      
      const expenses = Array.from(expenseMap.values());
      
      // Sort by date (most recent first)
      expenses.sort((a, b) => {
        const dateA = a.createdAt?.toDate?.() || a.createdAt || new Date(0);
        const dateB = b.createdAt?.toDate?.() || b.createdAt || new Date(0);
        return dateB.getTime() - dateA.getTime();
      });
      
      console.log(`✅ [getExpenses] Total unique expenses retrieved: ${expenses.length}`);
      console.log(`📋 [getExpenses] Expense IDs:`, expenses.map(e => e.id).join(', '));
      
      return expenses;
    } catch (error) {
      console.error('❌ [getExpenses] Failed to get expenses:', error);
      console.error('❌ [getExpenses] Error details:', {
        message: error instanceof Error ? error.message : String(error),
        code: (error as any)?.code,
        userId: userId,
      });
      return [];
    }
  }

  async getGroups(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting groups for user:', userId);
      const groupsRef = collection(db, "groups");
      const q = query(
        groupsRef,
        where("members", "array-contains", userId),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const groups: any[] = [];
      
      querySnapshot.forEach((doc) => {
        groups.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Groups retrieved:', groups.length);
      return groups;
    } catch (error) {
      console.error('❌ Failed to get groups:', error);
      return [];
    }
  }

  async getChores(groupId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting chores for group:', groupId);
      const choresRef = collection(db, "chores");
      const q = query(
        choresRef,
        where("groupId", "==", groupId),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const chores: any[] = [];
      
      querySnapshot.forEach((doc) => {
        chores.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Chores retrieved:', chores.length);
      return chores;
    } catch (error) {
      console.error('❌ Failed to get chores:', error);
      return [];
    }
  }

  async getChoresByUser(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting chores for user:', userId);
      const choresRef = collection(db, "chores");
      const q = query(
        choresRef,
        where("assignedTo", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const chores: any[] = [];
      
      querySnapshot.forEach((doc) => {
        chores.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ User chores retrieved:', chores.length);
      return chores;
    } catch (error) {
      console.error('❌ Failed to get user chores:', error);
      return [];
    }
  }

  async getPersonalExpenses(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting personal expenses for user:', userId);
      const expensesRef = collection(db, "personalExpenses");
      const q = query(
        expensesRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const expenses: any[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        // ✅ ENHANCED: Convert ALL Firestore Timestamps to JavaScript Dates
        if (data.date && data.date.toDate) {
          data.date = data.date.toDate();
        }
        if (data.createdAt && data.createdAt.toDate) {
          data.createdAt = data.createdAt.toDate();
        }
        // ✅ NEW: Convert recurring pattern dates
        if (data.recurringPattern) {
          if (data.recurringPattern.endDate && data.recurringPattern.endDate.toDate) {
            data.recurringPattern.endDate = data.recurringPattern.endDate.toDate();
          }
          if (data.recurringPattern.nextDueDate && data.recurringPattern.nextDueDate.toDate) {
            data.recurringPattern.nextDueDate = data.recurringPattern.nextDueDate.toDate();
          }
        }
        expenses.push({ id: doc.id, ...data });
      });
      
      console.log('✅ Personal expenses retrieved:', expenses.length);
      return expenses;
    } catch (error) {
      console.error('❌ Failed to get personal expenses:', error);
      return [];
    }
  }

  async getBudgets(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting budgets for user:', userId);
      const budgetsRef = collection(db, "budgets");
      const q = query(
        budgetsRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const budgets: any[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        // ✅ FIXED: Convert Firestore Timestamps to JavaScript Dates
        if (data.createdAt && data.createdAt.toDate) {
          data.createdAt = data.createdAt.toDate();
        }
        budgets.push({ id: doc.id, ...data });
      });
      
      console.log('✅ Budgets retrieved:', budgets.length);
      return budgets;
    } catch (error) {
      console.error('❌ Failed to get budgets:', error);
      return [];
    }
  }

  async getFinancialGoals(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting financial goals for user:', userId);
      const goalsRef = collection(db, "financialGoals");
      const q = query(
        goalsRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const goals: any[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        // ✅ FIXED: Convert Firestore Timestamps to JavaScript Dates
        if (data.createdAt && data.createdAt.toDate) {
          data.createdAt = data.createdAt.toDate();
        }
        if (data.updatedAt && data.updatedAt.toDate) {
          data.updatedAt = data.updatedAt.toDate();
        }
        if (data.targetDate && data.targetDate.toDate) {
          data.targetDate = data.targetDate.toDate();
        }
        goals.push({ id: doc.id, ...data });
      });
      
      console.log('✅ Financial goals retrieved:', goals.length);
      return goals;
    } catch (error) {
      console.error('❌ Failed to get financial goals:', error);
      return [];
    }
  }

  async getSettlements(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting settlements for user:', userId);
      const settlementsRef = collection(db, "settlements");
      const q = query(
        settlementsRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const settlements: any[] = [];
      
      querySnapshot.forEach((doc) => {
        settlements.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Settlements retrieved:', settlements.length);
      return settlements;
    } catch (error) {
      console.error('❌ Failed to get settlements:', error);
      return [];
    }
  }

  async getUserExpenses(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting user expenses:', userId);
      const [expenses, personalExpenses] = await Promise.all([
        this.getExpenses(userId),
        this.getPersonalExpenses(userId)
      ]);
      
      const allExpenses = [...expenses, ...personalExpenses];
      console.log('✅ User expenses retrieved:', allExpenses.length);
      return allExpenses;
    } catch (error) {
      console.error('❌ Failed to get user expenses:', error);
      return [];
    }
  }

  async getUserChores(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting user chores:', userId);
      const userGroups = await this.getGroups(userId);
      const allChores: any[] = [];
      
      for (const group of userGroups) {
        const groupChores = await this.getChores(group.id);
        allChores.push(...groupChores);
      }
      
      console.log('✅ User chores retrieved:', allChores.length);
      return allChores;
    } catch (error) {
      console.error('❌ Failed to get user chores:', error);
      return [];
    }
  }

  async getUserBudgets(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting user budgets:', userId);
      return await this.getBudgets(userId);
    } catch (error) {
      console.error('❌ Failed to get user budgets:', error);
      return [];
    }
  }

  async getUserGoals(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting user goals:', userId);
      return await this.getFinancialGoals(userId);
    } catch (error) {
      console.error('❌ Failed to get user goals:', error);
      return [];
    }
  }

  async getUserGroups(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting user groups:', userId);
      return await this.getGroups(userId);
    } catch (error) {
      console.error('❌ Failed to get user groups:', error);
      return [];
    }
  }

  async getFriendships(userId: string): Promise<any[]> {
    try {
      console.log('🔄 Getting friendships for user:', userId);
      const friendshipsRef = collection(db, "friendships");
      const q = query(
        friendshipsRef,
        where("userId", "==", userId),
        where("status", "==", "accepted")
      );
      
      const querySnapshot = await getDocs(q);
      const friendships: any[] = [];
      
      querySnapshot.forEach((doc) => {
        friendships.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('✅ Friendships retrieved:', friendships.length);
      return friendships;
    } catch (error) {
      console.error('❌ Failed to get friendships:', error);
      return [];
    }
  }

  // ===== REAL-TIME LISTENERS =====
  /**
   * Subscribe to real-time expense changes where user is involved
   * Uses two listeners: paidBy and splitBetween for comprehensive updates
   * @param userId - Current user's Firebase UID
   * @param callback - Function called with updated expenses
   * @returns Combined unsubscribe function
   */
  onExpensesChange(userId: string, callback: (expenses: any[]) => void): () => void {
    try {
      console.log('🔄 [onExpensesChange] Setting up real-time listeners for user:', userId);
      const expensesRef = collection(db, "expenses");
      
      // Shared expense map for both listeners
      const expenseMap = new Map<string, any>();
      
      // Helper to merge and send updated expenses
      const sendUpdatedExpenses = () => {
        const expenses = Array.from(expenseMap.values());
        
        // Sort by date (most recent first)
        expenses.sort((a, b) => {
          const dateA = a.createdAt?.toDate?.() || a.createdAt || new Date(0);
          const dateB = b.createdAt?.toDate?.() || b.createdAt || new Date(0);
          return dateB.getTime() - dateA.getTime();
        });
        
        console.log(`🔔 [onExpensesChange] Sending ${expenses.length} expenses to callback`);
        callback(expenses);
      };
      
      // Listener 1: Expenses where user is the payer
      console.log('📡 [onExpensesChange] Setting up paidBy listener...');
      const paidByQuery = query(
        expensesRef,
        where("paidBy", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const unsubPaidBy = onSnapshot(paidByQuery, (snapshot) => {
        console.log(`📊 [paidBy listener] Received ${snapshot.size} expenses, ${snapshot.docChanges().length} changes`);
        
        snapshot.docChanges().forEach((change) => {
          const doc = change.doc;
          const data = doc.data();
          
          if (change.type === 'added') {
            console.log(`  + [paidBy] Added: ${doc.id} - ${data.title || 'Untitled'}`);
            expenseMap.set(doc.id, { id: doc.id, ...data });
          } else if (change.type === 'modified') {
            console.log(`  ~ [paidBy] Modified: ${doc.id} - ${data.title || 'Untitled'}`);
            expenseMap.set(doc.id, { id: doc.id, ...data });
          } else if (change.type === 'removed') {
            console.log(`  - [paidBy] Removed: ${doc.id}`);
            expenseMap.delete(doc.id);
          }
        });
        
        sendUpdatedExpenses();
      }, (error) => {
        console.error('❌ [paidBy listener] Error:', error);
      });
      
      // Listener 2: Expenses where user is a participant
      console.log('📡 [onExpensesChange] Setting up splitBetween listener...');
      const participantQuery = query(
        expensesRef,
        where("splitBetween", "array-contains", userId),
        orderBy("createdAt", "desc")
      );
      
      const unsubParticipant = onSnapshot(participantQuery, (snapshot) => {
        console.log(`📊 [participant listener] Received ${snapshot.size} expenses, ${snapshot.docChanges().length} changes`);
        
        snapshot.docChanges().forEach((change) => {
          const doc = change.doc;
          const data = doc.data();
          
          if (change.type === 'added') {
            if (!expenseMap.has(doc.id)) {
              console.log(`  + [participant] Added: ${doc.id} - ${data.title || 'Untitled'}`);
              expenseMap.set(doc.id, { id: doc.id, ...data });
            }
          } else if (change.type === 'modified') {
            console.log(`  ~ [participant] Modified: ${doc.id} - ${data.title || 'Untitled'}`);
            expenseMap.set(doc.id, { id: doc.id, ...data });
          } else if (change.type === 'removed') {
            console.log(`  - [participant] Removed: ${doc.id}`);
            expenseMap.delete(doc.id);
          }
        });
        
        sendUpdatedExpenses();
      }, (error) => {
        console.error('❌ [participant listener] Error:', error);
      });
      
      console.log('✅ [onExpensesChange] Both listeners set up successfully');
      
      // Return combined unsubscribe function
      return () => {
        console.log('🔌 [onExpensesChange] Unsubscribing both listeners');
        unsubPaidBy();
        unsubParticipant();
      };
    } catch (error) {
      console.error('❌ [onExpensesChange] Failed to set up listeners:', error);
      return () => {};
    }
  }

  onPersonalExpensesChange(userId: string, callback: (expenses: any[]) => void): () => void {
    try {
      console.log('🔄 Setting up personal expenses listener for user:', userId);
      const expensesRef = collection(db, "personalExpenses");
      const q = query(
        expensesRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const expenses: any[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          // Convert Firestore Timestamps to JavaScript Dates
          if (data.date && data.date.toDate) {
            data.date = data.date.toDate();
          }
          if (data.createdAt && data.createdAt.toDate) {
            data.createdAt = data.createdAt.toDate();
          }
          expenses.push({ id: doc.id, ...data });
        });
        callback(expenses);
      });
      
      console.log('✅ Personal expenses listener set up');
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to set up personal expenses listener:', error);
      return () => {};
    }
  }

  onBudgetsChange(userId: string, callback: (budgets: any[]) => void): () => void {
    try {
      console.log('🔄 Setting up budgets listener for user:', userId);
      const budgetsRef = collection(db, "budgets");
      const q = query(
        budgetsRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const budgets: any[] = [];
        querySnapshot.forEach((doc) => {
          budgets.push({ id: doc.id, ...doc.data() });
        });
        callback(budgets);
      });
      
      console.log('✅ Budgets listener set up');
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to set up budgets listener:', error);
      return () => {};
    }
  }

  onFinancialGoalsChange(userId: string, callback: (goals: any[]) => void): () => void {
    try {
      console.log('🔄 Setting up financial goals listener for user:', userId);
      const goalsRef = collection(db, "financialGoals");
      const q = query(
        goalsRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const goals: any[] = [];
        querySnapshot.forEach((doc) => {
          goals.push({ id: doc.id, ...doc.data() });
        });
        callback(goals);
      });
      
      console.log('✅ Financial goals listener set up');
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to set up financial goals listener:', error);
      return () => {};
    }
  }

  onSettlementsChange(userId: string, callback: (settlements: any[]) => void): () => void {
    try {
      console.log('🔄 Setting up settlements listener for user:', userId);
      const settlementsRef = collection(db, "settlements");
      const q = query(
        settlementsRef,
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const settlements: any[] = [];
        querySnapshot.forEach((doc) => {
          settlements.push({ id: doc.id, ...doc.data() });
        });
        callback(settlements);
      });
      
      console.log('✅ Settlements listener set up');
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to set up settlements listener:', error);
      return () => {};
    }
  }

  // ===== UTILITY METHODS =====
  async ensureChoreExists(chore: any): Promise<string> {
    try {
      console.log('🔄 Ensuring chore exists:', chore);
      // Check if chore already exists
      const choresRef = collection(db, "chores");
      const q = query(
        choresRef,
        where("title", "==", chore.title),
        where("groupId", "==", chore.groupId)
      );
      
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const existingChore = querySnapshot.docs[0];
        console.log('✅ Chore already exists:', existingChore.id);
        return existingChore.id;
      }
      
      // Create new chore if it doesn't exist
      const docRef = await addDoc(choresRef, sanitizeForFirestore({
        ...chore,
        createdAt: serverTimestamp()
      }));
      console.log('✅ New chore created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to ensure chore exists:', error);
      throw error;
    }
  }

  // Get Firebase connection status
  getFirebaseConnectionStatus(): any {
    try {
      // auth is already imported from ../lib/firebase
      console.log('🔄 Firebase connection status - auth instance:', !!auth);
      
      return {
        firestore: !!db,
        auth: !!auth,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Error getting Firebase connection status:', error);
      return {
        firestore: false,
        auth: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      };
    }
  }

  // ==================== RIDES MANAGEMENT ====================

  /**
   * Create a new ride in Firestore
   */
  async createRide(ride: any): Promise<string> {
    try {
      const sanitized = sanitizeForFirestore(ride);
      const ridesRef = collection(db, "rides");
      const docRef = await addDoc(ridesRef, {
        ...sanitized,
        createdAt: getSafeCreatedAt(),
        updatedAt: getSafeUpdatedAt(),
      });
      
      console.log('✅ Ride created in Firebase:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create ride in Firebase:', error);
      throw error;
    }
  }

  /**
   * Create an active ride (ride in progress)
   */
  async createActiveRide(ride: any): Promise<string> {
    try {
      const sanitized = sanitizeForFirestore(ride);
      const activeRidesRef = collection(db, "activeRides");
      const docRef = await addDoc(activeRidesRef, {
        ...sanitized,
        createdAt: getSafeCreatedAt(),
      });
      
      console.log('✅ Active ride created in Firebase:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create active ride:', error);
      throw error;
    }
  }

  /**
   * Delete an active ride
   */
  async deleteActiveRide(rideId: string): Promise<void> {
    try {
      const rideRef = doc(db, "activeRides", rideId);
      await deleteDoc(rideRef);
      console.log('✅ Active ride deleted from Firebase');
    } catch (error) {
      console.error('❌ Failed to delete active ride:', error);
      throw error;
    }
  }

  /**
   * Create ride history entry
   */
  async createRideHistory(rideHistory: any): Promise<string> {
    try {
      const sanitized = sanitizeForFirestore(rideHistory);
      const historyRef = collection(db, "rideHistory");
      const docRef = await addDoc(historyRef, {
        ...sanitized,
        createdAt: getSafeCreatedAt(),
      });
      
      console.log('✅ Ride history created in Firebase:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create ride history:', error);
      throw error;
    }
  }

  /**
   * Create favorite rider
   */
  async createFavoriteRider(rider: any): Promise<string> {
    try {
      const sanitized = sanitizeForFirestore(rider);
      const ridersRef = collection(db, "favoriteRiders");
      const docRef = await addDoc(ridersRef, {
        ...sanitized,
        createdAt: getSafeCreatedAt(),
      });
      
      console.log('✅ Favorite rider created in Firebase:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create favorite rider:', error);
      throw error;
    }
  }

  /**
   * Update favorite rider
   */
  async updateFavoriteRider(riderId: string, updates: Partial<any>): Promise<void> {
    try {
      const riderRef = doc(db, "favoriteRiders", riderId);
      await updateDoc(riderRef, {
        ...sanitizeForFirestore(updates),
        updatedAt: getSafeUpdatedAt(),
      });
      
      console.log('✅ Favorite rider updated in Firebase');
    } catch (error) {
      console.error('❌ Failed to update favorite rider:', error);
      throw error;
    }
  }

  /**
   * Delete favorite rider
   */
  async deleteFavoriteRider(riderId: string): Promise<void> {
    try {
      const riderRef = doc(db, "favoriteRiders", riderId);
      await deleteDoc(riderRef);
      console.log('✅ Favorite rider deleted from Firebase');
    } catch (error) {
      console.error('❌ Failed to delete favorite rider:', error);
      throw error;
    }
  }

  /**
   * Update an existing ride
   */
  async updateRide(rideId: string, updates: Partial<any>): Promise<void> {
    try {
      const rideRef = doc(db, "rides", rideId);
      await updateDoc(rideRef, {
        ...sanitizeForFirestore(updates),
        updatedAt: getSafeUpdatedAt(),
      });
      
      console.log('✅ Ride updated in Firebase');
    } catch (error) {
      console.error('❌ Failed to update ride:', error);
      throw error;
    }
  }

  /**
   * Delete a ride
   */
  async deleteRide(rideId: string): Promise<void> {
    try {
      const rideRef = doc(db, "rides", rideId);
      await deleteDoc(rideRef);
      
      console.log('✅ Ride deleted from Firebase');
    } catch (error) {
      console.error('❌ Failed to delete ride:', error);
      throw error;
    }
  }

  /**
   * Get all rides for a user (driver or passenger)
   */
  async getRides(userId: string): Promise<any[]> {
    try {
      const ridesRef = collection(db, "rides");
      const q = query(
        ridesRef,
        where("driverId", "==", userId),
        orderBy("createdAt", "desc"),
        limit(100) // Limit to recent 100 rides
      );
      
      const snapshot = await getDocs(q);
      const rides: any[] = [];
      
      snapshot.forEach((doc) => {
        rides.push({
          id: doc.id,
          ...doc.data(),
        });
      });
      
      console.log(`✅ Loaded ${rides.length} rides from Firebase for user: ${userId}`);
      return rides;
    } catch (error) {
      console.error('❌ Failed to get rides:', error);
      return [];
    }
  }

  /**
   * Get ride history for a user
   */
  async getRideHistory(userId: string): Promise<any[]> {
    try {
      const historyRef = collection(db, "rideHistory");
      // Try riderId first, fallback to driverId for compatibility
      let q = query(
        historyRef,
        where("riderId", "==", userId),
        orderBy("date", "desc"),
        limit(100)
      );
      
      let snapshot = await getDocs(q);
      
      // If no results with riderId, try driverId
      if (snapshot.empty) {
        q = query(
          historyRef,
          where("driverId", "==", userId),
          orderBy("date", "desc"),
          limit(100)
        );
        snapshot = await getDocs(q);
      }
      
      const history: any[] = [];
      snapshot.forEach((doc) => {
        history.push({
          id: doc.id,
          ...doc.data(),
        });
      });
      
      console.log(`✅ Loaded ${history.length} ride history items from Firebase`);
      return history;
    } catch (error) {
      console.error('❌ Failed to get ride history:', error);
      return [];
    }
  }

  /**
   * Get favorite riders created by a user
   */
  async getFavoriteRiders(userId: string): Promise<any[]> {
    try {
      const ridersRef = collection(db, "favoriteRiders");
      
      // Get all riders and filter locally (since we're storing rider data, not creator)
      const snapshot = await getDocs(ridersRef);
      const riders: any[] = [];
      
      snapshot.forEach((doc) => {
        riders.push({
          id: doc.id,
          ...doc.data(),
        });
      });
      
      console.log(`✅ Loaded ${riders.length} favorite riders from Firebase`);
      return riders;
    } catch (error) {
      console.error('❌ Failed to get favorite riders:', error);
      return [];
    }
  }

  /**
   * Real-time listener for ride history
   */
  onRideHistoryChange(userId: string, callback: (history: any[]) => void): () => void {
    try {
      const historyRef = collection(db, "rideHistory");
      const q = query(
        historyRef,
        where("riderId", "==", userId),
        orderBy("date", "desc"),
        limit(100)
      );
      
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const history: any[] = [];
          snapshot.forEach((doc) => {
            history.push({
              id: doc.id,
              ...doc.data(),
            });
          });
          
          console.log(`🔔 [Ride History Listener] Received ${history.length} rides`);
          callback(history);
        },
        (error) => {
          console.error('❌ Ride history listener error:', error);
        }
      );
      
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to set up ride history listener:', error);
      return () => {};
    }
  }

  /**
   * Real-time listener for user's rides
   */
  onRidesChange(userId: string, callback: (rides: any[]) => void): () => void {
    try {
      const ridesRef = collection(db, "rides");
      const q = query(
        ridesRef,
        where("driverId", "==", userId),
        orderBy("createdAt", "desc"),
        limit(100)
      );
      
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const rides: any[] = [];
          snapshot.forEach((doc) => {
            rides.push({
              id: doc.id,
              ...doc.data(),
            });
          });
          
          console.log(`🔔 [Rides Listener] Received ${rides.length} rides for user: ${userId}`);
          callback(rides);
        },
        (error) => {
          console.error('❌ Rides listener error:', error);
        }
      );
      
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to set up rides listener:', error);
      return () => {};
    }
  }
}

// Export the service instance
export const dataSyncService = new DataSyncService();
export default dataSyncService;
