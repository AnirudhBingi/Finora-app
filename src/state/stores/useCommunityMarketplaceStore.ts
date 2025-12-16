import { create } from "zustand";
import { QueryDocumentSnapshot, DocumentData } from "firebase/firestore";

// ✅ PHASE 3: Use direct type imports from domain-specific files
import type { MarketplaceItem } from "../../types/community";
import { communityService } from "../../services/facade/communityService";
import { devConsole } from "../../utils/consoleCleanup";
import { getCurrentUserId } from "../../utils/authUtils";
import { useAuthStore } from "../useAuthStore";

type MarketplacePaginationState = {
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
};

interface CommunityMarketplaceState {
  items: MarketplaceItem[];
  isLoading: boolean;
  pagination: MarketplacePaginationState;
  loadMarketplaceItems: (options?: { loadMore?: boolean }) => Promise<void>;
  createMarketplaceItem: (item: Omit<MarketplaceItem, "id">) => Promise<MarketplaceItem>;
  updateMarketplaceItem: (item: MarketplaceItem) => void;
  removeMarketplaceItem: (itemId: string) => void;
  syncMarketplaceItems: (items: MarketplaceItem[]) => void;
  clear: () => void;
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const byId = new Map<string, T>();
  items.forEach((item) => byId.set(item.id, item));
  return Array.from(byId.values());
}

export const useCommunityMarketplaceStore = create<CommunityMarketplaceState>((set, get) => ({
  items: [],
  isLoading: false,
  pagination: {
    lastDoc: null,
    hasMore: true,
  },

  async loadMarketplaceItems(options = {}) {
    const { loadMore = false } = options;
    const { pagination, items } = get();
    const marketplaceApi = communityService.marketplace;

    set({ isLoading: true });

    try {
      const lastDoc = loadMore ? pagination.lastDoc : null;
      const result = await marketplaceApi.getMarketplaceItems({
        pageSize: 10,
        lastDocSnapshot: lastDoc ?? undefined,
      });

      const loadedItems = result.items ?? [];
      const nextItems = loadMore ? dedupeById([...items, ...loadedItems]) : loadedItems;

      set({
        items: nextItems,
        pagination: {
          lastDoc: result.lastDoc ?? null,
          hasMore: Boolean(result.hasMore),
        },
      });
    } catch (error) {
      devConsole.error("❌ [MarketplaceStore] Failed to load items:", error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  async createMarketplaceItem(itemData) {
    const userId = getCurrentUserId();
    if (!userId) {
      throw new Error("Authentication required");
    }

    const currentUser = useAuthStore.getState().currentUser;
    const marketplaceApi = communityService.marketplace;

    try {
      const itemId = await marketplaceApi.createMarketplaceItem({
        ...itemData,
        userId,
        userName: currentUser?.name ?? "User",
      });

      const createdItem = await marketplaceApi.getMarketplaceItem(itemId);
      if (!createdItem) {
        throw new Error("Failed to fetch created marketplace item");
      }

      set((state) => ({
        items: dedupeById([createdItem, ...state.items]),
      }));

      return createdItem;
    } catch (error) {
      devConsole.error("❌ [MarketplaceStore] Failed to create item:", error);
      throw error;
    }
  },

  updateMarketplaceItem(item) {
    set((state) => ({
      items: dedupeById(
        state.items.map((existing) => (existing.id === item.id ? { ...existing, ...item } : existing))
      ),
    }));
  },

  removeMarketplaceItem(itemId) {
    set((state) => ({
      items: state.items.filter((item) => item.id !== itemId),
    }));
  },

  syncMarketplaceItems(items) {
    set({
      items: dedupeById(items),
    });
  },

  clear() {
    set({
      items: [],
      pagination: { lastDoc: null, hasMore: true },
    });
  },
}));


