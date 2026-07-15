/* Admin AI auto-fill API.
 *   GET                          -> which capabilities have keys configured
 *   POST { mode:"text", ... }    -> Gemini-drafted description/specs/faq (review before saving)
 *   POST { mode:"images", ... }  -> real product-photo candidates from Google search
 *   POST { mode:"save-image", imageUrl } -> download a chosen photo, return local URL
 * Every handler is admin-guarded; missing-key errors return 400 with the exact
 * setup step so the message can be shown to the admin verbatim. */
import { createFileRoute } from "@tanstack/react-router";
import { requireAdmin } from "../../../lib/admin/auth.server";
import {
  autofillStatus,
  draftProductText,
  saveRemoteImage,
  searchProductImages,
} from "../../../lib/admin/autofill.server";

export const Route = createFileRoute("/api/admin/autofill")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = await requireAdmin(request);
        if (denied) return denied;
        return Response.json(autofillStatus());
      },

      POST: async ({ request }) => {
        const denied = await requireAdmin(request);
        if (denied) return denied;

        let body: {
          mode?: string;
          name?: string;
          brand?: string;
          category?: string;
          subcategory?: string;
          imageUrl?: string;
        };
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Expected a JSON body" }, { status: 400 });
        }

        try {
          if (body.mode === "text") {
            if (!body.name?.trim()) {
              return Response.json({ error: "Enter a product name first" }, { status: 400 });
            }
            const draft = await draftProductText({
              name: body.name,
              brand: body.brand,
              category: body.category,
              subcategory: body.subcategory,
            });
            return Response.json({ draft });
          }

          if (body.mode === "images") {
            if (!body.name?.trim()) {
              return Response.json({ error: "Enter a product name first" }, { status: 400 });
            }
            const images = await searchProductImages({ name: body.name, brand: body.brand });
            return Response.json({ images });
          }

          if (body.mode === "save-image") {
            if (!body.imageUrl) {
              return Response.json({ error: "No image selected" }, { status: 400 });
            }
            const saved = await saveRemoteImage({
              imageUrl: body.imageUrl,
              stem: body.name || body.brand || "product",
            });
            return Response.json(saved);
          }

          return Response.json({ error: "Unknown mode" }, { status: 400 });
        } catch (err) {
          return Response.json(
            { error: err instanceof Error ? err.message : "Auto-fill failed" },
            { status: 400 },
          );
        }
      },
    },
  },
});
