"""把 docs/decision_report_script.md 转成讲演用的 Word（A4，可直接打印）。

用法：uv run --with python-docx python3 scripts/build_decision_script_docx.py
"""
import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "docs" / "decision_report_script.md"
OUT = ROOT / "docs" / "decision_report_script.docx"

INK = RGBColor(0x1A, 0x1D, 0x25)
BLUE = RGBColor(0x1A, 0x4F, 0xB8)
GOLD = RGBColor(0xA3, 0x5A, 0x00)
GRAY = RGBColor(0x6B, 0x72, 0x80)
FONT = "PingFang SC"


def set_cn_font(run, name=FONT):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)


def add_bold_runs(par, text, size, color=INK):
    """把 **xxx** 渲染成加粗，其余正常。"""
    for i, chunk in enumerate(re.split(r"\*\*(.+?)\*\*", text)):
        if not chunk:
            continue
        run = par.add_run(chunk)
        run.bold = i % 2 == 1
        run.font.size = Pt(size)
        set_cn_font(run)
        run.font.color.rgb = color


def bottom_border(par, color="C9CED6", sz=6):
    p = par._p
    pPr = p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(sz))
    bottom.set(qn("w:space"), "4")
    bottom.set(qn("w:color"), color)
    pbdr.append(bottom)
    pPr.append(pbdr)


def add_page_number(footer_par):
    run = footer_par.add_run()
    for tag, attrs, text in (
        ("w:fldChar", {"w:fldCharType": "begin"}, None),
        ("w:instrText", {"xml:space": "preserve"}, " PAGE "),
        ("w:fldChar", {"w:fldCharType": "end"}, None),
    ):
        el = OxmlElement(tag)
        for k, v in attrs.items():
            el.set(qn(k), v)
        if text:
            el.text = text
        run._r.append(el)
    run.font.size = Pt(9)
    run.font.color.rgb = GRAY
    set_cn_font(run)


def main():
    text = SRC.read_text(encoding="utf-8")
    doc = Document()

    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
    sec.top_margin = sec.bottom_margin = Cm(2.2)
    sec.left_margin = sec.right_margin = Cm(2.4)

    normal = doc.styles["Normal"]
    normal.font.size = Pt(12)
    normal.font.name = FONT
    rPr = normal.element.get_or_add_rPr()
    rFonts = rPr.rFonts
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:eastAsia"), FONT)
    normal.paragraph_format.line_spacing = 1.5
    normal.paragraph_format.space_after = Pt(6)

    add_page_number(sec.footer.paragraphs[0])
    sec.footer.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

    title_done = False
    intro_done = False

    for raw in text.splitlines():
        line = raw.strip().replace("`", "")
        if not line or line == "---":
            continue

        if line.startswith("# "):
            par = doc.add_paragraph()
            run = par.add_run(line[2:].strip())
            run.bold = True
            run.font.size = Pt(20)
            run.font.color.rgb = INK
            set_cn_font(run)
            par.paragraph_format.space_after = Pt(4)
            bottom_border(par, "1A4FB8", 10)
            title_done = True
            continue

        if line.startswith("## "):
            par = doc.add_paragraph()
            run = par.add_run(line[3:].strip())
            run.bold = True
            run.font.size = Pt(14)
            run.font.color.rgb = BLUE
            set_cn_font(run)
            pf = par.paragraph_format
            pf.space_before = Pt(16)
            pf.space_after = Pt(4)
            pf.keep_with_next = True
            bottom_border(par)
            continue

        if not intro_done and title_done:
            par = doc.add_paragraph()
            run = par.add_run(line)
            run.font.size = Pt(10.5)
            run.font.color.rgb = GRAY
            set_cn_font(run)
            par.paragraph_format.space_after = Pt(14)
            intro_done = True
            continue

        # 舞台提示：（停一下）整段灰斜体
        if line.startswith("（") and line.endswith("）"):
            par = doc.add_paragraph()
            run = par.add_run(line)
            run.italic = True
            run.font.size = Pt(11)
            run.font.color.rgb = GRAY
            set_cn_font(run)
            par.paragraph_format.left_indent = Cm(0.8)
            continue

        # 翻页/互动/收尾：金色小字，加粗前缀
        if line.startswith("**") and re.match(r"\*\*(翻页|互动|收尾)\*\*", line):
            par = doc.add_paragraph()
            add_bold_runs(par, line, 10.5, GOLD)
            pf = par.paragraph_format
            pf.space_before = Pt(2)
            pf.space_after = Pt(4)
            pf.left_indent = Cm(0.6)
            continue

        par = doc.add_paragraph()
        add_bold_runs(par, line, 12, INK)

    doc.save(OUT)
    print(f"built {OUT}  {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    sys.exit(main())
