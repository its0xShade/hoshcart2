const faNumber = new Intl.NumberFormat("fa-IR");

export function faDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

export function formatToman(irr: number): string {
  return faNumber.format(Math.round(irr / 10));
}

export function formatIrr(irr: number): string {
  return faNumber.format(irr);
}

export function formatUsdt(usdt: string | number): string {
  const value = Number(usdt);
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(value);
}

export function usdFromIrr(irr: number, usdToman: number): number {
  if (!usdToman || usdToman <= 0) return 0;
  return (irr / 10) / usdToman;
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("fa-IR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

export function formatRate(usdToman: number): string {
  return faNumber.format(Math.round(usdToman));
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "ثبت نشده";
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(new Date(iso));
  } catch {
    return "ثبت نشده";
  }
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "ثبت نشده";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "ثبت نشده";
  }
}

export function daysLeft(iso?: string | null): number {
  if (!iso) return 0;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86_400_000));
}

export const ORDER_STATUS: Record<string, { label: string; tone: "mint" | "amber" | "rose" | "ice" | "muted" }> = {
  pending_payment: { label: "در انتظار پرداخت", tone: "amber" },
  paid: { label: "پرداخت‌شده", tone: "ice" },
  delivered: { label: "تحویل‌شده", tone: "mint" },
  cancelled: { label: "لغوشده", tone: "muted" },
  expired: { label: "منقضی", tone: "muted" },
  refunded: { label: "بازگشت وجه", tone: "rose" },
};

export function statusLabel(status: string): string {
  return ORDER_STATUS[status]?.label ?? status;
}

export function statusTone(status: string): "mint" | "amber" | "rose" | "ice" | "muted" {
  return ORDER_STATUS[status]?.tone ?? "muted";
}
