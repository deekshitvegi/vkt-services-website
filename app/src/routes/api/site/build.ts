/* Turns a plain-English brief into a DRAFT page of blocks.
 *
 * Returns the page without saving it. The editor shows it for review first,
 * because "I described a page" should never be the same action as "this is now
 * on the website". */
import { createFileRoute } from "@tanstack/react-router";
import { requireEditor } from "../../../lib/site/auth.server";

export const Route = createFileRoute("/api/site/build")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await requireEditor(request);
        if (denied) return denied;
        let brief = "";
        try {
          const body = (await request.json()) as { brief?: string };
          brief = (body.brief ?? "").trim();
        } catch {
          /* handled below */
        }
        if (brief.length < 10) {
          return Response.json(
            { error: "Describe the page you want in a sentence or two." },
            { status: 400 },
          );
        }
        try {
          const { buildPageFromBrief } = await import("../../../lib/site/build.server");
          return Response.json({ page: await buildPageFromBrief(brief.slice(0, 2000)) });
        } catch (e) {
          return Response.json(
            { error: e instanceof Error ? e.message : "Could not build the page." },
            { status: 502 },
          );
        }
      },
    },
  },
});
