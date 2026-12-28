from __future__ import annotations

import html

from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.types import CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup, Message

from app.admin_keyboards import (
    admin_back,
    admin_menu,
    inv_plans_kb,
    inv_products_kb,
    replacements_kb,
    support_user_back,
    support_user_menu,
    ticket_detail_kb,
    tickets_kb,
)
from app.api import BackendError, backend
from app.config import settings

admin_router = Router()

# Per-user lightweight interaction states
admin_action: dict[int, dict] = {}
user_support_mode: dict[int, str] = {}  # user_id -> "ai" | "human"


def _toman(irr: int) -> str:
    return f"{int(irr or 0) // 10:,}"


def _is_admin(user_id: int) -> bool:
    return user_id in settings.admin_id_set


async def _call(event: Message | CallbackQuery, method: str, path: str, json: dict | None = None):
    user = event.from_user
    return await backend.request(
        method,
        path,
        telegram_id=user.id,
        username=user.username,
        first_name=user.first_name,
        json=json,
    )


async def _notify_admins(bot, text: str, reply_markup: InlineKeyboardMarkup | None = None) -> None:
    for admin_id in settings.admin_id_set:
        try:
            await bot.send_message(admin_id, text, reply_markup=reply_markup)
        except Exception:  # noqa: BLE001
            pass


@admin_router.message(CommandStart())
async def cmd_start(message: Message) -> None:
    uid = message.from_user.id
    admin_action.pop(uid, None)
    user_support_mode.pop(uid, None)
    if _is_admin(uid):
        await message.answer(
            "👑 <b>پنل مدیریت و پشتیبانی هوش کارت</b>\n\n"
            "از اینجا می‌توانید آمار فروش، تیکت‌ها، سفارش‌ها، تعویض گارانتی، موجودی انبار و کدهای تخفیف را مدیریت کنید.",
            reply_markup=admin_menu(),
        )
        return
    name = html.escape(message.from_user.first_name or "دوست عزیز")
    await message.answer(
        f"سلام {name} 👋\n"
        "به <b>ربات پشتیبانی هوش کارت</b> خوش آمدید.\n\n"
        "سوالات شما ۲۴ ساعته توسط دستیار هوشمند یا مستقیم توسط تیم پشتیبانی پاسخ داده می‌شود:",
        reply_markup=support_user_menu(),
    )


@admin_router.message(Command("admin"))
async def cmd_admin(message: Message) -> None:
    if not _is_admin(message.from_user.id):
        await message.answer("شما دسترسی ادمین ندارید.", reply_markup=support_user_menu())
        return
    admin_action.pop(message.from_user.id, None)
    await message.answer("👑 <b>پنل مدیریت هوش کارت:</b>", reply_markup=admin_menu())


# ── Customer Support Flow ──────────────────────────────────────────────────────
@admin_router.callback_query(F.data == "sup:home")
async def cb_sup_home(callback: CallbackQuery) -> None:
    user_support_mode.pop(callback.from_user.id, None)
    await callback.message.edit_text("منوی پشتیبانی هوش کارت:", reply_markup=support_user_menu())
    await callback.answer()


@admin_router.callback_query(F.data == "sup:ai")
async def cb_sup_ai(callback: CallbackQuery) -> None:
    user_support_mode[callback.from_user.id] = "ai"
    await callback.message.edit_text(
        "🤖 <b>پشتیبانی هوشمند ۲۴ ساعته</b>\nپیام خود را بنویسید (درباره سفارش، کد OTP، خرید یا گارانتی):",
        reply_markup=support_user_back(),
    )
    await callback.answer()


@admin_router.callback_query(F.data == "sup:human")
async def cb_sup_human(callback: CallbackQuery) -> None:
    user_support_mode[callback.from_user.id] = "human"
    await callback.message.edit_text(
        "👨‍💻 <b>پیام مستقیم به تیم پشتیبانی</b>\nپیام خود را بنویسید؛ بلافاصله برای ادمین ارسال می‌شود و پاسخ در همین چت دریافت می‌کنید.",
        reply_markup=support_user_back(),
    )
    await callback.answer()


@admin_router.callback_query(F.data == "sup:orders")
async def cb_sup_orders(callback: CallbackQuery) -> None:
    try:
        orders = await _call(callback, "GET", "/orders")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    if not orders:
        await callback.message.edit_text("هنوز سفارشی ثبت نکرده‌اید.", reply_markup=support_user_back())
    else:
        lines = ["📦 <b>آخرین سفارش‌های شما:</b>\n"]
        for o in orders[:8]:
            lines.append(
                f"• <b>{html.escape(o['product_name'])}</b> — {html.escape(o['plan_name'])}\n"
                f"  وضعیت: {o['status']} | کد: <code>{o['id'][:8]}</code>"
            )
        await callback.message.edit_text("\n".join(lines), reply_markup=support_user_back())
    await callback.answer()


# ── Admin Panel Callbacks ──────────────────────────────────────────────────────
@admin_router.callback_query(F.data == "adm:home")
async def cb_adm_home(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    admin_action.pop(callback.from_user.id, None)
    await callback.message.edit_text("👑 <b>پنل مدیریت هوش کارت:</b>", reply_markup=admin_menu())
    await callback.answer()


@admin_router.callback_query(F.data == "adm:stats")
async def cb_adm_stats(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    try:
        s = await _call(callback, "GET", "/admin/stats")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    text = (
        "📊 <b>آمار زنده فروشگاه:</b>\n\n"
        f"💰 درآمد کل: <b>{_toman(s.get('revenue_irr', 0))} تومان</b>\n"
        f"📦 کل سفارش‌ها: <b>{s.get('orders_total', 0)}</b>\n"
        f"✅ تحویل‌شده: <b>{s.get('orders_delivered', 0)}</b>\n"
        f"👥 کاربران: <b>{s.get('users_total', 0)}</b>\n"
        f"🗄 موجودی آماده: <b>{s.get('inventory_available', 0)}</b>\n"
        f"🎫 تیکت‌های باز: <b>{s.get('tickets_open', 0)}</b>\n"
        f"🔁 تعویض در انتظار: <b>{s.get('replacements_pending', 0)}</b>"
    )
    await callback.message.edit_text(text, reply_markup=admin_back())
    await callback.answer()


@admin_router.callback_query(F.data == "adm:status")
async def cb_adm_status(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    try:
        st = await _call(callback, "GET", "/admin/status")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    rate = st.get("rate") or {}
    text = (
        "🩺 <b>وضعیت سیستم و کانال‌ها:</b>\n\n"
        f"محیط: <code>{st.get('environment', '')}</code>\n"
        f"نرخ دلار: <b>{int(rate.get('usd_toman', 0)):,} تومان</b> ({rate.get('source', '—')})\n"
        f"پرداخت: <b>{st.get('payments_mode', '—')}</b>\n"
        f"ایمیل SMTP: {'✅' if st.get('email_enabled') else '❌'}\n"
        f"تلگرام: {'✅' if st.get('telegram_enabled') else '❌'}"
    )
    await callback.message.edit_text(text, reply_markup=admin_back())
    await callback.answer()


@admin_router.callback_query(F.data == "adm:tickets")
async def cb_adm_tickets(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    try:
        tickets = await _call(callback, "GET", "/admin/tickets")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    if not tickets:
        await callback.message.edit_text("🎫 فعلاً تیکتی وجود ندارد.", reply_markup=admin_back())
    else:
        await callback.message.edit_text("🎫 <b>لیست تیکت‌های پشتیبانی:</b>", reply_markup=tickets_kb(tickets))
    await callback.answer()


@admin_router.callback_query(F.data.startswith("adm:ticket:"))
async def cb_adm_ticket_detail(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    tid = callback.data.split(":", 2)[2]
    try:
        data = await _call(callback, "GET", f"/admin/tickets/{tid}")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    ticket = data["ticket"]
    msgs = data.get("messages", [])[-6:]
    body = [
        f"🎫 <b>{html.escape(ticket.get('subject') or 'تیکت پشتیبانی')}</b>",
        f"کاربر: {html.escape(ticket.get('user_name') or ticket.get('user_email') or 'کاربر')}",
        f"وضعیت: <code>{ticket.get('status')}</code>\n",
    ]
    for m in msgs:
        who = {"user": "👤 کاربر", "admin": "👑 ادمین", "assistant": "🤖 ربات"}.get(m["role"], m["role"])
        body.append(f"<b>{who}:</b> {html.escape(m['content'])}")
    await callback.message.edit_text("\n".join(body)[:3900], reply_markup=ticket_detail_kb(tid, ticket.get("status", "open")))
    await callback.answer()


@admin_router.callback_query(F.data.startswith("adm:reply:"))
async def cb_adm_reply(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    tid = callback.data.split(":", 2)[2]
    admin_action[callback.from_user.id] = {"kind": "ticket_reply", "ticket_id": tid}
    await callback.message.edit_text(
        "✍️ <b>متن پاسخ خود را ارسال کنید:</b>\nپاسخ به تیکت اضافه شده و برای مشتری ارسال می‌شود.",
        reply_markup=admin_back(),
    )
    await callback.answer()


@admin_router.callback_query(F.data.startswith("adm:close:"))
async def cb_adm_close(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    tid = callback.data.split(":", 2)[2]
    try:
        await _call(callback, "POST", f"/admin/tickets/{tid}/close")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text("✅ تیکت بسته شد.", reply_markup=admin_back())
    await callback.answer("بسته شد")


@admin_router.callback_query(F.data == "adm:orders")
async def cb_adm_orders(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    try:
        orders = await _call(callback, "GET", "/admin/orders")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    if not orders:
        await callback.message.edit_text("هنوز سفارشی ثبت نشده است.", reply_markup=admin_back())
    else:
        lines = ["🧾 <b>۱۰ سفارش آخر:</b>\n"]
        for o in orders[:10]:
            lines.append(
                f"• <b>{html.escape(o['product_name'])}</b> — {html.escape(o['plan_name'])}\n"
                f"  {_toman(o['amount_irr'])} ت | <code>{o['status']}</code> | <code>{o['id'][:8]}</code>"
            )
        await callback.message.edit_text("\n".join(lines), reply_markup=admin_back())
    await callback.answer()


@admin_router.callback_query(F.data == "adm:replacements")
async def cb_adm_replacements(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    try:
        items = await _call(callback, "GET", "/admin/replacements")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    if not items:
        await callback.message.edit_text("🔁 درخواست تعویضی وجود ندارد.", reply_markup=admin_back())
    else:
        lines = ["🔁 <b>درخواست‌های تعویض گارانتی:</b>\n"]
        for r in items[:8]:
            lines.append(
                f"• سفارش <code>{str(r.get('order_id', ''))[:8]}</code> — {r.get('status')}\n"
                f"  دلیل: {html.escape(r.get('reason', '—'))}"
            )
        await callback.message.edit_text("\n".join(lines), reply_markup=replacements_kb(items))
    await callback.answer()


@admin_router.callback_query(F.data.startswith("adm:rep_ok:"))
async def cb_adm_rep_ok(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    rid = callback.data.split(":", 2)[2]
    try:
        await _call(callback, "POST", f"/admin/replacements/{rid}/approve")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text("✅ درخواست تعویض تایید و اکانت جایگزین اختصاص یافت.", reply_markup=admin_back())
    await callback.answer("تایید شد")


@admin_router.callback_query(F.data.startswith("adm:rep_no:"))
async def cb_adm_rep_no(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    rid = callback.data.split(":", 2)[2]
    try:
        await _call(callback, "POST", f"/admin/replacements/{rid}/reject")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text("❌ درخواست تعویض رد شد.", reply_markup=admin_back())
    await callback.answer("رد شد")


@admin_router.callback_query(F.data == "adm:inv_products")
async def cb_adm_inv_products(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    try:
        products = await _call(callback, "GET", "/products")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text("📥 محصول موردنظر را برای شارژ انبار انتخاب کنید:", reply_markup=inv_products_kb(products))
    await callback.answer()


@admin_router.callback_query(F.data.startswith("adm:inv_p:"))
async def cb_adm_inv_product(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    slug = callback.data.split(":", 2)[2]
    try:
        product = await _call(callback, "GET", f"/products/{slug}")
    except BackendError as exc:
        await callback.answer(exc.detail, show_alert=True)
        return
    await callback.message.edit_text(
        f"پلن موردنظر از <b>{html.escape(product['name'])}</b> را انتخاب کنید:",
        reply_markup=inv_plans_kb(product.get("plans", [])),
    )
    await callback.answer()


@admin_router.callback_query(F.data.startswith("adm:inv_pl:"))
async def cb_adm_inv_plan(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    plan_id = callback.data.split(":", 2)[2]
    admin_action[callback.from_user.id] = {"kind": "inv_add", "plan_id": plan_id}
    await callback.message.edit_text(
        "📥 <b>اکانت‌ها را در خطوط جداگانه بفرستید:</b>\n\n"
        "فرمت هر خط:\n"
        "<code>email:password</code>\n"
        "یا با کلید TOTP:\n"
        "<code>email:password:TOTP_SECRET</code>",
        reply_markup=admin_back(),
    )
    await callback.answer()


@admin_router.callback_query(F.data == "adm:new_promo")
async def cb_adm_new_promo(callback: CallbackQuery) -> None:
    if not _is_admin(callback.from_user.id):
        await callback.answer("دسترسی غیرمجاز", show_alert=True)
        return
    admin_action[callback.from_user.id] = {"kind": "new_promo"}
    await callback.message.edit_text(
        "🎟 <b>کد تخفیف جدید را با این فرمت بفرستید:</b>\n\n"
        "<code>CODE PERCENT MAX_USES</code>\n"
        "مثال:\n"
        "<code>NOWRUZ15 15 50</code>\n"
        "(کد NOWRUZ15، ۱۵ درصد تخفیف، حداکثر ۵۰ استفاده)",
        reply_markup=admin_back(),
    )
    await callback.answer()


# ── Unified Text Handler ───────────────────────────────────────────────────────
@admin_router.message(F.text)
async def on_text(message: Message) -> None:
    uid = message.from_user.id
    text = (message.text or "").strip()
    if not text or text.startswith("/"):
        return

    # Admin interactive actions
    if _is_admin(uid) and uid in admin_action:
        act = admin_action.pop(uid)
        kind = act["kind"]

        if kind == "ticket_reply":
            try:
                await _call(message, "POST", f"/admin/tickets/{act['ticket_id']}/reply", {"message": text})
                await message.answer("✅ پاسخ شما در تیکت ثبت و برای مشتری ارسال شد.", reply_markup=admin_menu())
            except BackendError as exc:
                await message.answer(f"❌ {html.escape(exc.detail)}", reply_markup=admin_back())
            return

        if kind == "new_promo":
            parts = text.split()
            if len(parts) < 2 or not parts[1].isdigit():
                admin_action[uid] = act
                await message.answer("فرمت صحیح نیست. مثال: <code>OFF10 10 100</code>", reply_markup=admin_back())
                return
            code = parts[0].upper()
            pct = int(parts[1])
            max_uses = int(parts[2]) if len(parts) >= 3 and parts[2].isdigit() else None
            try:
                await _call(
                    message,
                    "POST",
                    "/admin/promos",
                    {"code": code, "kind": "percent", "value": pct, "max_uses": max_uses, "is_active": True},
                )
                await message.answer(
                    f"✅ کد تخفیف <code>{code}</code> ({pct}٪ تخفیف) ساخته شد!",
                    reply_markup=admin_menu(),
                )
            except BackendError as exc:
                await message.answer(f"❌ {html.escape(exc.detail)}", reply_markup=admin_back())
            return

        if kind == "inv_add":
            items = []
            for line in text.splitlines():
                parts = [p.strip() for p in line.split(":")]
                if len(parts) >= 2 and parts[0] and parts[1]:
                    entry = {"email": parts[0], "password": parts[1]}
                    if len(parts) >= 3 and parts[2]:
                        entry["totp_secret"] = parts[2]
                    items.append(entry)
            if not items:
                admin_action[uid] = act
                await message.answer("خط معتبری پیدا نشد. فرمت: <code>email:password</code>", reply_markup=admin_back())
                return
            try:
                res = await _call(message, "POST", "/admin/inventory", {"plan_id": act["plan_id"], "items": items})
                await message.answer(
                    f"✅ <b>{res.get('added', len(items))} اکانت</b> با موفقیت رمزنگاری و به انبار اضافه شد!",
                    reply_markup=admin_menu(),
                )
            except BackendError as exc:
                await message.answer(f"❌ {html.escape(exc.detail)}", reply_markup=admin_back())
            return

    # Regular admin message fallback
    if _is_admin(uid):
        await message.answer("از منوی مدیریت استفاده کنید:", reply_markup=admin_menu())
        return

    # Customer support message
    mode = user_support_mode.get(uid, "ai")
    try:
        res = await _call(message, "POST", "/support/chat", {"message": text})
        ticket_id = res.get("ticket_id", "")
        if mode == "human":
            reply_kb = InlineKeyboardMarkup(
                inline_keyboard=[[InlineKeyboardButton(text="✍️ پاسخ سریع به تیکت", callback_data=f"adm:reply:{ticket_id}")]]
            ) if ticket_id else None
            sender_name = html.escape(message.from_user.full_name or message.from_user.username or str(uid))
            await _notify_admins(
                message.bot,
                f"🆘 <b>پیام پشتیبانی جدید</b>\n"
                f"کاربر: {sender_name} (<code>{uid}</code>)\n"
                f"پیام:\n{html.escape(text)}",
                reply_markup=reply_kb,
            )
            await message.answer(
                "✅ پیام شما برای تیم پشتیبانی ارسال شد؛ پاسخ در همین گفتگو برایتان ارسال می‌شود.",
                reply_markup=support_user_back(),
            )
        else:
            await message.answer(html.escape(res.get("reply", "پیام شما ثبت شد.")), reply_markup=support_user_back())
    except BackendError as exc:
        await message.answer(f"❌ {html.escape(exc.detail)}", reply_markup=support_user_back())
