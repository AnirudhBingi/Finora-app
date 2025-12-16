import { create } from "zustand";

// ✅ PHASE 3: Use direct type imports from domain-specific files
import type {
  CommunityAnnouncement,
  CommunityBadge,
  CommunityEvent,
  CommunityInsight,
  CommunityLeaderboard,
  CommunityMember,
  DependencyScore,
  ReliabilityScore,
  VibeTag,
} from "../../types/community";
import { communityService } from "../../services/facade/communityService";
import { communityErrorHandler } from "../../utils/communityErrorHandler";
import { devConsole } from "../../utils/consoleCleanup";
import { useAuthStore } from "../useAuthStore";
import { getCurrentUserId } from "../../utils/authUtils";
import { communityOperations } from "../../features/community/operations";
import { advancedFeaturesService } from "../../services/facade/advancedFeaturesService";
// ✅ MIGRATED: UnifiedCommunityService removed - using modular services instead

const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max);

const daysBetween = (date?: Date): number => {
  if (!date) return 30;
  const diff = Date.now() - date.getTime();
  return Math.max(0, Math.round(diff / (24 * 60 * 60 * 1000)));
};

const buildDependencyScore = (member: CommunityMember): DependencyScore => {
  const activityScore = clamp((member.totalExpenses + member.totalChores) / 100);
  const responseScore = clamp(1 - (member.responseTime ?? 24) / 48);
  const completionRate = clamp(member.completionRate ?? 0.8);

  return {
    id: member.id,
    userId: member.userId,
    userName: member.userName,
    dependencyScore: clamp(member.dependencyScore ?? 0.5),
    reliabilityScore: clamp(member.reliabilityScore ?? 0.5),
    activityScore,
    responseScore,
    metrics: {
      totalExpenses: member.totalExpenses ?? 0,
      totalChores: member.totalChores ?? 0,
      completedChores: Math.round((member.totalChores ?? 0) * completionRate),
      pendingChores: Math.round((member.totalChores ?? 0) * (1 - completionRate)),
      averageResponseTime: member.responseTime ?? 24,
      completionRate,
      settlementRate: clamp(0.8 + (member.totalExpenses ?? 0) / 500),
      groupParticipation: clamp((member.groupsJoined ?? 0) / 10),
      friendInteractions: member.friendsCount ?? 0,
      lastActivityDays: daysBetween(member.lastActiveAt),
    },
    history: [],
    lastUpdated: member.lastActiveAt ?? new Date(),
    nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  };
};

interface CommunityMetaState {
  members: CommunityMember[];
  dependencyScores: DependencyScore[];
  insights: CommunityInsight[];
  reliabilityScores: ReliabilityScore[];
  badges: CommunityBadge[];
  vibeTags: VibeTag[];
  leaderboards: CommunityLeaderboard[];
  events: CommunityEvent[];
  announcements: CommunityAnnouncement[];
  isLoading: boolean;
  isEnsuringMember: boolean; // Guard to prevent concurrent calls
  loadMembers: () => Promise<void>;
  ensureCurrentUserMember: () => Promise<void>;
  loadDependencyScores: () => Promise<void>;
  loadInsights: () => Promise<void>;
  loadReliabilityScores: () => Promise<void>;
  loadBadges: () => Promise<void>;
  loadVibeTags: () => Promise<void>;
  loadLeaderboards: () => Promise<void>;
  loadEvents: () => Promise<void>;
  addVibeTag: (tag: Omit<VibeTag, "id">) => Promise<void>;
  createEvent: (event: Omit<CommunityEvent, "id">) => Promise<CommunityEvent>;
  calculateTrustMetrics: (userId: string) => Promise<void>;
  getReliabilityScore: (userId: string) => ReliabilityScore | null;
  getUserBadges: (userId: string) => CommunityBadge[];
  getUserVibeTags: (userId: string) => VibeTag[];
  clear: () => void;
}

export const useCommunityMetaStore = create<CommunityMetaState>((set, get) => ({
  members: [],
  dependencyScores: [],
  insights: [],
  reliabilityScores: [],
  badges: [],
  vibeTags: [],
  leaderboards: [],
  events: [],
  announcements: [],
  isLoading: false,
  isEnsuringMember: false, // Guard flag

  async loadMembers() {
    // Prevent concurrent loads
    if (get().isLoading) {
      return;
    }
    
    set({ isLoading: true });
    try {
      const members = await communityOperations.getCommunityMembers(50);
      set({ members });
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Failed to load members:", error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  async ensureCurrentUserMember() {
    // Guard: Prevent concurrent calls
    if (get().isEnsuringMember) {
      return;
    }

    try {
      const userId = getCurrentUserId();
      if (!userId) {
        return;
      }

      // Check if member already exists in store first (fast path)
      const existingInStore = get().members.find((member) => member.userId === userId);
      if (existingInStore) {
        return;
      }

      set({ isEnsuringMember: true });

      const currentUser = useAuthStore.getState().currentUser;
      
      // Only fetch if not in store - use smaller limit for efficiency
      // Note: This will be called after loadMembers() in loadCommunityOverview,
      // so if members were just loaded, we should check store again first
      const state = get();
      if (state.members.length > 0) {
        // Members were just loaded, check again
        const found = state.members.find((member) => member.userId === userId);
        if (found) {
          set({ isEnsuringMember: false });
          return;
        }
      }
      
      const existingMembers = await communityOperations.getCommunityMembers(50);
      const existing = existingMembers.find((member) => member.userId === userId);
      
      if (existing) {
        // Update store with found member
        set((state) => ({
          members: state.members.some(m => m.userId === userId) 
            ? state.members 
            : [...state.members, existing],
          isEnsuringMember: false,
        }));
        return;
      }

      // Member doesn't exist, create it
      await communityOperations.createCommunityMember({
        id: userId,
        userId,
        userName: currentUser?.name ?? "User",
        userEmail: currentUser?.email ?? "",
        profilePicture: currentUser?.profilePicture,
        isVisible: true,
        showInDirectory: true,
        showDependencyScore: true,
        lastActiveAt: new Date(),
        totalExpenses: 0,
        totalChores: 0,
        totalPoints: 0,
        dependencyScore: 0.5,
        reliabilityScore: 0.8,
        responseTime: 24,
        completionRate: 0.9,
        groupsJoined: 0,
        friendsCount: 0,
        reputation: 100,
      });

      set({ isEnsuringMember: false });
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Error ensuring community membership:", error);
      set({ isEnsuringMember: false });
    }
  },

  async loadDependencyScores() {
    set({ isLoading: true });
    try {
      const members = await communityOperations.getCommunityMembers(200);
      const scores = members.map(buildDependencyScore);
      set({ dependencyScores: scores });
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Failed to load dependency scores:", error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  async loadInsights() {
    // Prevent concurrent loads
    const state = get();
    if (state.isLoading) {
      return;
    }
    
    // If we already have insights, skip (unless force refresh is needed)
    if (state.insights.length > 0) {
      return;
    }
    
    set({ isLoading: true });
    try {
      const insights = await communityOperations.getCommunityInsights(10);
      set({ insights });
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Failed to load insights:", error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  async loadReliabilityScores() {
    set({ isLoading: true });
    try {
      const userId = getCurrentUserId();
      if (!userId) {
        devConsole.warn("⚠️ [CommunityMetaStore] No userId while loading reliability scores");
        return;
      }

      const score = await advancedFeaturesService.reliability.trust.recalculateUserScore(userId);
      set({ reliabilityScores: score ? [score] : [] });
    } catch (error) {
      if (!(error instanceof Error && error.message.includes("Could not load bundle"))) {
        devConsole.error("❌ [CommunityMetaStore] Failed to load reliability scores:", error);
      }
    } finally {
      set({ isLoading: false });
    }
  },

  async loadBadges() {
    set({ isLoading: true });
    try {
      const badges = await communityService.meta.getAllBadges();
      set({ badges: Array.isArray(badges) ? badges : [] });
    } catch (error) {
      if (!(error instanceof Error && error.message.includes("Could not load bundle"))) {
        devConsole.error("❌ [CommunityMetaStore] Failed to load badges:", error);
      }
    } finally {
      set({ isLoading: false });
    }
  },

  async loadVibeTags() {
    set({ isLoading: true });
    try {
      const tags = await communityService.meta.getAllVibeTags();
      set({ vibeTags: Array.isArray(tags) ? tags : [] });
    } catch (error) {
      if (!(error instanceof Error && error.message.includes("Could not load bundle"))) {
        devConsole.error("❌ [CommunityMetaStore] Failed to load vibe tags:", error);
      }
    } finally {
      set({ isLoading: false });
    }
  },

  async loadLeaderboards() {
    set({ isLoading: true });
    try {
      const leaderboards = await communityService.meta.getCommunityLeaderboards({
        type: "reliability",
        scope: "global",
        period: "all",
      });
      set({
        leaderboards: Array.isArray(leaderboards) ? leaderboards : [leaderboards],
      });
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Failed to load leaderboards:", error);
      set({ leaderboards: [] });
    } finally {
      set({ isLoading: false });
    }
  },

  async loadEvents() {
    set({ isLoading: true });
    try {
      const events = await communityService.events.getEvents({ pageSize: 10 });
      set({ events });
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Failed to load events:", error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  async addVibeTag(tagData) {
    const userId = getCurrentUserId();
    if (!userId) {
      throw new Error("Authentication required");
    }

    try {
      const tagId = await communityService.meta.addVibeTag({
        ...tagData,
        userId,
      });

      const newTag: VibeTag = {
        id: tagId,
        ...tagData,
        userId,
        addedBy: userId,
        addedAt: new Date(),
        isVerified: false,
        verificationCount: 0,
      };

      set((state) => ({
        vibeTags: [...state.vibeTags, newTag],
      }));
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Failed to add vibe tag:", error);
      throw error;
    }
  },

  async createEvent(eventData) {
    const userId = getCurrentUserId();
    if (!userId) {
      throw new Error("Authentication required");
    }

    const currentUser = useAuthStore.getState().currentUser;
    const eventsApi = communityService.events;

    try {
      const eventId = await eventsApi.createEvent({
        ...eventData,
        organizerId: userId,
        organizerName: currentUser?.name ?? "User",
      });

      const createdEvent = await eventsApi.getEvent(eventId);
      if (!createdEvent) {
        throw new Error("Failed to fetch created event");
      }

      set((state) => ({
        events: [createdEvent, ...state.events],
      }));

      return createdEvent;
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Failed to create event:", error);
      throw error;
    }
  },

  async calculateTrustMetrics(userId) {
    try {
      const { useSharedExpenseStore } = await import("./useSharedExpenseStore");
      const { useFriendsStore } = await import("./useFriendsStore");
      const { useChoreStore } = await import("../../useChoreStore");

      const { expenses, transactions } = useSharedExpenseStore.getState();
      const { friends } = useFriendsStore.getState();
      const { chores } = useChoreStore.getState();

      const trustMetrics = await advancedFeaturesService.reliability.trust.calculate({
        userId,
        expenses,
        chores: chores || [],
        transactions,
        friends,
        groups: [],
      });

      set((state) => ({
        reliabilityScores: state.reliabilityScores
          .filter((score) => score.userId !== userId)
          .concat(trustMetrics),
      }));
    } catch (error) {
      devConsole.error("❌ [CommunityMetaStore] Failed to calculate trust metrics:", error);
    }
  },

  getReliabilityScore(userId) {
    return get().reliabilityScores.find((score) => score.userId === userId) ?? null;
  },

  getUserBadges(userId) {
    return get().badges.filter((badge) => badge.userId === userId);
  },

  getUserVibeTags(userId) {
    return get().vibeTags.filter((tag) => tag.userId === userId);
  },

  clear() {
    set({
      members: [],
      dependencyScores: [],
      insights: [],
      reliabilityScores: [],
      badges: [],
      vibeTags: [],
      leaderboards: [],
      events: [],
      announcements: [],
    });
  },
}));


