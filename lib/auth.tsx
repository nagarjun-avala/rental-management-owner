"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import type { UserDTO } from "@/contracts";
import { onSession, refreshSession } from "./api";

interface AuthState {
  user: UserDTO | null;
  ready: boolean;
}
const Ctx = createContext<AuthState>({ user: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, ready: false });
  useEffect(() => {
    const off = onSession((r) => setState({ user: r?.user ?? null, ready: true }));
    refreshSession().then((r) => setState({ user: r?.user ?? null, ready: true }));
    return () => {
      off();
    };
  }, []);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** Renders children only for a signed-in user; otherwise sends them to /login?next=... */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (ready && !user) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [ready, user, router, path]);
  if (!ready || !user) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  return <>{children}</>;
}
