/* One stored page.
 *   GET    -> full page incl. blocks. Public for PUBLISHED pages so the
 *             catch-all route can render them; drafts require the editor.
 *   DELETE -> remove it permanently (pages are cheap to rebuild; no trash) */
import { createFileRoute } from "@tanstack/react-router";
import { isEditor, requireEditor } from "../../../lib/site/auth.server";
import { deletePage, getPage } from "../../../lib/site/store.server";

export const Route = createFileRoute("/api/site/pages/$slug")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const page = await getPage(params.slug);
        if (!page) return Response.json({ error: "not found" }, { status: 404 });
        if (page.published === false && !(await isEditor(request))) {
          return Response.json({ error: "not found" }, { status: 404 });
        }
        return Response.json({ page });
      },

      DELETE: async ({ request, params }) => {
        const denied = await requireEditor(request);
        if (denied) return denied;
        await deletePage(params.slug);
        return Response.json({ ok: true });
      },
    },
  },
});
