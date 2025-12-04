import { create } from "zustand";
import { QueryDocumentSnapshot, DocumentData } from "firebase/firestore";

// ✅ PHASE 3: Use direct type imports from domain-specific files
import type { RoomListing, RoommateSearch } from "../../types/community";
import { communityService } from "../../services/facade/communityService";
import { devConsole } from "../../utils/consoleCleanup";
import { getCurrentUserId } from "../../utils/authUtils";
import { useAuthStore } from "../useAuthStore";

type RoomsPaginationState = {
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
};

interface CommunityRoomsState {
  roomListings: RoomListing[];
  roommateSearches: RoommateSearch[];
  isLoading: boolean;
  pagination: RoomsPaginationState;
  loadRoomListings: (options?: { loadMore?: boolean }) => Promise<void>;
  loadRoommateSearches: () => Promise<void>;
  createRoomListing: (listing: Omit<RoomListing, "id">) => Promise<RoomListing>;
  createRoommateSearch: (search: Omit<RoommateSearch, "id">) => Promise<RoommateSearch>;
  updateRoomListing: (listing: RoomListing) => void;
  removeRoomListing: (listingId: string) => void;
  syncRoomListings: (listings: RoomListing[]) => void;
  syncRoommateSearches: (searches: RoommateSearch[]) => void;
  clear: () => void;
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const byId = new Map<string, T>();
  items.forEach((item) => byId.set(item.id, item));
  return Array.from(byId.values());
}

export const useCommunityRoomsStore = create<CommunityRoomsState>((set, get) => ({
  roomListings: [],
  roommateSearches: [],
  isLoading: false,
  pagination: {
    lastDoc: null,
    hasMore: true,
  },

  async loadRoomListings(options = {}) {
    const { loadMore = false } = options;
    const { pagination, roomListings } = get();
    const roomsApi = communityService.rooms;

    set({ isLoading: true });

    try {
      const lastDoc = loadMore ? pagination.lastDoc : null;
      const result = await roomsApi.getRoomListings({
        pageSize: 10,
        lastDocSnapshot: lastDoc ?? undefined,
      });

      const loadedListings = result.listings ?? [];
      const nextListings = loadMore ? dedupeById([...roomListings, ...loadedListings]) : loadedListings;

      set({
        roomListings: nextListings,
        pagination: {
          lastDoc: result.lastDoc ?? null,
          hasMore: Boolean(result.hasMore),
        },
      });
    } catch (error) {
      devConsole.error("❌ [RoomsStore] Failed to load room listings:", error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  async loadRoommateSearches() {
    const roomsApi = communityService.rooms;
    set({ isLoading: true });

    try {
      const searches = await roomsApi.getRoommateSearches();
      set({ roommateSearches: dedupeById(searches) });
    } catch (error) {
      devConsole.error("❌ [RoomsStore] Failed to load roommate searches:", error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  async createRoomListing(listingData) {
    const userId = getCurrentUserId();
    if (!userId) {
      throw new Error("Authentication required");
    }

    const currentUser = useAuthStore.getState().currentUser;
    const roomsApi = communityService.rooms;

    try {
      const listingId = await roomsApi.createRoomListing({
        ...listingData,
        userId,
        userName: currentUser?.name ?? "User",
      });

      const createdListing = await roomsApi.getRoomListing(listingId);
      if (!createdListing) {
        throw new Error("Failed to fetch created room listing");
      }

      set((state) => ({
        roomListings: dedupeById([createdListing, ...state.roomListings]),
      }));

      return createdListing;
    } catch (error) {
      devConsole.error("❌ [RoomsStore] Failed to create room listing:", error);
      throw error;
    }
  },

  async createRoommateSearch(searchData) {
    const userId = getCurrentUserId();
    if (!userId) {
      throw new Error("Authentication required");
    }

    const currentUser = useAuthStore.getState().currentUser;
    const roomsApi = communityService.rooms;

    try {
      const searchId = await roomsApi.createRoommateSearch({
        ...searchData,
        userId,
        userName: currentUser?.name ?? "User",
      });

      const createdSearch = await roomsApi.getRoommateSearch(searchId);
      if (!createdSearch) {
        throw new Error("Failed to fetch created roommate search");
      }

      set((state) => ({
        roommateSearches: dedupeById([createdSearch, ...state.roommateSearches]),
      }));

      return createdSearch;
    } catch (error) {
      devConsole.error("❌ [RoomsStore] Failed to create roommate search:", error);
      throw error;
    }
  },

  updateRoomListing(listing) {
    set((state) => ({
      roomListings: dedupeById(
        state.roomListings.map((existing) =>
          existing.id === listing.id ? { ...existing, ...listing } : existing
        )
      ),
    }));
  },

  removeRoomListing(listingId) {
    set((state) => ({
      roomListings: state.roomListings.filter((listing) => listing.id !== listingId),
    }));
  },

  syncRoomListings(listings) {
    set({
      roomListings: dedupeById(listings),
    });
  },

  syncRoommateSearches(searches) {
    set({
      roommateSearches: dedupeById(searches),
    });
  },

  clear() {
    set({
      roomListings: [],
      roommateSearches: [],
      pagination: { lastDoc: null, hasMore: true },
    });
  },
}));


