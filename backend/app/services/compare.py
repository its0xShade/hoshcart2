from __future__ import annotations

from itertools import combinations

from app.models import Post
from app.schemas.schemas import (
    CompareDetailOut,
    CompareRowOut,
    CompareSummaryOut,
    FaqOut,
    LandingOut,
    ProductBriefOut,
    ProductOut,
)

PRODUCT_PROFILES: dict[str, dict[str, object]] = {
    "chatgpt-plus": {
        "best_for": "کارهای عمومی، تولید تصویر و تحلیل فایل",
        "strengths": ["تنوع ابزارها و مدل‌ها", "تولید تصویر و تحلیل فایل", "حالت صوتی پیشرفته"],
        "audience": "کاربران عمومی، تولیدکنندگان محتوا و تیم‌های چندمنظوره",
    },
    "claude-pro": {
        "best_for": "نوشتن متن‌های طولانی و کدنویسی دقیق",
        "strengths": ["کیفیت بالای نوشتار فارسی و انگلیسی", "درک زمینه‌های طولانی", "کدنویسی تمیز و کم‌خطا"],
        "audience": "برنامه‌نویسان، نویسندگان و تحلیل‌گران اسناد طولانی",
    },
    "cursor-pro": {
        "best_for": "توسعه روزمره، ریفکتور و رفع باگ در ادیتور",
        "strengths": ["Agent mode و Composer", "درخواست‌های نامحدود", "یکپارچگی کامل با VS Code"],
        "audience": "توسعه‌دهندگان وب، موبایل و تیم‌های نرم‌افزاری",
    },
    "perplexity-pro": {
        "best_for": "پژوهش سریع و جستجوی مستند",
        "strengths": ["جستجوی Pro نامحدود", "پاسخ‌های همراه با منبع", "تحلیل فایل و تصویر"],
        "audience": "پژوهشگران، دانشجویان و تحلیل‌گران بازار",
    },
}

DEFAULT_PROFILE: dict[str, object] = {
    "best_for": "استفاده روزمره از هوش مصنوعی",
    "strengths": [],
    "audience": "کاربران عمومی",
}

_FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


def fa_num(value: int) -> str:
    return f"{value:,}".replace(",", "٬").translate(_FA_DIGITS)


def toman(irr: int) -> str:
    return f"{fa_num(round(irr / 10))} تومان"


def fa_rating(value: float) -> str:
    return f"{value:.1f}".translate(_FA_DIGITS)


def _rating_label(product: ProductOut) -> str:
    if product.rating_count:
        return f"{fa_rating(product.rating_average)} از ۵ ({fa_num(product.rating_count)} نظر)"
    return "بدون نظر"


def profile(slug: str) -> dict[str, object]:
    return PRODUCT_PROFILES.get(slug, DEFAULT_PROFILE)


def _brief(product: ProductOut) -> ProductBriefOut:
    return ProductBriefOut(
        slug=product.slug,
        name=product.name,
        brand=product.brand,
        accent=product.accent,
        min_price_irr=product.min_price_irr,
        stock=product.stock,
    )


def _summary(a: ProductOut, b: ProductOut) -> CompareSummaryOut:
    return CompareSummaryOut(
        slug=f"{a.slug}-vs-{b.slug}",
        title=f"مقایسه {a.name} و {b.name}",
        description=f"تفاوت‌های {a.name} و {b.name} را از نظر قیمت، امکانات و بهترین کاربرد بررسی کنید.",
        a=_brief(a),
        b=_brief(b),
    )


def list_comparisons(products: list[ProductOut]) -> list[CompareSummaryOut]:
    return [_summary(a, b) for a, b in combinations(products, 2)]


def _stock_label(product: ProductOut) -> str:
    return f"{fa_num(product.stock)} اکانت آماده تحویل" if product.stock > 0 else "ناموجود"


def _plans_label(product: ProductOut) -> str:
    names = [plan.name for plan in product.plans]
    return "، ".join(names) if names else "—"


def _features_label(product: ProductOut) -> str:
    return "، ".join(product.features[:3]) if product.features else "—"


def _rows(a: ProductOut, b: ProductOut) -> list[CompareRowOut]:
    pa, pb = profile(a.slug), profile(b.slug)
    return [
        CompareRowOut(label="قیمت پایه", a=toman(a.min_price_irr), b=toman(b.min_price_irr)),
        CompareRowOut(label="امتیاز کاربران", a=_rating_label(a), b=_rating_label(b)),
        CompareRowOut(label="پلن‌ها", a=_plans_label(a), b=_plans_label(b)),
        CompareRowOut(label="ویژگی‌های کلیدی", a=_features_label(a), b=_features_label(b)),
        CompareRowOut(label="بهترین برای", a=str(pa["best_for"]), b=str(pb["best_for"])),
        CompareRowOut(label="مناسب برای", a=str(pa["audience"]), b=str(pb["audience"])),
        CompareRowOut(label="موجودی", a=_stock_label(a), b=_stock_label(b)),
        CompareRowOut(label="برند", a=a.brand, b=b.brand),
    ]


def _verdict(a: ProductOut, b: ProductOut) -> str:
    pa, pb = profile(a.slug), profile(b.slug)
    return (
        f"اگر {pa['best_for']} برایتان اولویت است، {a.name} را انتخاب کنید؛ "
        f"اگر {pb['best_for']} مهم‌تر است، {b.name} گزینه بهتری است. "
        "هر دو اکانت با تحویل آنی، دریافت خودکار کد ورود و گارانتی تعویض ارائه می‌شوند."
    )


def _faqs(a: ProductOut, b: ProductOut) -> list[FaqOut]:
    pa, pb = profile(a.slug), profile(b.slug)
    faqs: list[FaqOut] = []
    if a.min_price_irr != b.min_price_irr:
        cheaper, other = (a, b) if a.min_price_irr < b.min_price_irr else (b, a)
        faqs.append(
            FaqOut(
                question="کدام ارزان‌تر است؟",
                answer=f"{cheaper.name} از {other.name} ارزان‌تر است؛ قیمت پایه {cheaper.name} از {toman(cheaper.min_price_irr)} شروع می‌شود.",
            )
        )
    else:
        faqs.append(
            FaqOut(
                question="کدام ارزان‌تر است؟",
                answer=f"قیمت پایه هر دو از {toman(a.min_price_irr)} شروع می‌شود.",
            )
        )
    faqs.append(
        FaqOut(
            question=f"{a.name} برای چه کسانی مناسب است؟",
            answer=f"{a.name} بیشتر برای {pa['best_for']} مناسب است و به {pa['audience']} توصیه می‌شود.",
        )
    )
    faqs.append(
        FaqOut(
            question=f"{b.name} برای چه کسانی مناسب است؟",
            answer=f"{b.name} بیشتر برای {pb['best_for']} مناسب است و به {pb['audience']} توصیه می‌شود.",
        )
    )
    faqs.append(
        FaqOut(
            question="آیا اکانت‌ها گارانتی دارند؟",
            answer="بله. همه اکانت‌های هوش کارت در طول دوره اشتراک گارانتی تعویض دارند و در صورت بروز مشکل، اکانت جایگزین می‌شود.",
        )
    )
    faqs.append(
        FaqOut(
            question="چطور می‌توانم خرید کنم؟",
            answer="پلن موردنظر را در صفحه محصول انتخاب کنید و با پرداخت ریالی یا کریپتوی USDT/TON، اکانت را بلافاصله در داشبورد تحویل بگیرید.",
        )
    )
    return faqs


def get_comparison(products: list[ProductOut], slug: str) -> CompareDetailOut | None:
    parts = slug.split("-vs-")
    if len(parts) != 2:
        return None
    by_slug = {product.slug: product for product in products}
    a = by_slug.get(parts[0])
    b = by_slug.get(parts[1])
    if a is None or b is None or a.slug == b.slug:
        return None
    return CompareDetailOut(
        slug=slug,
        title=f"مقایسه {a.name} و {b.name}",
        description=f"تفاوت‌های {a.name} و {b.name} را از نظر قیمت، امکانات و بهترین کاربرد بررسی کنید.",
        a=a,
        b=b,
        rows=_rows(a, b),
        verdict=_verdict(a, b),
        faqs=_faqs(a, b),
    )


def _landing_faqs(product: ProductOut) -> list[FaqOut]:
    prof = profile(product.slug)
    features = "، ".join(product.features) if product.features else "دسترسی کامل به امکانات سرویس"
    plans = "، ".join(f"{plan.name} ({toman(plan.price_irr)})" for plan in product.plans) or "—"
    return [
        FaqOut(question=f"اکانت {product.name} چه ویژگی‌هایی دارد؟", answer=features),
        FaqOut(
            question=f"قیمت اکانت {product.name} چقدر است؟",
            answer=f"قیمت پایه از {toman(product.min_price_irr)} شروع می‌شود. پلن‌های موجود: {plans}.",
        ),
        FaqOut(
            question="تحویل اکانت چقدر طول می‌کشد؟",
            answer="بلافاصله پس از تأیید پرداخت، اطلاعات اکانت در داشبورد شما قرار می‌گیرد و می‌توانید آن را باز کنید.",
        ),
        FaqOut(
            question="آیا اکانت گارانتی دارد؟",
            answer="بله. در طول دوره اشتراک، در صورت بروز مشکل اکانت به‌صورت رایگان جایگزین می‌شود.",
        ),
        FaqOut(
            question="چطور کد ورود (2FA) را دریافت کنم؟",
            answer="از صفحه سفارش در داشبورد، دکمه «دریافت کد ورود» را بزنید؛ کد ۶ رقمی همراه با شمارش معکوس نمایش داده می‌شود.",
        ),
        FaqOut(
            question=f"{product.name} برای چه کسانی مناسب است؟",
            answer=f"{product.name} بیشتر برای {prof['best_for']} مناسب است و به {prof['audience']} توصیه می‌شود.",
        ),
    ]


def _related_posts(product: ProductOut, posts: list[Post], limit: int = 3) -> list[Post]:
    needles = {product.name.lower(), product.brand.lower(), product.slug.lower()}
    matched: list[Post] = []
    for post in posts:
        haystack = " ".join([post.title, post.excerpt, post.content_md or "", " ".join(post.tags or [])]).lower()
        if any(needle and needle in haystack for needle in needles):
            matched.append(post)
    return matched[:limit]


def build_landing(product: ProductOut, products: list[ProductOut], posts: list[Post]) -> LandingOut:
    from app.schemas.schemas import PostOut

    comparisons = [
        item for item in list_comparisons(products) if product.slug in {item.a.slug, item.b.slug}
    ]
    post_items = [
        PostOut(
            id=post.id,
            slug=post.slug,
            title=post.title,
            excerpt=post.excerpt,
            cover_url=post.cover_url,
            tags=list(post.tags or []),
            author_name=post.author_name,
            status=post.status,
            published_at=post.published_at,
            reading_minutes=post.reading_minutes,
            views=post.views,
            seo_title=post.seo_title,
            seo_description=post.seo_description,
            category=None,
        )
        for post in _related_posts(product, posts)
    ]
    return LandingOut(product=product, faqs=_landing_faqs(product), comparisons=comparisons, posts=post_items)
