# هوش کارت (HooshCard)

پلتفرم تمام‌خودکار فروش و مدیریت اکانت‌های هوش مصنوعی — با تحویل آنی، دریافت خودکار کد ورود (OTP)، پرداخت ریالی و کریپتو، ربات تلگرام و ایجنت پشتیبانی ۲۴/۷.

## ساختار پروژه

```
hoshcart2/
├── backend/          FastAPI + SQLAlchemy + Alembic (هسته مرکزی)
├── frontend/         Next.js App Router + Tailwind v4 + Framer Motion (Liquid Glass)
├── bot/              aiogram 3 (ربات تلگرام روی Webhook)
├── docs/             معماری، طراحی، استقرار
├── design-system/    توکن‌ها و قواعد طراحی (MASTER.md)
├── scripts/          بکاپ رمزنگاری‌شده و دیپلوی
├── docker-compose.yml
└── Caddyfile
```

## اجرای سریع (توسعه)

```bash
# ۱) بک‌اند (پیش‌فرض: SQLite + کش درون‌حافظه، بدون نیاز به Postgres/Redis)
cd backend
python -m venv .venv && .venv/Scripts/activate   # یا source .venv/bin/activate
pip install -e ".[dev]"
cp ../.env.example .env   # برای توسعه: ENVIRONMENT=development و DATABASE_URL=sqlite+aiosqlite:///./hoshcard.db
python -m app.cli seed
python -m app.cli create-admin --email admin@example.com --password 'ChangeMe!123'
uvicorn app.main:app --reload --port 8000

# ۲) فرانت‌اند
cd ../frontend
npm install
echo "API_INTERNAL_URL=http://localhost:8000" > .env.local
npm run dev

# ۳) ربات (اختیاری)
cd ../bot
pip install -e .
BOT_TOKEN=... BOT_MODE=polling API_URL=http://localhost:8000 BOT_INTERNAL_SECRET=... python -m app.main
```

در حالت توسعه (بدون کلید درگاه)، پرداخت‌ها به‌صورت آزمایشی شبیه‌سازی می‌شوند و لینک پرداخت مستقیماً سفارش را تحویل می‌دهد.

## اجرای پروداکشن

```bash
cp .env.example .env   # مقادیر واقعی را وارد کنید
docker compose up -d --build
```

راهنمای کامل: [docs/deployment.md](docs/deployment.md) · معماری: [docs/architecture.md](docs/architecture.md) · طراحی: [docs/design-system.md](docs/design-system.md)

## قابلیت‌هاى کلیدى

- **فروشگاه و تحویل آنى:** کاتالوگ محصولات و پلن‌ها، پرداخت ریالى/کریپتو/کیف پول، تحویل خودکار اکانت و کد ورود (OTP).
- **حالت روشن و تاریک:** تم «شیشه روی چینی» روشن + تم تاریک اصلى، با سوییچ سه‌حالته و ذخیره در مرورگر.
- **وبلاگ و سئو:** مقالات Markdown، دسته‌بندى، جستجو، RSS، `sitemap.xml`، `robots.txt` و JSON-LD.
- **صفحات مقایسه و لندینگ خرید:** `/compare`، `/compare/[slug]` و `/buy/[slug]` با FAQ و داده ساخت‌یافته.
- **نظرات و امتیاز کاربران:** ثبت نظر توسط کاربران، نشان خریدار تأییدشده، خلاصه امتیاز و مدیریت در پنل ادمین.
- **قیمت دلارى/USDT:** نمایش معادل دلارى کنار تومان با نرخ لحظه‌اى (نوبیتکس + فالبک) و نرخ دستى جایگزین.
- **اعلان‌هاى تمدید:** یادآورى و تأیید تمدید از طریق تلگرام و ایمیل (SMTP) با قالب HTML فارسى.
- **پنل ادمین کامل:** محصولات/پلن‌ها، انبار، سفارش‌ها، تعویض‌ها، نظرات، تیکت‌هاى پشتیبانى، کاربران، اعلان‌ها، گزارش فعالیت و بلاگ.

### متغیرهاى محیطى جدید

| متغیر | توضیح |
| --- | --- |
| `USD_TOMAN_RATE` | نرخ دستى دلار به تومان (پیش‌فرض ۹۵۰۰۰) |
| `RATE_SOURCE` | `auto` (نرخ زنده + فالبک) یا `manual` (نرخ ثابت) |
| `RATE_API_URL` | آدرس سفارشى API نرخ (اختیارى) |
| `RATE_CACHE_TTL_SECONDS` | مدت کش نرخ زنده (پیش‌فرض ۶۰۰ ثانیه) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USERNAME` / `SMTP_PASSWORD` | تنظیمات SMTP براى ایمیل اعلان‌ها |
| `SMTP_FROM` / `SMTP_FROM_NAME` | فرستنده ایمیل‌ها |
| `SMTP_USE_TLS` / `SMTP_USE_SSL` | نحوه اتصال امن SMTP |

## تست و کیفیت

```bash
cd backend && .venv/Scripts/python -m pytest -q && .venv/Scripts/python -m ruff check app tests
cd frontend && npx tsc --noEmit && npm run build
```
