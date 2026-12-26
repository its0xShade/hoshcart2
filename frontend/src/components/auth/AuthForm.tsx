"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole, Mail, Send, User as UserIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export function AuthForm({ next, referral }: { next: string; referral?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : { email, password, first_name: firstName || undefined, referral_code: referral || undefined };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "عملیات ناموفق بود");
        return;
      }
      toast(mode === "login" ? "خوش آمدید!" : "حساب شما ساخته شد", "success");
      router.push(next);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-strong w-full max-w-md rounded-[28px] p-6 sm:p-8">
      <div className="mb-6 grid grid-cols-2 rounded-2xl border border-line bg-surface-soft p-1">
        {(["login", "register"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setMode(item);
              setError(null);
            }}
            className={`h-10 cursor-pointer rounded-xl text-[13px] font-medium transition-all duration-200 ${
              mode === item ? "bg-surface-soft text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]" : "text-ink-muted hover:text-ink"
            }`}
          >
            {item === "login" ? "ورود" : "ثبت‌نام"}
          </button>
        ))}
      </div>

      <h1 className="text-xl font-bold text-ink">{mode === "login" ? "ورود به حساب" : "ساخت حساب جدید"}</h1>
      <p className="mt-1.5 text-[13px] text-ink-muted">
        {mode === "login" ? "برای مشاهده سفارش‌ها و دریافت کد ورود وارد شوید." : "در چند ثانیه ثبت‌نام کنید و خرید را شروع کنید."}
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "register" ? (
          <div className="relative">
            <UserIcon className="pointer-events-none absolute right-3.5 top-[42px] size-4 text-ink-faint" aria-hidden />
            <Input
              label="نام (اختیاری)"
              name="first_name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="مثلاً سارا"
              autoComplete="given-name"
              className="pr-10"
            />
          </div>
        ) : null}
        <div className="relative">
          <Mail className="pointer-events-none absolute right-3.5 top-[42px] size-4 text-ink-faint" aria-hidden />
          <Input
            label="ایمیل"
            name="email"
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            className="pr-10 text-left"
          />
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute right-3.5 top-[42px] size-4 text-ink-faint" aria-hidden />
          <Input
            label="رمز عبور"
            name="password"
            type="password"
            required
            minLength={8}
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="حداقل ۸ کاراکتر"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="pr-10 text-left"
          />
        </div>

        {error ? (
          <p className="rounded-xl border border-rose/25 bg-rose/10 px-3.5 py-2.5 text-[13px] text-rose" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" loading={loading} size="lg" className="w-full">
          {mode === "login" ? "ورود" : "ثبت‌نام و ادامه"}
          <ArrowLeft className="size-4" aria-hidden />
        </Button>
      </form>

      {botUsername ? (
        <div className="mt-5 border-t border-line pt-5">
          <a
            href={`https://t.me/${botUsername}`}
            target="_blank"
            rel="noreferrer"
            className="glass flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] text-sm text-ink transition-colors hover:border-ice/40"
          >
            <Send className="size-4 text-ice" aria-hidden />
            ورود سریع از طریق ربات تلگرام
          </a>
        </div>
      ) : null}

      <p className="mt-5 text-center text-[12px] text-ink-faint">
        با ورود، <Link href="/#faq" className="cursor-pointer text-ink-muted hover:text-ink">قوانین استفاده</Link> را می‌پذیرید.
      </p>
    </div>
  );
}
