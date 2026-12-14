/* Imports a hand-built page into the store as blocks, so it becomes editable.
 *
 * The written blocks reproduce exactly what the page already renders, so
 * adopting changes nothing visually - it only moves the page from "layout fixed
 * in code" to "layout stored as data". Deleting the stored page reverts to the
 * hand-built version, which makes this safe to try and safe to undo.
 *
 * Refuses to overwrite an already-adopted page: that would silently discard
 * whatever arrangement the user had built. */
import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "../../../lib/site/auth.server";
import { getPage, savePage } from "../../../lib/site/store.server";
import { homePageTemplate } from "../../../lib/site/schema";

const TEMPLATES: Record<string, () => ReturnType<typeof homePageTemplate>> = {
  home: homePageTemplate,
};

export const Route = createFileRoute("/api/site/adopt")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await requireEditor(request);
        if (denied) return denied;
        try {
          const { slug } = (await request.json()) as { slug?: string };
          const make = slug ? TEMPLATES[slug] : undefined;
          if (!make) {
            return Response.json(
              { error: `No template for "${slug}". Adoptable: ${Object.keys(TEMPLATES).join(", ")}` },
              { status: 400 },
            );
          }
          if (await getPage(slug!)) {
            return Response.json(
              { error: `"${slug}" is already adopted. Delete it first to re-import.` },
              { status: 409 },
            );
          }
          const res = await savePage(make());
          if (!res.ok) return Response.json({ error: res.error }, { status: 400 });
          return Response.json({ page: res.page });
        } catch {
          return Response.json({ error: "Bad request" }, { status: 400 });
        }
      },
    },
  },
});
