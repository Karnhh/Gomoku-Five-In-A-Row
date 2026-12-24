"""Builds the two weights of the Maya font from the strokes in signs.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py

Unicode has no Maya syllables yet, so they stand in its Private Use Area, in the order of SYLLABLES below
and in ../spelling.ts. Scribes grouped signs in blocks: the font puts each two signs of a word one above
the other, and one that is left over fills a block alone. The numbers 0–19 have places in Unicode.
"""
import math
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

from signs import G as SIGNS

sys.path.append(str(Path(__file__).parents[2]))
from strokes import curves, outlines  # noqa: E402

CONSONANTS = ['', 'b', 'ch', "ch'", 'j', 'k', "k'", 'l', 'm', 'n', 'p', 's', 't', "t'", 'ts', "ts'", 'w', 'x', 'y']
SYLLABLES = [c + v for c in CONSONANTS for v in 'aeiou']
FIRST = 0xE100
ZERO = 0x1D2E0

UNIT = 82  # a step of the grid in signs.py, in a thousandth of the font size
ALONE = 1.22  # how much larger a sign is that has a block to itself
SIDE = 55
GAP = 60  # between the two signs of a block
MIDDLE = 390  # of a block, above the line
DIGIT = 840  # the width of a number


def draw(parts, x, y, scale):
    """Several groups of strokes, each with half the width of its pen, in one glyph."""
    pen = TTGlyphPen(None)
    to_quadratic = Cu2QuPen(pen, 0.8)
    for strokes, half in parts:
        for line in outlines(strokes, half, scale):
            pieces = curves(line + [x, y])
            to_quadratic.moveTo(tuple(pieces[0][0]))
            for _, a, b, end in pieces:
                to_quadratic.curveTo(tuple(a), tuple(b), tuple(end))
            to_quadratic.closePath()
    return pen.glyph()


def number(n, half):
    """A bar is five, a dot is one, a shell is nothing. The dots are large: one is no full stop."""
    left = SIDE + half
    if n == 0:
        shell = [[(DIGIT / 100 * t, 2.6 * math.sin(math.pi * t) * s) for t in (i / 24 for i in range(25))] for s in (1, -1)]
        lines = [[(x, -y), (x, y)] for x, y in ((2.8, 1.4), (4.2, 1.9), (5.6, 1.4))]
        return draw([(shell + lines, half)], left, MIDDLE, 100)
    fives, ones = divmod(n, 5)
    foot = -(fives + (ones > 0) - 1) / 2 * 2.05
    middle = DIGIT / 200
    bars = [[(0.5, foot + 2.05 * i), (2 * middle - 0.5, foot + 2.05 * i)] for i in range(fives)]
    dots = [('o', middle + 2.2 * (i - (ones - 1) / 2), foot + 2.05 * fives, 0.02) for i in range(ones)]
    return draw([(part, half + more) for part, more in ((bars, 30), (dots, 66)) if part], left, MIDDLE, 100)


def features():
    names = [f'uni{FIRST + i:04X}' for i in range(len(SYLLABLES))]
    return f"""
    languagesystem DFLT dflt;
    @SIGN = [{' '.join(names)}];
    @UPPER = [{' '.join(n + '.upper' for n in names)}];
    @LOWER = [{' '.join(n + '.lower' for n in names)}];
    lookup upper {{ sub @SIGN by @UPPER; }} upper;
    lookup lower {{ sub @SIGN by @LOWER; }} lower;
    feature ccmp {{ sub @SIGN' lookup upper @SIGN' lookup lower; }} ccmp;
    """


def build(weight, style, half):
    glyphs, widths, characters = {}, {}, {}

    def add(name, drawn, width, *codes):
        glyphs[name], widths[name] = drawn, width
        characters.update({code: name for code in codes})

    add('.notdef', TTGlyphPen(None).glyph(), 500)
    add('space', TTGlyphPen(None).glyph(), 330, 0x20, 0xA0)
    width = 10 * UNIT + 2 * half + 2 * SIDE
    for i, syllable in enumerate(SYLLABLES):
        name, sign = f'uni{FIRST + i:04X}', [(SIGNS[syllable], half)]
        large = UNIT * ALONE
        add(name, draw(sign, SIDE + half, MIDDLE - 3 * large, large), round(10 * large + 2 * half + 2 * SIDE), FIRST + i)
        add(name + '.upper', draw(sign, SIDE + half, MIDDLE + GAP / 2 + half, UNIT), 0)
        pen = TTGlyphPen(glyphs)  # the same outline, further down
        pen.addComponent(name + '.upper', (1, 0, 0, 1, 0, -(6 * UNIT + GAP + 2 * half)))
        add(name + '.lower', pen.glyph(), round(width))
    for n in range(20):
        add(f'u{ZERO + n:X}', number(n, half), DIGIT + 2 * half + 2 * SIDE, ZERO + n)

    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(characters)
    fb.setupGlyf(glyphs)
    table = fb.font['glyf']
    fb.setupHorizontalMetrics({g: (widths[g], getattr(table[g], 'xMin', 0) or 0) for g in glyphs})
    top, foot = 1000, -230
    fb.setupHorizontalHeader(ascent=top, descent=foot)
    fb.setupNameTable({
        'copyright': 'Drawn for the Gomoku site after the shapes of the ancient signs',
        'familyName': 'Maya Blocks', 'styleName': style, 'fullName': f'Maya Blocks {style}',
        'uniqueFontIdentifier': f'Maya Blocks {style} 1.0', 'psName': f'MayaBlocks-{style}', 'version': 'Version 1.0',
    })
    bold = weight == 700
    fb.setupOS2(sTypoAscender=top, sTypoDescender=foot, sTypoLineGap=0, usWinAscent=top, usWinDescent=-foot,
                usWeightClass=weight, fsSelection=0x20 if bold else 0x40)
    fb.setupPost()
    fb.font['head'].macStyle = int(bold)
    addOpenTypeFeaturesFromString(fb.font, features())
    fb.font.flavor = 'woff2'
    fb.font.save(Path(__file__).parent.parent / f'maya-blocks-{weight}.woff2')


if __name__ == '__main__':
    with ProcessPoolExecutor() as pool:
        list(pool.map(build, (400, 700), ('Regular', 'Bold'), (25, 36)))
