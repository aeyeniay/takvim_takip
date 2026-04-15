import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@/types/user';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  updateUser: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      updateUser: (user) => set({ user }),
      logout: () => set({ user: null, token: null }),
    }),
    { name: 'takvim-auth' }
  )
);

/** Admin veya editor rolündeki kullanıcılar düzenleme yapabilir */
export function useCanEdit(): boolean {
  const user = useAuthStore(s => s.user);
  if (!user) return false;
  return !!user.is_admin || user.role === 'editor';
}
