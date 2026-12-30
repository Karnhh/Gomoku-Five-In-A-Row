"""Builds the font Irulegi in two weights from the strokes in letters.py. A full-width letter is a sign of its own, or a
part of one: ｋ and ｏ together are the sign ko.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import sys
from pathlib import Path

from letters import SIGNS

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import DrawnFont, build_all  # noqa: E402

FULL_WIDTH = 0xFEE0  # how far a wide letter stands behind the usual one
PEN = {400: 36, 700: 56}  # half its width in each weight
SIDE = 62  # room on either side of a sign


def build(weight, half):
    """One weight of the font."""
    font = DrawnFont('Irulegi', weight)
    names = {letter: f'letter{ord(letter)}' for letter in ''.join(SIGNS)}
    for letter, name in names.items():
        font.draw(name, SIGNS.get(letter) or SIGNS[f'{letter}e'], half, SIDE, ord(letter) + FULL_WIDTH)
    for sign, strokes in SIGNS.items():
        if len(sign) == 2:
            font.draw(sign, strokes, half, SIDE)
            font.join([names[letter] for letter in sign], sign)
    font.save(Path(__file__).parent.parent)


if __name__ == '__main__':
    build_all(build, PEN.items())
