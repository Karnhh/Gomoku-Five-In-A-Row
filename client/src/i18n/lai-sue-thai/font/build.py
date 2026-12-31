"""Builds the two weights of the Lai Sue Thai font from the strokes in letters.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py

The text stays in ordinary Thai characters, in the order they are typed. The font puts ิ ี ึ ื ุ ู in
front of the consonant, where the inscription has them. A cluster is marked with U+0E3A (กฺลิ้ง), as
in a dictionary: its vowel goes in front of both consonants.
"""
import sys
from pathlib import Path

from letters import LETTERS

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import HEIGHT as CAPITALS, Font, build_all, glyph  # noqa: E402
from strokes import outlines  # noqa: E402

HEIGHT = 570  # of a letter, in a thousandth of the font size
SIDE = 48  # room on either side of a letter
NARROW_SIDE = {  # left and right
    'ะ': (40, 48), 'า': (20, 48), 'ำ': (20, 48), 'เ': (52, 30), 'แ': (52, 30), 'โ': (48, 30), 'ไ': (30, 30), 'ใ': (34, 30),
}
PEN = {400: 35, 700: 48}  # half its width in each weight
TONES = '่้'
FRONT_VOWELS = 'ิีืุู'  # ึ looks like ื
CONSONANTS = [letter for letter in LETTERS if 'ก' <= letter <= 'อ']


def draw(letter, half):
    """The glyph of a letter, and its width. A tone has none: it stands above the letter before it."""
    strokes, width = LETTERS[letter]
    scale = (HEIGHT - 2 * half) / 10
    left, right = NARROW_SIDE.get(letter, (SIDE, SIDE))
    tone = letter in TONES
    place = [0 if tone else left + half, half]
    drawn = glyph(line + place for line in outlines(strokes, half, scale))
    return drawn, 0 if tone else round(width * scale + 2 * half + left + right)


# ---- the font ----

def name(letter):
    """What the font calls a letter."""
    return f'uni{ord(letter):04X}'


def shape(vowel):
    """The visible vowel, which stands in front; the typed one behind the consonant is empty."""
    return name(vowel) + '.front'


def vowels_added(consonants):
    """For each vowel the rule that puts it in front of a letter."""
    out = []
    for vowel in FRONT_VOWELS:
        typed = name(vowel)
        before = ' '.join(f'sub {letter} by {shape(vowel)} {letter};' for letter in [*consonants, name('เ')])
        out.append(f'lookup before_{typed} {{ {before} }} before_{typed};')
    return out


def vowels_in_front():
    """For each vowel the rule that finds the consonant, or the cluster, behind which it is typed."""
    e, out = name('เ'), []
    for vowel in FRONT_VOWELS:
        typed = name(vowel)
        put = f'lookup before_{typed}'
        out.append(
            f'lookup put_{typed} {{'
            f" sub {e}' {put} @C' cluster' @C' {typed}';"
            f" sub {e}' {put} @C' {typed}';"
            f" sub @C' {put} cluster' @C' {typed}';"
            f" sub @C' {put} {typed}';"
            f' }} put_{typed};'
        )
    return out


def features(widths):
    """The rules of the font: vowels in front, ำ with a tone, and tones above the middle of their consonant."""
    consonants = [name(letter) for letter in CONSONANTS]
    tones = [name(tone) for tone in TONES]
    typed_aa, ring_aa = name('า'), name('ำ')
    out = ['languagesystem DFLT dflt;', 'languagesystem thai dflt;']
    out.append(f"@C = [{' '.join(consonants)}];")
    out.append(f"@T = [{' '.join(tones)}];")
    out.append(f"@L = [{' '.join(tone + '.left' for tone in tones)}];")
    out += vowels_added(consonants)
    out.append(f'lookup ring {{ sub {typed_aa} by {ring_aa}; }} ring;')
    out.append('lookup aside { sub @T by @L; } aside;')
    out += vowels_in_front()
    # Browsers take ำ apart, with a tone mark between the ring and า or in front of both.
    out.append(
        'lookup am {'
        f" sub nikhahit @T' lookup aside {typed_aa}' lookup ring;"
        f" sub @T' lookup aside nikhahit' {typed_aa}' lookup ring;"
        f" sub nikhahit {typed_aa}' lookup ring;"
        ' } am;'
    )
    used = ' '.join(f'lookup put_{name(vowel)};' for vowel in FRONT_VOWELS)
    out.append(f'feature ccmp {{ {used} lookup am; }} ccmp;')
    for tone in tones:
        out.append(f'markClass {tone} <anchor 0 0> @top; markClass {tone}.left <anchor 95 0> @top;')
    middles = {letter: round(widths[letter] * 0.55) for letter in consonants}
    places = ' '.join(f'pos base {letter} <anchor {middle} 0> mark @top;' for letter, middle in middles.items())
    out.append(f'feature mark {{ {places} }} mark;')
    letters = ' '.join([*consonants, *map(shape, FRONT_VOWELS), *map(name, 'ะาำเแโไใ'), 'unseen'])
    # The empty glyphs count as marks, so that a tone behind them still finds its consonant.
    marks = ' '.join([*(f'{tone} {tone}.left' for tone in tones), *map(name, FRONT_VOWELS), 'cluster', 'nikhahit'])
    out.append(f'table GDEF {{ GlyphClassDef [{letters}], , [{marks}], ; }} GDEF;')
    return '\n'.join(out)


def build(weight, half):
    """One weight of the font."""
    font = Font('Lai Sue Thai', weight, 'after the letters of the Sukhothai age', sxHeight=HEIGHT, sCapHeight=CAPITALS)
    for letter in LETTERS:
        if letter in FRONT_VOWELS:
            font.add(shape(letter), *draw(letter, half))
            font.blank(name(letter), 0, ord(letter))
        else:
            font.add(name(letter), *draw(letter, half), ord(letter))
    font.characters[ord('ึ')] = name('ื')
    for tone in TONES:  # stands further left, beside the ring of ำ
        font.add(name(tone) + '.left', font.glyphs[name(tone)], 0)
    font.blank('unseen', 0, 0x200B, 0x200C, 0x200D, 0x2060)
    font.blank('cluster', 0, 0x0E3A)
    font.blank('nikhahit', 0, 0x0E4D)
    font.features = features(font.widths)
    font.save(Path(__file__).parent.parent)


if __name__ == '__main__':
    build_all(build, PEN.items())
