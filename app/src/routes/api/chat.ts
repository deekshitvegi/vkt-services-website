/* Site assistant API. POST { messages: [{role, content}] } -> { reply }.
 * The Gemini key is read server-side only; the client never sees it. GET
 * reports whether the assistant is configured so the widget can show a
 * friendly notice instead of failing silently. */
import { createFileRoute } from "@tanstack/react-router";
import {
  callGemini,
  geminiConfigured,
} from "../../lib/chat/gemini.server";

const MAX_MESSAGES = 24;
const MAX_CHARS = 2000;

type Incoming = { role?: string; content?: string };

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      GET: async () => Response.json({ configured: geminiConfigured() }),

      POST: async ({ request }) => {
        if (!geminiConfigured()) {
          return Response.json(
            { error: "The assistant is not available right now. Please contact VKT Services at +91 99891 06669 or vktechn@gmail.com." },
            { status: 503 },
          );
        }

        let body: { messages?: Incoming[] };
        try {
          body = (await request.json()) as { messages?: Incoming[] };
        } catch {
          return Response.json({ error: "Bad request" }, { status: 400 });
        }

        const raw = Array.isArray(body.messages) ? body.messages : [];
        const messages = raw
          .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
          .slice(-MAX_MESSAGES)
          .map((m) => ({
            role: m.role as "user" | "assistant",
            content: String(m.content).slice(0, MAX_CHARS),
          }));

        if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
          return Response.json({ error: "Send a message to start." }, { status: 400 });
        }

        try {
          const { getMergedProducts } = await import("../../lib/admin/store.server");
          const products = await getMergedProducts();
          const { reply } = await callGemini(messages, products);
          return Response.json({ reply });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "error";
          console.error("[chat]", msg);
          return Response.json(
            { error: "Sorry, I couldn't answer just now. Please try again, or reach VKT Services at vktechn@gmail.com." },
            { status: 502 },
          );
        }
      },
    },
  },
});
