/* Client entry for the static preview build (see preview/vite.config.ts). */
import "../src/styles.css";
import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";
import { routeTree } from "./routeTree.preview.gen";

/* The site assistant needs the live server. In the preview it explains where
 * to find it instead of failing with a network error. */
const realFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (/\/api\/chat$/.test(url)) {
    return Promise.resolve(
      Response.json(
        {
          error:
            "The assistant answers on the live website. Until then, call +91 99891 06669 or email vktechn@gmail.com.",
        },
        { status: 503 },
      ),
    );
  }
  return realFetch(input, init);
};

/* The root route normally renders the whole <html> document for SSR. Here the
 * page shell already exists, so render the app content only. */
(routeTree.options as { shellComponent?: unknown }).shellComponent = undefined;

/* Pages are addressed by a plain #name so a link can open a specific page.
 * "contact-us" avoids clashing with the home page's own #contact section. */
const PAGES: Record<string, string> = {
  home: "/",
  products: "/products",
  solutions: "/solutions",
  support: "/support",
  about: "/about",
  "contact-us": "/contact",
};
const pathFromHash = () => PAGES[window.location.hash.slice(1)];
const nameForPath = (path: string) =>
  Object.keys(PAGES).find((k) => PAGES[k] === path) ?? "home";

const router = createRouter({
  routeTree,
  context: { queryClient: new QueryClient() },
  history: createMemoryHistory({ initialEntries: [pathFromHash() ?? "/"] }),
  scrollRestoration: true,
  defaultPreloadStaleTime: 0,
});

let firstLoad = true;
router.subscribe("onResolved", ({ toLocation }) => {
  const want = nameForPath(toLocation.pathname);
  const current = window.location.hash.slice(1);
  if (firstLoad) {
    firstLoad = false;
    if (!pathFromHash()) return; // opened without a page name: leave the URL alone
  }
  if (current !== want) window.location.hash = want;
});

window.addEventListener("hashchange", () => {
  const path = pathFromHash();
  if (path && router.state.location.pathname !== path) void router.navigate({ to: path });
});

createRoot(document.getElementById("vkt-root")!).render(<RouterProvider router={router} />);
