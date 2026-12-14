/* Stored pages.
 *   GET  -> every page including drafts (editor view)
 *   POST -> create or update one page (upsert, keyed on slug)
 * Deleting lives on pages.$slug.ts. */
import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "../../../lib/site/auth.server";
import { listPages, savePage } from "../../../lib/site/store.server";
import type { Page } from "../../../lib/site/schema";

export const Route = createFileRoute("/api/site/pages")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = await requireEditor(request);
        if (denied) return denied;
        return Response.json({ pages: await listPages() });
      },

      POST: async ({ request }) => {
        const denied = await requireEditor(request);
        if (denied) return denied;
        try {
          const page = (await request.json()) as Page;
          const res = await savePage(page);
          if (!res.ok) return Response.json({ error: res.error }, { status: 400 });
          return Response.json({ page: res.page });
        } catch {
          return Response.json({ error: "Bad request" }, { status: 400 });
        }
      },
    },
  },
});
