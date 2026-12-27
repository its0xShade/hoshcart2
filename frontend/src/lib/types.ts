export type User = {
  id: string;
  email: string | null;
  phone?: string | null;
  telegram_id: number | null;
  telegram_username: string | null;
  first_name: string | null;
  wallet_balance: number;
  referral_code: string;
  is_admin: boolean;
  is_active?: boolean;
  email_verified?: boolean;
  created_at: string;
  orders_count?: number;
  total_spent_irr?: number;
};

export type Plan = {
  id: string;
  name: string;
  duration_days: number;
  price_irr: number;
  price_usdt: string;
  compare_at_price_irr: number | null;
  is_active: boolean;
  stock: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  tagline: string;
  description: string;
  features: string[];
  accent: string;
  sort_order: number;
  is_active: boolean;
  plans: Plan[];
  stock: number;
  min_price_irr: number;
  rating_average: number;
  rating_count: number;
};

export type Payment = {
  id: string;
  gateway: string;
  kind: string;
  amount: number;
  currency: string;
  status: string;
  payment_url: string | null;
  created_at: string;
};

export type Order = {
  id: string;
  status: string;
  payment_method: string;
  currency: string;
  amount_irr: number;
  amount_usdt: string;
  plan_id: string;
  created_at: string;
  paid_at: string | null;
  delivered_at: string | null;
  expires_at: string | null;
  renewal_of_order_id: string | null;
  product_name: string;
  product_slug: string;
  plan_name: string;
  duration_days: number;
  payments: Payment[];
};

export type OrderCreated = { order: Order; payment: Payment | null };

export type Credentials = {
  email: string;
  password: string;
  notes: string | null;
  warranty_until: string | null;
};

export type Otp = {
  code: string;
  source: "totp" | "email";
  seconds_remaining: number;
  expires_at: string | null;
};

export type WalletTransaction = {
  id: string;
  amount: number;
  kind: string;
  reference: string | null;
  description: string;
  created_at: string;
};

export type Wallet = { balance: number; transactions: WalletTransaction[] };

export type Referral = {
  code: string;
  link: string;
  invited_count: number;
  total_reward_irr: number;
  rewards: { id: string; amount_irr: number; status: string; created_at: string }[];
};

export type SupportMessage = {
  id: string;
  role: string;
  content: string;
  created_at: string;
};

export type SupportTicket = {
  id: string;
  subject: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type AdminStats = {
  revenue_irr: number;
  revenue_today_irr: number;
  orders_total: number;
  orders_today: number;
  orders_paid: number;
  users_total: number;
  stock_available: number;
  pending_replacements: number;
  revenue_by_day: { date: string; revenue_irr: number; orders: number }[];
};

export type InventoryItem = {
  id: string;
  plan_id: string;
  status: string;
  reserved_until: string | null;
  order_id: string | null;
  warranty_until: string | null;
  created_at: string;
  sold_at: string | null;
};

export type Replacement = {
  id: string;
  order_id: string;
  user_id: string;
  reason: string;
  status: string;
  created_at: string;
  resolved_at: string | null;
};

export type PostCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  post_count?: number;
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_url: string | null;
  tags: string[];
  author_name: string;
  status: string;
  published_at: string | null;
  updated_at?: string | null;
  reading_minutes: number;
  views: number;
  seo_title: string | null;
  seo_description: string | null;
  category: PostCategory | null;
};

export type PostDetail = Post & { content_md: string };

export type PostList = { items: Post[]; total: number };

export type PostInput = {
  slug?: string | null;
  title: string;
  excerpt: string;
  content_md: string;
  cover_url?: string | null;
  category_id?: string | null;
  tags: string[];
  author_name: string;
  status: "draft" | "published";
  seo_title?: string | null;
  seo_description?: string | null;
};

export type CategoryInput = {
  slug: string;
  name: string;
  description: string;
  sort_order?: number;
};

export type ProductBrief = {
  slug: string;
  name: string;
  brand: string;
  accent: string;
  min_price_irr: number;
  stock: number;
};

export type CompareSummary = {
  slug: string;
  title: string;
  description: string;
  a: ProductBrief;
  b: ProductBrief;
};

export type CompareRow = { label: string; a: string; b: string };

export type Faq = { question: string; answer: string };

export type CompareDetail = {
  slug: string;
  title: string;
  description: string;
  a: Product;
  b: Product;
  rows: CompareRow[];
  verdict: string;
  faqs: Faq[];
};

export type Landing = {
  product: Product;
  faqs: Faq[];
  comparisons: CompareSummary[];
  posts: Post[];
};

export type Review = {
  id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  user_name: string;
  rating: number;
  title: string;
  body: string;
  is_verified: boolean;
  status: string;
  created_at: string;
};

export type ReviewSummary = {
  average: number;
  count: number;
  distribution: Record<string, number>;
};

export type ProductReviews = {
  summary: ReviewSummary;
  items: Review[];
  can_review: boolean;
  my_review: Review | null;
};

export type ReviewInput = {
  rating: number;
  title: string;
  body: string;
};

export type Rate = {
  usd_toman: number;
  source: string;
  updated_at: string;
  stale: boolean;
};

export type AdminTicket = {
  id: string;
  subject: string;
  status: string;
  user_id: string;
  user_email: string | null;
  user_name: string | null;
  message_count: number;
  last_message: string;
  created_at: string;
  updated_at: string;
};

export type AdminTicketDetail = {
  ticket: AdminTicket;
  messages: SupportMessage[];
};

export type AdminNotification = {
  id: string;
  kind: string;
  status: string;
  user_id: string | null;
  telegram_id: number | null;
  email: string | null;
  payload: Record<string, unknown>;
  created_at: string;
  sent_at: string | null;
};

export type AuditLogEntry = {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  meta: Record<string, unknown>;
  created_at: string;
};

export type AdminStatus = {
  environment: string;
  email_enabled: boolean;
  telegram_enabled: boolean;
  mock_payments: boolean;
  rate: { usd_toman: number; source: string; stale: boolean; updated_at: string };
  counts: {
    products: number;
    plans: number;
    posts: number;
    reviews: number;
    users: number;
    orders: number;
    open_tickets: number;
  };
};

export type ProductInput = {
  slug: string;
  name: string;
  brand: string;
  tagline: string;
  description: string;
  features: string[];
  accent: string;
  sort_order: number;
  is_active: boolean;
};

export type PlanInput = {
  product_id: string;
  name: string;
  duration_days: number;
  price_irr: number;
  price_usdt: string;
  compare_at_price_irr: number | null;
  is_active: boolean;
  sort_order: number;
};
