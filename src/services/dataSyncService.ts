import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
  onSnapshot,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { db, getAuthInstance } from "./firebase";

// Lazy load Firebase db instance to prevent module-level initialization
function getFirestoreDb() {
  return db;
}
import {
  User,
  Group,
  Expense,
  Chore,
  Transaction,
  RideShare,
  PersonalExpense,
  Budget,
  FinancialGoal,
  ChatMessage,
  CommunityMember,
  DependencyScore,
  CommunityInsight,
  Friendship,
  FriendRequest,
} from "../types";
import { sanitizeForFirestore } from "../utils/firestoreSanitizer";

class DataSyncService {
  // User Management
  async createUser(user: User): Promise<string> {
    try {
      const userRef = doc(getFirestoreDb(), "users", user.id);
      await setDoc(
        userRef,
        sanitizeForFirestore({
          ...user,
          createdAt: serverTimestamp(),
          joinedAt: serverTimestamp(),
        }),
      );

      // Also create community member entry for new users
      await this.createCommunityMemberForNewUser(user);
      return user.id;
    } catch (error) {
      console.warn("⚠️ Error creating user:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  // Create community member entry for new users
  private async createCommunityMemberForNewUser(user: User): Promise<void> {
    try {
      const communityMember: CommunityMember = {
        id: user.id,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        profilePicture: user.profilePicture,
        isVisible: true,
        showInDirectory: true,
        showDependencyScore: true,
        lastActiveAt: new Date(),
        totalExpenses: 0,
        totalChores: 0,
        totalPoints: 0,
        dependencyScore: 0.5, // Default score
        reliabilityScore: 0.8, // Default score
        responseTime: 24, // Default response time in hours
        completionRate: 0.9, // Default completion rate
        groupsJoined: 0,
        friendsCount: 0,
        reputation: 100, // Default reputation score
        location: user.location,
        preferences: {
          lookingFor: ["shared_accommodation", "travel", "social"],
          maxDistance: 50,
          activityLevel: "medium",
          budgetRange: "medium",
        },
      };

      await this.createCommunityMember(communityMember);
      console.log(`Created community member entry for user: ${user.name}`);
    } catch (error) {
      console.warn("⚠️ Error creating community member for user:", error);
      // Don't throw error here to avoid breaking user creation
    }
  }

  async getUser(userId: string): Promise<User | null> {
    try {
      const userRef = doc(getFirestoreDb(), "users", userId);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const data = userSnap.data();
        return {
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          joinedAt: data.joinedAt?.toDate() || new Date(),
        } as User;
      }

      return null;
    } catch (error) {
      console.warn("⚠️ Error fetching user:", error);
      return null;
    }
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    try {
      const userRef = doc(getFirestoreDb(), "users", userId);
      await updateDoc(userRef, updates);
    } catch (error) {
      console.warn("⚠️ Error updating user:", error);
      // Don't throw error, just log it
    }
  }

  // Enhanced Settle Up functionality
  async createSettlement(settlement: {
    fromUserId: string;
    toUserId: string;
    amount: number;
    currency: string;
    description: string;
    type: "manual" | "automatic" | "partial";
    groupId?: string;
    expenseId?: string;
  }): Promise<string> {
    try {
      const settlementsRef = collection(getFirestoreDb(), "settlements");
      const docRef = await addDoc(
        settlementsRef,
        sanitizeForFirestore({
          ...settlement,
          status: "pending",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating settlement:", error);
      // Don't throw error, just log it
    }
  }

  async updateSettlement(
    settlementId: string,
    updates: {
      status?: "pending" | "completed" | "cancelled" | "disputed";
      completedAt?: Date;
      notes?: string;
    },
  ): Promise<void> {
    try {
      const settlementRef = doc(getFirestoreDb(), "settlements", settlementId);
      await updateDoc(
        settlementRef,
        sanitizeForFirestore({
          ...updates,
          updatedAt: serverTimestamp(),
        }),
      );
    } catch (error) {
      console.warn("⚠️ Error updating settlement:", error);
      // Don't throw error, just log it
    }
  }

  async getSettlements(userId: string): Promise<any[]> {
    try {
      const settlementsRef = collection(getFirestoreDb(), "settlements");
      const q = query(settlementsRef, where("fromUserId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          completedAt: data.completedAt?.toDate() || undefined,
        };
      });
    } catch (error) {
      console.warn("⚠️ Error fetching settlements:", error);
      return [];
    }
  }

  // Enhanced Balance calculation with Firebase
  async calculateUserBalance(userId: string): Promise<{
    totalOwed: number;
    totalOwing: number;
    netBalance: number;
    balancesByPerson: Array<{
      userId: string;
      amount: number;
      type: "owes" | "owed";
    }>;
  }> {
    try {
      // Get all expenses where user is involved
      const expensesRef = collection(getFirestoreDb(), "expenses");
      const userExpensesQuery = query(expensesRef, where("splitBetween", "array-contains", userId));
      const userExpensesSnapshot = await getDocs(userExpensesQuery);

      const expenses = userExpensesSnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          date: data.date?.toDate() || new Date(),
        } as Expense;
      });

      // Calculate balances
      let totalOwed = 0;
      let totalOwing = 0;
      const balancesByPerson: Array<{ userId: string; amount: number; type: "owes" | "owed" }> = [];

      expenses.forEach((expense) => {
        if (!expense.isDraft && expense.splitBetween.includes(userId)) {
          const splitAmount = expense.amount / expense.splitBetween.length;

          if (expense.paidBy === userId) {
            // User paid, others owe them
            expense.splitBetween.forEach((splitUserId) => {
              if (splitUserId !== userId) {
                totalOwed += splitAmount;
                balancesByPerson.push({
                  userId: splitUserId,
                  amount: splitAmount,
                  type: "owed",
                });
              }
            });
          } else {
            // User owes the payer
            totalOwing += splitAmount;
            balancesByPerson.push({
              userId: expense.paidBy,
              amount: splitAmount,
              type: "owes",
            });
          }
        }
      });

      // Consolidate balances by person
      const consolidatedBalances = balancesByPerson.reduce(
        (acc, balance) => {
          const existing = acc.find((b) => b.userId === balance.userId);
          if (existing) {
            if (balance.type === "owes") {
              existing.amount += balance.amount;
            } else {
              existing.amount -= balance.amount;
            }
          } else {
            acc.push({
              userId: balance.userId,
              amount: balance.type === "owes" ? balance.amount : -balance.amount,
              type: balance.type,
            });
          }
          return acc;
        },
        [] as Array<{ userId: string; amount: number; type: "owes" | "owed" }>,
      );

      return {
        totalOwed,
        totalOwing,
        netBalance: totalOwed - totalOwing,
        balancesByPerson: consolidatedBalances,
      };
    } catch (error) {
      console.warn("⚠️ Error calculating user balance:", error);
      return {
        totalOwed: 0,
        totalOwing: 0,
        netBalance: 0,
        balancesByPerson: [],
      };
    }
  }

  // Enhanced Group balance calculation
  async calculateGroupBalance(groupId: string): Promise<{
    groupId: string;
    groupName: string;
    totalExpenses: number;
    balancesByMember: Array<{
      userId: string;
      userName: string;
      amount: number;
      type: "owes" | "owed";
    }>;
  }> {
    try {
      // Get group details
      const groupRef = doc(getFirestoreDb(), "groups", groupId);
      const groupSnap = await getDoc(groupRef);
      if (!groupSnap.exists()) {
        throw new Error("Group not found");
      }
      const groupData = groupSnap.data();

      // Get all expenses for this group
      const expensesRef = collection(getFirestoreDb(), "expenses");
      const groupExpensesQuery = query(expensesRef, where("groupId", "==", groupId), where("isDraft", "==", false));
      const groupExpensesSnapshot = await getDocs(groupExpensesQuery);

      const expenses = groupExpensesSnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          date: data.date?.toDate() || new Date(),
        } as Expense;
      });

      // Calculate group balances
      const balancesByMember: Array<{ userId: string; userName: string; amount: number; type: "owes" | "owed" }> = [];
      const memberBalances: { [userId: string]: number } = {};

      expenses.forEach((expense) => {
        const splitAmount = expense.amount / expense.splitBetween.length;

        expense.splitBetween.forEach((splitUserId) => {
          if (!memberBalances[splitUserId]) {
            memberBalances[splitUserId] = 0;
          }

          if (expense.paidBy === splitUserId) {
            // This person paid, they're owed money
            memberBalances[splitUserId] += expense.amount - splitAmount;
          } else {
            // This person owes money
            memberBalances[splitUserId] -= splitAmount;
          }
        });
      });

      // Convert to the expected format
      Object.entries(memberBalances).forEach(([userId, amount]) => {
        if (amount !== 0) {
          balancesByMember.push({
            userId,
            userName: "", // Will be filled by the calling function
            amount: Math.abs(amount),
            type: amount > 0 ? "owed" : "owes",
          });
        }
      });

      return {
        groupId,
        groupName: groupData.name,
        totalExpenses: expenses.reduce((sum, expense) => sum + expense.amount, 0),
        balancesByMember,
      };
    } catch (error) {
      console.warn("⚠️ Error calculating group balance:", error);
      return {
        groupId,
        groupName: "",
        totalExpenses: 0,
        balancesByMember: [],
      };
    }
  }

  // Enhanced Chores with Firebase
  async createChore(chore: Chore): Promise<string> {
    try {
      const choresRef = collection(getFirestoreDb(), "chores");
      const choreData = {
        title: chore.title,
        description: chore.description,
        category: chore.category,
        assignedTo: chore.assignedTo,
        groupId: chore.groupId,
        points: chore.points,
        dueDate: chore.dueDate && chore.dueDate instanceof Date ? Timestamp.fromDate(chore.dueDate) : null,
        isRecurring: chore.isRecurring,
        recurringPattern: chore.recurringPattern,
        status: chore.status,
        createdBy: chore.createdBy,
        createdAt: serverTimestamp(),
      };

      const sanitizedData = sanitizeForFirestore(choreData);
      const docRef = await addDoc(choresRef, sanitizedData);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating chore:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getChores(groupId: string): Promise<Chore[]> {
    try {
      const choresRef = collection(getFirestoreDb(), "chores");
      const q = query(choresRef, where("groupId", "==", groupId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          dueDate: data.dueDate?.toDate() || undefined,
          completedAt: data.completedAt?.toDate() || undefined,
        } as Chore;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching chores:", error);
      return [];
    }
  }

  async updateChore(choreId: string, updates: Partial<Chore>): Promise<void> {
    try {
      const choreRef = doc(getFirestoreDb(), "chores", choreId);
      const updateData = { ...updates };

      // Handle date fields
      if (updates.dueDate && updates.dueDate instanceof Date) {
        (updateData as any).dueDate = Timestamp.fromDate(updates.dueDate);
      }
      if (updates.completedAt && updates.completedAt instanceof Date) {
        (updateData as any).completedAt = Timestamp.fromDate(updates.completedAt);
      }

      // Always maintain updatedAt
      (updateData as any).updatedAt = serverTimestamp();

      // Upsert behavior: if chore doc doesn't exist yet, create it with provided fields
      const snap = await getDoc(choreRef);
      if (!snap.exists()) {
        await setDoc(
          choreRef,
          sanitizeForFirestore({
            ...updateData,
            createdAt: serverTimestamp(),
          }),
          { merge: true } as any,
        );
        return;
      }

      await updateDoc(choreRef, sanitizeForFirestore(updateData));
    } catch (error) {
      console.warn("⚠️ Error updating chore:", error);
      // Don't throw error, just log it
    }
  }

  async deleteChore(choreId: string): Promise<void> {
    try {
      const choreRef = doc(getFirestoreDb(), "chores", choreId);
      await deleteDoc(choreRef);
    } catch (error) {
      console.warn("⚠️ Error deleting chore:", error);
      // Don't throw error, just log it
    }
  }

  // Enhanced Groups with Firebase
  async createGroup(group: Group): Promise<string> {
    try {
      // Ensure we have a valid group with createdBy field
      if (!group.createdBy) {
        throw new Error("Group must have a createdBy field");
      }

      // Check Firebase authentication state
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("User not authenticated with Firebase");
      }

      // Ensure the createdBy field matches the Firebase UID for security rules
      const groupData = {
        ...group,
        createdBy: currentUser.uid, // Use Firebase UID for security rules
        members: group.members.map((memberId) => (memberId === group.createdBy ? currentUser.uid : memberId)), // Update member IDs to use Firebase UIDs
        createdAt: serverTimestamp(),
      };

      console.log("🔐 Creating group in Firestore:", {
        name: groupData.name,
        createdBy: groupData.createdBy,
        members: groupData.members,
        firebaseUID: currentUser.uid,
      });

      const groupsRef = collection(getFirestoreDb(), "groups");
      const docRef = await addDoc(groupsRef, sanitizeForFirestore(groupData));

      console.log("✅ Group created successfully with ID:", docRef.id);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating group in Firestore:", error);
      // Return a temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getGroups(userId: string): Promise<Group[]> {
    try {
      const groupsRef = collection(getFirestoreDb(), "groups");
      const q = query(groupsRef, where("members", "array-contains", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
        } as Group;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching groups:", error);
      return [];
    }
  }

  async updateGroup(groupId: string, updates: Partial<Group>): Promise<void> {
    try {
      const groupRef = doc(getFirestoreDb(), "groups", groupId);
      await updateDoc(groupRef, sanitizeForFirestore(updates));
    } catch (error) {
      console.warn("⚠️ Error updating group:", error);
      // Don't throw error, just log it
    }
  }

  async deleteGroup(groupId: string): Promise<void> {
    try {
      const groupRef = doc(getFirestoreDb(), "groups", groupId);
      await deleteDoc(groupRef);
    } catch (error) {
      console.warn("⚠️ Error deleting group:", error);
      // Don't throw error, just log it
    }
  }

  // Enhanced Expenses with Firebase
  async createExpense(expense: Expense): Promise<string> {
    try {
      const expensesRef = collection(getFirestoreDb(), "expenses");
      const expenseData = {
        title: expense.title,
        description: expense.description,
        amount: expense.amount,
        currency: expense.currency,
        category: expense.category,
        paidBy: expense.paidBy,
        splitBetween: expense.splitBetween,
        groupId: expense.groupId,
        date: expense.date instanceof Date ? Timestamp.fromDate(expense.date) : serverTimestamp(),
        isDraft: expense.isDraft,
        receipt: expense.receipt,
        splitMethod: expense.splitMethod,
        splitPercentages: expense.splitPercentages,
        splitAmounts: expense.splitAmounts,
        isRideShare: expense.isRideShare,
        rideDetails: expense.rideDetails,
        createdAt: serverTimestamp(),
      };

      const sanitizedData = sanitizeForFirestore(expenseData);
      const docRef = await addDoc(expensesRef, sanitizedData);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating expense:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getExpenses(userId: string, groupId?: string): Promise<Expense[]> {
    try {
      const expensesRef = collection(getFirestoreDb(), "expenses");
      let q;

      if (groupId) {
        q = query(expensesRef, where("groupId", "==", groupId), orderBy("createdAt", "desc"));
      } else {
        q = query(expensesRef, where("splitBetween", "array-contains", userId), orderBy("createdAt", "desc"));
      }

      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          date: data.date?.toDate() || new Date(),
        } as Expense;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching expenses:", error);
      return [];
    }
  }

  async updateExpense(expenseId: string, updates: Partial<Expense>): Promise<void> {
    try {
      const expenseRef = doc(getFirestoreDb(), "expenses", expenseId);
      const updateData = { ...updates };

      // Handle date fields
      if (updates.date && updates.date instanceof Date) {
        (updateData as any).date = Timestamp.fromDate(updates.date);
      }

      await updateDoc(expenseRef, sanitizeForFirestore(updateData));
    } catch (error) {
      console.warn("⚠️ Error updating expense:", error);
      // Don't throw error, just log it
    }
  }

  async deleteExpense(expenseId: string): Promise<void> {
    try {
      const expenseRef = doc(getFirestoreDb(), "expenses", expenseId);
      await deleteDoc(expenseRef);
    } catch (error) {
      console.warn("⚠️ Error deleting expense:", error);
      // Don't throw error, just log it
    }
  }

  // Enhanced Ride Share Management
  async createRideShare(ride: RideShare): Promise<string> {
    try {
      const ridesRef = collection(getFirestoreDb(), "rides");
      const docRef = await addDoc(
        ridesRef,
        sanitizeForFirestore({
          ...ride,
          createdAt: serverTimestamp(),
          date: Timestamp.fromDate(ride.date),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating ride share:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getRideShares(userId: string): Promise<RideShare[]> {
    try {
      const ridesRef = collection(getFirestoreDb(), "rides");
      const q = query(ridesRef, where("passengers", "array-contains", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          date: data.date?.toDate() || new Date(),
        } as RideShare;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching ride shares:", error);
      return [];
    }
  }

  // Enhanced Budget Management
  async createBudget(budget: Budget): Promise<string> {
    try {
      // Check Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("User not authenticated with Firebase");
      }

      // Ensure the userId field matches the Firebase UID for security rules
      const budgetData = {
        ...budget,
        userId: currentUser.uid, // Always use Firebase UID
        createdAt: serverTimestamp(),
      };

      console.log("🔐 Creating budget in Firestore:", {
        name: budgetData.name,
        amount: budgetData.amount,
        userId: budgetData.userId,
        firebaseUID: currentUser.uid,
      });

      const budgetsRef = collection(getFirestoreDb(), "budgets");
      const docRef = await addDoc(budgetsRef, sanitizeForFirestore(budgetData));

      console.log("✅ Budget created successfully with ID:", docRef.id);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating budget in Firestore:", error);
      // Return a temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getBudgets(userId: string): Promise<Budget[]> {
    try {
      const budgetsRef = collection(getFirestoreDb(), "budgets");
      const q = query(budgetsRef, where("userId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
        } as Budget;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching budgets:", error);
      return [];
    }
  }

  async updateBudget(budgetId: string, updates: Partial<Budget>): Promise<void> {
    try {
      const ref = doc(getFirestoreDb(), "budgets", budgetId);
      await updateDoc(ref, sanitizeForFirestore(updates));
    } catch (error) {
      console.warn("⚠️ Error updating budget:", error);
      // Don't throw error, just log it
    }
  }

  async deleteBudget(budgetId: string): Promise<void> {
    try {
      const ref = doc(getFirestoreDb(), "budgets", budgetId);
      await deleteDoc(ref);
    } catch (error) {
      console.warn("⚠️ Error deleting budget:", error);
      // Don't throw error, just log it
    }
  }

  // Enhanced Financial Goals Management
  async createFinancialGoal(goal: FinancialGoal): Promise<string> {
    try {
      // Check Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("User not authenticated with Firebase");
      }

      // Ensure the userId field matches the Firebase UID for security rules
      const goalData = {
        ...goal,
        userId: currentUser.uid, // Always use Firebase UID
        createdAt: serverTimestamp(),
        targetDate: Timestamp.fromDate(goal.targetDate),
      };

      console.log("🔐 Creating financial goal in Firestore:", {
        name: goalData.name,
        targetAmount: goalData.targetAmount,
        userId: goalData.userId,
        firebaseUID: currentUser.uid,
      });

      const goalsRef = collection(getFirestoreDb(), "financialGoals");
      const docRef = await addDoc(goalsRef, sanitizeForFirestore(goalData));

      console.log("✅ Financial goal created successfully with ID:", docRef.id);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating financial goal in Firestore:", error);
      // Return a temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getFinancialGoals(userId: string): Promise<FinancialGoal[]> {
    try {
      const goalsRef = collection(getFirestoreDb(), "financialGoals");
      const q = query(goalsRef, where("userId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          targetDate: data.targetDate?.toDate() || new Date(),
        } as FinancialGoal;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching financial goals:", error);
      return [];
    }
  }

  // Enhanced Chat Messages Management
  async createChatMessage(message: ChatMessage): Promise<string> {
    try {
      const messagesRef = collection(getFirestoreDb(), "chatMessages");
      const docRef = await addDoc(
        messagesRef,
        sanitizeForFirestore({
          ...message,
          timestamp: serverTimestamp(),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating chat message:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getChatMessages(limitCount: number = 50): Promise<ChatMessage[]> {
    try {
      const messagesRef = collection(getFirestoreDb(), "chatMessages");
      const q = query(messagesRef, orderBy("timestamp", "desc"), limit(limitCount));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          timestamp: data.timestamp?.toDate() || new Date(),
        } as ChatMessage;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching chat messages:", error);
      return [];
    }
  }

  // Enhanced Notification Management
  async createNotification(notification: any): Promise<void> {
    try {
      const notificationsRef = collection(getFirestoreDb(), "notifications");
      await setDoc(doc(notificationsRef, notification.id), sanitizeForFirestore(notification));
    } catch (error) {
      console.warn("⚠️ Error creating notification:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async deleteNotification(notificationId: string): Promise<void> {
    try {
      const notificationRef = doc(getFirestoreDb(), "notifications", notificationId);
      await deleteDoc(notificationRef);
    } catch (error) {
      console.warn("⚠️ Error deleting notification:", error);
      // Don't throw error, just log it
    }
  }

  async clearUserNotifications(userId: string): Promise<void> {
    try {
      const notificationsRef = collection(getFirestoreDb(), "notifications");
      const q = query(notificationsRef, where("userId", "==", userId));
      const querySnapshot = await getDocs(q);
      const batch = writeBatch(getFirestoreDb());
      querySnapshot.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
    } catch (error) {
      console.warn("⚠️ Error clearing user notifications:", error);
      // Don't throw error, just log it
    }
  }

  // Enhanced Community Management
  async createCommunityMember(member: CommunityMember): Promise<string> {
    try {
      const membersRef = collection(getFirestoreDb(), "community_members");
      const sanitizedData = sanitizeForFirestore({
        ...member,
        createdAt: serverTimestamp(),
      });
      const docRef = await addDoc(membersRef, sanitizedData);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating community member:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getCommunityMembers(limitCount: number = 50): Promise<CommunityMember[]> {
    try {
      const membersRef = collection(getFirestoreDb(), "community_members");
      // Simplified query to avoid composite index requirement
      const q = query(membersRef, limit(limitCount));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs
        .map((doc) => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            lastActiveAt: data.lastActiveAt?.toDate() || new Date(),
          } as CommunityMember;
        })
        .filter((member) => member.isVisible) // Filter in memory instead
        .sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime()); // Sort in memory
    } catch (error) {
      console.warn("⚠️ Error fetching community members:", error);
      return [];
    }
  }

  async updateCommunityMember(memberId: string, updates: Partial<CommunityMember>): Promise<void> {
    try {
      const memberRef = doc(getFirestoreDb(), "community_members", memberId);
      await updateDoc(memberRef, sanitizeForFirestore(updates));
    } catch (error) {
      console.warn("⚠️ Error updating community member:", error);
      // Don't throw error, just log it
    }
  }

  async updateCommunityMemberByUserId(userId: string, updates: Partial<CommunityMember>): Promise<void> {
    try {
      const membersRef = collection(getFirestoreDb(), "community_members");
      const q = query(membersRef, where("userId", "==", userId));
      const snap = await getDocs(q);
      if (snap.empty) return;
      const target = snap.docs[0];
      await updateDoc(target.ref, sanitizeForFirestore(updates));
    } catch (error) {
      console.warn("⚠️ Error updating community member by userId:", error);
      // Don't throw error, just log it
    }
  }

  async createDependencyScore(score: DependencyScore): Promise<string> {
    try {
      const scoresRef = collection(getFirestoreDb(), "dependency_scores");
      const sanitizedData = sanitizeForFirestore({
        ...score,
        lastUpdated: serverTimestamp(),
        nextUpdate: serverTimestamp(),
      });
      const docRef = await addDoc(scoresRef, sanitizedData);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating dependency score:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getDependencyScore(userId: string): Promise<DependencyScore | null> {
    try {
      const scoresRef = collection(getFirestoreDb(), "dependency_scores");
      const q = query(scoresRef, where("userId", "==", userId));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) return null;

      const doc = querySnapshot.docs[0];
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        lastUpdated: data.lastUpdated?.toDate() || new Date(),
        nextUpdate: data.nextUpdate?.toDate() || new Date(),
      } as DependencyScore;
    } catch (error) {
      console.warn("⚠️ Error fetching dependency score:", error);
      return null;
    }
  }

  async updateDependencyScore(scoreId: string, updates: Partial<DependencyScore>): Promise<void> {
    try {
      const scoreRef = doc(getFirestoreDb(), "dependency_scores", scoreId);
      await updateDoc(scoreRef, sanitizeForFirestore(updates));
    } catch (error) {
      console.warn("⚠️ Error updating dependency score:", error);
      // Don't throw error, just log it
    }
  }

  async createFriendship(friendship: Friendship): Promise<string> {
    try {
      const friendshipsRef = collection(getFirestoreDb(), "friendships");
      const sanitizedData = sanitizeForFirestore({
        ...friendship,
        createdAt: serverTimestamp(),
        lastInteractionAt: serverTimestamp(),
      });
      const docRef = await addDoc(friendshipsRef, sanitizedData);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating friendship:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getFriendships(userId: string): Promise<Friendship[]> {
    try {
      const friendshipsRef = collection(getFirestoreDb(), "friendships");
      const q = query(friendshipsRef, where("user1Id", "==", userId), orderBy("lastInteractionAt", "desc"));
      const querySnapshot = await getDocs(q);

      const friendships1 = querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          lastInteractionAt: data.lastInteractionAt?.toDate() || new Date(),
        } as Friendship;
      });

      // Also get friendships where user is user2Id
      const q2 = query(friendshipsRef, where("user2Id", "==", userId), orderBy("lastInteractionAt", "desc"));
      const querySnapshot2 = await getDocs(q2);

      const friendships2 = querySnapshot2.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          lastInteractionAt: data.lastInteractionAt?.toDate() || new Date(),
        } as Friendship;
      });

      return [...friendships1, ...friendships2];
    } catch (error) {
      console.warn("⚠️ Error fetching friendships:", error);
      return [];
    }
  }

  async updateFriendship(friendshipId: string, updates: Partial<Friendship>): Promise<void> {
    try {
      const friendshipRef = doc(getFirestoreDb(), "friendships", friendshipId);
      await updateDoc(friendshipRef, sanitizeForFirestore(updates));
    } catch (error) {
      console.warn("⚠️ Error updating friendship:", error);
      // Don't throw error, just log it
    }
  }

  async createCommunityInsight(insight: CommunityInsight): Promise<string> {
    try {
      const insightsRef = collection(getFirestoreDb(), "community_insights");
      const sanitizedData = sanitizeForFirestore({
        ...insight,
        createdAt: serverTimestamp(),
        expiresAt: serverTimestamp(),
      });
      const docRef = await addDoc(insightsRef, sanitizedData);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating community insight:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getCommunityInsights(limitCount: number = 10): Promise<CommunityInsight[]> {
    try {
      const insightsRef = collection(getFirestoreDb(), "community_insights");
      // Simplified query to avoid composite index requirement
      const q = query(insightsRef, limit(limitCount));
      const querySnapshot = await getDocs(q);

      const now = new Date();
      return querySnapshot.docs
        .map((doc) => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            createdAt: data.createdAt?.toDate() || new Date(),
            expiresAt: data.expiresAt?.toDate() || new Date(),
          } as CommunityInsight;
        })
        .filter((insight) => insight.isPublic && insight.expiresAt > now) // Filter in memory
        .sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime()); // Sort in memory
    } catch (error) {
      console.warn("⚠️ Error fetching community insights:", error);
      return [];
    }
  }

  // Enhanced Friend Request Management
  async createFriendRequest(request: any): Promise<string> {
    try {
      const requestsRef = collection(getFirestoreDb(), "friendRequests");
      const docRef = await addDoc(
        requestsRef,
        sanitizeForFirestore({
          ...request,
          createdAt: serverTimestamp(),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating friend request:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getAllFriendRequests(userId: string): Promise<any[]> {
    try {
      const requestsRef = collection(getFirestoreDb(), "friendRequests");
      const q = query(requestsRef, where("toUserId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
        };
      });
    } catch (error) {
      console.warn("⚠️ Error fetching friend requests:", error);
      return [];
    }
  }

  async updateFriendRequest(requestId: string, updates: any): Promise<void> {
    try {
      const requestRef = doc(getFirestoreDb(), "friendRequests", requestId);
      await updateDoc(requestRef, updates);
    } catch (error) {
      console.warn("⚠️ Error updating friend request:", error);
      // Don't throw error, just log it
    }
  }

  async deleteFriendRequest(requestId: string): Promise<void> {
    try {
      const requestRef = doc(getFirestoreDb(), "friendRequests", requestId);
      await deleteDoc(requestRef);
    } catch (error) {
      console.warn("⚠️ Error deleting friend request:", error);
      // Don't throw error, just log it
    }
  }

  // Enhanced Ride Logger Management
  async createFavoriteRider(rider: any): Promise<string> {
    try {
      const ridersRef = collection(getFirestoreDb(), "favoriteRiders");
      const docRef = await addDoc(
        ridersRef,
        sanitizeForFirestore({
          ...rider,
          createdAt: serverTimestamp(),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating favorite rider:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getFavoriteRiders(userId: string): Promise<any[]> {
    try {
      const ridersRef = collection(getFirestoreDb(), "favoriteRiders");
      const q = query(ridersRef, where("userId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
        };
      });
    } catch (error) {
      console.warn("⚠️ Error fetching favorite riders:", error);
      return [];
    }
  }

  async updateFavoriteRider(riderId: string, updates: any): Promise<void> {
    try {
      const riderRef = doc(getFirestoreDb(), "favoriteRiders", riderId);
      await updateDoc(riderRef, updates);
    } catch (error) {
      console.warn("⚠️ Error updating favorite rider:", error);
      // Don't throw error, just log it
    }
  }

  async deleteFavoriteRider(riderId: string): Promise<void> {
    try {
      const riderRef = doc(getFirestoreDb(), "favoriteRiders", riderId);
      await deleteDoc(riderRef);
    } catch (error) {
      console.warn("⚠️ Error deleting favorite rider:", error);
      // Don't throw error, just log it
    }
  }

  async createActiveRide(ride: any): Promise<string> {
    try {
      const ridesRef = collection(getFirestoreDb(), "activeRides");
      const docRef = await addDoc(
        ridesRef,
        sanitizeForFirestore({
          ...ride,
          createdAt: serverTimestamp(),
          startTime: Timestamp.fromDate(ride.startTime),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating active ride:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getActiveRides(userId: string): Promise<any[]> {
    try {
      const ridesRef = collection(getFirestoreDb(), "activeRides");
      const q = query(ridesRef, where("userId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          startTime: data.startTime?.toDate() || new Date(),
        };
      });
    } catch (error) {
      console.warn("⚠️ Error fetching active rides:", error);
      return [];
    }
  }

  async updateActiveRide(rideId: string, updates: any): Promise<void> {
    try {
      const rideRef = doc(getFirestoreDb(), "activeRides", rideId);
      const updateData: any = { ...updates };

      if (updates.startTime) {
        updateData.startTime = Timestamp.fromDate(updates.startTime);
      }

      await updateDoc(rideRef, updateData);
    } catch (error) {
      console.warn("⚠️ Error updating active ride:", error);
      // Don't throw error, just log it
    }
  }

  async deleteActiveRide(rideId: string): Promise<void> {
    try {
      const rideRef = doc(getFirestoreDb(), "activeRides", rideId);
      await deleteDoc(rideRef);
    } catch (error) {
      console.warn("⚠️ Error deleting active ride:", error);
      // Don't throw error, just log it
    }
  }

  async createRideHistory(history: any): Promise<string> {
    try {
      const historyRef = collection(getFirestoreDb(), "rideHistory");
      const docRef = await addDoc(
        historyRef,
        sanitizeForFirestore({
          ...history,
          createdAt: serverTimestamp(),
          startTime: Timestamp.fromDate(history.startTime),
          endTime: Timestamp.fromDate(history.endTime),
          date: Timestamp.fromDate(history.date),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating ride history:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getRideHistory(userId: string): Promise<any[]> {
    try {
      const historyRef = collection(getFirestoreDb(), "rideHistory");
      const q = query(historyRef, where("userId", "==", userId), orderBy("date", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          startTime: data.startTime?.toDate() || new Date(),
          endTime: data.endTime?.toDate() || new Date(),
          date: data.date?.toDate() || new Date(),
        };
      });
    } catch (error) {
      console.warn("⚠️ Error fetching ride history:", error);
      return [];
    }
  }

  async updateRideHistory(historyId: string, updates: any): Promise<void> {
    try {
      const historyRef = doc(getFirestoreDb(), "rideHistory", historyId);
      const updateData: any = { ...updates };

      if (updates.startTime) {
        updateData.startTime = Timestamp.fromDate(updates.startTime);
      }
      if (updates.endTime) {
        updateData.endTime = Timestamp.fromDate(updates.endTime);
      }
      if (updates.date) {
        updateData.date = Timestamp.fromDate(updates.date);
      }

      await updateDoc(historyRef, updateData);
    } catch (error) {
      console.warn("⚠️ Error updating ride history:", error);
      // Don't throw error, just log it
    }
  }

  async deleteRideHistory(historyId: string): Promise<void> {
    try {
      const historyRef = doc(getFirestoreDb(), "rideHistory", historyId);
      await deleteDoc(historyRef);
    } catch (error) {
      console.warn("⚠️ Error deleting ride history:", error);
      // Don't throw error, just log it
    }
  }

  // Real-time Listeners
  onExpensesChange(userId: string, callback: (expenses: Expense[]) => void, onError?: (error: any) => void) {
    try {
      // Get Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        console.warn("⚠️ User not authenticated with Firebase, cannot listen to expenses");
        onError?.({ message: "User not authenticated" });
        return () => {}; // Return empty unsubscribe function
      }

      // Use Firebase UID for the query to match security rules
      const firebaseUID = currentUser.uid;
      console.log("🔐 Setting up expenses listener with Firebase UID:", firebaseUID);

      const expensesRef = collection(getFirestoreDb(), "expenses");
      const q = query(expensesRef, where("splitBetween", "array-contains", firebaseUID), orderBy("createdAt", "desc"));

      return onSnapshot(
        q,
        (querySnapshot) => {
          // Check if user is still authenticated before processing data
          try {
            if (!getAuthInstance().currentUser) {
              console.log("⚠️ User no longer authenticated, ignoring expenses update");
              return;
            }
            const expenses = querySnapshot.docs.map((doc) => {
              const data = doc.data();
              return {
                ...data,
                id: doc.id,
                createdAt: data.createdAt?.toDate() || new Date(),
                date: data.date?.toDate() || new Date(),
              } as Expense;
            });
            callback(expenses);
          } catch (error) {
            console.warn("⚠️ Expenses listener - user not authenticated, ignoring update");
          }
        },
        (error) => {
          // Only log permission errors if they're not due to sign-out
          if (error.code !== "permission-denied") {
            console.warn("⚠️ Expenses listener error:", error);
            onError?.(error);
          } else {
            console.log("ℹ️ Expenses listener permission denied - likely user signed out");
          }
        },
      );
    } catch (error) {
      console.warn("⚠️ Error setting up expenses listener:", error);
      onError?.(error);
      return () => {}; // Return empty unsubscribe function
    }
  }

  onGroupsChange(userId: string, callback: (groups: Group[]) => void, onError?: (error: any) => void) {
    try {
      // Get Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        console.warn("⚠️ User not authenticated with Firebase, cannot listen to groups");
        onError?.({ message: "User not authenticated" });
        return () => {}; // Return empty unsubscribe function
      }

      // Use Firebase UID for the query to match security rules
      const firebaseUID = currentUser.uid;
      console.log("🔐 Setting up groups listener with Firebase UID:", firebaseUID);

      const groupsRef = collection(getFirestoreDb(), "groups");
      const q = query(groupsRef, where("members", "array-contains", firebaseUID), orderBy("createdAt", "desc"));

      return onSnapshot(
        q,
        (querySnapshot) => {
          // Check if user is still authenticated before processing data
          try {
            if (!getAuthInstance().currentUser) {
              console.log("⚠️ User no longer authenticated, ignoring groups update");
              return;
            }
            const groups = querySnapshot.docs.map((doc) => {
              const data = doc.data();
              return {
                ...data,
                id: doc.id,
                createdAt: data.createdAt?.toDate() || new Date(),
              } as Group;
            });
            callback(groups);
          } catch (error) {
            console.warn("⚠️ Groups listener - user not authenticated, ignoring update");
          }
        },
        (error) => {
          // Only log permission errors if they're not due to sign-out
          if (error.code !== "permission-denied") {
            console.warn("⚠️ Groups listener error:", error);
            onError?.(error);
          } else {
            console.log("ℹ️ Groups listener permission denied - likely user signed out");
          }
        },
      );
    } catch (error) {
      console.warn("⚠️ Error setting up groups listener:", error);
      onError?.(error);
      return () => {}; // Return empty unsubscribe function
    }
  }

  // Subscriptions for personal expenses
  onPersonalExpensesChange(
    userId: string,
    callback: (expenses: PersonalExpense[]) => void,
    onError?: (error: any) => void,
  ) {
    try {
      // Get Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        console.warn("⚠️ User not authenticated with Firebase, cannot listen to personal expenses");
        onError?.({ message: "User not authenticated" });
        return () => {}; // Return empty unsubscribe function
      }

      // Use Firebase UID for the query to match security rules
      const firebaseUID = currentUser.uid;
      console.log("🔐 Setting up personal expenses listener with Firebase UID:", firebaseUID);

      const ref = collection(getFirestoreDb(), "personalExpenses");
      const q = query(ref, where("userId", "==", firebaseUID), orderBy("date", "desc"));
      return onSnapshot(
        q,
        (snap) => {
          // Check if user is still authenticated before processing data
          try {
            if (!getAuthInstance().currentUser) {
              console.log("⚠️ User no longer authenticated, ignoring personal expenses update");
              return;
            }
            const items = snap.docs.map((doc) => {
              const d = doc.data();
              return {
                ...d,
                id: doc.id,
                createdAt: d.createdAt?.toDate() || new Date(),
                date: d.date?.toDate() || new Date(),
              } as PersonalExpense;
            });
            callback(items);
          } catch (error) {
            console.warn("⚠️ Personal expenses listener - user not authenticated, ignoring update");
          }
        },
        (error) => {
          // Only log permission errors if they're not due to sign-out
          if (error.code !== "permission-denied") {
            console.warn("⚠️ Personal expenses listener error:", error);
            onError?.(error);
          } else {
            console.log("ℹ️ Personal expenses listener permission denied - likely user signed out");
          }
        },
      );
    } catch (error) {
      console.warn("⚠️ Error setting up personal expenses listener:", error);
      onError?.(error);
      return () => {}; // Return empty unsubscribe function
    }
  }

  // Subscriptions for budgets
  onBudgetsChange(userId: string, callback: (budgets: Budget[]) => void, onError?: (error: any) => void) {
    try {
      // Get Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        console.warn("⚠️ User not authenticated with Firebase, cannot listen to budgets");
        onError?.({ message: "User not authenticated" });
        return () => {}; // Return empty unsubscribe function
      }

      // Use Firebase UID for the query to match security rules
      const firebaseUID = currentUser.uid;
      console.log("🔐 Setting up budgets listener with Firebase UID:", firebaseUID);

      const ref = collection(getFirestoreDb(), "budgets");
      const q = query(ref, where("userId", "==", firebaseUID), orderBy("createdAt", "desc"));
      return onSnapshot(
        q,
        (snap) => {
          // Check if user is still authenticated before processing data
          try {
            if (!getAuthInstance().currentUser) {
              console.log("⚠️ User no longer authenticated, ignoring budgets update");
              return;
            }
            const items = snap.docs.map((doc) => {
              const d = doc.data();
              return {
                ...d,
                id: doc.id,
                createdAt: d.createdAt?.toDate() || new Date(),
              } as Budget;
            });
            callback(items);
          } catch (error) {
            console.warn("⚠️ Budgets listener - user not authenticated, ignoring update");
          }
        },
        (error) => {
          // Only log permission errors if they're not due to sign-out
          if (error.code !== "permission-denied") {
            console.warn("⚠️ Budgets listener error:", error);
            onError?.(error);
          } else {
            console.log("ℹ️ Budgets listener permission denied - likely user signed out");
          }
        },
      );
    } catch (error) {
      console.warn("⚠️ Error setting up budgets listener:", error);
      onError?.(error);
      return () => {}; // Return empty unsubscribe function
    }
  }

  // Subscriptions for financial goals
  onFinancialGoalsChange(userId: string, callback: (goals: FinancialGoal[]) => void, onError?: (error: any) => void) {
    try {
      // Get Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        console.warn("⚠️ User not authenticated with Firebase, cannot listen to financial goals");
        onError?.({ message: "User not authenticated" });
        return () => {}; // Return empty unsubscribe function
      }

      // Use Firebase UID for the query to match security rules
      const firebaseUID = currentUser.uid;
      console.log("🔐 Setting up financial goals listener with Firebase UID:", firebaseUID);

      const ref = collection(getFirestoreDb(), "financialGoals");
      const q = query(ref, where("userId", "==", firebaseUID), orderBy("createdAt", "desc"));
      return onSnapshot(
        q,
        (snap) => {
          // Check if user is still authenticated before processing data
          try {
            if (!getAuthInstance().currentUser) {
              console.log("⚠️ User no longer authenticated, ignoring financial goals update");
              return;
            }
            const items = snap.docs.map((doc) => {
              const d = doc.data();
              return {
                ...d,
                id: doc.id,
                createdAt: d.createdAt?.toDate() || new Date(),
                targetDate: d.targetDate?.toDate() || new Date(),
              } as FinancialGoal;
            });
            callback(items);
          } catch (error) {
            console.warn("⚠️ Financial goals listener - user not authenticated, ignoring update");
          }
        },
        (error) => {
          // Only log permission errors if they're not due to sign-out
          if (error.code !== "permission-denied") {
            console.warn("⚠️ Financial goals listener error:", error);
            onError?.(error);
          } else {
            console.log("ℹ️ Financial goals listener permission denied - likely user signed out");
          }
        },
      );
    } catch (error) {
      console.warn("⚠️ Error setting up financial goals listener:", error);
      onError?.(error);
      return () => {}; // Return empty unsubscribe function
    }
  }

  // Subscriptions for settlements (both directions)
  onSettlementsChange(userId: string, callback: (transactions: Transaction[]) => void, onError?: (error: any) => void) {
    try {
      // Get Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        console.warn("⚠️ User not authenticated with Firebase, cannot listen to settlements");
        onError?.({ message: "User not authenticated" });
        return () => {}; // Return empty unsubscribe function
      }

      // Use Firebase UID for the query to match security rules
      const firebaseUID = currentUser.uid;
      console.log("🔐 Setting up settlements listener with Firebase UID:", firebaseUID);

      const ref = collection(getFirestoreDb(), "settlements");
      const qFrom = query(ref, where("fromUserId", "==", firebaseUID), orderBy("createdAt", "desc"));
      const qTo = query(ref, where("toUserId", "==", firebaseUID), orderBy("createdAt", "desc"));

      const toTx = (docSnap: any): Transaction => {
        const d = docSnap.data();
        return {
          ...d,
          id: docSnap.id,
          date: d.createdAt?.toDate() || new Date(),
          createdAt: d.createdAt?.toDate() || new Date(),
          type: "settlement",
        } as Transaction;
      };

      const txMap: Record<string, Transaction> = {};

      const unsubFrom = onSnapshot(
        qFrom,
        (snap) => {
          // Check if user is still authenticated before processing data
          try {
            if (!getAuthInstance().currentUser) {
              console.log("⚠️ User no longer authenticated, ignoring settlements update");
              return;
            }
            snap.docs.forEach((ds) => {
              txMap[ds.id] = toTx(ds);
            });
            callback(Object.values(txMap));
          } catch (error) {
            console.warn("⚠️ Settlements listener - user not authenticated, ignoring update");
          }
        },
        (error) => {
          // Only log permission errors if they're not due to sign-out
          if (error.code !== "permission-denied") {
            console.warn("⚠️ Settlements from listener error:", error);
            onError?.(error);
          } else {
            console.log("ℹ️ Settlements listener permission denied - likely user signed out");
          }
        },
      );

      const unsubTo = onSnapshot(
        qTo,
        (snap) => {
          // Check if user is still authenticated before processing data
          try {
            if (!getAuthInstance().currentUser) {
              console.log("⚠️ User no longer authenticated, ignoring settlements update");
              return;
            }
            snap.docs.forEach((ds) => {
              txMap[ds.id] = toTx(ds);
            });
            callback(Object.values(txMap));
          } catch (error) {
            console.warn("⚠️ Settlements listener - user not authenticated, ignoring update");
          }
        },
        (error) => {
          // Only log permission errors if they're not due to sign-out
          if (error.code !== "permission-denied") {
            console.warn("⚠️ Settlements to listener error:", error);
            onError?.(error);
          } else {
            console.log("ℹ️ Settlements listener permission denied - likely user signed out");
          }
        },
      );

      return () => {
        unsubFrom();
        unsubTo();
      };
    } catch (error) {
      console.warn("⚠️ Error setting up settlements listener:", error);
      onError?.(error);
      return () => {}; // Return empty unsubscribe function
    }
  }

  // Enhanced Batch Operations
  async batchCreateExpenses(expenses: Expense[]): Promise<void> {
    try {
      const batch = writeBatch(getFirestoreDb());

      expenses.forEach((expense) => {
        const expenseRef = doc(collection(getFirestoreDb(), "expenses"));
        batch.set(
          expenseRef,
          sanitizeForFirestore({
            ...expense,
            createdAt: serverTimestamp(),
            date: Timestamp.fromDate(expense.date),
          }),
        );
      });

      await batch.commit();
    } catch (error) {
      console.warn("⚠️ Error batch creating expenses:", error);
      // Don't throw error, just log it
    }
  }

  async batchUpdateExpenses(expenseUpdates: { id: string; updates: Partial<Expense> }[]): Promise<void> {
    try {
      const batch = writeBatch(getFirestoreDb());

      expenseUpdates.forEach(({ id, updates }) => {
        const expenseRef = doc(getFirestoreDb(), "expenses", id);
        const updateData: any = { ...updates };

        if (updates.date) {
          updateData.date = Timestamp.fromDate(updates.date);
        }

        batch.update(expenseRef, updateData);
      });

      await batch.commit();
    } catch (error) {
      console.warn("⚠️ Error batch updating expenses:", error);
      // Don't throw error, just log it
    }
  }

  // Utility function to ensure a chore exists in Firebase
  async ensureChoreExists(chore: Chore): Promise<string> {
    try {
      // First try to get the chore to see if it exists
      const choreRef = doc(getFirestoreDb(), "chores", chore.id);
      const choreSnap = await getDoc(choreRef);

      if (choreSnap.exists()) {
        console.log(`Chore ${chore.id} already exists in Firebase`);
        return chore.id;
      } else {
        console.log(`Chore ${chore.id} does not exist in Firebase. Creating it...`);
        return await this.createChore(chore);
      }
    } catch (error) {
      console.warn("⚠️ Error ensuring chore exists:", error);
      // If there's any error, try to create the chore
      console.log("Attempting to create chore as fallback...");
      return await this.createChore(chore);
    }
  }

  // Enhanced Friends System Management
  async createSimpleFriendship(
    userId: string,
    friendId: string,
    status: "pending" | "accepted" | "blocked" = "pending",
  ): Promise<string> {
    try {
      const friendsRef = collection(getFirestoreDb(), "friends");
      const docRef = await addDoc(
        friendsRef,
        sanitizeForFirestore({
          userId,
          friendId,
          status,
          createdAt: serverTimestamp(),
          acceptedAt: status === "accepted" ? serverTimestamp() : null,
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating friendship:", error);
      // Return temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getFriendsList(userId: string): Promise<User[]> {
    try {
      const friendsRef = collection(getFirestoreDb(), "friends");
      const q = query(friendsRef, where("userId", "==", userId), where("status", "==", "accepted"));
      const querySnapshot = await getDocs(q);

      const friendIds = querySnapshot.docs.map((doc) => doc.data().friendId);

      // Fetch friend user data
      const users: User[] = [];
      for (const friendId of friendIds) {
        try {
          const user = await this.getUser(friendId);
          if (user) {
            users.push(user);
          }
        } catch (error) {
          console.warn(`⚠️ Failed to fetch friend ${friendId}:`, error);
        }
      }

      return users;
    } catch (error) {
      console.warn("⚠️ Error fetching friends list:", error);
      return [];
    }
  }

  async validateFriendship(userId: string, friendId: string): Promise<boolean> {
    try {
      const friendsRef = collection(getFirestoreDb(), "friends");
      const q = query(
        friendsRef,
        where("userId", "==", userId),
        where("friendId", "==", friendId),
        where("status", "==", "accepted"),
      );
      const querySnapshot = await getDocs(q);
      return !querySnapshot.empty;
    } catch (error) {
      console.warn("⚠️ Error validating friendship:", error);
      return false;
    }
  }

  async updateSimpleFriendship(friendshipId: string, updates: any): Promise<void> {
    try {
      const friendshipRef = doc(getFirestoreDb(), "friends", friendshipId);
      await updateDoc(friendshipRef, sanitizeForFirestore(updates));
    } catch (error) {
      console.warn("⚠️ Error updating friendship:", error);
      // Don't throw error, just log it
    }
  }

  async deleteSimpleFriendship(friendshipId: string): Promise<void> {
    try {
      const friendshipRef = doc(getFirestoreDb(), "friends", friendshipId);
      await deleteDoc(friendshipRef);
    } catch (error) {
      console.warn("⚠️ Error deleting friendship:", error);
      // Don't throw error, just log it
    }
  }

  async getFriendRequests(userId: string): Promise<FriendRequest[]> {
    try {
      const requestsRef = collection(getFirestoreDb(), "friendRequests");
      const q = query(requestsRef, where("toUserId", "==", userId), where("status", "==", "pending"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          respondedAt: data.respondedAt?.toDate() || undefined,
        } as FriendRequest;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching friend requests:", error);
      return [];
    }
  }

  // Enhanced Personal Expenses with Firebase
  async createPersonalExpense(expense: PersonalExpense): Promise<string> {
    try {
      // Check Firebase authentication state to ensure proper UID usage
      const auth = getAuthInstance();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("User not authenticated with Firebase");
      }

      // Ensure the userId field matches the Firebase UID for security rules
      const expenseData = {
        ...expense,
        userId: currentUser.uid, // Always use Firebase UID
        createdAt: serverTimestamp(),
      };

      console.log("🔐 Creating personal expense in Firestore:", {
        title: expenseData.title,
        amount: expenseData.amount,
        userId: expenseData.userId,
        firebaseUID: currentUser.uid,
      });

      const personalExpensesRef = collection(getFirestoreDb(), "personalExpenses");
      const docRef = await addDoc(personalExpensesRef, sanitizeForFirestore(expenseData));

      console.log("✅ Personal expense created successfully with ID:", docRef.id);
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating personal expense in Firestore:", error);
      // Return a temporary ID for offline functionality
      return `temp_${Date.now()}`;
    }
  }

  async getPersonalExpenses(userId: string): Promise<PersonalExpense[]> {
    try {
      const personalExpensesRef = collection(getFirestoreDb(), "personalExpenses");
      const q = query(personalExpensesRef, where("userId", "==", userId), orderBy("date", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          date: data.date?.toDate() || new Date(),
        } as PersonalExpense;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching personal expenses:", error);
      return [];
    }
  }

  async updatePersonalExpense(expenseId: string, updates: Partial<PersonalExpense>): Promise<void> {
    try {
      const expenseRef = doc(getFirestoreDb(), "personalExpenses", expenseId);
      await updateDoc(expenseRef, sanitizeForFirestore(updates));
    } catch (error) {
      console.warn("⚠️ Error updating personal expense:", error);
      // Don't throw error, just log it
    }
  }

  async deletePersonalExpense(expenseId: string): Promise<void> {
    try {
      const expenseRef = doc(getFirestoreDb(), "personalExpenses", expenseId);
      await deleteDoc(expenseRef);
    } catch (error) {
      console.warn("⚠️ Error deleting personal expense:", error);
      // Don't throw error, just log it
    }
  }

  // Enhanced Analytics and Insights
  async createSpendingInsight(insight: any): Promise<string> {
    try {
      const insightsRef = collection(getFirestoreDb(), "spendingInsights");
      const docRef = await addDoc(
        insightsRef,
        sanitizeForFirestore({
          ...insight,
          createdAt: serverTimestamp(),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating spending insight:", error);
      // Don't throw error, just log it
    }
  }

  async getSpendingInsights(userId: string): Promise<any[]> {
    try {
      const insightsRef = collection(getFirestoreDb(), "spendingInsights");
      const q = query(insightsRef, where("userId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
        };
      });
    } catch (error) {
      console.warn("⚠️ Error fetching spending insights:", error);
      return [];
    }
  }

  async createAnalytics(analytics: any): Promise<string> {
    try {
      const analyticsRef = collection(getFirestoreDb(), "analytics");
      const docRef = await addDoc(
        analyticsRef,
        sanitizeForFirestore({
          ...analytics,
          createdAt: serverTimestamp(),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating analytics:", error);
      // Don't throw error, just log it
    }
  }

  async getAnalytics(userId: string): Promise<any[]> {
    try {
      const analyticsRef = collection(getFirestoreDb(), "analytics");
      const q = query(analyticsRef, where("userId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
        };
      });
    } catch (error) {
      console.warn("⚠️ Error fetching analytics:", error);
      return [];
    }
  }

  async createPrediction(prediction: any): Promise<string> {
    try {
      const predictionsRef = collection(getFirestoreDb(), "predictions");
      const docRef = await addDoc(
        predictionsRef,
        sanitizeForFirestore({
          ...prediction,
          createdAt: serverTimestamp(),
        }),
      );
      return docRef.id;
    } catch (error) {
      console.warn("⚠️ Error creating prediction:", error);
      // Don't throw error, just log it
    }
  }

  async getPredictions(userId: string): Promise<any[]> {
    try {
      const predictionsRef = collection(getFirestoreDb(), "predictions");
      const q = query(predictionsRef, where("userId", "==", userId), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
        };
      });
    } catch (error) {
      console.warn("⚠️ Error fetching predictions:", error);
      return [];
    }
  }

  // Community member location queries
  async getCommunityMembersByLocation(city: string, country: string): Promise<CommunityMember[]> {
    try {
      const membersRef = collection(getFirestoreDb(), "community_members");
      const q = query(
        membersRef,
        where("location.city", "==", city),
        where("location.country", "==", country),
        where("isVisible", "==", true),
      );
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          lastActiveAt: data.lastActiveAt?.toDate() || new Date(),
        } as CommunityMember;
      });
    } catch (error) {
      console.warn("⚠️ Error fetching community members by location:", error);
      return [];
    }
  }

  // Delete user completely
  async deleteUser(userId: string): Promise<void> {
    try {
      const batch = writeBatch(getFirestoreDb());

      // Delete from all collections
      const collections = [
        "users",
        "community_members",
        "dependencyScores",
        "reliability_scores",
        "personalExpenses",
        "budgets",
        "financialGoals",
        "spendingInsights",
        "analytics",
        "predictions",
      ];

      for (const collectionName of collections) {
        const docRef = doc(getFirestoreDb(), collectionName, userId);
        batch.delete(docRef);
      }

      // Delete related documents where user is referenced
      const expensesRef = collection(getFirestoreDb(), "expenses");
      const userExpensesQuery = query(expensesRef, where("paidBy", "==", userId));
      const userExpensesSnapshot = await getDocs(userExpensesQuery);

      userExpensesSnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      console.log(`Successfully deleted all data for user: ${userId}`);
    } catch (error) {
      console.warn("⚠️ Error deleting user data:", error);
      // Don't throw error, just log it
    }
  }
}

export const dataSyncService = new DataSyncService();
export default dataSyncService;
