"use client";

import { Bot, Send, Sparkles, User as UserIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { api, ApiError } from "@/lib/api";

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
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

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
        { role: "assistant", content: error instanceof ApiError ? error.message : "ارتباط با پشتیبانی برقرار نشد. دوباره تلاش کنید." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="glass-strong flex h-[min(72vh,640px)] flex-col overflow-hidden rounded-[26px]">
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        <span className="relative grid size-10 place-items-center rounded-2xl border border-ice/25 bg-ice/10 text-ice">
          <Bot className="size-5" aria-hidden />
          <span className="absolute -bottom-0.5 -left-0.5 size-3 rounded-full border-2 border-canvas bg-mint" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">هوشیار — پشتیبانی هوشمند</p>
          <p className="text-[11px] text-ink-faint">آنلاین · پاسخ فوری ۲۴ ساعته</p>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
        {messages.map((message, index) => (
          <div key={index} className={`flex items-end gap-2.5 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-xl border ${
                message.role === "user" ? "border-line bg-surface-soft text-ink-muted" : "border-ice/25 bg-ice/10 text-ice"
              }`}
              aria-hidden
            >
              {message.role === "user" ? <UserIcon className="size-4" /> : <Bot className="size-4" />}
            </span>
            <div
              className={`max-w-[82%] whitespace-pre-line rounded-2xl px-4 py-3 text-[13px] leading-7 ${
                message.role === "user"
                  ? "rounded-bl-md border border-ice/25 bg-ice/[0.12] text-ink"
                  : "rounded-br-md border border-line bg-surface-soft text-ink"
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}

        {sending ? (
          <div className="flex items-end gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-ice/25 bg-ice/10 text-ice" aria-hidden>
              <Bot className="size-4" />
            </span>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-br-md border border-line bg-surface-soft px-4 py-3.5" aria-label="در حال نوشتن">
              <span className="size-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.3s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-ink-muted" />
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {messages.length <= 1 ? (
        <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3 sm:px-5">
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => send(item)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface-soft px-3 py-1.5 text-[12px] text-ink-muted transition-colors hover:border-ice/40 hover:text-ink"
            >
              <Sparkles className="size-3 text-ice" aria-hidden />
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
        className="flex items-center gap-2 border-t border-line p-3 sm:p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="پیام خود را بنویسید…"
          aria-label="پیام پشتیبانی"
          className="h-12 flex-1 rounded-[14px] border border-line bg-surface-soft px-4 text-sm text-ink placeholder:text-ink-faint focus:border-ice/50 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="ارسال پیام"
          className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-[14px] bg-gradient-to-b from-ice to-ice-strong text-on-ice transition-all hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="size-4 -scale-x-100" aria-hidden />
        </button>
      </form>
    </div>
  );
}
