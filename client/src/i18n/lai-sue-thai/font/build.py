"""Builds the two weights of the Lai Sue Thai font from the strokes in letters.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py

The text stays in ordinary Thai characters, in the order they are typed. The font puts ิ ี ึ ื ุ ู in
front of the consonant, where the inscription has them. A cluster is marked with U+0E3A (กฺลิ้ง), as
in a dictionary: its vowel goes in front of both consonants.
"""
import sys
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

from letters import G as LETTERS

sys.path.append(str(Path(__file__).parents[2]))
from strokes import curves, outlines  # noqa: E402

HEIGHT = 570  # of a letter, in a thousandth of the font size
SIDE = 48  # room on either side of a letter
NARROW_SIDE = {'ะ': (40, 48), 'า': (20, 48), 'ำ': (20, 48), 'เ': (52, 30), 'แ': (52, 30), 'โ': (48, 30), 'ไ': (30, 30), 'ใ': (34, 30)}
TONES = '่้'
FRONT_VOWELS = 'ิีืุู'  # ึ looks like ื
CONSONANTS = [c for c in LETTERS if 'ก' <= c <= 'อ']


def glyph(letter, half):
    strokes, width = LETTERS[letter]
    scale = (HEIGHT - 2 * half) / 10
    left, right = NARROW_SIDE.get(letter, (SIDE, SIDE))
    tone = letter in TONES
    pen = TTGlyphPen(None)
    to_quadratic = Cu2QuPen(pen, 0.8)
    for line in outlines(strokes, half, scale):
        pieces = curves(line + [0 if tone else left + half, half])
        to_quadratic.moveTo(tuple(pieces[0][0]))
        for _, a, b, end in pieces:
            to_quadratic.curveTo(tuple(a), tuple(b), tuple(end))
        to_quadratic.closePath()
    return pen.glyph(), 0 if tone else round(width * scale + 2 * half + left + right)


# ---- the font ----

def name(letter):
    return f'uni{ord(letter):04X}'


def shape(vowel):
    """The visible vowel, which stands in front; the typed one behind the consonant is empty."""
    return name(vowel) + '.front'


def features(widths):
    consonants = [name(c) for c in CONSONANTS]
    tones = [name(t) for t in TONES]
    typed_aa, ring_aa, e = name('า'), name('ำ'), name('เ')
    out = ['languagesystem DFLT dflt;', 'languagesystem thai dflt;']
    out.append(f"@C = [{' '.join(consonants)}];")
    out.append(f"@T = [{' '.join(tones)}];")
    out.append(f"@L = [{' '.join(t + '.left' for t in tones)}];")
    for v in FRONT_VOWELS:
        before = ' '.join(f'sub {c} by {shape(v)} {c};' for c in [*consonants, e])
        out.append(f'lookup before_{name(v)} {{ {before} }} before_{name(v)};')
    out.append(f'lookup ring {{ sub {typed_aa} by {ring_aa}; }} ring;')
    out.append('lookup aside { sub @T by @L; } aside;')
    for v in FRONT_VOWELS:
        put = f'lookup before_{name(v)}'
        out.append(
            f'lookup put_{name(v)} {{'
            f" sub {e}' {put} @C' cluster' @C' {name(v)}';"
            f" sub {e}' {put} @C' {name(v)}';"
            f" sub @C' {put} cluster' @C' {name(v)}';"
            f" sub @C' {put} {name(v)}';"
            f' }} put_{name(v)};'
        )
    # Browsers take ำ apart, with a tone mark between the ring and า or in front of both.
    out.append(
        'lookup am {'
        f" sub nikhahit @T' lookup aside {typed_aa}' lookup ring;"
        f" sub @T' lookup aside nikhahit' {typed_aa}' lookup ring;"
        f" sub nikhahit {typed_aa}' lookup ring;"
        ' } am;'
    )
    used = ' '.join(f'lookup put_{name(v)};' for v in FRONT_VOWELS)
    out.append(f'feature ccmp {{ {used} lookup am; }} ccmp;')
    for t in tones:
        out.append(f'markClass {t} <anchor 0 0> @top; markClass {t}.left <anchor 95 0> @top;')
    places = ' '.join(f'pos base {c} <anchor {round(widths[c] * 0.55)} 0> mark @top;' for c in consonants)
    out.append(f'feature mark {{ {places} }} mark;')
    letters = ' '.join([*consonants, *(shape(v) for v in FRONT_VOWELS), *(name(c) for c in 'ะาำเแโไใ'), 'unseen'])
    # The empty glyphs count as marks, so that a tone behind them still finds its consonant.
    marks = ' '.join([*(f'{t} {t}.left' for t in tones), *(name(v) for v in FRONT_VOWELS), 'cluster', 'nikhahit'])
    out.append(f'table GDEF {{ GlyphClassDef [{letters}], , [{marks}], ; }} GDEF;')
    return '\n'.join(out)


def build(weight, style, half):
    glyphs, widths, characters = {}, {}, {}

    def add(glyph_name, drawn, width, *codes):
        glyphs[glyph_name], widths[glyph_name] = drawn, width
        characters.update({code: glyph_name for code in codes})

    def empty(glyph_name, *codes):
        add(glyph_name, TTGlyphPen(None).glyph(), 0, *codes)

    add('.notdef', TTGlyphPen(None).glyph(), 500)
    for letter in LETTERS:
        if letter in FRONT_VOWELS:
            add(shape(letter), *glyph(letter, half))
            empty(name(letter), ord(letter))
        else:
            add(name(letter), *glyph(letter, half), ord(letter))
    characters[ord('ึ')] = name('ื')
    for tone in TONES:  # stands further left, beside the ring of ำ
        add(name(tone) + '.left', glyphs[name(tone)], 0)
    empty('unseen', 0x200B, 0x200C, 0x200D, 0x2060)
    empty('cluster', 0x0E3A)
    empty('nikhahit', 0x0E4D)

    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(characters)
    fb.setupGlyf(glyphs)
    table = fb.font['glyf']
    fb.setupHorizontalMetrics({g: (widths[g], getattr(table[g], 'xMin', 0) or 0) for g in glyphs})
    fb.setupHorizontalHeader(ascent=1116, descent=-534)  # as IBM Plex Sans Thai, whose lines it shares
    fb.setupNameTable({
        'copyright': 'Drawn for the Gomoku site after the letters of the Sukhothai age',
        'familyName': 'Lai Sue Thai', 'styleName': style, 'fullName': f'Lai Sue Thai {style}',
        'uniqueFontIdentifier': f'Lai Sue Thai {style} 1.0', 'psName': f'LaiSueThai-{style}', 'version': 'Version 1.0',
    })
    bold = weight == 700
    fb.setupOS2(sTypoAscender=1116, sTypoDescender=-534, sTypoLineGap=0, usWinAscent=1116, usWinDescent=534,
                usWeightClass=weight, sxHeight=HEIGHT, sCapHeight=698, fsSelection=0x20 if bold else 0x40)
    fb.setupPost()
    fb.font['head'].macStyle = int(bold)
    full = CmapSubtable.newSubtable(12)  # for lai-sue-thai.test.ts; a copy, or it is merged with format 4
    full.platformID, full.platEncID, full.language, full.cmap = 3, 10, 0, dict(characters)
    fb.font['cmap'].tables.append(full)
    addOpenTypeFeaturesFromString(fb.font, features(widths))
    fb.font.flavor = 'woff2'
    fb.font.save(Path(__file__).parent.parent / f'lai-sue-thai-{weight}.woff2')


if __name__ == '__main__':
    build(400, 'Regular', 35)
    build(700, 'Bold', 48)
