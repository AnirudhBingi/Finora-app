import { create } from "zustand";
import { QueryDocumentSnapshot, DocumentData } from "firebase/firestore";

// ✅ PHASE 3: Use direct type imports from domain-specific files
import type { CommunityPost, FeedComment, FeedItem } from "../../types/community";
import { communityService } from "../../services/facade/communityService";
import { devConsole } from "../../utils/consoleCleanup";
import { getCurrentUserId } from "../../utils/authUtils";

const getAuthStore = () => require("../useAuthStore").useAuthStore;

type PostsPaginationState = {
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
};

interface CommunityPostsState {
  posts: CommunityPost[];
  feedItems: FeedItem[];
  feedComments: FeedComment[];
  isLoading: boolean;
  pagination: PostsPaginationState;
  loadPosts: (options?: { loadMore?: boolean }) => Promise<void>;
  prependPost: (post: CommunityPost) => void;
  upsertPost: (post: CommunityPost) => void;
  syncPosts: (posts: CommunityPost[]) => void;
  createPost: (post: Omit<CommunityPost, "id">) => Promise<CommunityPost>;
  clear: () => void;
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const map = new Map<string, T>();
  items.forEach((item) => {
    map.set(item.id, item);
  });
  return Array.from(map.values());
}

export const useCommunityPostsStore = create<CommunityPostsState>((set, get) => ({
  posts: [],
  feedItems: [],
  feedComments: [],
  isLoading: false,
  pagination: {
    lastDoc: null,
    hasMore: true,
  },

  async loadPosts(options = {}) {
    const { loadMore = false } = options;
    devConsole.log("🔄 [PostsStore] Loading posts", { loadMore });

    const { pagination, posts } = get();
    const postsApi = communityService.posts;

    set({ isLoading: true });

    try {
      const lastDoc = loadMore ? pagination.lastDoc : null;
      const result = await postsApi.getPosts({
        pageSize: 10,
        lastDocSnapshot: lastDoc ?? undefined,
      });

      const nextPosts = loadMore ? dedupeById([...posts, ...result.posts]) : result.posts;

      set({
        posts: nextPosts,
        pagination: {
          lastDoc: result.lastDoc ?? null,
          hasMore: Boolean(result.hasMore),
        },
      });
    } catch (error) {
      devConsole.error("❌ [PostsStore] Failed to load posts:", error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  prependPost(post) {
    set((state) => ({
      posts: dedupeById([post, ...state.posts]),
    }));
  },

  upsertPost(post) {
    set((state) => ({
      posts: dedupeById(
        state.posts.map((existing) => (existing.id === post.id ? { ...existing, ...post } : existing))
      ),
    }));
  },

  syncPosts(posts) {
    set({
      posts: dedupeById(posts),
    });
  },

  async createPost(postData) {
    const userId = getCurrentUserId();
    if (!userId) {
      throw new Error("Authentication required");
    }

    const currentUser = getAuthStore().getState().currentUser;
    const postsApi = communityService.posts;

    try {
      const postId = await postsApi.createPost({
        ...postData,
        userId,
        userName: currentUser?.name ?? "User",
      });

      const createdPost = await postsApi.getPost(postId);
      if (!createdPost) {
        throw new Error("Failed to fetch created post");
      }

      get().prependPost(createdPost);
      return createdPost;
    } catch (error) {
      devConsole.error("❌ [PostsStore] Failed to create post:", error);
      throw error;
    }
  },

  clear() {
    set({
      posts: [],
      feedItems: [],
      feedComments: [],
      pagination: { lastDoc: null, hasMore: true },
    });
  },
}));


