/* Auth for /fullyeditmode (server-only).
 *
 * Deliberately SEPARATE from the admin session in lib/admin/auth.server.ts:
 * the product admin and the structural site editor are different powers, and
 * the user asked for a second login. Different env var, different cookie, so
 * holding one grants nothing on the other and either password can be rotated
 * on its own.
 *
 * Same stateless HMAC design as the admin: `<issued-ms>.<sig>` where sig is
 * HMAC-SHA256 over the issue time, keyed off the password. Rotating the
 * password invalidates every live session. Web Crypto only, so it runs on Node
 * and on Workers alike.
 */
import process from "node:process";

const COOKIE_NAME = "vkt_editor";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

function editorPassword(): string | null {
  const p = process.env.EDITOR_PASSWORD;
  return p && p.length >= 8 ? p : null;
}

/** True when EDITOR_PASSWORD is configured (8+ chars). */
export function editorConfigured(): boolean {
  return editorPassword() !== null;
}

/** Dev-only bypass, mirroring ADMIN_DEV_NO_AUTH. `import.meta.env.DEV` is
 *  statically false in production builds, so this whole branch is
 *  dead-code-eliminated there and the editor can never ship open. */
export function editorDevNoAuth(): boolean {
  return import.meta.env.DEV && process.env.EDITOR_DEV_NO_AUTH === "true";
}

const enc = new TextEncoder();

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    enc.encode(`vkt-editor-v1:${secret}`),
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
  return b64url(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(value)));
}

export async function checkEditorPassword(attempt: string): Promise<boolean> {
  const actual = editorPassword();
  if (!actual) return false;
  // Compare digests rather than raw strings so the comparison time does not
  // depend on how many leading characters matched.
  const [a, b] = await Promise.all([sign(attempt, actual), sign(actual, actual)]);
  return a.length === b.length && a === b;
}

export async function mintEditorToken(): Promise<string | null> {
  const secret = editorPassword();
  if (!secret) return null;
  const issued = String(Date.now());
  return `${issued}.${await sign(issued, secret)}`;
}

function readCookie(request: Request): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === COOKIE_NAME) return rest.join("=");
  }
  return null;
}

export async function isEditor(request: Request): Promise<boolean> {
  if (editorDevNoAuth()) return true;
  const secret = editorPassword();
  const token = readCookie(request);
  if (!secret || !token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const issued = token.slice(0, dot);
  const ts = Number(issued);
  if (!Number.isFinite(ts) || Date.now() - ts > SESSION_MS || ts > Date.now() + 60_000) return false;
  const expect = await sign(issued, secret);
  const sig = token.slice(dot + 1);
  return sig.length === expect.length && sig === expect;
}

function secureFlag(request: Request): string {
  try {
    return new URL(request.url).protocol === "https:" ? "; Secure" : "";
  } catch {
    return "";
  }
}

export function editorSetCookie(token: string, request: Request): string {
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_MS / 1000)}${secureFlag(request)}`;
}

export function editorClearCookie(request: Request): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}

/** Guard for editor API handlers: returns a 401 Response, or null when OK. */
export async function requireEditor(request: Request): Promise<Response | null> {
  if (await isEditor(request)) return null;
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
