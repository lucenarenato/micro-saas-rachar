import { create } from 'zustand';
import { authApi, tokenStorage } from '../lib/api';
import { Profile } from '../types';

interface AuthState {
  token: string | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;

  initialize: () => Promise<void>;
  setToken: (token: string | null) => void;
  setProfile: (profile: Profile | null) => void;
  fetchProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  profile: null,
  loading: false,
  initialized: false,

  initialize: async () => {
    const token = await tokenStorage.get();
    if (token) {
      set({ token, initialized: false });
      await get().fetchProfile();
    }
    set({ initialized: true });
  },

  setToken: (token) => set({ token }),

  setProfile: (profile) => set({ profile }),

  fetchProfile: async () => {
    set({ loading: true });
    const { data, error } = await authApi.me();
    if (!error && data) {
      set({ profile: data, loading: false });
    } else {
      // Token inválido ou expirado
      await tokenStorage.remove();
      set({ token: null, profile: null, loading: false });
    }
  },

  signOut: async () => {
    set({ loading: true });
    await authApi.logout();
    await tokenStorage.remove();
    set({ token: null, profile: null, loading: false, initialized: true });
  },
}));
