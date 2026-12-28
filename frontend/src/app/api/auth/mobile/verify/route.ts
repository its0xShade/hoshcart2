import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { API_INTERNAL } from "@/lib/api";
import { TOKEN_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  try {
    const res = await fetch(`${API_INTERNAL}/api/auth/mobile/verify`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ detail: data.detail ?? "تایید کد ناموفق بود" }, { status: res.status });
    }
    const out = NextResponse.json({
      user: data.user,
      welcome_promo_code: data.welcome_promo_code ?? null,
    });
    out.cookies.set(TOKEN_COOKIE, data.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60,
    });
    out.cookies.set("hoosh_logged_in", "1", {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    if (data.refresh_token) {
      out.cookies.set("hoosh_refresh", data.refresh_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return out;
  } catch {
    return NextResponse.json({ detail: "سرویس در دسترس نیست" }, { status: 502 });
  }
}
