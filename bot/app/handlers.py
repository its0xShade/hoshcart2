from __future__ import annotations

import html

from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.types import CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup, Message

from app.api import BackendError, backend
from app.keyboards import (
    back_to_menu,
    main_menu,
    order_kb,
    orders_kb,
    payment_kb,
    plans_kb,
    products_kb,
    wallet_kb,
)

router = Router()

referral_codes: dict[int, str] = {}
support_mode: set[int] = set()
# user_id -> {"plan_id": str, "price_irr": int, "code": str | None, "awaiting": bool}
promo_state: dict[int, dict] = {}
plan_price_cache: dict[str, int] = {}

STATUS_FA = {
    "pending_payment": "⏳ در انتظار پرداخت",
    "paid": "💳 پرداخت‌شده",
    "delivered": "✅ تحویل‌شده",
    "cancelled": "❌ لغوشده",
    "expired": "⌛ منقضی",
}


def _toman(irr: int) -> str:
    return f"{irr // 10:,}"


def _user_ctx(event: Message | CallbackQuery) -> dict:
    user = event.from_user
    return {
        "telegram_id": user.id,
        "username": user.username,
        "first_name": user.first_name,
        "referral_code": referral_codes.get(user.id),
    }


async def _call(event: Message | CallbackQuery, method: str, path: str, json: dict | None = None):
    return await backend.request(method, path, json=json, **_user_ctx(event))


@router.message(CommandStart())
async def start(message: Message) -> None:
    support_mode.discard(message.from_user.id)
    promo_state.pop(message.from_user.id, None)
    payload = (message.text or "").split(maxsplit=1)
    if len(payload) > 1 and payload[1].startswith("ref_"):
        referral_codes[message.from_user.id] = payload[1][4:].upper()
    try:
        await _call(message, "GET", "/auth/me")
    except BackendError:
        await message.answer("ارتباط با سرور برقرار نشد. لطفاً چند لحظه بعد دوباره تلاش کنید.")
        return
    name = html.escape(message.from_user.first_name or "دوست عزیز")
    await message.answer(
        f"سلام {name} 👋\n"
        "به <b>هوش کارت</b> خوش آمدید — فروشگاه تمام‌خودکار اکانت‌های هوش مصنوعی.\n\n"
        "⚡ تحویل آنی (۰ تا ۶۰ ثانیه)\n"
        "🔑 دریافت خودکار کد ورود (OTP زنده)\n"
        "🛡 گارانتی تعویض در کل دوره اشتراک\n\n"
        "از منوی زیر انتخاب کنید:",
        reply_markup=main_menu(),
    )


@router.message(Command("menu"))
async def menu_command(message: Message) -> None:
    support_mode.discard(message.from_user.id)
    await message.answer("منوی اصلی هوش کارت:", reply_markup=main_menu())


@router.callback_query(F.data == "menu:home")
async def cb_home(callback: CallbackQuery) -> None:
    support_mode.discard(callback.from_user.id)
    promo_state.pop(callback.from_user.id, None)
    await callback.message.edit_text("منوی اصلی هوش کارت:", reply_markup=main_menu())
    await callback.answer()


@router.callback_query(F.data == "menu:products")
async def cb_products(callback: CallbackQuery) -> None:
    try:
        products = await _call(callback, "GET", "/products")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    if not products:
        await callback.message.edit_text("در حال حاضر محصولی برای فروش موجود نیست.", reply_markup=back_to_menu())
    else:
        await callback.message.edit_text(
            "🛍 <b>محصول موردنظر را انتخاب کنید:</b>\nهمه اکانت‌ها دارای گارانتی تعویض و تحویل خودکار هستند.",
            reply_markup=products_kb(products),
        )
    await callback.answer()


@router.callback_query(F.data.startswith("product:"))
async def cb_product(callback: CallbackQuery) -> None:
    slug = callback.data.split(":", 1)[1]
    try:
        product = await _call(callback, "GET", f"/products/{slug}")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    for p in product.get("plans", []):
        plan_price_cache[p["id"]] = int(p.get("price_irr", 0))
    features = "\n".join(f"• {html.escape(f)}" for f in (product.get("features") or [])[:4])
    rating = product.get("rating_average", 0)
    rating_line = f"\n⭐ امتیاز کاربران: {rating:.1f} از ۵ ({product.get('rating_count', 0)} نظر)" if product.get("rating_count") else ""
    text = (
        f"<b>{html.escape(product['name'])}</b>\n"
        f"{html.escape(product['tagline'])}\n\n"
        f"{html.escape(product['description'])}\n\n"
        f"{features}\n"
        f"{rating_line}\n"
        f"📦 موجودی فعلی: <b>{product['stock']} اکانت</b>\n\n"
        "پلن موردنظر را انتخاب کنید:"
    )
    await callback.message.edit_text(text, reply_markup=plans_kb(slug, product["plans"]))
    await callback.answer()


@router.callback_query(F.data.startswith("plan:"))
async def cb_plan(callback: CallbackQuery) -> None:
    plan_id = callback.data.split(":", 1)[1]
    price_irr = plan_price_cache.get(plan_id, 0)
    current = promo_state.get(callback.from_user.id)
    active_code = current["code"] if (current and current.get("plan_id") == plan_id) else None
    effective_price = current["final_price_irr"] if (current and current.get("plan_id") == plan_id and current.get("final_price_irr") is not None) else price_irr
    promo_line = f"\n🎟 کد تخفیف فعال: <code>{active_code}</code> — مبلغ جدید: <b>{_toman(effective_price)} تومان</b>" if active_code else ""
    await callback.message.edit_text(
        "💳 <b>روش پرداخت را انتخاب کنید:</b>\n"
        "بلافاصله پس از تأیید پرداخت، اکانت و دسترسی OTP تحویل داده می‌شود."
        f"{promo_line}",
        reply_markup=payment_kb(plan_id, effective_price, active_code),
    )
    await callback.answer()


@router.callback_query(F.data.startswith("promo:"))
async def cb_promo(callback: CallbackQuery) -> None:
    plan_id = callback.data.split(":", 1)[1]
    promo_state[callback.from_user.id] = {
        "plan_id": plan_id,
        "code": None,
        "final_price_irr": None,
        "awaiting": True,
    }
    await callback.message.edit_text(
        "🎟 <b>کد تخفیف خود را ارسال کنید</b> (مثلاً <code>WELCOME-AB12CD</code>):\n"
        "برای انصراف روی بازگشت بزنید.",
        reply_markup=back_to_menu(),
    )
    await callback.answer()


@router.callback_query(F.data.startswith("pay:"))
async def cb_pay(callback: CallbackQuery) -> None:
    _, plan_id, method = callback.data.split(":")
    current = promo_state.get(callback.from_user.id)
    promo_code = current["code"] if (current and current.get("plan_id") == plan_id) else None
    payload: dict = {"plan_id": plan_id, "payment_method": method}
    if promo_code:
        payload["promo_code"] = promo_code
    try:
        result = await _call(callback, "POST", "/orders", payload)
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    promo_state.pop(callback.from_user.id, None)
    order = result["order"]
    payment = result.get("payment")
    if order["status"] == "delivered":
        await callback.message.edit_text(
            f"✅ <b>پرداخت انجام و سفارش آنی تحویل شد!</b>\n\n"
            f"محصول: <b>{html.escape(order['product_name'])}</b> — {html.escape(order['plan_name'])}\n"
            f"مبلغ: {_toman(order['amount_irr'])} تومان",
            reply_markup=order_kb(order),
        )
    elif payment and payment.get("payment_url"):
        kb = InlineKeyboardMarkup(
            inline_keyboard=[
                [InlineKeyboardButton(text="💳 ورود به صفحه پرداخت", url=payment["payment_url"])],
                [InlineKeyboardButton(text="◀️ بازگشت به منو", callback_data="menu:home")],
            ]
        )
        method_fa = {"rial": "درگاه ریالی", "bnpl": "اقساطی ۴ قسطه", "crypto": "کریپتو (USDT / TON)"}.get(method, method)
        await callback.message.edit_text(
            f"🧾 <b>سفارش شما ثبت و رزرو شد</b>\n\n"
            f"محصول: <b>{html.escape(order['product_name'])}</b> — {html.escape(order['plan_name'])}\n"
            f"روش پرداخت: {method_fa}\n"
            f"مبلغ قابل پرداخت: <b>{_toman(order['amount_irr'])} تومان</b>\n\n"
            "⏳ اکانت به مدت ۱۵ دقیقه برای شما رزرو است.",
            reply_markup=kb,
        )
    else:
        await callback.message.edit_text("سفارش ثبت شد.", reply_markup=back_to_menu())
    await callback.answer()


@router.callback_query(F.data == "menu:orders")
async def cb_orders(callback: CallbackQuery) -> None:
    try:
        orders = await _call(callback, "GET", "/orders")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    if not orders:
        await callback.message.edit_text("هنوز سفارشی ندارید. از بخش محصولات خرید را شروع کنید.", reply_markup=back_to_menu())
    else:
        await callback.message.edit_text("📦 <b>سفارش‌های شما:</b>", reply_markup=orders_kb(orders))
    await callback.answer()


@router.callback_query(F.data.startswith("order:"))
async def cb_order(callback: CallbackQuery) -> None:
    order_id = callback.data.split(":", 1)[1]
    try:
        order = await _call(callback, "GET", f"/orders/{order_id}")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    expires = order.get("expires_at", "")[:10] if order.get("expires_at") else "—"
    auto_text = "روشن ✅" if order.get("auto_renew") else "خاموش"
    text = (
        f"<b>{html.escape(order['product_name'])}</b> — {html.escape(order['plan_name'])}\n"
        f"وضعیت: {STATUS_FA.get(order['status'], order['status'])}\n"
        f"مبلغ: {_toman(order['amount_irr'])} تومان\n"
        f"تمدید خودکار: {auto_text}\n"
        f"پایان گارانتی: {expires}\n"
        f"شناسه سفارش: <code>{order['id']}</code>"
    )
    await callback.message.edit_text(text, reply_markup=order_kb(order))
    await callback.answer()


@router.callback_query(F.data.startswith("autorenew:"))
async def cb_autorenew(callback: CallbackQuery) -> None:
    _, order_id, enabled_flag = callback.data.split(":")
    enabled = enabled_flag == "1"
    try:
        order = await _call(callback, "PATCH", f"/orders/{order_id}/auto-renew", {"enabled": enabled})
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_reply_markup(reply_markup=order_kb(order))
    await callback.answer("تمدید خودکار روشن شد ✅" if enabled else "تمدید خودکار خاموش شد")


@router.callback_query(F.data.startswith("otp:"))
async def cb_otp(callback: CallbackQuery) -> None:
    order_id = callback.data.split(":", 1)[1]
    try:
        otp = await _call(callback, "GET", f"/orders/{order_id}/otp")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text(
        f"🔑 <b>کد ورود یک‌بارمصرف (OTP):</b>\n\n<code>{otp['code']}</code>\n\n"
        f"تا {otp['seconds_remaining']} ثانیه دیگر معتبر است.",
        reply_markup=order_kb(await _call(callback, "GET", f"/orders/{order_id}")),
    )
    await callback.answer()


@router.callback_query(F.data.startswith("creds:"))
async def cb_creds(callback: CallbackQuery) -> None:
    order_id = callback.data.split(":", 1)[1]
    try:
        creds = await _call(callback, "GET", f"/orders/{order_id}/credentials")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text(
        "🔐 <b>اطلاعات ورود اکانت:</b>\n\n"
        f"ایمیل: <code>{html.escape(creds['email'])}</code>\n"
        f"رمز عبور: <code>{html.escape(creds['password'])}</code>\n\n"
        "⚠️ این اطلاعات را در اختیار دیگران قرار ندهید.",
        reply_markup=order_kb(await _call(callback, "GET", f"/orders/{order_id}")),
    )
    await callback.answer()


@router.callback_query(F.data.startswith("renew:"))
async def cb_renew(callback: CallbackQuery) -> None:
    _, order_id, method = callback.data.split(":")
    try:
        result = await _call(callback, "POST", f"/orders/{order_id}/renew", {"payment_method": method})
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    payment = result.get("payment")
    if result["order"]["status"] == "delivered":
        await callback.message.edit_text("✅ اشتراک شما با موفقیت تمدید شد.", reply_markup=order_kb(result["order"]))
    elif payment and payment.get("payment_url"):
        kb = InlineKeyboardMarkup(
            inline_keyboard=[
                [InlineKeyboardButton(text="💳 پرداخت تمدید", url=payment["payment_url"])],
                [InlineKeyboardButton(text="◀️ بازگشت به منو", callback_data="menu:home")],
            ]
        )
        await callback.message.edit_text("🧾 سفارش تمدید ثبت شد. برای تکمیل روی دکمه پرداخت بزنید.", reply_markup=kb)
    await callback.answer()


@router.callback_query(F.data == "menu:wallet")
async def cb_wallet(callback: CallbackQuery) -> None:
    try:
        wallet = await _call(callback, "GET", "/wallet")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text(
        f"👛 موجودی کیف پول: <b>{_toman(wallet['balance'])} تومان</b>\n\nبرای شارژ سریع، مبلغ را انتخاب کنید:",
        reply_markup=wallet_kb(),
    )
    await callback.answer()


@router.callback_query(F.data.startswith("topup:"))
async def cb_topup(callback: CallbackQuery) -> None:
    amount_toman = int(callback.data.split(":", 1)[1])
    try:
        payment = await _call(callback, "POST", "/wallet/topup", {"amount_irr": amount_toman * 10, "gateway": "rial"})
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    kb = InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="💳 پرداخت", url=payment["payment_url"])],
            [InlineKeyboardButton(text="◀️ بازگشت", callback_data="menu:wallet")],
        ]
    )
    await callback.message.edit_text(
        f"🧾 درخواست شارژ کیف پول به مبلغ <b>{_toman(amount_toman * 10)} تومان</b> ثبت شد.",
        reply_markup=kb,
    )
    await callback.answer()


@router.callback_query(F.data == "menu:referral")
async def cb_referral(callback: CallbackQuery) -> None:
    try:
        data = await _call(callback, "GET", "/referral")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text(
        "🎁 <b>لینک دعوت اختصاصی شما:</b>\n\n"
        f"<code>{html.escape(data['link'])}</code>\n\n"
        f"کد دعوت: <code>{data['code']}</code>\n"
        f"تعداد دعوت‌شدگان: {data['invited_count']}\n"
        f"مجموع پاداش: <b>{_toman(data['total_reward_irr'])} تومان</b>\n\n"
        "با اولین خرید هر دوست، پاداش به کیف پول شما واریز می‌شود.",
        reply_markup=back_to_menu(),
    )
    await callback.answer()


@router.callback_query(F.data == "menu:support")
async def cb_support(callback: CallbackQuery) -> None:
    support_mode.add(callback.from_user.id)
    await callback.message.edit_text(
        "💬 سوال یا مشکلی دارید؟ پیام خود را بنویسید؛ دستیار هوشمند هوش کارت ۲۴ ساعته پاسخ می‌دهد.",
        reply_markup=back_to_menu(),
    )
    await callback.answer()


@router.message(F.text)
async def on_text(message: Message) -> None:
    text = (message.text or "").strip()
    if not text or text.startswith("/"):
        return

    # 1. Handle promo code validation
    state = promo_state.get(message.from_user.id)
    if state and state.get("awaiting"):
        plan_id = state["plan_id"]
        try:
            res = await _call(message, "POST", "/promos/validate", {"code": text.upper(), "plan_id": plan_id})
        except BackendError as exc:
            await message.answer(
                f"❌ {html.escape(exc.detail)}\nکد دیگری بفرستید یا روی بازگشت بزنید.",
                reply_markup=back_to_menu(),
            )
            return
        promo_state[message.from_user.id] = {
            "plan_id": plan_id,
            "code": res["code"],
            "final_price_irr": res["final_price_irr"],
            "awaiting": False,
        }
        await message.answer(
            f"✅ کد تخفیف <code>{res['code']}</code> اعمال شد!\n"
            f"مقدار تخفیف: <b>{_toman(res['discount_irr'])} تومان</b>\n"
            f"مبلغ نهایی: <b>{_toman(res['final_price_irr'])} تومان</b>\n\n"
            "حالا روش پرداخت را انتخاب کنید:",
            reply_markup=payment_kb(plan_id, res["final_price_irr"], res["code"]),
        )
        return

    # 2. Handle AI support chat
    if message.from_user.id not in support_mode:
        await message.answer("برای خرید یا پیگیری سفارش از منوی زیر استفاده کنید:", reply_markup=main_menu())
        return
    try:
        result = await _call(message, "POST", "/support/chat", {"message": text})
        await message.answer(html.escape(result["reply"]), reply_markup=back_to_menu())
    except BackendError as exc:
        await message.answer(f"خطا: {html.escape(exc.detail)}", reply_markup=back_to_menu())
