import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { AuthUser } from "@/lib/api";

interface AppState {
  started: boolean;
  loginOpen: boolean;
  mockIdx: number;
  authUser: AuthUser | null;
  authToken: string | null;
  setStarted: (v: boolean) => void;
  setLoginOpen: (v: boolean) => void;
  setMockIdx: (i: number) => void;
  nextMock: (total: number) => void;
  setAuthSession: (user: AuthUser, token: string) => void;
  clearAuthSession: () => void;
}

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      started: false,
      loginOpen: false,
      mockIdx: 0,
      authUser: null,
      authToken: null,
      setStarted: (v) => set({ started: v }),
      setLoginOpen: (v) => set({ loginOpen: v }),
      setMockIdx: (i) => set({ mockIdx: i }),
      nextMock: (total) => set((s) => ({ mockIdx: (s.mockIdx + 1) % total })),
      setAuthSession: (user, token) => set({ authUser: user, authToken: token }),
      clearAuthSession: () => set({ authUser: null, authToken: null }),
    }),
    {
      name: "copilot-session",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ authUser: state.authUser, authToken: state.authToken }),
    },
  ),
);
