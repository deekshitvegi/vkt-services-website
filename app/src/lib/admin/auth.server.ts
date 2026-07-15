/* Admin auth (server-only).
 *
 * The password lives in the ADMIN_PASSWORD environment variable — never in
 * code. Local dev: app/.env.local (gitignored, loaded by scripts/dev-preview
 * .mjs and `bun run dev` via Vite). Cloudflare: a Worker secret.
 *
 * Sessions are a stateless HMAC cookie: `<issued-ms>.<sig>` where sig =
 * HMAC-SHA256(issued-ms, key derived from the password). Rotating the
 * password invalidates every session. Web Crypto only — works in Node and
 * Workers alike.
 */
import process from "node:process";

const COOKIE_NAME = "vkt_admin";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function adminPassword(): string | null {
  const p = process.env.ADMIN_PASSWORD;
  return p && p.length >= 8 ? p : null;
}

/** True when ADMIN_PASSWORD is configured (8+ chars). */
export function adminConfigured(): boolean {
  return adminPassword() !== null;
}

/** Dev-only auth bypass for local testing (ADMIN_DEV_NO_AUTH=true in
 * app/.env.local). `import.meta.env.DEV` is statically `false` in production
 * builds, so this whole check is dead-code-eliminated there — the admin can
 * NEVER be left open in a deployed build, even if the env var is set. */
export function adminDevNoAuth(): boolean {
  return import.meta.env.DEV && process.env.ADMIN_DEV_NO_AUTH === "true";
}

const enc = new TextEncoder();

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    enc.encode(`vkt-admin-v1:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function b64url(buf: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(value: string, secret: string): Promise<string> {
  const key = await hmacKey(secret);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
}

/** Constant-time-ish comparison via HMAC equality (avoids timing leaks). */
export async function checkPassword(attempt: string): Promise<boolean> {
  const actual = adminPassword();
  if (!actual) return false;
  const [a, b] = await Promise.all([sign(attempt, actual), sign(actual, actual)]);
  return a.length === b.length && a === b;
}

export async function mintSessionToken(): Promise<string | null> {
  const secret = adminPassword();
  if (!secret) return null;
  const issued = String(Date.now());
  return `${issued}.${await sign(issued, secret)}`;
}

function readCookie(request: Request): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === COOKIE_NAME) return rest.join("=");
  }
  return null;
}

export async function isAuthed(request: Request): Promise<boolean> {
  if (adminDevNoAuth()) return true; // dev-only bypass (see adminDevNoAuth)
  const secret = adminPassword();
  const token = readCookie(request);
  if (!secret || !token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const issued = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const ts = Number(issued);
  if (!Number.isFinite(ts) || Date.now() - ts > SESSION_MS || ts > Date.now() + 60_000) {
    return false;
  }
  const expect = await sign(issued, secret);
  return sig.length === expect.length && sig === expect;
}

function isHttps(request: Request): boolean {
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function sessionSetCookie(token: string, request: Request): string {
  const secure = isHttps(request) ? "; Secure" : "";
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_MS / 1000)}${secure}`;
}

export function sessionClearCookie(request: Request): string {
  const secure = isHttps(request) ? "; Secure" : "";
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

/** Guard for admin API handlers: returns a 401 Response, or null when OK. */
export async function requireAdmin(request: Request): Promise<Response | null> {
  if (await isAuthed(request)) return null;
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
