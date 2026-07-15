/* Exports EVERY product (with derived specs + FAQs from the shared enrich
 * helper) to JSON so the Python brochure generator can build a branded
 * overview spec-sheet PDF for each one — same content the product detail view
 * shows. Run: bun scripts/export-brochure-data.ts <out.json> */
import { writeFileSync } from "node:fs";
import { PRODUCTS } from "../src/data/products.ts";
import { productFaqs, productSpecs } from "../src/lib/catalog/enrich.ts";

const all = PRODUCTS.map((p) => ({
  id: p.id,
  name: p.name,
  brand: p.brand,
  category: p.category,
  subcategory: p.subcategory,
  tagline: p.tagline ?? "",
  classification: p.classification ?? "",
  description: p.description,
  highlights: p.highlights ?? [],
  specs: productSpecs(p),
  faqs: productFaqs(p),
  image: p.image, // e.g. /assets/products/clean/x.png, or null
}));

const out = process.argv[2];
if (!out) throw new Error("usage: bun export-brochure-data.ts <out.json>");
writeFileSync(out, JSON.stringify(all, null, 2));
console.log(`Exported ${all.length} products to ${out}`);
