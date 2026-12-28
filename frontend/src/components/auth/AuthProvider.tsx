"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { User } from "@/lib/types";

const AuthContext = createContext<{ user: User | null; loading: boolean }>({
  user: null,
  loading: false,
});

export function useAuth() {
  return useContext(AuthContext);
}

function hasSessionHint(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split(";").some((part) => part.trim().startsWith("hoosh_logged_in=1"));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (!hasSessionHint()) {
        if (active) setUser(null);
        return;
      }
      setLoading(true);
      fetch("/api/auth/me", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active) setUser(data && data.id ? (data as User) : null);
        })
        .catch(() => {
          /* ignore transient network errors */
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    sync();
    window.addEventListener("hoosh-auth-changed", sync);
    return () => {
      active = false;
      window.removeEventListener("hoosh-auth-changed", sync);
    };
  }, []);

  return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>;
}
