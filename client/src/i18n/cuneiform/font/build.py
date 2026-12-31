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

TOP, BOTTOM = 1045, -385  # of a line, in a thousandth of the font size
SIGN = "[\U00012000-\U0001247f]"
COUNTED = [*range(0x12408, 0x12411), *range(0x12415, 0x1241E)]  # 3–9 and 60s, which numbers.ts finds by their codes
SPACES = [0x20, 0xA0]

FOLDER = Path(__file__).parents[1]
SOURCE = FOLDER.parents[1]


def used():
    """All signs that the texts, their notes, the menu and the numbers have."""
    texts = [*SOURCE.glob("locales/*-Xsux/*.json"), *SOURCE.glob("locales/*-Xsux.md")]
    files = [*texts, SOURCE / "i18n/catalog.ts", FOLDER / "numbers.ts"]
    found = {sign for file in files for sign in re.findall(SIGN, file.read_text("utf8"))}
    return found | {chr(code) for code in [*SPACES, *COUNTED]}


def reduce(font, signs):
    """Keeps only these signs."""
    options = Options()
    options.flavor = "woff2"
    options.layout_features = []
    options.hinting = False
    options.name_IDs = ["*"]
    subsetter = Subsetter(options)
    subsetter.populate(text="".join(signs))
    subsetter.subset(font)


def fit(font):
    """Moves signs that leave the line back into it, and makes those smaller that are too tall for it."""
    glyphs = font.getGlyphSet()
    for name in font.getBestCmap().values():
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


def measure(font):
    """Gives the lines the height that most signs need."""
    font["hhea"].ascent = font["OS/2"].sTypoAscender = font["OS/2"].usWinAscent = TOP
    font["hhea"].descent = font["OS/2"].sTypoDescender = BOTTOM
    font["OS/2"].usWinDescent = -BOTTOM


if __name__ == "__main__":
    signs = used()
    font = TTFont(sys.argv[1])
    reduce(font, signs)
    fit(font)
    measure(font)
    font.flavor = "woff2"
    font.save(FOLDER / "noto-sans-cuneiform.woff2")
    print(len(signs), "signs")
