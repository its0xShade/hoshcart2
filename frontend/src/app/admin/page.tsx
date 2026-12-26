import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminPanel } from "@/components/admin/AdminPanel";
import { serverFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import type { Product } from "@/lib/types";

export const metadata: Metadata = { title: "پنل ادمین" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || !user.is_admin) notFound();
  const products = (await serverFetch<Product[]>("/products")) ?? [];
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <AdminPanel products={products} />
    </div>
  );
}
