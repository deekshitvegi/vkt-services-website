/* Renders a page that exists only in the store, not on disk.
 *
 * Mounted under /p/ rather than as a true root catch-all ($slug at the top
 * level). A root catch-all would sit in the same namespace as every real route
 * and every future one, so a stored page called "products" could shadow the
 * catalog and a new hand-built route could be swallowed by a stale stored page.
 * The /p/ prefix makes stored and built pages structurally incapable of
 * colliding, which is worth more than a slightly shorter URL. RESERVED_SLUGS
 * in the schema is the second line of defence.
 */
import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";

import { BlocksView } from "../components/vkt/block-renderer";
import { PageShell } from "../components/vkt/page-shell";

/* Reads the store directly rather than fetching its own API. The loader runs
 * during SSR, where a relative fetch has no base URL to resolve against - the
 * first version did exactly that and every stored page rendered as "this page
 * didn't load". Going straight to the store also skips a pointless HTTP hop.
 * The store module is imported inside the handler so its node:fs usage stays
 * out of the client bundle, matching the products route. */
const fetchPage = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const { getPage } = await import("../lib/site/store.server");
    const page = await getPage(slug);
    // Drafts are invisible to the public route; the editor previews them
    // through its own authenticated endpoint instead.
    if (!page || page.published === false) return null;
    return page;
  });

export const Route = createFileRoute("/p/$slug")({
  loader: async ({ params }) => {
    const page = await fetchPage({ data: params.slug });
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `${loaderData.title} — VKT Services` },
            ...(loaderData.description
              ? [{ name: "description", content: loaderData.description }]
              : []),
          ],
        }
      : {},
  component: StoredPage,
  notFoundComponent: () => (
    <PageShell>
      <section className="mx-auto max-w-3xl px-6 py-32 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
        <p className="mt-3 text-[15px]" style={{ color: "var(--vkt-text-muted)" }}>
          This page may have been unpublished or removed.
        </p>
      </section>
    </PageShell>
  ),
});

function StoredPage() {
  const page = Route.useLoaderData();
  return (
    <PageShell>
      <BlocksView blocks={page.blocks} />
    </PageShell>
  );
}
