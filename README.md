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

## تست و کیفیت

```bash
cd backend && .venv/Scripts/python -m pytest -q && .venv/Scripts/python -m ruff check app tests
cd frontend && npx tsc --noEmit && npm run build
```
