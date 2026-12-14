/* Copy overrides for the hand-built pages.
 *   GET   -> the whole map (public; the live site reads it to render)
 *   PATCH -> merge a partial map, editor only
 *
 * PATCH rather than PUT: the editor saves one field at a time, and a
 * whole-document replace would let two tabs silently undo each other. */
import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "../../../lib/site/auth.server";
import { getContent, patchContent } from "../../../lib/site/store.server";

export const Route = createFileRoute("/api/site/content")({
  server: {
    handlers: {
      GET: async () => Response.json({ content: await getContent() }),

      PATCH: async ({ request }) => {
        const denied = await requireEditor(request);
        if (denied) return denied;
        try {
          const body = (await request.json()) as { content?: Record<string, string> };
          if (!body.content || typeof body.content !== "object") {
            return Response.json({ error: "Expected { content: {...} }" }, { status: 400 });
          }
          return Response.json({ content: await patchContent(body.content) });
        } catch {
          return Response.json({ error: "Bad request" }, { status: 400 });
        }
      },
    },
  },
});
