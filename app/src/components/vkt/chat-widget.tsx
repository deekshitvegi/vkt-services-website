/* Floating VKT Services assistant — liquid-glass chat widget on every public
 * page (hidden on /admin). Talks to the server /api/chat route (Gemini key
 * stays server-side). SSR-safe: browser APIs only in effects/handlers; the
 * panel is client-state only. Sits above the mobile tab bar. */
import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useGlassBarLens } from "./liquid-lens";

type Msg = { role: "user" | "assistant"; content: string };

const GREETING: Msg = {
  role: "assistant",
  content:
    "Hi, I'm the VKT Services assistant. Ask me about our two-way radios, body-worn cameras, PoC solutions or services — or how to reach the team.",
};

const SUGGESTIONS = [
  "What DMR radios do you offer?",
  "Do you install and maintain systems?",
  "How do I get a quote?",
];

function Bubble({ msg }: { msg: Msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap ${isUser ? "text-white no-halo" : "glass glass-chip"}`}
        style={
          isUser
            ? { background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }
            : { color: "var(--vkt-text)" }
        }
      >
        {msg.content}
      </div>
    </div>
  );
}

export function ChatWidget() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  // Liquid-glass refraction on the chat panel (re-measures when it opens).
  const { ref: chatPanelRef, filter: chatPanelLens } = useGlassBarLens({
    strength: 18,
    rimFraction: 0.12,
  });
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open, busy]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(1) }), // drop the local greeting
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            data.reply ||
            data.error ||
            "Sorry, something went wrong. Please reach us at vktechn@gmail.com.",
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: "Network error. Please try again, or email vktechn@gmail.com.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  // Admin is a back-office page — no customer assistant there.
  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      {/* launcher */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close assistant" : "Open assistant"}
        aria-expanded={open}
        className="glass-ios fixed right-4 bottom-[104px] z-[60] flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95 md:right-6 md:bottom-6"
        style={{ color: "var(--vkt-eyebrow)" }}
      >
        {open ? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-[26px] w-[26px]"
          >
            <path d="M20 11.5a7.5 8 0 0 1-10.9 7.1L4 20l1.5-4.2A8 7.5 0 1 1 20 11.5z" />
            <path d="M9 10.5h6M9 13.5h4" />
          </svg>
        )}
      </button>

      {/* panel */}
      {open ? (
        <div
          ref={chatPanelRef}
          role="dialog"
          aria-label="VKT Services assistant"
          className="glass-ios vkt-pop fixed right-3 left-3 bottom-[172px] top-24 z-[60] flex flex-col overflow-hidden md:left-auto md:top-auto md:right-6 md:bottom-24 md:h-[560px] md:w-[380px]"
          style={{ borderRadius: 26 }}
        >
          {chatPanelLens}
          {/* header */}
          <div
            className="flex items-center gap-3 border-b px-4 py-3"
            style={{ borderColor: "var(--glass-border)" }}
          >
            <span
              className="relative flex h-9 w-9 items-center justify-center rounded-full"
              style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px]"
              >
                <path d="M20 11.5a7.5 8 0 0 1-10.9 7.1L4 20l1.5-4.2A8 7.5 0 1 1 20 11.5z" />
              </svg>
            </span>
            <div className="flex-1">
              <p className="text-[14px] font-semibold leading-tight">VKT Assistant</p>
              <p
                className="flex items-center gap-1.5 text-[11px]"
                style={{ color: "var(--vkt-text-faint)" }}
              >
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ background: "#22c55e", boxShadow: "0 0 6px #22c55e" }}
                />
                Online
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="rounded-full p-1.5"
              style={{ color: "var(--vkt-text-muted)" }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="h-5 w-5"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* messages */}
          <div
            ref={scrollRef}
            data-lenis-prevent
            className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4"
          >
            {messages.map((m, i) => (
              <Bubble key={i} msg={m} />
            ))}

            {busy ? (
              <div className="flex justify-start">
                <div className="glass flex items-center gap-1.5 rounded-2xl px-4 py-3">
                  <span className="chat-dot" />
                  <span className="chat-dot" style={{ animationDelay: "0.15s" }} />
                  <span className="chat-dot" style={{ animationDelay: "0.3s" }} />
                </div>
              </div>
            ) : null}

            {/* starter suggestions, only before the first user turn */}
            {messages.length === 1 && !busy ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="glass-chip rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors duration-150"
                    // Red tint layered as an IMAGE so it sits on top of
                    // .glass-chip's legibility background-color instead of
                    // replacing it — the chip keeps both its pill and its blur.
                    style={{
                      color: "var(--vkt-eyebrow)",
                      backgroundImage: "linear-gradient(var(--vkt-red-soft), var(--vkt-red-soft))",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex items-center gap-2 border-t px-3 py-3"
            style={{ borderColor: "var(--glass-border)" }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about our products…"
              aria-label="Message"
              className="glass-chip flex-1 rounded-full px-4 py-2.5 text-[13.5px] outline-none focus:ring-2 focus:ring-[var(--vkt-red-hot)]"
              style={{
                color: "var(--vkt-text)",
                backgroundImage: "linear-gradient(var(--vkt-red-soft), var(--vkt-red-soft))",
              }}
            />
            <button
              type="submit"
              disabled={busy || input.trim().length === 0}
              aria-label="Send"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-transform duration-150 active:scale-90 disabled:opacity-40"
              style={{ background: "var(--vkt-red)" }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px]"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
