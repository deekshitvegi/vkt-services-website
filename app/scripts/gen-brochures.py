"""
Generates VKT Services branded product spec-sheet / overview PDFs (one per
product) from the exported catalog data. Values are compiled from VKT catalog
data and published manufacturer specifications; the footer states this and
flags the sheet as a reference document. Includes the product image, key
specifications and an FAQ.

Run:  python scripts/gen-brochures.py <data.json> <out_dir>
"""
import json
import os
import shutil
import sys
import tempfile

from reportlab.lib.colors import HexColor, white
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image as RLImage,
    KeepTogether,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from PIL import Image as PILImage

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
PUBLIC = os.path.join(APP, "public")

RED = HexColor("#B01E24")
HOT = HexColor("#E03A41")
INK = HexColor("#17171A")
MUTED = HexColor("#5B5B62")
FAINT = HexColor("#8A8A92")
LINE = HexColor("#E4E4E8")
TILE = HexColor("#F5F5F7")

PAGE_W, PAGE_H = A4
MARGIN = 18 * mm
HEADER_H = 30 * mm
FOOTER_H = 26 * mm

styles = {
    "title": ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=22, leading=25, textColor=INK),
    "brandline": ParagraphStyle("brandline", fontName="Helvetica", fontSize=9.5, leading=13, textColor=FAINT),
    "tagline": ParagraphStyle("tagline", fontName="Helvetica-Bold", fontSize=11, leading=14, textColor=RED, spaceBefore=2),
    "body": ParagraphStyle("body", fontName="Helvetica", fontSize=10, leading=15, textColor=MUTED),
    "section": ParagraphStyle("section", fontName="Helvetica-Bold", fontSize=8.5, leading=12, textColor=HOT, spaceBefore=6, spaceAfter=2),
    "group": ParagraphStyle("group", fontName="Helvetica-Bold", fontSize=10.5, leading=13, textColor=INK),
    "hltitle": ParagraphStyle("hltitle", fontName="Helvetica-Bold", fontSize=9.5, leading=12, textColor=INK),
    "hlbody": ParagraphStyle("hlbody", fontName="Helvetica", fontSize=8.8, leading=12, textColor=MUTED),
    "label": ParagraphStyle("label", fontName="Helvetica", fontSize=9, leading=12, textColor=FAINT),
    "value": ParagraphStyle("value", fontName="Helvetica-Bold", fontSize=9, leading=12, textColor=INK, alignment=TA_RIGHT),
    "faq_q": ParagraphStyle("faq_q", fontName="Helvetica-Bold", fontSize=9.7, leading=13, textColor=INK, spaceBefore=5),
    "faq_a": ParagraphStyle("faq_a", fontName="Helvetica", fontSize=9.2, leading=13, textColor=MUTED, spaceBefore=1),
}


def draw_chrome(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(INK)
    canvas.rect(0, PAGE_H - HEADER_H, PAGE_W, HEADER_H, fill=1, stroke=0)
    canvas.setFillColor(RED)
    canvas.rect(0, PAGE_H - HEADER_H, PAGE_W, 3, fill=1, stroke=0)
    canvas.setFillColor(white)
    canvas.setFont("Helvetica-Bold", 15)
    canvas.drawString(MARGIN, PAGE_H - 18 * mm, "VKT")
    canvas.setFillColor(HOT)
    tw = canvas.stringWidth("VKT", "Helvetica-Bold", 15)
    canvas.drawString(MARGIN + tw + 4, PAGE_H - 18 * mm, "SERVICES")
    canvas.setFillColor(HexColor("#C9C9CF"))
    canvas.setFont("Helvetica", 8)
    canvas.drawString(MARGIN, PAGE_H - 23 * mm, "Communication & security solutions since 2008")
    canvas.setFillColor(white)
    canvas.setFont("Helvetica-Bold", 9)
    canvas.drawRightString(PAGE_W - MARGIN, PAGE_H - 16 * mm, "PRODUCT OVERVIEW")
    canvas.setFillColor(HexColor("#C9C9CF"))
    canvas.setFont("Helvetica", 8)
    canvas.drawRightString(PAGE_W - MARGIN, PAGE_H - 21 * mm, "vktechn@gmail.com  /  +91 99891 06669")

    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(0.6)
    canvas.line(MARGIN, FOOTER_H, PAGE_W - MARGIN, FOOTER_H)
    canvas.setFillColor(FAINT)
    canvas.setFont("Helvetica", 7.2)
    canvas.drawString(
        MARGIN, FOOTER_H - 9,
        "4-14-59, Samrat Colony, West Marredpally, Secunderabad, Telangana 500026, India   .   vktechn@gmail.com   .   +91 99891 06669",
    )
    canvas.drawString(
        MARGIN, FOOTER_H - 18,
        "Compiled by VKT Services from catalog and published manufacturer data. Provided for reference; verify critical figures with VKT before purchase.",
    )
    canvas.drawRightString(PAGE_W - MARGIN, FOOTER_H - 9, f"Page {doc.page}")
    canvas.restoreState()


def spec_table(group):
    rows = [[Paragraph(it["label"], styles["label"]), Paragraph(it["value"], styles["value"])] for it in group["items"]]
    col = (PAGE_W - 2 * MARGIN - 8 * mm) / 2
    t = Table(rows, colWidths=[col * 0.52, col * 0.48])
    t.setStyle(
        TableStyle(
            [
                ("LINEBELOW", (0, 0), (-1, -2), 0.5, LINE),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    return t


def product_image(image_path, tmp_dir, tag):
    """Composite the (possibly transparent / webp) product image onto white,
    write it as a temp PNG (reportlab's Image flowable needs a file path) and
    return a sized, centered flowable."""
    if not image_path:
        return None
    abs_path = os.path.join(PUBLIC, image_path.lstrip("/"))
    if not os.path.exists(abs_path):
        return None
    try:
        im = PILImage.open(abs_path).convert("RGBA")
        bg = PILImage.new("RGBA", im.size, (255, 255, 255, 255))
        comp = PILImage.alpha_composite(bg, im).convert("RGB")
        tmp_path = os.path.join(tmp_dir, f"{tag}.png")
        comp.save(tmp_path)
        w, h = comp.size
        ratio = min(120.0 / h, 200.0 / w)
        img = RLImage(tmp_path, width=w * ratio, height=h * ratio)
        img.hAlign = "CENTER"
        return img
    except Exception:
        return None


def build(product, path, tmp_dir):
    doc = BaseDocTemplate(
        path, pagesize=A4, leftMargin=MARGIN, rightMargin=MARGIN,
        topMargin=HEADER_H + 8 * mm, bottomMargin=FOOTER_H + 6 * mm,
        title=f"{product['name']} - VKT Services", author="VKT Services",
    )
    frame = Frame(
        MARGIN, FOOTER_H + 6 * mm, PAGE_W - 2 * MARGIN,
        PAGE_H - HEADER_H - FOOTER_H - 14 * mm,
        leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0,
    )
    doc.addPageTemplates([PageTemplate(id="main", frames=[frame], onPage=draw_chrome)])

    story = []
    brandline = " / ".join(x for x in [product["brand"], product["category"], product["subcategory"]] if x)
    story.append(Paragraph(brandline.upper(), styles["brandline"]))
    story.append(Paragraph(product["name"], styles["title"]))
    if product["tagline"]:
        story.append(Paragraph(product["tagline"], styles["tagline"]))

    img = product_image(product.get("image"), tmp_dir, product["id"])
    if img is not None:
        story.append(Spacer(1, 10))
        story.append(img)

    story.append(Spacer(1, 10))
    story.append(Paragraph(product["description"], styles["body"]))

    if product.get("highlights"):
        story.append(Spacer(1, 10))
        story.append(Paragraph("KEY HIGHLIGHTS", styles["section"]))
        story.append(Spacer(1, 2))
        cells = []
        for h in product["highlights"]:
            inner = Table(
                [[Paragraph(h["title"], styles["hltitle"])], [Paragraph(h["description"], styles["hlbody"])]],
                colWidths=[(PAGE_W - 2 * MARGIN - 10 * mm) / 2],
            )
            inner.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), TILE),
                ("LINEBEFORE", (0, 0), (0, -1), 2, RED),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (0, 0), 7),
                ("BOTTOMPADDING", (0, -1), (-1, -1), 7),
                ("TOPPADDING", (0, 1), (0, 1), 1),
            ]))
            cells.append(inner)
        grid_rows = [cells[i:i + 2] for i in range(0, len(cells), 2)]
        for r in grid_rows:
            if len(r) == 1:
                r.append("")
        grid = Table(grid_rows, colWidths=[(PAGE_W - 2 * MARGIN) / 2] * 2)
        grid.setStyle(TableStyle([
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (0, -1), 5),
            ("LEFTPADDING", (1, 0), (1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]))
        story.append(grid)

    if product.get("specs"):
        story.append(Spacer(1, 6))
        story.append(Paragraph("SPECIFICATIONS", styles["section"]))
        for group in product["specs"]:
            story.append(KeepTogether([Spacer(1, 4), Paragraph(group["group"], styles["group"]), Spacer(1, 3), spec_table(group)]))

    if product.get("faqs"):
        story.append(Spacer(1, 8))
        story.append(Paragraph("FREQUENTLY ASKED", styles["section"]))
        for f in product["faqs"]:
            story.append(KeepTogether([Paragraph(f["q"], styles["faq_q"]), Paragraph(f["a"], styles["faq_a"])]))

    doc.build(story)


def main():
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    outdir = sys.argv[2]
    os.makedirs(outdir, exist_ok=True)
    tmp_dir = tempfile.mkdtemp(prefix="vkt-brochure-")
    try:
        for p in data:
            build(p, os.path.join(outdir, f"{p['id']}.pdf"), tmp_dir)
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
    print(f"Generated {len(data)} brochures in {outdir}")


if __name__ == "__main__":
    main()
