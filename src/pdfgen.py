"""
IEEE-Style Research Paper & Investigative Dossier PDF Generator for Agentic Research.
Built using ReportLab with DejaVu Unicode fonts, crisp academic typography,
Markdown table support, numbered IEEE references, and clean running headers/footers:
- Permanent Running Footer: 'Built by - Utkarsh Pandey | Page X of Y'
"""

import re
import html
import logging
import os
from datetime import datetime
from typing import Optional, Any, List
from urllib.parse import urlparse

try:
    import pypdf
except ImportError:
    pypdf = None

try:
    import pymupdf as fitz
except ImportError:
    try:
        import fitz
    except ImportError:
        fitz = None


from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    HRFlowable,
)
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily

logger = logging.getLogger(__name__)

_FONTS_REGISTERED = False
_RESOLVED_FONTS = ("Helvetica", "Helvetica-Bold", "Helvetica-Oblique", "Courier")


def register_unicode_fonts():
    """
    Registers the DejaVu font family for complete Unicode coverage (technical notations,
    superscripts/subscripts, hyphens, and mathematical operators).
    Falls back gracefully to system Unicode fonts or standard fonts if needed.
    """
    global _FONTS_REGISTERED, _RESOLVED_FONTS
    if _FONTS_REGISTERED:
        return _RESOLVED_FONTS

    base_dir = os.path.dirname(os.path.abspath(__file__))
    fonts_dir = os.path.join(base_dir, "fonts")

    dejavu_regular = os.path.join(fonts_dir, "DejaVuSans.ttf")
    dejavu_bold = os.path.join(fonts_dir, "DejaVuSans-Bold.ttf")
    dejavu_oblique = os.path.join(fonts_dir, "DejaVuSans-Oblique.ttf")
    dejavu_bold_oblique = os.path.join(fonts_dir, "DejaVuSans-BoldOblique.ttf")
    dejavu_mono = os.path.join(fonts_dir, "DejaVuSansMono.ttf")
    dejavu_serif = os.path.join(fonts_dir, "DejaVuSerif.ttf")

    if os.path.exists(dejavu_regular) and os.path.exists(dejavu_bold):
        try:
            pdfmetrics.registerFont(TTFont("DejaVuSans", dejavu_regular))
            pdfmetrics.registerFont(TTFont("DejaVuSans-Bold", dejavu_bold))
            if os.path.exists(dejavu_oblique):
                pdfmetrics.registerFont(TTFont("DejaVuSans-Oblique", dejavu_oblique))
            else:
                pdfmetrics.registerFont(TTFont("DejaVuSans-Oblique", dejavu_regular))

            if os.path.exists(dejavu_bold_oblique):
                pdfmetrics.registerFont(TTFont("DejaVuSans-BoldOblique", dejavu_bold_oblique))
            else:
                pdfmetrics.registerFont(TTFont("DejaVuSans-BoldOblique", dejavu_bold))

            if os.path.exists(dejavu_mono):
                pdfmetrics.registerFont(TTFont("DejaVuSansMono", dejavu_mono))
            else:
                pdfmetrics.registerFont(TTFont("DejaVuSansMono", dejavu_regular))

            if os.path.exists(dejavu_serif):
                pdfmetrics.registerFont(TTFont("DejaVuSerif", dejavu_serif))

            registerFontFamily(
                "DejaVuSans",
                normal="DejaVuSans",
                bold="DejaVuSans-Bold",
                italic="DejaVuSans-Oblique",
                boldItalic="DejaVuSans-BoldOblique",
            )
            _FONTS_REGISTERED = True
            _RESOLVED_FONTS = ("DejaVuSans", "DejaVuSans-Bold", "DejaVuSans-Oblique", "DejaVuSansMono")
            logger.info("Successfully registered DejaVu Unicode font family for PDF generation.")
            return _RESOLVED_FONTS
        except Exception as e:
            logger.warning(f"Failed to register bundled DejaVu fonts: {e}")

    system_arial_unicode = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
    if not os.path.exists(system_arial_unicode):
        system_arial_unicode = "/Library/Fonts/Arial Unicode.ttf"
    if os.path.exists(system_arial_unicode):
        try:
            pdfmetrics.registerFont(TTFont("ArialUnicode", system_arial_unicode))
            registerFontFamily(
                "ArialUnicode",
                normal="ArialUnicode",
                bold="ArialUnicode",
                italic="ArialUnicode",
                boldItalic="ArialUnicode",
            )
            _FONTS_REGISTERED = True
            _RESOLVED_FONTS = ("ArialUnicode", "ArialUnicode", "ArialUnicode", "Courier")
            logger.info("Registered Arial Unicode font as fallback.")
            return _RESOLVED_FONTS
        except Exception as e:
            logger.warning(f"Failed to register Arial Unicode: {e}")

    _FONTS_REGISTERED = True
    _RESOLVED_FONTS = ("Helvetica", "Helvetica-Bold", "Helvetica-Oblique", "Courier")
    return _RESOLVED_FONTS


def _escape(text: Any) -> str:
    """Safely escape text for ReportLab Paragraph markup while preserving Unicode."""
    if text is None:
        return ""
    return str(text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _format_markdown_for_reportlab(text: str, mono_font: str = "DejaVuSansMono") -> str:
    """
    Transforms markdown formatting into safe ReportLab inline XML tags while preserving
    Unicode technical notation (superscripts, subscripts, Greek/math symbols, hyphens).
    """
    if not text:
        return ""

    text = html.unescape(text)

    link_pattern = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
    links = []

    def link_repl(match):
        links.append((match.group(1), match.group(2)))
        return f"__LINK_{len(links)-1}__"

    text = link_pattern.sub(link_repl, text)
    safe = _escape(text)

    safe = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", safe)
    safe = re.sub(r"\*([^*]+)\*", r"<i>\1</i>", safe)
    safe = re.sub(r"`([^`]+)`", rf"<font name='{mono_font}'>\1</font>", safe)

    for idx, (label, url) in enumerate(links):
        safe_label = _escape(label)
        safe_url = _escape(url)
        safe = safe.replace(
            f"__LINK_{idx}__",
            f"<a href='{safe_url}' color='#1d4ed8'><u>{safe_label}</u></a>",
        )

    safe = safe.replace("#### ", "").replace("### ", "").replace("## ", "").replace("# ", "")
    return safe


class NumberedCanvas(canvas.Canvas):
    """
    Two-pass canvas rendering an IEEE-style running header and footer with total page count.
    """

    def __init__(self, *args, paper_title: str = "Research Monograph", **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []
        self._paper_title = paper_title

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count: int):
        self.saveState()
        font_regular, _, _, _ = register_unicode_fonts()
        self.setFont(font_regular, 8)
        self.setFillColor(colors.HexColor("#64748b"))

        # Clean IEEE running header on pages 2+
        if self._pageNumber > 1:
            self.setStrokeColor(colors.HexColor("#e2e8f0"))
            self.setLineWidth(0.6)
            self.line(50, 11 * 72 - 36, 8.5 * 72 - 50, 11 * 72 - 36)
            short_title = (self._paper_title[:68] + "...") if len(self._paper_title) > 70 else self._paper_title
            self.drawString(50, 11 * 72 - 30, short_title)
            self.drawRightString(8.5 * 72 - 50, 11 * 72 - 30, "Research Monograph")

        # Footer line on every page
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.6)
        self.line(50, 42, 8.5 * 72 - 50, 42)

        self.drawString(50, 28, "Built by - Utkarsh Pandey")
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(8.5 * 72 - 50, 28, page_text)

        self.restoreState()


def get_pdf_page_count(pdf_path: str) -> int:
    """Validates actual rendered PDF page count from the compiled binary file."""
    if not os.path.exists(pdf_path):
        return 0

    if pypdf is not None:
        try:
            reader = pypdf.PdfReader(pdf_path)
            return len(reader.pages)
        except Exception as e:
            logger.warning(f"Failed to read PDF page count via pypdf: {e}")

    if fitz is not None:
        try:
            doc = fitz.open(pdf_path)
            count = len(doc)
            doc.close()
            return count
        except Exception as e:
            logger.warning(f"Failed to read PDF page count via fitz: {e}")

    try:
        with open(pdf_path, "rb") as f:
            content = f.read()
            matches = len(re.findall(rb"/Type\s*/Page\b", content))
            return matches if matches > 0 else 1
    except Exception:
        return 0


def _is_table_separator(line: str) -> bool:
    stripped = line.strip().strip("|").strip()
    if not stripped:
        return False
    return all(ch in "-:| " for ch in stripped) and "-" in stripped


def _parse_table_row(line: str) -> List[str]:
    trimmed = line.strip()
    if trimmed.startswith("|"):
        trimmed = trimmed[1:]
    if trimmed.endswith("|"):
        trimmed = trimmed[:-1]
    return [cell.strip() for cell in trimmed.split("|")]


def _render_markdown_table(table_lines: List[str], body_style, header_style, font_regular: str, font_bold: str, font_mono: str) -> Optional[Table]:
    """Convert Markdown table lines into a styled ReportLab Table."""
    rows_raw = [_parse_table_row(l) for l in table_lines if not _is_table_separator(l)]
    if len(rows_raw) < 2:
        return None

    col_count = max(len(r) for r in rows_raw)
    if col_count == 0:
        return None

    usable_width = 512.0  # 612pt letter - 50pt left - 50pt right
    col_widths = [usable_width / col_count] * col_count

    table_data = []
    for r_idx, row in enumerate(rows_raw):
        padded = (row + [""] * col_count)[:col_count]
        style_to_use = header_style if r_idx == 0 else body_style
        table_data.append([
            Paragraph(_format_markdown_for_reportlab(cell, mono_font=font_mono), style_to_use)
            for cell in padded
        ])

    tbl = Table(table_data, colWidths=col_widths, repeatRows=1)
    tbl.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), font_regular),
        ('FONTNAME', (0, 0), (-1, 0), font_bold),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
        ('LINEABOVE', (0, 0), (-1, 0), 1.0, colors.HexColor("#0f172a")),
        ('LINEBELOW', (0, 0), (-1, 0), 0.8, colors.HexColor("#334155")),
        ('LINEBELOW', (0, -1), (-1, -1), 1.0, colors.HexColor("#0f172a")),
        ('INNERGRID', (0, 1), (-1, -1), 0.35, colors.HexColor("#e2e8f0")),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    return tbl


def _extract_domain(url: str) -> str:
    try:
        return urlparse(url).netloc.lower().replace("www.", "")
    except Exception:
        return ""


def generate_research_pdf(result: Any, output_path: str = "research_report.pdf") -> str:
    """
    Generate an IEEE-caliber research paper PDF strictly focused on `result.topic`
    and the retrieved internet articles/literature, without internal pipeline jargon.
    """
    font_regular, font_bold, font_italic, font_mono = register_unicode_fonts()

    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        rightMargin=50,
        leftMargin=50,
        topMargin=52,
        bottomMargin=56,
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "PaperTitle",
        parent=styles["Heading1"],
        fontName=font_bold,
        fontSize=18.5,
        leading=23,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=4,
    )

    subtitle_style = ParagraphStyle(
        "PaperSubtitle",
        parent=styles["Normal"],
        fontName=font_italic,
        fontSize=10,
        leading=13.5,
        textColor=colors.HexColor("#475569"),
        spaceAfter=6,
    )

    meta_style = ParagraphStyle(
        "PaperMeta",
        parent=styles["Normal"],
        fontName=font_regular,
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#475569"),
    )

    h1_style = ParagraphStyle(
        "SectionH1",
        parent=styles["Heading2"],
        fontName=font_bold,
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=12,
        spaceAfter=5,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        "SectionH2",
        parent=styles["Heading3"],
        fontName=font_bold,
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True,
    )

    h3_style = ParagraphStyle(
        "SectionH3",
        parent=styles["Heading4"],
        fontName=font_bold,
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#334155"),
        spaceBefore=6,
        spaceAfter=3,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        "PaperBody",
        parent=styles["Normal"],
        fontName=font_regular,
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=5,
        alignment=4,  # Justified academic body text
    )

    bullet_style = ParagraphStyle(
        "PaperBullet",
        parent=body_style,
        leftIndent=16,
        firstLineIndent=-10,
        spaceAfter=4,
        alignment=0,
    )

    quote_style = ParagraphStyle(
        "PaperQuote",
        parent=body_style,
        fontName=font_italic,
        leftIndent=14,
        rightIndent=10,
        textColor=colors.HexColor("#334155"),
        spaceBefore=4,
        spaceAfter=6,
        alignment=0,
    )

    table_header_style = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#0f172a"),
    )

    table_body_style = ParagraphStyle(
        "TableBody",
        parent=styles["Normal"],
        fontName=font_regular,
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#334155"),
    )

    ref_style = ParagraphStyle(
        "ReferenceItem",
        parent=styles["Normal"],
        fontName=font_regular,
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#334155"),
        leftIndent=18,
        firstLineIndent=-18,
        spaceAfter=4,
    )

    story = []

    # 1. Clean IEEE Paper Header (strictly subject-focused)
    story.append(Paragraph(_escape(result.topic), title_style))
    story.append(Paragraph("Comprehensive News, Industry & Literature Synthesis", subtitle_style))

    sources_list = getattr(result, "accepted_sources", None) or []
    meta_parts = [f"<b>Published:</b> {datetime.now().strftime('%B %d, %Y')}"]
    if sources_list:
        meta_parts.append(f"<b>Cited Articles &amp; Literature:</b> {len(sources_list)} Sources")
    story.append(Paragraph(" &nbsp;|&nbsp; ".join(meta_parts), meta_style))
    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#0f172a"), spaceAfter=10))

    # 2. Main Report Content (including GFM Markdown tables, lists, headings, blockquotes)
    report_text = result.report or "No report content generated."
    lines = report_text.split("\n")

    i = 0
    has_references_section = False
    while i < len(lines):
        raw_line = lines[i]
        line = raw_line.strip()

        if not line:
            story.append(Spacer(1, 3))
            i += 1
            continue

        # Markdown Table block
        if line.startswith("|") and "|" in line[1:]:
            table_lines = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                table_lines.append(lines[i].strip())
                i += 1
            tbl = _render_markdown_table(
                table_lines,
                body_style=table_body_style,
                header_style=table_header_style,
                font_regular=font_regular,
                font_bold=font_bold,
                font_mono=font_mono,
            )
            if tbl is not None:
                story.append(Spacer(1, 4))
                story.append(tbl)
                story.append(Spacer(1, 6))
            continue

        if line.startswith("# "):
            i += 1
            continue  # Skip duplicate paper title already rendered in header

        if line.startswith("## "):
            section_title = line[3:].strip()
            if "reference" in section_title.lower() or "citation" in section_title.lower():
                has_references_section = True
            story.append(Spacer(1, 6))
            story.append(Paragraph(f"<b>{_format_markdown_for_reportlab(section_title, mono_font=font_mono)}</b>", h1_style))
            story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cbd5e1"), spaceAfter=6))
            i += 1
            continue

        if line.startswith("### "):
            sub_title = line[4:].strip()
            story.append(Paragraph(f"<b>{_format_markdown_for_reportlab(sub_title, mono_font=font_mono)}</b>", h2_style))
            i += 1
            continue

        if line.startswith("#### "):
            sub_sub_title = line[5:].strip()
            story.append(Paragraph(f"<b>{_format_markdown_for_reportlab(sub_sub_title, mono_font=font_mono)}</b>", h3_style))
            i += 1
            continue

        if line.startswith("> "):
            quote_text = line[2:].strip()
            story.append(Paragraph(_format_markdown_for_reportlab(quote_text, mono_font=font_mono), quote_style))
            i += 1
            continue

        if line.startswith("- ") or line.startswith("• ") or line.startswith("* "):
            content = line[2:].strip()
            formatted = _format_markdown_for_reportlab(content, mono_font=font_mono)
            story.append(Paragraph(f"&bull;&nbsp; {formatted}", bullet_style))
            i += 1
            continue

        # Numbered IEEE reference or ordered list item
        num_match = re.match(r"^(\[\d+\]|\d+\.)\s+(.+)$", line)
        if num_match:
            prefix = _escape(num_match.group(1))
            content = num_match.group(2).strip()
            formatted = _format_markdown_for_reportlab(content, mono_font=font_mono)
            style_choice = ref_style if has_references_section or prefix.startswith("[") else bullet_style
            story.append(Paragraph(f"<b>{prefix}</b> {formatted}", style_choice))
            i += 1
            continue

        # Regular analytical paragraph
        formatted = _format_markdown_for_reportlab(line, mono_font=font_mono)
        story.append(Paragraph(formatted, body_style))
        i += 1

    # 3. Ensure complete IEEE Numbered References appendix if sources exist and weren't listed in full
    if sources_list and not has_references_section:
        story.append(Spacer(1, 8))
        story.append(Paragraph("<b>References</b>", h1_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cbd5e1"), spaceAfter=6))

        for idx, src in enumerate(sources_list[:20], start=1):
            url = (src.get("url") or "").strip()
            if not url:
                continue
            title = _escape(src.get("title") or url)
            domain = _escape(src.get("source_domain") or src.get("domain") or _extract_domain(url))
            pub_date = (src.get("published_date") or "").strip()
            date_part = f", {_escape(pub_date)}" if pub_date else ""

            ref_text = (
                f"<b>[{idx}]</b> \"{title},\" <i>{domain}</i>{date_part}. "
                f"[Online]. Available: <a href='{_escape(url)}' color='#1d4ed8'><u>{_escape(url)}</u></a>"
            )
            story.append(Paragraph(ref_text, ref_style))

    def _make_canvas(*args, **kwargs):
        return NumberedCanvas(*args, paper_title=str(result.topic), **kwargs)

    doc.build(story, canvasmaker=_make_canvas)
    return output_path


def generate_pdf(summary, insights, pros_cons, citations, output_path="research_report.pdf"):
    """
    Backward-compatible legacy wrapper.
    """
    from dataclasses import make_dataclass
    PseudoResult = make_dataclass(
        "PseudoResult",
        [
            ("topic", str),
            ("depth", str),
            ("session_id", str),
            ("report", str),
            ("metrics", Any),
            ("claims", list),
            ("contradictions", list),
            ("confidence", Any),
            ("accepted_sources", list),
        ]
    )

    report_lines = [f"## Abstract\n{summary}\n", "## I. Key Findings"]
    for i in (insights or []):
        report_lines.append(f"- {i}")
    report_lines.append("\n## II. Comparative Perspectives\n### Advantages & Drivers")
    for p in pros_cons.get("pros", []):
        report_lines.append(f"- {p}")
    report_lines.append("\n### Constraints & Risks")
    for c in pros_cons.get("cons", []):
        report_lines.append(f"- {c}")

    pseudo_result = PseudoResult(
        topic="Research Monograph",
        depth="STANDARD",
        session_id="legacy_export",
        report="\n".join(report_lines),
        metrics=None,
        claims=[],
        contradictions=[],
        confidence=None,
        accepted_sources=[{"url": u, "title": u} for u in (citations or [])],
    )
    return generate_research_pdf(pseudo_result, output_path)
