/* Contact form. Until a server mail route exists (admin / D1 phase), submit
 * composes a pre-filled email to VKT and opens the visitor's mail client — so
 * the form works with no backend and never silently drops a message. */
import { useState } from "react";

const INPUT =
  "w-full rounded-xl px-4 py-3 text-[14.5px] outline-none transition-colors " +
  "focus:ring-2 focus:ring-[var(--vkt-red-hot)]";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const message = String(data.get("message") || "").trim();

    if (!name || !email || !message) {
      setError("Please fill in your name, email and message.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);

    const body = `Name: ${name}\nEmail: ${email}${phone ? `\nPhone: ${phone}` : ""}\n\n${message}`;
    const href = `mailto:vktechn@gmail.com?subject=${encodeURIComponent(
      `Website enquiry from ${name}`,
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
    setSent(true);
  }

  if (sent) {
    return (
      <div className="glass glass-glow flex h-full flex-col items-center justify-center p-10 text-center">
        <div
          className="glass flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ color: "var(--vkt-eyebrow)" }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h3 className="mt-5 text-xl font-semibold">Thank you</h3>
        <p className="mt-2 max-w-xs text-[14px]" style={{ color: "var(--vkt-text-muted)" }}>
          Your email app should have opened with your message ready to send. If it did not, email us
          directly at vktechn@gmail.com.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="glass mt-6 rounded-full px-5 py-2.5 text-[13.5px] font-semibold"
          style={{ borderRadius: 999 }}
        >
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="glass glass-glow p-7 sm:p-8" noValidate>
      <h3 className="text-xl font-semibold">Send us a message</h3>
      <div className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="name"
            className="mb-1.5 block text-[13px] font-medium"
            style={{ color: "var(--vkt-text-muted)" }}
          >
            Full name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            className={INPUT}
            style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-text)" }}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-[13px] font-medium"
              style={{ color: "var(--vkt-text-muted)" }}
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className={INPUT}
              style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-text)" }}
            />
          </div>
          <div>
            <label
              htmlFor="phone"
              className="mb-1.5 block text-[13px] font-medium"
              style={{ color: "var(--vkt-text-muted)" }}
            >
              Phone <span style={{ color: "var(--vkt-text-faint)" }}>(optional)</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              className={INPUT}
              style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-text)" }}
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="message"
            className="mb-1.5 block text-[13px] font-medium"
            style={{ color: "var(--vkt-text-muted)" }}
          >
            Message
          </label>
          <textarea
            id="message"
            name="message"
            rows={5}
            className={INPUT}
            style={{
              background: "var(--vkt-red-soft)",
              color: "var(--vkt-text)",
              resize: "vertical",
            }}
          />
        </div>
      </div>

      {error ? (
        <p className="mt-4 text-[13px] font-medium" style={{ color: "var(--vkt-eyebrow)" }}>
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[0.98]"
        style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
      >
        Send message
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </form>
  );
}
