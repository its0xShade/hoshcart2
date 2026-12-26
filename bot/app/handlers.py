from __future__ import annotations

import html

from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.types import CallbackQuery, Message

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
        "به <b>هوش کارت</b> خوش آمدید؛ فروشگاه تمام‌خودکار اکانت‌های هوش مصنوعی.\n\n"
        "از منوی زیر انتخاب کنید: خرید اکانت، مشاهده سفارش‌ها، دریافت کد ورود، کیف پول و پشتیبانی ۲۴ ساعته.",
        reply_markup=main_menu(),
    )


@router.message(Command("menu"))
async def menu_command(message: Message) -> None:
    await message.answer("منوی اصلی هوش کارت:", reply_markup=main_menu())


@router.callback_query(F.data == "menu:home")
async def cb_home(callback: CallbackQuery) -> None:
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
        await callback.message.edit_text("محصول موردنظر را انتخاب کنید:", reply_markup=products_kb(products))
    await callback.answer()


@router.callback_query(F.data.startswith("product:"))
async def cb_product(callback: CallbackQuery) -> None:
    slug = callback.data.split(":", 1)[1]
    try:
        product = await _call(callback, "GET", f"/products/{slug}")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    text = (
        f"<b>{html.escape(product['name'])}</b>\n"
        f"{html.escape(product['tagline'])}\n\n"
        f"{html.escape(product['description'])}\n\n"
        f"موجودی: {product['stock']} اکانت\n"
        "پلن موردنظر را انتخاب کنید:"
    )
    await callback.message.edit_text(text, reply_markup=plans_kb(slug, product["plans"]))
    await callback.answer()


@router.callback_query(F.data.startswith("plan:"))
async def cb_plan(callback: CallbackQuery) -> None:
    plan_id = callback.data.split(":", 1)[1]
    await callback.message.edit_text(
        "روش پرداخت را انتخاب کنید. پس از تأیید پرداخت، اکانت بلافاصله تحویل داده می‌شود:",
        reply_markup=payment_kb(plan_id),
    )
    await callback.answer()


@router.callback_query(F.data.startswith("pay:"))
async def cb_pay(callback: CallbackQuery) -> None:
    _, plan_id, method = callback.data.split(":")
    try:
        result = await _call(callback, "POST", "/orders", {"plan_id": plan_id, "payment_method": method})
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    order = result["order"]
    payment = result.get("payment")
    if order["status"] == "delivered":
        await callback.message.edit_text(
            f"✅ پرداخت از کیف پول انجام و سفارش تحویل شد.\n\n<b>{html.escape(order['product_name'])}</b> — {html.escape(order['plan_name'])}",
            reply_markup=order_kb(order),
        )
    elif payment and payment.get("payment_url"):
        from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

        kb = InlineKeyboardMarkup(
            inline_keyboard=[
                [InlineKeyboardButton(text="💳 پرداخت", url=payment["payment_url"])],
                [InlineKeyboardButton(text="◀️ بازگشت به منو", callback_data="menu:home")],
            ]
        )
        await callback.message.edit_text(
            f"🧾 سفارش ثبت شد.\n\n<b>{html.escape(order['product_name'])}</b> — {html.escape(order['plan_name'])}\n"
            f"مبلغ: {_toman(order['amount_irr'])} تومان\n\n"
            "اکانت به مدت ۱۵ دقیقه برای شما رزرو شد. برای تکمیل خرید روی دکمه پرداخت بزنید.",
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
        await callback.message.edit_text("سفارش‌های شما:", reply_markup=orders_kb(orders))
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
    text = (
        f"<b>{html.escape(order['product_name'])}</b> — {html.escape(order['plan_name'])}\n"
        f"وضعیت: {STATUS_FA.get(order['status'], order['status'])}\n"
        f"مبلغ: {_toman(order['amount_irr'])} تومان\n"
        f"پایان گارانتی: {expires}"
    )
    await callback.message.edit_text(text, reply_markup=order_kb(order))
    await callback.answer()


@router.callback_query(F.data.startswith("otp:"))
async def cb_otp(callback: CallbackQuery) -> None:
    order_id = callback.data.split(":", 1)[1]
    try:
        otp = await _call(callback, "GET", f"/orders/{order_id}/otp")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text(
        f"🔑 کد ورود یک‌بارمصرف:\n\n<code>{otp['code']}</code>\n\n"
        f"تا {otp['seconds_remaining']} ثانیه دیگر معتبر است. اگر منقضی شد دوباره درخواست کنید.",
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
        "🔐 اطلاعات اکانت:\n\n"
        f"ایمیل: <code>{html.escape(creds['email'])}</code>\n"
        f"رمز عبور: <code>{html.escape(creds['password'])}</code>\n\n"
        "این اطلاعات را در اختیار دیگران قرار ندهید.",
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
        from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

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
        f"👛 موجودی کیف پول: <b>{_toman(wallet['balance'])} تومان</b>\n\nبرای شارژ، مبلغ را انتخاب کنید:",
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
    from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

    kb = InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="💳 پرداخت", url=payment["payment_url"])],
            [InlineKeyboardButton(text="◀️ بازگشت", callback_data="menu:wallet")],
        ]
    )
    await callback.message.edit_text(
        f"🧾 درخواست شارژ کیف پول به مبلغ {_toman(amount_toman * 10)} تومان ثبت شد. برای پرداخت روی دکمه زیر بزنید.",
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
        "🎁 لینک دعوت اختصاصی شما:\n\n"
        f"<code>{html.escape(data['link'])}</code>\n\n"
        f"کد دعوت: <code>{data['code']}</code>\n"
        f"تعداد دعوت‌شدگان: {data['invited_count']}\n"
        f"مجموع پاداش: {_toman(data['total_reward_irr'])} تومان\n\n"
        "با اولین خرید هر دوست، پاداش به کیف پول شما اضافه می‌شود.",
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
    if message.from_user.id not in support_mode:
        await message.answer("برای شروع از منوی زیر استفاده کنید:", reply_markup=main_menu())
        return
    try:
        result = await _call(message, "POST", "/support/chat", {"message": text})
        await message.answer(html.escape(result["reply"]), reply_markup=back_to_menu())
    except BackendError as exc:
        await message.answer(f"خطا: {html.escape(exc.detail)}", reply_markup=back_to_menu())
