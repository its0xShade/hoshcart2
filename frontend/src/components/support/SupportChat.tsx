"use client";

import { Bot, History, Send, User as UserIcon, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { api, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { SupportTicket } from "@/lib/types";

type Message = { role: "user" | "assistant"; content: string };

const suggestions = [
  "کد ورود می‌خوام",
  "وضعیت سفارشم چیه؟",
  "اکانتم خراب شده، تعویض می‌خوام",
  "DNS را چطور تنظیم کنم؟",
];

const greeting: Message = {
  role: "assistant",
  content:
    "سلام! من هوشیار هستم، دستیار پشتیبانی ۲۴ ساعته هوش کارت. می‌تونم وضعیت سفارش‌ها را بگویم، کد ورود بدهم، درخواست تعویض ثبت کنم یا به سوالات رایج جواب بدهم. چطور کمکتان کنم؟",
};

export function SupportChat() {
  const [messages, setMessages] = useState<Message[]>([greeting]);
  const [input, setInput] = useState("");
  const [ticketId, setTicketId] = useState<string | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  useEffect(() => {
    api
      .tickets()
      .then((data) => setTickets(data))
      .catch(() => {
        /* history is optional */
      });
  }, []);

  async function openTicket(id: string) {
    setLoadingHistory(true);
    try {
      const history = await api.ticketMessages(id);
      const mapped: Message[] = history.map((item) => ({
        role: item.role === "user" ? "user" : "assistant",
        content: item.content,
      }));
      setMessages(mapped.length > 0 ? mapped : [greeting]);
      setTicketId(id);
      setHistoryOpen(false);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: error instanceof ApiError ? error.message : "بارگذاری گفتگو ناموفق بود.",
        },
      ]);
    } finally {
      setLoadingHistory(false);
    }
  }

  function startNew() {
    setMessages([greeting]);
    setTicketId(undefined);
    setHistoryOpen(false);
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || sending) return;
    setMessages((prev) => [...prev, { role: "user", content }]);
    setInput("");
    setSending(true);
    try {
      const result = await api.supportChat(content, ticketId);
      setTicketId(result.ticket_id);
      setMessages((prev) => [...prev, { role: "assistant", content: result.reply }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: error instanceof ApiError ? error.message : "ارتباط با پشتیبانی برقرار نشد. دوباره تلاش کنید.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="glass flex h-[min(72vh,660px)] flex-col overflow-hidden rounded-[28px]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--separator)] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(145deg,#3aa0ff,#5856d6)] text-white">
            <Bot className="size-5" aria-hidden />
            <span className="absolute -bottom-0.5 -end-0.5 size-3 rounded-full border-2 border-[var(--card-bg)] bg-mint" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">هوشیار، پشتیبانی هوشمند</p>
            <p className="mt-0.5 text-xs text-ink-faint">آنلاین، پاسخ فوری ۲۴ ساعته</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {tickets.length > 0 ? (
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              aria-expanded={historyOpen}
              className="press inline-flex h-11 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
            >
              {historyOpen ? <X className="size-4" aria-hidden /> : <History className="size-4" aria-hidden />}
              گفتگوهای قبلی
            </button>
          ) : null}
        </div>
      </div>

      {historyOpen ? (
        <div className="fade-in max-h-56 overflow-y-auto border-b border-[var(--separator)] bg-[var(--surface-2)] p-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-ink-muted">گفتگوهای قبلی شما</p>
            <button type="button" onClick={startNew} className="text-xs font-semibold text-ice">
              گفتگوی جدید
            </button>
          </div>
          <div className="space-y-1.5">
            {tickets.map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                onClick={() => openTicket(ticket.id)}
                disabled={loadingHistory}
                className="flex w-full items-center justify-between gap-3 rounded-[14px] bg-[var(--card-bg)] px-3.5 py-2.5 text-right text-sm transition-colors hover:bg-[var(--fill)] disabled:opacity-60"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-ink">{ticket.subject}</span>
                  <span className="mt-0.5 block text-xs text-ink-faint">{formatDateTime(ticket.updated_at)}</span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    ticket.status === "open" ? "bg-mint/12 text-mint" : "bg-[var(--surface-2)] text-ink-muted"
                  }`}
                >
                  {ticket.status === "open" ? "باز" : "بسته"}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
        {messages.map((message, index) => {
          const isUser = message.role === "user";
          return (
            <div key={index} className={`flex items-end gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full ${
                  isUser
                    ? "bg-[var(--surface-2)] text-ink-muted"
                    : "bg-[linear-gradient(145deg,#3aa0ff,#5856d6)] text-white"
                }`}
                aria-hidden
              >
                {isUser ? <UserIcon className="size-4" /> : <Bot className="size-4" />}
              </span>
              <div
                className={`max-w-[82%] whitespace-pre-line rounded-[20px] px-4 py-3 text-sm leading-7 ${
                  isUser
                    ? "rounded-br-[6px] bg-[var(--accent)] text-white shadow-[0_8px_20px_-10px_color-mix(in_srgb,var(--accent)_70%,transparent)]"
                    : "surface rounded-bl-[6px] text-ink"
                }`}
              >
                {message.content}
              </div>
            </div>
          );
        })}

        {sending ? (
          <div className="flex items-end gap-2.5">
            <span
              className="grid size-8 shrink-0 place-items-center rounded-full bg-[linear-gradient(145deg,#3aa0ff,#5856d6)] text-white"
              aria-hidden
            >
              <Bot className="size-4" />
            </span>
            <div className="surface flex items-center gap-1.5 rounded-[20px] rounded-bl-[6px] px-4 py-3.5" role="status" aria-label="در حال نوشتن">
              <span className="size-1.5 animate-bounce rounded-full bg-ink-faint [animation-delay:-0.3s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-ink-faint [animation-delay:-0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-ink-faint" />
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {messages.length <= 1 ? (
        <div className="flex flex-wrap gap-2 border-t border-[var(--separator)] px-4 py-3 sm:px-5">
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => send(item)}
              className="press inline-flex h-10 items-center rounded-full bg-[var(--surface-2)] px-3.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-[var(--fill)] hover:text-ink"
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        className="flex items-center gap-2 border-t border-[var(--separator)] p-3 sm:p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="پیام خود را بنویسید…"
          aria-label="پیام پشتیبانی"
          className="field h-12 flex-1 rounded-full"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="ارسال پیام"
          className="press grid size-12 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-white shadow-[0_10px_24px_-10px_color-mix(in_srgb,var(--accent)_75%,transparent)] disabled:opacity-40"
        >
          <Send className="size-4 -scale-x-100" aria-hidden />
        </button>
      </form>
    </div>
  );
}
