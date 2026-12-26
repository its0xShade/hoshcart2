"use client";

import { useRouter } from "next/navigation";
import { Boxes, Pencil, Plus, Save, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatToman } from "@/lib/format";
import type { Plan, Product, ProductInput, PlanInput } from "@/lib/types";

type ProductForm = {
  slug: string;
  name: string;
  brand: string;
  tagline: string;
  description: string;
  features: string;
  accent: string;
  sort_order: string;
  is_active: boolean;
};

type PlanForm = {
  product_id: string;
  name: string;
  duration_days: string;
  price_irr: string;
  price_usdt: string;
  compare_at_price_irr: string;
  is_active: boolean;
  sort_order: string;
};

const emptyProduct: ProductForm = {
  slug: "",
  name: "",
  brand: "",
  tagline: "",
  description: "",
  features: "",
  accent: "#7DD3FC",
  sort_order: "0",
  is_active: true,
};

const emptyPlan: PlanForm = {
  product_id: "",
  name: "",
  duration_days: "30",
  price_irr: "",
  price_usdt: "",
  compare_at_price_irr: "",
  is_active: true,
  sort_order: "0",
};

export function ProductsManager({ products }: { products: Product[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const [productOpen, setProductOpen] = useState(false);
  const [productEditingId, setProductEditingId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProduct);

  const [planOpen, setPlanOpen] = useState(false);
  const [planEditingId, setPlanEditingId] = useState<string | null>(null);
  const [planForm, setPlanForm] = useState<PlanForm>(emptyPlan);

  function setP<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setProductForm((prev) => ({ ...prev, [key]: value }));
  }

  function setPl<K extends keyof PlanForm>(key: K, value: PlanForm[K]) {
    setPlanForm((prev) => ({ ...prev, [key]: value }));
  }

  function openCreateProduct() {
    setProductEditingId(null);
    setProductForm(emptyProduct);
    setProductOpen(true);
    setPlanOpen(false);
  }

  function openEditProduct(product: Product) {
    setProductEditingId(product.id);
    setProductForm({
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      tagline: product.tagline,
      description: product.description,
      features: product.features.join("\n"),
      accent: product.accent || "#7DD3FC",
      sort_order: String(product.sort_order),
      is_active: product.is_active,
    });
    setProductOpen(true);
    setPlanOpen(false);
  }

  function openCreatePlan(productId: string) {
    setPlanEditingId(null);
    setPlanForm({ ...emptyPlan, product_id: productId });
    setPlanOpen(true);
    setProductOpen(false);
  }

  function openEditPlan(plan: Plan) {
    setPlanEditingId(plan.id);
    setPlanForm({
      product_id: plan.id ? (products.find((p) => p.plans.some((pl) => pl.id === plan.id))?.id ?? "") : "",
      name: plan.name,
      duration_days: String(plan.duration_days),
      price_irr: String(plan.price_irr),
      price_usdt: String(plan.price_usdt),
      compare_at_price_irr: plan.compare_at_price_irr ? String(plan.compare_at_price_irr) : "",
      is_active: plan.is_active,
      sort_order: "0",
    });
    setPlanOpen(true);
    setProductOpen(false);
  }

  async function saveProduct() {
    if (productForm.name.trim().length < 2 || productForm.slug.trim().length < 2) {
      toast("نام و اسلاگ محصول را کامل وارد کنید", "error");
      return;
    }
    const payload: ProductInput = {
      slug: productForm.slug.trim().toLowerCase(),
      name: productForm.name.trim(),
      brand: productForm.brand.trim(),
      tagline: productForm.tagline.trim(),
      description: productForm.description.trim(),
      features: productForm.features
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      accent: productForm.accent.trim() || "#7DD3FC",
      sort_order: Number(productForm.sort_order) || 0,
      is_active: productForm.is_active,
    };
    setBusy("product");
    try {
      if (productEditingId) {
        await api.adminUpdateProduct(productEditingId, payload);
        toast("محصول ویرایش شد", "success");
      } else {
        await api.adminCreateProduct(payload);
        toast("محصول جدید ایجاد شد", "success");
      }
      setProductOpen(false);
      setProductEditingId(null);
      router.refresh();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "ذخیره محصول ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  async function savePlan() {
    if (!planForm.product_id) {
      toast("محصول را انتخاب کنید", "error");
      return;
    }
    if (planForm.name.trim().length < 2 || !Number(planForm.price_irr)) {
      toast("نام پلن و قیمت ریالی را وارد کنید", "error");
      return;
    }
    const payload: PlanInput = {
      product_id: planForm.product_id,
      name: planForm.name.trim(),
      duration_days: Number(planForm.duration_days) || 30,
      price_irr: Number(planForm.price_irr) || 0,
      price_usdt: planForm.price_usdt.trim() || "0",
      compare_at_price_irr: planForm.compare_at_price_irr ? Number(planForm.compare_at_price_irr) : null,
      is_active: planForm.is_active,
      sort_order: Number(planForm.sort_order) || 0,
    };
    setBusy("plan");
    try {
      if (planEditingId) {
        await api.adminUpdatePlan(planEditingId, payload);
        toast("پلن ویرایش شد", "success");
      } else {
        await api.adminCreatePlan(payload);
        toast("پلن جدید ایجاد شد", "success");
      }
      setPlanOpen(false);
      setPlanEditingId(null);
      router.refresh();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "ذخیره پلن ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Boxes className="size-4 text-ice" aria-hidden />
            مدیریت محصولات و پلن‌ها
          </h2>
          <p className="mt-1.5 text-[12px] text-ink-muted">
            {faDigits(products.length)} محصول و {faDigits(products.reduce((sum, p) => sum + p.plans.length, 0))} پلن
          </p>
        </div>
        <Button size="sm" onClick={openCreateProduct}>
          <Plus className="size-3.5" aria-hidden />
          محصول جدید
        </Button>
      </div>

      {productOpen ? (
        <div className="glass-strong rounded-[24px] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-ink">{productEditingId ? "ویرایش محصول" : "محصول جدید"}</h3>
            <button
              type="button"
              onClick={() => setProductOpen(false)}
              className="grid size-9 cursor-pointer place-items-center rounded-xl text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
              aria-label="بستن فرم"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="نام محصول" name="p-name" value={productForm.name} onChange={(e) => setP("name", e.target.value)} placeholder="مثلاً Gemini Advanced" />
            <Input label="اسلاگ" name="p-slug" value={productForm.slug} onChange={(e) => setP("slug", e.target.value)} dir="ltr" placeholder="gemini-advanced" />
            <Input label="برند" name="p-brand" value={productForm.brand} onChange={(e) => setP("brand", e.target.value)} placeholder="Google" />
            <Input label="رنگ شاخص" name="p-accent" value={productForm.accent} onChange={(e) => setP("accent", e.target.value)} dir="ltr" placeholder="#7DD3FC" />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input label="شعار" name="p-tagline" value={productForm.tagline} onChange={(e) => setP("tagline", e.target.value)} placeholder="یک خط معرفی کوتاه" />
            <Input label="ترتیب نمایش" name="p-sort" type="number" value={productForm.sort_order} onChange={(e) => setP("sort_order", e.target.value)} dir="ltr" />
          </div>
          <div className="mt-4">
            <Textarea label="توضیحات" name="p-desc" value={productForm.description} onChange={(e) => setP("description", e.target.value)} rows={3} />
          </div>
          <div className="mt-4">
            <Textarea
              label="ویژگی‌ها (هر خط یک ویژگی)"
              name="p-features"
              value={productForm.features}
              onChange={(e) => setP("features", e.target.value)}
              rows={4}
              placeholder={"دسترسی به جدیدترین مدل‌ها\nگارانتی تعویض ۳۰ روزه"}
            />
          </div>
          <label className="mt-4 flex w-fit cursor-pointer items-center gap-2 text-[13px] text-ink-muted">
            <input
              type="checkbox"
              checked={productForm.is_active}
              onChange={(e) => setP("is_active", e.target.checked)}
              className="size-4 cursor-pointer accent-[var(--ice)]"
            />
            محصول فعال باشد
          </label>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={saveProduct} loading={busy === "product"}>
              <Save className="size-3.5" aria-hidden />
              {productEditingId ? "ذخیره تغییرات" : "ایجاد محصول"}
            </Button>
            <Button variant="ghost" onClick={() => setProductOpen(false)}>
              انصراف
            </Button>
          </div>
        </div>
      ) : null}

      {planOpen ? (
        <div className="glass-strong rounded-[24px] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-ink">{planEditingId ? "ویرایش پلن" : "پلن جدید"}</h3>
            <button
              type="button"
              onClick={() => setPlanOpen(false)}
              className="grid size-9 cursor-pointer place-items-center rounded-xl text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
              aria-label="بستن فرم"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="plan-product" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
                محصول
              </label>
              <select
                id="plan-product"
                value={planForm.product_id}
                onChange={(e) => setPl("product_id", e.target.value)}
                className="h-12 w-full cursor-pointer rounded-[14px] border border-line bg-surface-2 px-3 text-sm text-ink focus:border-ice/50 focus:outline-none"
              >
                <option value="">انتخاب محصول</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>
            <Input label="نام پلن" name="pl-name" value={planForm.name} onChange={(e) => setPl("name", e.target.value)} placeholder="یک ماهه" />
            <Input label="مدت (روز)" name="pl-days" type="number" value={planForm.duration_days} onChange={(e) => setPl("duration_days", e.target.value)} dir="ltr" />
            <Input label="ترتیب" name="pl-sort" type="number" value={planForm.sort_order} onChange={(e) => setPl("sort_order", e.target.value)} dir="ltr" />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Input label="قیمت (ریال)" name="pl-price" type="number" value={planForm.price_irr} onChange={(e) => setPl("price_irr", e.target.value)} dir="ltr" hint={planForm.price_irr ? `${formatToman(Number(planForm.price_irr) || 0)} تومان` : undefined} />
            <Input label="قیمت USDT" name="pl-usdt" value={planForm.price_usdt} onChange={(e) => setPl("price_usdt", e.target.value)} dir="ltr" placeholder="12.90" />
            <Input label="قیمت قبل از تخفیف (ریال)" name="pl-compare" type="number" value={planForm.compare_at_price_irr} onChange={(e) => setPl("compare_at_price_irr", e.target.value)} dir="ltr" />
          </div>
          <label className="mt-4 flex w-fit cursor-pointer items-center gap-2 text-[13px] text-ink-muted">
            <input
              type="checkbox"
              checked={planForm.is_active}
              onChange={(e) => setPl("is_active", e.target.checked)}
              className="size-4 cursor-pointer accent-[var(--ice)]"
            />
            پلن فعال باشد
          </label>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={savePlan} loading={busy === "plan"}>
              <Save className="size-3.5" aria-hidden />
              {planEditingId ? "ذخیره تغییرات" : "ایجاد پلن"}
            </Button>
            <Button variant="ghost" onClick={() => setPlanOpen(false)}>
              انصراف
            </Button>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {products.map((product) => {
          const accent = product.accent || "#7DD3FC";
          return (
            <div key={product.id} className="glass rounded-[24px] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className="grid size-11 shrink-0 place-items-center rounded-2xl border border-line text-base font-bold"
                    style={{ background: `${accent}1f`, color: accent }}
                    aria-hidden
                  >
                    {(product.brand || product.name).slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15px] font-bold text-ink">{product.name}</h3>
                      <StatusPill tone={product.is_active ? "mint" : "muted"}>{product.is_active ? "فعال" : "غیرفعال"}</StatusPill>
                      <span className="ltr-isolate font-mono text-[10.5px] text-ink-faint" dir="ltr">
                        /{product.slug}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-ink-muted">
                      {product.brand} · از {formatToman(product.min_price_irr)} تومان · {faDigits(product.stock)} موجود
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => openCreatePlan(product.id)}>
                    <Plus className="size-3.5" aria-hidden />
                    افزودن پلن
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => openEditProduct(product)}>
                    <Pencil className="size-3.5" aria-hidden />
                    ویرایش محصول
                  </Button>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
                <table className="w-full min-w-[560px] text-right text-[12.5px]">
                  <thead className="border-b border-line bg-surface-soft text-[11px] text-ink-faint">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">پلن</th>
                      <th className="px-4 py-2.5 font-medium">مدت</th>
                      <th className="px-4 py-2.5 font-medium">قیمت</th>
                      <th className="px-4 py-2.5 font-medium">USDT</th>
                      <th className="px-4 py-2.5 font-medium">موجودی</th>
                      <th className="px-4 py-2.5 font-medium">وضعیت</th>
                      <th className="px-4 py-2.5 font-medium">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {product.plans.map((plan) => (
                      <tr key={plan.id} className="transition-colors hover:bg-surface-soft">
                        <td className="px-4 py-2.5 text-ink">{plan.name}</td>
                        <td className="tabular px-4 py-2.5 text-ink-muted">{faDigits(plan.duration_days)} روز</td>
                        <td className="tabular px-4 py-2.5 text-ink">{formatToman(plan.price_irr)} تومان</td>
                        <td className="tabular px-4 py-2.5 text-ink-muted">{plan.price_usdt}</td>
                        <td className="tabular px-4 py-2.5 text-ink-muted">{faDigits(plan.stock)}</td>
                        <td className="px-4 py-2.5">
                          <StatusPill tone={plan.is_active ? "mint" : "muted"}>{plan.is_active ? "فعال" : "غیرفعال"}</StatusPill>
                        </td>
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => openEditPlan(plan)}
                            className="grid size-8 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
                            aria-label={`ویرایش پلن ${plan.name}`}
                            title="ویرایش پلن"
                          >
                            <Pencil className="size-3.5" aria-hidden />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
        {products.length === 0 ? (
          <div className="glass rounded-[24px] p-8 text-center text-[13px] text-ink-muted">محصولی ثبت نشده است.</div>
        ) : null}
      </div>
    </div>
  );
}
