"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  Send,
  ShieldCheck,
  Smartphone,
  User as UserIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

function getPasswordStrength(value: string) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) || /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) score += 1;
  if (score <= 1) return { score: 1, label: "ضعیف", color: "bg-rose" };
  if (score === 2) return { score: 2, label: "متوسط", color: "bg-amber" };
  if (score === 3) return { score: 3, label: "خوب", color: "bg-ice" };
  return { score: 4, label: "قوی", color: "bg-mint" };
}

export function AuthForm({
  next,
  referral,
  initialMode = "login",
}: {
  next: string;
  referral?: string;
  initialMode?: "login" | "register";
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [channel, setChannel] = useState<"mobile" | "email">("mobile");
  const [phone, setPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = useMemo(() => Array.from({ length: 6 }, (_, i) => otpCode[i] ?? ""), [otpCode]);

  function toAsciiDigits(raw: string) {
    return raw
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
      .replace(/\D/g, "");
  }

  function handleOtpChange(index: number, raw: string) {
    const clean = toAsciiDigits(raw);
    if (!clean) {
      const nextArr = [...digits];
      nextArr[index] = "";
      setOtpCode(nextArr.join(""));
      return;
    }
    if (clean.length > 1) {
      const merged = clean.slice(0, 6);
      setOtpCode(merged);
      otpRefs.current[Math.min(5, merged.length - 1)]?.focus();
      return;
    }
    const nextArr = [...digits];
    nextArr[index] = clean;
    setOtpCode(nextArr.join(""));
    if (index < 5) otpRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  useEffect(() => {
    if (otpTimer <= 0) return;
    const id = setInterval(() => setOtpTimer((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [otpTimer]);

  function finishAuth(welcomeCode?: string | null) {
    if (welcomeCode) {
      try {
        localStorage.setItem("hoosh-welcome-promo", welcomeCode);
      } catch {
        /* ignore */
      }
      toast(`خوش آمدید! کد تخفیف اولین خرید شما: ${welcomeCode}`, "success");
    } else {
      toast(mode === "login" ? "خوش آمدید!" : "حساب شما با موفقیت ساخته شد", "success");
    }
    window.dispatchEvent(new Event("hoosh-auth-changed"));
    router.push(next);
    router.refresh();
  }

  async function requestPasswordReset() {
    if (!email.trim()) {
      setError("ابتدا ایمیل خود را وارد کنید تا لینک بازیابی ارسال شود");
      return;
    }
    setError(null);
    setForgotLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.detail === "string" ? data.detail : "ارسال ایمیل بازیابی ناموفق بود");
        return;
      }
      toast("اگر ایمیل ثبت شده باشد، لینک بازیابی ارسال شد", "success");
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setForgotLoading(false);
    }
  }

  async function requestOtp(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/mobile/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "ارسال کد ناموفق بود");
        return;
      }
      setPhone(data.phone ?? phone.trim());
      setOtpSent(true);
      setOtpTimer(data.ttl_seconds ?? 180);
      setDevCode(data.dev_code ?? null);
      toast("کد تایید پیامکی ارسال شد", "success");
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/mobile/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          phone: phone.trim(),
          code: otpCode.trim(),
          first_name: firstName.trim() || undefined,
          referral_code: referral || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "کد تایید نامعتبر است");
        return;
      }
      finishAuth(data.welcome_promo_code);
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email: email.trim(), password }
          : {
              email: email.trim(),
              password,
              first_name: firstName.trim() || undefined,
              referral_code: referral || undefined,
            };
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
      finishAuth(data.welcome_promo_code);
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-strong rim w-full max-w-[460px] rounded-[34px] p-6 sm:p-8">
      <div
        className="relative grid grid-cols-2 rounded-full bg-[var(--surface-2)] p-1"
        role="tablist"
        aria-label="ورود یا ثبت‌نام"
      >
        {(["login", "register"] as const).map((item) => {
          const active = mode === item;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMode(item);
                setError(null);
              }}
              className={`relative z-10 h-11 rounded-full text-sm transition-colors ${
                active ? "font-bold text-ink" : "font-medium text-ink-muted hover:text-ink"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="auth-tab-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-full bg-[var(--card-bg)] shadow-[0_2px_10px_rgba(0,0,0,0.1)]"
                />
              ) : null}
              {item === "login" ? "ورود" : "ثبت‌نام"}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="mt-6 text-[length:var(--text-title)] font-extrabold text-ink">
            {mode === "login" ? "ورود به حساب هوش کارت" : "ساخت حساب رایگان"}
          </h1>
          <p className="mt-1.5 text-[15px] leading-7 text-ink-muted">
            {mode === "login"
              ? "برای مدیریت سفارش‌ها، کیف پول و دریافت کد ورود وارد شوید."
              : "در کمتر از ۳۰ ثانیه ثبت‌نام کنید و خرید آنی را شروع کنید."}
          </p>
        </motion.div>
      </AnimatePresence>

      {referral && mode === "register" ? (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-mint/14 px-3.5 py-1.5 text-xs font-bold text-mint">
          <Check className="size-3.5" aria-hidden />
          کد دعوت اعمال شد: <span className="ltr-isolate font-mono">{referral}</span>
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setChannel("mobile");
            setError(null);
          }}
          className={`flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all ${
            channel === "mobile"
              ? "bg-ice/15 text-ice ring-1 ring-ice/35"
              : "bg-[var(--surface-2)] text-ink-muted hover:text-ink"
          }`}
        >
          <Smartphone className="size-3.5" aria-hidden />
          شماره موبایل (پیامک)
        </button>
        <button
          type="button"
          onClick={() => {
            setChannel("email");
            setError(null);
          }}
          className={`flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all ${
            channel === "email"
              ? "bg-ice/15 text-ice ring-1 ring-ice/35"
              : "bg-[var(--surface-2)] text-ink-muted hover:text-ink"
          }`}
        >
          <Mail className="size-3.5" aria-hidden />
          ایمیل و رمز عبور
        </button>
      </div>

      {channel === "mobile" ? (
        !otpSent ? (
          <form onSubmit={requestOtp} className="mt-5 space-y-4">
            <Input
              label="شماره موبایل"
              name="phone"
              type="tel"
              required
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09123456789"
              autoComplete="tel"
              className="text-left font-mono"
              startIcon={<Smartphone className="size-[18px]" />}
              style={{ paddingLeft: 46 }}
            />
            {error ? (
              <p className="rounded-[14px] bg-rose/10 px-4 py-3 text-sm text-rose" role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" loading={loading} size="lg" className="w-full">
              ارسال کد تایید ۶ رقمی
            </Button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="mt-5 space-y-4">
            <div className="flex items-center justify-between rounded-[14px] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs">
              <span className="text-ink-muted">
                کد ارسال‌شده به <span className="ltr-isolate font-mono font-bold text-ink">{phone}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode("");
                  setError(null);
                }}
                className="font-semibold text-ice hover:underline"
              >
                تغییر شماره
              </button>
            </div>
            {devCode ? (
              <p className="rounded-[12px] bg-mint/12 px-3.5 py-2 text-xs font-medium text-mint">
                کد آزمایشی توسعه: <span className="ltr-isolate font-mono font-bold">{devCode}</span>
              </p>
            ) : null}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-ink-muted">کد تایید ۶ رقمی</label>
              <div className="grid grid-cols-6 gap-2" dir="ltr">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    aria-label={`رقم ${index + 1} کد تایید`}
                    className="field h-13 px-0 text-center font-mono text-lg font-extrabold"
                  />
                ))}
              </div>
            </div>
            {error ? (
              <p className="rounded-[14px] bg-rose/10 px-4 py-3 text-sm text-rose" role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" loading={loading} size="lg" className="w-full">
              تایید و ورود آنی
            </Button>
            <div className="text-center text-xs text-ink-muted">
              {otpTimer > 0 ? (
                <span>ارسال مجدد تا {otpTimer} ثانیه دیگر</span>
              ) : (
                <button type="button" onClick={requestOtp} className="font-semibold text-ice hover:underline">
                  ارسال مجدد کد تایید
                </button>
              )}
            </div>
          </form>
        )
      ) : (
      <form onSubmit={submit} className="mt-5 space-y-4">
        {mode === "register" ? (
          <Input
            label="نام (اختیاری)"
            name="first_name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="مثلاً سارا"
            autoComplete="given-name"
            startIcon={<UserIcon className="size-[18px]" />}
          />
        ) : null}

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
          className="text-left"
          startIcon={<Mail className="size-[18px]" />}
          style={{ paddingLeft: 46 }}
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="auth-password" className="block text-sm font-medium text-ink-muted">
              رمز عبور
            </label>
            {mode === "login" ? (
              <button
                type="button"
                onClick={requestPasswordReset}
                disabled={forgotLoading}
                className="text-xs font-medium text-ice hover:underline disabled:opacity-50"
              >
                {forgotLoading ? "در حال ارسال..." : "فراموشی رمز عبور؟"}
              </button>
            ) : null}
          </div>
          <div className="relative">
            <span
              className="pointer-events-none absolute top-1/2 start-4 flex -translate-y-1/2 items-center text-ink-faint"
              aria-hidden
            >
              <LockKeyhole className="size-[18px]" />
            </span>
            <input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="حداقل ۸ کاراکتر"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="field text-left"
              style={{ paddingLeft: 46, paddingRight: 46 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
              className="press absolute top-1/2 end-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-faint transition-colors hover:bg-[var(--surface-2)] hover:text-ink"
            >
              {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          </div>

          {mode === "register" && password.length > 0 ? (
            <div className="flex items-center gap-2 pt-1">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      step <= strength.score ? strength.color : "bg-[var(--surface-2)]"
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-semibold text-ink-muted">قدرت: {strength.label}</span>
            </div>
          ) : null}
        </div>

        {error ? (
          <p className="rounded-[14px] bg-rose/10 px-4 py-3 text-sm text-rose" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" loading={loading} size="lg" className="w-full">
          {mode === "login" ? "ورود به حساب" : "ثبت‌نام و ادامه خرید"}
        </Button>
      </form>
      )}

      {botUsername ? (
        <div className="mt-5 border-t border-[var(--separator)] pt-5">
          <a
            href={`https://t.me/${botUsername}`}
            target="_blank"
            rel="noreferrer"
            className="glass press flex h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold text-ink transition-colors hover:bg-[var(--glass-bg-strong)]"
          >
            <Send className="size-4 text-ice" aria-hidden />
            ورود سریع از طریق ربات تلگرام
          </a>
        </div>
      ) : null}

      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-ink-faint">
        <ShieldCheck className="size-3.5 text-mint" aria-hidden />
        اطلاعات حساب شما کاملاً محرمانه و امن نگهداری می‌شود.
      </p>

      <p className="mt-3 text-center text-xs leading-6 text-ink-faint">
        با ادامه،{" "}
        <Link href="/terms" className="text-ink-muted underline decoration-[var(--separator-strong)] underline-offset-4 hover:text-ink">
          قوانین استفاده
        </Link>{" "}
        و{" "}
        <Link href="/privacy" className="text-ink-muted underline decoration-[var(--separator-strong)] underline-offset-4 hover:text-ink">
          حریم خصوصی
        </Link>{" "}
        را می‌پذیرید.
      </p>
    </div>
  );
}
