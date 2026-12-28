import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { API_INTERNAL } from "@/lib/api";
import { TOKEN_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(TOKEN_COOKIE)?.value;
  const refresh = req.cookies.get("hoosh_refresh")?.value;
  if (token || refresh) {
    try {
      await fetch(`${API_INTERNAL}/api/auth/logout`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ refresh_token: refresh ?? null }),
        cache: "no-store",
      });
    } catch {
      /* ignore backend error during logout */
    }
  }
  const out = NextResponse.json({ ok: true });
  out.cookies.set(TOKEN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  out.cookies.set("hoosh_refresh", "", { httpOnly: true, path: "/", maxAge: 0 });
  out.cookies.set("hoosh_logged_in", "", { httpOnly: false, path: "/", maxAge: 0 });
  return out;
}
