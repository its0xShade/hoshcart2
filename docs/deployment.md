# استقرار پروداکشن

## پیش‌نیاز
- سرور Ubuntu 22.04+ با Docker و Docker Compose
- دامنه‌ای که رکورد A آن به IP سرور اشاره می‌کند (برای SSL خودکار Caddy)
- توکن ربات تلگرام از @BotFather

## گام‌ها
1. مخزن را روی سرور قرار دهید و `.env` را از `.env.example` بسازید:
   ```bash
   cp .env.example .env
   nano .env
   ```
   حداقل مقادیر الزامی: `DOMAIN`، `FRONTEND_URL`، `SECRET_KEY`، `JWT_SECRET`، `VAULT_KEY`، `POSTGRES_PASSWORD`، `TELEGRAM_BOT_TOKEN`، `TELEGRAM_ADMIN_CHAT_ID`.
2. سرویس‌ها را بالا بیاورید:
   ```bash
   docker compose up -d --build
   docker compose exec api alembic upgrade head
   ```
3. وبهوک ربات تلگرام را ثبت کنید:
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<DOMAIN>/bot/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```
4. اولین ادمین را بسازید:
   ```bash
   docker compose exec api python -m app.cli create-admin --email admin@example.com --password 'StrongPass!'
   ```
5. محصولات و انبار اولیه را از پنل ادمین (`/admin`) وارد کنید.

## بکاپ
`scripts/backup.sh` هر شب با cron اجرا شود:
```cron
0 3 * * * /opt/hoshcard/scripts/backup.sh >> /var/log/hoshcard-backup.log 2>&1
```
بکاپ‌ها با `gpg` (کلید متقارن از `BACKUP_PASSPHRASE`) رمزنگاری می‌شوند.

## سلامت سرویس
- `GET /healthz` روی API
- healthcheck در docker-compose برای db/redis/api/web
