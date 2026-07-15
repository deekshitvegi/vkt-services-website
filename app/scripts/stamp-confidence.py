#!/usr/bin/env python3
"""Stamp a "Confidence index" footer onto the very bottom of a datasheet PDF.

VKT rule: every datasheet the site serves must be 100% accurate for that exact
product, and must SAY so at the very bottom of the page. This stamps a slim
footer band on the bottom edge of every page:

    Confidence index: 100%  ·  Official <BRAND> datasheet, sourced & verified by VKT Services

Only run this on a PDF you have actually verified is the correct, current
datasheet for the product. If you are not 100% sure, do not stamp it.

Usage:
    python scripts/stamp-confidence.py <pdf_path> "<brand>" ["<source note>"]

Idempotent: if a page already carries the footer it is left alone.
"""
import sys
import fitz  # PyMuPDF

MARK = "Confidence index: 100%"
BAND_H = 15          # height of the footer band, in points
FONT_SIZE = 6.6


def stamp(pdf_path: str, brand: str, note: str | None = None) -> None:
    brand = (brand or "").strip()
    label = f"{MARK}   ·   Official {brand} datasheet, sourced & verified by VKT Services"
    if note:
        label = f"{MARK}   ·   {note}"

    doc = fitz.open(pdf_path)
    stamped_pages = 0
    for page in doc:
        # Skip if this page is already stamped (idempotent re-runs).
        if MARK in page.get_text():
            continue
        w = page.rect.width
        h = page.rect.height
        band = fitz.Rect(0, h - BAND_H, w, h)
        # Opaque white band so the text is legible over any artwork.
        page.draw_rect(band, color=None, fill=(1, 1, 1), fill_opacity=0.92, overlay=True)
        # Thin brand-red rule along the top of the band.
        page.draw_line(
            fitz.Point(0, h - BAND_H),
            fitz.Point(w, h - BAND_H),
            color=(0.69, 0.12, 0.14),
            width=0.8,
            overlay=True,
        )
        text_rect = fitz.Rect(10, h - BAND_H + 1.5, w - 10, h - 1.5)
        page.insert_textbox(
            text_rect,
            label,
            fontsize=FONT_SIZE,
            fontname="helv",
            color=(0.15, 0.15, 0.17),
            align=fitz.TEXT_ALIGN_CENTER,
        )
        stamped_pages += 1

    if stamped_pages:
        # incremental save keeps the original bytes + our overlay
        doc.saveIncr()
    doc.close()
    print(f"stamped {stamped_pages} page(s): {pdf_path}")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    stamp(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
