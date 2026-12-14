/* PUBLIC site structure: the header nav plus the list of published pages.
 * Unauthenticated on purpose — the header renders from this on every page. */
import { createFileRoute } from "@tanstack/react-router";
import { readSite } from "../../../lib/site/store.server";

export const Route = createFileRoute("/api/site/")({
  server: {
    handlers: {
      GET: async () => {
        const doc = await readSite();
        return Response.json({
          nav: doc.nav.filter((n) => !n.hidden),
          // Copy overrides ride along here so the header's existing fetch also
          // serves every editable string on the page - no second request.
          content: doc.content ?? {},
          // Only slugs and titles: block content is fetched per page, and an
          // unpublished page must not be discoverable from here.
          pages: doc.pages
            .filter((p) => p.published !== false)
            .map((p) => ({ slug: p.slug, title: p.title })),
        });
      },
    },
  },
});
