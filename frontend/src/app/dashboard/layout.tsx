import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { getCurrentUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    const headerStore = await headers();
    const rawPath = headerStore.get("x-pathname") ?? "/dashboard";
    const safeNext = rawPath.startsWith("/dashboard") ? rawPath : "/dashboard";
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <DashboardNav user={user} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
