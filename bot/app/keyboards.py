from __future__ import annotations

from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

from app.config import settings


def main_menu() -> InlineKeyboardMarkup:
    rows = [
        [InlineKeyboardButton(text="🛍 محصولات", callback_data="menu:products")],
        [InlineKeyboardButton(text="📦 سفارش‌های من", callback_data="menu:orders"), InlineKeyboardButton(text="👛 کیف پول", callback_data="menu:wallet")],
        [InlineKeyboardButton(text="🎁 دعوت دوستان", callback_data="menu:referral"), InlineKeyboardButton(text="💬 پشتیبانی", callback_data="menu:support")],
    ]
    if settings.frontend_url:
        rows.append([InlineKeyboardButton(text="🌐 وب‌سایت هوش کارت", url=settings.frontend_url)])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def back_to_menu() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="◀️ بازگشت به منو", callback_data="menu:home")]])


def products_kb(products: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for product in products:
        stock = product.get("stock", 0)
        label = f"{product['name']} — {'موجود' if stock > 0 else 'ناموجود'}"
        rows.append([InlineKeyboardButton(text=label, callback_data=f"product:{product['slug']}")])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت", callback_data="menu:home")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def plans_kb(slug: str, plans: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for plan in plans:
        toman = f"{plan['price_irr'] // 10:,}"
        label = f"{plan['name']} — {toman} تومان" + ("" if plan.get("stock", 0) > 0 else " (ناموجود)")
        rows.append([InlineKeyboardButton(text=label, callback_data=f"plan:{plan['id']}")])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به محصولات", callback_data="menu:products")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def payment_kb(plan_id: str) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="💳 درگاه ریالی (زرین‌پال)", callback_data=f"pay:{plan_id}:rial")],
            [InlineKeyboardButton(text="🪙 کریپتو (USDT / TON)", callback_data=f"pay:{plan_id}:crypto")],
            [InlineKeyboardButton(text="👛 کیف پول هوش کارت", callback_data=f"pay:{plan_id}:wallet")],
            [InlineKeyboardButton(text="◀️ بازگشت", callback_data="menu:products")],
        ]
    )


def orders_kb(orders: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for order in orders[:10]:
        status = {"pending_payment": "⏳ در انتظار پرداخت", "delivered": "✅ تحویل‌شده", "cancelled": "❌ لغوشده", "expired": "⌛ منقضی"}.get(order["status"], order["status"])
        rows.append([InlineKeyboardButton(text=f"{order['product_name']} — {order['plan_name']} — {status}", callback_data=f"order:{order['id']}")])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت", callback_data="menu:home")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def order_kb(order: dict) -> InlineKeyboardMarkup:
    rows = []
    if order["status"] == "delivered":
        rows.append([InlineKeyboardButton(text="🔑 دریافت کد ورود", callback_data=f"otp:{order['id']}")])
        rows.append([InlineKeyboardButton(text="🔐 اطلاعات اکانت", callback_data=f"creds:{order['id']}")])
        rows.append([InlineKeyboardButton(text="🔄 تمدید با کیف پول", callback_data=f"renew:{order['id']}:wallet")])
        rows.append([InlineKeyboardButton(text="💳 تمدید با درگاه", callback_data=f"renew:{order['id']}:rial")])
    elif order["status"] == "pending_payment":
        pending = next((p for p in order.get("payments", []) if p["status"] == "pending" and p.get("payment_url")), None)
        if pending:
            rows.append([InlineKeyboardButton(text="💳 پرداخت", url=pending["payment_url"])])
    rows.append([InlineKeyboardButton(text="◀️ بازگشت به سفارش‌ها", callback_data="menu:orders")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def wallet_kb() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="شارژ ۱۰۰ هزار تومان", callback_data="topup:100000")],
            [InlineKeyboardButton(text="شارژ ۳۰۰ هزار تومان", callback_data="topup:300000")],
            [InlineKeyboardButton(text="شارژ ۵۰۰ هزار تومان", callback_data="topup:500000")],
            [InlineKeyboardButton(text="◀️ بازگشت", callback_data="menu:home")],
        ]
    )
