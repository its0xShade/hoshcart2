from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ── Auth ──────────────────────────────────────────────────────────────
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    first_name: str | None = Field(default=None, max_length=120)
    referral_code: str | None = Field(default=None, max_length=16)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TelegramLoginIn(BaseModel):
    id: int
    first_name: str | None = None
    last_name: str | None = None
    username: str | None = None
    photo_url: str | None = None
    auth_date: int
    hash: str
    referral_code: str | None = None


class TelegramMiniAppIn(BaseModel):
    init_data: str
    referral_code: str | None = None


class TelegramBotAuthIn(BaseModel):
    telegram_id: int
    username: str | None = None
    first_name: str | None = None
    referral_code: str | None = None


class LinkTelegramIn(BaseModel):
    id: int
    first_name: str | None = None
    username: str | None = None
    auth_date: int
    hash: str


class RefreshIn(BaseModel):
    refresh_token: str


class LogoutIn(BaseModel):
    refresh_token: str | None = None


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


class VerifyEmailIn(BaseModel):
    token: str


class GoogleAuthIn(BaseModel):
    id_token: str
    referral_code: str | None = Field(default=None, max_length=16)


class UserStatusIn(BaseModel):
    is_active: bool


class UserOut(ORMModel):
    id: str
    email: str | None
    phone: str | None = None
    telegram_id: int | None
    telegram_username: str | None
    first_name: str | None
    wallet_balance: int
    referral_code: str
    is_admin: bool
    is_active: bool = True
    email_verified: bool = False
    created_at: datetime
    orders_count: int = 0
    total_spent_irr: int = 0


class TokenOut(BaseModel):
    access_token: str
    refresh_token: str | None = None
    token_type: str = "bearer"
    user: UserOut
    welcome_promo_code: str | None = None


class MobileOtpRequestIn(BaseModel):
    phone: str = Field(min_length=10, max_length=20)


class MobileOtpRequestOut(BaseModel):
    ok: bool = True
    phone: str
    ttl_seconds: int
    dev_code: str | None = None


class MobileOtpVerifyIn(BaseModel):
    phone: str = Field(min_length=10, max_length=20)
    code: str = Field(min_length=4, max_length=10)
    first_name: str | None = Field(default=None, max_length=120)
    referral_code: str | None = Field(default=None, max_length=16)


# ── Catalog ───────────────────────────────────────────────────────────
class PlanOut(ORMModel):
    id: str
    name: str
    duration_days: int
    price_irr: int
    price_usdt: Decimal
    compare_at_price_irr: int | None
    is_active: bool
    stock: int = 0


class ProductOut(ORMModel):
    id: str
    slug: str
    name: str
    brand: str
    tagline: str
    description: str
    features: list[str]
    accent: str
    sort_order: int
    is_active: bool
    plans: list[PlanOut] = []
    stock: int = 0
    min_price_irr: int = 0
    rating_average: float = 0
    rating_count: int = 0


# ── Orders ────────────────────────────────────────────────────────────
PaymentMethod = Literal["rial", "crypto", "wallet", "bnpl"]


class OrderCreateIn(BaseModel):
    plan_id: str
    payment_method: PaymentMethod = "rial"
    renewal_of_order_id: str | None = None
    promo_code: str | None = Field(default=None, max_length=40)


class PaymentOut(ORMModel):
    id: str
    order_id: str | None = None
    gateway: str
    kind: str
    amount: int
    currency: str
    status: str
    payment_url: str | None
    payload: dict[str, Any] = {}
    created_at: datetime


class OrderOut(ORMModel):
    id: str
    status: str
    payment_method: str
    currency: str
    amount_irr: int
    amount_usdt: Decimal
    discount_irr: int = 0
    promo_code: str | None = None
    auto_renew: bool = False
    plan_id: str
    created_at: datetime
    paid_at: datetime | None
    delivered_at: datetime | None
    expires_at: datetime | None
    renewal_of_order_id: str | None
    product_name: str = ""
    product_slug: str = ""
    plan_name: str = ""
    duration_days: int = 0
    payments: list[PaymentOut] = []


class OrderCreatedOut(BaseModel):
    order: OrderOut
    payment: PaymentOut | None = None


class CredentialsOut(BaseModel):
    email: str
    password: str
    notes: str | None = None
    warranty_until: datetime | None = None


class OtpOut(BaseModel):
    code: str
    source: Literal["totp", "email"]
    seconds_remaining: int
    expires_at: datetime | None = None


# ── Wallet / Referral ─────────────────────────────────────────────────
class WalletTransactionOut(ORMModel):
    id: str
    amount: int
    kind: str
    reference: str | None
    description: str
    created_at: datetime


class WalletOut(BaseModel):
    balance: int
    transactions: list[WalletTransactionOut]


class TopupIn(BaseModel):
    amount_irr: int = Field(ge=10_000, le=100_000_000)
    gateway: Literal["rial", "crypto"] = "rial"


class ReferralOut(BaseModel):
    code: str
    link: str
    invited_count: int
    total_reward_irr: int
    rewards: list[dict[str, Any]]


# ── Support ───────────────────────────────────────────────────────────
class SupportChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    ticket_id: str | None = None


class SupportChatOut(BaseModel):
    ticket_id: str
    reply: str
    tool_calls: list[str] = []


class SupportMessageOut(ORMModel):
    id: str
    role: str
    content: str
    created_at: datetime


class SupportTicketOut(ORMModel):
    id: str
    subject: str
    status: str
    created_at: datetime
    updated_at: datetime


# ── Admin ─────────────────────────────────────────────────────────────
class ProductIn(BaseModel):
    slug: str = Field(min_length=2, max_length=80)
    name: str
    brand: str = ""
    tagline: str = ""
    description: str = ""
    features: list[str] = []
    accent: str = "#7DD3FC"
    sort_order: int = 0
    is_active: bool = True


class PlanIn(BaseModel):
    product_id: str
    name: str
    duration_days: int = 30
    price_irr: int = 0
    price_usdt: Decimal = Decimal("0")
    compare_at_price_irr: int | None = None
    is_active: bool = True
    sort_order: int = 0


class InventoryBulkIn(BaseModel):
    plan_id: str
    items: list[dict[str, Any]] = Field(min_length=1, max_length=500)


class InventoryItemOut(ORMModel):
    id: str
    plan_id: str
    status: str
    reserved_until: datetime | None
    order_id: str | None
    warranty_until: datetime | None
    created_at: datetime
    sold_at: datetime | None


class AdminStatsOut(BaseModel):
    revenue_irr: int
    revenue_today_irr: int
    orders_total: int
    orders_today: int
    orders_paid: int
    users_total: int
    stock_available: int
    pending_replacements: int
    revenue_by_day: list[dict[str, Any]]


class ReplacementOut(ORMModel):
    id: str
    order_id: str
    user_id: str
    reason: str
    status: str
    created_at: datetime
    resolved_at: datetime | None


# ── Blog ──────────────────────────────────────────────────────────────
class PostCategoryOut(ORMModel):
    id: str
    slug: str
    name: str
    description: str = ""
    post_count: int = 0


class PostOut(ORMModel):
    id: str
    slug: str
    title: str
    excerpt: str
    cover_url: str | None = None
    tags: list[str] = []
    author_name: str
    status: str
    published_at: datetime | None = None
    reading_minutes: int
    views: int
    seo_title: str | None = None
    seo_description: str | None = None
    category: PostCategoryOut | None = None


class PostDetailOut(PostOut):
    content_md: str


class PostListOut(BaseModel):
    items: list[PostOut]
    total: int


class PostIn(BaseModel):
    slug: str | None = None
    title: str = Field(min_length=3, max_length=220)
    excerpt: str = Field(default="", max_length=400)
    content_md: str = ""
    cover_url: str | None = None
    category_id: str | None = None
    tags: list[str] = []
    author_name: str = "تیم هوش کارت"
    status: Literal["draft", "published"] = "draft"
    published_at: datetime | None = None
    seo_title: str | None = None
    seo_description: str | None = None


class CategoryIn(BaseModel):
    slug: str = Field(min_length=2, max_length=80)
    name: str = Field(min_length=2, max_length=120)
    description: str = ""
    sort_order: int = 0


# ── Compare & SEO landing ─────────────────────────────────────────────
class ProductBriefOut(BaseModel):
    slug: str
    name: str
    brand: str
    accent: str
    min_price_irr: int
    stock: int


class CompareSummaryOut(BaseModel):
    slug: str
    title: str
    description: str
    a: ProductBriefOut
    b: ProductBriefOut


class CompareRowOut(BaseModel):
    label: str
    a: str
    b: str


class FaqOut(BaseModel):
    question: str
    answer: str


class CompareDetailOut(BaseModel):
    slug: str
    title: str
    description: str
    a: ProductOut
    b: ProductOut
    rows: list[CompareRowOut]
    verdict: str
    faqs: list[FaqOut]


class LandingOut(BaseModel):
    product: ProductOut
    faqs: list[FaqOut]
    comparisons: list[CompareSummaryOut]
    posts: list[PostOut]


# ── Reviews ───────────────────────────────────────────────────────────
class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    title: str = Field(default="", max_length=120)
    body: str = Field(default="", max_length=2000)


class ReviewOut(BaseModel):
    id: str
    product_id: str
    product_name: str = ""
    product_slug: str = ""
    user_name: str
    rating: int
    title: str
    body: str
    is_verified: bool
    status: str
    created_at: datetime


class ReviewSummaryOut(BaseModel):
    average: float = 0
    count: int = 0
    distribution: dict[str, int] = {}


class ProductReviewsOut(BaseModel):
    summary: ReviewSummaryOut
    items: list[ReviewOut]
    can_review: bool = False
    my_review: ReviewOut | None = None


# ── Exchange rate ─────────────────────────────────────────────────────
class RateOut(BaseModel):
    usd_toman: int
    source: str
    updated_at: datetime
    stale: bool = False


# ── Admin panel extras ────────────────────────────────────────────────
class AdminTicketOut(BaseModel):
    id: str
    subject: str
    status: str
    user_id: str
    user_email: str | None = None
    user_name: str | None = None
    message_count: int = 0
    last_message: str = ""
    created_at: datetime
    updated_at: datetime


class AdminTicketDetailOut(BaseModel):
    ticket: AdminTicketOut
    messages: list[SupportMessageOut]


class TicketReplyIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


class NotificationOut(ORMModel):
    id: str
    kind: str
    status: str
    user_id: str | None = None
    telegram_id: int | None = None
    email: str | None = None
    payload: dict = {}
    created_at: datetime
    sent_at: datetime | None = None


class AuditLogOut(ORMModel):
    id: str
    actor_id: str | None = None
    action: str
    entity: str = ""
    entity_id: str | None = None
    meta: dict = {}
    created_at: datetime


class RateStatusOut(BaseModel):
    usd_toman: int
    source: str
    stale: bool = False
    updated_at: datetime


class AdminCountsOut(BaseModel):
    products: int = 0
    plans: int = 0
    posts: int = 0
    reviews: int = 0
    users: int = 0
    orders: int = 0
    open_tickets: int = 0


class AdminStatusOut(BaseModel):
    environment: str
    email_enabled: bool
    telegram_enabled: bool
    mock_payments: bool
    rate: RateStatusOut
    counts: AdminCountsOut
