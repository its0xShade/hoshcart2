import type { Metadata } from "next";

import { ReferralCard } from "@/components/referral/ReferralCard";
import { serverFetch } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { Referral } from "@/lib/types";

export const metadata: Metadata = { title: "دعوت دوستان" };
export const dynamic = "force-dynamic";

export default async function ReferralPage() {
  const token = await getToken();
  const referral = await serverFetch<Referral>("/referral", { token });
  if (!referral) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">دعوت دوستان</h1>
        <p className="mt-2 text-sm text-ink-muted">با معرفی هوش کارت به دوستانتان، اعتبار کیف پول بگیرید.</p>
      </div>
      <ReferralCard referral={referral} />
    </div>
  );
}
