"""Builds the fonts of the runes, each in two weights, from the strokes in runes.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py

The texts have the runes that Unicode has. The staveless and the Dalecarlian runes have no places of their
own there: they are other shapes of runes that do, so each has a font. The numbers of the rune calendars
have no places either. The texts have them as full-width digits (１５), which can be read wherever these
fonts are missing.
"""
import sys
from pathlib import Path

from runes import DALARNA, RUNES, STAVELESS, number

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import DrawnFont, build_all  # noqa: E402

SIDE = 62  # room on either side of a rune
DIGIT_SIDE = 58
ZERO = 0xFF10
MARKS = '\u0308\u030a'
WEIGHTS = (400, 34, 27), (700, 52, 40)  # with half the width of the pen, for runes and for digits
LARGER = {'Runes Staveless': 1.18}  # how the page shows it, see size-adjust in runes.css

FONTS = {
    'Runes': RUNES,
    'Runes Staveless': {rune: STAVELESS.get(rune) or RUNES[rune] for rune in [*STAVELESS, '᛫', '᛬']},
    'Runes Dalarna': {**{rune: RUNES[rune] for rune in 'ᚠᚢᚱᚴᚵᚼᚿᛁᛆᛂᛌᛐᛒᛘᛚ᛫᛬'}, **DALARNA},
}


def name(rune):
    """What the font calls a rune, also one with a mark on it."""
    return '_'.join(f'uni{ord(sign):04X}' for sign in rune)


def build(family, weight, half, digit_half):
    """One weight of one of the fonts."""
    font = DrawnFont(family, weight, LARGER.get(family, 1))
    for rune, strokes in FONTS[family].items():
        font.draw(name(rune), strokes, half, SIDE, *([ord(rune)] if len(rune) == 1 else []))
        if len(rune) == 2:
            font.join([name(sign) for sign in rune], name(rune))
    if font.joins:
        for mark in MARKS:
            font.blank(name(mark), 0, ord(mark))
    if family != 'Runes Dalarna':  # which wrote its years as we do
        for digit in range(10):
            font.draw(f'uni{ZERO + digit:04X}', number(digit), digit_half, DIGIT_SIDE, ZERO + digit)
    font.save(Path(__file__).parent.parent)


if __name__ == '__main__':
    build_all(build, [(family, *weight) for family in FONTS for weight in WEIGHTS])
