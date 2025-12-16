import { create } from "zustand";

export type ScrollDirection = "up" | "down" | "idle";

export interface ContextAction {
  key: string;
  label: string;
  icon: string;
  onPress: () => void;
  destructive?: boolean;
}

export interface RouteChromeState {
  scrollY: number;
  direction: ScrollDirection;
  progress: number;
  quickSettingsVisible: boolean;
  contextActions: ContextAction[];
  lastUpdated: number;
}

interface NavigationChromeStore {
  routes: Record<string, RouteChromeState>;
  updateRouteScroll: (
    route: string,
    payload: {
      scrollY: number;
      direction: ScrollDirection;
      progress: number;
    }
  ) => void;
  setQuickSettingsVisible: (route: string, visible: boolean) => void;
  registerContextActions: (route: string, actions: ContextAction[]) => void;
  resetRoute: (route: string) => void;
}

const defaultState: RouteChromeState = {
  scrollY: 0,
  direction: "idle",
  progress: 0,
  quickSettingsVisible: false,
  contextActions: [],
  lastUpdated: Date.now(),
};

export const useNavigationChromeStore = create<NavigationChromeStore>((set) => ({
  routes: {},
  updateRouteScroll: (route, payload) =>
    set((state) => {
      const existing = state.routes[route] ?? defaultState;
      return {
        routes: {
          ...state.routes,
          [route]: {
            ...existing,
            scrollY: payload.scrollY,
            direction: payload.direction,
            progress: Math.max(0, Math.min(1, payload.progress)),
            lastUpdated: Date.now(),
          },
        },
      };
    }),
  setQuickSettingsVisible: (route, visible) =>
    set((state) => {
      const existing = state.routes[route] ?? defaultState;
      if (existing.quickSettingsVisible === visible) {
        return state;
      }
      return {
        routes: {
          ...state.routes,
          [route]: {
            ...existing,
            quickSettingsVisible: visible,
            lastUpdated: Date.now(),
          },
        },
      };
    }),
  registerContextActions: (route, actions) =>
    set((state) => {
      const existing = state.routes[route] ?? defaultState;
      return {
        routes: {
          ...state.routes,
          [route]: {
            ...existing,
            contextActions: actions,
            lastUpdated: Date.now(),
          },
        },
      };
    }),
  resetRoute: (route) =>
    set((state) => {
      if (!state.routes[route]) {
        return state;
      }
      const { [route]: _, ...rest } = state.routes;
      return {
        routes: rest,
      };
    }),
}));

