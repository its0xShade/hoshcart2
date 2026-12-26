import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { getCurrentUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <DashboardNav user={user} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
