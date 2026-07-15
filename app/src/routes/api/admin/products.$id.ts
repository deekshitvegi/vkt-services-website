/* Admin single-product API:
 *   DELETE               -> soft-delete (move to Trash, 30-day recovery)
 *   PATCH {reset:true}   -> discard edits, restore a base product's generated state
 *   PATCH {restore:true} -> restore an item from Trash
 *   PATCH {purge:true}   -> permanently delete now (skip the 30-day wait) */
import { createFileRoute } from "@tanstack/react-router";
import { requireAdmin } from "../../../lib/admin/auth.server";
import {
  deleteProduct,
  purgeProduct,
  resetProduct,
  restoreProduct,
} from "../../../lib/admin/store.server";

export const Route = createFileRoute("/api/admin/products/$id")({
  server: {
    handlers: {
      DELETE: async ({ request, params }) => {
        const denied = await requireAdmin(request);
        if (denied) return denied;
        await deleteProduct(params.id);
        return Response.json({ ok: true });
      },

      PATCH: async ({ request, params }) => {
        const denied = await requireAdmin(request);
        if (denied) return denied;
        try {
          const body = (await request.json()) as {
            reset?: boolean;
            restore?: boolean;
            purge?: boolean;
          };
          if (body.reset) {
            await resetProduct(params.id);
            return Response.json({ ok: true });
          }
          if (body.restore) {
            await restoreProduct(params.id);
            return Response.json({ ok: true });
          }
          if (body.purge) {
            await purgeProduct(params.id);
            return Response.json({ ok: true });
          }
        } catch {
          /* fall through */
        }
        return Response.json({ error: "Bad request" }, { status: 400 });
      },
    },
  },
});
