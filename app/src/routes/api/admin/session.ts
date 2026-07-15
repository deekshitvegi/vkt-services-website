/* Admin session API: GET = status, POST = login {password}, DELETE = logout. */
import { createFileRoute } from "@tanstack/react-router";
import {
  adminConfigured,
  adminDevNoAuth,
  checkPassword,
  isAuthed,
  mintSessionToken,
  sessionClearCookie,
  sessionSetCookie,
} from "../../../lib/admin/auth.server";

export const Route = createFileRoute("/api/admin/session")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        return Response.json({
          configured: adminConfigured(),
          authed: await isAuthed(request),
          devNoAuth: adminDevNoAuth(),
        });
      },

      POST: async ({ request }) => {
        if (!adminConfigured()) {
          return Response.json(
            { error: "Admin is not configured. Set the ADMIN_PASSWORD environment variable (8+ characters) and restart the server." },
            { status: 503 },
          );
        }
        let password = "";
        try {
          const body = (await request.json()) as { password?: string };
          password = String(body.password ?? "");
        } catch {
          return Response.json({ error: "Bad request" }, { status: 400 });
        }
        if (!(await checkPassword(password))) {
          return Response.json({ error: "Incorrect password" }, { status: 401 });
        }
        const token = await mintSessionToken();
        if (!token) return Response.json({ error: "Admin is not configured" }, { status: 503 });
        return Response.json(
          { authed: true },
          { headers: { "Set-Cookie": sessionSetCookie(token, request) } },
        );
      },

      DELETE: async ({ request }) => {
        return Response.json(
          { authed: false },
          { headers: { "Set-Cookie": sessionClearCookie(request) } },
        );
      },
    },
  },
});
