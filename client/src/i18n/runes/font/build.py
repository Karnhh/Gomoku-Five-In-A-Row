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

from runes import DALARNA, RUNES, STAVELESS, number

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import DrawnFont  # noqa: E402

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


def name(rune):
    return '_'.join(f'uni{ord(c):04X}' for c in rune)


def build(family, weight, style, half, digit_half):
    font = DrawnFont(family, weight, style, LARGER.get(family, 1))
    for rune, strokes in FONTS[family].items():
        font.draw(name(rune), strokes, half, SIDE, *([ord(rune)] if len(rune) == 1 else []))
        if len(rune) == 2:
            font.join([name(c) for c in rune], name(rune))
    if font.joins:
        for mark in MARKS:
            font.blank(name(mark), 0, ord(mark))
    if family != 'Runes Dalarna':  # which wrote its years as we do
        for n in range(10):
            font.draw(f'uni{ZERO + n:04X}', number(n), digit_half, DIGIT_SIDE, ZERO + n)
    font.save(Path(__file__).parent.parent)


if __name__ == '__main__':
    with ProcessPoolExecutor() as pool:
        jobs = [
            pool.submit(build, family, *weight)
            for family in FONTS
            for weight in ((400, 'Regular', 34, 27), (700, 'Bold', 52, 40))
        ]
        for job in jobs:
            job.result()
