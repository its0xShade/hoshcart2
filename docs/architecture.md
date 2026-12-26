# معماری هوش کارت

## نمای کلی
```
                        ┌──────────────────────────────┐
   مرورگر / مینی‌اپ ───▶ │  Next.js (Liquid Glass UI)   │
                        └──────────────┬───────────────┘
                                       │ REST + JWT (httpOnly cookie via BFF)
   تلگرام ──▶ aiogram bot ────────────▶│
                                       ▼
                        ┌──────────────────────────────┐
                        │      FastAPI Core API        │
                        │  auth · catalog · orders     │
                        │  vault · payments · otp      │
                        │  wallet · referral · support │
                        └───────┬──────────────┬───────┘
                                │              │
                     ┌──────────▼───┐   ┌──────▼──────┐
                     │  PostgreSQL  │   │    Redis    │
                     │  (منبع حقیقت) │   │ قفل/کش/TTL  │
                     └──────────────┘   └─────────────┘
```

## جریان خرید (Zero-Touch)
1. کاربر پلن را انتخاب می‌کند → `POST /orders` با `plan_id` و روش پرداخت.
2. در یک تراکنش دیتابیس، یک آیتم موجود با `SELECT … FOR UPDATE SKIP LOCKED` قفل و به مدت ۱۵ دقیقه رزرو می‌شود؛ کلید Redis با TTL هم ثبت می‌شود.
3. پرداخت ایجاد می‌شود: زرین‌پال (ریالی)، کریپتو (TON/USDT) یا کیف پول.
4. وبهوک/کالبک درگاه در سمت سرور وریفای می‌شود → سفارش `paid` → آیتم `sold` با `warranty_until`.
5. رفرال (در صورت اولین خرید) و نوتیفیکیشن تلگرام ثبت می‌شود.
6. کاربر در داشبورد یا ربات، ایمیل/رمز را می‌بیند و با یک کلیک OTP می‌گیرد.

## انبار امن (Vault)
- هر آیتم انبار به‌صورت JSON رمزنگاری‌شده با `AES-256-GCM` ذخیره می‌شود: `{email, password, totp_secret, recovery_email, recovery_password, notes}`.
- کلید فقط در متغیر محیطی `VAULT_KEY` (base64، ۳۲ بایت) است و هرگز در دیتابیس یا لاگ نوشته نمی‌شود.
- Nonce تصادفی ۱۲ بایتی برای هر رمزنگاری؛ خروجی: `base64(nonce || ciphertext || tag)`.

## قفل هم‌زمانی
- دیتابیس منبع حقیقت است؛ Redis برای TTL و سیگنال انقضا استفاده می‌شود.
- تسک پس‌زمینه هر ۳۰ ثانیه رزروهای منقضی را آزاد و سفارش‌های `pending_payment` را `expired` می‌کند.

## OTP خودکار
- TOTP با `pyotp` از `totp_secret` هر آیتم.
- در صورت فعال بودن `OTP_EMAIL_ENABLED`، آخرین کد ۶ رقمی از صندوق ایمیل بازیابی (IMAP) استخراج می‌شود.
- هر دسترسی در `audit_logs` ثبت می‌شود.

## ایجنت پشتیبانی
- ابزارهای مجاز: `get_my_orders`، `get_order_status`، `get_order_otp`، `request_replacement`، `escalate_to_admin`، `search_knowledge_base`.
- همه ابزارها به کاربر احراز هویت‌شده محدودند و مالکیت سفارش بررسی می‌شود.
- در نبود `LLM_API_KEY` یک پاسخ‌دهنده قاعده‌محور (fallback) پاسخ می‌دهد تا سیستم بدون وابستگی خارجی هم کار کند.
- محدودیت نرخ: ۲۰ پیام در دقیقه برای هر کاربر (Redis).

## مدل داده
`users` · `products` · `plans` · `inventory_items` · `orders` · `payments` · `wallet_transactions` · `referral_rewards` · `support_tickets` · `support_messages` · `replacement_requests` · `notifications` · `audit_logs`
