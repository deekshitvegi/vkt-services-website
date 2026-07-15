/* Derives display specs and an FAQ for any product from what we actually know
 * (category, subcategory, brand, description). Shared by the product detail
 * view and the brochure generator so both show the same content. Everything
 * here is honest — where we lack a real datasheet the answers defer to VKT
 * rather than inventing figures. Pure (no browser/node globals). */
import type { Product, SpecGroup } from "../../data/products";

export type Faq = { q: string; a: string };

// Known categories map to a standard label; admin-created categories fall back.
const STANDARD: Record<string, string> = {
  DMR: "DMR (Digital Mobile Radio)",
  TETRA: "TETRA (mission-critical digital)",
  "Ad-Hoc": "Ad-hoc self-forming network",
  "License-Free & Accessories": "License-free / PMR",
  "MCS & PoC": "Broadband PoC (push-to-talk over cellular)",
  "Body Worn Cameras": "4G body-worn / evidence",
};

/** Real specs when we have them, otherwise a short honest overview group. */
export function productSpecs(p: Product): SpecGroup[] {
  if (p.specs && p.specs.length > 0) return p.specs;
  const items = [
    ...(p.brand ? [{ label: "Brand", value: p.brand }] : []),
    { label: "Category", value: p.category },
    { label: "Type", value: p.subcategory },
    { label: "Standard", value: STANDARD[p.category] ?? "Professional two-way radio" },
  ];
  return [{ group: "Overview", items }];
}

/** True when we only have the derived overview (no researched datasheet). */
export function hasFullSpecs(p: Product): boolean {
  return Boolean(p.specs && p.specs.length > 0);
}

function digitalAnswer(category: Product["category"]): string {
  switch (category) {
    case "DMR":
      return "It is a DMR digital two-way radio; many DMR models also run in analog (FM) mode to ease migration.";
    case "TETRA":
      return "It is a TETRA digital terminal built for secure, mission-critical group communication.";
    case "MCS & PoC":
      return "It is a broadband push-to-talk (PoC) device that communicates over 4G/LTE and Wi-Fi for effectively unlimited range.";
    case "License-Free & Accessories":
      return "It is a license-free two-way radio for instant, paperwork-free communication.";
    default:
      return "It is a professional two-way radio.";
  }
}

const RADIO_SUBS = new Set([
  "Handsets",
  "Handset Terminals",
  "Base & Mobile Radios",
  "Mobile Terminals",
  "PoC Radios",
]);
const INFRA_SUBS = new Set(["Repeaters", "Radio Solutions", "Tier-III", "Base Stations"]);

export function productFaqs(p: Product): Faq[] {
  const { category: cat, subcategory: sub, name } = p;
  const isRadio =
    RADIO_SUBS.has(sub) ||
    (cat === "License-Free & Accessories" && sub !== "Accessories");
  const isInfra = INFRA_SUBS.has(sub);
  const isRf = sub === "Antenna & RF";
  const isBodycam = sub === "Bodycams";
  const isSoftware = sub === "Management" || sub === "Platforms";
  const isAccessory = sub === "Accessories";

  const faqs: Faq[] = [];

  if (isRadio) {
    faqs.push({ q: `Is the ${name} digital or analog?`, a: digitalAnswer(cat) });
    faqs.push({
      q: "Can VKT Services program and configure it for us?",
      a: "Yes. VKT programs channels, talkgroups, encryption and features to match how your teams work, and supports the fleet afterwards.",
    });
    faqs.push(
      cat === "License-Free & Accessories"
        ? {
            q: "Do we need a licence to use it?",
            a: "License-free radios operate on unlicensed frequencies, so no individual frequency licence is required for normal use.",
          }
        : {
            q: "Do we need a frequency licence?",
            a: "Professional radios usually operate on licensed frequencies. VKT can advise on licensing and handle the paperwork for your site.",
          },
    );
  } else if (isInfra) {
    faqs.push({
      q: `Will the ${name} extend our radio coverage?`,
      a: "Yes. This is coverage and system infrastructure that extends and strengthens two-way radio coverage across large or difficult sites.",
    });
    faqs.push({
      q: "Does VKT handle installation and commissioning?",
      a: "Yes. VKT provides site surveys, installation, RF alignment, programming and ongoing maintenance.",
    });
  } else if (isRf) {
    faqs.push({
      q: "Which frequency band does this support?",
      a: "RF components are specified to your system's band. VKT matches the right part during a site survey — contact us with your frequency and system details.",
    });
    faqs.push({
      q: "Does VKT provide site surveys and installation?",
      a: "Yes. VKT designs the RF chain, supplies the components and installs and commissions them on site.",
    });
  } else if (isBodycam) {
    faqs.push({
      q: `Does the ${name} record in high definition?`,
      a: "Yes. See the specifications above for the exact resolution; VKT can advise on the right model for your use case.",
    });
    faqs.push({
      q: "How is the footage stored and managed?",
      a: "Footage is handled through a digital evidence management platform with encrypted storage and a secure chain of custody. VKT can set this up for you.",
    });
  } else if (isSoftware) {
    faqs.push({
      q: `How is the ${name} deployed?`,
      a: "It can be deployed on-premise or in the cloud depending on your requirements. VKT scopes and sets up the deployment with you.",
    });
    faqs.push({
      q: "Does it integrate with our existing devices?",
      a: "It works with the supported radios and cameras in this catalog. Contact VKT to confirm integration with your current equipment.",
    });
  } else if (isAccessory) {
    faqs.push({
      q: "Is this compatible with my radio?",
      a: "Accessories are model-specific. Tell VKT which radio you use and we'll confirm the correct compatible accessory.",
    });
    faqs.push({
      q: "Are these genuine parts?",
      a: "Yes. VKT supplies genuine accessories and spares with warranty support.",
    });
  }

  // universal
  faqs.push({
    q: "Does VKT Services install and maintain this?",
    a: "Yes. As an authorized partner, VKT supplies, installs, programs and maintains this product, with full warranty support.",
  });
  faqs.push({
    q: "How do I get pricing or a quote?",
    a: "Call +91 99891 06669 or email vktechn@gmail.com with your requirement and quantity, and VKT will prepare a quote.",
  });

  return faqs;
}
