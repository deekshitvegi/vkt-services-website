/* Admin products API: GET = merged catalog + patch states, POST = create/update. */
import { createFileRoute } from "@tanstack/react-router";
import { ZodError } from "zod";
import { requireAdmin } from "../../../lib/admin/auth.server";
import {
  getMergedProducts,
  patchedIds,
  upsertProduct,
} from "../../../lib/admin/store.server";

export const Route = createFileRoute("/api/admin/products")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = await requireAdmin(request);
        if (denied) return denied;
        const [products, patches] = await Promise.all([
          getMergedProducts(),
          patchedIds(),
        ]);
        return Response.json({ products, patches });
      },

      POST: async ({ request }) => {
        const denied = await requireAdmin(request);
        if (denied) return denied;
        try {
          const body = await request.json();
          const product = await upsertProduct(body);
          return Response.json({ product });
        } catch (err) {
          if (err instanceof ZodError) {
            const first = err.issues[0];
            return Response.json(
              { error: `${first?.path.join(".") || "product"}: ${first?.message || "invalid"}` },
              { status: 400 },
            );
          }
          return Response.json({ error: "Could not save product" }, { status: 500 });
        }
      },
    },
  },
});
