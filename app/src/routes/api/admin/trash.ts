/* Admin Trash API: GET = products currently in the 30-day recovery window. */
import { createFileRoute } from "@tanstack/react-router";
import { requireAdmin } from "../../../lib/admin/auth.server";
import { listTrash } from "../../../lib/admin/store.server";

export const Route = createFileRoute("/api/admin/trash")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = await requireAdmin(request);
        if (denied) return denied;
        return Response.json({ items: await listTrash() });
      },
    },
  },
});
