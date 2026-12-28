from __future__ import annotations

from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

from app.config import settings


def admin_menu() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text="📊 آمار فروش زنده", callback_data="adm:stats"),
                InlineKeyboardButton(text="🩺 وضعیت سیستم", callback_data="adm:status"),
            ],
            [
                InlineKeyboardButton(text="🎫 تیکت‌های پشتیبانی", callback_data="adm:tickets"),
                InlineKeyboardButton(text="🧾 آخرین سفارش‌ها", callback_data="adm:orders"),
            ],
            [
                InlineKeyboardButton(text="🔁 درخواست‌های تعویض", callback_data="adm:replacements"),
                InlineKeyboardButton(text="📥 شارژ سریع انبار", callback_data="adm:inv_products"),
            ],
            [
                InlineKeyboardButton(text="🎟 ساخت کد تخفیف", callback_data="adm:new_promo"),
            ],
        ]
    )


def admin_back() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text="◀️ بازگشت به پنل ادمین", callback_data="adm:home")]]
    )


def tickets_kb(tickets: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for t in tickets[:12]:
        badge = {"open": "🟢", "answered": "🔵", "closed": "⚪"}.get(t.get("status", ""), "🟡")
        subject = (t.get("subject") or "بدون موضوع")[:28]
        rows.append([InlineKeyboardButton(text=f"{badge} {subject}", callback_data=f"adm:ticket:{t['id']}")])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به پنل ادمین", callback_data="adm:home")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def ticket_detail_kb(ticket_id: str, status: str) -> InlineKeyboardMarkup:
    rows = [
        [InlineKeyboardButton(text="✍️ پاسخ به این تیکت", callback_data=f"adm:reply:{ticket_id}")],
    ]
    if status != "closed":
        rows.append([InlineKeyboardButton(text="✅ بستن تیکت", callback_data=f"adm:close:{ticket_id}")])
    rows.append([InlineKeyboardButton(text="◀️ لیست تیکت‌ها", callback_data="adm:tickets")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def replacements_kb(items: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for r in items[:8]:
        if r.get("status") == "pending":
            oid = str(r.get("order_id", ""))[:8]
            rows.append(
                [
                    InlineKeyboardButton(text=f"✅ تایید {oid}", callback_data=f"adm:rep_ok:{r['id']}"),
                    InlineKeyboardButton(text=f"❌ رد {oid}", callback_data=f"adm:rep_no:{r['id']}"),
                ]
            )
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به پنل ادمین", callback_data="adm:home")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def inv_products_kb(products: list[dict]) -> InlineKeyboardMarkup:
    rows = [
        [InlineKeyboardButton(text=f"{p['name']} (موجودی: {p.get('stock', 0)})", callback_data=f"adm:inv_p:{p['slug']}")]
        for p in products
    ]
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به پنل ادمین", callback_data="adm:home")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def inv_plans_kb(plans: list[dict]) -> InlineKeyboardMarkup:
    rows = [
        [InlineKeyboardButton(text=f"{pl['name']} (موجودی: {pl.get('stock', 0)})", callback_data=f"adm:inv_pl:{pl['id']}")]
        for pl in plans
    ]
    rows.append([InlineKeyboardButton(text="◀️ لیست محصولات", callback_data="adm:inv_products")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def support_user_menu() -> InlineKeyboardMarkup:
    rows = [
        [InlineKeyboardButton(text="🤖 پشتیبانی هوشمند ۲۴ ساعته", callback_data="sup:ai")],
        [InlineKeyboardButton(text="👨‍💻 پیام مستقیم به ادمین", callback_data="sup:human")],
        [InlineKeyboardButton(text="📦 پیگیری سفارش‌های من", callback_data="sup:orders")],
    ]
    if settings.shop_bot_username:
        rows.append(
            [InlineKeyboardButton(text="🛍 ربات خرید هوش کارت", url=f"https://t.me/{settings.shop_bot_username.lstrip('@')}")]
        )
    if settings.frontend_url:
        rows.append([InlineKeyboardButton(text="🌐 وب‌سایت هوش کارت", url=settings.frontend_url)])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def support_user_back() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text="◀️ بازگشت به منوی پشتیبانی", callback_data="sup:home")]]
    )
