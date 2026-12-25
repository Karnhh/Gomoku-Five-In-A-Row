"""Builds the fonts of the oracle bone script, each in two weights, from the strokes in signs.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py

Unicode has no places for the script. The texts have the characters of today that the signs became, so
they can be read wherever these fonts are missing.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

from signs import LATE, SIGNS

sys.path.append(str(Path(__file__).parents[2]))
from strokes import curves, flatten, outlines  # noqa: E402

# How tall a sign is and where it starts, in a thousandth of the font size; the room on either side of it;
# and how much larger the page shows the font (size-adjust in oracle-bone.css). The late scribes wrote small
# and close.
STYLES = {
    'Oracle Bone Early': ('early', SIGNS, 880, -90, 62, 1.28),
    'Oracle Bone Late': ('late', {**SIGNS, **LATE}, 800, -50, 74, 1.22),
}
LEAST = 420  # the width of the narrowest sign, or 一 and 十 would touch their neighbors


def edges(strokes):
    xs = []
    for stroke in strokes:
        if isinstance(stroke, tuple):
            xs += [stroke[1] - stroke[3], stroke[1] + stroke[3]]
        else:
            xs += [x for x, _ in flatten(stroke)]
    return min(xs), max(xs)


def draw(strokes, half, height, foot, side):
    scale = (height - 2 * half) / 10
    left, right = edges(strokes)
    width = max(LEAST, (right - left) * scale + 2 * half + 2 * side)
    start = (width - (right - left) * scale) / 2 - left * scale
    pen = TTGlyphPen(None)
    to_quadratic = Cu2QuPen(pen, 0.8)
    for line in outlines(strokes, half, scale):
        pieces = curves(line + [start, foot + half])
        to_quadratic.moveTo(tuple(pieces[0][0]))
        for _, a, b, end in pieces:
            to_quadratic.curveTo(tuple(a), tuple(b), tuple(end))
        to_quadratic.closePath()
    return pen.glyph(), round(width)


def build(family, weight, style, half):
    file, signs, height, start, side, larger = STYLES[family]
    glyphs, widths, characters = {}, {}, {}

    def add(glyph_name, drawn, width, *codes):
        glyphs[glyph_name], widths[glyph_name] = drawn, width
        characters.update({code: glyph_name for code in codes})

    add('.notdef', TTGlyphPen(None).glyph(), 500)
    add('space', TTGlyphPen(None).glyph(), 360, 0x20, 0xA0)
    for sign, strokes in signs.items():
        add(f'uni{ord(sign):04X}', *draw(strokes, half, height, start, side), ord(sign))

    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(characters)
    fb.setupGlyf(glyphs)
    table = fb.font['glyf']
    fb.setupHorizontalMetrics({g: (widths[g], getattr(table[g], 'xMin', 0) or 0) for g in glyphs})
    top, foot = round(1116 / larger), round(-534 / larger)  # on the page as IBM Plex Sans Thai, whose lines it shares
    fb.setupHorizontalHeader(ascent=top, descent=foot)
    fb.setupNameTable({
        'copyright': 'Drawn for the Gomoku site after the shapes of the inscriptions',
        'familyName': family, 'styleName': style, 'fullName': f'{family} {style}',
        'uniqueFontIdentifier': f'{family} {style} 1.0', 'psName': f"{family.replace(' ', '')}-{style}",
        'version': 'Version 1.0',
    })
    bold = weight == 700
    fb.setupOS2(sTypoAscender=top, sTypoDescender=foot, sTypoLineGap=0, usWinAscent=top, usWinDescent=-foot,
                usWeightClass=weight, sCapHeight=698, fsSelection=0x20 if bold else 0x40)
    fb.setupPost()
    fb.font['head'].macStyle = int(bold)
    full = CmapSubtable.newSubtable(12)  # for oracle-bone.test.ts; a copy, or it is merged with format 4
    full.platformID, full.platEncID, full.language, full.cmap = 3, 10, 0, dict(characters)
    fb.font['cmap'].tables.append(full)
    fb.font.flavor = 'woff2'
    fb.font.save(Path(__file__).parent.parent / f'oracle-bone-{file}-{weight}.woff2')


if __name__ == '__main__':
    with ProcessPoolExecutor() as pool:
        jobs = [
            pool.submit(build, family, *weight)
            for family in STYLES
            for weight in ((400, 'Regular', 27), (700, 'Bold', 41))
        ]
        for job in jobs:
            job.result()
