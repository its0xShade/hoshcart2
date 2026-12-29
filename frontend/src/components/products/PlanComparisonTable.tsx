import { StatusPill } from "@/components/ui/StatusPill";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import type { Plan, Rate } from "@/lib/types";

export function PlanComparisonTable({ plans, rate = null }: { plans: Plan[]; rate?: Rate | null }) {
  const active = plans.filter((p) => p.is_active);
  if (active.length < 2) return null;

  return (
    <section className="mt-12">
      <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">مقایسه پلن‌ها</h2>
      <div className="glass mt-5 overflow-x-auto rounded-[24px]">
        <table className="w-full min-w-[520px] text-right text-sm">
          <thead className="border-b border-[var(--separator)] bg-[var(--surface-2)] text-ink-muted">
            <tr>
              <th className="px-4 py-3.5 font-semibold">پلن</th>
              <th className="px-4 py-3.5 font-semibold">مدت گارانتی</th>
              <th className="px-4 py-3.5 font-semibold">قیمت کل</th>
              <th className="px-4 py-3.5 font-semibold">هزینه روزانه</th>
              <th className="px-4 py-3.5 font-semibold">وضعیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--separator)]">
            {active.map((plan) => {
              const daily = Math.round(plan.price_irr / Math.max(1, plan.duration_days));
              const discount =
                plan.compare_at_price_irr && plan.compare_at_price_irr > plan.price_irr
                  ? Math.round((1 - plan.price_irr / plan.compare_at_price_irr) * 100)
                  : 0;
              return (
                <tr key={plan.id} className="transition-colors hover:bg-[var(--surface-2)]">
                  <td className="px-4 py-4 font-bold text-ink">
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <span>{plan.name}</span>
                      {discount > 0 ? (
                        <span className="inline-block whitespace-nowrap rounded-full bg-mint/14 px-2 py-0.5 text-[11px] font-bold leading-5 text-mint">
                          {faDigits(discount)}٪ تخفیف
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className="tabular px-4 py-4 text-ink-muted">{faDigits(plan.duration_days)} روز</td>
                  <td className="px-4 py-4">
                    <span className="tabular font-bold text-ink">{formatToman(plan.price_irr)} تومان</span>
                    {rate ? (
                      <span className="tabular block text-xs text-ink-faint">
                        ≈ {formatUsd(usdFromIrr(plan.price_irr, rate.usd_toman))} دلار
                      </span>
                    ) : null}
                  </td>
                  <td className="tabular px-4 py-4 text-ink-muted">{formatToman(daily)} تومان / روز</td>
                  <td className="px-4 py-4">
                    <StatusPill tone={plan.stock > 0 ? "mint" : "muted"} dot>
                      {plan.stock > 0 ? `${faDigits(plan.stock)} موجود` : "ناموجود"}
                    </StatusPill>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
