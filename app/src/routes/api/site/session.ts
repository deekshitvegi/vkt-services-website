/* Editor login: POST {password} -> sets the editor cookie, DELETE -> clears it.
 * Separate from /api/admin/session so the two logins are truly independent. */
import { createFileRoute } from "@tanstack/react-router";
import {
  checkEditorPassword,
  editorClearCookie,
  editorConfigured,
  editorDevNoAuth,
  editorSetCookie,
  isEditor,
  mintEditorToken,
} from "../../../lib/site/auth.server";

export const Route = createFileRoute("/api/site/session")({
  server: {
    handlers: {
      GET: async ({ request }) =>
        Response.json({
          authed: await isEditor(request),
          configured: editorConfigured(),
          devNoAuth: editorDevNoAuth(),
        }),

      POST: async ({ request }) => {
        if (!editorConfigured()) {
          return Response.json(
            { error: "EDITOR_PASSWORD is not set in app/.env.local" },
            { status: 503 },
          );
        }
        let password = "";
        try {
          const body = (await request.json()) as { password?: string };
          password = body.password ?? "";
        } catch {
          /* treated as a wrong password below */
        }
        if (!(await checkEditorPassword(password))) {
          return Response.json({ error: "Wrong password" }, { status: 401 });
        }
        const token = await mintEditorToken();
        if (!token) return Response.json({ error: "Cannot mint session" }, { status: 500 });
        return Response.json(
          { ok: true },
          { headers: { "Set-Cookie": editorSetCookie(token, request) } },
        );
      },

      DELETE: async ({ request }) =>
        Response.json({ ok: true }, { headers: { "Set-Cookie": editorClearCookie(request) } }),
    },
  },
});
