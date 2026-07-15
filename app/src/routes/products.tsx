import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ClientOnly, SmoothScroll } from "../components/vkt/motion";
import { CursorGlow } from "../components/vkt/chrome";
import { SignalMeter, WordRise } from "../components/vkt/scroll-effects";
import { Nav } from "../components/vkt/nav";
import { ProductsCatalog } from "../components/vkt/products-catalog";
import { SiteFooter } from "../components/vkt/site-footer";

/* Live catalog = generated base + admin edits, merged server-side. The store
 * module is imported dynamically inside the handler so its node:fs usage
 * stays out of the client bundle. */
const fetchProducts = createServerFn({ method: "GET" }).handler(async () => {
  const { getMergedProducts } = await import("../lib/admin/store.server");
  return getMergedProducts();
});

export const Route = createFileRoute("/products")({
  loader: () => fetchProducts(),
  head: () => ({
    meta: [
      { title: "Products | VKT Services" },
      {
        name: "description",
        content:
          "Explore the full VKT Services catalog: DMR and TETRA two-way radios, repeaters, ad-hoc networks, PoC solutions, body-worn cameras and accessories from Hytera, Motorola and Kenwood.",
      },
    ],
  }),
  component: Products,
});

function Products() {
  const products = Route.useLoaderData();
  return (
    <div className="relative overflow-x-clip">
      <ClientOnly>
        <SmoothScroll />
        <CursorGlow />
        <SignalMeter />
      </ClientOnly>

      <Nav />

      {/* ============ HERO ============ */}
      <section className="relative px-6 pt-32 pb-6 sm:pt-36">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-xs tracking-[0.3em]" style={{ color: "var(--vkt-red-hot)" }}>
            THE CATALOG
          </p>
          <WordRise
            text="Every channel, one catalog"
            as="h1"
            className="mt-3 max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-5xl md:text-6xl"
          />
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
            The complete range VKT Services supplies, installs and maintains —
            two-way radio, mission-critical TETRA, broadband PoC, body-worn
            cameras and the accessories that keep them running. Filter by
            category, search by model, and open any product for full details.
          </p>
        </div>
      </section>

      {/* ============ CATALOG ============ */}
      <section className="px-4 pb-24 sm:px-6">
        <ProductsCatalog products={products} />
      </section>

      <SiteFooter />
    </div>
  );
}
