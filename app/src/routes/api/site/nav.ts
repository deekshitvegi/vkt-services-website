/* Header navigation as data.
 *   GET  -> full list, including hidden items (the editor needs to see them)
 *   PUT  -> replace the whole ordered list
 *
 * PUT-the-whole-list rather than per-item verbs: reordering, renaming, adding
 * and removing then become one atomic write, so the nav can never half-apply
 * and end up with a duplicate or a gap. */
import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "../../../lib/site/auth.server";
import { getNav, setNav } from "../../../lib/site/store.server";
import type { NavItem } from "../../../lib/site/schema";

export const Route = createFileRoute("/api/site/nav")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = await requireEditor(request);
        if (denied) return denied;
        return Response.json({ nav: await getNav() });
      },

      PUT: async ({ request }) => {
        const denied = await requireEditor(request);
        if (denied) return denied;
        try {
          const body = (await request.json()) as { nav?: NavItem[] };
          if (!Array.isArray(body.nav)) {
            return Response.json({ error: "Expected { nav: [...] }" }, { status: 400 });
          }
          return Response.json({ nav: await setNav(body.nav) });
        } catch {
          return Response.json({ error: "Bad request" }, { status: 400 });
        }
      },
    },
  },
});
