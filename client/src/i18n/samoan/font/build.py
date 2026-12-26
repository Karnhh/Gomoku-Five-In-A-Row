"""Builds the font of the Samoan glottal stop ʻ (U+02BB) in two weights, from the outlines below.

    pip install fonttools brotli
    python3 build.py

The site's font has the sign, but as wide as an m: "taʻaloga" would look like two words.
"""
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

STOP = 0x02BB
# weight: name, width, start, and the curves from there around the sign: a drop with its tail up to the right
WEIGHTS = {
    400: ('Regular', 256, (168, 742), [((66, 650), (66, 550)), ((66, 490), (126, 490)), ((186, 490), (186, 549)),
                                       ((186, 600), (138, 606)), ((152, 672), (222, 742))]),
    700: ('Bold', 290, (178, 742), [((54, 640), (54, 524)), ((54, 440), (140, 440)), ((226, 440), (226, 522)),
                                    ((226, 592), (164, 602)), ((184, 668), (268, 742))]),
}


def build(weight, style, width, start, sides):
    pen = TTGlyphPen(None)
    pen.moveTo(start)
    for side in sides:
        pen.qCurveTo(*side)
    pen.closePath()
    glyphs = {'.notdef': TTGlyphPen(None).glyph(), 'uni02BB': pen.glyph()}

    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap({STOP: 'uni02BB'})
    fb.setupGlyf(glyphs)
    left = fb.font['glyf']['uni02BB'].xMin
    fb.setupHorizontalMetrics({'.notdef': (500, 0), 'uni02BB': (width, left)})
    top, foot = 1116, -534  # as IBM Plex Sans Thai, whose lines it shares
    fb.setupHorizontalHeader(ascent=top, descent=foot)
    family = 'Samoan Glottal Stop'
    fb.setupNameTable({
        'copyright': 'Drawn for the Gomoku site', 'familyName': family, 'styleName': style,
        'fullName': f'{family} {style}', 'uniqueFontIdentifier': f'{family} {style} 1.0',
        'psName': f'SamoanGlottalStop-{style}', 'version': 'Version 1.0',
    })
    bold = weight == 700
    fb.setupOS2(sTypoAscender=top, sTypoDescender=foot, sTypoLineGap=0, usWinAscent=top, usWinDescent=-foot,
                usWeightClass=weight, fsSelection=0x20 if bold else 0x40)
    fb.setupPost()
    fb.font['head'].macStyle = int(bold)
    full = CmapSubtable.newSubtable(12)  # for spellings.test.ts
    full.platformID, full.platEncID, full.language, full.cmap = 3, 10, 0, {STOP: 'uni02BB'}
    fb.font['cmap'].tables.append(full)
    fb.font.flavor = 'woff2'
    fb.font.save(Path(__file__).parent.parent / f'glottal-stop-{weight}.woff2')


if __name__ == '__main__':
    for weight, shape in WEIGHTS.items():
        build(weight, *shape)
