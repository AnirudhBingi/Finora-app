import { communityErrorHandler } from "../../utils/communityErrorHandler";
import { devConsole } from "../../utils/consoleCleanup";
import { getCurrentUserId } from "../../utils/authUtils";
import { InteractionManager } from "react-native";
// Lazy-load stores and services to avoid bundling all graphs at module parse time
// (Metro will only resolve them when this function is called)

interface CommunityOverviewOptions {
  forceRefresh?: boolean;
}

// Guard to prevent concurrent calls to loadCommunityOverview
let isLoadingOverview = false;

// Lazy-load communityService to avoid loading it until function is called
let communityServiceCache: typeof import("../../services/facade/communityService").communityService | null = null;

async function getCommunityService() {
  if (communityServiceCache) {
    return communityServiceCache;
  }
  const module = await import("../../services/facade/communityService");
  communityServiceCache = module.communityService;
  return communityServiceCache;
}

export async function loadCommunityOverview(options: CommunityOverviewOptions = {}) {
  const { forceRefresh = false } = options;
  
  // Guard: Prevent concurrent calls unless force refresh
  if (isLoadingOverview && !forceRefresh) {
    return;
  }
  
  isLoadingOverview = true;
  
  try {
    const userId = getCurrentUserId();
    
    // ✅ LAZY LOAD: Load communityService only when function is called
    const services = await getCommunityService();
    const communityCache = services.cache;

  const { useCommunityPostsStore } = require("./useCommunityPostsStore");
  const { useCommunityMarketplaceStore } = require("./useCommunityMarketplaceStore");
  const { useCommunityRoomsStore } = require("./useCommunityRoomsStore");
  const { useCommunityMetaStore } = require("./useCommunityMetaStore");

  const postsStore = useCommunityPostsStore.getState();
  const marketplaceStore = useCommunityMarketplaceStore.getState();
  const roomsStore = useCommunityRoomsStore.getState();
  const metaStore = useCommunityMetaStore.getState();

  const cachedPosts = !forceRefresh && userId ? communityCache.posts.get(userId) : null;
  const cachedItems = !forceRefresh && userId ? communityCache.marketplace.get(userId) : null;
  const cachedRooms = !forceRefresh && userId ? communityCache.rooms.get(userId) : null;

  // Phase 1: Show primary feed fast (posts, marketplace, rooms) sequentially

  if (cachedPosts) {
    devConsole.log("📦 [CommunityOverview] Using cached posts");
    postsStore.syncPosts(cachedPosts);
  } else {
    await postsStore.loadPosts({ loadMore: false });
    if (userId) {
      communityCache.posts.set(userId, useCommunityPostsStore.getState().posts);
    }
  }

  if (cachedItems) {
    devConsole.log("📦 [CommunityOverview] Using cached marketplace items");
    marketplaceStore.syncMarketplaceItems(cachedItems);
  } else {
    await marketplaceStore.loadMarketplaceItems({ loadMore: false });
    if (userId) {
      communityCache.marketplace.set(userId, useCommunityMarketplaceStore.getState().items);
    }
  }

  if (cachedRooms) {
    devConsole.log("📦 [CommunityOverview] Using cached room listings");
    roomsStore.syncRoomListings(cachedRooms);
  } else {
    await roomsStore.loadRoomListings({ loadMore: false });
    if (userId) {
      communityCache.rooms.set(userId, useCommunityRoomsStore.getState().roomListings);
    }
  }

  // Always attempt roommate searches, but not critical for first paint
  try {
    await roomsStore.loadRoommateSearches();
  } catch (error) {
    communityErrorHandler.handleDataLoadingError("Roommate Searches", error, {
      showAlert: false,
      logError: true,
    });
  }

  // Phase 2: Non-critical, heavier modules in small batches after interactions
  await new Promise<void>((resolve) => {
    InteractionManager.runAfterInteractions(() => resolve());
  });

  const phase2Tasks: Array<() => Promise<void>> = [
    async () => {
      await metaStore.loadEvents().catch((error: unknown) => {
        communityErrorHandler.handleDataLoadingError("Community Events", error, { showAlert: false, logError: true });
      });
    },
    async () => {
      // Load members first, then ensure current user member (which will use loaded members)
      await metaStore.loadMembers().catch((error: unknown) => {
        communityErrorHandler.handleDataLoadingError("Community Members", error, { showAlert: false, logError: true });
      });
      // ensureCurrentUserMember will check store first, so it won't duplicate the fetch
      await metaStore.ensureCurrentUserMember().catch((error: unknown) => {
        communityErrorHandler.handleDataLoadingError("Community Membership", error, { showAlert: false, logError: true });
      });
    },
    async () => {
      // Heaviest: reliability + insights + leaderboards → run one-by-one with micro-yields
      await metaStore.loadReliabilityScores().catch((error: unknown) => {
        communityErrorHandler.handleDataLoadingError("Reliability Scores", error, { showAlert: false, logError: true });
      });
    },
    async () => {
      await metaStore.loadInsights().catch((error: unknown) => {
        communityErrorHandler.handleDataLoadingError("Community Insights", error, { showAlert: false, logError: true });
      });
    },
    async () => {
      await metaStore.loadLeaderboards().catch((error: unknown) => {
        communityErrorHandler.handleDataLoadingError("Community Leaderboards", error, { showAlert: false, logError: true });
      });
    },
    async () => {
      await metaStore.loadBadges().catch((error: unknown) => {
        communityErrorHandler.handleDataLoadingError("Community Badges", error, { showAlert: false, logError: true });
      });
    },
    async () => {
      await metaStore.loadVibeTags().catch((error: unknown) => {
        communityErrorHandler.handleDataLoadingError("Community Vibe Tags", error, { showAlert: false, logError: true });
      });
    },
  ];

  for (const run of phase2Tasks) {
    // Micro-yield between tasks to keep Metro/JS heap pressure low
    // and allow RN to render frames
    // eslint-disable-next-line no-await-in-loop
    await run();
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, 0));
  }

  devConsole.log("✅ [CommunityOverview] Data load complete", {
    posts: useCommunityPostsStore.getState().posts.length,
    marketplace: useCommunityMarketplaceStore.getState().items.length,
    rooms: useCommunityRoomsStore.getState().roomListings.length,
    roommateSearches: useCommunityRoomsStore.getState().roommateSearches.length,
    events: useCommunityMetaStore.getState().events.length,
  });

    // Fetch announcements opportunistically (not cached)
    try {
      const announcements = await services.events.getAnnouncements?.();
      if (announcements) {
        useCommunityMetaStore.setState({ announcements });
      }
    } catch (error) {
      devConsole.warn("⚠️ [CommunityOverview] Failed to load announcements:", error);
    }
  } finally {
    isLoadingOverview = false;
  }
}


