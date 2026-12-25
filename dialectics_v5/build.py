#!/usr/bin/env python3
"""Build the full 14-slide v5 deck into dialectics_v5/index.html (single file, offline)."""
from pathlib import Path
import base64

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / 'assets'
OUT = ROOT / 'index.html'

TOKENS = {
    '__FONT_SERIF__': ('noto_serif_sc_900.woff2', 'font/woff2'),
    '__FONT_SG500__': ('space_grotesk_500.woff2', 'font/woff2'),
    '__FONT_SG700__': ('space_grotesk_700.woff2', 'font/woff2'),
    '__COVER__': ('cover_still.webp', 'image/webp'),
    '__MOBIUS__': ('mobius_still.webp', 'image/webp'),
    '__VIDEO_MP4__': ('mobius_loop.mp4', 'video/mp4'),
    '__VIDEO_WEBM__': ('mobius_loop.webm', 'video/webm'),
    '__SILICON_BUST__': ('silicon_bust.webp', 'image/webp'),
    '__CARBON_BUST__': ('carbon_bust.webp', 'image/webp'),
}

def main():
    html = (ROOT / 'template.html').read_text(encoding='utf-8')
    css = (ROOT / 'styles_extra.css').read_text(encoding='utf-8')
    slides = (ROOT / 'slides_extra.html').read_text(encoding='utf-8')
    js = (ROOT / 'app_extra.js').read_text(encoding='utf-8')
    html = html.replace('</style>', css + '\n</style>', 1)
    split_marker = '    <!-- ================= 14 · 终章（深） ================= -->'
    assert split_marker in slides, 'slide14 section marker missing'
    pre, post = slides.split(split_marker, 1)
    post = split_marker + post
    marker = '    <!-- ================= 13 · 人机融合智慧 ================= -->'
    assert marker in html, 'slide13 marker missing'
    html = html.replace(marker, pre + '\n' + marker, 1)
    end_anchor = '    </section>\n\n  </div>\n</div>\n\n<div class="wipe"'
    assert end_anchor in html, 'end-of-slides anchor missing'
    html = html.replace(end_anchor, '    </section>\n\n' + post + '\n\n  </div>\n</div>\n\n<div class="wipe"', 1)
    assert '  /*__EXTRA__*/' in html, 'extra script marker missing'
    html = html.replace('  /*__EXTRA__*/', js, 1)
    for tok, (name, mime) in TOKENS.items():
        data = base64.b64encode((ASSETS / name).read_bytes()).decode('ascii')
        html = html.replace(tok, data)
    OUT.write_text(html, encoding='utf-8')
    print('built', OUT, len(html), 'bytes')

if __name__ == '__main__':
    main()
