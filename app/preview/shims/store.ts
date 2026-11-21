/* Preview-only stand-in for lib/admin/store.server: the static preview has no
 * admin edits, so the live catalog is just the bundled base catalog.
 *
 * 3D previews are left out: the preview host does not serve .glb model files,
 * so the Photo/3D toggle and "3D" badges are hidden here rather than shown
 * broken. The real site keeps them. */
import { PRODUCTS, type Product } from "../../src/data/products";

const PREVIEW_PRODUCTS: Product[] = PRODUCTS.map((p) =>
  p.model3d ? { ...p, model3d: null, model3dApprox: undefined } : p,
);

export async function getMergedProducts(): Promise<Product[]> {
  return PREVIEW_PRODUCTS;
}
