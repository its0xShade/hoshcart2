from __future__ import annotations

from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

from app.config import settings


def main_menu() -> InlineKeyboardMarkup:
    rows = [
        [InlineKeyboardButton(text="🛍 خرید اکانت هوش مصنوعی", callback_data="menu:products")],
        [
            InlineKeyboardButton(text="📦 سفارش‌های من", callback_data="menu:orders"),
            InlineKeyboardButton(text="👛 کیف پول", callback_data="menu:wallet"),
        ],
        [
            InlineKeyboardButton(text="🎁 دعوت دوستان", callback_data="menu:referral"),
            InlineKeyboardButton(
                text="💬 پشتیبانی و تیکت",
                **({"url": f"https://t.me/{settings.support_bot_username.lstrip('@')}"} if settings.support_bot_username else {"callback_data": "menu:support"}),
            ),
        ],
    ]
    extra_row: list[InlineKeyboardButton] = []
    if settings.live_feed_channel:
        channel = settings.live_feed_channel.lstrip("@")
        extra_row.append(InlineKeyboardButton(text="📣 گزارش تحویل‌ها", url=f"https://t.me/{channel}"))
    if settings.frontend_url:
        extra_row.append(InlineKeyboardButton(text="🌐 وب‌سایت", url=settings.frontend_url))
    if extra_row:
        rows.append(extra_row)
    return InlineKeyboardMarkup(inline_keyboard=rows)


def back_to_menu() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text="◀️ بازگشت به منو", callback_data="menu:home")]]
    )


def products_kb(products: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for product in products:
        stock = product.get("stock", 0)
        toman = f"{product.get('min_price_irr', 0) // 10:,}"
        badge = f"✅ از {toman} ت" if stock > 0 else "⛔ ناموجود"
        rows.append([InlineKeyboardButton(text=f"{product['name']} — {badge}", callback_data=f"product:{product['slug']}")])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به منو", callback_data="menu:home")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def plans_kb(slug: str, plans: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for plan in plans:
        toman = f"{plan['price_irr'] // 10:,}"
        stock = plan.get("stock", 0)
        status = f"({stock} موجود)" if stock > 0 else "(ناموجود)"
        rows.append([InlineKeyboardButton(text=f"{plan['name']} — {toman} تومان {status}", callback_data=f"plan:{plan['id']}")])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به محصولات", callback_data="menu:products")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def payment_kb(plan_id: str, price_irr: int = 0, promo_code: str | None = None) -> InlineKeyboardMarkup:
    rows = [
        [InlineKeyboardButton(text="💳 درگاه ریالی (زرین‌پال / شتاب)", callback_data=f"pay:{plan_id}:rial")],
    ]
    if price_irr >= settings.bnpl_min_irr:
        monthly = f"{(price_irr // 4) // 10:,}"
        rows.append([InlineKeyboardButton(text=f"🏷 ۴ قسط ماهانه {monthly} ت (اقساطی)", callback_data=f"pay:{plan_id}:bnpl")])
    rows.append([InlineKeyboardButton(text="🪙 کریپتو (USDT / TON)", callback_data=f"pay:{plan_id}:crypto")])
    rows.append([InlineKeyboardButton(text="👛 کیف پول هوش کارت", callback_data=f"pay:{plan_id}:wallet")])
    promo_label = f"🎟 کد تخفیف فعال: {promo_code} (تغییر)" if promo_code else "🎟 وارد کردن کد تخفیف"
    rows.append([InlineKeyboardButton(text=promo_label, callback_data=f"promo:{plan_id}")])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به محصولات", callback_data="menu:products")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def orders_kb(orders: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for order in orders[:12]:
        status = {
            "pending_payment": "⏳ در انتظار پرداخت",
            "delivered": "✅ تحویل‌شده",
            "cancelled": "❌ لغوشده",
            "expired": "⌛ منقضی",
        }.get(order["status"], order["status"])
        rows.append(
            [
                InlineKeyboardButton(
                    text=f"{order['product_name']} — {order['plan_name']} ({status})",
                    callback_data=f"order:{order['id']}",
                )
            ]
        )
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به منو", callback_data="menu:home")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def order_kb(order: dict) -> InlineKeyboardMarkup:
    rows = []
    if order["status"] == "delivered":
        rows.append([InlineKeyboardButton(text="🔑 دریافت کد ورود (OTP زنده)", callback_data=f"otp:{order['id']}")])
        rows.append([InlineKeyboardButton(text="🔐 مشاهده ایمیل و رمز عبور", callback_data=f"creds:{order['id']}")])
        auto_label = "🔁 تمدید خودکار: روشن ✅" if order.get("auto_renew") else "🔁 تمدید خودکار: خاموش"
        rows.append([InlineKeyboardButton(text=auto_label, callback_data=f"autorenew:{order['id']}:{0 if order.get('auto_renew') else 1}")])
        rows.append(
            [
                InlineKeyboardButton(text="🔄 تمدید از کیف پول", callback_data=f"renew:{order['id']}:wallet"),
                InlineKeyboardButton(text="💳 تمدید با درگاه", callback_data=f"renew:{order['id']}:rial"),
            ]
        )
    elif order["status"] == "pending_payment":
        pending = next((p for p in order.get("payments", []) if p["status"] == "pending" and p.get("payment_url")), None)
        if pending:
            rows.append([InlineKeyboardButton(text="💳 تکمیل پرداخت", url=pending["payment_url"])])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به سفارش‌ها", callback_data="menu:orders")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def wallet_kb() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text="شارژ ۲۰۰ هزار ت", callback_data="topup:200000"),
                InlineKeyboardButton(text="شارژ ۵۰۰ هزار ت", callback_data="topup:500000"),
            ],
            [
                InlineKeyboardButton(text="شارژ ۱ میلیون ت", callback_data="topup:1000000"),
                InlineKeyboardButton(text="شارژ ۲ میلیون ت", callback_data="topup:2000000"),
            ],
            [InlineKeyboardButton(text="◀️ بازگشت به منو", callback_data="menu:home")],
        ]
    )
