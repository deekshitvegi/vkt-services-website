/* Server-only Gemini proxy for the site assistant.
 *
 * The API key lives in the GEMINI_API_KEY environment variable and is read
 * ONLY here (server side) — it never reaches the browser. Calls the Gemini
 * REST API with fetch (no SDK dependency, Cloudflare-Worker compatible). The
 * live merged product catalog + company facts are injected as the system
 * instruction so answers stay grounded in what VKT actually sells. */
import process from "node:process";
import type { Product } from "../../data/products";

const DEFAULT_MODEL = "gemini-2.5-flash";

export function geminiConfigured(): boolean {
  const k = process.env.GEMINI_API_KEY;
  return Boolean(k && k.length >= 20 && k !== "PLACEHOLDER_API_KEY");
}

const COMPANY_FACTS = `COMPANY
VKT Services — a Secunderabad-based communications and security company, operating since 2008.
Founder & CEO: Venkata Krishnam Naidu Vegi.
Authorized partner for Hytera; also supplies Motorola Solutions and Kenwood, with full warranty support.
Track record: 18+ years, 500+ satisfied clients, 1000+ projects completed, 50+ certified professionals.

WHAT VKT PROVIDES
- Two-way radios: DMR handsets, mobiles, repeaters, Tier-III trunking; TETRA terminals and infrastructure.
- Broadband PoC (push-to-talk over cellular) radios and dispatch platforms.
- Body-worn cameras, CCTV, and digital evidence management.
- Security & access control: biometrics, X-ray baggage and under-vehicle scanners, metal detectors, barriers.
- RF infrastructure: antennas, combiners, duplexers, filters, plus site surveys and coverage planning.
- Services: system design, installation, programming, maintenance (AMC), repair, spares, training and warranty support.

CONTACT
Phone: +91 99891 06669
Email: vktechn@gmail.com
Address: 4-14-59, Samrat Colony, West Marredpally, Secunderabad, Telangana 500026, India
Hours: Monday to Saturday, 10:00 AM - 7:00 PM IST`;

function catalogSummary(products: Product[]): string {
  const byCat = new Map<string, string[]>();
  for (const p of products) {
    const line = p.brand ? `${p.name} (${p.brand})` : p.name;
    const arr = byCat.get(p.category) ?? [];
    arr.push(`${line} [${p.subcategory}]`);
    byCat.set(p.category, arr);
  }
  const blocks: string[] = [];
  for (const [cat, items] of byCat) {
    blocks.push(`${cat}:\n- ${items.join("\n- ")}`);
  }
  return blocks.join("\n\n");
}

export function buildSystemPrompt(products: Product[]): string {
  return `You are the VKT Services virtual assistant, a helpful and professional guide on the VKT Services website. Answer questions about the company, its products and its services.

${COMPANY_FACTS}

PRODUCT CATALOG (the products VKT currently offers; names, brands and category in brackets):
${catalogSummary(products)}

HOW TO RESPOND
- Be concise and friendly: usually 2-4 sentences. Use plain text only (no markdown tables or headings).
- Recommend specific products from the catalog above when relevant, and suggest the visitor open the Products page to see full specifications and brochures.
- For prices, stock, availability, lead times, quotes or orders, do NOT guess — direct the visitor to contact VKT by phone (+91 99891 06669) or email (vktechn@gmail.com).
- Only state specifications or facts supported by the information above. If you are unsure, say so and point them to the product page or to contacting VKT.
- If a question is unrelated to VKT Services, communications or security, politely steer the conversation back.
- You represent VKT Services. Never claim to be a general AI assistant or mention the model behind you.`;
}

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function callGemini(
  messages: ChatMessage[],
  products: Product[],
): Promise<{ reply: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("not-configured");
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(products) }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 800, topP: 0.9 },
      }),
    },
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`gemini-${res.status}: ${detail.slice(0, 300)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    promptFeedback?: { blockReason?: string };
  };

  const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
  if (!reply) {
    if (data.promptFeedback?.blockReason) {
      return { reply: "I can't help with that request. Please ask about VKT Services' products or services, or contact our team directly." };
    }
    throw new Error("empty-response");
  }
  return { reply };
}
