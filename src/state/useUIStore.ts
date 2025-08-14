import { create } from "zustand";

export type BannerType = "info" | "success" | "warning" | "error";
export type ConfirmVariant = "default" | "destructive";

export interface BannerState {
  type: BannerType;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ConfirmState {
  visible: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  loading?: boolean;
  onConfirm?: () => void;
}

interface UIState {
  banner: BannerState | null;
  confirm: ConfirmState | null;
  showBanner: (b: Omit<BannerState, "onAction"> & { onAction?: () => void }) => void;
  hideBanner: () => void;
  showConfirm: (c: Omit<ConfirmState, "visible">) => void;
  setConfirmLoading: (loading: boolean) => void;
  hideConfirm: () => void;
}

export const useUIStore = create<UIState>((set, get) => ({
  banner: null,
  confirm: null,
  showBanner: (b) => set({ banner: { ...b } }),
  hideBanner: () => set({ banner: null }),
  showConfirm: (c) => set({ confirm: { visible: true, ...c } }),
  setConfirmLoading: (loading) => {
    const prev = get().confirm;
    if (!prev) return;
    set({ confirm: { ...prev, loading } });
  },
  hideConfirm: () => set({ confirm: null }),
}));
