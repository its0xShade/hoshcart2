import type {
  AdminNotification,
  AdminStats,
  AdminStatus,
  AdminTicket,
  AdminTicketDetail,
  AuditLogEntry,
  CategoryInput,
  CompareDetail,
  CompareSummary,
  Credentials,
  InventoryItem,
  Landing,
  Order,
  OrderCreated,
  Otp,
  Payment,
  PlanInput,
  Post,
  PostCategory,
  PostDetail,
  PostInput,
  PostList,
  Product,
  ProductInput,
  ProductReviews,
  Rate,
  Referral,
  Review,
  ReviewInput,
  Replacement,
  SupportMessage,
  SupportTicket,
  User,
  Wallet,
} from "./types";

export const API_INTERNAL = process.env.API_INTERNAL_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function serverFetch<T>(
  path: string,
  opts?: { token?: string | null; revalidate?: number | false },
): Promise<T | null> {
  try {
    const isAuth = Boolean(opts?.token);
    const useRevalidate = !isAuth && typeof opts?.revalidate === "number";
    const res = await fetch(`${API_INTERNAL}/api${path}`, {
      headers: opts?.token ? { Authorization: `Bearer ${opts.token}` } : {},
      signal: AbortSignal.timeout(5000),
      ...(useRevalidate ? { next: { revalidate: opts!.revalidate } } : { cache: "no-store" as const }),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let detail = "خطایی رخ داد";
    try {
      const data = await res.json();
      detail = typeof data.detail === "string" ? data.detail : detail;
    } catch {
      /* ignore */
    }
    throw new ApiError(detail, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  products: () => apiFetch<Product[]>("/products"),
  product: (slug: string) => apiFetch<Product>(`/products/${slug}`),
  createOrder: (plan_id: string, payment_method: string, renewal_of_order_id?: string, promo_code?: string) =>
    apiFetch<OrderCreated>("/orders", {
      method: "POST",
      body: JSON.stringify({ plan_id, payment_method, renewal_of_order_id, promo_code }),
    }),
  validatePromo: (code: string, plan_id: string) =>
    apiFetch<{
      valid: boolean;
      code: string;
      kind: string;
      value: number;
      discount_irr: number;
      final_price_irr: number;
    }>("/promos/validate", {
      method: "POST",
      body: JSON.stringify({ code, plan_id }),
    }),
  orders: () => apiFetch<Order[]>("/orders"),
  order: (id: string) => apiFetch<Order>(`/orders/${id}`),
  cancelOrder: (id: string) => apiFetch<Order>(`/orders/${id}/cancel`, { method: "POST" }),
  credentials: (id: string) => apiFetch<Credentials>(`/orders/${id}/credentials`),
  otp: (id: string) => apiFetch<Otp>(`/orders/${id}/otp`),
  renew: (id: string, payment_method: string) =>
    apiFetch<OrderCreated>(`/orders/${id}/renew`, { method: "POST", body: JSON.stringify({ payment_method }) }),
  wallet: () => apiFetch<Wallet>("/wallet"),
  topup: (amount_irr: number, gateway: string) =>
    apiFetch<Payment>("/wallet/topup", { method: "POST", body: JSON.stringify({ amount_irr, gateway }) }),
  referral: () => apiFetch<Referral>("/referral"),
  supportChat: (message: string, ticket_id?: string) =>
    apiFetch<{ ticket_id: string; reply: string; tool_calls: string[] }>("/support/chat", {
      method: "POST",
      body: JSON.stringify({ message, ticket_id }),
    }),
  tickets: () => apiFetch<SupportTicket[]>("/support/tickets"),
  ticketMessages: (id: string) => apiFetch<SupportMessage[]>(`/support/tickets/${id}`),
  adminStats: () => apiFetch<AdminStats>("/admin/stats"),
  adminOrders: () => apiFetch<Order[]>("/admin/orders"),
  adminInventory: (planId?: string) =>
    apiFetch<InventoryItem[]>(`/admin/inventory${planId ? `?plan_id=${planId}` : ""}`),
  adminAddInventory: (plan_id: string, items: Record<string, string>[]) =>
    apiFetch<{ added: number }>("/admin/inventory", { method: "POST", body: JSON.stringify({ plan_id, items }) }),
  adminReplacements: () => apiFetch<Replacement[]>("/admin/replacements"),
  adminApproveReplacement: (id: string) =>
    apiFetch<Replacement>(`/admin/replacements/${id}/approve`, { method: "POST" }),
  adminRejectReplacement: (id: string) =>
    apiFetch<Replacement>(`/admin/replacements/${id}/reject`, { method: "POST" }),
  adminUsers: () => apiFetch<User[]>("/admin/users"),
  adminSetUserStatus: (id: string, is_active: boolean) =>
    apiFetch<User>(`/admin/users/${id}/status`, { method: "PATCH", body: JSON.stringify({ is_active }) }),
  forgotPassword: (email: string) =>
    apiFetch<{ ok: boolean; message?: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, new_password: string) =>
    apiFetch<{ ok: boolean; message?: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, new_password }),
    }),
  sendVerification: () => apiFetch<{ ok: boolean; already_verified?: boolean }>("/auth/send-verification", { method: "POST" }),
  verifyEmail: (token: string) =>
    apiFetch<{ ok: boolean }>("/auth/verify-email", { method: "POST", body: JSON.stringify({ token }) }),
  unlinkTelegram: () => apiFetch<User>("/auth/unlink-telegram", { method: "DELETE" }),
  blogPosts: (params?: { category?: string; q?: string; limit?: number; offset?: number }) => {
    const search = new URLSearchParams();
    if (params?.category) search.set("category", params.category);
    if (params?.q) search.set("q", params.q);
    if (params?.limit) search.set("limit", String(params.limit));
    if (params?.offset) search.set("offset", String(params.offset));
    const qs = search.toString();
    return apiFetch<PostList>(`/blog/posts${qs ? `?${qs}` : ""}`);
  },
  blogPost: (slug: string) => apiFetch<PostDetail>(`/blog/posts/${slug}`),
  blogRelated: (slug: string) => apiFetch<Post[]>(`/blog/posts/${slug}/related`),
  blogCategories: () => apiFetch<PostCategory[]>("/blog/categories"),
  adminPosts: () => apiFetch<PostDetail[]>("/admin/posts"),
  adminCreatePost: (payload: PostInput) =>
    apiFetch<PostDetail>("/admin/posts", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdatePost: (id: string, payload: PostInput) =>
    apiFetch<PostDetail>(`/admin/posts/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminDeletePost: (id: string) => apiFetch<{ ok: boolean }>(`/admin/posts/${id}`, { method: "DELETE" }),
  adminCategories: () => apiFetch<PostCategory[]>("/admin/categories"),
  adminCreateCategory: (payload: CategoryInput) =>
    apiFetch<PostCategory>("/admin/categories", { method: "POST", body: JSON.stringify(payload) }),
  compares: () => apiFetch<CompareSummary[]>("/compare"),
  compare: (slug: string) => apiFetch<CompareDetail>(`/compare/${slug}`),
  productLanding: (slug: string) => apiFetch<Landing>(`/products/${slug}/landing`),
  rate: () => apiFetch<Rate>("/rates"),
  productReviews: (slug: string) => apiFetch<ProductReviews>(`/products/${slug}/reviews`),
  submitReview: (slug: string, payload: ReviewInput) =>
    apiFetch<Review>(`/products/${slug}/reviews`, { method: "POST", body: JSON.stringify(payload) }),
  deleteMyReview: (slug: string) => apiFetch<{ ok: boolean }>(`/products/${slug}/reviews/mine`, { method: "DELETE" }),
  adminReviews: (status?: string) => apiFetch<Review[]>(`/admin/reviews${status ? `?status=${status}` : ""}`),
  adminApproveReview: (id: string) => apiFetch<Review>(`/admin/reviews/${id}/approve`, { method: "POST" }),
  adminHideReview: (id: string) => apiFetch<Review>(`/admin/reviews/${id}/hide`, { method: "POST" }),
  adminDeleteReview: (id: string) => apiFetch<{ ok: boolean }>(`/admin/reviews/${id}`, { method: "DELETE" }),
  adminTickets: (status?: string) => apiFetch<AdminTicket[]>(`/admin/tickets${status ? `?status=${status}` : ""}`),
  adminTicket: (id: string) => apiFetch<AdminTicketDetail>(`/admin/tickets/${id}`),
  adminReplyTicket: (id: string, message: string) =>
    apiFetch<AdminTicketDetail>(`/admin/tickets/${id}/reply`, { method: "POST", body: JSON.stringify({ message }) }),
  adminCloseTicket: (id: string) => apiFetch<AdminTicket>(`/admin/tickets/${id}/close`, { method: "POST" }),
  adminNotifications: (status?: string) =>
    apiFetch<AdminNotification[]>(`/admin/notifications${status ? `?status=${status}` : ""}`),
  adminRetryNotification: (id: string) =>
    apiFetch<AdminNotification>(`/admin/notifications/${id}/retry`, { method: "POST" }),
  adminAuditLogs: () => apiFetch<AuditLogEntry[]>("/admin/audit-logs"),
  adminStatus: () => apiFetch<AdminStatus>("/admin/status"),
  adminCreateProduct: (payload: ProductInput) =>
    apiFetch<{ id: string; slug: string }>("/admin/products", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateProduct: (id: string, payload: ProductInput) =>
    apiFetch<{ id: string }>(`/admin/products/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminCreatePlan: (payload: PlanInput) =>
    apiFetch<{ id: string }>("/admin/plans", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdatePlan: (id: string, payload: PlanInput) =>
    apiFetch<{ id: string }>(`/admin/plans/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
};
