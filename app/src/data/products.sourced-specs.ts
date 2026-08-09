/* Real, manufacturer-published specifications for products whose maker puts the
 * full spec table on their own website but does NOT publish a downloadable
 * datasheet PDF.
 *
 * Why this file exists: these products would otherwise be stuck on the
 * "AI-compiled reference sheet" fallback, which is the honest label but tells
 * the customer nothing. The specs below are transcribed verbatim from the
 * manufacturer's own product page, so they are as accurate as a datasheet —
 * they just aren't a PDF. Products listed here get their real spec table AND
 * have the fabricated brochure removed (see gen-products.mjs), so the detail
 * view shows genuine data and "Brochure available on request".
 *
 * HARD RULE: only transcribe. Never interpolate a missing figure, never carry a
 * value across from a sibling model. If the maker doesn't publish it, it isn't
 * here. Each entry records its source URL for re-verification.
 */
import type { Product } from "./products";

export const SOURCED_SPECS: Record<string, Partial<Product>> = {
  /* Source: https://skyfone.in/product/skyfone-s-570/ (manufacturer site) */
  "skyfone-s-570": {
    classification: "License-Free | PMR446 Handheld",
    specs: [
      {
        group: "General",
        items: [
          { label: "Model", value: "S-570" },
          { label: "Frequency", value: "PMR 446 MHz" },
          { label: "Channels", value: "16" },
          { label: "Channel spacing", value: "12.5 kHz / 25 kHz" },
          { label: "Operating voltage", value: "7.4 V - 8.4 V" },
          { label: "Battery", value: "1750 mAh Li-Ion" },
          { label: "Operating temperature", value: "-20 °C to +50 °C" },
          { label: "Dimensions", value: "64 x 42 x 135 mm" },
          { label: "Weight", value: "340 g" },
        ],
      },
      {
        group: "Transmitter",
        items: [
          { label: "Output power", value: "0.5 W" },
          { label: "Modulation", value: "16kØF3E (wide) / 11kØF3E (narrow)" },
          { label: "Frequency deviation", value: "<5 kHz (wide band)" },
          { label: "S/N ratio", value: "≥45 dB" },
          { label: "Audio distortion", value: "≤3%" },
        ],
      },
      {
        group: "Receiver",
        items: [
          { label: "Sensitivity (12 dB SINAD)", value: "≤0.25 µV (wide) / ≤0.35 µV (narrow)" },
          { label: "Intermodulation", value: "65 dB" },
          { label: "Adjacent channel selectivity", value: "≥65 dB (wide band)" },
          { label: "S/N ratio", value: "≥50 dB" },
          { label: "Rated audio output", value: "1000 mW" },
          { label: "Spurious rejection", value: "≥80 dB" },
        ],
      },
      {
        group: "Supply",
        items: [
          {
            label: "Supplied by VKT",
            value:
              "Specifications published by Skyfone. VKT supplies, programmes and supports the unit; contact us for the current datasheet and pricing.",
          },
        ],
      },
    ],
  },

  /* Source: https://skyfone.in/product/skyfone-s-580/ (manufacturer site) */
  "skyfone-s-580": {
    classification: "License-Free | PMR446 Handheld",
    specs: [
      {
        group: "General",
        items: [
          { label: "Model", value: "S-580" },
          { label: "Frequency", value: "PMR 446 MHz" },
          { label: "Channels", value: "199" },
          { label: "Channel spacing", value: "25 kHz / 12.5 kHz" },
          { label: "Battery voltage", value: "DC 7.4 V" },
          { label: "Operating temperature", value: "-20 °C to +50 °C" },
          { label: "Dimensions", value: "124 x 59 x 37 mm (excluding clip)" },
          { label: "Weight", value: "218 g (excluding clip)" },
          { label: "Antenna", value: "Removable or fixed (PMR446 version)" },
          { label: "Frequency stability", value: "±2.5 ppm" },
        ],
      },
      {
        group: "Transmitter",
        items: [
          { label: "RF output power", value: "0.5 W" },
          { label: "Modulation mode", value: "F3E" },
          { label: "Frequency deviation", value: "≤5 kHz / ≤2.5 kHz" },
          { label: "Adjacent channel power", value: "-65 dB (wide) / -60 dB (narrow)" },
          { label: "TX current", value: "≤1.45 A" },
        ],
      },
      {
        group: "Receiver",
        items: [
          { label: "Sensitivity (12 dB SINAD)", value: "0.22 µV / 0.25 µV" },
          { label: "Audio distortion", value: "≤10%" },
          { label: "Audio output power", value: "≤1 W (8 Ω)" },
          { label: "Clutter suppression", value: "≥65 dB" },
        ],
      },
      {
        group: "Supply",
        items: [
          {
            label: "Supplied by VKT",
            value:
              "Specifications published by Skyfone. VKT supplies, programmes and supports the unit; contact us for the current datasheet and pricing.",
          },
        ],
      },
    ],
  },
};
