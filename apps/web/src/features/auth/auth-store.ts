import type { UserDto } from '@pirma/shared';
import { create } from 'zustand';

interface AuthState {
  user: UserDto | null;
  setUser: (user: UserDto) => void;
  clear: () => void;
}

/** Not persisted: the httpOnly cookie and GET /auth/me are the source of truth. */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clear: () => set({ user: null }),
}));
