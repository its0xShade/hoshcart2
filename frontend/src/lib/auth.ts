import { cookies } from "next/headers";

import { serverFetch } from "./api";
import type { User } from "./types";

export const TOKEN_COOKIE = "hoosh_token";

export async function getToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(TOKEN_COOKIE)?.value ?? null;
}

export async function getCurrentUser(): Promise<User | null> {
  const token = await getToken();
  if (!token) return null;
  return serverFetch<User>("/auth/me", { token });
}
