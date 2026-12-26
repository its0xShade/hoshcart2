from __future__ import annotations

import argparse
import asyncio
import sys

from sqlalchemy import select

from app.core.db import Base, get_engine, get_session_factory
from app.core.security import hash_password
from app.models import Plan, Product, User
from app.seed_blog import seed_blog
from app.services import inventory, referral


async def _ensure_tables() -> None:
    async with get_engine().begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def create_admin(email: str, password: str) -> None:
    await _ensure_tables()
    async with get_session_factory()() as session:
        user = await session.scalar(select(User).where(User.email == email.lower()))
        if user is None:
            user = User(
                email=email.lower(),
                password_hash=hash_password(password),
                first_name="Admin",
                referral_code=await referral.unique_referral_code(session),
                is_admin=True,
            )
            session.add(user)
        else:
            user.password_hash = hash_password(password)
            user.is_admin = True
        await session.commit()
        print(f"Admin ready: {user.email} ({user.id})")


SEED_PRODUCTS = [
    {
        "slug": "chatgpt-plus",
        "name": "ChatGPT Plus",
        "brand": "OpenAI",
        "tagline": "دسترسی کامل به جدیدترین مدل‌های OpenAI",
        "description": "اکانت شخصی ChatGPT Plus با دسترسی به مدل‌های پیشرفته، ابزارهای تحلیل داده و تولید تصویر. تحویل آنی همراه با گارانتی تعویض.",
        "features": ["دسترسی به GPT-5 و مدل‌های استدلالی", "تولید تصویر و تحلیل فایل", "حالت صوتی پیشرفته", "گارانتی تعویض ۳۰ روزه"],
        "accent": "#10A37F",
        "sort_order": 1,
        "plans": [
            {"name": "یک ماهه", "duration_days": 30, "price_irr": 690000, "price_usdt": "12.90", "compare_at_price_irr": 790000},
            {"name": "سه ماهه", "duration_days": 90, "price_irr": 1890000, "price_usdt": "34.90", "compare_at_price_irr": 2190000},
        ],
    },
    {
        "slug": "claude-pro",
        "name": "Claude Pro",
        "brand": "Anthropic",
        "tagline": "دستیار نوشتن و کدنویسی با بالاترین کیفیت",
        "description": "اکانت Claude Pro با دسترسی به مدل‌های Opus و Sonnet، پروژه‌های نامحدود و محدودیت پیام بالاتر. مناسب نویسندگان و برنامه‌نویسان.",
        "features": ["دسترسی به Claude Opus و Sonnet", "پروژه‌ها و دانش‌نامه شخصی", "محدودیت مصرف ۵ برابری", "گارانتی تعویض ۳۰ روزه"],
        "accent": "#D97757",
        "sort_order": 2,
        "plans": [
            {"name": "یک ماهه", "duration_days": 30, "price_irr": 640000, "price_usdt": "11.90", "compare_at_price_irr": 720000},
            {"name": "سه ماهه", "duration_days": 90, "price_irr": 1750000, "price_usdt": "32.50", "compare_at_price_irr": 1990000},
        ],
    },
    {
        "slug": "cursor-pro",
        "name": "Cursor Pro",
        "brand": "Anysphere",
        "tagline": "ادیتور کدنویسی هوشمند با Agent قدرتمند",
        "description": "اکانت Cursor Pro با دسترسی به مدل‌های پیشرفته، Agent mode و درخواست‌های نامحدود. سرعت توسعه شما را چند برابر می‌کند.",
        "features": ["Agent mode و Composer", "دسترسی به مدل‌های Frontier", "درخواست‌های نامحدود", "گارانتی تعویض ۳۰ روزه"],
        "accent": "#7C3AED",
        "sort_order": 3,
        "plans": [
            {"name": "یک ماهه", "duration_days": 30, "price_irr": 590000, "price_usdt": "10.90", "compare_at_price_irr": 690000},
            {"name": "سه ماهه", "duration_days": 90, "price_irr": 1590000, "price_usdt": "29.90", "compare_at_price_irr": 1890000},
        ],
    },
    {
        "slug": "perplexity-pro",
        "name": "Perplexity Pro",
        "brand": "Perplexity",
        "tagline": "موتور جستجوی هوش مصنوعی با پاسخ‌های مستند",
        "description": "اکانت Perplexity Pro با جستجوی نامحدود، انتخاب مدل‌های پیشرفته و تحلیل فایل. برای پژوهش و تحقیق سریع.",
        "features": ["جستجوی Pro نامحدود", "دسترسی به مدل‌های متعدد", "تحلیل فایل و تصویر", "گارانتی تعویض ۳۰ روزه"],
        "accent": "#22B8CF",
        "sort_order": 4,
        "plans": [
            {"name": "یک ماهه", "duration_days": 30, "price_irr": 390000, "price_usdt": "7.50", "compare_at_price_irr": 450000},
        ],
    },
]


async def seed() -> None:
    await _ensure_tables()
    async with get_session_factory()() as session:
        created = 0
        for item in SEED_PRODUCTS:
            existing = await session.scalar(select(Product).where(Product.slug == item["slug"]))
            if existing:
                continue
            plans = item.pop("plans")
            product = Product(**item)
            session.add(product)
            await session.flush()
            for index, plan_data in enumerate(plans):
                plan = Plan(product_id=product.id, sort_order=index, **plan_data)
                session.add(plan)
                await session.flush()
                demo_items = [
                    {
                        "email": f"demo-{item['slug']}-{index + 1}-{n}@hooshcard.demo",
                        "password": f"DemoPass!{n}{index}",
                        "totp_secret": "JBSWY3DPEHPK3PXP",
                        "notes": "اکانت نمایشی برای تست",
                    }
                    for n in range(1, 4)
                ]
                await inventory.add_items(session, plan.id, demo_items)
            created += 1
        await session.commit()
        posts = await seed_blog(session)
        await session.commit()
        print(f"Seed complete: {created} product(s) created, {posts} blog post(s) created")


def main() -> None:
    parser = argparse.ArgumentParser(prog="hoshcard")
    sub = parser.add_subparsers(dest="command", required=True)
    admin = sub.add_parser("create-admin")
    admin.add_argument("--email", required=True)
    admin.add_argument("--password", required=True)
    sub.add_parser("seed")
    args = parser.parse_args()
    if args.command == "create-admin":
        asyncio.run(create_admin(args.email, args.password))
    elif args.command == "seed":
        asyncio.run(seed())


if __name__ == "__main__":
    sys.exit(main())
