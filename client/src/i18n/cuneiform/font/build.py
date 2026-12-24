"""Makes noto-sans-cuneiform.woff2: the signs this site uses, out of Noto Sans Cuneiform.

    pip install fonttools brotli
    python3 build.py noto-sans-cuneiform-cuneiform-400-normal.woff2

The font comes from the npm package @fontsource/noto-sans-cuneiform (SIL Open Font License 1.1, see
../LICENSE.txt). Two things differ from it, because a few signs are twice as tall as the others and would
push every line apart: those are moved or made smaller to fit, and the lines are as high as the others need.
"""

import re
import sys
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

TOP, BOTTOM = 1045, -385  # of 1000 units per em

here = Path(__file__).parent
src = here.parents[2]
texts = [*src.glob("locales/*-Xsux/*.json"), *src.glob("locales/*-Xsux.md"), src / "i18n/languages.ts"]
used = set(re.findall("[\U00012000-\U0001247f]", "".join(p.read_text("utf8") for p in texts)))
used |= set(re.findall("[\U00012000-\U0001247f]", (here.parent / "numbers.ts").read_text("utf8")))
used |= {chr(c) for c in [0x20, 0xA0, *range(0x12408, 0x12411), *range(0x12415, 0x1241E)]}  # 3–9 and 60s

font = TTFont(sys.argv[1])
options = Options()
options.flavor = "woff2"
options.layout_features = []
options.hinting = False
options.name_IDs = ["*"]
subsetter = Subsetter(options)
subsetter.populate(text="".join(used))
subsetter.subset(font)

glyphs = font.getGlyphSet()
for char, name in font.getBestCmap().items():
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    if not pen.bounds:
        continue
    _, low, _, high = pen.bounds
    if low >= BOTTOM and high <= TOP:
        continue
    size = min(1, (TOP - BOTTOM) / (high - low))
    up = max(BOTTOM - low * size, 0) or min(TOP - high * size, 0)
    drawn = TTGlyphPen(None)
    glyphs[name].draw(TransformPen(drawn, (size, 0, 0, size, 0, up)))
    font["glyf"][name] = drawn.glyph()
    width, _ = font["hmtx"][name]
    font["glyf"][name].recalcBounds(font["glyf"])
    font["hmtx"][name] = (round(width * size), font["glyf"][name].xMin)

font["hhea"].ascent = font["OS/2"].sTypoAscender = font["OS/2"].usWinAscent = TOP
font["hhea"].descent = font["OS/2"].sTypoDescender = BOTTOM
font["OS/2"].usWinDescent = -BOTTOM
font.flavor = "woff2"
font.save(here.parent / "noto-sans-cuneiform.woff2")
print(len(used), "signs")
