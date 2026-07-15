/* Admin media upload: multipart POST { file, kind: "image" | "brochure" }.
 * Files land in public/uploads/<kind>s/ (served statically by Vite in dev
 * and copied into dist/client on build) and the handler returns their URL.
 * Uploads live in their own folder — never mixed with the original company
 * assets — so originals can't be overwritten from the admin panel.
 * Cloudflare Workers has no filesystem: swap the write for R2 (STORAGE
 * binding) when deploying there. */
import path from "node:path";
import process from "node:process";
import { createFileRoute } from "@tanstack/react-router";
import { requireAdmin } from "../../../lib/admin/auth.server";

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

const IMAGE_TYPES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};
const BROCHURE_TYPES: Record<string, string> = {
  "application/pdf": ".pdf",
};

function safeStem(name: string): string {
  const stem = name.replace(/\.[^.]*$/, "");
  const slug = stem
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "file";
}

export const Route = createFileRoute("/api/admin/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await requireAdmin(request);
        if (denied) return denied;

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return Response.json({ error: "Expected multipart form data" }, { status: 400 });
        }

        const kind = String(form.get("kind") ?? "");
        const file = form.get("file");
        if ((kind !== "image" && kind !== "brochure") || !(file instanceof File)) {
          return Response.json({ error: "Provide a file and kind (image | brochure)" }, { status: 400 });
        }
        if (file.size === 0 || file.size > MAX_BYTES) {
          return Response.json({ error: "File must be between 1 byte and 15 MB" }, { status: 400 });
        }

        const allowed = kind === "image" ? IMAGE_TYPES : BROCHURE_TYPES;
        const ext = allowed[file.type];
        if (!ext) {
          return Response.json(
            { error: kind === "image" ? "Images must be PNG, JPEG or WebP" : "Brochures must be PDF" },
            { status: 400 },
          );
        }

        const folder = kind === "image" ? "uploads/images" : "uploads/brochures";
        const filename = `${safeStem(file.name)}-${Date.now()}${ext}`;
        const abs = path.resolve(process.cwd(), "public", folder, filename);

        const fs = await import("node:fs/promises");
        await fs.mkdir(path.dirname(abs), { recursive: true });
        await fs.writeFile(abs, Buffer.from(await file.arrayBuffer()));

        return Response.json({ url: `/${folder}/${filename}` });
      },
    },
  },
});
