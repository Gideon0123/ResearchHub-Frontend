"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api/endpoints";
import { tokenStore } from "@/lib/auth/token";
import type { User } from "@/types";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const refreshUser = useCallback(async () => {
    try {
      const profile = await authApi.me();
      setUser(profile);
    } catch {
      setUser(null);
      tokenStore.clear();
    }
  }, []);
  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);
  const signIn = useCallback(
    async (email: string, password: string) => {
      const response = await authApi.login({ email, password });
      const payload = response.data?.data ?? response.data;
      const token = payload?.authResponse?.accessToken;
      if (token) tokenStore.set(token);
      const nextUser = payload?.userResponse;
      if (nextUser)
        setUser({
          id: nextUser.userId,
          userId: nextUser.userId,
          firstName: nextUser.firstName,
          lastName: nextUser.lastName,
          email: nextUser.email,
          username: nextUser.username,
          role: nextUser.role,
          status: nextUser.status,
          accountNonLocked: nextUser.accountNonLocked,
        });
      else await refreshUser();
      router.replace("/app");
    },
    [refreshUser, router],
  );
  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      tokenStore.clear();
      setUser(null);
      router.replace("/login");
    }
  }, [router]);
  const value = useMemo(
    () => ({ user, loading, signIn, signOut, refreshUser }),
    [user, loading, signIn, signOut, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
