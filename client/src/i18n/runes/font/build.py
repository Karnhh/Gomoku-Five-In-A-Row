"""Builds the fonts of the runes, each in two weights, from the strokes in runes.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py

The texts have the runes that Unicode has. The staveless and the Dalecarlian runes have no places of their
own there: they are other shapes of runes that do, so each has a font. The numbers of the rune calendars
have no places either. The texts have them as full-width digits (１５), which can be read wherever these
fonts are missing.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

from runes import DALARNA, RUNES, STAVELESS, number

sys.path.append(str(Path(__file__).parents[2]))
from strokes import curves, flatten, outlines  # noqa: E402

HEIGHT = 698  # as the capitals of IBM Plex Sans, in a thousandth of the font size
SIDE = 62  # room on either side of a rune
DIGIT_SIDE = 58
ZERO = 0xFF10
MARKS = '\u0308\u030a'
LARGER = {'Runes Staveless': 1.18}  # how the page shows it, see size-adjust in runes.css

FONTS = {
    'Runes': RUNES,
    'Runes Staveless': {r: STAVELESS[r] if r in STAVELESS else RUNES[r] for r in [*STAVELESS, '᛫', '᛬']},
    'Runes Dalarna': {**{r: RUNES[r] for r in 'ᚠᚢᚱᚴᚵᚼᚿᛁᛆᛂᛌᛐᛒᛘᛚ᛫᛬'}, **DALARNA},
}


def edges(strokes):
    """How far a rune reaches to the left and to the right of its stave."""
    xs = []
    for stroke in strokes:
        if isinstance(stroke, tuple):
            _, x, _, r = stroke
            xs += [x - r, x + r]
        else:
            xs += [x for x, _ in flatten(stroke)]
    return min(xs), max(xs)


def draw(strokes, half, side):
    scale = (HEIGHT - 2 * half) / 10
    left, right = edges(strokes)
    pen = TTGlyphPen(None)
    to_quadratic = Cu2QuPen(pen, 0.8)
    for line in outlines(strokes, half, scale):
        pieces = curves(line + [side + half - left * scale, half])
        to_quadratic.moveTo(tuple(pieces[0][0]))
        for _, a, b, end in pieces:
            to_quadratic.curveTo(tuple(a), tuple(b), tuple(end))
        to_quadratic.closePath()
    return pen.glyph(), round((right - left) * scale + 2 * half + 2 * side)


def build(family, weight, style, half, digit_half):
    glyphs, widths, characters, joins = {}, {}, {}, []

    def add(glyph_name, drawn, width, *codes):
        glyphs[glyph_name], widths[glyph_name] = drawn, width
        characters.update({code: glyph_name for code in codes})

    def name(rune):
        return '_'.join(f'uni{ord(c):04X}' for c in rune)

    add('.notdef', TTGlyphPen(None).glyph(), 500)
    add('space', TTGlyphPen(None).glyph(), 330, 0x20, 0xA0)
    for rune, strokes in FONTS[family].items():
        add(name(rune), *draw(strokes, half, SIDE), *([ord(rune)] if len(rune) == 1 else []))
        if len(rune) == 2:
            joins.append(f"sub {' '.join(name(c) for c in rune)} by {name(rune)};")
    if joins:
        for mark in MARKS:
            add(name(mark), TTGlyphPen(None).glyph(), 0, ord(mark))
    if family != 'Runes Dalarna':  # which wrote its years as we do
        for n in range(10):
            add(f'uni{ZERO + n:04X}', *draw(number(n), digit_half, DIGIT_SIDE), ZERO + n)

    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(characters)
    fb.setupGlyf(glyphs)
    table = fb.font['glyf']
    fb.setupHorizontalMetrics({g: (widths[g], getattr(table[g], 'xMin', 0) or 0) for g in glyphs})
    larger = LARGER.get(family, 1)
    top, foot = round(1116 / larger), round(-534 / larger)  # on the page as IBM Plex Sans Thai, whose lines it shares
    fb.setupHorizontalHeader(ascent=top, descent=foot)
    file = family.replace(' ', '-').lower()
    fb.setupNameTable({
        'copyright': 'Drawn for the Gomoku site after the shapes of the inscriptions',
        'familyName': family, 'styleName': style, 'fullName': f'{family} {style}',
        'uniqueFontIdentifier': f'{family} {style} 1.0', 'psName': f"{family.replace(' ', '')}-{style}",
        'version': 'Version 1.0',
    })
    bold = weight == 700
    fb.setupOS2(sTypoAscender=top, sTypoDescender=foot, sTypoLineGap=0, usWinAscent=top, usWinDescent=-foot,
                usWeightClass=weight, sCapHeight=HEIGHT, fsSelection=0x20 if bold else 0x40)
    fb.setupPost()
    fb.font['head'].macStyle = int(bold)
    full = CmapSubtable.newSubtable(12)  # for runes.test.ts; a copy, or it is merged with format 4
    full.platformID, full.platEncID, full.language, full.cmap = 3, 10, 0, dict(characters)
    fb.font['cmap'].tables.append(full)
    if joins:
        addOpenTypeFeaturesFromString(fb.font, f"feature ccmp {{ {' '.join(joins)} }} ccmp;")
    fb.font.flavor = 'woff2'
    fb.font.save(Path(__file__).parent.parent / f'{file}-{weight}.woff2')


if __name__ == '__main__':
    with ProcessPoolExecutor() as pool:
        jobs = [
            pool.submit(build, family, *weight)
            for family in FONTS
            for weight in ((400, 'Regular', 34, 27), (700, 'Bold', 52, 40))
        ]
        for job in jobs:
            job.result()
