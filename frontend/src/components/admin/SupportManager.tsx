"use client";

import { CheckCircle2, Headset, RefreshCw, Send } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatDateTime } from "@/lib/format";
import type { AdminTicket, AdminTicketDetail } from "@/lib/types";

type Filter = "all" | "open" | "answered" | "closed";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "open", label: "باز" },
  { id: "answered", label: "پاسخ‌داده‌شده" },
  { id: "closed", label: "بسته" },
];

const statusLabel: Record<string, string> = { open: "باز", answered: "پاسخ‌داده‌شده", closed: "بسته" };
const statusTone: Record<string, string> = { open: "amber", answered: "mint", closed: "muted" };

export function SupportManager() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminTicketDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (current: Filter) => {
    setLoading(true);
    try {
      setTickets(await api.adminTickets(current === "all" ? undefined : current));
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "بارگذاری گفتگوها ناموفق بود", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  async function openTicket(id: string) {
    setSelectedId(id);
    setDetailLoading(true);
    setReply("");
    try {
      setDetail(await api.adminTicket(id));
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "بارگذاری گفتگو ناموفق بود", "error");
    } finally {
      setDetailLoading(false);
    }
  }

  async function sendReply() {
    if (!selectedId || reply.trim().length === 0) {
      toast("متن پاسخ را وارد کنید", "error");
      return;
    }
    setBusy("reply");
    try {
      const updated = await api.adminReplyTicket(selectedId, reply.trim());
      setDetail(updated);
      setReply("");
      toast("پاسخ ارسال شد", "success");
      await load(filter);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "ارسال پاسخ ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  async function closeTicket() {
    if (!selectedId) return;
    setBusy("close");
    try {
      await api.adminCloseTicket(selectedId);
      toast("گفتگو بسته شد", "success");
      await load(filter);
      setDetail(await api.adminTicket(selectedId));
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "بستن گفتگو ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Headset className="size-4 text-ice" aria-hidden />
            پشتیبانی و تیکت‌ها
          </h2>
          <p className="mt-1.5 text-[12px] text-ink-muted">{faDigits(tickets.length)} گفتگو در این فیلتر</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="glass flex gap-1 rounded-[16px] p-1">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-[12px] transition-colors ${
                  filter === item.id ? "bg-ice/10 text-ice" : "text-ink-muted hover:bg-surface-soft hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={() => load(filter)} loading={loading}>
            <RefreshCw className="size-3.5" aria-hidden />
            به‌روزرسانی
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-2.5">
          {loading ? (
            <div className="glass rounded-[22px] p-8 text-center text-[13px] text-ink-muted">در حال بارگذاری…</div>
          ) : tickets.length === 0 ? (
            <div className="glass rounded-[22px] p-8 text-center text-[13px] text-ink-muted">گفتگویی در این فیلتر نیست.</div>
          ) : (
            tickets.map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                onClick={() => openTicket(ticket.id)}
                className={`glass glass-hover block w-full cursor-pointer rounded-[20px] p-4 text-right transition-colors ${
                  selectedId === ticket.id ? "border-ice/40" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">{ticket.subject}</p>
                    <p className="mt-0.5 truncate text-[11.5px] text-ink-muted">
                      {ticket.user_name || "کاربر"} · {ticket.user_email ?? "—"}
                    </p>
                  </div>
                  <StatusPill tone={statusTone[ticket.status] ?? "muted"}>
                    {statusLabel[ticket.status] ?? ticket.status}
                  </StatusPill>
                </div>
                <p className="mt-2 line-clamp-1 text-[11.5px] text-ink-faint">{ticket.last_message}</p>
                <p className="mt-1.5 text-[10.5px] text-ink-faint">
                  {faDigits(ticket.message_count)} پیام · {formatDateTime(ticket.updated_at)}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="glass-strong min-h-80 rounded-[24px] p-5">
          {!selectedId ? (
            <p className="py-16 text-center text-[13px] text-ink-muted">یک گفتگو را از لیست انتخاب کنید.</p>
          ) : detailLoading ? (
            <p className="py-16 text-center text-[13px] text-ink-muted">در حال بارگذاری گفتگو…</p>
          ) : detail ? (
            <div className="flex h-full flex-col">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                <div>
                  <h3 className="text-[14px] font-semibold text-ink">{detail.ticket.subject}</h3>
                  <p className="mt-1 text-[11.5px] text-ink-muted">
                    {detail.ticket.user_name || "کاربر"} · {detail.ticket.user_email ?? "—"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill tone={statusTone[detail.ticket.status] ?? "muted"}>
                    {statusLabel[detail.ticket.status] ?? detail.ticket.status}
                  </StatusPill>
                  {detail.ticket.status !== "closed" ? (
                    <Button size="sm" variant="secondary" onClick={closeTicket} loading={busy === "close"}>
                      <CheckCircle2 className="size-3.5" aria-hidden />
                      بستن گفتگو
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 max-h-[360px] flex-1 space-y-3 overflow-y-auto pe-1">
                {detail.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`max-w-[85%] rounded-2xl border px-3.5 py-2.5 text-[12.5px] leading-7 ${
                      message.role === "user"
                        ? "ms-auto border-line bg-surface-soft text-ink"
                        : message.role === "admin"
                          ? "border-mint/25 bg-mint/10 text-ink"
                          : "border-ice/25 bg-ice/10 text-ink"
                    }`}
                  >
                    <p className="mb-1 text-[10.5px] text-ink-faint">
                      {message.role === "user" ? "کاربر" : message.role === "admin" ? "پشتیبانی (ادمین)" : "هوشیار"} ·{" "}
                      {formatDateTime(message.created_at)}
                    </p>
                    <p className="whitespace-pre-line">{message.content}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-line pt-4">
                <label htmlFor="admin-reply" className="mb-1.5 block text-[12px] text-ink-muted">
                  پاسخ شما
                </label>
                <textarea
                  id="admin-reply"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  rows={3}
                  placeholder="پاسخ خود را بنویسید…"
                  className="w-full rounded-[14px] border border-line bg-surface-soft p-3 text-[13px] leading-7 text-ink placeholder:text-ink-faint focus:border-ice/50 focus:outline-none"
                />
                <Button onClick={sendReply} loading={busy === "reply"} size="sm" className="mt-3">
                  <Send className="size-3.5" aria-hidden />
                  ارسال پاسخ
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
